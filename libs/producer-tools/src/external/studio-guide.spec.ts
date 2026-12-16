import { describe, expect, it } from 'vitest';

import { STUDIO_GUIDE } from './studio-guide.generated';
import { STUDIO_GUIDE_SECTIONS, studioGuide } from './studio-guide';

describe('studioGuide', () => {
  it('returns the whole guide without a section', () => {
    expect(studioGuide()).toBe(STUDIO_GUIDE);
  });

  it('has one chapter per section, in order', () => {
    expect(STUDIO_GUIDE.split(/^## /mu)).toHaveLength(STUDIO_GUIDE_SECTIONS.length + 1);
  });

  it('returns the intro and only the asked chapter', () => {
    const pieces = studioGuide('pieces');

    expect(pieces.startsWith('# Cómo funciona Video Maker Studio')).toBe(true);
    expect(pieces).toContain('## 4. Cómo se hace una pieza para redes');
    expect(pieces).not.toContain('## 3. Cómo se hace un video');
    expect(pieces).not.toContain('## 5. Conexión con las redes');
  });
});
