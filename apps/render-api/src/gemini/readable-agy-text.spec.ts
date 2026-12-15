import { describe, expect, it } from 'vitest';

import { readableAgyText } from './readable-agy-text';

describe('readableAgyText', () => {
  it('keeps the label of a link to a local file', () => {
    expect(readableAgyText('Mirá [la portada](file:///Users/x/.gemini/brain/a/media_1.jpg).')).toBe('Mirá la portada.');
  });

  it('shows only the file name of a bare local url or a climbing relative path', () => {
    expect(readableAgyText('Read file:///Users/x/brain/a/media_2.jpg')).toBe('Read media_2.jpg');
    expect(readableAgyText('Read ../../../../Users/x/brain/a/foto.jpg')).toBe('Read foto.jpg');
  });
});
