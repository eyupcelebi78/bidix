-- IndexNow: bir rehber yayınlandığında (editörden veya doğrudan SQL ile)
-- Bing, Yandex vb. arama motorlarına anında bildirir.
-- Anahtar herkese açık olacak şekilde tasarlanmıştır: https://www.bidix.app/434caeded037f955d4fa189e57cedcbb.txt

create extension if not exists pg_net with schema extensions;

create or replace function public.indexnow_submit(urls text[])
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  return net.http_post(
    url := 'https://api.indexnow.org/indexnow',
    headers := '{"Content-Type": "application/json; charset=utf-8"}'::jsonb,
    body := jsonb_build_object(
      'host', 'www.bidix.app',
      'key', '434caeded037f955d4fa189e57cedcbb',
      'keyLocation', 'https://www.bidix.app/434caeded037f955d4fa189e57cedcbb.txt',
      'urlList', to_jsonb(urls)
    )
  );
end;
$$;

revoke all on function public.indexnow_submit(text[]) from public, anon, authenticated;

create or replace function public.content_pages_indexnow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'published' and not new.noindex
     and (tg_op = 'INSERT' or old.status is distinct from new.status
          or old.body is distinct from new.body or old.title is distinct from new.title
          or old.slug is distinct from new.slug) then
    begin
      perform public.indexnow_submit(array[
        'https://www.bidix.app/rehber/' || new.slug,
        'https://www.bidix.app/rehber'
      ]);
    exception when others then
      -- Bildirim başarısız olsa bile kayıt engellenmesin.
      raise warning 'IndexNow bildirimi başarısız: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;

revoke all on function public.content_pages_indexnow() from public, anon, authenticated;

drop trigger if exists content_pages_indexnow on public.content_pages;
create trigger content_pages_indexnow
  after insert or update on public.content_pages
  for each row execute function public.content_pages_indexnow();
