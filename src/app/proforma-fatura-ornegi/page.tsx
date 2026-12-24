import type { Metadata } from 'next'
import Link from 'next/link'
import { ProformaForm, LoadSampleButton } from '@/components/proforma/proforma-form'
import { ProformaPreview } from '@/components/proforma/proforma-preview'
import { DownloadList, Section, TEMPLATE_FILES, TemplatePage } from '@/components/proforma/template-page'
import { calcProforma, formatAmount, SAMPLE_DOC } from '@/lib/proforma'
import { toolBySlug, toolJsonLd, toolMetadata } from '@/lib/tools'

const tool = toolBySlug('proforma-fatura-ornegi')
const description =
  'Proforma fatura örneğini online doldur veya Word, Excel ve PDF olarak indir. Türkçe ve İngilizce, ücretsiz, üyeliksiz.'

export const metadata: Metadata = toolMetadata(tool, 'Proforma Fatura Örneği – Word, Excel, PDF İndir', description)

const faqs = [
  {
    q: 'Proforma fatura resmî fatura yerine geçer mi?',
    a: 'Hayır. Proforma fatura bir ön faturadır; satışın şartlarını önceden göstermek için hazırlanır. Muhasebe kaydına alınmaz, KDV beyanına girmez ve tahsilat belgesi değildir. Satış gerçekleştiğinde e-Fatura ya da e-Arşiv fatura düzenlenir.',
  },
  {
    q: 'Proforma fatura ile fiyat teklifi arasındaki fark nedir?',
    a: 'İkisi de satıştan önce hazırlanır. Fiyat teklifi genellikle müşteri henüz karar vermeden, seçenekleri göstermek için gönderilir. Proforma ise anlaşma netleşmeye yakınken, kesilecek faturanın nasıl görüneceğini gösterir; bu yüzden alıcının vergi bilgileri, teslim ve ödeme koşulları da yer alır. İthalatçılar akreditif açmak ya da ödeme yapmak için çoğu zaman proforma ister.',
  },
  {
    q: 'Proforma faturaya KDV yazılır mı?',
    a: 'Yurt içi satışta evet: KDV oranı ve tutarı gösterilir, böylece alıcı ödeyeceği toplamı bilir. İhracatta mal teslimleri KDV’den istisna olduğundan KDV oranı genellikle %0 yazılır. Formda her kalem için ayrı KDV oranı girebilirsin.',
  },
  {
    q: 'Proforma fatura e-Fatura sisteminden mi düzenlenir?',
    a: 'Hayır. Proforma serbest biçimli bir belgedir; Word, Excel ya da bu sayfadaki form ile hazırlanıp PDF veya e-postayla gönderilir. e-Fatura ve e-Arşiv fatura, satış gerçekleştikten sonra düzenlenen resmî faturalardır.',
  },
  {
    q: 'Proforma faturanın geçerlilik süresi ne kadardır?',
    a: 'Yasal bir süre yoktur; süreyi satıcı belirler. Fiyatların ve döviz kurunun değişebileceği düşünülerek genellikle 7, 15 ya da 30 gün yazılır. Geçerlilik alanını boş bırakmamak, ileride doğabilecek fiyat anlaşmazlıklarını önler.',
  },
  {
    q: 'Bilgilerim kaydediliyor mu, ücret ödüyor muyum?',
    a: 'Hayır. Form ücretsizdir ve üyelik istemez. Yazdığın bilgiler yalnızca PDF’i oluşturmak için sunucuya gönderilir ve saklanmaz; taslağın yalnızca kendi tarayıcında kalır. Günlük ücretsiz PDF sayısında kötüye kullanımı önlemek için bir sınır vardır; ücretsiz hesapla bu sınır kalkar.',
  },
]

