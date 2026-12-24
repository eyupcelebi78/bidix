import type { Metadata } from 'next'
import Link from 'next/link'
import { PercentCalculatorWithUrl } from '@/components/tools/percent-calculator'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('yuzde-hesaplama')
const description =
  "Yüzde hesaplama aracı: bir sayının yüzdesini, iki sayının oranını ve yüzde artış-azalışı bul. Zam, indirim ve kâr da var; formülü gösterir."

export const metadata: Metadata = toolMetadata(tool, 'Yüzde Hesaplama — Oran, Artış ve Azalış Hesapla', description)

const faqs: Faq[] = [
  {
    q: 'Bir sayının yüzdesi nasıl hesaplanır?',
    a: "Sayıyı yüzde oranıyla çarpıp 100'e bölersin. Örneğin 1.250'nin %18'i: 1.250 × 18 ÷ 100 = 225.",
  },
  {
    q: '%10 ve %5 iskonto neden toplam %15 etmiyor?',
    a: "Zincirleme iskontoda ikinci oran, ilk indirimden sonra kalan fiyata uygulanır. 1.000 TL'ye önce %10 uygulanınca 900 TL kalır; 900 TL'nin %5'i 45 TL'dir ve fiyat 855 TL olur. Toplam indirim %14,5'tir.",
  },
  {
    q: 'Kâr marjı ile maliyet üzerinden kâr oranı arasındaki fark nedir?',
    a: "Kâr marjı, kârın satış fiyatına oranıdır (kâr ÷ satış). Maliyet üzerinden kâr oranı ise kârın maliyete oranıdır (kâr ÷ maliyet). 800 TL'ye alıp 1.000 TL'ye sattığında kâr 200 TL'dir: marj %20, maliyet üzerinden kâr oranı %25 olur.",
  },
  {
    q: 'Yüzde artış ve azalış nasıl bulunur?',
    a: "Yeni değerden eski değeri çıkarır, eski değere böler ve 100 ile çarparsın. 100'den 125'e çıkan fiyat %25 artmıştır. Eski değer sıfırsa yüzde değişim hesaplanamaz.",
  },
  {
    q: 'Sayıları nasıl yazmalıyım?',
    a: 'Türkçe biçimde yazabilirsin: binlik için nokta, ondalık için virgül kullan (1.250,50). Sonuçlar da aynı biçimde gösterilir ve kopyalanır.',
  },
]

export default function PercentPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['Bir sayının yüzdesi', 'Oran hesaplama', 'Yüzde artış ve azalış', 'Zincirleme iskonto', 'Zam hesaplama', 'Kâr marjı ve maliyet üzerinden kâr oranı'],
      })}
      title="Yüzde hesaplama"
      intro="Yüzde, oran, artış-azalış, indirim, zam ve kâr hesaplarını tek yerde yap. Sayıları yazdıkça sonuç ve kullanılan formül hemen görünür."
      steps={[
        <>Üstteki sekmelerden yapmak istediğin hesabı seç: sayının yüzdesi, oran, değişim, indirim, zam ya da kâr.</>,
        <>Değerleri Türkçe biçimde yaz (örneğin 1.250,50). Sonuç sen yazdıkça güncellenir.</>,
        <>
          Sonucun altında kullanılan formülü görürsün. <b>Kopyala</b> düğmesiyle sonucu teklifine veya tablona yapıştırabilirsin.
        </>,
      ]}
      examples={
        <>
          <p>
            <b>Bir sayının yüzdesi:</b> 2.400 TL&apos;lik hizmetin %20&apos;si için &quot;Sayının yüzdesi&quot; sekmesine 2.400 ve 20 yaz: sonuç 480 TL.
            KDV dahil ve hariç tutarı birlikte görmek için{' '}
            <Link href="/araclar/kdv-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              KDV hesaplama aracını
            </Link>{' '}
            kullan.
          </p>
          <p>
            <b>Oran:</b> 45 öğrencinin 18&apos;i kız ise &quot;Oran&quot; sekmesinde 18 ve 45 yaz: sonuç %40.
          </p>
          <p>
            <b>Bayi iskontosu:</b> 1.000 TL liste fiyatına %10 + %5 iskonto: &quot;İndirim&quot; sekmesinde sonuç 855 TL, toplam indirim %14,5.
            İndirimli fiyattan eski fiyatı bulmak için{' '}
            <Link href="/araclar/indirim-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              indirim hesaplama
            </Link>{' '}
            sayfasına bak.
          </p>
          <p>
            <b>Fiyat güncelleme:</b> 750 TL&apos;lik ürüne %30 zam: &quot;Zam&quot; sekmesinde yeni fiyat 975 TL.
          </p>
          <p>
            <b>Kâr kontrolü:</b> 800 TL&apos;ye alıp 1.000 TL&apos;ye sattığın üründe kâr 200 TL; marj %20, maliyet üzerinden kâr oranı %25.
            Hedef marja göre satış fiyatı için{' '}
            <Link href="/araclar/kar-marji-hesaplama" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              kâr marjı hesaplama
            </Link>{' '}
            aracını kullan.
          </p>
        </>
      }
      faqs={faqs}
    >
      <PercentCalculatorWithUrl />
    </ToolPage>
  )
}
