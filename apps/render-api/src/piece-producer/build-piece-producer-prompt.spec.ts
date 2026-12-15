import { describe, expect, it } from 'vitest';

import { SOCIAL_FORMATS } from '../social/social-formats';
import { buildPieceProducerPrompt } from './build-piece-producer-prompt';

describe('buildPieceProducerPrompt', () => {
  it('names the project, its brands and every social format with its size', () => {
    const prompt = buildPieceProducerPrompt({
      folderName: 'Óptica Gestión',
      brands: [{ id: 'optica-gestion', name: 'Óptica Gestión' }],
      formats: SOCIAL_FORMATS,
    });

    expect(prompt).toContain('"Óptica Gestión"');
    expect(prompt).toContain('- optica-gestion — Óptica Gestión');
    expect(prompt).toContain('- facebook-cover (facebook, cover): 1640×624');
    expect(prompt).toContain('- whatsapp-status (whatsapp, story): 1080×1920');
    expect(prompt).toContain('Zero prices');
  });

  it('asks to link a brand when the project has none', () => {
    const prompt = buildPieceProducerPrompt({ folderName: 'Demos', brands: [], formats: SOCIAL_FORMATS });

    expect(prompt).toContain('has no linked brand yet');
  });
});
