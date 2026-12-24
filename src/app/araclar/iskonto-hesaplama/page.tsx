import type { Metadata } from 'next'
import Link from 'next/link'
import { IskontoCalculator } from '@/components/tools/discount-calculators'
import { Section } from '@/components/proforma/template-page'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('iskonto-hesaplama')
const description = 'Tek veya çoklu iskontoyu KDV dahil hesapla. Net fiyat, toplam iskonto oranı, formül ve örnekler. Ücretsiz, üyeliksiz.'

export const metadata: Metadata = toolMetadata(tool, 'İskonto Hesaplama – Çoklu İskonto ve KDV', description)

const faqs: Faq[] = [
  {
    q: '%10 + %5 iskonto neden %15 etmez?',
    a: 'İkinci iskonto, ilk iskontodan sonra kalan tutara uygulanır. 1.000 TL’den %10 düşünce 900 TL kalır; 900 TL’nin %5’i 45 TL’dir ve net fiyat 855 TL olur. Toplam iskonto 145 TL, yani %14,5’tir.',
  },
  {
    q: 'İskontoların sırası sonucu değiştirir mi?',
    a: 'Hayır. %10 + %5 ile %5 + %10 aynı net fiyatı verir, çünkü çarpanlar (0,90 × 0,95) yer değiştirse de sonuç aynıdır. Sıra yalnızca her adımda düşülen tutarı değiştirir.',
  },
  {
    q: 'İskonto KDV dahil fiyattan mı yapılır?',
    a: 'Teklif ve faturada iskonto KDV hariç fiyattan düşülür, KDV iskontolu tutar üzerinden hesaplanır. Elindeki fiyat KDV dahilse önce KDV hariç tutarı bul; araçta fiyatı KDV hariç yazıp KDV oranını seçmen yeterli.',
  },
  {
    q: 'İskonto ile indirim arasında fark var mı?',
    a: 'Günlük dilde aynı anlamda kullanılır. Ticarette “iskonto” daha çok bayiye, toptancıya ya da peşin ödemeye verilen ve faturada ayrı gösterilen indirimi anlatır; birden fazla iskontonun art arda uygulanması da yaygındır. Tek bir yüzde indirim için indirim hesaplama aracı daha pratiktir.',
  },
  {
    q: 'En fazla kaç iskonto ekleyebilirim?',
    a: 'Araca 10 iskonto oranına kadar ekleyebilirsin. Boş bıraktığın kutular hesaba katılmaz.',
  },
]

