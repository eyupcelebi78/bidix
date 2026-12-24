import type { Metadata } from 'next'
import Link from 'next/link'
import { PdfSplitter } from '@/components/tools/pdf-splitter'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd } from '@/lib/tools'
import { DEFAULT_OG_IMAGE } from '@/lib/site'

const tool = toolBySlug('pdf-ayirma')
const description =
  'PDF ayırma ve bölme aracı: istediğin sayfaları ayıkla, gereksiz sayfaları sil ya da her sayfayı ayrı PDF yap. Ücretsiz, üyeliksiz; dosyan cihazından çıkmaz.'

export const metadata: Metadata = {
  title: 'PDF Ayırma ve Bölme — Sayfa Ayıklama, Ücretsiz',
  description,
  alternates: { canonical: tool.path },
  openGraph: { url: tool.path, type: 'website', title: 'PDF Ayırma ve Bölme — Sayfa Ayıklama, Ücretsiz', description, images: [DEFAULT_OG_IMAGE] },
}

const faqs: Faq[] = [
  {
    q: 'PDF dosyam bir sunucuya yükleniyor mu?',
    a: 'Hayır. Ayırma, sayfa ayıklama ve silme işlemleri tamamen tarayıcında, kendi cihazında yapılır. Dosyan, adı ve içeriği hiçbir sunucuya gönderilmez.',
  },
  {
    q: 'PDF’den yalnızca birkaç sayfayı nasıl çıkarırım?',
    a: '“Seçili sayfaları ayıkla” seçeneğini işaretle, sayfa numaralarına dokun ya da kutuya “2, 5-7” gibi yaz ve indir. Seçtiğin sayfalar yeni bir PDF olur; orijinal dosyan değişmez.',
  },
  {
    q: 'PDF’den sayfa silmek mümkün mü?',
    a: '“Seçili sayfaları sil” seçeneğinde işaretlediğin sayfalar çıkarılır, kalan sayfalar sırası bozulmadan yeni PDF olarak iner. En az bir sayfa kalmalıdır.',
  },
  {
    q: 'Her sayfayı ayrı PDF yapınca nasıl indirilir?',
    a: 'Birden fazla sayfa seçtiysen hepsi tek bir ZIP dosyası olarak iner. ZIP’i açtığında her sayfa “belge-sayfa-01.pdf” gibi ayrı bir PDF olarak durur.',
  },
  {
    q: 'Sayfa aralığını nasıl yazarım?',
    a: 'Aralık için tire, ayırmak için virgül kullan. “1-3, 5, 8-” yazarsan 1, 2, 3, 5 ve 8. sayfadan sona kadar olan sayfalar seçilir. “son” son sayfa demektir.',
  },
  {
    q: 'Şifreli PDF ayrılabilir mi?',
    a: 'Hayır. Şifreli ya da düzenlemeye kapalı PDF yüklediğinde araç seni uyarır; önce dosyanın şifresini kaldırman gerekir. Tek dosya en fazla 50 MB olabilir.',
  },
]

export default function PdfSplitPage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['PDF sayfa ayıklama', 'PDF’den sayfa silme', 'Her sayfayı ayrı PDF yapma (ZIP)', 'Sayfa aralığı ile seçim', 'Tarayıcıda çalışır, dosya yüklenmez'],
      })}
      title="PDF ayırma ve sayfa ayıklama"
      intro="Bir PDF dosyasını böl: istediğin sayfaları ayrı bir PDF olarak çıkar, gereksiz sayfaları sil ya da her sayfayı ayrı dosya yap. Ücretsizdir, üyelik gerekmez."
      steps={[
        <>
          <b>PDF seç</b> düğmesine bas ya da dosyayı kutuya sürükle. Dosyanın adı, boyutu ve sayfa sayısı görünür.
        </>,
        <>
          Ne yapmak istediğini seç: sayfaları <b>ayıkla</b>, <b>sil</b> ya da <b>her sayfayı ayrı PDF</b> yap.
        </>,
        <>Sayfa numaralarına dokunarak ya da kutuya “1-3, 5” gibi yazarak sayfaları seç. “Tek sayfalar” ve “Çift sayfalar” kısayollarını da kullanabilirsin.</>,
        <>İndir düğmesine bas. Yeni PDF (ya da birden fazla dosyada ZIP) cihazına iner; orijinal dosyan değişmez.</>,
      ]}
      examples={
        <>
          <p>
            <b>Tekliften tek sayfa göndermek:</b> Uzun bir teklif dosyasının yalnızca fiyat sayfasını müşterine iletmek için o sayfayı ayıkla.
            Teklifini baştan hazırlamak istersen{' '}
            <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Bidix ile ücretsiz oluşturabilirsin
            </Link>
            .
          </p>
          <p>
            <b>Taranmış belgeyi bölmek:</b> Tek seferde taranmış 20 sayfalık faturaları “Her sayfayı ayrı PDF yap” ile tek tek dosyalara ayır.
          </p>
          <p>
            <b>Boş ya da gereksiz sayfaları silmek:</b> Arka yüzü boş taranmış sayfaları “Çift sayfalar” kısayoluyla seç ve sil.
          </p>
          <p>
            Ayırdığın dosyaları sonra tekrar bir araya getirmek için{' '}
            <Link href="/araclar/pdf-birlestirme" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              PDF birleştirme aracını
            </Link>{' '}
            kullanabilirsin.
          </p>
        </>
      }
      faqs={faqs}
    >
      <PdfSplitter />
    </ToolPage>
  )
}