export default function ProformaPage() {
  const t = calcProforma(SAMPLE_DOC.items, SAMPLE_DOC.discount)
  const jsonLd = toolJsonLd(tool, {
    description,
    features: [
      'Online proforma fatura formu ve PDF indirme',
      'TL, USD ve EUR para birimi',
      'Türkçe ve İngilizce proforma (proforma invoice)',
      'Satır iskontosu, genel iskonto ve oranına göre KDV',
      'Boş Word, Excel ve PDF proforma şablonu',
    ],
  })
  return (
    <TemplatePage
      tool={tool}
      jsonLd={jsonLd}
      title="Proforma Fatura Örneği"
      crumbs={[{ name: 'Ana sayfa', href: '/' }, { name: 'Araçlar', href: '/araclar' }, { name: 'Proforma fatura örneği' }]}
      intro={
        <>
          <p>
            Proforma faturanı aşağıdaki formda doldur, Türkçe ya da İngilizce PDF olarak indir. Logonu ekleyebilir, TL, USD veya EUR seçebilir, satır
            ve genel iskonto uygulayabilirsin; KDV ve toplamlar sen yazdıkça hesaplanır. Elle doldurmayı tercih edersen boş{' '}
            <a href="#bos-proforma">Word, Excel ve PDF şablonları</a> sayfanın altında.
          </p>
          <p className="text-sm">Ücretsizdir, üyelik ya da e-posta istemez. Proforma fatura resmî fatura yerine geçmez.</p>
        </>
      }
    >
      <div className="mt-8">
        <ProformaForm />
      </div>

      <Section id="bos-proforma" title="Boş proforma fatura (Word, Excel, PDF)">
        <p>
          Formu kullanmak istemiyorsan boş şablonu indirip kendi bilgisayarında doldurabilirsin. Üç biçim de aynı bölümleri içerir: logo alanı,
          proforma numarası ve tarihi, satıcı ve alıcı bilgileri, kalem tablosu, iskonto ve KDV satırları, teslim ve ödeme koşulları, kaşe ve imza alanı.
        </p>
        <ul>
          <li>
            <strong>Word:</strong> Yazıyı ve düzeni serbestçe değiştirmek isteyenler için. Hesap yapmaz; toplamları kendin yazarsın.
          </li>
          <li>
            <strong>Excel:</strong> Satır tutarı, iskonto, KDV ve genel toplamı formüllerle kendisi hesaplar. Ayrıntılar{' '}
            <Link href="/proforma-fatura-ornegi-excel">proforma fatura Excel şablonu</Link> sayfasında.
          </li>
          <li>
            <strong>PDF:</strong> Yazdırıp elle doldurmak için.
          </li>
        </ul>
        <div className="space-y-4">
          <DownloadList title="Türkçe proforma fatura" files={TEMPLATE_FILES.tr} />
          <DownloadList title="İngilizce proforma invoice" files={TEMPLATE_FILES.en} />
        </div>
      </Section>

      <Section id="doldurulmus-ornek" title="Doldurulmuş örnek">
        <p>
          Aşağıda bir tekstil firmasının bir mağazaya hazırladığı proforma faturayı görüyorsun. Firmalar temsilidir; düzeni ve hesapları kendi
          proformanda nasıl görüneceğini göstermek için seçildi.
        </p>
        <ProformaPreview doc={SAMPLE_DOC} />
        <p>Örnekteki tutarlar şöyle hesaplandı:</p>
        <ul>
          <li>
            Tişört: 250 × 185 = 46.250 TL; %5 satır iskontosu düşülünce <strong>{formatAmount(t.lines[0].net)} TL</strong>.
          </li>
          <li>Logo uygulaması ve koliler iskontosuz: 5.625,00 TL ve 12.505,00 TL. Ara toplam {formatAmount(t.subtotal)} TL.</li>
          <li>
            %2 genel iskonto ara toplamdan düşülür ({formatAmount(t.globalDiscount)} TL). KDV, iskonto düşülmüş tutar üzerinden ve her kalemin kendi
            oranıyla hesaplanır: tişörtlerde %10, diğerlerinde %20.
          </li>
          <li>
            KDV matrahı {formatAmount(t.base)} TL + KDV {formatAmount(t.vat)} TL = genel toplam <strong>{formatAmount(t.grand)} TL</strong>.
          </li>
        </ul>
        <LoadSampleButton />
      </Section>

      <Section id="ingilizce-proforma" title="İngilizce proforma ve ihracat">
        <p>
          Yurt dışındaki bir alıcıya gönderilen proforma faturaya <em>proforma invoice</em> denir. Formda dili İngilizce seçtiğinde PDF’teki tüm
          başlıklar İngilizceye çevrilir (Seller, Buyer, Unit Price, VAT, Total gibi); yazdığın ürün adları ve notlar olduğu gibi kalır.
        </p>
        <p>İhracat proformasında yurt içi proformadan farklı olarak şunlara dikkat et:</p>
        <ul>
          <li>
            <strong>Teslim şekli (Incoterms):</strong> EXW, FCA, FOB, CIF, DAP gibi bir teslim şeklini ve yerini yaz (ör. “FOB Mersin”). Navlun ve
            sigortanın kimde olduğu buradan anlaşılır.
          </li>
          <li>
            <strong>Para birimi:</strong> Genellikle USD ya da EUR kullanılır. Kur farkı riskine karşı geçerlilik süresini kısa tut.
          </li>
          <li>
            <strong>KDV:</strong> İhracat teslimleri KDV’den istisna olduğu için KDV oranı genellikle %0 yazılır.
          </li>
          <li>
            <strong>Ödeme ve banka:</strong> Peşin (T/T), akreditif (L/C) ya da vesaik mukabili (CAD) gibi ödeme şeklini ve IBAN ile SWIFT kodunu
            açıkça yaz. Alıcı, bankasında akreditif açarken bu bilgileri proformadan alır.
          </li>
          <li>
            <strong>Ürün bilgisi:</strong> Ürün adının yanına gümrük tarife (GTİP/HS) kodu, menşe ülke ve ambalaj bilgisi eklemek gümrük işlemlerini
            kolaylaştırır.
          </li>
        </ul>
      </Section>

      <Section id="proformada-neler-olmali" title="Proformada neler olmalı?">
        <p>Proforma için zorunlu bir biçim yoktur; ancak alıcının karar vermesi ve sonradan anlaşmazlık çıkmaması için şu bilgilerin yer alması gerekir:</p>
        <ol>
          <li>“Proforma fatura” başlığı, proforma numarası ve düzenleme tarihi.</li>
          <li>Satıcının ve alıcının unvanı, adresi, vergi dairesi ve vergi numarası, iletişim bilgisi.</li>
          <li>Her kalemin açıklaması, miktarı, birimi ve birim fiyatı; varsa iskonto oranı.</li>
          <li>KDV oranı ve tutarı, ara toplam ve genel toplam; para birimi açıkça yazılmış olarak.</li>
          <li>Teklifin geçerlilik süresi.</li>
          <li>Teslim şekli, yeri ve süresi.</li>
          <li>Ödeme koşulu ve banka bilgileri.</li>
          <li>Kaşe ve imza ile “resmî fatura yerine geçmez” notu.</li>
        </ol>
        <p>
          Proformanın ne işe yaradığını ve faturadan farkını daha ayrıntılı okumak istersen{' '}
          <Link href="/rehber/proforma-fatura-nedir">proforma fatura nedir rehberine</Link> göz at. Fiyatların KDV dahil mi hariç mi olduğundan emin
          değilsen <Link href="/araclar/kdv-hesaplama">KDV hesaplama</Link>, iskontoları kontrol etmek için{' '}
          <Link href="/araclar/indirim-hesaplama">indirim hesaplama</Link> aracını kullanabilirsin.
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
