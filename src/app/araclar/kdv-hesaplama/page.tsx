import type { Metadata } from 'next'
import Link from 'next/link'
import { KdvCalculator } from '@/components/tools/extra-calculators'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('kdv-hesaplama')
const description =
  'KDV hesaplama aracı: KDV hariç tutardan KDV dahil fiyatı, KDV dahil tutardan KDV hariç fiyatı ve KDV tutarını bul. %1, %10, %20 ve diğer oranlar.'

export const metadata: Metadata = toolMetadata(tool, 'KDV Hesaplama — KDV Dahil ve Hariç Tutar', description)

const faqs: Faq[] = [
  {
    q: 'KDV dahil fiyattan KDV nasıl düşülür?',
    a: 'KDV dahil tutarı (1 + oran ÷ 100) ile bölersin. %20 KDV için 1,20’ye bölünür: 1.200 TL ÷ 1,20 = 1.000 TL KDV hariç tutar, aradaki 200 TL KDV’dir. KDV dahil tutardan doğrudan %20 düşmek (1.200 − 240 = 960) yanlış sonuç verir.',
  },
  {
    q: 'KDV hariç fiyata KDV nasıl eklenir?',
    a: 'KDV hariç tutarı oranla çarpıp 100’e bölersen KDV tutarını bulursun, bunu tutara eklersin. 1.000 TL’ye %20 KDV: 1.000 × 20 ÷ 100 = 200 TL; KDV dahil tutar 1.200 TL olur. Kısaca 1.000 × 1,20 da aynı sonucu verir.',
  },
  {
    q: 'Türkiye’de KDV oranları nedir?',
    a: 'Genel KDV oranı %20’dir. Bazı temel gıda ürünleri ve belirli hizmetler gibi kalemlerde %10 ve %1 indirimli oranlar uygulanır. Hangi kalemin hangi orana tabi olduğu mevzuata göre değişebilir; emin değilsen Gelir İdaresi Başkanlığı’nın güncel listesine ya da muhasebecine danış.',
  },
  {
    q: 'Teklifte fiyatı KDV dahil mi yazmalıyım, hariç mi?',
    a: 'İkisi de olur, önemli olan açıkça belirtmektir. İşletmelere verilen tekliflerde genellikle KDV hariç birim fiyat ve altta ayrı KDV satırı gösterilir; bireysel müşterilerde KDV dahil toplam daha anlaşılırdır. Bidix ile hazırladığın tekliflerde KDV satırı otomatik hesaplanır.',
  },
  {
    q: 'Listede olmayan bir oranla hesaplayabilir miyim?',
    a: '“Diğer” seçeneğini işaretleyip istediğin oranı yazabilirsin; örneğin eski %18 veya %8 oranlı bir faturayı kontrol etmek için.',
  },
]

export default function KdvPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['KDV hariç tutardan KDV dahil tutar', 'KDV dahil tutardan KDV hariç tutar', 'KDV tutarı', '%1, %10, %20 ve özel oran', 'Formül gösterimi'],
      })}
      title="KDV hesaplama"
      intro="KDV hariç fiyata KDV ekle ya da KDV dahil fiyatın içindeki KDV’yi ayır. Oranı seç, tutarı yaz; KDV hariç, KDV ve KDV dahil tutarlar hemen görünür."
      steps={[
        <>Elindeki tutarın <b>KDV hariç</b> mi <b>KDV dahil</b> mi olduğunu seç.</>,
        <>KDV oranını seç: %20, %10, %1 ya da “Diğer” ile kendi oranını yaz.</>,
        <>Tutarı Türkçe biçimde yaz (örneğin 1.250,50). Üç tutar ve kullanılan formül hemen görünür; <b>Kopyala</b> ile sonucu al.</>,
      ]}
      examples={
        <>
          <p>
            <b>Hizmet faturası:</b> 2.500 TL + KDV’ye anlaştığın işte “KDV hariç” ve %20 seç: KDV 500 TL, müşterinin ödeyeceği tutar 3.000 TL.
          </p>
          <p>
            <b>Market fişi:</b> KDV dahil 330 TL’lik %10 oranlı alışverişte “KDV dahil” ve %10 seç: KDV hariç tutar 300 TL, içindeki KDV 30 TL.
          </p>
          <p>
            <b>Teklif hazırlarken:</b> Kalemlerin KDV hariç toplamı 18.750 TL ise %20 KDV 3.750 TL, genel toplam 22.500 TL olur. Bu hesabı her
            teklifte elle yapmak yerine{' '}
            <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Bidix ile teklif hazırlayabilirsin
            </Link>
            ; KDV satırı kendiliğinden eklenir.
          </p>
          <p>
            Aynı tutara indirim de uygulayacaksan önce{' '}
            <Link href="/araclar/indirim-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              indirimi hesapla
            </Link>
            , KDV’yi indirimli tutar üzerinden ekle.
          </p>
        </>
      }
      faqs={faqs}
    >
      <KdvCalculator />
    </ToolPage>
  )
}
