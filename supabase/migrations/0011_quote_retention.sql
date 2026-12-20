-- Kayıtlı kullanıcıların teklifleri 7 gün saklanır.
-- Sevk edilmiş teklifler (cari ekstre / ödeme takibi bunlara bağlı) silinmez.
--
-- Teklifler: pg_cron her gece purge_expired_quotes() çalıştırır
--   (quote_items, ON DELETE CASCADE ile birlikte gider).
-- PDF dosyaları: Supabase SQL ile dosya silmeyi engeller (dosya depoda öksüz
--   kalır). Bu yüzden uygulama sunucusu Storage API ile siler; aşağıdaki
--   politika yalnızca 7 günden eski ve hiçbir kalan teklifin kullanmadığı
--   dosyaların silinmesine izin verir.

create extension if not exists pg_cron;

create or replace function public.purge_expired_quotes()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  delete from public.quotes
  where created_at < now() - interval '7 days'
    and dispatched_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.purge_expired_quotes() from public, anon, authenticated;

-- Bir PDF dosyası hâlâ kalan (silinmemiş) bir teklife ait mi?
-- Dosya adı: <user_id>/<...>_<teklif id'nin ilk 6 hanesi>.pdf
create or replace function public.quote_pdf_in_use(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.quotes q
    where q.user_id::text = split_part(p_name, '/', 1)
      and (
        right(q.pdf_url, length(p_name) + 8) = '/quotes/' || p_name
        or right(p_name, 11) = '_' || left(q.id::text, 6) || '.pdf'
      )
  );
$$;

revoke execute on function public.quote_pdf_in_use(text) from public;
grant execute on function public.quote_pdf_in_use(text) to anon, authenticated;

drop policy if exists "quotes_delete_expired" on storage.objects;
create policy "quotes_delete_expired"
  on storage.objects for delete
  to anon, authenticated
  using (
    bucket_id = 'quotes'
    and name not like 'demo/%'
    and created_at < now() - interval '7 days'
    and not public.quote_pdf_in_use(name)
  );

-- Her gece 03:00 (İstanbul) = 00:00 UTC
select cron.unschedule('purge-expired-quotes')
where exists (select 1 from cron.job where jobname = 'purge-expired-quotes');

select cron.schedule('purge-expired-quotes', '0 0 * * *', $$select public.purge_expired_quotes()$$);
