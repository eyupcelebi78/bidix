-- İçerik (rehber) sayfaları: editör panelden yazar, /rehber/[slug] kendiliğinden oluşur.

-- Site yöneticileri: yalnızca bu tablodaki kullanıcılar içerik yazabilir.
create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.site_admins enable row level security;

-- Kullanıcı yalnızca kendisinin yönetici olup olmadığını görebilir.
drop policy if exists "site_admins_select_self" on public.site_admins;
create policy "site_admins_select_self" on public.site_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.site_admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

create table if not exists public.content_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 80),
  title text not null check (length(title) between 3 and 120),        -- sayfadaki H1
  seo_title text check (seo_title is null or length(seo_title) <= 70),  -- <title>, boşsa title
  meta_description text check (meta_description is null or length(meta_description) <= 200),
  excerpt text check (excerpt is null or length(excerpt) <= 300),       -- liste ve giriş metni
  body text not null default '',                                        -- Markdown
  cover_image_url text,
  author_name text not null default 'Bidix Ekibi',
  noindex boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create index if not exists content_pages_published_idx
  on public.content_pages (published_at desc)
  where status = 'published';

-- updated_at ve ilk yayın tarihi otomatik tutulur.
create or replace function public.content_pages_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists content_pages_touch on public.content_pages;
create trigger content_pages_touch
  before insert or update on public.content_pages
  for each row execute function public.content_pages_touch();

alter table public.content_pages enable row level security;

-- Ziyaretçi yalnızca yayındaki sayfaları görür; yönetici taslakları da görür.
-- (anon is_site_admin() çalıştıramadığı için iki ayrı politika.)
drop policy if exists "content_pages_public_read" on public.content_pages;
create policy "content_pages_public_read" on public.content_pages
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "content_pages_admin_read" on public.content_pages;
create policy "content_pages_admin_read" on public.content_pages
  for select to authenticated
  using ((select public.is_site_admin()));

drop policy if exists "content_pages_admin_insert" on public.content_pages;
create policy "content_pages_admin_insert" on public.content_pages
  for insert to authenticated
  with check ((select public.is_site_admin()));

drop policy if exists "content_pages_admin_update" on public.content_pages;
create policy "content_pages_admin_update" on public.content_pages
  for update to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

drop policy if exists "content_pages_admin_delete" on public.content_pages;
create policy "content_pages_admin_delete" on public.content_pages
  for delete to authenticated
  using ((select public.is_site_admin()));

-- Yönetici eklemek için (SQL Editor'de bir kez):
--   insert into public.site_admins (user_id)
--   select id from auth.users where email = 'ornek@eposta.com'
--   on conflict do nothing;
