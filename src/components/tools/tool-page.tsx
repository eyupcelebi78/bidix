import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import { TOOLS, TOOLS_UPDATED, type ToolInfo } from '@/lib/tools'

export type Faq = { q: string; a: ReactNode }

/** Araç sayfalarının ortak iskeleti: üstte araç, altta adımlar, örnekler, SSS ve diğer araçlar. */
export function ToolPage({
  tool,
  jsonLd,
  title,
  intro,
  children,
  steps,
  examples,
  content,
  faqs,
}: {
  tool: ToolInfo
  jsonLd: object
  title: string
  intro: ReactNode
  children: ReactNode
  steps?: ReactNode[]
  examples?: ReactNode
  /** Sayfaya özel bölümler (kendi H2'leriyle); verilirse adımlar/örnekler yerine kullanılır */
  content?: ReactNode
  faqs: Faq[]
}) {
  // Önce aynı gruptaki araçlar (konu bütünlüğü), sonra diğerleri.
  const others = [...TOOLS.filter((t) => t.slug !== tool.slug && t.group === tool.group), ...TOOLS.filter((t) => t.group !== tool.group)]
  const updated = new Date(TOOLS_UPDATED).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <nav aria-label="Konum" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-foreground">Ana sayfa</Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/araclar" className="hover:text-foreground">Araçlar</Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-foreground">{tool.name}</li>
          </ol>
        </nav>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground text-pretty">{intro}</p>

        <div className="mt-6">{children}</div>

        {content}
        {steps && (
        <section className="mt-14" aria-labelledby="nasil">
          <h2 id="nasil" className="text-xl font-semibold tracking-tight">Nasıl kullanılır?</h2>
          <ol className="mt-4 space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">{i + 1}</span>
                <span className="pt-0.5 leading-relaxed">{s}</span>
              </li>
            ))}
          </ol>
        </section>

        )}
        {examples && (
        <section className="mt-12" aria-labelledby="ornekler">
          <h2 id="ornekler" className="text-xl font-semibold tracking-tight">Örnekler</h2>
          <div className="mt-4 space-y-3 leading-relaxed">{examples}</div>
        </section>
        )}

        <section className="mt-12" aria-labelledby="sss">
          <h2 id="sss" className="text-xl font-semibold tracking-tight">Sık sorulan sorular</h2>
          <div className="mt-4 divide-y rounded-2xl border">
            {faqs.map((f) => (
              <div key={f.q} className="p-5">
                <h3 className="font-medium">{f.q}</h3>
                <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="diger">
          <h2 id="diger" className="text-xl font-semibold tracking-tight">Diğer ücretsiz araçlar</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {others.map((t) => (
              <li key={t.slug}>
                <Link href={t.path} className="block h-full rounded-2xl border bg-card p-5 transition-colors hover:border-emerald-600/60">
                  <span className="font-medium">{t.name}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t.short}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/?teklif=1" className="block h-full rounded-2xl border bg-card p-5 transition-colors hover:border-emerald-600/60">
                <span className="inline-flex items-center gap-1 font-medium">
                  Fiyat teklifi hazırla <ArrowRight className="size-4" aria-hidden />
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">Ürünlerini yaz, PDF teklifini indir. Kayıt gerekmez.</span>
              </Link>
            </li>
          </ul>
        </section>

        <p className="mt-10 text-xs text-muted-foreground">
          Son güncelleme: <time dateTime={TOOLS_UPDATED}>{updated}</time> · Bidix ücretsizdir ve kâr amacı gütmez.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
