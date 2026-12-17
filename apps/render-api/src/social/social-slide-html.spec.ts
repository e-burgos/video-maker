import { describe, expect, it } from 'vitest';

import { requireSocialFormat } from './social-formats';
import { parseSocialPieceContent } from './social-piece-content';
import { escapeHtml, overflowingSlides, slidesDocument } from './social-slide-html';
import type { SocialBrandStyle } from './social-slide-html';

const STYLE: SocialBrandStyle = {
  id: 'iagestion-webs',
  name: 'IA Gestión Webs',
  url: 'iagestion.com.ar',
  background: '#0B1E2B',
  accent: '#A78BFA',
  accent2: '#7C3AED',
  text: '#E8F2F0',
  highlight: '#F5A623',
  displayFamily: 'Sora',
  bodyFamily: 'Outfit',
  fontFaces: [{ family: 'Sora', path: '/brands/iagestion-webs/fonts/sora wght.ttf' }],
  logoPath: '/brands/iagestion-webs/img/logo.svg',
  isotipoPath: '/brands/iagestion-webs/img/isotipo.svg',
};

describe('slidesDocument', () => {
  it('escapes the text, highlights *words* and keeps the story safe area', () => {
    const content = parseSocialPieceContent({ slides: [{ kind: 'template', layout: 'cover', title: 'Tu web <b>*vende*</b>' }] });

    const html = slidesDocument(content.slides, STYLE, requireSocialFormat('instagram-story'));

    expect(html).toContain('Tu web &lt;b&gt;<em>vende</em>&lt;/b&gt;');
    expect(html).toContain('padding:338px 88px 338px');
    expect(html).toContain("url('file:///brands/iagestion-webs/fonts/sora%20wght.ttf')");
    expect(html).toContain('--accent:#A78BFA');
  });

  it('keeps the template button style off the classes of an html slide', () => {
    const content = parseSocialPieceContent({ slides: [{ kind: 'html', html: '<a class="cta">Escribinos</a>', css: '.cta{color:#fff}' }] });

    const html = slidesDocument(content.slides, STYLE, requireSocialFormat('instagram-feed'));

    expect(html).toContain('.content .cta{');
    expect(html).not.toMatch(/[\n}]\.(cta|title|body|eyebrow|items)[{ ]/u);
  });

  it('numbers the pages of a carousel and breaks pages for the PDF', () => {
    const content = parseSocialPieceContent({
      slides: [
        { kind: 'template', layout: 'cover', title: 'Uno' },
        { kind: 'html', html: '<div>Dos</div>', css: 'div{color:red}' },
      ],
    });

    const html = slidesDocument(content.slides, STYLE, requireSocialFormat('linkedin-document'));

    expect(html).toContain('<span class="page">1/2</span>');
    expect(html).toContain('<span class="page">2/2</span>');
    expect(html).toContain('break-after:page');
    expect(html).toContain('<div class="custom"><div>Dos</div></div>');
  });
});

describe('overflowingSlides', () => {
  it('reads the slides the fit script could not fit', () => {
    expect(overflowingSlides('<body data-overflow="2,3">')).toEqual([2, 3]);
    expect(overflowingSlides('<body data-overflow="">')).toEqual([]);
    expect(escapeHtml(`"a" & 'b'`)).toBe('&quot;a&quot; &amp; &#39;b&#39;');
  });
});

describe('image slides', () => {
  it('shows the uploaded design full bleed without the brand footer', () => {
    const content = parseSocialPieceContent({ slides: [{ kind: 'image', source: 'abc-123.png', fit: 'contain' }] });

    const html = slidesDocument(content.slides, STYLE, requireSocialFormat('instagram-feed'), { imagesRoot: '/media/social-images' });

    expect(html).toContain('<img class="full fit-contain" src="file:///media/social-images/abc-123.png"');
    expect(html).not.toContain('class="foot"');
  });

  it('rejects a source that was not returned by an upload', () => {
    expect(() => parseSocialPieceContent({ slides: [{ kind: 'image', source: '../secreto.png' }] })).toThrow(
      expect.objectContaining({ code: 'SOCIAL_PIECE_INVALID', hint: expect.stringContaining('source returned by the image upload') }),
    );
  });
});
