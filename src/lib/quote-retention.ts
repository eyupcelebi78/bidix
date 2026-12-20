import type { SupabaseClient } from '@supabase/supabase-js'

/** Kayıtlı kullanıcı teklifleri ve PDF'leri bu kadar saklanır */
export const QUOTE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

const BUCKET = 'quotes'
const PAGE = 1000
let lastRun = 0

/**
 * 7 günden eski teklif PDF'lerini Storage API ile siler. Teklif kayıtlarını
 * veritabanındaki gece görevi (purge_expired_quotes) siler; bu fonksiyon
 * onların dosyalarını temizler. Depo politikası yalnızca 7 günden eski ve
 * hâlâ duran (ör. sevk edilmiş) bir teklife ait olmayan dosyaları sildirir;
 * diğerleri sessizce atlanır.
 *
 * Trafikle tetiklenir, süreç başına en fazla 30 dakikada bir çalışır ve
 * isteği bekletmez.
 */
export function purgeExpiredQuotePdfs(supabase: SupabaseClient) {
  const now = Date.now()
  if (now - lastRun < 30 * 60 * 1000) return
  lastRun = now
  void runPurge(supabase, now).catch((err) => console.warn('Quote PDF cleanup failed (non-critical):', err))
}

export async function runPurge(supabase: SupabaseClient, now = Date.now()): Promise<number> {
  const storage = supabase.storage.from(BUCKET)
  const { data: folders, error } = await storage.list('', { limit: PAGE })
  if (error) throw error

  let removed = 0
  for (const folder of folders ?? []) {
    // Klasörlerin id'si yoktur; demo klasörünü demo temizliği yönetir
    if (folder.id || folder.name === 'demo') continue
    const { data: files } = await storage.list(folder.name, {
      limit: PAGE,
      sortBy: { column: 'created_at', order: 'asc' },
    })
    const expired = (files ?? [])
      .filter((f) => f.id && f.created_at && now - new Date(f.created_at).getTime() > QUOTE_RETENTION_MS + 60_000)
      .map((f) => `${folder.name}/${f.name}`)
    for (let i = 0; i < expired.length; i += 100) {
      const { data } = await storage.remove(expired.slice(i, i + 100))
      removed += data?.length ?? 0
    }
  }
  return removed
}
