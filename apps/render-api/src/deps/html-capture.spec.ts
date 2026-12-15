import { describe, expect, it } from 'vitest';

import { captureArguments, jpegArguments } from './html-capture';

const BASE = { htmlPath: '/media/social/p1/lamina-01.html', widthPx: 1080, heightPx: 1350 };

describe('captureArguments', () => {
  it('screenshots, prints and dumps the DOM of the same page at the piece size', () => {
    const screenshot = captureArguments({ ...BASE, outPath: '/out.png', mode: 'screenshot' }, '/profile');
    const pdf = captureArguments({ ...BASE, outPath: '/out.pdf', mode: 'pdf' }, '/profile');
    const dom = captureArguments({ ...BASE, outPath: null, mode: 'dom' }, '/profile');

    expect(screenshot).toEqual(expect.arrayContaining(['--window-size=1080,1350', '--screenshot=/out.png', '--allow-file-access-from-files']));
    expect(pdf).toEqual(expect.arrayContaining(['--print-to-pdf=/out.pdf', '--no-pdf-header-footer']));
    expect(dom).toContain('--dump-dom');
    expect([screenshot, pdf, dom].map((args) => args.at(-1))).toEqual(Array(3).fill('file:///media/social/p1/lamina-01.html'));
  });
});

describe('jpegArguments', () => {
  it('encodes one frame at the requested quality', () => {
    expect(jpegArguments('/a.png', '/a.jpg', 4)).toEqual(['-y', '-loglevel', 'error', '-i', '/a.png', '-q:v', '4', '-frames:v', '1', '/a.jpg']);
  });
});
