-- Çerezsiz, anonim site istatistikleri.
-- Ziyaretçi; IP + tarayıcı bilgisinin GÜNLÜK değişen gizli bir tuzla özetiyle (hash) sayılır.
-- IP ve tarayıcı bilgisi saklanmaz; tuzlar 2 gün sonra silinir, böylece kod geri çözülemez.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'event')),
  name text check (name is null or char_length(name) <= 60),
  path text not null check (char_length(path) <= 300),
  source text check (source is null or char_length(source) <= 80),
  campaign text check (campaign is null or char_length(campaign) <= 80),
  visitor text not null,
  device text check (device in ('mobile', 'tablet', 'desktop')),
  browser text check (browser is null or char_length(browser) <= 30),
  country text check (country is null or char_length(country) <= 2),
  logged_in boolean not null default false
);
create index if not exists analytics_events_created_idx on public.analytics_events (created_at);
create index if not exists analytics_events_visitor_idx on public.analytics_events (visitor, created_at);

alter table public.analytics_events enable row level security;
drop policy if exists analytics_events_admin_select on public.analytics_events;
create policy analytics_events_admin_select on public.analytics_events
  for select to authenticated using (public.is_site_admin());
grant select on public.analytics_events to authenticated;

create table if not exists public.analytics_salts (
  day date primary key,
  salt text not null
);
alter table public.analytics_salts enable row level security; -- politika yok: kimse okuyamaz

create or replace function public.analytics_track(
  p_kind text, p_name text, p_path text, p_source text, p_campaign text,
  p_ip text, p_ua text, p_device text, p_browser text, p_country text, p_logged_in boolean
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Europe/Istanbul')::date;
  v_salt text;
  v_visitor text;
begin
  if p_kind not in ('pageview', 'event') or p_path is null or left(p_path, 1) <> '/' then return; end if;
  if p_kind = 'event' and coalesce(p_name, '') !~ '^[a-z0-9_]{2,60}$' then return; end if;

  insert into public.analytics_salts (day, salt)
  values (v_day, encode(extensions.gen_random_bytes(32), 'hex'))
  on conflict (day) do nothing;
  select salt into v_salt from public.analytics_salts where day = v_day;

  v_visitor := left(encode(extensions.digest(v_salt || '|' || coalesce(p_ip, '') || '|' || coalesce(p_ua, ''), 'sha256'), 'hex'), 20);

  -- Kötüye kullanım sınırı: bir ziyaretçiden saatte en fazla 300 kayıt
  if (select count(*) from public.analytics_events
      where visitor = v_visitor and created_at > now() - interval '1 hour') >= 300 then
    return;
  end if;

  insert into public.analytics_events (kind, name, path, source, campaign, visitor, device, browser, country, logged_in)
  values (
    p_kind,
    case when p_kind = 'event' then p_name end,
    left(p_path, 300),
    left(nullif(p_source, ''), 80),
    left(nullif(p_campaign, ''), 80),
    v_visitor,
    case when p_device in ('mobile', 'tablet', 'desktop') then p_device end,
    left(nullif(p_browser, ''), 30),
    case when p_country ~ '^[A-Z]{2}$' then p_country end,
    coalesce(p_logged_in, false)
  );
end;
$$;
revoke all on function public.analytics_track(text, text, text, text, text, text, text, text, text, text, boolean) from public;
grant execute on function public.analytics_track(text, text, text, text, text, text, text, text, text, text, boolean) to anon, authenticated;

-- Panel özeti: yalnızca site yöneticileri
create or replace function public.analytics_summary(p_days int default 30)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 30), 365));
  v_from timestamptz := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' - make_interval(days => v_days - 1);
  v_prev timestamptz := v_from - make_interval(days => v_days);
  r jsonb;
