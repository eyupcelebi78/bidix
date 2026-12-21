import Link from 'next/link'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'

const STEPS = [
  { title: 'Kalemleri yaz', text: 'Müşteri adını, ürün ya da hizmetleri, adet ve birim fiyatı gir. KDV ve toplamlar kendiliğinden hesaplanır.' },
  { title: 'PDF teklifini indir', text: 'Profesyonel görünümlü fiyat teklifin saniyeler içinde PDF olarak hazır. İstersen +%10 alternatif fiyatlı ikinci versiyonu da al.' },
  { title: 'Paylaş ve takip et', text: 'Teklifi WhatsApp veya e-posta ile gönder. Hesabınla müşterin teklifi linkten görüp onaylayabilir.' },
]

const FEATURES = [
  { title: 'Kayıt gerekmeden dene', text: 'Hesap açmadan ilk tekliflerini hemen hazırla, PDF olarak indir.' },
  { title: 'Hazır teklif şablonları', text: 'Modern, klasik ve sade tasarımlar arasından firmana uygun olanı seç.' },
  { title: 'Kaşe ve imza', text: 'Firma kaşeni ve imzanı bir kez yükle, tüm tekliflerinde otomatik yer alsın.' },
  { title: 'Excel ile ürün listesi', text: 'Ürün ve fiyat listeni Excel’den tek seferde içeri aktar, teklif hazırlarken seç.' },
  { title: 'Müşteri ve cari takibi', text: 'Müşterilerini, tekliflerini ve cari ekstreni tek panelden izle.' },
  { title: 'Linkten onay', text: 'Müşterin teklifi paylaşılan linkten açar, kabul ya da ret cevabını verir.' },
]

const FAQ = [
  {
    q: 'Bidix ücretsiz mi?',
    a: 'Evet. Kayıt olmadan ücretsiz deneme hakkınla teklif hazırlayabilirsin; ücretsiz hesap açarak sınırsız teklif oluşturabilirsin. Bazı özel tasarım şablonları Premium üyelere açıktır.',
  },
  {
    q: 'Fiyat teklifi nasıl hazırlanır?',
    a: 'Bir fiyat teklifinde firma ve müşteri bilgileri, ürün/hizmet kalemleri, adet ve birim fiyatlar, KDV, genel toplam ve teklifin geçerlilik süresi bulunur. Bidix’te kalemleri yazman yeterli; hesaplamaları ve PDF düzenini Bidix yapar.',
  },
  {
    q: 'Teklifimi müşteriye nasıl gönderirim?',
    a: 'Hazırlanan PDF’i indirip istediğin kanaldan gönderebilir ya da doğrudan WhatsApp ve e-posta ile paylaşabilirsin. Hesabın varsa müşterine teklif linki gönderip onayını alabilirsin.',
  },
  {
    q: 'Tekliflerim nerede saklanıyor?',
    a: 'Kayıt olmadan hazırladığın teklifler bu tarayıcıda 2 gün saklanır. Hesabınla hazırladığın teklifler panelinde listelenir.',
  },
  {
    q: 'Teklif formuma firma logosu veya kaşe ekleyebilir miyim?',
    a: 'Evet. Hesabından firma bilgilerini, kaşeni ve imzanı yükleyebilirsin; tüm tekliflerin bunlarla birlikte hazırlanır.',
  },
]

/** Ana sayfanın arama motorlarına ve ziyaretçiye ürünü anlatan alt bölümü. */
export function SeoContent() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'tr-TR',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ]

  return (
    <div className="border-t bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6" aria-labelledby="nasil-calisir">
        <h2 id="nasil-calisir" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Online fiyat teklifi 3 adımda hazır
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground text-pretty">
          Excel ya da Word şablonlarıyla uğraşmadan, profesyonel bir teklif formunu dakikalar değil saniyeler içinde oluştur.
        </p>
        <ol className="mt-10 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border bg-card p-6">
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-muted/40 dark:bg-muted/10" aria-labelledby="ozellikler">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 id="ozellikler" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Küçük işletmeler için teklif programı
          </h2>
          <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link
              href="/register"
              className="inline-flex rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
            >
              Ücretsiz hesap oluştur
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="sss">
        <h2 id="sss" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Sık sorulan sorular
        </h2>
        <div className="mt-8 divide-y rounded-2xl border">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {f.q}
                <span className="text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} Bidix · Online fiyat teklifi hazırlama</span>
          <nav className="flex gap-4">
            <Link href="/login" className="hover:text-foreground">Giriş yap</Link>
            <Link href="/register" className="hover:text-foreground">Kaydol</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
