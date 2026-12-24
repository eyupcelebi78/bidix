// Yüzde hesaplama araçlarının saf fonksiyonları ve Türkçe sayı biçimi.
// Geçersiz giriş veya sıfıra bölmede sayı yerine null döner; arayüz "—" gösterir.

export type Num = number | null

const ok = (n: number): Num => (Number.isFinite(n) ? n : null)

/**
 * Türkçe sayı girişini okur.
 *  "1.250,50" → 1250.5 · "1.250" → 1250 · "12,5" → 12.5 · "1250.5" → 1250.5 · "-3" → -3
 * Virgül varsa ondalık ayracı odur, noktalar binliktir. Virgül yoksa yalnızca
 * "1.250" / "1.250.000" biçimindeki noktalar binlik sayılır, diğer tek nokta ondalıktır.
 */
export function parseTr(input: string | null | undefined): Num {
  if (input == null) return null
  let s = String(input).trim().replace(/[\s\u00a0₺%]/g, '')
  if (!s) return null
  let sign = 1
  if (/^[-−]/.test(s)) {
    sign = -1
    s = s.slice(1)
  } else if (s.startsWith('+')) s = s.slice(1)
  if (!s) return null

  if (s.includes(',')) {
    if ((s.match(/,/g) ?? []).length > 1) return null
    const [int, dec] = s.split(',')
    if (!/^(\d{1,3}(\.\d{3})+|\d*)$/.test(int) || !/^\d*$/.test(dec) || (int === '' && dec === '')) return null
    s = int.replace(/\./g, '') + '.' + (dec || '0')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '')
  } else if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) {
    return null
  }
  const n = Number(s)
  return Number.isFinite(n) ? sign * n : null
}

/** Sayıyı Türkçe biçimde yazar: 1250.5 → "1.250,5", en fazla `digits` ondalık. */
export function formatTr(n: Num, digits = 2): string {
  if (n == null || !Number.isFinite(n)) return '—'
  const v = Object.is(n, -0) ? 0 : n
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(v)
}

/** Para gibi her zaman 2 ondalık: 1250.5 → "1.250,50" */
export function formatMoneyTr(n: Num): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Object.is(n, -0) ? 0 : n)
}

/** Yüzde: 14.5 → "%14,5", -25 → "-%25" (Türkçede işaret yüzde işaretinden önce gelir) */
export function formatPct(n: Num, digits = 2): string {
  if (n == null || !Number.isFinite(n)) return '—'
  const s = formatTr(Math.abs(n), digits)
  return n < 0 && s !== '0' ? `-%${s}` : `%${s}`
}

/** Kullanıcının yazdığı sayıyı aynı ondalık hane sayısıyla geri yazar: "1.250,50" → "1.250,50" */
export function formatLikeInput(n: Num, raw: string): string {
  if (n == null) return '—'
  const m = raw.trim().match(/,(\d+)$/) ?? (raw.includes(',') ? null : raw.trim().match(/^[^.]*\.(\d{1,2}|\d{4,})$/))
  const dec = m ? Math.min(m[1].length, 6) : 0
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: Math.max(dec, 2) }).format(n)
}

/** A'nın %B'si */
export function percentOf(a: Num, b: Num): Num {
  if (a == null || b == null) return null
  return ok((a * b) / 100)
}

/** A, B'nin yüzde kaçı */
export function ratio(a: Num, b: Num): Num {
  if (a == null || b == null || b === 0) return null
  return ok((a / b) * 100)
}

/** A'dan B'ye değişim yüzdesi (eskinin mutlak değerine göre) */
export function change(from: Num, to: Num): { pct: Num; diff: Num } {
  if (from == null || to == null) return { pct: null, diff: null }
  const diff = ok(to - from)
  if (from === 0) return { pct: null, diff }
  return { pct: ok(((to - from) / Math.abs(from)) * 100), diff }
}

export type DiscountStep = { rate: number; before: number; amount: number; after: number }

/** Zincirleme iskonto: %10 + %5 → toplam %14,5 */
export function discount(price: Num, rates: Num[]): { final: Num; saved: Num; totalRate: Num; steps: DiscountStep[] } {
  const valid = rates.filter((r): r is number => r != null)
  if (price == null || valid.length === 0) return { final: null, saved: null, totalRate: null, steps: [] }
  let cur = price
  const steps: DiscountStep[] = []
  for (const r of valid) {
    const amount = (cur * r) / 100
    steps.push({ rate: r, before: cur, amount, after: cur - amount })
    cur -= amount
  }
  const factor = valid.reduce((f, r) => f * (1 - r / 100), 1)
  return { final: ok(cur), saved: ok(price - cur), totalRate: ok((1 - factor) * 100), steps }
}

