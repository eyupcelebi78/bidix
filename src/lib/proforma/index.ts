/**
 * Proforma fatura: veri tipi, hesaplama, etiketler ve doğrulama.
 * Hem tarayıcıdaki form hem de PDF'i üreten sunucu aynı hesabı kullanır;
 * Excel şablonundaki formüller de birebir bu hesabı yapar.
 */

export type Lang = 'tr' | 'en'
/** Belge türü: proforma fatura ya da fiyat teklifi (aynı hesap ve düzen, farklı başlıklar) */
export type DocKind = 'proforma' | 'teklif'
export type Currency = 'TRY' | 'USD' | 'EUR'
export const CURRENCIES: Currency[] = ['TRY', 'USD', 'EUR']

export type Party = { name: string; address: string; tax: string; contact: string }

export type ProformaItem = {
  name: string
  qty: number
  unit: string
  price: number
  /** Satır iskontosu (%) */
  discount: number
  /** KDV oranı (%) */
  vat: number
}

export type ProformaDoc = {
  /** Verilmezse proforma */
  kind?: DocKind
  lang: Lang
  currency: Currency
  number: string
  /** YYYY-AA-GG ya da boş */
  date: string
  validity: string
  delivery: string
  deliveryTime: string
  payment: string
  bank: string
  notes: string
  seller: Party
  buyer: Party
  items: ProformaItem[]
  /** Genel iskonto (%), satır iskontolarından sonra ara toplama uygulanır */
  discount: number
  /** data:image/...;base64 biçiminde logo ya da null */
  logo: string | null
}

const num = (v: number) => (Number.isFinite(v) ? v : 0)
const pct = (v: number) => Math.min(100, Math.max(0, num(v)))

export type LineCalc = { gross: number; lineDiscount: number; net: number }
export type ProformaTotals = {
  lines: LineCalc[]
  /** Miktar × birim fiyat toplamı */
  gross: number
  lineDiscount: number
  /** Satır iskontolarından sonra ara toplam */
  subtotal: number
  globalDiscount: number
  /** KDV matrahı (tüm iskontolardan sonra) */
  base: number
  /** Oranına göre KDV (oran → tutar), küçükten büyüğe */
  vatByRate: { rate: number; amount: number }[]
  vat: number
  grand: number
}

/**
 * Satır tutarı = miktar × birim fiyat × (1 − satır iskontosu)
 * Genel iskonto ara toplama uygulanır; KDV iskontolu tutar üzerinden hesaplanır.
 */
export function calcProforma(items: Pick<ProformaItem, 'qty' | 'price' | 'discount' | 'vat'>[], globalDiscount: number): ProformaTotals {
  const g = pct(globalDiscount) / 100
  const lines = items.map((it) => {
    const gross = num(it.qty) * num(it.price)
    const net = gross * (1 - pct(it.discount) / 100)
    return { gross, lineDiscount: gross - net, net }
  })
  const sum = (f: (l: LineCalc) => number) => lines.reduce((a, l) => a + f(l), 0)
  const gross = sum((l) => l.gross)
  const subtotal = sum((l) => l.net)
  const globalDiscountAmount = subtotal * g
  const byRate = new Map<number, number>()
  items.forEach((it, i) => {
    const rate = pct(it.vat)
    if (!rate || !lines[i].net) return
    byRate.set(rate, (byRate.get(rate) ?? 0) + (lines[i].net * (1 - g) * rate) / 100)
  })
  const vatByRate = [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([rate, amount]) => ({ rate, amount }))
  const vat = vatByRate.reduce((a, v) => a + v.amount, 0)
  const base = subtotal - globalDiscountAmount
  return {
    lines,
    gross,
    lineDiscount: gross - subtotal,
    subtotal,
    globalDiscount: globalDiscountAmount,
    base,
    vatByRate,
    vat,
    grand: base + vat,
  }
}

