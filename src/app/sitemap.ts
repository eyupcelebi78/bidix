import type { MetadataRoute } from 'next'
import { contentPath, listPublishedPages } from '@/lib/content-pages'
import { SITE_URL } from '@/lib/site'
import { TOOLS, TOOLS_UPDATED } from '@/lib/tools'

// Yeni rehber yayınlanınca editör kaydı bunu yeniler; ayrıca saatte bir tazelenir.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = (await listPublishedPages(5000)).filter((p) => !p.noindex)
  const latest = pages[0]?.updated_at

  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/rehber`, lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    ...pages.map((p) => ({
      url: `${SITE_URL}${contentPath(p.slug)}`,
      lastModified: p.updated_at,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/gizlilik`, lastModified: '2026-12-24', changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/araclar`, lastModified: TOOLS_UPDATED, changeFrequency: 'monthly', priority: 0.7 },
    ...TOOLS.map((t) => ({ url: `${SITE_URL}${t.path}`, lastModified: TOOLS_UPDATED, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${SITE_URL}/register`, changeFrequency: 'monthly', priority: 0.4 },
  ]
}
