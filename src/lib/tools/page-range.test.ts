import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { formatRange, parseRange } from './page-range'
import { makeZip } from './zip'

describe('parseRange', () => {
  it.each([
    ['1-3, 5, 8-', 10, [1, 2, 3, 5, 8, 9, 10]],
    ['5', 10, [5]],
    ['-3', 10, [1, 2, 3]],
    ['3 - 1', 10, [1, 2, 3]],
    ['2;4;4', 10, [2, 4]],
    ['1 3 5', 10, [1, 3, 5]],
    ['1–2', 10, [1, 2]],
    ['son', 10, [10]],
    ['son-1', 10, [9]],
    ['8-son', 10, [8, 9, 10]],
    ['', 10, []],
  ])('%j (%i sayfa)', (input, total, pages) => {
    expect(parseRange(input, total)).toEqual({ pages, error: null })
  })

  it.each([
    ['12', 10, 'belgede 10 sayfa var'],
    ['0', 10, "1'den başlar"],
    ['abc', 10, 'anlaşılamadı'],
    ['1-x', 10, 'anlaşılamadı'],
  ])('hata: %j', (input, total, msg) => {
    const r = parseRange(input, total)
    expect(r.pages).toEqual([])
    expect(r.error).toContain(msg)
  })
})

describe('formatRange', () => {
  it('ardışık sayfaları birleştirir', () => {
    expect(formatRange([1, 2, 3, 5, 8, 9, 10])).toBe('1-3, 5, 8-10')
    expect(formatRange([4, 2, 2])).toBe('2, 4')
    expect(formatRange([])).toBe('')
  })
  it('parseRange ile tutarlı', () => {
    expect(parseRange(formatRange([1, 3, 4, 5, 9]), 9).pages).toEqual([1, 3, 4, 5, 9])
  })
})

describe('makeZip', () => {
  it('standart araçlarla açılabilen ZIP üretir', () => {
    const files = [
      { name: 'sayfa-001.pdf', data: new TextEncoder().encode('%PDF-1.7 bir') },
      { name: 'sayfa-002.pdf', data: new Uint8Array(5000).map((_, i) => i % 251) },
    ]
    const dir = mkdtempSync(join(tmpdir(), 'zip-'))
    const p = join(dir, 'test.zip')
    writeFileSync(p, makeZip(files))
    const out = execFileSync('python3', ['-c', `import zipfile,sys
z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
print(','.join(f"{i.filename}:{i.file_size}" for i in z.infolist()))`, p]).toString().trim()
    expect(out).toBe('sayfa-001.pdf:12,sayfa-002.pdf:5000')
  })
})
