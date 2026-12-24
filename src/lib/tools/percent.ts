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
