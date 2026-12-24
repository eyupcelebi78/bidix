import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Markdown } from '@/components/markdown'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import {
  contentPath,
  effectiveDescription,
  effectiveTitle,
  getPublishedPage,
  listPublishedPages,
  readingMinutes,
} from '@/lib/content-pages'
import { LOGO_URL, SITE_NAME, SITE_URL } from '@/lib/site'
import { TOOLS } from '@/lib/tools'

// Sayfalar ilk istekte oluşur, 5 dakikada bir tazelenir; editör kaydedince hemen yenilenir.
export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPublishedPage(slug)
  if (!page) return { title: 'Sayfa bulunamadı', robots: { index: false } }

  const title = effectiveTitle(page)
  const description = effectiveDescription(page)
  const url = contentPath(page.slug)
  return {
    // Arama başlığı tam haliyle kullanılır (marka eki eklenmez).
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'article',
      url,
      title,
      description,
      publishedTime: page.published_at ?? undefined,
      modifiedTime: page.updated_at,
      authors: [page.author_name],
      images: [
        page.cover_image_url
          ? { url: page.cover_image_url, alt: page.title }
          : { url: `${url}/og`, width: 1200, height: 630, alt: page.title },
      ],
    },
    twitter: { card: 'summary_large_image', title, description, images: [page.cover_image_url || `${url}/og`] },
  }
}

const dateFmt = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' })

export default async function RehberPage({ params }: Props) {
  const { slug } = await params
  const page = await getPublishedPage(slug)
  if (!page) notFound()

  const related = (await listPublishedPages(20)).filter((p) => p.slug !== page.slug && !p.noindex).slice(0, 3)
  const url = `${SITE_URL}${contentPath(page.slug)}`
  const published = page.published_at ?? page.created_at
  const updatedLater = new Date(page.updated_at).getTime() - new Date(published).getTime() > 24 * 3600 * 1000

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: page.title,
      description: effectiveDescription(page),
      url,
      mainEntityOfPage: url,
      inLanguage: 'tr-TR',
      datePublished: published,
      dateModified: page.updated_at,
      author: { '@type': 'Organization', name: page.author_name, url: SITE_URL },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}${LOGO_URL}` },
      ...(page.cover_image_url ? { image: [page.cover_image_url] } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Rehber', item: `${SITE_URL}/rehber` },
        { '@type': 'ListItem', position: 3, name: page.title, item: url },
      ],
    },
  ]

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Konum" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-foreground">Ana sayfa</Link></li>
            <li aria-hidden>/</li>
            <li><Link href="/rehber" className="hover:text-foreground">Rehber</Link></li>
          </ol>
        </nav>

        <article className="mt-6">
          <header>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{page.title}</h1>
            {page.excerpt && <p className="mt-4 text-lg leading-relaxed text-muted-foreground text-pretty">{page.excerpt}</p>}
            <p className="mt-5 text-sm text-muted-foreground">
              {page.author_name} · <time dateTime={published}>{dateFmt.format(new Date(published))}</time>
              {updatedLater && (
                <>
                  {' '}· Güncellendi: <time dateTime={page.updated_at}>{dateFmt.format(new Date(page.updated_at))}</time>
                </>
              )}
              {' '}· {readingMinutes(page.body)} dk okuma
            </p>
          </header>

          {page.cover_image_url && /^https?:\/\//.test(page.cover_image_url) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={page.cover_image_url} alt={page.title} className="mt-8 w-full rounded-2xl border" />
          )}

          <div className="mt-6">
            <Markdown>{page.body}</Markdown>
          </div>
        </article>

        <aside className="mt-14 rounded-2xl border bg-emerald-50 p-6 dark:bg-emerald-950/30 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight">Teklifini şimdi hazırla</h2>
          <p className="mt-2 text-muted-foreground">
            Kalemleri yaz, profesyonel PDF teklifin saniyeler içinde hazır. Kayıt gerekmez.
          </p>
          <Link
            href="/?teklif=1"
            className="mt-5 inline-flex rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Ücretsiz teklif oluştur
          </Link>
        </aside>

        <section className="mt-14" aria-labelledby="araclar">
          <h2 id="araclar" className="text-xl font-semibold tracking-tight">Teklif hazırlarken işine yarayacak ücretsiz araçlar</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {TOOLS.map((t) => (
              <li key={t.slug}>
                <Link href={t.path} className="block rounded-xl border px-4 py-3 hover:bg-muted/50">
                  <span className="font-medium">{t.name}</span>
                  <span className="mt-0.5 block line-clamp-1 text-sm text-muted-foreground">{t.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {related.length > 0 && (
          <section className="mt-14" aria-labelledby="ilgili">
            <h2 id="ilgili" className="text-xl font-semibold tracking-tight">İlgili rehberler</h2>
            <ul className="mt-4 divide-y rounded-2xl border">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={contentPath(r.slug)} className="block px-5 py-4 hover:bg-muted/50">
                    <span className="font-medium">{r.title}</span>
                    {r.excerpt && <span className="mt-1 block line-clamp-1 text-sm text-muted-foreground">{r.excerpt}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
