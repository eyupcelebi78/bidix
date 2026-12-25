-- İstatistiklerde robot ayıklama.
-- Instagram/Facebook bir gönderiyi yayınlarken içindeki bağlantıyı normal tarayıcı gibi görünen
-- birkaç sunucudan açar; bunlar tek sayfa açıp aynı saniyede çıkar. Özet artık yalnızca etkileşimi
-- olan (kaydırma, dokunma, tıklama, 15 sn kalma = 'engaged' olayı), en az 2 sayfa gezen ya da giriş
-- yapmış ziyaretçileri sayar. p_all = true tüm kayıtları gösterir. Ayıklanan sayı 'filtered' alanında.

drop function if exists public.analytics_summary(int);

-- Panel özeti: yalnızca site yöneticileri
create or replace function public.analytics_summary(p_days int default 30, p_all boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 30), 365));
  v_from timestamptz := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' - make_interval(days => v_days - 1);
  v_prev timestamptz := v_from - make_interval(days => v_days);
  r jsonb;
begin
  if not public.is_site_admin() then raise exception 'not allowed'; end if;

  with ev_all as (
    select * from public.analytics_events where created_at >= v_prev
  ),
  -- Gerçek ziyaretçi: sayfada etkileşim (engaged ya da başka olay), en az 2 sayfa ya da giriş yapmış.
  -- Tek sayfa açıp hiçbir şey yapmadan aynı anda çıkanlar (bağlantı önizleme/kontrol robotları) sayılmaz.
  humans as (
    select visitor from ev_all group by visitor
    having bool_or(logged_in) or count(*) filter (where kind = 'event') > 0 or count(*) filter (where kind = 'pageview') >= 2
  ),
  ev as (
    select * from ev_all where p_all or visitor in (select visitor from humans)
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
    'live', (select count(distinct visitor) from ev where created_at > now() - interval '5 minutes'),
    'filtered', (select count(distinct visitor) from ev_all
                 where kind = 'pageview' and created_at >= v_from and visitor not in (select visitor from humans)),
    'all', p_all,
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
              from ev where kind = 'event' and name <> 'engaged' and created_at >= v_from group by name order by 2 desc) t),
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
revoke all on function public.analytics_summary(int, boolean) from public;
grant execute on function public.analytics_summary(int, boolean) to authenticated;

