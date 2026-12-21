import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import { contentPath, listPublishedPages } from '@/lib/content-pages'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Teklif Hazırlama Rehberi',
  description:
    'Fiyat teklifi, proforma ve teklif formu hazırlamaya dair pratik rehberler, örnekler ve şablonlar. Küçük işletmeler için adım adım anlatım.',
  alternates: { canonical: '/rehber' },
  openGraph: { url: '/rehber', type: 'website', images: [DEFAULT_OG_IMAGE] },
}

export default async function RehberIndex() {
  const pages = (await listPublishedPages()).filter((p) => !p.noindex)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Teklif Hazırlama Rehberi',
    url: `${SITE_URL}/rehber`,
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: pages.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}${contentPath(p.slug)}`,
        name: p.title,
      })),
    },
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Teklif hazırlama rehberi</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground text-pretty">
          Fiyat teklifi, proforma ve teklif formu hazırlarken işine yarayacak pratik anlatımlar ve örnekler.
        </p>

        {pages.length === 0 ? (
          <p className="mt-12 text-muted-foreground">Yakında burada rehberler olacak.</p>
        ) : (
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {pages.map((p) => (
              <li key={p.id}>
                <Link
                  href={contentPath(p.slug)}
                  className="block h-full rounded-2xl border bg-card p-6 transition-colors hover:border-emerald-600/60"
                >
                  <h2 className="text-lg font-semibold tracking-tight">{p.title}</h2>
                  {(p.excerpt || p.meta_description) && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {p.excerpt || p.meta_description}
                    </p>
                  )}
                  <span className="mt-4 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400">Oku →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
