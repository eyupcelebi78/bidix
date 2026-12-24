import { contentPath, listPublishedPages } from '@/lib/content-pages'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import { TOOLS } from '@/lib/tools'

export const revalidate = 3600

// Yapay zekâ asistanları için sitenin kısa, düz metin özeti (llmstxt.org biçimi).
export async function GET() {
  const pages = await listPublishedPages(50).catch(() => [])
  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION} Bidix tamamen ücretsizdir ve kâr amacı gütmez; ücretli plan yoktur.`,
    '',
    'Bidix, küçük işletmelerin ve serbest çalışanların Türkçe fiyat teklifi hazırlaması için bir web uygulamasıdır. Kayıt olmadan teklif oluşturulup PDF olarak indirilebilir; hesap açanlar ürün listesi, firma bilgisi, imza ve teklif geçmişi tutabilir.',
    '',
    '## Uygulama',
    '',
    `- [Ücretsiz teklif hazırla](${SITE_URL}/): Kalemleri yaz, KDV’li toplamı gör, PDF teklifini indir ya da linkle paylaş.`,
    '',
    '## Ücretsiz araçlar',
    '',
    ...TOOLS.map((t) => `- [${t.name}](${SITE_URL}${t.path}): ${t.short}`),
    '',
    '## Rehberler',
    '',
    ...pages.filter((p) => !p.noindex).map((p) => `- [${p.title}](${SITE_URL}${contentPath(p.slug)})${p.excerpt ? `: ${p.excerpt}` : ''}`),
    '',
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
