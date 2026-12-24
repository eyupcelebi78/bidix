import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgePercent, Calculator, Percent, FileSpreadsheet, FileStack, FileText, Receipt, Scissors, TrendingUp } from 'lucide-react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import { TOOLS, type ToolInfo } from '@/lib/tools'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'

const description =
  'Üyeliksiz ve ücretsiz online araçlar: PDF birleştirme ve ayırma; yüzde, KDV, indirim ve kâr marjı hesaplama; proforma fatura şablonları.'

export const metadata: Metadata = {
  title: 'Ücretsiz Online Araçlar: PDF ve Hesaplama',
  description,
  alternates: { canonical: '/araclar' },
  openGraph: { url: '/araclar', type: 'website', title: 'Ücretsiz Online Araçlar', description, images: [DEFAULT_OG_IMAGE] },
}

const ICONS: Record<string, typeof FileStack> = {
  'pdf-birlestirme': FileStack,
  'pdf-ayirma': Scissors,
  'yuzde-hesaplama': Calculator,
  'kdv-hesaplama': Receipt,
  'indirim-hesaplama': BadgePercent,
  'iskonto-hesaplama': Percent,
  'kar-marji-hesaplama': TrendingUp,
  'fiyat-teklifi-ornegi': FileText,
  'proforma-fatura-ornegi': FileText,
  'proforma-fatura-ornegi-excel': FileSpreadsheet,
}

const GROUPS: { id: ToolInfo['group']; title: string; text: string }[] = [
  {
    id: 'pdf',
    title: 'PDF araçları',
    text: 'PDF dosyalarını birleştir ya da sayfalarına ayır. İşlem tamamen tarayıcında yapılır; dosyaların hiçbir sunucuya yüklenmez.',
  },
  {
    id: 'hesap',
    title: 'Hesaplama araçları',
    text: 'Fiyat verirken en sık gereken hesaplar: yüzde, KDV, indirim, iskonto ve kâr marjı. Türkçe sayı biçimiyle (1.250,50) çalışır, formülü de gösterir.',
  },
  {
    id: 'sablon',
    title: 'Şablonlar',
    text: 'Fiyat teklifini ve proforma faturayı online doldurup PDF indir ya da Word ve formüllü Excel şablonunu ücretsiz al. Türkçe ve İngilizce.',
  },
]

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
          İşini kolaylaştıran küçük araçlar ve şablonlar. Üyelik istemez, ücretsizdir.
        </p>
        {GROUPS.map((g) => (
          <section key={g.id} className="mt-12" aria-labelledby={`grup-${g.id}`}>
            <h2 id={`grup-${g.id}`} className="text-xl font-semibold tracking-tight">{g.title}</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{g.text}</p>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TOOLS.filter((t) => t.group === g.id).map((t) => {
                const Icon = ICONS[t.slug] ?? FileStack
                return (
                  <li key={t.slug}>
                    <Link href={t.path} className="block h-full rounded-2xl border bg-card p-6 transition-colors hover:border-emerald-600/60">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <h3 className="mt-4 text-lg font-semibold tracking-tight">{t.name}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.short}</p>
                      <span className="mt-4 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400">{t.group === 'sablon' ? 'Şablonu aç →' : 'Aracı aç →'}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        <section className="mt-14 max-w-3xl" aria-labelledby="neden">
          <h2 id="neden" className="text-xl font-semibold tracking-tight">Bu araçlar neden ücretsiz ve üyeliksiz?</h2>
          <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground">
            <p>
              Bidix, küçük işletmelerin ve serbest çalışanların fiyat teklifi hazırlamasını kolaylaştırmak için yapılmış, kâr amacı gütmeyen bir
              araçtır. Teklif hazırlarken sık ihtiyaç duyulan işleri de ayrı araçlar olarak herkesin kullanımına açtık: teklif dosyalarını tek PDF’te
              toplamak, uzun bir PDF’ten yalnızca fiyat sayfasını çıkarmak, KDV’li ve KDV’siz tutarı bulmak, iskonto vermek ya da kâr marjını kontrol
              etmek gibi.
            </p>
            <p>
              Araçlar reklam, üyelik ya da e-posta istemez. PDF araçları dosyanı tarayıcının içinde işler; dosyan, adı ve içeriği sunucularımıza
              gönderilmez. Hesaplama araçları sonucu yazdıkça gösterir ve kullanılan formülü açıkça yazar, böylece sonucu kendin de kontrol edebilirsin.
            </p>
          </div>
        </section>

        <p className="mt-10 max-w-3xl text-sm text-muted-foreground">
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
