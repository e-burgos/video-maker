import type { SocialFormat } from './social-formats';
import type { HtmlSlide, ImageSlide, SocialSlide, TemplateSlide } from './social-piece-content';

export interface SocialFontFace {
  readonly family: string;
  readonly path: string;
}

export interface SocialBrandStyle {
  readonly id: string;
  readonly name: string;
  readonly url: string | null;
  readonly background: string;
  readonly accent: string;
  readonly accent2: string;
  readonly text: string;
  readonly highlight: string;
  readonly displayFamily: string;
  readonly bodyFamily: string;
  readonly fontFaces: readonly SocialFontFace[];
  readonly logoPath: string;
  readonly isotipoPath: string;
}

export const OVERFLOW_ATTRIBUTE = 'data-overflow';

const LIGHT_BACKGROUND = '#F7F7F4';
const PAD_PX = 88;

export function escapeHtml(text: string): string {
  return text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;');
}

function fileUrl(path: string): string {
  return `file://${encodeURI(path)}`;
}

function fontFaceCss(fontFaces: readonly SocialFontFace[]): string {
  return fontFaces
    .map((face) => `@font-face{font-family:'${face.family}';src:url('${fileUrl(face.path)}');font-weight:100 900;font-display:block}`)
    .join('\n');
}

function themeVariables(style: SocialBrandStyle, theme: TemplateSlide['theme']): string {
  const background = theme === 'light' ? LIGHT_BACKGROUND : style.background;
  const text = theme === 'light' ? style.background : style.text;
  return `--bg:${background};--fg:${text};--accent:${style.accent};--accent2:${style.accent2};--highlight:${style.highlight};`;
}

function baseCss(style: SocialBrandStyle, format: SocialFormat, pageCount: number): string {
  return `
${fontFaceCss(style.fontFaces)}
@page{size:${format.widthPx}px ${format.heightPx}px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${format.widthPx}px;background:transparent}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.piece{position:relative;width:${format.widthPx}px;height:${format.heightPx}px;overflow:hidden;background:var(--bg);color:var(--fg);
  font-family:'${style.bodyFamily}',system-ui,sans-serif;--scale:1;
  padding:${PAD_PX + format.safeTopPx}px ${PAD_PX + format.safeSidePx}px ${PAD_PX + format.safeBottomPx}px;display:flex;flex-direction:column;
  ${pageCount > 1 ? 'break-after:page;' : ''}}
.piece::before{content:'';position:absolute;inset:auto -20% -35% auto;width:70%;height:55%;border-radius:50%;
  background:radial-gradient(circle,var(--accent2) 0%,transparent 70%);opacity:.28;pointer-events:none}
.content{position:relative;flex:1;display:flex;flex-direction:column;gap:calc(36px*var(--scale));overflow:hidden;min-height:0}
.content .eyebrow{align-self:flex-start;font-size:calc(30px*var(--scale));font-weight:600;letter-spacing:.04em;text-transform:uppercase;
  color:var(--bg);background:var(--accent);padding:10px 22px;border-radius:999px}
.content .title{font-family:'${style.displayFamily}',system-ui,sans-serif;font-weight:700;line-height:1.06;letter-spacing:-.01em;padding-bottom:.08em}
.content .title em{font-style:normal;color:var(--accent)}
.content .body{font-size:calc(40px*var(--scale));line-height:1.35;opacity:.9}
.content .items{list-style:none;display:flex;flex-direction:column;gap:calc(26px*var(--scale))}
.content .items li{display:flex;gap:24px;align-items:flex-start;font-size:calc(40px*var(--scale));line-height:1.3}
.content .items li span{flex:none;width:calc(56px*var(--scale));height:calc(56px*var(--scale));border-radius:16px;background:var(--accent);color:var(--bg);
  font-weight:700;display:flex;align-items:center;justify-content:center;font-size:calc(30px*var(--scale))}
.content .cta{align-self:flex-start;margin-top:auto;font-size:calc(38px*var(--scale));font-weight:700;color:var(--bg);background:var(--highlight);
  padding:22px 40px;border-radius:20px}
.layout-cover .title{font-size:calc(104px*var(--scale));margin-top:auto}
.layout-statement .content,.layout-list .content,.layout-cta .content{justify-content:center}
.layout-statement .title{font-size:calc(80px*var(--scale))}
.layout-list .title{font-size:calc(72px*var(--scale));margin-bottom:calc(12px*var(--scale))}
.layout-list .items li{font-size:calc(46px*var(--scale))}
.layout-cta .title{font-size:calc(88px*var(--scale))}
.layout-cta .cta{margin-top:calc(56px*var(--scale))}
.foot{position:relative;display:flex;align-items:center;justify-content:space-between;margin-top:40px;font-size:28px;opacity:.85}
.foot img{height:64px;width:auto}
.theme-light .foot img{filter:brightness(0);opacity:.85}
.foot .page{font-variant-numeric:tabular-nums}
.custom{position:relative;flex:1;min-height:0}
.layout-image{padding:0;background:#000}
.layout-image .full{position:absolute;inset:0;width:100%;height:100%}
.fit-cover{object-fit:cover}
.fit-contain{object-fit:contain}
.layout-photo{background:#000;color:#fff}
.layout-photo::before{display:none}
.layout-photo .full{position:absolute;inset:0;width:100%;height:100%}
.layout-photo .shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.88) 0%,rgba(0,0,0,.55) 38%,rgba(0,0,0,0) 68%)}
.layout-photo .content{justify-content:flex-end;gap:calc(28px*var(--scale))}
.layout-photo .title{font-size:calc(84px*var(--scale));color:#fff}
.layout-photo .body{color:#fff}
.layout-photo .foot{color:#fff}
.layout-photo .foot img{filter:none}
`;
}

