import { createPublicClient } from '@/lib/supabase/public'

export type ContentPage = {
  id: string
  slug: string
  title: string
  seo_title: string | null
  meta_description: string | null
  excerpt: string | null
  body: string
  cover_image_url: string | null
  author_name: string
  noindex: boolean
  status: 'draft' | 'published'
  published_at: string | null
  created_at: string
  updated_at: string
}

export type ContentPageSummary = Pick<
  ContentPage,
  'id' | 'slug' | 'title' | 'excerpt' | 'meta_description' | 'published_at' | 'updated_at' | 'noindex'
>

export const CONTENT_BASE_PATH = '/rehber'

export function contentPath(slug: string) {
  return `${CONTENT_BASE_PATH}/${slug}`
}

const SUMMARY_COLUMNS = 'id, slug, title, excerpt, meta_description, published_at, updated_at, noindex'

/** Yayındaki tüm sayfalar (en yeni önce). Hata olursa boş liste döner. */
export async function listPublishedPages(limit = 200): Promise<ContentPageSummary[]> {
  try {
    const { data, error } = await createPublicClient()
      .from('content_pages')
      .select(SUMMARY_COLUMNS)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return (data ?? []) as ContentPageSummary[]
  } catch (e) {
    console.error('[content] listPublishedPages', e)
    return []
  }
}

export async function getPublishedPage(slug: string): Promise<ContentPage | null> {
  if (!isValidSlug(slug)) return null
  const { data, error } = await createPublicClient()
    .from('content_pages')
    .select('*')
    .eq('status', 'published')
    .eq('slug', slug)
    .maybeSingle()
  if (error) {
    console.error('[content] getPublishedPage', error)
    throw error
  }
  return data as ContentPage | null
}

// ── Yardımcılar ────────────────────────────────────────────

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

/** "Klima Montajı Fiyat Teklifi" → "klima-montaji-fiyat-teklifi" */
export function slugify(input: string) {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]|i̇/g, (c) => TR_MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}

export function isValidSlug(slug: string) {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 80
}

/** Markdown'dan düz metin (kelime sayımı ve otomatik açıklama için). */
export function markdownToText(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function wordCount(md: string) {
  const t = markdownToText(md)
  return t ? t.split(' ').length : 0
}

export function readingMinutes(md: string) {
  return Math.max(1, Math.round(wordCount(md) / 200))
}

/** Arama sonucunda görünecek açıklama: girilmişse o, yoksa özet, yoksa metnin başı. */
export function effectiveDescription(p: Pick<ContentPage, 'meta_description' | 'excerpt' | 'body'>) {
  const raw = p.meta_description?.trim() || p.excerpt?.trim() || markdownToText(p.body)
  return raw.length > 160 ? raw.slice(0, 157).replace(/\s+\S*$/, '') + '…' : raw
}

export function effectiveTitle(p: Pick<ContentPage, 'seo_title' | 'title'>) {
  return p.seo_title?.trim() || p.title.trim()
}

export type SeoCheck = { level: 'ok' | 'warn' | 'error'; label: string }

/**
 * Editör için SEO kontrolleri. Eşikler claude-seo kalite kapılarından:
 * başlık 30–60 karakter, açıklama 120–160, rehber sayfası en az 600 kelime,
 * tek H1 (sayfa başlığı), alt başlıklar, görsellerde alt metin, iç link.
 */
export function analyzeContent(p: {
  title: string
  seo_title: string
  meta_description: string
  slug: string
  body: string
}): SeoCheck[] {
  const checks: SeoCheck[] = []
  const title = (p.seo_title || p.title).trim()
  const desc = p.meta_description.trim()
  const words = wordCount(p.body)

  if (!title) checks.push({ level: 'error', label: 'Başlık boş.' })
  else if (title.length < 30) checks.push({ level: 'warn', label: `Arama başlığı kısa (${title.length}/30–60 karakter).` })
  else if (title.length > 60) checks.push({ level: 'warn', label: `Arama başlığı uzun, Google kesebilir (${title.length}/60).` })
  else checks.push({ level: 'ok', label: `Arama başlığı uygun uzunlukta (${title.length}).` })

  if (!desc) checks.push({ level: 'warn', label: 'Meta açıklama boş; Google metinden kendisi seçer.' })
  else if (desc.length < 120) checks.push({ level: 'warn', label: `Meta açıklama kısa (${desc.length}/120–160).` })
  else if (desc.length > 160) checks.push({ level: 'warn', label: `Meta açıklama uzun (${desc.length}/160).` })
  else checks.push({ level: 'ok', label: `Meta açıklama uygun (${desc.length}).` })
  if (desc && title && desc.toLocaleLowerCase('tr').startsWith(title.toLocaleLowerCase('tr')))
    checks.push({ level: 'warn', label: 'Açıklama başlığı tekrar ederek başlıyor; farklı bir cümleyle aç.' })

  if (!isValidSlug(p.slug)) checks.push({ level: 'error', label: 'Adres (slug) yalnızca küçük harf, rakam ve tire içermeli.' })
  else if (p.slug.split('-').length > 7) checks.push({ level: 'warn', label: 'Adres çok uzun; 3–6 kelime yeterli.' })

  if (words < 300) checks.push({ level: 'error', label: `İçerik çok kısa (${words} kelime). En az 600 önerilir; 300 altı “zayıf içerik” sayılır.` })
  else if (words < 600) checks.push({ level: 'warn', label: `İçerik ${words} kelime; rehber sayfası için 600+ önerilir.` })
  else checks.push({ level: 'ok', label: `İçerik uzunluğu iyi (${words} kelime).` })

  if (/^#\s/m.test(p.body)) checks.push({ level: 'warn', label: 'Metinde “# ” (H1) var; sayfa başlığı zaten H1. Alt başlıklar için “## ” kullan.' })
  const h2 = (p.body.match(/^##\s/gm) ?? []).length
  if (h2 < 2) checks.push({ level: 'warn', label: 'En az 2 alt başlık (“## ”) ekle; hem okuru hem Google’ı yönlendirir.' })
  else checks.push({ level: 'ok', label: `${h2} alt başlık var.` })

  const imgs = p.body.match(/!\[([^\]]*)\]\(/g) ?? []
  if (imgs.some((m) => m === '![](')) checks.push({ level: 'warn', label: 'Alt metni boş görsel var: ![açıklama](adres) şeklinde yaz.' })

  if (!/\]\((\/|https:\/\/(www\.)?bidix\.app)/.test(p.body))
    checks.push({ level: 'warn', label: 'Site içi link yok; ilgili rehberlere veya teklif aracına (/) bağlantı ver.' })

  return checks
}
