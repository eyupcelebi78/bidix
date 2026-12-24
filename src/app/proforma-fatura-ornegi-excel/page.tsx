import type { Metadata } from 'next'
import Link from 'next/link'
import { DownloadList, Section, TEMPLATE_FILES, TemplatePage } from '@/components/proforma/template-page'
import { calcProforma, formatAmount, formatQty, SAMPLE_DOC } from '@/lib/proforma'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { toolBySlug, toolMetadata, TOOLS_UPDATED } from '@/lib/tools'

const tool = toolBySlug('proforma-fatura-ornegi-excel')
const description =
  'Formüllü proforma fatura Excel şablonunu ücretsiz indir. İskonto, KDV ve toplam otomatik hesaplanır. Türkçe ve İngilizce.'

export const metadata: Metadata = toolMetadata(tool, 'Proforma Fatura Örneği Excel – Ücretsiz İndir', description)

const xlsx = [TEMPLATE_FILES.tr[1], TEMPLATE_FILES.en[1]]

// Önizleme: Excel'deki gerçek hücre düzeni (B–H sütunları, 13. satır başlık)
function SheetPreview() {
  const t = calcProforma(SAMPLE_DOC.items, SAMPLE_DOC.discount)
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  const head = ['No', 'Ürün / Hizmet', 'Miktar', 'Birim', 'Birim Fiyat', 'İsk. %', 'KDV %', 'Tutar']
  const cell = 'border border-border px-2 py-1.5 whitespace-nowrap'
  const totals: [string, number, string?][] = [
    ['Brüt Toplam', t.gross],
    ['Satır İskontoları', t.lineDiscount],
    ['Ara Toplam', t.subtotal],
    ['Genel İskonto %', t.globalDiscount, formatQty(SAMPLE_DOC.discount)],
    ['KDV Matrahı', t.base],
    ['KDV', t.vat],
    ['GENEL TOPLAM (TL)', t.grand],
  ]
  return (
    <figure className="mt-6">
      <p className="mb-2 text-xs text-muted-foreground sm:hidden">Tabloyu sağa kaydırarak tutar ve toplam sütununu görebilirsin.</p>
      <div tabIndex={0} role="region" aria-label="Excel şablonu önizlemesi" className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
        <table className="w-full min-w-[640px] border-collapse text-[13px] tabular-nums">
          <thead>
            <tr className="bg-muted text-xs text-muted-foreground">
              <th className={`${cell} w-8`} />
              {cols.map((c) => (
                <th key={c} className={`${cell} font-normal`}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`${cell} bg-muted text-center text-xs text-neutral-600 dark:text-neutral-300`}>13</td>
              {head.map((h) => (
                <td key={h} className={`${cell} bg-emerald-700 font-semibold text-white`}>{h}</td>
              ))}
            </tr>
            {SAMPLE_DOC.items.map((it, i) => (
              <tr key={i}>
                <td className={`${cell} bg-muted text-center text-xs text-neutral-600 dark:text-neutral-300`}>{14 + i}</td>
                <td className={`${cell} text-center text-muted-foreground`}>{i + 1}</td>
                <td className={`${cell} bg-emerald-500/5`}>{it.name}</td>
                <td className={`${cell} bg-emerald-500/5 text-right`}>{formatQty(it.qty)}</td>
                <td className={`${cell} bg-emerald-500/5`}>{it.unit}</td>
                <td className={`${cell} bg-emerald-500/5 text-right`}>{formatAmount(it.price)}</td>
                <td className={`${cell} bg-emerald-500/5 text-right`}>{it.discount || ''}</td>
                <td className={`${cell} bg-emerald-500/5 text-right`}>{it.vat}</td>
                <td className={`${cell} bg-muted/70 text-right`}>{formatAmount(t.lines[i].net)}</td>
              </tr>
            ))}
            {totals.map(([label, value, input], i) => (
              <tr key={label}>
                <td className={`${cell} bg-muted text-center text-xs text-neutral-600 dark:text-neutral-300`}>{30 + i}</td>
                <td colSpan={4} className="border border-border" />
                <td colSpan={input ? 1 : 2} className={`${cell} text-right ${i === 6 ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                  {label}
                </td>
                {input && <td className={`${cell} bg-emerald-500/5 text-right`}>{input}</td>}
                <td className={`${cell} bg-muted/70 text-right ${i === 6 ? 'font-semibold' : ''}`}>{formatAmount(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        Şablonun kalem ve toplam bölümü, temsili verilerle. Yeşil hücrelere sen yazarsın, gri hücreler formülle hesaplanır.
      </figcaption>
    </figure>
  )
}

const formulas: [string, string, string][] = [
  ['H14 (Tutar)', '=IF(N(C14)*N(E14)=0;"";N(C14)*N(E14)*(1-N(F14)/100))', 'Miktar × birim fiyat, satır iskontosu düşülmüş. Miktar ya da fiyat boşsa hücre boş kalır.'],
  ['H30 (Brüt Toplam)', '=SUMPRODUCT(C14:C28;E14:E28)', 'İskontolardan önce tüm kalemlerin miktar × fiyat toplamı.'],
  ['H31 (Satır İskontoları)', '=H30-H32', 'Brüt toplam ile ara toplam arasındaki fark.'],
  ['H32 (Ara Toplam)', '=SUM(H14:H28)', 'Satır iskontoları düşülmüş tutarların toplamı.'],
  ['H33 (Genel İskonto)', '=H32*N(G33)/100', 'G33’e yazdığın genel iskonto oranının tutarı.'],
  ['H34 (KDV Matrahı)', '=H32-H33', 'Tüm iskontolar düşüldükten sonra KDV’ye tabi tutar.'],
  ['H35 (KDV)', '=SUMPRODUCT(H14:H28;G14:G28)/100*(1-N(G33)/100)', 'Her satırın KDV’si kendi oranıyla, genel iskonto düşülerek hesaplanır.'],
  ['H36 (Genel Toplam)', '=H34+H35', 'KDV matrahı ile KDV’nin toplamı.'],
]

const faqs = [
  {
    q: 'Şablonda makro var mı? Açarken uyarı çıkar mı?',
    a: 'Makro yok. Dosya .xlsx biçimindedir ve yalnızca standart formüller kullanır; bu yüzden “makroları etkinleştir” uyarısı çıkmaz.',
  },
  {
    q: '15 satır yetmiyor, nasıl kalem eklerim?',
    a: 'Gözden Geçir › Sayfa Korumasını Kaldır ile korumayı kapat. 28. satıra sağ tıklayıp yukarıya satır ekle ve bir üstteki Tutar hücresini aşağı kopyala. Satırı tablonun içine eklediğin için toplam formüllerinin aralığı kendiliğinden genişler. Çok sayıda kalemde sayfa A4’e sığmayabilir; o zaman yazdırırken ölçeği kontrol et.',
  },
  {
    q: 'Google E-Tablolar ya da LibreOffice ile kullanabilir miyim?',
    a: 'Şablonu LibreOffice Calc’ta açıp formülleri test ettik. Yalnızca SUM, SUMPRODUCT, IF ve N gibi yaygın işlevler kullandığı için Google E-Tablolar’a yükleyerek de kullanabilirsin; sayfa koruması ve açılır liste programdan programa farklı görünebilir.',
  },
  {
    q: 'Sayılar neden bazen 1,250.50 biçiminde görünüyor?',
    a: 'Sayı biçimi bilgisayarının bölge ayarına göre gösterilir. Türkçe ayarlı Excel’de tutarlar 1.250,50 olarak görünür; hesap aynıdır.',
  },
  {
    q: 'Excel şablonu ücretli mi, kayıt gerekiyor mu?',
    a: 'Hayır. Şablonu üyeliksiz ve ücretsiz indirebilir, istediğin kadar kullanabilirsin.',
  },
]

export default function ProformaExcelPage() {
  const url = `${SITE_URL}${tool.path}`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Proforma Fatura Örneği Excel',
      url,
      description,
      inLanguage: 'tr-TR',
      dateModified: TOOLS_UPDATED,
      isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Araçlar', item: `${SITE_URL}/araclar` },
        { '@type': 'ListItem', position: 3, name: 'Proforma fatura örneği', item: `${SITE_URL}/proforma-fatura-ornegi` },
        { '@type': 'ListItem', position: 4, name: 'Excel şablonu', item: url },
      ],
    },
  ]
  return (
    <TemplatePage
      tool={tool}
      jsonLd={jsonLd}
      title="Proforma Fatura Örneği Excel"
      crumbs={[
        { name: 'Ana sayfa', href: '/' },
        { name: 'Araçlar', href: '/araclar' },
        { name: 'Proforma fatura örneği', href: '/proforma-fatura-ornegi' },
        { name: 'Excel şablonu' },
      ]}
      intro={
        <p>
          Miktarı ve birim fiyatı yazdığında satır tutarını, iskontoları, KDV’yi ve genel toplamı kendisi hesaplayan proforma fatura Excel şablonu.
          Makro içermez, A4 kâğıda tek sayfa basılacak şekilde ayarlıdır. Türkçe ve İngilizce sürümü var.
        </p>
      }
    >
      <SheetPreview />
      <div className="mt-6 space-y-3">
        <DownloadList title="Excel şablonunu indir" files={xlsx} heading={false} />
        <p className="text-sm text-muted-foreground">
          Word ya da boş PDF arıyorsan, veya Excel açmadan online doldurup PDF almak istersen{' '}
          <Link href="/proforma-fatura-ornegi" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
            proforma fatura örneği
          </Link>{' '}
          sayfasına geç.
        </p>
      </div>

      <Section id="nasil-kullanilir" title="Şablon nasıl kullanılır?">
        <ol>
          <li>Dosyayı indirip Excel’de aç. “Düzenlemeyi etkinleştir” uyarısı çıkarsa onayla.</li>
          <li>
            Sağ üstte proforma numarasını, tarihi ve geçerlilik süresini yaz; para birimini (TL, USD, EUR) açılır listeden seç. Genel toplam satırı
            seçtiğin para birimiyle yazılır.
          </li>
          <li>
            Satıcı ve alıcı kutularına unvan, adres, vergi dairesi ve numarası ile iletişim bilgisini yaz. Kutunun içinde alt satıra geçmek için Alt+Enter
            (Mac’te Option+Enter) kullan.
          </li>
          <li>
            Kalem tablosunda yalnızca yeşil hücreleri doldur: ürün adı, miktar, birim, birim fiyat, varsa iskonto yüzdesi ve KDV yüzdesi. Tutar sütunu ve
            alttaki toplamlar gri hücrelerdedir, onlara dokunman gerekmez.
          </li>
          <li>Logonu eklemek için sol üstteki alanı seç ve Ekle › Resim’i kullan.</li>
          <li>Yazdır ya da PDF olarak kaydet. Sayfa ayarları hazır olduğu için tek bir A4 sayfası çıkar.</li>
        </ol>
        <p>
          Formüllü hücreler yanlışlıkla silinmesin diye sayfa <strong>şifresiz</strong> korunur. Düzeni değiştirmek istersen Gözden Geçir › Sayfa
          Korumasını Kaldır demen yeterli. Dosyada ayrıca bu adımları anlatan bir “Nasıl Kullanılır” sayfası var.
        </p>
      </Section>

      <Section id="formuller" title="Kullanılan formüller">
        <p>
          Şablondaki her hesabı aşağıda görebilirsin. Türkçe Excel’de işlev adları Türkçe görünür (EĞER, TOPLA, TOPLA.ÇARPIM) ve bağımsız değişkenler
          noktalı virgülle ayrılır; hesap aynıdır. <code>N()</code> işlevi, hücre boşsa ya da yanlışlıkla metin yazılmışsa onu 0 sayar; böylece
          toplamlarda hata değeri görünmez.
        </p>
        <div tabIndex={0} role="region" aria-label="Şablondaki formüller" className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="p-3 font-semibold">Hücre</th>
                <th className="p-3 font-semibold">Formül</th>
                <th className="p-3 font-semibold">Ne hesaplar?</th>
              </tr>
            </thead>
            <tbody>
              {formulas.map(([c, f, d]) => (
                <tr key={c} className="border-t align-top">
                  <td className="whitespace-nowrap p-3 font-medium">{c}</td>
                  <td className="p-3">
                    <code className="break-all rounded bg-muted px-1.5 py-0.5 text-xs">{f}</code>
                  </td>
                  <td className="p-3 text-muted-foreground">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Örnek tablodaki tişört satırı: 250 × 185 × (1 − 5 ÷ 100) = 43.937,50. Aynı hesabı tek bir fiyat için hızlıca yapmak istersen{' '}
          <Link href="/araclar/indirim-hesaplama">indirim hesaplama</Link> aracını kullanabilirsin.
        </p>
      </Section>

      <Section id="kdv-iskonto" title="KDV ve iskonto ekleme">
        <p>
          <strong>KDV:</strong> Her kalemin KDV oranını kendi satırındaki “KDV %” hücresine sadece sayı olarak yaz (20, 10, 1 ya da 0). Farklı oranlı
          ürünler aynı proformada olabilir; şablon her satırın KDV’sini kendi oranıyla hesaplar ve toplar. Elindeki fiyat KDV dahilse, önce{' '}
          <Link href="/araclar/kdv-hesaplama">KDV hesaplama</Link> aracıyla KDV hariç birim fiyatı bul ve onu yaz; aksi halde KDV iki kez eklenir.
        </p>
        <p>
          <strong>Satır iskontosu:</strong> Belirli bir ürüne indirim yapacaksan o satırın “İsk. %” hücresine oranı yaz. İki ayrı iskonto (ör. %10 + %5)
          vereceksen bunları toplama; birleşik oranı yaz: 1 − (0,90 × 0,95) = %14,5.
        </p>
        <p>
          <strong>Genel iskonto:</strong> Tüm proformaya indirim yapacaksan toplamlar bölümündeki “Genel İskonto %” hücresini kullan. Bu oran satır
          iskontolarından sonra ara toplama uygulanır ve KDV, iskonto düşülmüş tutardan hesaplanır. Tutar olarak indirim vereceksen oranı şöyle bulabilirsin:
          indirim tutarı ÷ ara toplam × 100.
        </p>
      </Section>

      <Section id="ingilizce-excel" title="İngilizce Excel şablonu">
        <p>
          İngilizce dosya (<em>proforma invoice template</em>) aynı formülleri kullanır; yalnızca başlıklar ve bazı alanlar ihracata göre düzenlenmiştir:
        </p>
        <ul>
          <li>Başlıklar İngilizcedir: Seller / Exporter, Buyer / Consignee, Description, Unit Price, VAT, Total.</li>
          <li>Para birimi listesinde TRY, USD ve EUR vardır; tarih gün/ay/yıl olarak gösterilir.</li>
          <li>Koşullar bölümünde Incoterms teslim şekli, ödeme şekli ve SWIFT kodu için yer ayrılmıştır.</li>
          <li>İhracatta KDV oranını genellikle 0 bırakırsın; şablon bu durumda KDV satırını 0,00 gösterir.</li>
        </ul>
        <p>
          İhracat proformasına neler yazılması gerektiğini <Link href="/proforma-fatura-ornegi#ingilizce-proforma">İngilizce proforma ve ihracat</Link>{' '}
          bölümünde anlattık.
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
