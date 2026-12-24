import type { Metadata } from 'next'
import Link from 'next/link'
import { Download } from 'lucide-react'
import { ProformaForm, LoadProfessionButton } from '@/components/proforma/proforma-form'
import { CopyText } from '@/components/proforma/copy-text'
import { DownloadList, Section, TEKLIF_FILES, TemplatePage } from '@/components/proforma/template-page'
import { PROFESSIONS } from '@/lib/proforma/professions'
import { BUILTIN_TEMPLATES } from '@/lib/templates'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('fiyat-teklifi-ornegi')
const description = 'Fiyat teklifi örneğini online doldur veya Word, Excel ve PDF olarak indir. Mesleğe göre hazır kalemler. Ücretsiz, üyeliksiz.'

export const metadata: Metadata = toolMetadata(tool, 'Fiyat Teklifi Örneği – Word, Excel, PDF İndir', description)

const LETTER = `Sayın [Müşteri adı / Firma unvanı],

[Tarih] tarihli talebiniz için teşekkür ederiz. [İşin kısa tanımı, ör. “ofisinizin elektrik tesisatının yenilenmesi”] işine ait fiyat teklifimiz ekte bilginize sunulmuştur.

Teklifimiz; [işin kapsamı, ör. malzeme ve işçilik] dahil olmak üzere toplam [tutar] TL + KDV’dir. İş, onayınızdan sonra [süre] içinde tamamlanacaktır. Ödeme koşulu: [ör. %30 avans, kalanı iş tesliminde].

Teklifimiz [geçerlilik tarihi] tarihine kadar geçerlidir. Sorularınız için bize [telefon] numarasından ya da bu e-posta adresinden ulaşabilirsiniz.

Saygılarımızla,
[Ad Soyad]
[Firma adı]`

const MAIL = `Konu: [İşin adı] fiyat teklifi – [Firma adınız]

Merhaba [Müşteri adı],

Görüşmemizde konuştuğumuz [işin adı] için hazırladığım fiyat teklifini ekte gönderiyorum.

Kısaca:
• Toplam: [tutar] TL + KDV (KDV dahil [tutar] TL)
• Süre: Onaydan sonra [süre]
• Ödeme: [ödeme koşulu]
• Geçerlilik: [tarih] tarihine kadar

Kalemlerde değiştirmek istediğiniz bir şey olursa teklifi güncelleyip yeniden gönderebilirim. Onaylarsanız bu e-postaya yanıt vermeniz yeterli.

İyi çalışmalar,
[Ad Soyad] – [Telefon]`

const FOLLOW_UP = `Konu: [İşin adı] teklifimiz hakkında

Merhaba [Müşteri adı],

[Tarih] tarihinde gönderdiğim [işin adı] fiyat teklifini inceleme fırsatınız oldu mu? Teklifimiz [geçerlilik tarihi] tarihine kadar geçerli.

Kapsamda ya da ödeme koşullarında bir değişiklik isterseniz konuşmaktan memnuniyet duyarım.

İyi çalışmalar,
[Ad Soyad]`

const EN_MAIL = `Subject: Price quotation for [project / product] – [Your company]

Dear [Customer name],

Thank you for your inquiry. Please find attached our price quotation for [project / product].

Summary:
• Total: [amount] [currency], excluding VAT
• Lead time: [e.g. 15 working days after order confirmation]
• Payment terms: [e.g. 30% advance, balance before delivery]
• Valid until: [date]

Please let us know if you would like any changes. We look forward to working with you.

Kind regards,
[Name]
[Company] – [Phone]`

const TERMS = [
  ['Fiyat teklifi', 'Price quotation / Quotation'],
  ['Teklif no', 'Quotation No'],
  ['Geçerlilik tarihi', 'Valid until'],
  ['Birim fiyat', 'Unit price'],
  ['İskonto', 'Discount'],
  ['KDV hariç / dahil', 'Excluding / Including VAT'],
  ['Genel toplam', 'Total'],
  ['İş / teslim süresi', 'Lead time'],
  ['Ödeme koşulları', 'Payment terms'],
  ['Peşin ödeme', 'Payment in advance'],
]

