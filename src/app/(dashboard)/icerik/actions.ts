'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { contentPath, isValidSlug } from '@/lib/content-pages'

const schema = z.object({
  id: z.string().uuid().nullable(),
  slug: z.string().trim().refine(isValidSlug, 'Adres yalnızca küçük harf, rakam ve tire içermeli (3–80 karakter).'),
  title: z.string().trim().min(3, 'Başlık en az 3 karakter olmalı.').max(120),
  seo_title: z.string().trim().max(70, 'Arama başlığı en fazla 70 karakter.'),
  meta_description: z.string().trim().max(200, 'Meta açıklama en fazla 200 karakter.'),
  excerpt: z.string().trim().max(300, 'Özet en fazla 300 karakter.'),
  body: z.string().max(100_000),
  cover_image_url: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'Kapak görseli https:// ile başlayan bir adres olmalı.'),
  author_name: z.string().trim().min(2).max(80),
  noindex: z.boolean(),
  status: z.enum(['draft', 'published']),
})

export type ContentInput = z.infer<typeof schema>
export type SaveResult = { ok: true; id: string; slug: string } | { ok: false; error: string }

async function requireAdmin() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { supabase, error: 'Oturum bulunamadı, tekrar giriş yap.' as const }
  const { data: isAdmin } = await supabase.rpc('is_site_admin')
  if (!isAdmin) return { supabase, error: 'Bu işlem için yetkin yok.' as const }
  return { supabase, userId: auth.user.id, error: null }
}

function refresh(...slugs: (string | null | undefined)[]) {
  for (const s of new Set(slugs.filter(Boolean) as string[])) revalidatePath(contentPath(s))
  revalidatePath('/rehber')
  revalidatePath('/sitemap.xml')
}

export async function saveContentPage(input: ContentInput): Promise<SaveResult> {
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Geçersiz veri.' }
  const v = parsed.data

  const { supabase, userId, error } = await requireAdmin()
  if (error) return { ok: false, error }

  const row = {
    slug: v.slug,
    title: v.title,
    seo_title: v.seo_title || null,
    meta_description: v.meta_description || null,
    excerpt: v.excerpt || null,
    body: v.body,
    cover_image_url: v.cover_image_url || null,
    author_name: v.author_name,
    noindex: v.noindex,
    status: v.status,
  }

  let oldSlug: string | null = null
  let res
  if (v.id) {
    const { data: prev } = await supabase.from('content_pages').select('slug').eq('id', v.id).maybeSingle()
    oldSlug = prev?.slug ?? null
    res = await supabase.from('content_pages').update(row).eq('id', v.id).select('id, slug').single()
  } else {
    res = await supabase.from('content_pages').insert({ ...row, created_by: userId }).select('id, slug').single()
  }

  if (res.error) {
    if (res.error.code === '23505') return { ok: false, error: 'Bu adres (slug) başka bir sayfada kullanılıyor.' }
    console.error('[content] save', res.error)
    return { ok: false, error: 'Kaydedilemedi, tekrar dene.' }
  }

  refresh(res.data.slug, oldSlug)
  return { ok: true, id: res.data.id, slug: res.data.slug }
}

export async function deleteContentPage(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: 'Geçersiz kayıt.' }
  const { supabase, error } = await requireAdmin()
  if (error) return { ok: false, error }
  const { data, error: delErr } = await supabase.from('content_pages').delete().eq('id', id).select('slug').maybeSingle()
  if (delErr) return { ok: false, error: 'Silinemedi, tekrar dene.' }
  refresh(data?.slug)
  return { ok: true }
}
