import { describe, expect, it } from 'vitest'
import { change, discount, formatLikeInput, formatMoneyTr, formatPct, formatTr, increase, parseTr, percentOf, profit, ratio } from './percent'

describe('parseTr', () => {
  it.each([
    ['1.250,50', 1250.5],
    ['1.250', 1250],
    ['1.250.000', 1250000],
    ['12,5', 12.5],
    ['1250.5', 1250.5],
    ['0,75', 0.75],
    [',5', 0.5],
    ['-3', -3],
    ['−1.000,25', -1000.25],
    ['  2 500 ', 2500],
    ['₺1.000', 1000],
    ['%18', 18],
    ['100', 100],
    ['12,', 12],
  ])('%s → %s', (input, out) => expect(parseTr(input)).toBe(out))

  it.each(['', '   ', 'abc', '1,2,3', '1.25.0', '12a', '-', ',', '1.2345,6'])('geçersiz: %j', (input) =>
    expect(parseTr(input)).toBeNull(),
  )
  it('null/undefined', () => {
    expect(parseTr(null)).toBeNull()
    expect(parseTr(undefined)).toBeNull()
  })
})

describe('biçim', () => {
  it('Türkçe ayraçlar', () => {
    expect(formatTr(1250.5)).toBe('1.250,5')
    expect(formatMoneyTr(1250.5)).toBe('1.250,50')
    expect(formatPct(14.5)).toBe('%14,5')
    expect(formatTr(-0)).toBe('0')
    expect(formatPct(-25)).toBe('-%25')
    expect(formatPct(-0.001)).toBe('%0')
  })
  it('girilen biçimi korur', () => {
    expect(formatLikeInput(1250.5, '1.250,50')).toBe('1.250,50')
    expect(formatLikeInput(1250, '1.250')).toBe('1.250')
    expect(formatLikeInput(12.5, '12,5')).toBe('12,5')
    expect(formatLikeInput(1250.5, '1250.50')).toBe('1.250,50')
    expect(formatLikeInput(null, '')).toBe('—')
  })
  it('geçersiz değerler — olur, NaN/Infinity yazılmaz', () => {
    expect(formatTr(null)).toBe('—')
    expect(formatTr(NaN)).toBe('—')
    expect(formatTr(Infinity)).toBe('—')
    expect(formatMoneyTr(null)).toBe('—')
    expect(formatPct(null)).toBe('—')
  })
})

describe('hesaplar', () => {
  it("A'nın %B'si", () => {
    expect(percentOf(200, 15)).toBe(30)
    expect(percentOf(1250.5, 20)).toBeCloseTo(250.1)
    expect(percentOf(null, 10)).toBeNull()
  })
  it('oran', () => {
    expect(ratio(30, 200)).toBe(15)
    expect(ratio(5, 0)).toBeNull()
    expect(ratio(null, 5)).toBeNull()
  })
  it('değişim', () => {
    expect(change(100, 125)).toEqual({ pct: 25, diff: 25 })
    expect(change(200, 150).pct).toBe(-25)
    expect(change(-100, -50).pct).toBe(50)
    expect(change(0, 10)).toEqual({ pct: null, diff: 10 })
    expect(change(null, 10).pct).toBeNull()
  })
  it('zincirleme iskonto %10 + %5 = %14,5', () => {
    const r = discount(1000, [10, 5])
    expect(r.final).toBeCloseTo(855)
    expect(r.saved).toBeCloseTo(145)
    expect(r.totalRate).toBeCloseTo(14.5)
    expect(r.steps.map((s) => s.after)).toEqual([900, 855])
  })
  it('iskonto: boş oranlar atlanır, hiç oran yoksa sonuç yok', () => {
    expect(discount(1000, [20, null]).final).toBe(800)
    expect(discount(1000, [null]).final).toBeNull()
    expect(discount(null, [10]).final).toBeNull()
  })
  it('zam', () => {
    expect(increase(1000, 25)).toEqual({ final: 1250, amount: 250 })
    expect(increase(1000, null).final).toBeNull()
  })
  it('kâr: marj ve maliyet üzerinden oran ayrı', () => {
    const r = profit(80, 100)
    expect(r.profit).toBe(20)
    expect(r.margin).toBe(20)
    expect(r.markup).toBe(25)
  })
  it('kâr: sıfıra bölme', () => {
    expect(profit(0, 100)).toEqual({ profit: 100, margin: 100, markup: null })
    expect(profit(50, 0)).toEqual({ profit: -50, margin: null, markup: -100 })
    expect(profit(null, 100).profit).toBeNull()
  })
})
