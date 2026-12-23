-- Instagram içerik taslakları: rehberlerden kaydırmalı post ve Reels.
-- Akış: günlük rehber görevi taslak (spec) ekler -> panelde görseller/video üretilir
-- -> site yöneticisi onaylar (status='approved') -> ig-publish zamanı gelince paylaşır.

alter table public.ig_posts
  add column if not exists kind text,
  add column if not exists guide_slug text,
  add column if not exists spec jsonb,
  add column if not exists media_urls text[],
  add column if not exists cover_url text,
  alter column media_url drop not null;

alter table public.ig_posts drop constraint if exists ig_posts_media_type_check;
alter table public.ig_posts add constraint ig_posts_media_type_check
  check (media_type in ('REELS', 'IMAGE', 'CAROUSEL'));

alter table public.ig_posts drop constraint if exists ig_posts_kind_check;
alter table public.ig_posts add constraint ig_posts_kind_check
  check (kind is null or kind in ('carousel', 'reel', 'image'));

-- Onaylanan/paylaşılan bir gönderinin medyası hazır olmalı.
alter table public.ig_posts drop constraint if exists ig_posts_media_ready_check;
alter table public.ig_posts add constraint ig_posts_media_ready_check
  check (status in ('draft', 'failed') or media_url is not null);

alter table public.ig_posts drop constraint if exists ig_posts_carousel_check;
alter table public.ig_posts add constraint ig_posts_carousel_check
  check (media_type <> 'CAROUSEL' or status in ('draft', 'failed')
         or coalesce(array_length(media_urls, 1), 0) between 2 and 10);

create index if not exists ig_posts_status_scheduled_idx on public.ig_posts (status, scheduled_at);

-- Site yöneticileri panelden taslakları görür, düzenler, onaylar, siler.
drop policy if exists ig_posts_admin_all on public.ig_posts;
create policy ig_posts_admin_all on public.ig_posts
  for all to authenticated
  using (public.is_site_admin())
  with check (public.is_site_admin());
grant select, insert, update, delete on public.ig_posts to authenticated;

-- Hashtag havuzu: her gönderide en fazla 5 tane (1 geniş, 2 orta, 2 konu/sektör).
create table if not exists public.ig_hashtags (
  tag text primary key check (tag ~ '^#[^[:space:]#]+$'),
  grp text not null check (grp in ('genis', 'orta', 'konu')),
  sector text,
  note text,
  created_at timestamptz not null default now()
);
alter table public.ig_hashtags enable row level security;
drop policy if exists ig_hashtags_admin_all on public.ig_hashtags;
create policy ig_hashtags_admin_all on public.ig_hashtags
  for all to authenticated
  using (public.is_site_admin())
  with check (public.is_site_admin());
grant select, insert, update, delete on public.ig_hashtags to authenticated;

-- Üretilen görseller/videolar herkese açık ig-media kovasına (Instagram oradan çeker).
drop policy if exists ig_media_admin_select on storage.objects;
create policy ig_media_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'ig-media' and public.is_site_admin());
drop policy if exists ig_media_admin_insert on storage.objects;
create policy ig_media_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'ig-media' and public.is_site_admin());
drop policy if exists ig_media_admin_update on storage.objects;
create policy ig_media_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'ig-media' and public.is_site_admin());
drop policy if exists ig_media_admin_delete on storage.objects;
create policy ig_media_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'ig-media' and public.is_site_admin());

insert into public.ig_hashtags (tag, grp, sector, note) values
  ('#girişimcilik', 'genis', null, 'Çok büyük; tek başına yetmez'),
  ('#küçükişletme', 'genis', null, null),
  ('#kobi', 'genis', null, null),
  ('#esnaf', 'genis', null, null),
  ('#girişimci', 'genis', null, null),
  ('#satış', 'orta', null, null),
  ('#müşteriilişkileri', 'orta', null, null),
  ('#işyönetimi', 'orta', null, null),
  ('#serbestçalışan', 'orta', null, null),
  ('#muhasebe', 'orta', null, 'Vergi, KDV, fatura konuları'),
  ('#ticaret', 'orta', null, null),
  ('#fiyatteklifi', 'konu', null, 'Ana konu etiketi'),
  ('#teklifformu', 'konu', null, null),
  ('#proformafatura', 'konu', 'muhasebe', null),
  ('#kdv', 'konu', 'muhasebe', null),
  ('#klimamontajı', 'konu', 'klima', null),
  ('#klimaservisi', 'konu', 'klima', null),
  ('#tadilat', 'konu', 'tadilat', null),
  ('#evtadilatı', 'konu', 'tadilat', null),
  ('#boyabadana', 'konu', 'boya', null),
  ('#dekorasyon', 'konu', 'boya', null),
  ('#webtasarım', 'konu', 'yazilim', null),
  ('#yazılım', 'konu', 'yazilim', null),
  ('#grafiktasarım', 'konu', 'tasarim', null),
  ('#temizlikşirketi', 'konu', 'temizlik', null),
  ('#nakliyat', 'konu', 'nakliyat', null),
  ('#evdenevenakliyat', 'konu', 'nakliyat', null),
  ('#catering', 'konu', 'yemek', null),
  ('#organizasyon', 'konu', 'etkinlik', null),
  ('#elektrikçi', 'konu', 'elektrik', null),
  ('#tesisat', 'konu', 'tesisat', null),
  ('#güvenlikkamerası', 'konu', 'guvenlik', null),
  ('#fotoğrafçı', 'konu', 'fotograf', null),
  ('#danışmanlık', 'konu', 'danismanlik', null),
  ('#mutfakdolabı', 'konu', 'mobilya', null),
  ('#mobilya', 'konu', 'mobilya', null),
  ('#peyzaj', 'konu', 'peyzaj', null),
  ('#çatıizolasyonu', 'konu', 'cati', null),
  ('#sosyalmedyayönetimi', 'konu', 'sosyal-medya', null),
  ('#matbaa', 'konu', 'matbaa', null)
on conflict (tag) do nothing;
