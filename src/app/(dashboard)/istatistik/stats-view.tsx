'use client'

import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import Link from 'next/link'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

type Row<K extends string> = Record<K, string> & Record<string, number | string | null>

export type Stats = {
  days: number
  live: number
  /** Robot şüphesiyle ayıklanan ziyaretçi sayısı (tek sayfa, etkileşimsiz) */
  filtered?: number
  all?: boolean
  totals: { visitors: number; pageviews: number; prev_visitors: number; prev_pageviews: number }
  sessions: { sessions: number; prev_sessions: number; pages_per_session: number | null; bounce: number | null; avg_secs: number | null }
  daily: { day: string; visitors: number; pageviews: number }[]
  pages: { path: string; views: number; visitors: number }[]
  entries: { path: string; sessions: number; bounce: number }[]
  sources: { source: string; sessions: number }[]
  campaigns: { campaign: string; visitors: number }[]
  devices: { device: string; visitors: number }[]
  browsers: { browser: string; visitors: number }[]
  countries: { country: string; visitors: number }[]
  flows: { from_path: string; to_path: string; n: number }[]
  events: { name: string; count: number; visitors: number }[]
  funnel: { visitors: number; guide_readers: number; quote_makers: number; signups: number }
  hours: { hour: number; pageviews: number }[]
}

const EVENT_LABEL: Record<string, string> = {
  quote_generated: 'Ana sayfada teklif hazırladı',
  pdf_download: 'PDF indirdi (ana sayfa)',
  cta_register: '“Kayıt ol” bağlantısına tıkladı',
  signup: 'Kayıt oldu',
  login: 'Giriş yaptı',
  quote_created: 'Panelden teklif oluşturdu',
  share_whatsapp: 'WhatsApp ile göndermeyi açtı',
  share_email: 'E-posta ile göndermeyi açtı',
  share_pdf_download: 'Müşteri paylaşım sayfasından PDF indirdi',
  tool_pdf_merge: 'Araç: PDF birleştirdi',
  tool_pdf_split: 'Araç: PDF ayırdı',
  tool_percent_used: 'Araç: yüzde hesapladı',
  tool_kdv_used: 'Araç: KDV hesapladı',
  tool_original_price_used: 'Araç: eski fiyatı hesapladı',
  tool_margin_price_used: 'Araç: hedef marjla fiyat hesapladı',
  cta_tool_quote: 'Araçtan teklif hazırlamaya geçti',
  tool_iskonto_used: 'Araç: iskonto hesapladı',
  tool_indirim_used: 'Araç: indirim hesapladı',
  cta_teklif_sablon_register: 'Teklif örneği: şablondan kayıt',
  template_tasarim_xlsx: 'Tasarım şablonu Excel indirdi',
  tool_teklif_pdf: 'Teklif örneği: PDF indirdi',
  cta_teklif_save: 'Teklif örneği: kaydet ve takip et',
  copy_teklif_mail: 'Teklif örneği: e-posta kopyaladı',
  tool_proforma_pdf: 'Proforma: PDF indirdi',
  cta_proforma_save: 'Proforma: “Bidix’te kaydet”e tıkladı',
  template_proforma_docx_tr: 'Şablon: Word proforma (TR)',
  template_proforma_xlsx_tr: 'Şablon: Excel proforma (TR)',
  template_proforma_pdf_tr: 'Şablon: PDF proforma (TR)',
  template_proforma_docx_en: 'Şablon: Word proforma (EN)',
  template_proforma_xlsx_en: 'Şablon: Excel proforma (EN)',
  template_proforma_pdf_en: 'Şablon: PDF proforma (EN)',
}

const DEVICE_LABEL: Record<string, string> = { mobile: 'Mobil', desktop: 'Masaüstü', tablet: 'Tablet' }

