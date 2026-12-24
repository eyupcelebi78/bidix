import type { Metadata } from 'next'
import Link from 'next/link'
import { IndirimCalculator } from '@/components/tools/discount-calculators'
import { Section } from '@/components/proforma/template-page'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { formatMoneyTr } from '@/lib/tools/percent'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('indirim-hesaplama')
const description = 'İndirimli fiyatı ve indirim oranını anında hesapla. %10, %20, %25, %30 ve %50 için hazır butonlar, formül ve örnekler.'

export const metadata: Metadata = toolMetadata(tool, 'İndirim Hesaplama – Yüzde İndirim Hesapla', description)

const TABLE_RATES = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 75]

const faqs: Faq[] = [
  {
    q: '%50 indirim fiyatı yarıya mı indirir?',
    a: 'Evet. %50 indirimde fiyat ikiye bölünür: 1.000 TL’lik ürün 500 TL olur. “%50 + %20” gibi art arda indirimler ise fiyatı %70 değil %60 düşürür; bu tür hesaplar için iskonto hesaplama aracını kullan.',
  },
  {
    q: 'İndirim sonrası eski fiyata dönmek için aynı oranda zam yeterli mi?',
    a: 'Hayır. 1.000 TL %20 indirimle 800 TL olur; 800 TL’ye %20 zam yaparsan 960 TL’ye çıkarsın. Eski fiyata dönmek için %25 zam gerekir. Eski fiyatı doğrudan bulmak için aracın “Eski fiyat” sekmesini kullan.',
  },
  {
    q: '“%30’a varan indirim” ne demek?',
    a: 'En yüksek indirimin %30 olduğunu, ürünlerin çoğunda daha düşük oran uygulanabileceğini anlatır. Bir ürünün gerçek indirim oranını öğrenmek için eski ve yeni fiyatı “İndirim oranı” sekmesine yaz.',
  },
  {
    q: 'İndirim tutarını nasıl bulurum?',
    a: 'Fiyatı indirim oranıyla çarpıp 100’e bölersin: 2.500 TL’nin %20’si 2.500 × 20 ÷ 100 = 500 TL’dir. Araç indirimli fiyatla birlikte indirim tutarını da gösterir.',
  },
]

export default function DiscountPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['İndirimli fiyat ve indirim tutarı', '%10–%70 arası hazır oran düğmeleri', 'Eski ve yeni fiyattan indirim oranı', 'İndirimli fiyattan eski fiyat', 'Formül gösterimi'],
      })}
      title="İndirim Hesaplama"
      intro="Fiyatı yaz, indirim oranını seç; indirimli fiyat ve indirim tutarı hemen görünsün. Eski ve yeni fiyatın varsa indirim oranını da bulabilirsin."
      faqs={faqs}
      content={
        <>
          <Section id="yuzde-indirim" title="Yüzde indirim nasıl hesaplanır?">
            <p>İndirimli fiyatı bulmak için fiyatı, indirimden sonra kalan yüzdeyle çarparsın:</p>
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-medium tabular-nums">İndirimli fiyat = Fiyat × (100 − indirim oranı) ÷ 100</p>
            <p>
              1.000 TL’lik bir ürüne %25 indirim yapılırsa fiyatın %75’i kalır: 1.000 × 75 ÷ 100 = <strong>750 TL</strong>. İndirim tutarı 1.000 − 750 =
              250 TL’dir. Pratik bir yol: %25 indirim için fiyatı 0,75 ile, %40 indirim için 0,60 ile çarp.
            </p>
          </Section>

          <Section id="indirim-orani" title="İndirim oranı hesaplama">
            <p>Ürünün eski ve yeni fiyatı belliyse indirim oranı şöyle bulunur:</p>
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-medium tabular-nums">İndirim oranı = (eski fiyat − yeni fiyat) ÷ eski fiyat × 100</p>
            <p>
              1.000 TL’den 700 TL’ye düşen bir ürün: (1.000 − 700) ÷ 1.000 × 100 = <strong>%30</strong> indirim. Oranı her zaman eski fiyata göre
              hesapla; yeni fiyata bölersen (300 ÷ 700) %42,9 gibi gerçeğinden büyük bir sonuç çıkar.
            </p>
          </Section>

          <Section id="indirim-tablosu" title="1.000 TL için indirim tablosu">
            <div tabIndex={0} role="region" aria-label="1.000 TL için indirim tablosu" className="overflow-x-auto rounded-2xl border">
              <table className="w-full min-w-[320px] text-left text-sm tabular-nums">
                <thead className="bg-muted/60">
                  <tr>
                    <th className="p-3 font-semibold">İndirim</th>
                    <th className="p-3 text-right font-semibold">İndirim tutarı</th>
                    <th className="p-3 text-right font-semibold">İndirimli fiyat</th>
                  </tr>
                </thead>
                <tbody>
                  {TABLE_RATES.map((r) => (
                    <tr key={r} className="border-t">
                      <td className="p-3">%{r}</td>
                      <td className="p-3 text-right">{formatMoneyTr(r * 10)} TL</td>
                      <td className="p-3 text-right font-medium">{formatMoneyTr(1000 - r * 10)} TL</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>Başka bir fiyat için tabloyu ölçekleyebilirsin: 2.500 TL’de her tutarı 2,5 ile çarp.</p>
          </Section>

          <Section id="hesap-makinesi" title="Hesap makinesinde yüzde indirim">
            <p>Her hesap makinesinde çalışan yol, kalan yüzdeyle çarpmaktır:</p>
            <ol>
              <li>Fiyatı yaz: 1000</li>
              <li>× tuşuna bas.</li>
              <li>Kalan oranı ondalık yaz: %25 indirim için 0,75 (100 − 25 = 75).</li>
              <li>= tuşuna bas: 750.</li>
            </ol>
            <p>
              Çoğu hesap makinesinde ve telefonun hesap makinesinde <strong>1000 − 25 %</strong> yazınca da sonuç doğrudan 750 çıkar; bazı modellerde
              ise yalnızca indirim tutarı (250) görünür. Sonucu emin olmak için yukarıdaki araçla kontrol edebilirsin.
            </p>
            <p>
              Birden fazla indirim art arda uygulanıyorsa (bayi iskontosu gibi) <Link href="/araclar/iskonto-hesaplama">iskonto hesaplama</Link> aracını
              kullan. İndirimli fiyatla müşterine teklif hazırlayacaksan <Link href="/?teklif=1">Bidix’te ücretsiz teklif hazırla</Link>.
            </p>
          </Section>
        </>
      }
    >
      <IndirimCalculator />
    </ToolPage>
  )
}
