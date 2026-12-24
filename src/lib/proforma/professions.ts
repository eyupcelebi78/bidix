/**
 * Fiyat teklifi formu için mesleğe göre hazır kalemler. Fiyatlar bilerek boş:
 * her iş ve bölge için farklıdır, kullanıcı kendisi yazar.
 */
export type ProfessionItem = { name: string; unit: string; vat: number }
export type Profession = { key: string; name: string; note?: string; items: ProfessionItem[] }

const v20 = (name: string, unit: string): ProfessionItem => ({ name, unit, vat: 20 })

export const PROFESSIONS: Profession[] = [
  {
    key: 'elektrik',
    name: 'Elektrik tesisatı',
    items: [
      v20('Keşif ve tesisat projelendirme', 'hizmet'),
      v20('Kablo çekimi (NYM 3x2,5 mm²)', 'metre'),
      v20('Kablo kanalı ve spiral boru', 'metre'),
      v20('Priz ve anahtar montajı', 'adet'),
      v20('Sigorta kutusu ve kaçak akım rölesi montajı', 'adet'),
      v20('Aydınlatma armatürü montajı', 'adet'),
      v20('Topraklama ölçümü ve raporu', 'hizmet'),
    ],
  },
  {
    key: 'mantolama',
    name: 'Dış cephe mantolama',
    items: [
      v20('Cephe iskelesi kurulumu ve sökümü', 'm²'),
      v20('Yalıtım levhası (EPS / taşyünü, 5 cm)', 'm²'),
      v20('Yapıştırma harcı ve dübelleme', 'm²'),
      v20('Donatı filesi ve sıva', 'm²'),
      v20('Dekoratif son kat sıva', 'm²'),
      v20('Dış cephe boyası', 'm²'),
      v20('Söve, denizlik ve köşe profilleri', 'metre'),
    ],
  },
  {
    key: 'insaat',
    name: 'İnşaat',
    note: 'Konut teslimlerinde KDV oranı konutun niteliğine göre değişebilir; oranı muhasebecinle kontrol et.',
    items: [
      v20('Hafriyat ve kazı', 'm³'),
      v20('Hazır beton (C30)', 'm³'),
      v20('İnşaat demiri', 'ton'),
      v20('Kalıp işçiliği', 'm²'),
      v20('Tuğla / gazbeton duvar örülmesi', 'm²'),
      v20('İç sıva', 'm²'),
      v20('Şantiye ve iş güvenliği giderleri', 'hizmet'),
    ],
  },
  {
    key: 'boya',
    name: 'Boya badana',
    items: [
      v20('Koruma örtüsü ve bantlama', 'hizmet'),
      v20('Zemin hazırlığı, alçı ve macun', 'm²'),
      v20('Astar boya', 'm²'),
      v20('İç cephe boyası (2 kat)', 'm²'),
      v20('Tavan boyası', 'm²'),
      v20('Kapı ve kasa boyası', 'adet'),
      v20('İş sonu temizliği', 'hizmet'),
    ],
  },
  {
    key: 'temizlik',
    name: 'Temizlik',
    items: [
      v20('Ofis temizliği (haftada 5 gün)', 'ay'),
      v20('Cam silme (iç ve dış)', 'm²'),
      v20('Halı ve koltuk yıkama', 'm²'),
      v20('İnşaat sonrası temizlik', 'm²'),
      v20('Temizlik malzemesi ve sarf', 'ay'),
      v20('Ek personel (saatlik)', 'saat'),
    ],
  },
  {
    key: 'web',
    name: 'Web tasarım / yazılım',
    items: [
      v20('Analiz ve proje planı', 'hizmet'),
      v20('Arayüz tasarımı (UI/UX)', 'sayfa'),
      v20('Web sitesi geliştirme', 'proje'),
      v20('İçerik yönetim paneli', 'hizmet'),
      v20('Alan adı ve barındırma (1 yıl)', 'yıl'),
      v20('Temel SEO kurulumu', 'hizmet'),
      v20('Bakım ve teknik destek', 'ay'),
    ],
  },
  {
    key: 'nakliye',
    name: 'Nakliye',
    items: [
      v20('Ev / ofis eşyası taşıma', 'hizmet'),
      v20('Paketleme ve ambalaj malzemesi', 'hizmet'),
      v20('Mobilya söküm ve montaj', 'hizmet'),
      v20('Dış cephe asansörü', 'kat'),
      v20('Şehirlerarası yol ücreti', 'km'),
      v20('Taşıma sigortası', 'hizmet'),
    ],
  },
  {
    key: 'fotograf',
    name: 'Fotoğrafçı',
    items: [
      v20('Fotoğraf çekimi', 'saat'),
      v20('Ürün fotoğrafı (beyaz fon)', 'adet'),
      v20('Fotoğraf düzenleme ve rötuş', 'adet'),
      v20('Kısa tanıtım videosu', 'adet'),
      v20('Ulaşım ve ekipman', 'hizmet'),
      v20('Albüm baskısı', 'adet'),
    ],
  },
]

export const professionByKey = (key: string) => PROFESSIONS.find((p) => p.key === key)
