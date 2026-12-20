/**
 * Ana sayfadaki "hızlı başla" örnekleri. Yalnızca formu doldurur; fiyatlar
 * örnektir, kullanıcı değiştirebilir.
 */
export interface ScenarioItem {
  name: string
  quantity: number
  unitPrice: number
  vatRate: number
}

export interface DemoScenario {
  id: string
  label: string
  customer: string
  items: ScenarioItem[]
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'web',
    label: 'Web sitesi',
    customer: 'Atlas Mimarlık',
    items: [
      { name: 'Kurumsal web sitesi tasarımı', quantity: 1, unitPrice: 25000, vatRate: 20 },
      { name: 'Alan adı ve hosting (1 yıl)', quantity: 1, unitPrice: 3500, vatRate: 20 },
      { name: 'Bakım ve destek (aylık)', quantity: 12, unitPrice: 1500, vatRate: 20 },
    ],
  },
  {
    id: 'klima',
    label: 'Klima montajı',
    customer: 'Yıldız Eczanesi',
    items: [
      { name: '12.000 BTU inverter klima', quantity: 2, unitPrice: 28500, vatRate: 20 },
      { name: 'Montaj işçiliği', quantity: 2, unitPrice: 2500, vatRate: 20 },
      { name: 'Bakır boru (metre)', quantity: 6, unitPrice: 450, vatRate: 20 },
    ],
  },
  {
    id: 'temizlik',
    label: 'Ofis temizliği',
    customer: 'Kuzey Lojistik',
    items: [
      { name: 'Genel ofis temizliği (aylık)', quantity: 1, unitPrice: 18000, vatRate: 20 },
      { name: 'Cam silme', quantity: 1, unitPrice: 4500, vatRate: 20 },
      { name: 'Halı yıkama (m²)', quantity: 40, unitPrice: 90, vatRate: 20 },
    ],
  },
  {
    id: 'catering',
    label: 'Etkinlik ikramı',
    customer: 'Ege Teknoloji',
    items: [
      { name: 'Öğle yemeği menüsü (kişi)', quantity: 50, unitPrice: 350, vatRate: 10 },
      { name: 'Kahve arası ikramı (kişi)', quantity: 50, unitPrice: 120, vatRate: 10 },
    ],
  },
  {
    id: 'danismanlik',
    label: 'Danışmanlık',
    customer: 'Mavi Gıda',
    items: [{ name: 'Yönetim danışmanlığı (saat)', quantity: 20, unitPrice: 2000, vatRate: 20 }],
  },
]
