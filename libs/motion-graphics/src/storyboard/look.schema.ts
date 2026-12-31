import { z } from 'zod';

export const StoryboardLookSchema = z.strictObject({
  theme: z.enum(['dark', 'light']).describe('Background of the video: dark (default, the brand colors as they are) or light (white background and dark text derived from the brand palette). light needs the "-light" version of the brand logo and isotipo files').optional(),
  beatDots: z.boolean().describe('Four dots that blink with the beat in the bottom right corner. On by default; false removes them').optional(),
  cornerLogo: z.enum(['always', 'auto']).describe('Small brand logo in the top left corner: always (default) or auto, hidden in the scenes that already show the big logo (cta, brand-reveal) or a large capture').optional(),
  ending: z.enum(['fade', 'hold']).describe('How the last scene ends: fade (default) or hold, which keeps it on screen until the last frame').optional(),
  captures: z.enum(['default', 'large']).describe('Size of the ui-walkthrough captures without title: default or large, about 86% of the frame width. large also rests the pointer on the bottom right corner of each highlight, so it does not cover the highlighted figure').optional(),
  transition: z.enum(['default', 'push']).describe('Change of scene: default (each scene leaves before the next one enters) or push, where the next scene arrives already composed and pushes the previous one out, so the frame is never empty').optional(),
  opening: z.enum(['default', 'centered']).describe('hook scenes without screen: default (text on the left half) or centered, one large line in the middle of the frame').optional(),
});

export type StoryboardLook = z.infer<typeof StoryboardLookSchema>;
