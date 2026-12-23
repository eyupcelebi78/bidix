// Instagram görselleri ve Reels kareleri için HTML şablonları.
// Koyu zemin, büyük kalın yazı ve konuya özel vurgu rengi: akışta dikkat çeksin.
import type { CarouselSpec, ReelSpec } from './spec'

const FONT_LINK =
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800;900&display=block" rel="stylesheet">'

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Metni kaçışlar ve vurgulanacak kısmı renkli span içine alır. */
function hl(text: string, highlight: string | undefined, accent: string) {
  const t = esc(text)
  if (!highlight) return t
  const h = esc(highlight)
  const i = t.toLocaleLowerCase('tr').indexOf(h.toLocaleLowerCase('tr'))
  if (i < 0) return t
  return `${t.slice(0, i)}<span style="color:${accent}">${t.slice(i, i + h.length)}</span>${t.slice(i + h.length)}`
}

function titleSize(text: string, sizes: [number, number][]) {
  for (const [max, px] of sizes) if (text.length <= max) return px
  return sizes[sizes.length - 1][1]
}

const BASE_CSS = (accent: string, w: number, h: number) => `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;overflow:hidden}
body{font-family:'Inter Tight',system-ui,sans-serif;color:#f5f7f6;background:#07110d;-webkit-font-smoothing:antialiased;position:relative}
.bg{position:absolute;inset:0;background:
  radial-gradient(900px 700px at 85% 8%, ${accent}38, transparent 60%),
  radial-gradient(800px 800px at 0% 100%, ${accent}22, transparent 60%),
  linear-gradient(160deg,#0b1a14 0%,#06100c 55%,#040a08 100%)}
.grid{position:absolute;inset:0;opacity:.07;background-image:linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px);background-size:72px 72px}
.brand{display:flex;align-items:center;gap:18px;font-weight:700;font-size:36px;letter-spacing:-.01em}
.logo{width:60px;height:60px;border-radius:16px;background:#047857;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:34px;color:#fff}
.pill{display:inline-flex;align-items:center;gap:12px;border:2px solid ${accent}66;color:${accent};background:${accent}14;border-radius:999px;padding:12px 26px;font-weight:700;font-size:28px;letter-spacing:.08em;text-transform:uppercase}
.accent{color:${accent}}
`

const ICON = {
  arrow: (c: string) =>
    `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  bookmark: (c: string) =>
    `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  share: (c: string) =>
    `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>`,
}

const seriesLabel = (n?: number) => (n ? `Teklif Rehberi · #${String(n).padStart(2, '0')}` : 'Teklif Rehberi')

function doc(accent: string, w: number, h: number, css: string, body: string, script = '') {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">${FONT_LINK}<style>${BASE_CSS(accent, w, h)}${css}</style></head><body><div class="bg"></div><div class="grid"></div>${body}${script}</body></html>`
}

/* ---------------- Kaydırmalı post (1080×1350) ---------------- */

