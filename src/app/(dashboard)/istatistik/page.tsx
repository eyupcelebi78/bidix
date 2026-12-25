import { getAdminClient, NotAllowed } from '../icerik/admin-guard'
import { StatsView, type Stats } from './stats-view'

export const dynamic = 'force-dynamic'

const RANGES = [7, 30, 90] as const

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ gun?: string; hepsi?: string }> }) {
  const supabase = await getAdminClient()
  if (!supabase) return <NotAllowed />
  const { gun, hepsi } = await searchParams
  const days = RANGES.find((d) => String(d) === gun) ?? 30

  const { data, error } = await supabase.rpc('analytics_summary', { p_days: days, p_all: hepsi === '1' })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">İstatistik</h1>
        <p className="mt-1 text-muted-foreground">
          Siteye kimler geldi, nereden geldi, nerelerde dolaştı. Çerez kullanılmaz; ziyaretçiler anonim sayılır.
        </p>
      </div>
      {error || !data ? (
        <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">İstatistik şu an yüklenemedi.</div>
      ) : (
        <StatsView stats={data as Stats} days={days} ranges={[...RANGES]} />
      )}
    </div>
  )
}
