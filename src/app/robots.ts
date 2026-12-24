import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Panel, API ve müşteriye özel teklif linkleri aranmasın.
        disallow: [
          '/api/',
          '/auth/',
          '/t/',
          '/dashboard',
          '/products',
          '/companies',
          '/signatures',
          '/templates',
          '/quotes',
          '/ekstre',
          '/icerik',
          '/instagram',
          '/istatistik',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
