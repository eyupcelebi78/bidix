import Link from 'next/link'
import { SiteFooter } from '@/components/site-chrome'
import { LOGO_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import { contentPath, listPublishedPages } from '@/lib/content-pages'

const STEPS = [
  { title: 'Kalemleri yaz', text: 'Müşteri adını, ürün ya da hizmetleri, adet ve birim fiyatı gir. KDV ve toplamlar kendiliğinden hesaplanır.' },
  { title: 'PDF teklifini indir', text: 'Profesyonel görünümlü fiyat teklifin saniyeler içinde PDF olarak hazır. İstersen +%10 alternatif fiyatlı ikinci versiyonu da al.' },
  { title: 'Paylaş ve takip et', text: 'Teklifi WhatsApp veya e-posta ile gönder. Hesabınla müşterin teklifi linkten görüp onaylayabilir.' },
]

const FEATURES = [
  { title: 'Kayıt gerekmeden dene', text: 'Hesap açmadan ilk tekliflerini hemen hazırla, PDF olarak indir.' },
  { title: 'Hazır teklif şablonları', text: '7 farklı tasarım arasından firmana uygun olanı seç; hepsi ücretsiz.' },
  { title: 'Kaşe ve imza', text: 'Firma kaşeni ve imzanı bir kez yükle, tüm tekliflerinde otomatik yer alsın.' },
  { title: 'Excel ile ürün listesi', text: 'Ürün ve fiyat listeni Excel’den tek seferde içeri aktar, teklif hazırlarken seç.' },
  { title: 'Müşteri ve cari takibi', text: 'Müşterilerini, tekliflerini ve cari ekstreni tek panelden izle.' },
  { title: 'Linkten onay', text: 'Müşterin teklifi paylaşılan linkten açar, kabul ya da ret cevabını verir.' },
]

const FAQ = [
  {
    q: 'Bidix ücretsiz mi?',
    a: 'Evet, tamamen ücretsiz. Bidix kâr amacı gütmeyen bir araçtır; ücretli üyelik yoktur. Kayıt olmadan deneme hakkınla teklif hazırlayabilir, ücretsiz hesap açarak sınırsız teklif oluşturabilir ve tüm şablonları kullanabilirsin.',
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
export async function SeoContent() {
  const guides = (await listPublishedPages(20)).filter((p) => !p.noindex).slice(0, 4)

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
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}${LOGO_URL}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: 'tr-TR',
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
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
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
              data-track="cta_register" href="/register"
              className="inline-flex rounded-full bg-emerald-700 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
            >
              Ücretsiz hesap oluştur
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-16 sm:px-6" aria-labelledby="neden">
        <h2 id="neden" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Neden Bidix?
        </h2>
        <div className="mt-6 space-y-4 leading-7 text-muted-foreground">
          <p>
            Bidix kâr amacı gütmeyen, tamamen ücretsiz bir teklif hazırlama aracıdır. Ücretli üyelik, gizli ücret ya da
            reklam yoktur. Amacımız; esnafın, serbest çalışanların ve küçük işletmelerin profesyonel görünümlü fiyat
            tekliflerini Excel veya Word şablonlarıyla uğraşmadan, birkaç saniyede hazırlayabilmesi.
          </p>
          <p>
            Klima montajından ofis temizliğine, inşaat malzemesinden danışmanlığa kadar her sektörde kalemlerini yazman
            yeterli: KDV ve toplamlar otomatik hesaplanır, firma bilgilerin ve kaşen eklenir, teklifin PDF olarak hazırlanır.
            Müşterine WhatsApp veya e-posta ile gönderebilir, hesabınla müşterinin teklifi linkten onaylamasını sağlayabilirsin.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="sss">
        <h2 id="sss" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Sık sorulan sorular
        </h2>
        <dl className="mt-8 divide-y rounded-2xl border">
          {FAQ.map((f) => (
            <div key={f.q} className="px-5 py-5">
              <dt className="font-medium">{f.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {guides.length > 0 && (
        <section className="border-t bg-muted/40 dark:bg-muted/10" aria-labelledby="rehberler">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <h2 id="rehberler" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Teklif hazırlama rehberleri
              </h2>
              <Link href="/rehber" className="shrink-0 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                Tümü →
              </Link>
            </div>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {guides.map((g) => (
                <li key={g.id}>
                  <Link
                    href={contentPath(g.slug)}
                    className="block h-full rounded-2xl border bg-card p-5 transition-colors hover:border-emerald-600/60"
                  >
                    <h3 className="font-semibold">{g.title}</h3>
                    {g.excerpt && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{g.excerpt}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  )
}
