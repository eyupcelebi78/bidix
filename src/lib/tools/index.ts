import { SITE_NAME, SITE_URL } from '@/lib/site'

export type ToolInfo = { slug: string; name: string; short: string; path: string }

export const TOOLS: ToolInfo[] = [
  {
    slug: 'pdf-birlestirme',
    name: 'PDF birleştirme',
    short: 'Birden fazla PDF dosyasını sırala ve tek PDF olarak indir. Dosyalar cihazından çıkmaz.',
    path: '/araclar/pdf-birlestirme',
  },
  {
    slug: 'pdf-ayirma',
    name: 'PDF ayırma',
    short: 'PDF’den istediğin sayfaları ayıkla, sayfa sil ya da her sayfayı ayrı PDF yap. Dosya cihazından çıkmaz.',
    path: '/araclar/pdf-ayirma',
  },
  {
    slug: 'yuzde-hesaplama',
    name: 'Yüzde hesaplama',
    short: 'Yüzde, oran, değişim, zincirleme iskonto, zam ve kâr marjını yazdıkça hesapla.',
    path: '/araclar/yuzde-hesaplama',
  },
]

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug)!

/** Araç sayfaları için WebApplication + BreadcrumbList yapısal verisi (puan/yorum yok). */
export function toolJsonLd(tool: ToolInfo, opts: { description: string; features: string[] }) {
  const url = `${SITE_URL}${tool.path}`
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${tool.name} — ${SITE_NAME}`,
      url,
      description: opts.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Tüm işletim sistemleri',
      browserRequirements: 'JavaScript destekli güncel bir web tarayıcısı',
      inLanguage: 'tr-TR',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
      featureList: opts.features,
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Araçlar', item: `${SITE_URL}/araclar` },
        { '@type': 'ListItem', position: 3, name: tool.name, item: url },
      ],
    },
  ]
}