const faqs = [
  {
    q: 'Fiyat teklifi bağlayıcı mıdır?',
    a: 'Müşteri teklifi geçerlilik süresi içinde kabul ederse, teklifte yazan fiyat ve koşullarla işi yapman beklenir; teklif bu anlamda seni bağlar. Bu yüzden geçerlilik tarihini, fiyatın KDV dahil mi hariç mi olduğunu ve kapsama girmeyen işleri açıkça yaz.',
  },
  {
    q: 'Fiyat teklifi ile proforma fatura arasındaki fark nedir?',
    a: 'Fiyat teklifi müşteri henüz karar vermeden, işin kapsamını ve fiyatını göstermek için gönderilir. Proforma fatura ise anlaşmaya yakın aşamada, kesilecek faturanın nasıl görüneceğini gösterir; ithalatta ödeme ve akreditif için de istenir. İkisi de fatura yerine geçmez.',
  },
  {
    q: 'Fiyat teklifine KDV yazılır mı?',
    a: 'Yazılması önerilir. Fiyatın KDV hariç mi dahil mi olduğu belirtilmezse müşteriyle anlaşmazlık çıkabilir. Formda her kalemin KDV oranını ayrı girersin; KDV tutarı ve KDV dahil genel toplam kendiliğinden hesaplanır.',
  },
  {
    q: 'Teklif ne kadar süre geçerli olmalı?',
    a: 'Yasal bir süre yoktur. Malzeme fiyatı ve kur hızlı değişiyorsa 7–15 gün, hizmet işlerinde 30 gün sık kullanılır. Süre yerine net bir tarih yazmak (ör. 15.01.2027) karışıklığı önler; formdaki geçerlilik alanı bu yüzden tarih ister.',
  },
  {
    q: 'Mesleğe göre kalemlerde neden fiyat yok?',
    a: 'Fiyatlar bölgeye, malzeme kalitesine ve işin büyüklüğüne göre çok değişir; örnek bir fiyat seni yanıltabilir. Kalem adları ve birimler gelir, birim fiyatları kendin yazarsın. Kalemleri silebilir, yenilerini ekleyebilirsin.',
  },
  {
    q: 'Bilgilerim kaydediliyor mu, ücret ödüyor muyum?',
    a: 'Hayır. Form ücretsizdir ve üyelik istemez. Yazdıkların yalnızca PDF’i oluşturmak için sunucuya gönderilir ve saklanmaz; taslağın kendi tarayıcında kalır. Kötüye kullanımı önlemek için günlük ücretsiz PDF sayısında bir sınır vardır; ücretsiz hesapla bu sınır kalkar.',
  },
]

