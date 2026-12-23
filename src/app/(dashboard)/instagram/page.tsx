import { getAdminClient, NotAllowed } from '../icerik/admin-guard'
import { IgBoard, type IgPostRow } from './ig-board'

export const dynamic = 'force-dynamic'

export default async function InstagramPage() {
  const supabase = await getAdminClient()
  if (!supabase) return <NotAllowed />

  const { data } = await supabase
    .from('ig_posts')
    .select('id, kind, media_type, guide_slug, spec, caption, scheduled_at, status, media_url, media_urls, cover_url, error, published_at, media_id')
    .order('scheduled_at', { ascending: false })
    .limit(60)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Instagram</h1>
        <p className="mt-1 text-muted-foreground">
          Rehberlerden hazırlanan gönderiler. Görselleri oluştur, kontrol et ve onayla; zamanı gelince otomatik paylaşılır.
        </p>
      </div>
      <IgBoard posts={(data ?? []) as IgPostRow[]} />
    </div>
  )
}
