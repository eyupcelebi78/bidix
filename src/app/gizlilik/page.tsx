import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'

const CONTACT = 'theeyce@hotmail.com'
const UPDATED = '2026-12-24'
// Google Analytics yalnızca bu değişken tanımlıysa yüklenir; metin buna göre değişir.
const USES_GA = !!(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_GOOGLE_ADS_ID)

export const metadata: Metadata = {
  title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
  description: 'Bidix hangi kişisel verileri neden işler, ne kadar saklar ve haklarını nasıl kullanabilirsin? Gizlilik politikası ve KVKK aydınlatma metni.',
  alternates: { canonical: '/gizlilik' },
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground [&_b]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{children}</div>
    </section>
  )
}

const mail = (
  <a href={`mailto:${CONTACT}`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
    {CONTACT}
  </a>
)

export default function PrivacyPage() {
  const updated = new Date(UPDATED).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Gizlilik politikası ve KVKK aydınlatma metni</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Son güncelleme: <time dateTime={UPDATED}>{updated}</time>
        </p>
        <p className="mt-6 leading-relaxed">
          Bidix, fiyat teklifi hazırlamak için ücretsiz ve kâr amacı gütmeyen bir web uygulamasıdır. Bu metin, 6698 sayılı Kişisel Verilerin
          Korunması Kanunu (KVKK) kapsamında hangi verileri, hangi amaçla işlediğimizi ve haklarını nasıl kullanabileceğini açıklar. Reklam
          göstermeyiz ve verilerini kimseye satmayız.
        </p>

        <Section title="1. Veri sorumlusu ve iletişim">
          <p>
            Veri sorumlusu Bidix’in (www.bidix.app) işletmecisidir. Kişisel verilerinle ilgili her türlü soru ve talep için {mail} adresine
            yazabilirsin.
          </p>
        </Section>

        <Section title="2. Hangi verileri işliyoruz?">
          <ul>
            <li>
              <b>Hesap bilgileri:</b> E-posta adresin ve şifren. Şifren yalnızca geri döndürülemez biçimde (özet olarak) saklanır; biz dahil kimse
              göremez.
            </li>
            <li>
              <b>Google ile giriş yaparsan:</b> Google’ın bizimle paylaştığı ad, e-posta adresi ve profil fotoğrafı bağlantısı. Google hesabının
              şifresine veya başka verilerine erişmeyiz.
            </li>
            <li>
              <b>Uygulamaya girdiğin içerik:</b> Firma bilgilerin ve logon, kaşe ve imza görselleri, ürün listen, müşteri (cari) bilgilerin ve
              hazırladığın teklifler.
            </li>
            <li>
              <b>Üye olmadan teklif hazırlarsan:</b> Ana sayfada hazırladığın teklifler, tarayıcına yazılan rastgele bir kimlikle eşleştirilerek
              sunucuda tutulur. Bu kimliğin kendisi değil, yalnızca özeti saklanır.
            </li>
            <li>
              <b>Kullanım istatistikleri:</b> Hangi sayfaların ziyaret edildiği, ziyaretçinin nereden geldiği (ör. Google, Instagram), cihaz
              türü, tarayıcı ve ülke. Bunun için çerez kullanmayız ve IP adresini saklamayız. Ziyaretçileri ayırt etmek için IP adresi ve
              tarayıcı bilgisinden, her gün değişen gizli bir değerle tek yönlü bir özet üretilir. Bu özetten kimliğin ya da IP adresin geri
              çıkarılamaz ve ertesi gün aynı kişiyle eşleştirilemez.
            </li>
            <li>
              <b>Güvenlik kayıtları:</b> Kötüye kullanımı önlemek için (ör. kısa sürede çok fazla PDF üretimi) IP adresinin özeti kısa süre
              tutulur. Barındırma sağlayıcımız da teknik kayıtlar (istek zamanı, adres, IP) tutar.
            </li>
          </ul>
        </Section>

        <Section title="3. Ücretsiz araçlar ve dosyaların">
          <p>
            <Link href="/araclar" className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              PDF birleştirme ve PDF ayırma
            </Link>{' '}
            araçları dosyalarını tamamen kendi tarayıcında işler. Dosyaların, dosya adların ve içerikleri sunucularımıza gönderilmez, saklanmaz.
            Hesaplama araçlarına yazdığın sayılar da yalnızca tarayıcında kalır. Yalnızca bir aracın kullanıldığı bilgisi (ör. “PDF birleştirildi”)
            istatistik olarak kaydedilir.
          </p>
        </Section>

        <Section title="4. Verileri hangi amaçla ve hangi hukuki sebeple işliyoruz?">
          <ul>
            <li>Hesabını oluşturmak, giriş yapmanı sağlamak ve teklif hazırlama hizmetini sunmak (KVKK m.5/2-c, sözleşmenin ifası).</li>
            <li>Hizmetin güvenliğini sağlamak ve kötüye kullanımı önlemek (m.5/2-f, meşru menfaat).</li>
            <li>Siteyi geliştirmek için anonim kullanım istatistikleri çıkarmak (m.5/2-f, meşru menfaat).</li>
            <li>Yasal yükümlülükleri yerine getirmek (m.5/2-ç).</li>
          </ul>
        </Section>

        <Section title="5. Ne kadar süre saklıyoruz?">
          <ul>
            <li>Hesap bilgilerin, firma bilgilerin, ürünlerin ve müşteri kayıtların: hesabın açık olduğu sürece.</li>
            <li>Kayıtlı kullanıcıların teklifleri: 7 gün. Sevk edildi olarak işaretlenen ve cari ekstrede kullanılan teklifler hesabın açık olduğu sürece.</li>
            <li>Üye olmadan hazırlanan teklifler: 2 gün.</li>
            <li>Kötüye kullanım önleme kayıtları (IP özeti): 2 gün.</li>
            <li>Anonim kullanım istatistikleri: en fazla 400 gün. Özet üretiminde kullanılan günlük gizli değerler 2 gün içinde silinir.</li>
          </ul>
        </Section>

        <Section title="6. Verileri kimlerle paylaşıyoruz?">
          <p>Verilerini satmayız ve reklam amacıyla paylaşmayız. Hizmeti sunabilmek için yalnızca şu altyapı sağlayıcılarını kullanırız:</p>
          <ul>
            <li>
              <b>Supabase:</b> veritabanı, kullanıcı girişi ve dosya depolama.
            </li>
            <li>
              <b>Railway:</b> uygulamanın çalıştığı sunucular.
            </li>
            <li>
              <b>Google:</b> yalnızca “Google ile devam et” seçeneğini kullanırsan, girişin doğrulanması için.
            </li>
            {USES_GA && (
              <li>
                <b>Google Analytics:</b> site kullanımını ölçmek için. Google Analytics tarayıcına çerez yerleştirebilir.
              </li>
            )}
          </ul>
          <p>
            Bu sağlayıcıların sunucuları yurt dışında bulunabilir. Verilerin hizmetin sunulması için bu sağlayıcılara aktarılır (KVKK m.9). Bir
            teklifi paylaşım bağlantısıyla gönderirsen, bağlantıya sahip olan herkes o teklifi görebilir; bağlantıyı kimlerle paylaşacağına sen
            karar verirsin. Yasal olarak zorunlu olduğunda yetkili kurumlarla paylaşım yapılabilir.
          </p>
        </Section>

        <Section title="7. Çerezler ve tarayıcı depolaması">
          <ul>
            <li>Giriş yaptığında oturumunu açık tutmak için zorunlu oturum çerezleri kullanılır.</li>
            <li>Üye olmadan hazırladığın tekliflerin sana gösterilebilmesi için tarayıcına rastgele bir kimlik içeren zorunlu bir çerez yazılır.</li>
            <li>Tema tercihin (açık/koyu) ve deneme hakkı sayacı gibi bilgiler yalnızca tarayıcının yerel depolamasında tutulur.</li>
            <li>Kullanım istatistikleri için çerez kullanılmaz.{USES_GA && ' Google Analytics etkinse Google’ın çerezleri kullanılabilir.'}</li>
          </ul>
        </Section>

        <Section title="8. Müşterilerine ait bilgiler">
          <p>
            Tekliflerine ve cari kayıtlarına eklediğin müşteri bilgileri (ad, firma, iletişim bilgisi gibi) senin sorumluluğundadır. Bu bilgileri
            yalnızca senin adına, teklif hazırlama hizmetini sunmak için saklarız ve başka bir amaçla kullanmayız.
          </p>
        </Section>

        <Section title="9. Hakların">
          <p>KVKK’nın 11. maddesi kapsamında şu haklara sahipsin:</p>
          <ul>
            <li>Kişisel verilerinin işlenip işlenmediğini öğrenmek ve işlenmişse bilgi talep etmek,</li>
            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek,</li>
            <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilmek,</li>
            <li>Eksik veya yanlış işlenmişse düzeltilmesini, KVKK’daki şartlar çerçevesinde silinmesini veya yok edilmesini istemek,</li>
            <li>Bu işlemlerin verilerin aktarıldığı üçüncü kişilere bildirilmesini istemek,</li>
            <li>Otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etmek,</li>
            <li>Kanuna aykırı işlenmesi sebebiyle zarara uğrarsan zararın giderilmesini talep etmek.</li>
          </ul>
          <p>
            Hesabının ve tüm verilerinin silinmesi dahil taleplerini {mail} adresine, hesabında kayıtlı e-posta adresinden yazarak iletebilirsin.
            Talebini en geç 30 gün içinde ücretsiz olarak sonuçlandırırız.
          </p>
        </Section>

        <Section title="10. Değişiklikler">
          <p>Bu metni hizmetteki değişikliklere göre güncelleyebiliriz. Güncel hali her zaman bu sayfadadır; en son güncelleme tarihi yukarıda yazar.</p>
        </Section>
      </main>
      <SiteFooter />
    </div>
  )
}