function templateSlideMarkup(slide: TemplateSlide): string {
  const eyebrow = slide.eyebrow === null ? '' : `<div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>`;
  const title = `<h1 class="title">${escapeHtml(slide.title).replace(/\*([^*]+)\*/gu, '<em>$1</em>')}</h1>`;
  const body = slide.body === null ? '' : `<p class="body">${escapeHtml(slide.body)}</p>`;
  const items =
    slide.items.length === 0
      ? ''
      : `<ul class="items">${slide.items.map((item, index) => `<li><span>${index + 1}</span>${escapeHtml(item)}</li>`).join('')}</ul>`;
  const footer = slide.footer === null ? '' : `<div class="cta">${escapeHtml(slide.footer)}</div>`;
  return `<div class="content">${eyebrow}${title}${body}${items}${footer}</div>`;
}

function imageSlideMarkup(slide: ImageSlide, imagesRoot: string, label: string): string {
  return `<section class="piece layout-image"><img class="full fit-${slide.fit}" src="${fileUrl(`${imagesRoot}/${slide.source}`)}" alt="${escapeHtml(label)}"></section>`;
}

function photoTextMarkup(slide: ImageSlide): string {
  const eyebrow = slide.eyebrow === null ? '' : `<div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>`;
  const title = slide.title === null ? '' : `<h1 class="title">${escapeHtml(slide.title).replace(/\*([^*]+)\*/gu, '<em>$1</em>')}</h1>`;
  const body = slide.body === null ? '' : `<p class="body">${escapeHtml(slide.body)}</p>`;
  return `<div class="content">${eyebrow}${title}${body}</div>`;
}

function hasPhotoText(slide: ImageSlide): boolean {
  return slide.eyebrow !== null || slide.title !== null || slide.body !== null;
}

function photoSlideMarkup(slide: ImageSlide, style: SocialBrandStyle, imagesRoot: string, index: number, count: number): string {
  const image = `<img class="full fit-${slide.fit}" src="${fileUrl(`${imagesRoot}/${slide.source}`)}" alt="${escapeHtml(style.name)}">`;
  return `<section class="piece layout-photo theme-dark" style="${themeVariables(style, 'dark')}">${image}<div class="shade"></div>${photoTextMarkup(slide)}${footerMarkup(style, index, count)}</section>`;
}

function htmlSlideMarkup(slide: HtmlSlide): string {
  return `<style>${slide.css}</style><div class="custom">${slide.html}</div>`;
}

function footerMarkup(style: SocialBrandStyle, index: number, count: number): string {
  const page = count > 1 ? `<span class="page">${index + 1}/${count}</span>` : `<span>${escapeHtml(style.url ?? '')}</span>`;
  return `<div class="foot"><img src="${fileUrl(style.logoPath)}" alt="${escapeHtml(style.name)}">${page}</div>`;
}

function slideMarkup(slide: SocialSlide, style: SocialBrandStyle, index: number, count: number, imagesRoot: string): string {
  if (slide.kind === 'image') {
    return hasPhotoText(slide) ? photoSlideMarkup(slide, style, imagesRoot, index, count) : imageSlideMarkup(slide, imagesRoot, style.name);
  }
  const theme = slide.kind === 'template' ? slide.theme : 'dark';
  const layoutClass = slide.kind === 'template' ? `layout-${slide.layout}` : 'layout-html';
  const inner = slide.kind === 'template' ? templateSlideMarkup(slide) : htmlSlideMarkup(slide);
  return `<section class="piece ${layoutClass} theme-${theme}" style="${themeVariables(style, theme)}">${inner}${footerMarkup(style, index, count)}</section>`;
}

const FIT_SCRIPT = `<script>
(function () {
  var overflowing = [];
  document.querySelectorAll('.piece').forEach(function (piece, index) {
    var box = piece.querySelector('.content') || piece.querySelector('.custom');
    if (!box) { return; }
    var scale = 1;
    function overflows() { return box.scrollHeight > box.clientHeight + 6 || box.scrollWidth > box.clientWidth + 6; }
    while (overflows() && scale > 0.72) { scale = Math.round((scale - 0.04) * 100) / 100; piece.style.setProperty('--scale', String(scale)); }
    if (overflows()) { overflowing.push(index + 1); }
  });
  document.body.setAttribute('${OVERFLOW_ATTRIBUTE}', overflowing.join(','));
})();
</script>`;

export interface SlidesDocumentOptions {
  readonly firstIndex?: number;
  readonly total?: number;
  readonly imagesRoot?: string;
}

export function slidesDocument(slides: readonly SocialSlide[], style: SocialBrandStyle, format: SocialFormat, options: SlidesDocumentOptions = {}): string {
  const firstIndex = options.firstIndex ?? 0;
  const total = options.total ?? slides.length;
  const sections = slides.map((slide, offset) => slideMarkup(slide, style, firstIndex + offset, total, options.imagesRoot ?? '')).join('\n');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${baseCss(style, format, slides.length)}</style></head><body>${sections}${FIT_SCRIPT}</body></html>`;
}

export function overflowingSlides(dom: string): readonly number[] {
  const match = new RegExp(`${OVERFLOW_ATTRIBUTE}="([^"]*)"`, 'u').exec(dom);
  if (match?.[1] === undefined || match[1] === '') {
    return [];
  }
  return match[1].split(',').map(Number).filter((value) => Number.isInteger(value) && value > 0);
}
