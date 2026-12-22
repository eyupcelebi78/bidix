import { createClient } from '@/lib/supabase/server'

/** Sunucu tarafında yönetici kontrolü; yönetici değilse null döner. */
export async function getAdminClient() {
  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_site_admin')
  return isAdmin ? supabase : null
}

export function NotAllowed() {
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-foreground">
      Bu bölüm yalnızca site editörlerine açık.
    </div>
  )
}
