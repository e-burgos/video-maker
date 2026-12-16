import { describe, expect, it } from 'vitest';

import { SOCIAL_FORMATS } from '../social/social-formats';
import { buildPieceProducerPrompt, pieceTurnReminder } from './build-piece-producer-prompt';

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

  it('allows the closing offer of a brand only on the call to action', () => {
    const prompt = buildPieceProducerPrompt({ folderName: 'Display Ads', brands: [{ id: 'display-ads', name: 'Display Ads', closingOffer: 'Primer mes gratis' }], formats: [] });

    expect(prompt).toContain('display-ads — Display Ads (closing offer allowed: «Primer mes gratis»)');
    expect(prompt).toContain('only on the call-to-action slide and at the end of the caption');
  });

  it('repeats the brand offers in the reminder of a resumed turn', () => {
    const reminder = pieceTurnReminder({ folderName: 'Display Ads', brands: [{ id: 'display-ads', name: 'Display Ads', closingOffer: 'Primer mes gratis' }], formats: [], engine: 'gemini' });

    expect(reminder).toContain('closing offer allowed: «Primer mes gratis»');
    expect(reminder).toContain('only on the call-to-action slide');
  });

  it('gives the brand closing contact to the call to action', () => {
    const prompt = buildPieceProducerPrompt({ folderName: 'Display Ads', brands: [{ id: 'display-ads', name: 'Display Ads', closingContact: 'WhatsApp 11 3802-5216 · displayads.com.ar' }], formats: [] });

    expect(prompt).toContain('(closing contact: «WhatsApp 11 3802-5216 · displayads.com.ar»)');
    expect(prompt).toContain('never invent a phone');
  });
});

