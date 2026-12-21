/** Sitenin herkese açık adresi ve SEO'da kullanılan ortak metinler. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.bidix.app').replace(/\/$/, '')

export const SITE_NAME = 'Bidix'
/** Varsayılan paylaşım görseli (src/app/opengraph-image.tsx) ve 512 px logo (src/app/logo.png). */
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'Bidix — Ücretsiz online fiyat teklifi hazırlama' }
export const LOGO_URL = '/logo.png'
export const SITE_TITLE = 'Bidix — Ücretsiz Online Fiyat Teklifi Hazırlama'
export const SITE_DESCRIPTION =
  'Ürün ve hizmetlerini yaz, profesyonel PDF fiyat teklifini saniyeler içinde indir. WhatsApp ile paylaş, müşterin linkten onaylasın. Kayıt gerekmez.'