const PAGE_LABEL: Record<string, string> = {
  '/': 'Ana sayfa',
  '/rehber': 'Rehberler',
  '/login': 'Giriş',
  '/register': 'Kayıt',
  '/dashboard': 'Panel',
  '/quotes': 'Teklifler',
  '/quotes/new': 'Teklif oluştur',
  '/t/[paylaşım]': 'Müşteri paylaşım sayfası',
  '/araclar': 'Araçlar',
  '/fiyat-teklifi-ornegi': 'Fiyat teklifi örneği',
  '/proforma-fatura-ornegi': 'Proforma fatura örneği',
  '/proforma-fatura-ornegi-excel': 'Proforma Excel şablonu',
  '/araclar/pdf-birlestirme': 'Araç: PDF birleştirme',
  '/araclar/pdf-ayirma': 'Araç: PDF ayırma',
  '/araclar/yuzde-hesaplama': 'Araç: yüzde hesaplama',
  '/araclar/kdv-hesaplama': 'Araç: KDV hesaplama',
  '/araclar/indirim-hesaplama': 'Araç: indirim hesaplama',
  '/araclar/iskonto-hesaplama': 'Araç: iskonto hesaplama',
  '/araclar/kar-marji-hesaplama': 'Araç: kâr marjı hesaplama',
}

const nf = new Intl.NumberFormat('tr-TR')

function pageName(p: string) {
  if (PAGE_LABEL[p]) return PAGE_LABEL[p]
  if (p.startsWith('/rehber/')) return 'Rehber: ' + p.slice(8).replace(/-/g, ' ')
  return p
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev) return now ? <span className="text-xs text-muted-foreground">yeni</span> : null
  const d = Math.round(((now - prev) / prev) * 100)
  const up = d >= 0
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium', up ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
      {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}%{Math.abs(d)}
    </span>
  )
}

