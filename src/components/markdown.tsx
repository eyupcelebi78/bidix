import Link from 'next/link'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

// Ham HTML işlenmez (react-markdown varsayılanı); editör içeriği güvenle gösterilir.
const components: Components = {
  h1: ({ children }) => <h2 className="mt-10 scroll-mt-20 text-2xl font-semibold tracking-tight">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-10 scroll-mt-20 text-2xl font-semibold tracking-tight">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-8 text-xl font-semibold tracking-tight">{children}</h3>,
  h4: ({ children }) => <h4 className="mt-6 font-semibold">{children}</h4>,
  p: ({ children }) => <p className="mt-4 leading-7">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-6 leading-7">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-2 pl-6 leading-7">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="mt-6 border-l-4 border-emerald-600 pl-4 text-muted-foreground italic">{children}</blockquote>
  ),
  hr: () => <hr className="my-10" />,
  a: ({ href = '', children }) => {
    const internal = href.startsWith('/') || /^https:\/\/(www\.)?bidix\.app/.test(href)
    const cls = 'font-medium text-emerald-700 underline underline-offset-4 hover:text-emerald-800 dark:text-emerald-400'
    if (internal) {
      const path = href.replace(/^https:\/\/(www\.)?bidix\.app/, '') || '/'
      return (
        <Link href={path} className={cls}>
          {children}
        </Link>
      )
    }
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer nofollow">
        {children}
      </a>
    )
  },
  img: ({ src, alt }) =>
    typeof src === 'string' && /^https?:\/\//.test(src) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" className="mt-6 w-full rounded-xl border" />
    ) : null,
  table: ({ children }) => (
    <div className="mt-6 overflow-x-auto rounded-xl border">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-muted/60">{children}</thead>,
  th: ({ children }) => <th className="px-4 py-2.5 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-t px-4 py-2.5 align-top">{children}</td>,
  code: ({ children }) => <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{children}</code>,
  pre: ({ children }) => <pre className="mt-4 overflow-x-auto rounded-xl bg-muted p-4 text-sm">{children}</pre>,
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="text-[17px] text-foreground/90">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
