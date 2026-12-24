import type { Metadata } from 'next'
import Link from 'next/link'
import { PdfMerger } from '@/components/tools/pdf-merger'
import { ToolPage, type Faq } from '@/components/tools/tool-page'
import { toolBySlug, toolJsonLd } from '@/lib/tools'
import { DEFAULT_OG_IMAGE } from '@/lib/site'

const tool = toolBySlug('pdf-birlestirme')
const description =
  'PDF birleştirme aracı: birden fazla PDF dosyasını sürükle, sırala ve tek PDF olarak indir. Ücretsiz, üyeliksiz; dosyaların cihazından çıkmaz.'

export const metadata: Metadata = {
  title: 'PDF Birleştirme — Ücretsiz ve Üyeliksiz',
  description,
  alternates: { canonical: tool.path },
  openGraph: { url: tool.path, type: 'website', title: 'PDF Birleştirme — Ücretsiz ve Üyeliksiz', description, images: [DEFAULT_OG_IMAGE] },
}

const faqs: Faq[] = [
  {
    q: 'Dosyalarım bir sunucuya yükleniyor mu?',
    a: 'Hayır. Birleştirme tamamen tarayıcında, kendi cihazında yapılır. PDF dosyaların, adları ve içerikleri hiçbir sunucuya gönderilmez.',
  },
  {
    q: 'Kaç dosya birleştirebilirim, boyut sınırı var mı?',
    a: 'Tek seferde en fazla 30 dosya ekleyebilirsin. Tek dosya en fazla 50 MB, hepsi birlikte en fazla 150 MB olabilir. Sınır, işlemin telefonlarda da sorunsuz çalışması için konuldu.',
  },
  {
    q: 'Şifreli PDF birleştirilebilir mi?',
    a: 'Hayır. Şifreli veya düzenlemeye kapalı PDF eklediğinde araç seni uyarır. Önce dosyanın şifresini kaldırman gerekir.',
  },
  {
    q: 'Sayfaların kalitesi düşer mi?',
    a: 'Hayır. Sayfalar yeniden basılmaz, olduğu gibi kopyalanır. Yazılar, görseller ve sayfa boyutları değişmez.',
  },
  {
    q: 'Birleştirilen dosyanın adı ne olur?',
    a: 'İndirilen dosyanın adı birlestirilmis.pdf olur. İndirdikten sonra istediğin adı verebilirsin.',
  },
  {
    q: 'Telefonda çalışır mı?',
    a: 'Evet. Dosyaları seçtikten sonra sıralamak için her dosyanın yanındaki yukarı ve aşağı oklarını kullanabilirsin.',
  },
]

export default function PdfMergePage() {
  return (
    <ToolPage
      tool={tool}
      jsonLd={toolJsonLd(tool, {
        description,
        features: ['Çoklu PDF birleştirme', 'Sürükle-bırak ile sıralama', 'Sayfa sayısı ve boyut gösterimi', 'Tarayıcıda çalışır, dosya yüklenmez'],
      })}
      title="PDF birleştirme"
      intro="Birden fazla PDF dosyasını tek dosyada topla. Dosyaları ekle, sırasını ayarla ve birleştirilmiş PDF'i indir. Ücretsizdir, üyelik gerekmez."
      steps={[
        <>
          <b>PDF seç</b> düğmesine bas ya da dosyaları kutunun içine sürükleyip bırak. Her dosyanın adı, boyutu ve sayfa sayısı listede görünür.
        </>,
        <>Sırayı ayarla: dosyayı tutup sürükle ya da telefondaysan yukarı ve aşağı oklarını kullan. İstemediğin dosyayı çöp kutusuyla çıkar.</>,
        <>
          <b>Birleştir ve indir</b> düğmesine bas. Tüm sayfalar listedeki sırayla tek dosyada toplanır ve birlestirilmis.pdf olarak indirilir.
        </>,
      ]}
      examples={
        <>
          <p>
            <b>Teklif dosyası hazırlamak:</b> Fiyat teklifini, ürün kataloğunu ve referans listeni tek PDF yapıp müşterine tek ek olarak gönder.
            Teklifin yoksa{' '}
            <Link href="/" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Bidix ile ücretsiz hazırlayabilirsin
            </Link>
            .
          </p>
          <p>
            <b>Başvuru evrakı:</b> Kimlik fotokopisi, diploma ve özgeçmiş gibi ayrı ayrı taranmış belgeleri istenen sırayla birleştir.
          </p>
          <p>
            <b>Fatura arşivi:</b> Bir ayın faturalarını tarih sırasına koyup muhasebecine tek dosya olarak ilet.
          </p>
          <p>
            Tersini mi yapmak istiyorsun? Bir PDF’den belirli sayfaları çıkarmak için{' '}
            <Link href="/araclar/pdf-ayirma" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              PDF ayırma aracını
            </Link>{' '}
            kullan.
          </p>
        </>
      }
      faqs={faqs}
    >
      <PdfMerger />
    </ToolPage>
  )
}
