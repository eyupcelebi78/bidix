'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { accentFor, parseSpec } from '@/lib/ig/spec'
import { renderCarousel, renderReelCover, renderReelVideo } from '@/lib/ig/render'

type Result = { ok: true } | { ok: false; error: string }

async function requireAdmin() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { supabase, error: 'Oturum bulunamadı, tekrar giriş yap.' }
  const { data: isAdmin } = await supabase.rpc('is_site_admin')
  if (!isAdmin) return { supabase, error: 'Bu işlem için yetkin yok.' }
  return { supabase, error: null }
}

const id = z.string().uuid()
const BUCKET = 'ig-media'

// Aynı gönderi için aynı anda iki üretim başlamasın (tek sunucu süreci).
const rendering = new Set<string>()

/** Taslaktaki metinlerden görselleri/videoyu üretir ve ig-media kovasına yükler. */
export async function renderIgPost(postId: string): Promise<Result> {
  if (!id.safeParse(postId).success) return { ok: false, error: 'Geçersiz kayıt.' }
  const { supabase, error } = await requireAdmin()
  if (error) return { ok: false, error }
  if (rendering.has(postId)) return { ok: false, error: 'Bu gönderi zaten hazırlanıyor.' }

  const { data: post, error: e1 } = await supabase.from('ig_posts').select('*').eq('id', postId).maybeSingle()
  if (e1 || !post) return { ok: false, error: 'Kayıt bulunamadı.' }
  if (!['draft', 'failed'].includes(post.status)) return { ok: false, error: 'Onaylanmış gönderi yeniden üretilemez; önce onayı geri al.' }
  const spec = parseSpec(post.spec)
  if (!spec) return { ok: false, error: 'Taslak içeriği eksik veya hatalı.' }

  rendering.add(postId)
  try {
    const accent = accentFor(post.guide_slug || postId)
    const stamp = Date.now()
    const upload = async (name: string, body: Buffer, contentType: string) => {
      const path = `${postId}/${stamp}-${name}`
      const { error: up } = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: true })
      if (up) throw new Error(`Yükleme hatası: ${up.message}`)
      return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    }

    let patch: Record<string, unknown>
    if (spec.kind === 'carousel') {
      const slides = await renderCarousel(spec, accent)
      const urls: string[] = []
      for (let i = 0; i < slides.length; i++) urls.push(await upload(`slide-${i + 1}.jpg`, slides[i], 'image/jpeg'))
      patch = { media_type: 'CAROUSEL', kind: 'carousel', media_url: urls[0], media_urls: urls, cover_url: null }
    } else {
      const cover = await renderReelCover(spec, accent)
      const coverUrl = await upload('cover.jpg', cover, 'image/jpeg')
      const { video } = await renderReelVideo(spec, accent)
      const videoUrl = await upload('reel.mp4', video, 'video/mp4')
      patch = { media_type: 'REELS', kind: 'reel', media_url: videoUrl, media_urls: null, cover_url: coverUrl }
    }

    // Eski dosyaları temizle (yalnızca bu gönderinin klasörü)
    const { data: files } = await supabase.storage.from(BUCKET).list(postId)
    const old = (files ?? []).filter((f) => !f.name.startsWith(`${stamp}-`)).map((f) => `${postId}/${f.name}`)
    if (old.length) await supabase.storage.from(BUCKET).remove(old)

    const { error: e2 } = await supabase
      .from('ig_posts')
      .update({ ...patch, status: 'draft', error: null, updated_at: new Date().toISOString() })
      .eq('id', postId)
    if (e2) return { ok: false, error: e2.message }
    revalidatePath('/instagram')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Üretim başarısız.' }
  } finally {
    rendering.delete(postId)
  }
}

const editSchema = z.object({
  id,
  caption: z.string().max(2200, 'Açıklama en fazla 2200 karakter.'),
  scheduled_at: z.string().datetime({ offset: true }),
})

export async function saveIgPost(input: z.infer<typeof editSchema>): Promise<Result> {
  const parsed = editSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Geçersiz veri.' }
  const hashtags = parsed.data.caption.match(/(^|\s)#[^\s#]+/g) ?? []
  if (hashtags.length > 5) return { ok: false, error: `En fazla 5 hashtag kullan (şu an ${hashtags.length}).` }
  const { supabase, error } = await requireAdmin()
  if (error) return { ok: false, error }
  const { error: e } = await supabase
    .from('ig_posts')
    .update({ caption: parsed.data.caption, scheduled_at: parsed.data.scheduled_at, updated_at: new Date().toISOString() })
    .eq('id', parsed.data.id)
    .in('status', ['draft', 'failed', 'approved'])
  if (e) return { ok: false, error: e.message }
  revalidatePath('/instagram')
  return { ok: true }
}

export async function setIgApproval(postId: string, approve: boolean): Promise<Result> {
  if (!id.safeParse(postId).success) return { ok: false, error: 'Geçersiz kayıt.' }
  const { supabase, error } = await requireAdmin()
  if (error) return { ok: false, error }
  const { data: post } = await supabase.from('ig_posts').select('status, media_url').eq('id', postId).maybeSingle()
  if (!post) return { ok: false, error: 'Kayıt bulunamadı.' }
  if (approve) {
    if (!post.media_url) return { ok: false, error: 'Önce görselleri/videoyu oluştur.' }
    if (!['draft', 'failed'].includes(post.status)) return { ok: false, error: 'Bu gönderi zaten işlemde.' }
  } else if (post.status !== 'approved') {
    return { ok: false, error: 'Paylaşım başladıktan sonra onay geri alınamaz.' }
  }
  const { error: e } = await supabase
    .from('ig_posts')
    .update({ status: approve ? 'approved' : 'draft', error: null, updated_at: new Date().toISOString() })
    .eq('id', postId)
    .eq('status', post.status)
  if (e) return { ok: false, error: e.message }
  revalidatePath('/instagram')
  return { ok: true }
}

export async function deleteIgPost(postId: string): Promise<Result> {
  if (!id.safeParse(postId).success) return { ok: false, error: 'Geçersiz kayıt.' }
  const { supabase, error } = await requireAdmin()
  if (error) return { ok: false, error }
  const { data: post } = await supabase.from('ig_posts').select('status').eq('id', postId).maybeSingle()
  if (!post) return { ok: false, error: 'Kayıt bulunamadı.' }
  if (!['draft', 'failed', 'approved'].includes(post.status)) return { ok: false, error: 'İşlemdeki gönderi silinemez.' }
  const { data: files } = await supabase.storage.from(BUCKET).list(postId)
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => `${postId}/${f.name}`))
  const { error: e } = await supabase.from('ig_posts').delete().eq('id', postId)
  if (e) return { ok: false, error: e.message }
  revalidatePath('/instagram')
  return { ok: true }
}
