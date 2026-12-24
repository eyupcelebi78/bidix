import type { Metadata } from 'next'
import Link from 'next/link'
import { OriginalPriceCalculator } from '@/components/tools/extra-calculators'
import { SingleCalculator } from '@/components/tools/percent-calculator'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('indirim-hesaplama')
const description =
  'İndirim hesaplama aracı: indirimli fiyatı ve indirim tutarını bul, %10 + %5 gibi zincirleme iskontoyu hesapla, indirimli fiyattan eski fiyata dön.'

export const metadata: Metadata = toolMetadata(tool, 'İndirim Hesaplama — İskonto ve İndirimli Fiyat', description)

const faqs: Faq[] = [
  {
    q: 'İndirimli fiyat nasıl hesaplanır?',
    a: 'Fiyatı (1 − indirim oranı ÷ 100) ile çarparsın. 1.250 TL’ye %20 indirim: 1.250 × 0,80 = 1.000 TL. İndirim tutarı ise 1.250 × 20 ÷ 100 = 250 TL’dir.',
  },
  {
    q: '%10 + %5 iskonto neden %15 değil?',
    a: 'Zincirleme iskontoda ikinci oran ilk indirimden sonra kalan fiyata uygulanır. 1.000 TL’ye önce %10 uygulanınca 900 TL kalır; 900 TL’nin %5’i 45 TL’dir ve son fiyat 855 TL olur. Toplam indirim %14,5’tir. Araç her adımı ayrı ayrı gösterir.',
  },
  {
    q: 'İndirimli fiyattan eski fiyat nasıl bulunur?',
    a: 'İndirimli fiyatı (1 − indirim oranı ÷ 100) ile bölersin. %20 indirimle 800 TL’ye düşmüş bir ürünün eski fiyatı 800 ÷ 0,80 = 1.000 TL’dir. 800’e %20 eklemek (960 TL) yanlış sonuç verir; bunun için sayfadaki ikinci hesaplayıcıyı kullan.',
  },
  {
    q: 'İndirim KDV’den önce mi sonra mı uygulanır?',
    a: 'Faturada indirim genellikle KDV hariç tutara uygulanır, KDV indirimli tutar üzerinden hesaplanır. Sonuç olarak toplam aynı çıksa da teklif ve faturada indirimi KDV’den önce göstermek daha anlaşılırdır.',
  },
  {
    q: 'Kaç tane iskonto ekleyebilirim?',
    a: 'Bir fiyata en fazla beş ardışık iskonto oranı ekleyebilirsin. Boş bıraktığın oranlar hesaba katılmaz.',
  },
]

export default function DiscountPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['İndirimli fiyat ve indirim tutarı', 'Zincirleme iskonto (en fazla 5 oran)', 'Toplam indirim oranı', 'İndirimli fiyattan eski fiyat', 'Formül gösterimi'],
      })}
      title="İndirim hesaplama"
      intro="Bir fiyata indirim ya da art arda iskonto uygula; indirimli fiyatı, indirim tutarını ve toplam indirim oranını gör. İndirimli fiyattan eski fiyatı da bulabilirsin."
      steps={[
        <>Liste fiyatını ve indirim oranını yaz. Birden fazla iskonto varsa ikinci kutuya yaz; daha fazlası için <b>İskonto ekle</b>ye bas.</>,
        <>İndirimli fiyat, indirim tutarı ve toplam indirim oranı yazdıkça görünür; her iskonto adımı ayrı listelenir.</>,
        <>Elinde indirimli fiyat varsa alttaki <b>İndirimli fiyattan eski fiyatı bul</b> hesaplayıcısını kullan.</>,
      ]}
      examples={
        <>
          <p>
            <b>Kampanya fiyatı:</b> 1.250 TL’lik ürüne %20 indirim: yeni fiyat 1.000 TL, indirim 250 TL.
          </p>
          <p>
            <b>Bayi iskontosu:</b> 40.000 TL liste fiyatına %15 + %5 iskonto: önce 34.000 TL’ye, sonra 32.300 TL’ye iner. Toplam indirim %19,25 olur, %20
            değil.
          </p>
          <p>
            <b>Eski fiyatı kontrol:</b> “%30 indirimle 1.400 TL” yazan bir ürünün indirimsiz fiyatı 2.000 TL’dir.
          </p>
          <p>
            Müşterine indirimli fiyatla teklif vereceksen{' '}
            <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Bidix’te teklif hazırla
            </Link>
            ; KDV’yi de eklemek için{' '}
            <Link href="/araclar/kdv-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              KDV hesaplama aracına
            </Link>{' '}
            bak.
          </p>
        </>
      }
      faqs={faqs}
    >
      <div className="space-y-6">
        <SingleCalculator kind="indirim" />
        <OriginalPriceCalculator />
      </div>
    </ToolPage>
  )
}
