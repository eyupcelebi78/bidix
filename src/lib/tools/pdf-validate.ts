// PDF birleştirme için dosya kontrolleri (tarayıcıda çalışır, hiçbir şey sunucuya gitmez).

export const MAX_FILE_BYTES = 50 * 1024 * 1024
export const MAX_TOTAL_BYTES = 150 * 1024 * 1024
export const MAX_FILES = 30

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(n / 1024)} KB`
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(n / 1024 / 1024)} MB`
}

/** Dosyanın ilk 1 KB'ında %PDF- imzası var mı */
export function hasPdfHeader(bytes: Uint8Array) {
  const head = bytes.subarray(0, Math.min(bytes.length, 1024))
  for (let i = 0; i + 4 < head.length; i++) {
    if (head[i] === 0x25 && head[i + 1] === 0x50 && head[i + 2] === 0x44 && head[i + 3] === 0x46 && head[i + 4] === 0x2d) return true
  }
  return false
}

/** Okumadan önce yapılan hızlı kontrol; sorun varsa Türkçe hata metni döner. */
export function precheck(file: { name: string; size: number; type: string }, currentCount: number, currentTotal: number): string | null {
  const looksPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  if (!looksPdf) return 'PDF dosyası değil. Yalnızca .pdf uzantılı dosyalar kullanılabilir.'
  if (file.size === 0) return 'Dosya boş görünüyor.'
  if (file.size > MAX_FILE_BYTES) return `Dosya çok büyük (${formatBytes(file.size)}). Tek dosya en fazla ${formatBytes(MAX_FILE_BYTES)} olabilir.`
  if (currentCount >= MAX_FILES) return `En fazla ${MAX_FILES} dosya birleştirebilirsin.`
  if (currentTotal + file.size > MAX_TOTAL_BYTES)
    return `Toplam boyut sınırı aşılıyor. Hepsi birlikte en fazla ${formatBytes(MAX_TOTAL_BYTES)} olabilir.`
  return null
}

/** pdf-lib okuma hatasını kullanıcıya anlaşılır metne çevirir. */
export function loadErrorText(e: unknown) {
  const msg = `${(e as { name?: string })?.name ?? ''} ${(e as Error)?.message ?? ''}`
  if (/encrypt/i.test(msg)) return 'Bu PDF şifreli veya korumalı. Şifresini kaldırıp tekrar dene.'
  return 'Dosya bozuk ya da okunamıyor. Başka bir programda açılıp açılmadığını kontrol et.'
}
