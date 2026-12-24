/** Sitenin herkese açık adresi ve SEO'da kullanılan ortak metinler. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.bidix.app').replace(/\/$/, '')

export const SITE_NAME = 'Bidix'
/** Varsayılan paylaşım görseli (src/app/opengraph-image.tsx) ve 512 px logo (src/app/logo.png). */
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'Bidix — Ücretsiz online fiyat teklifi hazırlama' }
export const LOGO_URL = '/logo.png'
export const SITE_TITLE = 'Bidix — Ücretsiz Online Fiyat Teklifi Hazırlama'
export const SITE_DESCRIPTION =
  'Ürün ve hizmetlerini yaz, profesyonel PDF fiyat teklifini saniyeler içinde indir. WhatsApp ile paylaş, müşterin linkten onaylasın. Kayıt gerekmez.'

/**
 * Kullanıcıyı yönlendirirken ve dışarıya bağlantı verirken kullanılacak site kökü.
 * Railway vekilinin arkasında sunucu isteği localhost:PORT olarak görür; bu yüzden
 * request.url / nextUrl.origin kullanılmaz, her zaman NEXT_PUBLIC_SITE_URL (yoksa
 * https://www.bidix.app) kullanılır. Yalnızca `next dev` ile geliştirmede, çalışılan
 * adres (localhost) kullanılır. Yerelde üretim derlemesiyle denerken
 * NEXT_PUBLIC_SITE_URL=http://localhost:3000 verilebilir.
 */
export function siteOrigin(request?: Request): string {
  if (process.env.NODE_ENV === 'development') {
    if (request) return new URL(request.url).origin
    if (typeof window !== 'undefined') return window.location.origin
  }
  return SITE_URL
}

/**
 * "next" parametresini yalnızca site içi bir yol ise kabul eder (açık yönlendirmeye karşı).
 * "//kotu.site", "/\\kotu.site", "https://…", kontrol karakterleri ve boş değer reddedilir.
 */
export function safeNextPath(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback
  try {
    const base = 'https://site.invalid'
    const u = new URL(raw, base)
    if (u.origin !== base) return fallback
    return `${u.pathname}${u.search}${u.hash}`
  } catch {
    return fallback
  }
}
