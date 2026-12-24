import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, Download } from 'lucide-react'
import { SiteFooter, SiteHeader } from '@/components/site-chrome'
import { TOOLS, TOOLS_UPDATED, type ToolInfo } from '@/lib/tools'
import { cn } from '@/lib/utils'

export type Crumb = { name: string; href?: string }

/** Proforma sayfalarının iskeleti: konum, başlık, içerik ve ilgili araçlar. */
export function TemplatePage({ tool, crumbs, jsonLd, title, intro, children }: { tool: ToolInfo; crumbs: Crumb[]; jsonLd: object; title: string; intro: ReactNode; children: ReactNode }) {
  const others = [...TOOLS.filter((t) => t.slug !== tool.slug && t.group === 'sablon'), ...TOOLS.filter((t) => ['kdv-hesaplama', 'iskonto-hesaplama', 'pdf-birlestirme'].includes(t.slug))]
  const updated = new Date(TOOLS_UPDATED).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <nav aria-label="Konum" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbs.map((c, i) => (
              <li key={c.name} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>/</span>}
                {c.href ? (
                  <Link href={c.href} className="hover:text-foreground">{c.name}</Link>
                ) : (
                  <span aria-current="page" className="text-foreground">{c.name}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        <div className="mt-3 space-y-3 text-muted-foreground text-pretty">{intro}</div>
        {children}
        <section className="mt-14" aria-labelledby="ilgili">
          <h2 id="ilgili" className="text-xl font-semibold tracking-tight">İlgili ücretsiz araçlar</h2>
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

export function Section({ id, title, children, className }: { id: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mt-14 scroll-mt-20', className)} aria-labelledby={id}>
      <h2 id={id} className="text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed [&_a:not([data-btn])]:font-medium [&_a:not([data-btn])]:text-emerald-700 [&_a:not([data-btn])]:underline-offset-2 hover:[&_a:not([data-btn])]:underline dark:[&_a:not([data-btn])]:text-emerald-400 [&_ol>li]:ml-5 [&_ol>li]:list-decimal [&_ul:not([data-plain])>li]:ml-5 [&_ul:not([data-plain])>li]:list-disc [&_ol]:space-y-2 [&_ul:not([data-plain])]:space-y-1.5">
        {children}
      </div>
    </section>
  )
}

export type TemplateFile = { href: string; label: string; note: string; track: string }

export const TEMPLATE_FILES = {
  tr: [
    { href: '/sablonlar/proforma-fatura-ornegi.docx', label: 'Word (.docx)', note: 'Türkçe · düzenlenebilir', track: 'template_proforma_docx_tr' },
    { href: '/sablonlar/proforma-fatura-ornegi.xlsx', label: 'Excel (.xlsx)', note: 'Türkçe · formüllü', track: 'template_proforma_xlsx_tr' },
    { href: '/sablonlar/proforma-fatura-ornegi.pdf', label: 'PDF', note: 'Türkçe · elle doldurmak için', track: 'template_proforma_pdf_tr' },
  ],
  en: [
    { href: '/sablonlar/proforma-invoice-template.docx', label: 'Word (.docx)', note: 'İngilizce · düzenlenebilir', track: 'template_proforma_docx_en' },
    { href: '/sablonlar/proforma-invoice-template.xlsx', label: 'Excel (.xlsx)', note: 'İngilizce · formüllü', track: 'template_proforma_xlsx_en' },
    { href: '/sablonlar/proforma-invoice-template.pdf', label: 'PDF', note: 'İngilizce · elle doldurmak için', track: 'template_proforma_pdf_en' },
  ],
} satisfies Record<'tr' | 'en', TemplateFile[]>

export const TEKLIF_FILES = {
  tr: [
    { href: '/sablonlar/fiyat-teklifi-ornegi.docx', label: 'Word (.docx)', note: 'Boş teklif formu · düzenlenebilir', track: 'template_teklif_docx_tr' },
    { href: '/sablonlar/fiyat-teklifi-ornegi.xlsx', label: 'Excel (.xlsx)', note: 'Formüllü · KDV ve iskonto hesaplı', track: 'template_teklif_xlsx_tr' },
    { href: '/sablonlar/fiyat-teklifi-ornegi.pdf', label: 'PDF', note: 'Yazdırıp elle doldurmak için', track: 'template_teklif_pdf_tr' },
  ],
  en: [
    { href: '/sablonlar/price-quotation-template.docx', label: 'Word (.docx)', note: 'İngilizce · düzenlenebilir', track: 'template_teklif_docx_en' },
    { href: '/sablonlar/price-quotation-template.xlsx', label: 'Excel (.xlsx)', note: 'İngilizce · formüllü', track: 'template_teklif_xlsx_en' },
    { href: '/sablonlar/price-quotation-template.pdf', label: 'PDF', note: 'İngilizce · elle doldurmak için', track: 'template_teklif_pdf_en' },
  ],
} satisfies Record<'tr' | 'en', TemplateFile[]>

export function DownloadList({ files, title, heading = true }: { files: TemplateFile[]; title: string; heading?: boolean }) {
  const Title = heading ? 'h3' : 'p'
  return (
    <div>
      <Title className="text-sm font-semibold text-muted-foreground">{title}</Title>
      <ul data-plain className="mt-2 grid gap-2 sm:grid-cols-3">
        {files.map((f) => (
          <li key={f.href}>
            <a
              href={f.href}
              download
              data-btn
              data-track={f.track}
              className="flex h-full items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-emerald-600/60"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                <Download className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{f.label}</span>
                <span className="block text-xs text-muted-foreground">{f.note}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
