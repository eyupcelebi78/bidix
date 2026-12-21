import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Bidix — Ücretsiz Fiyat Teklifi Hazırlama',
    short_name: 'Bidix',
    description: 'Fiyat teklifini saniyeler içinde hazırla, PDF olarak paylaş. Tamamen ücretsiz.',
    lang: 'tr',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#059669',
    icons: [
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  }
}