export default function FiyatTeklifiPage() {
  const jsonLd = toolJsonLd(tool, {
    description,
    features: [
      'Online fiyat teklifi formu ve PDF indirme',
      'Logo, iskonto, KDV, geçerlilik tarihi ve ödeme koşulları',
      'Mesleğe göre hazır teklif kalemleri',
      'Boş Word ve formüllü Excel fiyat teklifi şablonu',
      'Türkçe ve İngilizce (price quotation)',
      '7 farklı hazır teklif tasarımı (Excel ve PDF indirilebilir)',
    ],
  })
  return (
    <TemplatePage
      tool={tool}
      jsonLd={jsonLd}
      title="Fiyat Teklifi Örneği"
      crumbs={[{ name: 'Ana sayfa', href: '/' }, { name: 'Araçlar', href: '/araclar' }, { name: 'Fiyat teklifi örneği' }]}
      intro={
        <>
          <p>
            Fiyat teklifini aşağıdaki formda doldur, PDF olarak indir. Logonu ekle, mesleğini seçip hazır kalemleri getir, iskonto ve KDV’yi yaz;
            toplamlar sen yazdıkça hesaplanır. Elle doldurmak istersen boş <a href="#teklif-formu-ornegi">Word ve Excel teklif formu</a> formun hemen
            altında.
          </p>
          <p className="text-sm">Ücretsizdir, üyelik ya da e-posta istemez.</p>
        </>
      }
    >
      <div className="mt-8">
        <ProformaForm kind="teklif" />
      </div>

      <Section id="teklif-formu-ornegi" title="Fiyat teklif formu örneği (Word ve Excel)">
        <p>
          Boş teklif formunu indirip kendi bilgisayarında doldurabilirsin. Üç dosya da aynı bölümleri içerir: logo alanı, teklif numarası, tarih ve
          geçerlilik tarihi, teklifi veren ve müşteri bilgileri, 15 satırlık kalem tablosu, iskonto ve KDV satırları, iş süresi, ödeme koşulları,
          garanti, kaşe ve imza alanı.
        </p>
        <ul>
          <li>
            <strong>Word:</strong> Yazıları ve düzeni serbestçe değiştirebilirsin. Hesap yapmaz; tutarları kendin yazarsın.
          </li>
          <li>
            <strong>Excel:</strong> Satır tutarı = miktar × birim fiyat × (1 − iskonto % ÷ 100). Ara toplam, genel iskonto, her kalemin kendi oranıyla
            KDV ve genel toplam formüllerle hesaplanır. Para birimini TL, USD ya da EUR seçebilirsin. Makro yoktur.
          </li>
          <li>
            <strong>PDF:</strong> Yazdırıp elle doldurmak için.
          </li>
        </ul>
        <DownloadList title="Türkçe fiyat teklifi formu" files={TEKLIF_FILES.tr} heading={false} />
        <p className="text-sm text-muted-foreground">
          Excel formüllerinin satır satır açıklaması için <Link href="/proforma-fatura-ornegi-excel">proforma fatura Excel şablonu</Link> sayfasına
          bakabilirsin; teklif şablonu aynı formülleri kullanır.
        </p>
      </Section>

      <Section id="hazir-teklif-sablonlari" title="Hazır fiyat teklifi şablonları">
        <p>
          Bidix’te teklifini {BUILTIN_TEMPLATES.length} farklı tasarımla hazırlayabilirsin. Bir şablona dokun; teklif ekranı o tasarım seçili açılır,
          ürünlerini yazıp PDF’ini indirirsin. İstersen şablonu indir: <strong>Excel</strong> dosyası aynı renklerde, KDV ve iskontoyu formüllerle
          hesaplayan boş bir teklif formudur; <strong>PDF</strong> ise o tasarımın doldurulmuş örneğidir. Görsellerdeki firma ve müşteri temsilidir.
        </p>
        <ul data-plain className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BUILTIN_TEMPLATES.map((t) => (
            <li key={t.key} className="flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-emerald-600/60">
              <Link href={`/?teklif=1&sablon=${t.key}`} data-btn data-track={`teklif_sablon_${t.key}`} className="group block flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/sablonlar/onizleme/${t.key}.webp`}
                  alt={`${t.name} fiyat teklifi şablonu önizlemesi`}
                  width={480}
                  height={679}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[480/679] w-full border-b bg-white object-cover object-top"
                />
                <span className="block p-3">
                  <span className="block font-medium">{t.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{t.description}</span>
                  <span className="mt-2 block text-sm font-medium text-emerald-700 group-hover:underline dark:text-emerald-400">Bu şablonla teklif oluştur →</span>
                </span>
              </Link>
              <span className="grid grid-cols-2 border-t text-sm">
                <a
                  href={`/sablonlar/tasarim/fiyat-teklifi-sablonu-${t.key}.xlsx`}
                  download
                  data-btn
                  data-track={`template_tasarim_xlsx_${t.key}`}
                  aria-label={`${t.name} fiyat teklifi şablonunu Excel olarak indir`}
                  className="inline-flex h-11 items-center justify-center gap-1.5 hover:bg-muted"
                >
                  <Download className="size-4" aria-hidden /> Excel
                </a>
                <a
                  href={`/sablonlar/tasarim/fiyat-teklifi-sablonu-${t.key}.pdf`}
                  download
                  data-btn
                  data-track={`template_tasarim_pdf_${t.key}`}
                  aria-label={`${t.name} fiyat teklifi örneğini PDF olarak indir`}
                  className="inline-flex h-11 items-center justify-center gap-1.5 border-l hover:bg-muted"
                >
                  <Download className="size-4" aria-hidden /> PDF
                </a>
              </span>
            </li>
          ))}
        </ul>
        <div className="rounded-2xl border border-emerald-600/30 bg-emerald-500/5 p-4 sm:p-5">
          <p className="text-sm leading-relaxed">
            Teklif hazırlamak için üye olman gerekmez. Tekliflerini saklamak, müşterilerini ve ürünlerini kaydetmek, teklif durumunu (gönderildi,
            kabul, ret) takip etmek istersen ücretsiz hesap aç; firma bilgilerin ve seçtiğin şablon her teklife otomatik gelir.
          </p>
          <Link
            href="/register?teklif=1"
            data-btn
            data-track="cta_teklif_sablon_register"
            className="mt-3 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background hover:opacity-90"
          >
            Ücretsiz kaydol, tekliflerini yönet
          </Link>
        </div>
      </Section>

      <Section id="meslek-ornekleri" title="Mesleklere göre fiyat teklifi örnekleri">
        <p>
          Aşağıdaki kalemler, her iş için teklifte en sık yer alan satırlardır. <strong>Forma yükle</strong> dediğinde kalem adları ve birimleri
          yukarıdaki forma gelir; fiyatları kendin yazarsın. İşine uymayan satırı silip yenisini ekleyebilirsin.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {PROFESSIONS.map((p) => (
            <div key={p.key} id={`meslek-${p.key}`} className="flex flex-col rounded-2xl border bg-card p-4">
              <h3 className="font-semibold">{p.name} fiyat teklifi</h3>
              <ul className="mt-2 flex-1 text-sm">
                {p.items.map((it) => (
                  <li key={it.name}>
                    {it.name} <span className="text-muted-foreground">({it.unit})</span>
                  </li>
                ))}
              </ul>
              {p.note && <p className="mt-2 text-xs text-muted-foreground">{p.note}</p>}
              <div className="mt-3">
                <LoadProfessionButton professionKey={p.key} name={p.name} />
              </div>
            </div>
          ))}
        </div>
        <p>
          Daha ayrıntılı örnekler için rehberdeki <Link href="/rehber/tadilat-fiyat-teklifi-ornegi">tadilat fiyat teklifi örneğine</Link> ve{' '}
          <Link href="/rehber/klima-montaji-fiyat-teklifi">klima montajı fiyat teklifi</Link> yazısına göz atabilirsin.
        </p>
      </Section>

      <Section id="teklif-yazisi" title="Fiyat teklifi yazısı ve mail örneği">
        <p>
          Teklifi PDF olarak gönderirken yanına kısa bir yazı eklemek, müşterinin teklifi açıp okumasını kolaylaştırır. Köşeli parantez içindeki
          yerleri kendi bilgilerinle değiştir.
        </p>
        <CopyText title="Resmî teklif yazısı (üst yazı)" text={LETTER} event="copy_teklif_yazisi" />
        <CopyText title="Fiyat teklifi e-postası" text={MAIL} event="copy_teklif_mail" />
        <CopyText title="Teklif hatırlatma e-postası" text={FOLLOW_UP} event="copy_teklif_hatirlatma" />
        <p>
          Konu satırı ve ton için daha fazla seçenek{' '}
          <Link href="/rehber/fiyat-teklifi-e-postasi-nasil-yazilir">fiyat teklifi e-postası nasıl yazılır</Link> rehberinde.
        </p>
      </Section>

      <Section id="ingilizce-teklif" title="İngilizce fiyat teklifi örneği">
        <p>
          Yurt dışındaki bir müşteriye gönderilen teklife <em>price quotation</em> ya da kısaca <em>quotation</em> denir. Formda dili İngilizce
          seçersen PDF’teki başlıklar İngilizce olur (Quotation No, Valid Until, Unit Price, Total gibi); yazdığın kalem adları olduğu gibi kalır.
          Para birimini USD ya da EUR seçebilirsin.
        </p>
        <DownloadList title="İngilizce fiyat teklifi şablonu" files={TEKLIF_FILES.en} heading={false} />
        <CopyText title="İngilizce teklif e-postası" text={EN_MAIL} event="copy_teklif_mail_en" />
        <div tabIndex={0} role="region" aria-label="Türkçe ve İngilizce teklif terimleri" className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="p-3 font-semibold">Türkçe</th>
                <th className="p-3 font-semibold">İngilizce</th>
              </tr>
            </thead>
            <tbody>
              {TERMS.map(([tr, en]) => (
                <tr key={tr} className="border-t">
                  <td className="p-3">{tr}</td>
                  <td className="p-3">{en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Anlaşma netleştiğinde ve müşteri ödeme ya da akreditif için belge istediğinde teklif yerine{' '}
          <Link href="/proforma-fatura-ornegi">proforma fatura</Link> hazırlaman gerekir.
        </p>
      </Section>

      <Section id="teklifte-neler-olmali" title="Fiyat teklifinde neler olmalı?">
        <p>Fiyat teklifinin zorunlu bir biçimi yoktur; ama müşterinin karar vermesi ve sonradan anlaşmazlık çıkmaması için şunları yaz:</p>
        <ol>
          <li>“Fiyat teklifi” başlığı, teklif numarası ve tarih.</li>
          <li>Senin ve müşterinin adı ya da unvanı, adresi, iletişim bilgisi; kurumsal müşteride vergi dairesi ve numarası.</li>
          <li>Her kalemin açık tanımı, miktarı, birimi ve birim fiyatı. “Elektrik işleri” yerine “Priz ve anahtar montajı – 24 adet” gibi.</li>
          <li>Varsa iskonto oranı, KDV oranı ve tutarı; fiyatların KDV dahil mi hariç mi olduğu.</li>
          <li>Geçerlilik tarihi.</li>
          <li>İşin ya da teslimin süresi ve başlangıç koşulu (ör. “onaydan sonra 10 iş günü”).</li>
          <li>Ödeme koşulları: avans, ara ödeme, vade.</li>
          <li>Kapsama girmeyen işler ve garanti süresi.</li>
          <li>Kaşe ve imza.</li>
        </ol>
        <p>
          Adım adım hazırlama ve fiyat hesabı için <Link href="/rehber/fiyat-teklifi-nasil-hazirlanir">fiyat teklifi nasıl hazırlanır</Link>{' '}
          rehberine, KDV’yi nasıl göstereceğin için{' '}
          <Link href="/rehber/fiyat-teklifinde-kdv-dahil-mi-haric-mi">fiyat teklifinde KDV dahil mi hariç mi</Link> yazısına bakabilirsin. Bayi ya da
          toplu alım indirimlerini kontrol etmek için <Link href="/araclar/iskonto-hesaplama">iskonto hesaplama</Link>, KDV dahil fiyattan KDV’yi
          ayırmak için <Link href="/araclar/kdv-hesaplama">KDV hesaplama</Link> aracını kullan.
        </p>
      </Section>

      <Section id="sss" title="Sık sorulan sorular">
        <div className="divide-y rounded-2xl border">
          {faqs.map((f) => (
            <div key={f.q} className="p-5">
              <h3 className="font-medium">{f.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </Section>
    </TemplatePage>
  )
}