begin
  if not public.is_site_admin() then raise exception 'not allowed'; end if;

  with ev as (
    select * from public.analytics_events where created_at >= v_prev
  ),
  pv as (
    select *, created_at >= v_from as cur from ev where kind = 'pageview'
  ),
  -- 30 dakikadan uzun ara yeni oturum sayılır
  s1 as (
    select *, case when lag(created_at) over w is null
                     or created_at - lag(created_at) over w > interval '30 minutes' then 1 else 0 end as new_s
    from pv window w as (partition by visitor order by created_at)
  ),
  s2 as (
    select *, visitor || ':' || sum(new_s) over (partition by visitor order by created_at) as sid,
              lead(path) over (partition by visitor order by created_at) as next_path,
              lead(created_at) over (partition by visitor order by created_at) as next_at
    from s1
  ),
  sess as (
    select sid, bool_or(cur) as cur, count(*) as pages,
           (array_agg(path order by created_at))[1] as entry,
           (array_agg(source order by created_at))[1] as source,
           extract(epoch from max(created_at) - min(created_at)) as secs
    from s2 group by sid
  ),
  tot as (
    select cur,
           count(distinct visitor) as visitors,
           count(*) as pageviews
    from pv group by cur
  ),
  stot as (
    select cur, count(*) as sessions,
           round(avg(pages)::numeric, 1) as pages_per_session,
           round(100.0 * count(*) filter (where pages = 1) / nullif(count(*), 0)) as bounce,
           round(avg(secs) filter (where pages > 1)) as avg_secs
    from sess group by cur
  )
  select jsonb_build_object(
    'days', v_days,
    'live', (select count(distinct visitor) from public.analytics_events where created_at > now() - interval '5 minutes'),
    'totals', (select jsonb_build_object(
        'visitors', coalesce(max(visitors) filter (where cur), 0),
        'pageviews', coalesce(max(pageviews) filter (where cur), 0),
        'prev_visitors', coalesce(max(visitors) filter (where not cur), 0),
        'prev_pageviews', coalesce(max(pageviews) filter (where not cur), 0)) from tot),
    'sessions', (select jsonb_build_object(
        'sessions', coalesce(max(sessions) filter (where cur), 0),
        'prev_sessions', coalesce(max(sessions) filter (where not cur), 0),
        'pages_per_session', max(pages_per_session) filter (where cur),
        'bounce', max(bounce) filter (where cur),
        'avg_secs', max(avg_secs) filter (where cur)) from stot),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(x.v, 0), 'pageviews', coalesce(x.p, 0)) order by d), '[]')
              from generate_series((v_from at time zone 'Europe/Istanbul')::date, (now() at time zone 'Europe/Istanbul')::date, interval '1 day') d
              left join (select (created_at at time zone 'Europe/Istanbul')::date as day, count(distinct visitor) v, count(*) p
                         from pv where cur group by 1) x on x.day = d::date),
    'pages', (select coalesce(jsonb_agg(t order by t.views desc), '[]') from (
              select path, count(*) as views, count(distinct visitor) as visitors
              from pv where cur group by path order by count(*) desc limit 20) t),
    'entries', (select coalesce(jsonb_agg(t order by t.sessions desc), '[]') from (
              select entry as path, count(*) as sessions,
                     round(100.0 * count(*) filter (where pages = 1) / count(*)) as bounce
              from sess where cur group by entry order by count(*) desc limit 10) t),
    'sources', (select coalesce(jsonb_agg(t order by t.sessions desc), '[]') from (
              select coalesce(source, 'Doğrudan') as source, count(*) as sessions
              from sess where cur group by 1 order by count(*) desc limit 12) t),
    'campaigns', (select coalesce(jsonb_agg(t order by t.visitors desc), '[]') from (
              select campaign, count(distinct visitor) as visitors
              from pv where cur and campaign is not null group by campaign order by 2 desc limit 10) t),
    'devices', (select coalesce(jsonb_agg(t order by t.visitors desc), '[]') from (
              select coalesce(device, 'desktop') as device, count(distinct visitor) as visitors
              from pv where cur group by 1) t),
    'browsers', (select coalesce(jsonb_agg(t order by t.visitors desc), '[]') from (
              select coalesce(browser, 'Diğer') as browser, count(distinct visitor) as visitors
              from pv where cur group by 1 order by 2 desc limit 8) t),
    'countries', (select coalesce(jsonb_agg(t order by t.visitors desc), '[]') from (
              select country, count(distinct visitor) as visitors
              from pv where cur and country is not null group by 1 order by 2 desc limit 10) t),
    'flows', (select coalesce(jsonb_agg(t order by t.n desc), '[]') from (
              select path as from_path, next_path as to_path, count(*) as n
              from s2 where cur and next_path is not null and next_path <> path
                and next_at - created_at <= interval '30 minutes'
              group by 1, 2 order by 3 desc limit 15) t),
    'events', (select coalesce(jsonb_agg(t order by t.count desc), '[]') from (
              select name, count(*) as count, count(distinct visitor) as visitors
              from ev where kind = 'event' and created_at >= v_from group by name order by 2 desc) t),
    'funnel', (select jsonb_build_object(
        'visitors', count(distinct visitor) filter (where kind = 'pageview'),
        'guide_readers', count(distinct visitor) filter (where kind = 'pageview' and path like '/rehber/%'),
        'quote_makers', count(distinct visitor) filter (where kind = 'event' and name in ('quote_generated', 'quote_created')),
        'signups', count(distinct visitor) filter (where kind = 'event' and name = 'signup'))
      from ev where created_at >= v_from),
    'hours', (select coalesce(jsonb_agg(jsonb_build_object('hour', h, 'pageviews', coalesce(x.n, 0)) order by h), '[]')
              from generate_series(0, 23) h
              left join (select extract(hour from created_at at time zone 'Europe/Istanbul')::int as hr, count(*) n
                         from pv where cur group by 1) x on x.hr = h)
  ) into r;
  return r;
end;
$$;
revoke all on function public.analytics_summary(int) from public;
grant execute on function public.analytics_summary(int) to authenticated;

-- Saklama: olaylar 13 ay, tuzlar 2 gün
select cron.unschedule('analytics-cleanup') where exists (select 1 from cron.job where jobname = 'analytics-cleanup');
select cron.schedule('analytics-cleanup', '17 3 * * *', $$
  delete from public.analytics_events where created_at < now() - interval '400 days';
  delete from public.analytics_salts where day < (now() at time zone 'Europe/Istanbul')::date - 1;
$$);
