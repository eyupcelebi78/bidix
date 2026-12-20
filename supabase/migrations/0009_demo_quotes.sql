-- 0009_demo_quotes.sql
-- Giriş yapmamış ziyaretçinin ana sayfada oluşturduğu teklifler (sol kenar
-- çubuğundaki geçmiş). Ziyaretçi, tarayıcısına yazılan rastgele ve httpOnly bir
-- çerezle (ham token) tanınır; tabloda yalnızca token'ın SHA-256 özeti tutulur.
-- Kayıtlar 2 gün sonra geçersiz olur ve temizlenir.
--
-- Tabloya doğrudan erişim yok (RLS açık, politika yok). Tüm işlemler token
-- doğrulayan security definer fonksiyonlarla yapılır: token'ı bilmeyen başka
-- bir ziyaretçinin tekliflerini göremez.

create table if not exists public.demo_quotes (
  id uuid primary key default gen_random_uuid(),
  visitor_hash text not null,
  customer_name text,
  company_name text,
  items jsonb not null,
  offers jsonb not null,
  grand_total numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 days'
);

create index if not exists idx_demo_quotes_visitor on public.demo_quotes (visitor_hash, created_at desc);
create index if not exists idx_demo_quotes_expires on public.demo_quotes (expires_at);

alter table public.demo_quotes enable row level security;
revoke all on public.demo_quotes from anon, authenticated;

create or replace function public.demo_visitor_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;

-- Kaydet -------------------------------------------------------------------
create or replace function public.demo_quote_save(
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
  if p_token is null or length(p_token) < 32 then
    raise exception 'invalid token';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_typeof(p_offers) <> 'array'
     or pg_column_size(p_items) > 32768 or pg_column_size(p_offers) > 16384 then
    raise exception 'invalid payload';
  end if;

  v_hash := public.demo_visitor_hash(p_token);

  -- Bir ziyaretçi için makul üst sınır: en eski kayıtlar düşer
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

-- Listele ------------------------------------------------------------------
create or replace function public.demo_quote_list(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_token is null or length(p_token) < 32 then
    return '[]'::jsonb;
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'customer_name', q.customer_name,
        'company_name', q.company_name,
        'items', q.items,
        'offers', q.offers,
        'grand_total', q.grand_total,
        'created_at', q.created_at,
        'expires_at', q.expires_at
      )
      order by q.created_at desc
    )
    from public.demo_quotes q
    where q.visitor_hash = public.demo_visitor_hash(p_token)
      and q.expires_at > now()
  ), '[]'::jsonb);
end;
$$;

-- Sil (yalnızca kendi kaydını) ---------------------------------------------
create or replace function public.demo_quote_delete(p_token text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_token is null or length(p_token) < 32 then
    return false;
  end if;
  delete from public.demo_quotes
  where id = p_id and visitor_hash = public.demo_visitor_hash(p_token);
  return found;
end;
$$;

-- Süresi dolanları temizle (uygulama ara ara çağırır) ----------------------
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
  return n;
end;
$$;

revoke all on function public.demo_visitor_hash(text) from public;
revoke all on function public.demo_quote_save(text, text, text, jsonb, jsonb, numeric) from public;
revoke all on function public.demo_quote_list(text) from public;
revoke all on function public.demo_quote_delete(text, uuid) from public;
revoke all on function public.demo_quote_purge() from public;
grant execute on function public.demo_quote_save(text, text, text, jsonb, jsonb, numeric) to anon, authenticated;
grant execute on function public.demo_quote_list(text) to anon, authenticated;
grant execute on function public.demo_quote_delete(text, uuid) to anon, authenticated;
grant execute on function public.demo_quote_purge() to anon, authenticated;

-- Depolama: 2 günden eski demo PDF'leri silinebilir (yalnızca süresi dolmuşlar,
-- böylece kimse başkasının güncel demo dosyasını silemez).
drop policy if exists "quotes_delete_demo_expired" on storage.objects;
create policy "quotes_delete_demo_expired" on storage.objects
  for delete to anon, authenticated
  using (
    bucket_id = 'quotes'
    and (storage.foldername(name))[1] = 'demo'
    and created_at < now() - interval '2 days'
  );
