import { describe, expect, it } from 'vitest'
import { safeNextPath, siteOrigin, SITE_URL } from './site'

describe('safeNextPath', () => {
  it.each(['/dashboard', '/quotes/new', '/quotes?durum=acik#ust'])('site içi yolu kabul eder: %s', (p) => expect(safeNextPath(p)).toBe(p))
  it.each([null, '', 'dashboard', '//kotu.site', '/\\kotu.site', 'https://kotu.site', 'javascript:alert(1)', '/\tkotu', '//kotu.site/%2F..'])(
    'dış ya da hatalı adresi reddeder: %s',
    (p) => expect(safeNextPath(p as string)).toBe('/dashboard'),
  )
  it('yedek yolu kullanır', () => expect(safeNextPath('//x', '/login')).toBe('/login'))
})

describe('siteOrigin', () => {
  it('üretimde isteğin adresi localhost olsa da site adresini döner', () => {
    expect(siteOrigin(new Request('http://localhost:8080/auth/callback?code=x'))).toBe(SITE_URL)
    expect(SITE_URL).not.toContain('localhost')
  })
})
