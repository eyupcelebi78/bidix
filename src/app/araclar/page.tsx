import type { Metadata } from 'next'
import Link from 'next/link'
import { Calculator, FileStack, Scissors } from 'lucide-react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import { TOOLS } from '@/lib/tools'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'

const description =
  'Üyeliksiz ve ücretsiz online araçlar: PDF birleştirme, PDF ayırma ve yüzde hesaplama. Dosyaların cihazından çıkmaz, sonuçlar yazdıkça hesaplanır.'

export const metadata: Metadata = {
  title: 'Ücretsiz Araçlar: PDF Birleştirme, PDF Ayırma, Yüzde Hesaplama',
  description,
  alternates: { canonical: '/araclar' },
  openGraph: { url: '/araclar', type: 'website', title: 'Ücretsiz Online Araçlar', description, images: [DEFAULT_OG_IMAGE] },
}

const ICONS: Record<string, typeof FileStack> = { 'pdf-birlestirme': FileStack, 'pdf-ayirma': Scissors, 'yuzde-hesaplama': Calculator }

export default function ToolsIndex() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Ücretsiz online araçlar',
      url: `${SITE_URL}/araclar`,
      description,
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: TOOLS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}${t.path}`, name: t.name })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Araçlar', item: `${SITE_URL}/araclar` },
      ],
    },
  ]

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ücretsiz online araçlar</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground text-pretty">
          İşini kolaylaştıran küçük araçlar. Üyelik istemez, ücretsizdir ve tarayıcında çalışır.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => {
            const Icon = ICONS[t.slug] ?? FileStack
            return (
              <li key={t.slug}>
                <Link href={t.path} className="block h-full rounded-2xl border bg-card p-6 transition-colors hover:border-emerald-600/60">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.short}</p>
                  <span className="mt-4 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400">Aracı aç →</span>
                </Link>
              </li>
            )
          })}
        </ul>
        <p className="mt-10 text-sm text-muted-foreground">
          Fiyat teklifi mi hazırlıyorsun?{' '}
          <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
            Bidix ile ücretsiz teklif hazırla
          </Link>{' '}
          ya da{' '}
          <Link href="/rehber" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
            teklif rehberlerine
          </Link>{' '}
          göz at.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
