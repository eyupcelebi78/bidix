import type { Metadata } from 'next'
import { SITE_NAME, SITE_URL } from '@/lib/site'

export type ToolInfo = { slug: string; name: string; short: string; path: string; group: 'pdf' | 'hesap' | 'sablon' }

/** Araç sayfalarının içeriği en son bu tarihte gözden geçirildi (sayfada ve yapısal veride görünür). */
export const TOOLS_UPDATED = '2026-12-24'

export const TOOLS: ToolInfo[] = [
  {
    slug: 'pdf-birlestirme',
    name: 'PDF birleştirme',
    short: 'Birden fazla PDF dosyasını sırala ve tek PDF olarak indir. Dosyalar cihazından çıkmaz.',
    path: '/araclar/pdf-birlestirme',
    group: 'pdf',
  },
  {
    slug: 'pdf-ayirma',
    name: 'PDF ayırma',
    short: 'PDF’den istediğin sayfaları ayıkla, sayfa sil ya da her sayfayı ayrı PDF yap. Dosya cihazından çıkmaz.',
    path: '/araclar/pdf-ayirma',
    group: 'pdf',
  },
  {
    slug: 'yuzde-hesaplama',
    name: 'Yüzde hesaplama',
    short: 'Bir sayının yüzdesini, oranı ve yüzde artış-azalışı bul; zam, indirim ve kâr da tek yerde.',
    path: '/araclar/yuzde-hesaplama',
    group: 'hesap',
  },
  {
    slug: 'kdv-hesaplama',
    name: 'KDV hesaplama',
    short: 'KDV hariç tutardan KDV dahil tutarı ya da KDV dahil tutardan KDV’yi hesapla. %1, %10, %20.',
    path: '/araclar/kdv-hesaplama',
    group: 'hesap',
  },
  {
    slug: 'indirim-hesaplama',
    name: 'İndirim hesaplama',
    short: 'Yüzde indirimli fiyatı hazır oranlarla bul; eski ve yeni fiyattan indirim oranını hesapla.',
    path: '/araclar/indirim-hesaplama',
    group: 'hesap',
  },
  {
    slug: 'iskonto-hesaplama',
    name: 'İskonto hesaplama',
    short: 'Tek ya da çoklu iskontoyu (%10 + %5 gibi) uygula; net fiyatı, toplam iskonto oranını ve KDV dahil tutarı gör.',
    path: '/araclar/iskonto-hesaplama',
    group: 'hesap',
  },
  {
    slug: 'kar-marji-hesaplama',
    name: 'Kâr marjı hesaplama',
    short: 'Kâr tutarını, kâr marjını ve maliyet üzerinden kâr oranını hesapla; hedef marja göre satış fiyatı bul.',
    path: '/araclar/kar-marji-hesaplama',
    group: 'hesap',
  },
  {
    slug: 'fiyat-teklifi-ornegi',
    name: 'Fiyat teklifi örneği',
    short: 'Fiyat teklifini online doldurup PDF indir ya da boş Word ve formüllü Excel şablonunu al. Mesleğe göre hazır kalemler.',
    path: '/fiyat-teklifi-ornegi',
    group: 'sablon',
  },
  {
    slug: 'proforma-fatura-ornegi',
    name: 'Proforma fatura örneği',
    short: 'Proforma faturayı online doldurup PDF indir ya da boş Word, Excel ve PDF şablonunu al. Türkçe ve İngilizce.',
    path: '/proforma-fatura-ornegi',
    group: 'sablon',
  },
  {
    slug: 'proforma-fatura-ornegi-excel',
    name: 'Proforma fatura Excel şablonu',
    short: 'İskonto, KDV ve genel toplamı kendisi hesaplayan formüllü .xlsx şablonu. Makrosuz, A4’e tek sayfa.',
    path: '/proforma-fatura-ornegi-excel',
    group: 'sablon',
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
      dateModified: TOOLS_UPDATED,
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

/** Araç sayfası meta verisi: tekil başlık/açıklama, canonical ve araca özel paylaşım görseli. */
export function toolMetadata(tool: ToolInfo, title: string, description: string): Metadata {
  const image = { url: `/araclar/og/${tool.slug}`, width: 1200, height: 630, alt: title }
  return {
    title,
    description,
    alternates: { canonical: tool.path },
    openGraph: { url: tool.path, type: 'website', title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  }
}
