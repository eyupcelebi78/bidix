import type { Metadata } from 'next'
import Link from 'next/link'
import { MarginPriceCalculator } from '@/components/tools/extra-calculators'
import { SingleCalculator } from '@/components/tools/percent-calculator'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('kar-marji-hesaplama')
const description =
  'Kâr marjı hesaplama aracı: maliyet ve satış fiyatından kâr tutarını, kâr marjını ve maliyet üzerinden kâr oranını bul; hedef marja göre satış fiyatı hesapla.'

export const metadata: Metadata = toolMetadata(tool, 'Kâr Marjı Hesaplama — Marj ve Satış Fiyatı', description)

const faqs: Faq[] = [
  {
    q: 'Kâr marjı nasıl hesaplanır?',
    a: 'Kâr marjı = (satış fiyatı − maliyet) ÷ satış fiyatı × 100. 800 TL’ye alıp 1.000 TL’ye sattığın üründe kâr 200 TL, kâr marjı 200 ÷ 1.000 × 100 = %20’dir.',
  },
  {
    q: 'Kâr marjı ile maliyet üzerinden kâr oranı (markup) arasındaki fark nedir?',
    a: 'Kâr marjı kârı satış fiyatına, maliyet üzerinden kâr oranı ise maliyete böler. Aynı örnekte marj %20, maliyet üzerinden kâr oranı 200 ÷ 800 × 100 = %25’tir. “%25 kâr koydum” diyen biri aslında %20 marjla satıyordur; fiyat verirken hangisini kastettiğini netleştir.',
  },
  {
    q: 'Hedeflediğim marja göre satış fiyatı nasıl bulunur?',
    a: 'Satış fiyatı = maliyet ÷ (1 − hedef marj ÷ 100). 800 TL maliyetle %20 marj için 800 ÷ 0,80 = 1.000 TL. Maliyete %20 eklemek (960 TL) yalnızca %16,7 marj bırakır; sayfadaki ikinci hesaplayıcı bunu doğru yapar.',
  },
  {
    q: 'Kâr marjı %100’ü geçebilir mi?',
    a: 'Hayır. Kâr, satış fiyatından büyük olamayacağı için marj en fazla %100’e yaklaşır. Maliyet üzerinden kâr oranı ise %100’ü geçebilir: 500 TL’ye alıp 1.500 TL’ye satarsan oran %200, marj %66,67’dir.',
  },
  {
    q: 'Hesaba KDV’yi katmalı mıyım?',
    a: 'Marjı karşılaştırılabilir tutmak için maliyeti ve satış fiyatını aynı şekilde gir: ikisi de KDV hariç ya da ikisi de KDV dahil. İşletmeler için genellikle KDV hariç tutarlarla hesaplamak daha doğru sonuç verir.',
  },
]

export default function MarginPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['Kâr tutarı', 'Kâr marjı (kâr ÷ satış)', 'Maliyet üzerinden kâr oranı (kâr ÷ maliyet)', 'Hedef marja göre satış fiyatı', 'Formül gösterimi'],
      })}
      title="Kâr marjı hesaplama"
      intro="Maliyet ve satış fiyatını yaz; kâr tutarını, kâr marjını ve maliyet üzerinden kâr oranını ayrı ayrı gör. Hedeflediğin marja göre satış fiyatını da hesaplayabilirsin."
      steps={[
        <>Ürünün ya da hizmetin <b>maliyetini</b> ve <b>satış fiyatını</b> yaz.</>,
        <>Kâr tutarı, kâr marjı ve maliyet üzerinden kâr oranı yazdıkça görünür. Zarar ediyorsan sonuç “Zarar” olarak gösterilir.</>,
        <>Fiyat belirlemek için alttaki <b>Hedef kâr marjına göre satış fiyatı</b> hesaplayıcısına maliyeti ve istediğin marjı yaz.</>,
      ]}
      examples={
        <>
          <p>
            <b>Ürün satışı:</b> 800 TL’ye aldığın ürünü 1.000 TL’ye satarsan kâr 200 TL, kâr marjı %20, maliyet üzerinden kâr oranı %25.
          </p>
          <p>
            <b>Hizmet fiyatlama:</b> Bir işin malzeme ve işçilik maliyeti 12.000 TL ise %30 marj için satış fiyatı 17.142,86 TL olmalı. Maliyete %30
            eklemek (15.600 TL) yalnızca %23 marj bırakırdı.
          </p>
          <p>
            <b>İndirim payı:</b> %25 marjla sattığın üründe %10 indirim yaparsan marj %16,67’ye düşer. İndirimin etkisini görmek için{' '}
            <Link href="/araclar/indirim-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              indirim hesaplama
            </Link>{' '}
            ile yeni fiyatı bul ve buraya yaz.
          </p>
          <p>
            Fiyatın hazırsa{' '}
            <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Bidix ile ücretsiz teklif hazırla
            </Link>
            ; teklifte müşteri maliyetini değil, yalnızca satış fiyatını görür.
          </p>
        </>
      }
      faqs={faqs}
    >
      <div className="space-y-6">
        <SingleCalculator kind="kar" />
        <MarginPriceCalculator />
      </div>
    </ToolPage>
  )
}