/** Zam: fiyat + zam oranı */
export function increase(price: Num, rate: Num): { final: Num; amount: Num } {
  if (price == null || rate == null) return { final: null, amount: null }
  const amount = (price * rate) / 100
  return { final: ok(price + amount), amount: ok(amount) }
}

/** Kâr: tutar, marj (kâr/satış) ve maliyet üzerinden kâr oranı (kâr/maliyet) */
export function profit(cost: Num, sale: Num): { profit: Num; margin: Num; markup: Num } {
  if (cost == null || sale == null) return { profit: null, margin: null, markup: null }
  const p = sale - cost
  return {
    profit: ok(p),
    margin: sale === 0 ? null : ok((p / sale) * 100),
    markup: cost === 0 ? null : ok((p / cost) * 100),
  }
}

export type Vat = { net: Num; vat: Num; gross: Num }
const noVat: Vat = { net: null, vat: null, gross: null }

/** KDV hariç tutardan: KDV ve KDV dahil tutar. */
export function vatFromNet(net: Num, rate: Num): Vat {
  if (net == null || rate == null || rate < 0) return noVat
  const vat = (net * rate) / 100
  return { net, vat: ok(vat), gross: ok(net + vat) }
}

/** KDV dahil tutardan: KDV hariç tutar ve içindeki KDV. */
export function vatFromGross(gross: Num, rate: Num): Vat {
  if (gross == null || rate == null || rate < 0) return noVat
  const net = gross / (1 + rate / 100)
  return { net: ok(net), vat: ok(gross - net), gross }
}

/** İndirimli fiyat ve indirim oranından indirimsiz (eski) fiyat. %100 ve üstünde hesaplanamaz. */
export function originalPrice(final: Num, rate: Num): { original: Num; saved: Num } {
  if (final == null || rate == null || rate >= 100 || rate < 0) return { original: null, saved: null }
  const original = final / (1 - rate / 100)
  return { original: ok(original), saved: ok(original - final) }
}

/** Maliyet ve hedef kâr marjından (kâr ÷ satış) gereken satış fiyatı. Marj %100 ve üstünde hesaplanamaz. */
export function priceForMargin(cost: Num, margin: Num): { price: Num; profit: Num; markup: Num } {
  if (cost == null || margin == null || margin >= 100) return { price: null, profit: null, markup: null }
  const price = cost / (1 - margin / 100)
  return { price: ok(price), profit: ok(price - cost), markup: cost === 0 ? null : ok(((price - cost) / cost) * 100) }
}

export type IskontoResult = {
  net: Num
  saved: Num
  totalRate: Num
  steps: DiscountStep[]
  vat: Num
  gross: Num
  /** Oranlardan biri 0–100 dışında */
  invalidRate: boolean
}

/**
 * Çoklu iskonto + isteğe bağlı KDV. İskontolar sırayla uygulanır, KDV iskontolu (net) tutara eklenir.
 * 1.000 TL, %10 + %5 → 855 TL, toplam iskonto %14,5; %20 KDV ile 1.026 TL.
 */
export function iskonto(price: Num, rates: Num[], vatRate: Num): IskontoResult {
  const valid = rates.filter((r): r is number => r != null)
  const empty = { net: null, saved: null, totalRate: null, steps: [], vat: null, gross: null }
  if (valid.some((r) => r < 0 || r > 100)) return { ...empty, invalidRate: true }
  if (price == null || price < 0 || valid.length === 0) return { ...empty, invalidRate: false }
  const d = discount(price, valid)
  const v = vatRate ? vatFromNet(d.final, vatRate) : { vat: null, gross: null }
  return { net: d.final, saved: d.saved, totalRate: d.totalRate, steps: d.steps, vat: v.vat, gross: v.gross, invalidRate: false }
}

/** Eski ve yeni fiyattan indirim oranı: 1.000 → 700 = %30. Fiyat arttıysa oran negatif olmaz, null döner. */
export function discountRate(oldPrice: Num, newPrice: Num): { rate: Num; saved: Num } {
  if (oldPrice == null || newPrice == null || oldPrice <= 0 || newPrice < 0 || newPrice > oldPrice) return { rate: null, saved: null }
  return { rate: ok(((oldPrice - newPrice) / oldPrice) * 100), saved: ok(oldPrice - newPrice) }
}

/** Tek oranlı indirim: 1.000 TL, %25 → 750 TL */
export function percentDiscount(price: Num, rate: Num): { final: Num; saved: Num } {
  if (price == null || rate == null || rate < 0 || rate > 100) return { final: null, saved: null }
  const saved = (price * rate) / 100
  return { final: ok(price - saved), saved: ok(saved) }
}
