import { describe, expect, it } from 'vitest'
import { calcProforma, emptyDoc, formatAmount, formatDate, parseProformaRequest, SAMPLE_DOC } from '.'
import { proformaHtml } from './html'
import { parseTrNumber } from '@/lib/money-tr'

describe('calcProforma', () => {
  it('satır ve genel iskontodan sonra KDV hesaplar', () => {
    const t = calcProforma(SAMPLE_DOC.items, SAMPLE_DOC.discount)
    // 250×185 = 46.250, %5 isk. → 43.937,50 ; 250×22,5 = 5.625 ; 10×1.250,50 = 12.505
    expect(t.gross).toBeCloseTo(64380, 6)
    expect(t.subtotal).toBeCloseTo(62067.5, 6)
    expect(t.lineDiscount).toBeCloseTo(2312.5, 6)
    expect(t.globalDiscount).toBeCloseTo(1241.35, 6)
    expect(t.base).toBeCloseTo(60826.15, 6)
    // KDV %10: 43.937,5×0,98×0,10 = 4.305,875 ; %20: 18.130×0,98×0,20 = 3.553,48
    expect(t.vatByRate).toEqual([
      { rate: 10, amount: expect.closeTo(4305.875, 6) },
      { rate: 20, amount: expect.closeTo(3553.48, 6) },
    ])
    expect(t.grand).toBeCloseTo(68685.505, 6)
    expect(formatAmount(t.grand)).toBe('68.685,51')
  })

  it('boş ya da geçersiz sayılarda NaN üretmez', () => {
    const t = calcProforma([{ qty: NaN, price: 100, discount: NaN, vat: NaN }], NaN)
    expect(t.grand).toBe(0)
    expect(formatAmount(NaN)).toBe('0,00')
    expect(formatAmount(-0.001)).toBe('0,00')
  })

  it('iskonto oranını 0-100 aralığında tutar', () => {
    expect(calcProforma([{ qty: 1, price: 100, discount: 150, vat: 20 }], 0).grand).toBe(0)
  })

  it('KDV oranı sıfırsa KDV satırı oluşturmaz (ihracat)', () => {
    expect(calcProforma([{ qty: 2, price: 50, discount: 0, vat: 0 }], 0).vatByRate).toEqual([])
  })
})

describe('Türkçe sayı girişi', () => {
  it.each([
    ['1.250,50', 1250.5],
    ['1250,5', 1250.5],
    ['1250.50', 1250.5],
    ['1.250', 1250],
    ['1.000.000', 1000000],
    [' 2 ', 2],
  ])('%s → %d', (raw, n) => expect(parseTrNumber(raw)).toBe(n))
  it('anlamsız girişte NaN döner (arayüz bunu hata olarak gösterir)', () => expect(parseTrNumber('abc')).toBeNaN())
})

describe('formatDate', () => {
  it('dile göre biçimler', () => {
    expect(formatDate('2026-12-24', 'tr')).toBe('24.12.2026')
    expect(formatDate('2026-12-24', 'en')).toBe('24/12/2026')
    expect(formatDate('kötü', 'tr')).toBe('')
  })
})

describe('parseProformaRequest', () => {
  const ok = { ...SAMPLE_DOC }
  it('geçerli belgeyi kabul eder', () => expect('doc' in parseProformaRequest(ok)).toBe(true))
  it('kalemsiz belgeyi reddeder', () => expect(parseProformaRequest({ ...ok, items: [] })).toEqual({ error: 'En az bir kalem ekle.' }))
  it('geçersiz sayıyı reddeder', () =>
    expect('error' in parseProformaRequest({ ...ok, items: [{ ...ok.items[0], price: 'abc' }] })).toBe(true))
  it('para birimini ve dili kontrol eder', () => {
    expect('error' in parseProformaRequest({ ...ok, currency: 'GBP' })).toBe(true)
    expect('error' in parseProformaRequest({ ...ok, lang: 'de' })).toBe(true)
  })
  it('logo olarak yalnızca görsel data adresi kabul eder', () => {
    expect('error' in parseProformaRequest({ ...ok, logo: 'https://ornek.com/a.png' })).toBe(true)
    expect('doc' in parseProformaRequest({ ...ok, logo: 'data:image/png;base64,iVBORw0KGgo=' })).toBe(true)
  })
})

describe('proformaHtml', () => {
  it('kullanıcı metnini kaçışlar', () => {
    const html = proformaHtml({ ...SAMPLE_DOC, buyer: { ...SAMPLE_DOC.buyer, name: '<script>x</script>' } })
    expect(html).not.toContain('<script>x')
    expect(html).toContain('&lt;script&gt;x')
  })
  it('İngilizce etiketleri ve para birimini kullanır', () => {
    const html = proformaHtml({ ...SAMPLE_DOC, lang: 'en', currency: 'EUR' })
    expect(html).toContain('PROFORMA INVOICE')
    expect(html).toContain('EUR')
    expect(html).toContain('not a tax invoice')
  })
  it('Türkçe belgede resmî fatura uyarısı vardır', () => {
    expect(proformaHtml(SAMPLE_DOC)).toContain('resmî fatura yerine geçmez')
  })
  it('boş şablon satırları üretir', () => {
    expect(proformaHtml(emptyDoc(), { blankRows: 12 }).match(/class="blank"/g)?.length).toBeGreaterThanOrEqual(12)
  })
})