export default function IskontoPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['Tek ve çoklu (zincirleme) iskonto', 'Toplam iskonto oranı ve tutarı', 'İsteğe bağlı %1, %10, %20 KDV', 'Adım adım hesap ve formül'],
      })}
      title="İskonto Hesaplama"
      intro="Fiyatı ve iskonto oranlarını yaz; net fiyatı, toplam iskonto tutarını ve oranını gör. İstersen KDV oranını seç, KDV dahil tutar da hesaplansın."
      faqs={faqs}
      content={
        <>
          <Section id="iskonto-orani" title="İskonto oranı hesaplama">
            <p>
              İskonto oranı, liste fiyatından düşülen tutarın liste fiyatına oranıdır. Liste fiyatı ve iskontolu fiyat biliniyorsa oran şöyle bulunur:
            </p>
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-medium tabular-nums">
              İskonto oranı = (liste fiyatı − net fiyat) ÷ liste fiyatı × 100
            </p>
            <p>
              Bayinin 2.400 TL’lik ürünü sana 2.040 TL’ye veriyorsa: (2.400 − 2.040) ÷ 2.400 × 100 = %15 iskonto. Bu hesabı iki fiyatı yazarak yapmak
              için <Link href="/araclar/indirim-hesaplama">indirim hesaplama</Link> aracının “İndirim oranı” sekmesini kullanabilirsin.
            </p>
          </Section>

          <Section id="coklu-iskonto" title="Çoklu iskonto hesaplama">
            <p>
              Toptan satışta sık görülen “%10 + %5” gibi yazımlar, iskontoların art arda uygulandığını gösterir. Her iskonto bir öncekinden kalan
              tutara uygulanır; bu yüzden oranlar toplanmaz.
            </p>
            <div tabIndex={0} role="region" aria-label="Çoklu iskonto örneği" className="overflow-x-auto rounded-2xl border">
              <table className="w-full min-w-[420px] text-left text-sm tabular-nums">
                <thead className="bg-muted/60">
                  <tr>
                    <th className="p-3 font-semibold">Adım</th>
                    <th className="p-3 text-right font-semibold">Önceki tutar</th>
                    <th className="p-3 text-right font-semibold">Düşülen</th>
                    <th className="p-3 text-right font-semibold">Kalan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="p-3">%10 iskonto</td>
                    <td className="p-3 text-right">1.000,00</td>
                    <td className="p-3 text-right">100,00</td>
                    <td className="p-3 text-right">900,00</td>
                  </tr>
                  <tr className="border-t">
                    <td className="p-3">%5 iskonto</td>
                    <td className="p-3 text-right">900,00</td>
                    <td className="p-3 text-right">45,00</td>
                    <td className="p-3 text-right font-semibold">855,00</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Toplam düşülen 145 TL’dir; toplam iskonto oranı %15 değil <strong>%14,5</strong> olur. Üç iskontoda da aynı mantık geçer: 10.000 TL’ye
              %20 + %10 + %5 uygulanınca net fiyat 10.000 × 0,80 × 0,90 × 0,95 = 6.840 TL, toplam iskonto %31,6 olur.
            </p>
          </Section>

          <Section id="formul" title="Formül">
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-medium tabular-nums">Net fiyat = Fiyat × (1 − i₁ ÷ 100) × (1 − i₂ ÷ 100) × …</p>
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-medium tabular-nums">Toplam iskonto oranı = (1 − (1 − i₁ ÷ 100) × (1 − i₂ ÷ 100) × …) × 100</p>
            <p>
              Burada i₁, i₂… iskonto oranlarıdır. %10 + %5 için çarpan 0,90 × 0,95 = 0,855’tir: fiyatın %85,5’i kalır, %14,5’i düşülür. Aynı çarpanı
              bir kez bulduktan sonra bütün ürünlere uygulayabilirsin.
            </p>
          </Section>

          <Section id="kdv-ve-iskonto" title="KDV ve iskonto birlikte">
            <p>
              Önce iskontolar düşülür, KDV en son, iskontolu tutara eklenir. 1.000 TL’lik ürüne %10 + %5 iskonto ve %20 KDV: net 855 TL, KDV 171 TL,
              KDV dahil tutar <strong>1.026 TL</strong>.
            </p>
            <p>
              Sıra karıştırılırsa sonuç değişmez ama belge yanlış görünür: KDV dahil 1.200 TL’den iskonto düşmek de 1.026 TL verir, fakat faturada KDV
              matrahı ile iskonto ayrı ayrı görünmelidir. Elindeki fiyat KDV dahilse önce{' '}
              <Link href="/araclar/kdv-hesaplama">KDV hesaplama</Link> aracıyla KDV hariç tutarı bul, iskontoyu ona uygula.
            </p>
          </Section>

          <Section id="faturada-iskonto" title="Faturada iskonto">
            <p>
              Satış anında yapılan ve faturada gösterilen iskontolar KDV matrahına dahil edilmez (KDV Kanunu 25. madde). Bu yüzden iskonto faturada
              ya satır bazında (oran ve tutar olarak) ya da ara toplamdan sonra ayrı bir satırda gösterilir; KDV kalan tutar üzerinden hesaplanır.
              e-Fatura ve e-Arşiv programlarında her kalem için iskonto oranı girilebilir.
            </p>
            <p>
              Satıştan sonra verilen indirimler (yıl sonu ciro primi gibi) farklı belgelenir; bu durumda muhasebecinle birlikte hareket et. Teklif ve
              proformada iskontoyu açıkça yazmak, faturaya geçerken karışıklığı önler. Hazır bir düzen istersen{' '}
              <Link href="/proforma-fatura-ornegi">proforma fatura örneğinde</Link> satır ve genel iskonto alanları var.
            </p>
          </Section>

          <Section id="excelde-iskonto" title="Excel’de iskonto">
            <p>Fiyat A2’de, iskonto oranları B2 ve C2’de yüzde biçiminde (%10, %5) duruyorsa net fiyat:</p>
            <p className="rounded-xl bg-muted/60 px-4 py-3 font-mono text-sm">=A2*(1-B2)*(1-C2)</p>
            <p>
              Oranları 10 ve 5 gibi düz sayı olarak yazdıysan formül <code className="rounded bg-muted px-1.5 py-0.5 text-sm">=A2*(1-B2/100)*(1-C2/100)</code>{' '}
              olur. Toplam iskonto oranı için <code className="rounded bg-muted px-1.5 py-0.5 text-sm">=1-(1-B2)*(1-C2)</code>, net fiyatın %20 KDV dahil
              hali için <code className="rounded bg-muted px-1.5 py-0.5 text-sm">=D2*1,2</code> yazabilirsin (D2 net fiyat). Türkçe Excel’de ondalık ayracı
              virgüldür.
            </p>
            <p>
              İskontolu tekliflerini Excel’de hazırlıyorsan formülleri hazır{' '}
              <Link href="/proforma-fatura-ornegi-excel">proforma fatura Excel şablonu</Link> da işine yarayabilir.
            </p>
          </Section>
        </>
      }
    >
      <IskontoCalculator />
    </ToolPage>
  )
}