export function carouselSlides(spec: CarouselSpec, accent: string): string[] {
  const W = 1080, H = 1350
  const total = spec.slides.length + 2
  const dots = (i: number) =>
    `<div style="display:flex;gap:10px">${Array.from({ length: total }, (_, k) => `<span style="width:${k === i ? 44 : 12}px;height:12px;border-radius:99px;background:${k === i ? accent : '#ffffff40'}"></span>`).join('')}</div>`
  const footer = (i: number) =>
    `<div style="position:absolute;left:90px;right:90px;bottom:80px;display:flex;align-items:center;justify-content:space-between"><div class="brand"><div class="logo">B</div>bidix.app</div>${dots(i)}</div>`

  const cover = doc(accent, W, H, '', `
    <div style="position:absolute;left:90px;right:90px;top:90px"><span class="pill">${esc(seriesLabel(spec.series_no))}</span></div>
    <div style="position:absolute;left:90px;right:90px;top:200px;bottom:300px;display:flex;flex-direction:column;justify-content:center">
      <h1 style="font-size:${titleSize(spec.title, [[22, 132], [38, 112], [60, 96], [999, 82]])}px;line-height:1.02;font-weight:900;letter-spacing:-.035em">${hl(spec.title, spec.highlight, accent)}</h1>
      ${spec.subtitle ? `<p style="margin-top:44px;font-size:42px;line-height:1.3;color:#c9d6d0;font-weight:500;max-width:860px">${esc(spec.subtitle)}</p>` : ''}
    </div>
    <div style="position:absolute;right:90px;bottom:190px;display:flex;align-items:center;gap:14px;background:${accent};color:#06100c;border-radius:999px;padding:20px 34px;font-weight:800;font-size:34px">Kaydır ${ICON.arrow('#06100c')}</div>
    ${footer(0)}`)

  const tips = spec.slides.map((s, i) => doc(accent, W, H, '', `
    <div style="position:absolute;left:90px;right:90px;top:110px;display:flex;align-items:center;justify-content:space-between">
      <span style="font-size:220px;line-height:.8;font-weight:900;letter-spacing:-.05em;color:transparent;-webkit-text-stroke:4px ${accent}">${String(i + 1).padStart(2, '0')}</span>
      <span class="pill">${i + 1} / ${spec.slides.length}</span>
    </div>
    <div style="position:absolute;left:90px;right:90px;top:380px;bottom:200px;display:flex;flex-direction:column;justify-content:center">
      <h2 style="font-size:${titleSize(s.heading, [[28, 88], [50, 76], [999, 66]])}px;line-height:1.06;font-weight:800;letter-spacing:-.03em">${esc(s.heading)}</h2>
      <div style="margin:44px 0;width:120px;height:10px;border-radius:99px;background:${accent}"></div>
      <p style="font-size:${s.body.length > 220 ? 36 : 42}px;line-height:1.38;color:#d3ded9;font-weight:500">${esc(s.body)}</p>
    </div>
    ${footer(i + 1)}`))

  const cta = doc(accent, W, H, '', `
    <div style="position:absolute;left:90px;right:90px;top:150px">
      <span class="pill">Ücretsiz · Kayıt gerekmez</span>
      <h2 style="margin-top:60px;font-size:104px;line-height:1.02;font-weight:900;letter-spacing:-.035em">${esc(spec.cta || 'Teklifini 1 dakikada hazırla')}</h2>
      <p style="margin-top:44px;font-size:44px;line-height:1.3;color:#c9d6d0;font-weight:500">Rehberin tamamı ve ücretsiz teklif aracı:</p>
      <p class="accent" style="margin-top:18px;font-size:76px;font-weight:900;letter-spacing:-.02em">bidix.app</p>
    </div>
    <div style="position:absolute;left:90px;right:90px;bottom:200px;display:flex;gap:24px">
      <div style="display:flex;align-items:center;gap:16px;border:2px solid #ffffff30;border-radius:999px;padding:18px 32px;font-size:34px;font-weight:700">${ICON.bookmark('#fff')}Kaydet</div>
      <div style="display:flex;align-items:center;gap:16px;border:2px solid #ffffff30;border-radius:999px;padding:18px 32px;font-size:34px;font-weight:700">${ICON.share('#fff')}Paylaş</div>
    </div>
    ${footer(total - 1)}`)

  return [cover, ...tips, cta]
}

/* ---------------- Reels kapağı (1080×1920) ---------------- */
// Profil ızgarası kapağı 3:4 (1080×1440, ortadan) kırpar: tüm yazı y=300…1620 arasında.

export function reelCover(spec: ReelSpec, accent: string): string {
  return doc(accent, 1080, 1920, '', `
    <div style="position:absolute;left:90px;right:90px;top:330px;display:flex;justify-content:space-between;align-items:center">
      <div class="brand"><div class="logo">B</div>bidix.app</div>
      <span class="pill">${esc(seriesLabel(spec.series_no))}</span>
    </div>
    <div style="position:absolute;left:90px;right:90px;top:560px">
      <h1 style="font-size:${titleSize(spec.cover_title, [[16, 168], [28, 142], [44, 118], [999, 100]])}px;line-height:.98;font-weight:900;letter-spacing:-.04em">${hl(spec.cover_title, spec.cover_highlight, accent)}</h1>
      <div style="margin-top:60px;width:160px;height:14px;border-radius:99px;background:${accent}"></div>
    </div>
    <div style="position:absolute;right:60px;top:1060px;font-size:420px;line-height:.8;font-weight:900;letter-spacing:-.06em;color:transparent;-webkit-text-stroke:5px ${accent}55">${spec.series_no ? '#' + String(spec.series_no).padStart(2, '0') : '?'}</div>
    <div style="position:absolute;left:90px;right:90px;top:1460px;display:flex;align-items:center;gap:16px;font-size:40px;font-weight:700;color:#d3ded9">
      ${spec.tips.length} pratik ipucu ${ICON.arrow(accent)}
    </div>`)
}