function Card({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0 rounded-2xl border bg-card p-5', className)}>
      <h2 className="flex items-center gap-1.5 font-medium">
        {title}
        {hint && (
          <span title={hint} className="text-muted-foreground">
            <Info className="size-3.5" />
          </span>
        )}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Empty() {
  return <p className="py-6 text-center text-sm text-muted-foreground">Henüz veri yok.</p>
}

function BarList({ rows, label, value, unit }: { rows: Row<string>[]; label: (r: Row<string>) => ReactNode; value: (r: Row<string>) => number; unit?: string }) {
  if (!rows.length) return <Empty />
  const max = Math.max(...rows.map(value), 1)
  return (
    <ul className="space-y-1.5">
      {rows.map((r, i) => (
        <li key={i} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-sm">
          <span className="absolute inset-y-0 left-0 rounded-md bg-emerald-500/12 dark:bg-emerald-400/12" style={{ width: `${(value(r) / max) * 100}%` }} />
          <span className="relative min-w-0 truncate">{label(r)}</span>
          <span className="relative shrink-0 tabular-nums text-muted-foreground">
            {nf.format(value(r))}
            {unit && <span className="ml-1 text-xs">{unit}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Kpi({ label, value, sub, hint }: { label: string; value: string; sub?: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border bg-card p-4" title={hint}>
      <div className="truncate text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="whitespace-nowrap text-2xl font-semibold tabular-nums">{value}</span>
        {sub}
      </div>
    </div>
  )
}

function subscribeNoTrack(cb: () => void) {
  window.addEventListener('bidix-notrack', cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener('bidix-notrack', cb)
    window.removeEventListener('storage', cb)
  }
}
function readNoTrack() {
  try {
    return localStorage.getItem('bidix_notrack') !== '0'
  } catch {
    return false
  }
}

function fmtSecs(s: number | null) {
  if (!s) return '–'
  const m = Math.floor(s / 60)
  return m ? `${m} dk ${Math.round(s % 60)} sn` : `${Math.round(s)} sn`
}

export function StatsView({ stats, days, ranges }: { stats: Stats; days: number; ranges: number[] }) {
  useEffect(() => {
    try {
      // Yöneticinin kendi ziyaretleri varsayılan olarak sayılmaz
      if (localStorage.getItem('bidix_notrack') === null) {
        localStorage.setItem('bidix_notrack', '1')
        window.dispatchEvent(new Event('bidix-notrack'))
      }
    } catch {}
  }, [])
  const noTrack = useSyncExternalStore(subscribeNoTrack, readNoTrack, () => null)

  const daily = useMemo(
    () =>
      stats.daily.map((d) => ({
        ...d,
        label: new Date(d.day + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
      })),
    [stats.daily],
  )
  const t = stats.totals
  const s = stats.sessions
  const f = stats.funnel
  const funnel = [
    { label: 'Siteye gelen', n: f.visitors },
    { label: 'Rehber okuyan', n: f.guide_readers },
    { label: 'Teklif hazırlayan', n: f.quote_makers },
    { label: 'Kayıt olan', n: f.signups },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1">
          {ranges.map((d) => (
            <Link
              key={d}
              href={`/istatistik?gun=${d}${stats.all ? '&hepsi=1' : ''}`}
              className={cn('rounded-full px-4 py-1.5 text-sm transition-colors', d === days ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
            >
              Son {d} gün
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="relative flex size-2.5">
            {stats.live > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
            <span className={cn('relative inline-flex size-2.5 rounded-full', stats.live > 0 ? 'bg-emerald-500' : 'bg-muted-foreground/40')} />
          </span>
          Şu an sitede: <b className="tabular-nums">{stats.live}</b>
        </div>
      </div>

      <p className="rounded-xl border bg-card px-4 py-2.5 text-sm text-muted-foreground">
        {stats.all ? (
          <>
            Robotlar dahil tüm kayıtlar gösteriliyor.{' '}
            <Link href={`/istatistik?gun=${days}`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Yalnızca gerçek ziyaretçiler
            </Link>
          </>
        ) : (
          <>
            Yalnızca gerçek ziyaretçiler sayılıyor (sayfayı kaydıran, dokunan, 15 sn kalan ya da birden fazla sayfa gezen).{' '}
            {stats.filtered ? (
              <>
                <b className="text-foreground tabular-nums">{nf.format(stats.filtered)}</b> robot şüpheli ziyaret ayıklandı (Instagram/Facebook bağlantı
                kontrolleri gibi).{' '}
              </>
            ) : null}
            <Link href={`/istatistik?gun=${days}&hepsi=1`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Tümünü göster
            </Link>
          </>
        )}
      </p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Tekil ziyaretçi" value={nf.format(t.visitors)} sub={<Delta now={t.visitors} prev={t.prev_visitors} />} hint="Her gün ayrı sayılır: aynı kişi 3 farklı gün gelirse 3 ziyaretçi olur." />
        <Kpi label="Sayfa görüntüleme" value={nf.format(t.pageviews)} sub={<Delta now={t.pageviews} prev={t.prev_pageviews} />} />
        <Kpi label="Ziyaret (oturum)" value={nf.format(s.sessions)} sub={<span className="text-xs text-muted-foreground">{s.pages_per_session ?? '–'} sayfa/ziyaret</span>} />
        <Kpi label="Ortalama süre" value={fmtSecs(s.avg_secs)} sub={<span className="text-xs text-muted-foreground">%{s.bounce ?? '–'} tek sayfada çıktı</span>} hint="Birden fazla sayfa gezen ziyaretlerin ortalaması." />
      </div>

      <Card title="Günlük ziyaretçi">
        {t.pageviews === 0 ? (
          <Empty />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%" debounce={80}>
              <AreaChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="visFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} width={34} />
                <Tooltip
                  contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13 }}
                  labelStyle={{ color: 'var(--foreground)' }}
                  formatter={(v, n) => [nf.format(Number(v)), n === 'visitors' ? 'Ziyaretçi' : 'Görüntüleme']}
                />
                <Area type="monotone" dataKey="pageviews" stroke="#94a3b8" strokeWidth={1.5} fill="none" strokeDasharray="4 3" />
                <Area type="monotone" dataKey="visitors" stroke="#059669" strokeWidth={2} fill="url(#visFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-emerald-600" /> Ziyaretçi</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 border-t border-dashed border-slate-400" /> Sayfa görüntüleme</span>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="En çok bakılan sayfalar">
          <BarList rows={stats.pages.slice(0, 10) as unknown as Row<string>[]} label={(r) => <span title={String(r.path)}>{pageName(String(r.path))}</span>} value={(r) => Number(r.views)} />
        </Card>
        <Card title="Nereden geldiler" hint="Ziyaretin ilk sayfasındaki kaynak. Instagram uygulamasından açılanlar Instagram sayılır.">
          <BarList rows={stats.sources as unknown as Row<string>[]} label={(r) => String(r.source)} value={(r) => Number(r.sessions)} unit="ziyaret" />
        </Card>
        <Card title="Siteye ilk girdikleri sayfa" hint="Yüzde: o sayfadan başka bir yere geçmeden çıkanlar.">
          <BarList
            rows={stats.entries as unknown as Row<string>[]}
            label={(r) => (
              <span>
                {pageName(String(r.path))} <span className="text-xs text-muted-foreground">· %{r.bounce} çıktı</span>
              </span>
            )}
            value={(r) => Number(r.sessions)}
          />
        </Card>
        <Card title="Nerelerde dolaştılar" hint="Bir sayfadan sonra en sık hangi sayfaya geçildi.">
          {stats.flows.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-1.5 text-sm">
              {stats.flows.slice(0, 10).map((r, i) => (
                <li key={i} className="flex items-center gap-2 rounded-md px-2.5 py-1.5 hover:bg-muted">
                  <span className="min-w-0 flex-1 truncate">{pageName(r.from_path)}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{pageName(r.to_path)}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{nf.format(r.n)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Dönüşüm hunisi" className="lg:col-span-2" hint="Seçili dönemde her adıma ulaşan tekil ziyaretçi.">
          <ul className="space-y-3">
            {funnel.map((st, i) => {
              const pct = f.visitors ? Math.round((st.n / f.visitors) * 100) : 0
              return (
                <li key={st.label}>
                  <div className="flex justify-between text-sm">
                    <span>{st.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {nf.format(st.n)} {i > 0 && <span className="ml-1">· %{pct}</span>}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${i === 0 ? (f.visitors ? 100 : 0) : pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
        <Card title="Cihaz">
          <BarList rows={stats.devices as unknown as Row<string>[]} label={(r) => DEVICE_LABEL[String(r.device)] ?? String(r.device)} value={(r) => Number(r.visitors)} />
          <div className="mt-4 border-t pt-4">
            <BarList rows={stats.browsers.slice(0, 5) as unknown as Row<string>[]} label={(r) => String(r.browser)} value={(r) => Number(r.visitors)} />
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Tıklamalar ve işlemler">
          {stats.events.length === 0 ? (
            <Empty />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="pb-2 font-normal">İşlem</th>
                    <th className="pb-2 text-right font-normal">Sayı</th>
                    <th className="pb-2 text-right font-normal">Kişi</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.events.map((e) => (
                    <tr key={e.name} className="border-t">
                      <td className="py-2">{EVENT_LABEL[e.name] ?? e.name}</td>
                      <td className="py-2 text-right tabular-nums">{nf.format(e.count)}</td>
                      <td className="py-2 text-right tabular-nums text-muted-foreground">{nf.format(e.visitors)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Saatlere göre (Türkiye saati)">
          {t.pageviews === 0 ? (
            <Empty />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%" debounce={80}>
                <BarChart data={stats.hours} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} interval={2} tickFormatter={(h) => `${String(h).padStart(2, '0')}`} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} width={34} />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)' }}
                    contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13 }}
                    labelFormatter={(h) => `${String(h).padStart(2, '0')}:00 – ${String(h).padStart(2, '0')}:59`}
                    formatter={(v) => [nf.format(Number(v)), 'Görüntüleme']}
                  />
                  <Bar dataKey="pageviews" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {(stats.campaigns.length > 0 || stats.countries.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {stats.campaigns.length > 0 && (
            <Card title="Kampanyalar (utm_campaign)">
              <BarList rows={stats.campaigns as unknown as Row<string>[]} label={(r) => String(r.campaign)} value={(r) => Number(r.visitors)} />
            </Card>
          )}
          {stats.countries.length > 0 && (
            <Card title="Ülke">
              <BarList rows={stats.countries as unknown as Row<string>[]} label={(r) => String(r.country)} value={(r) => Number(r.visitors)} />
            </Card>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
        <span>
          Ziyaretçiler çerezsiz ve anonim sayılır; IP adresi saklanmaz. Botlar ve yönetim sayfaları sayılmaz.
        </span>
        {noTrack !== null && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-foreground">
            <input
              type="checkbox"
              className="size-4 accent-emerald-700"
              checked={noTrack}
              onChange={(e) => {
                localStorage.setItem('bidix_notrack', e.target.checked ? '1' : '0')
                window.dispatchEvent(new Event('bidix-notrack'))
              }}
            />
            Bu tarayıcıdaki kendi ziyaretlerimi sayma
          </label>
        )}
      </div>
    </div>
  )
}
