import { describe, expect, it } from 'vitest'
import { isBot, isMetaIp } from './classify'

describe('isMetaIp', () => {
  it.each(['57.141.0.60', '57.141.0.14', '66.220.149.28', '31.13.115.10', '173.252.107.46', '157.240.1.35', '2a03:2880:f12c:83::face:b00c', '::ffff:69.171.230.1'])(
    '%s Meta sunucusu',
    (ip) => expect(isMetaIp(ip)).toBe(true),
  )
  it.each(['85.105.12.34', '78.180.1.1', '34.220.12.223', '8.8.8.8', '', 'abc', '300.1.1.1', '2001:db8::1'])('%s Meta değil', (ip) =>
    expect(isMetaIp(ip)).toBe(false),
  )
})

describe('isBot', () => {
  it('bilinen robotlar ve boş UA', () => {
    expect(isBot('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)')).toBe(true)
    expect(isBot('')).toBe(true)
    expect(isBot('Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(isBot('Mozilla/5.0 (compatible; GoogleOther)')).toBe(true)
    expect(isBot('Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)')).toBe(true)
    expect(isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 360.0')).toBe(false)
  })
})
