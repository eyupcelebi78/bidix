-- 0010_demo_rate_limit.sql
-- Giriş gerektirmeyen demo PDF üretimine sunucu tarafı sınır.
-- Arayüzdeki "3 ücretsiz hak" yalnızca tarayıcıda tutulur ve kolayca aşılır;
-- her PDF sunucuda Chromium çalıştırdığı için asıl koruma burada.
--
-- Sınırlar (kayan 24 saat / 1 saat):
--   * tarayıcı kimliği başına  : 5 / 24 saat
--   * IP başına                : 20 / 24 saat (ofis, okul gibi ortak ağlar için geniş)
--   * tüm site                 : 300 / 1 saat (ani yük ve kötüye kullanıma karşı)
-- IP açık tutulmaz; özeti saklanır ve kayıtlar 2 gün sonra silinir.
-- Not: sayacı azaltan herkese açık bir fonksiyon bilerek yok; olsaydı
-- doğrudan REST ile çağrılıp sınır sıfırlanabilirdi.

-- Sunucu anahtarı: sınır ve kayıt fonksiyonları yalnızca uygulama sunucusundan
-- çağrılabilsin (anon anahtarı herkeste olduğu için tek başına yetmez).
-- Anahtarın kendisi DEMO_SERVER_SECRET ortam değişkenindedir; burada yalnızca
-- özeti tutulur. Değer bu dosyada değil, ayrıca eklenir:
--   insert into public.demo_server_secret (secret_hash)
--   values (public.demo_visitor_hash('srv:' || '<DEMO_SERVER_SECRET>'))
--   on conflict (id) do update set secret_hash = excluded.secret_hash;
create table if not exists public.demo_server_secret (
  id int primary key default 1 check (id = 1),
  secret_hash text not null
);
alter table public.demo_server_secret enable row level security;
revoke all on public.demo_server_secret from anon, authenticated;

create or replace function public.demo_server_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_secret is not null and length(p_secret) >= 32 and exists (
    select 1 from public.demo_server_secret
    where secret_hash = public.demo_visitor_hash('srv:' || p_secret)
  )
$$;
revoke all on function public.demo_server_ok(text) from public, anon, authenticated;

create table if not exists public.demo_usage (
  id bigint generated always as identity primary key,
  visitor_hash text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_demo_usage_visitor on public.demo_usage (visitor_hash, created_at);
create index if not exists idx_demo_usage_ip on public.demo_usage (ip_hash, created_at);
create index if not exists idx_demo_usage_created on public.demo_usage (created_at);

alter table public.demo_usage enable row level security;
revoke all on public.demo_usage from anon, authenticated;

-- İzin varsa kullanımı kaydeder ve {allowed:true} döner; yoksa nedeni döner.
create or replace function public.demo_rate_check(p_secret text, p_token text, p_ip text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visitor text;
  v_ip text;
  n_visitor int;
  n_ip int;
  n_global int;
begin
  if not public.demo_server_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_token is null or length(p_token) < 32 then
    return jsonb_build_object('allowed', false, 'reason', 'invalid');
  end if;

  v_visitor := public.demo_visitor_hash(p_token);
  v_ip := public.demo_visitor_hash('ip:' || coalesce(p_ip, 'unknown'));

  -- Aynı IP'den eşzamanlı istekler sırayla sayılsın
  perform pg_advisory_xact_lock(hashtext(v_ip));

  select count(*) into n_visitor from public.demo_usage
    where visitor_hash = v_visitor and created_at > now() - interval '24 hours';
  if n_visitor >= 5 then
    return jsonb_build_object('allowed', false, 'reason', 'visitor');
  end if;

  select count(*) into n_ip from public.demo_usage
    where ip_hash = v_ip and created_at > now() - interval '24 hours';
  if n_ip >= 20 then
    return jsonb_build_object('allowed', false, 'reason', 'ip');
  end if;

  select count(*) into n_global from public.demo_usage
    where created_at > now() - interval '1 hour';
  if n_global >= 300 then
    return jsonb_build_object('allowed', false, 'reason', 'global');
  end if;

  insert into public.demo_usage (visitor_hash, ip_hash) values (v_visitor, v_ip);
  return jsonb_build_object('allowed', true);
end;
$$;

-- Temizlik artık sayaç kayıtlarını da siler
create or replace function public.demo_quote_purge()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.demo_quotes where expires_at <= now();
  get diagnostics n = row_count;
  delete from public.demo_usage where created_at < now() - interval '2 days';
  return n;
end;
$$;

revoke all on function public.demo_rate_check(text, text, text) from public;
grant execute on function public.demo_rate_check(text, text, text) to anon, authenticated;

-- Kayıt da yalnızca sunucudan: eski (anahtarsız) sürüm kaldırılır
drop function if exists public.demo_quote_save(text, text, text, jsonb, jsonb, numeric);

create or replace function public.demo_quote_save(
  p_secret text,
  p_token text,
  p_customer text,
  p_company text,
  p_items jsonb,
  p_offers jsonb,
  p_grand_total numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
  row public.demo_quotes;
begin
  if not public.demo_server_ok(p_secret) then
    raise exception 'forbidden';
  end if;
  if p_token is null or length(p_token) < 32 then
    raise exception 'invalid token';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_typeof(p_offers) <> 'array'
     or pg_column_size(p_items) > 32768 or pg_column_size(p_offers) > 16384 then
    raise exception 'invalid payload';
  end if;

  v_hash := public.demo_visitor_hash(p_token);

  delete from public.demo_quotes
  where id in (
    select id from public.demo_quotes
    where visitor_hash = v_hash
    order by created_at desc
    offset 49
  );

  insert into public.demo_quotes (visitor_hash, customer_name, company_name, items, offers, grand_total)
  values (
    v_hash,
    nullif(left(trim(p_customer), 200), ''),
    nullif(left(trim(p_company), 200), ''),
    p_items,
    p_offers,
    coalesce(p_grand_total, 0)
  )
  returning * into row;

  return jsonb_build_object(
    'id', row.id,
    'customer_name', row.customer_name,
    'company_name', row.company_name,
    'items', row.items,
    'offers', row.offers,
    'grand_total', row.grand_total,
    'created_at', row.created_at,
    'expires_at', row.expires_at
  );
end;
$$;
revoke all on function public.demo_quote_save(text, text, text, text, jsonb, jsonb, numeric) from public;
grant execute on function public.demo_quote_save(text, text, text, text, jsonb, jsonb, numeric) to anon, authenticated;
