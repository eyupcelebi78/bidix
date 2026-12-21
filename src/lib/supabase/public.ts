import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Oturumsuz (anon) istemci: herkese açık içerik okumak için. Çerez
 * kullanmadığı için sayfalar önbelleğe alınabilir (ISR).
 */
export function createPublicClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