/** 1250.5 → "1.250,50" (NaN/sonsuz gelirse 0,00) */
export function formatAmount(n: number): string {
  const v = Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
  return (Object.is(v, -0) ? 0 : v).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Miktar ve oranlar: gereksiz ondalık göstermeden (2 / 2,5) */
export function formatQty(n: number): string {
  return (Number.isFinite(n) ? n : 0).toLocaleString('tr-TR', { maximumFractionDigits: 3 })
}

export function currencyLabel(c: Currency, lang: Lang) {
  return c === 'TRY' ? (lang === 'tr' ? 'TL' : 'TRY') : c
}

export function formatDate(iso: string, lang: Lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return ''
  return lang === 'tr' ? `${m[3]}.${m[2]}.${m[1]}` : `${m[3]}/${m[2]}/${m[1]}`
}

export const LABELS = {
  tr: {
    title: 'PROFORMA FATURA',
    number: 'Proforma No',
    date: 'Tarih',
    validity: 'Geçerlilik',
    seller: 'Satıcı',
    buyer: 'Alıcı',
    tax: 'Vergi D. / No',
    no: 'No',
    item: 'Ürün / Hizmet',
    qty: 'Miktar',
    unit: 'Birim',
    price: 'Birim Fiyat',
    discount: 'İsk. %',
    vat: 'KDV %',
    amount: 'Tutar',
    gross: 'Brüt Toplam',
    lineDiscount: 'Satır İskontoları',
    subtotal: 'Ara Toplam',
    globalDiscount: 'Genel İskonto',
    base: 'KDV Matrahı',
    vatLine: 'KDV',
    grand: 'Genel Toplam',
    terms: 'Koşullar',
    delivery: 'Teslim Şekli',
    deliveryTime: 'Teslim Süresi',
    payment: 'Ödeme Koşulu',
    bank: 'Banka Bilgileri',
    notes: 'Not',
    signature: 'Kaşe / İmza',
    disclaimer: 'Bu belge proforma faturadır; resmî fatura yerine geçmez. Fiyatlar belirtilen geçerlilik süresi içinde geçerlidir.',
  },
  en: {
    title: 'PROFORMA INVOICE',
    number: 'Proforma No',
    date: 'Date',
    validity: 'Valid Until',
    seller: 'Seller',
    buyer: 'Buyer',
    tax: 'Tax Office / ID',
    no: 'No',
    item: 'Description',
    qty: 'Qty',
    unit: 'Unit',
    price: 'Unit Price',
    discount: 'Disc. %',
    vat: 'VAT %',
    amount: 'Amount',
    gross: 'Gross Total',
    lineDiscount: 'Line Discounts',
    subtotal: 'Subtotal',
    globalDiscount: 'Discount',
    base: 'Taxable Amount',
    vatLine: 'VAT',
    grand: 'Total',
    terms: 'Terms',
    delivery: 'Delivery Terms',
    deliveryTime: 'Delivery Time',
    payment: 'Payment Terms',
    bank: 'Bank Details',
    notes: 'Notes',
    signature: 'Stamp / Signature',
    disclaimer: 'This is a proforma invoice and not a tax invoice. Prices are valid for the period stated above.',
  },
} as const

type Labels = { -readonly [K in keyof (typeof LABELS)['tr']]: string }

const TEKLIF_LABELS: Record<Lang, Partial<Labels>> = {
  tr: {
    title: 'FİYAT TEKLİFİ',
    number: 'Teklif No',
    validity: 'Geçerlilik Tarihi',
    seller: 'Teklifi Veren',
    buyer: 'Müşteri',
    deliveryTime: 'İş / Teslim Süresi',
    payment: 'Ödeme Koşulları',
    disclaimer: 'Bu belge bir fiyat teklifidir, fatura yerine geçmez. Teklif, belirtilen geçerlilik tarihine kadar geçerlidir.',
  },
  en: {
    title: 'PRICE QUOTATION',
    number: 'Quotation No',
    validity: 'Valid Until',
    seller: 'From',
    buyer: 'To',
    deliveryTime: 'Lead Time',
    payment: 'Payment Terms',
    disclaimer: 'This is a price quotation, not an invoice. The quotation is valid until the date stated above.',
  },
}

/** Belge türüne ve dile göre etiketler */
export function labelsFor(kind: DocKind | undefined, lang: Lang): Labels {
  return kind === 'teklif' ? { ...LABELS[lang], ...TEKLIF_LABELS[lang] } : { ...LABELS[lang] }
}

/** Geçerlilik: tarih (YYYY-AA-GG) ise dile göre biçimlenir, değilse yazıldığı gibi ("15 gün") */
export function formatValidity(v: string, lang: Lang) {
  return formatDate(v, lang) || v
}

export function emptyParty(): Party {
  return { name: '', address: '', tax: '', contact: '' }
}

export function emptyDoc(): ProformaDoc {
  return {
    lang: 'tr',
    currency: 'TRY',
    number: '',
    date: '',
    validity: '',
    delivery: '',
    deliveryTime: '',
    payment: '',
    bank: '',
    notes: '',
    seller: emptyParty(),
    buyer: emptyParty(),
    items: [],
    discount: 0,
    logo: null,
  }
}

/** Sayfadaki doldurulmuş örnek. Firmalar temsilidir. */
export const SAMPLE_DOC: ProformaDoc = {
  lang: 'tr',
  currency: 'TRY',
  number: 'PRF-2026-014',
  date: '2026-12-24',
  validity: '15 gün',
  delivery: 'Alıcı adresine teslim, nakliye dahil',
  deliveryTime: 'Sipariş onayından sonra 10 iş günü',
  payment: '%30 sipariş avansı, kalanı teslimden önce',
  bank: 'Örnek Bank · TR00 0000 0000 0000 0000 0000 00',
  notes: 'Firmalar ve bilgiler temsilidir.',
  seller: {
    name: 'Örnek Tekstil San. ve Tic. Ltd. Şti.',
    address: 'Organize Sanayi Bölgesi 3. Cadde No: 12, Bursa',
    tax: 'Nilüfer VD / 1234567890',
    contact: '0224 000 00 00 · satis@ornektekstil.com',
  },
  buyer: {
    name: 'Deneme Mağazacılık A.Ş.',
    address: 'Atatürk Mah. Çiçek Sok. No: 5, Ankara',
    tax: 'Çankaya VD / 9876543210',
    contact: 'Satın Alma Birimi',
  },
  items: [
    { name: 'Pamuklu tişört (S-XL)', qty: 250, unit: 'adet', price: 185, discount: 5, vat: 10 },
    { name: 'Nakışlı logo uygulaması', qty: 250, unit: 'adet', price: 22.5, discount: 0, vat: 20 },
    { name: 'Özel karton koli', qty: 10, unit: 'adet', price: 1250.5, discount: 0, vat: 20 },
  ],
  discount: 2,
  logo: null,
}

// ── Doğrulama (sunucu) ────────────────────────────────────────────────────
export const LIMITS = { items: 50, text: 200, long: 600, logoChars: 1_500_000 }
const LOGO_RE = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/

const isStr = (v: unknown, max: number) => typeof v === 'string' && v.length <= max
const isNum = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

/** Gelen JSON'u doğrular; hatalıysa Türkçe hata metni, değilse temizlenmiş belge döner. */
export function parseProformaRequest(body: unknown): { error: string } | { doc: ProformaDoc } {
  if (!body || typeof body !== 'object') return { error: 'Geçersiz istek.' }
  const b = body as Record<string, unknown>
  if (b.lang !== 'tr' && b.lang !== 'en') return { error: 'Dil seçimi geçersiz.' }
  if (b.kind != null && b.kind !== 'proforma' && b.kind !== 'teklif') return { error: 'Belge türü geçersiz.' }
  if (!CURRENCIES.includes(b.currency as Currency)) return { error: 'Para birimi geçersiz.' }
  for (const k of ['number', 'date', 'validity', 'delivery', 'deliveryTime', 'payment'] as const) {
    if (!isStr(b[k] ?? '', LIMITS.text)) return { error: 'Alanlardan biri çok uzun.' }
  }
  for (const k of ['bank', 'notes'] as const) if (!isStr(b[k] ?? '', LIMITS.long)) return { error: 'Not alanı çok uzun.' }
  const party = (p: unknown): Party | null => {
    if (!p || typeof p !== 'object') return null
    const o = p as Record<string, unknown>
    if (!isStr(o.name ?? '', LIMITS.text) || !isStr(o.address ?? '', LIMITS.long) || !isStr(o.tax ?? '', LIMITS.text) || !isStr(o.contact ?? '', LIMITS.text)) return null
    return { name: String(o.name ?? ''), address: String(o.address ?? ''), tax: String(o.tax ?? ''), contact: String(o.contact ?? '') }
  }
  const seller = party(b.seller)
  const buyer = party(b.buyer)
  if (!seller || !buyer) return { error: 'Satıcı veya alıcı bilgisi geçersiz.' }
  if (!Array.isArray(b.items) || b.items.length === 0) return { error: 'En az bir kalem ekle.' }
  if (b.items.length > LIMITS.items) return { error: `En fazla ${LIMITS.items} kalem eklenebilir.` }
  const items: ProformaItem[] = []
  for (const raw of b.items as unknown[]) {
    const it = (raw ?? {}) as Record<string, unknown>
    if (!isStr(it.name, LIMITS.text) || !isStr(it.unit ?? '', 30)) return { error: 'Kalem bilgisi geçersiz.' }
    if (!isNum(it.qty, 0, 1e9) || !isNum(it.price, 0, 1e12) || !isNum(it.discount, 0, 100) || !isNum(it.vat, 0, 100)) {
      return { error: 'Kalemlerde geçersiz bir sayı var.' }
    }
    items.push({ name: String(it.name), qty: it.qty as number, unit: String(it.unit ?? ''), price: it.price as number, discount: it.discount as number, vat: it.vat as number })
  }
  if (!isNum(b.discount ?? 0, 0, 100)) return { error: 'Genel iskonto 0 ile 100 arasında olmalı.' }
  const logo = b.logo == null || b.logo === '' ? null : b.logo
  if (logo !== null && !(typeof logo === 'string' && logo.length <= LIMITS.logoChars && LOGO_RE.test(logo))) {
    return { error: 'Logo PNG, JPG ya da WEBP olmalı ve 1 MB’ı geçmemeli.' }
  }
  const s = (k: string) => String(b[k] ?? '')
  return {
    doc: {
      kind: b.kind === 'teklif' ? 'teklif' : 'proforma',
      lang: b.lang,
      currency: b.currency as Currency,
      number: s('number'),
      date: /^\d{4}-\d{2}-\d{2}$/.test(s('date')) ? s('date') : '',
      validity: s('validity'),
      delivery: s('delivery'),
      deliveryTime: s('deliveryTime'),
      payment: s('payment'),
      bank: s('bank'),
      notes: s('notes'),
      seller,
      buyer,
      items,
      discount: (b.discount as number) ?? 0,
      logo: logo as string | null,
    },
  }
}