/* ---------------- Reels sahneleri (1080×1920, zamana göre çizilir) ---------------- */

export type ReelTimeline = { total: number; scenes: { start: number; end: number }[] }

export function reelTimeline(spec: ReelSpec): ReelTimeline {
  const durs = [3.2, ...spec.tips.map((t) => Math.min(5.5, 3.4 + t.length / 60)), 3.6]
  let t = 0
  const scenes = durs.map((d) => {
    const s = { start: t, end: t + d }
    t += d
    return s
  })
  return { total: Math.round(t * 100) / 100, scenes }
}

export function reelScenes(spec: ReelSpec, accent: string): { html: string; timeline: ReelTimeline } {
  const timeline = reelTimeline(spec)
  // Reels arayüzü altta ~380px, sağda ~160px kaplar: yazılar güvenli alanda.
  const scene = (inner: string) => `<section class="scene" style="position:absolute;left:90px;right:170px;top:330px;bottom:420px;display:flex;flex-direction:column;justify-content:center">${inner}</section>`
  const line = (html: string, style: string) => `<div class="ln" style="${style}">${html}</div>`

  const hook = scene(
    line(`<span class="pill">${esc(seriesLabel(spec.series_no))}</span>`, '') +
      line(hl(spec.hook, spec.hook_highlight, accent), `margin-top:50px;font-size:${titleSize(spec.hook, [[30, 124], [56, 104], [90, 88], [999, 76]])}px;line-height:1.02;font-weight:900;letter-spacing:-.035em`),
  )
  const tips = spec.tips.map((t, i) =>
    scene(
      line(`<span style="font-size:200px;line-height:.8;font-weight:900;letter-spacing:-.05em;color:transparent;-webkit-text-stroke:4px ${accent}">${String(i + 1).padStart(2, '0')}</span>`, '') +
        line(`<div style="width:120px;height:10px;border-radius:99px;background:${accent}"></div>`, 'margin-top:44px') +
        line(esc(t), `margin-top:44px;font-size:${t.length > 120 ? 58 : t.length > 70 ? 66 : 78}px;line-height:1.12;font-weight:800;letter-spacing:-.025em`),
    ),
  )
  const cta = scene(
    line(`<span class="pill">Ücretsiz · Kayıt gerekmez</span>`, '') +
      line(esc(spec.cta || 'Teklifini 1 dakikada hazırla'), 'margin-top:50px;font-size:96px;line-height:1.02;font-weight:900;letter-spacing:-.035em') +
      line('bidix.app', `margin-top:36px;font-size:92px;font-weight:900;color:${accent};letter-spacing:-.02em`) +
      line('Takip et, serinin devamını kaçırma', 'margin-top:40px;font-size:42px;font-weight:600;color:#c9d6d0'),
  )

  const body = `
    <div style="position:absolute;left:90px;right:90px;top:200px;height:8px;border-radius:99px;background:#ffffff1f"><div id="bar" style="height:100%;width:0;border-radius:99px;background:${accent}"></div></div>
    <div class="brand" style="position:absolute;left:90px;top:236px;font-size:30px"><div class="logo" style="width:48px;height:48px;font-size:28px;border-radius:13px">B</div>bidix.app</div>
    ${[hook, ...tips, cta].join('')}`

  const script = `<script>
  const T=${JSON.stringify(timeline)};
  const ease=(x)=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
  window.seek=function(t){
    document.getElementById('bar').style.width=(Math.min(1,t/T.total)*100)+'%';
    const bg=document.querySelector('.bg');
    bg.style.transform='scale('+(1.08+0.04*Math.sin(t/3))+') translate('+(Math.sin(t/4)*18)+'px,'+(Math.cos(t/5)*14)+'px)';
    document.querySelectorAll('.scene').forEach((el,i)=>{
      const s=T.scenes[i]; const vis=t>=s.start&&t<s.end; el.style.visibility=vis?'visible':'hidden';
      if(!vis) return;
      const out=ease((t-(s.end-0.35))/0.35);
      el.style.opacity=String(1-out); el.style.transform='translateY('+(-40*out)+'px)';
      el.querySelectorAll('.ln').forEach((ln,k)=>{
        const p=ease((t-s.start-0.08-k*0.16)/0.5);
        ln.style.opacity=String(p); ln.style.transform='translateY('+(60*(1-p))+'px)';
      });
    });
  };
  </script>`

  return { html: doc(accent, 1080, 1920, '.bg{transform-origin:center}', body, script), timeline }
}
