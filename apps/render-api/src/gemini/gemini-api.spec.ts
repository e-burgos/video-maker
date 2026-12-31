import { describe, expect, it } from 'vitest';

import { estimateGeminiImageUsd, estimateGeminiVideoUsd } from './gemini-catalog';
import { buildImageInteraction, findModelOutput, interactionIdOf } from './gemini-api';

describe('gemini api payloads', () => {
  it('sends the prompt, the reference images and the format', () => {
    const payload = buildImageInteraction({
      model: 'gemini-nano-banana-3',
      prompt: 'Una óptica de barrio',
      references: [{ mimeType: 'image/png', data: new Uint8Array([1, 2, 3]) }],
      aspectRatio: '4:5',
      size: '2K',
    });

    expect(payload).toEqual({
      model: 'gemini-nano-banana-3',
      input: [
        { type: 'text', text: 'Una óptica de barrio' },
        { type: 'image', mime_type: 'image/png', data: 'AQID' },
      ],
      response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: '4:5', image_size: '2K' },
    });
  });

  it('reads the generated media from the model output step', () => {
    const body = { id: 'v1_abc', steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: 'ok' }, { type: 'video', mime_type: 'video/mp4', data: 'AA==' }] }] };

    expect(findModelOutput(body, 'video')).toEqual({ type: 'video', mime_type: 'video/mp4', data: 'AA==' });
    expect(findModelOutput(body, 'image')).toBeNull();
    expect(interactionIdOf(body)).toBe('v1_abc');
  });

  it('estimates the cost before generating', () => {
    expect(estimateGeminiImageUsd('gemini-nano-banana-3', '2K', 3)).toBeCloseTo(0.1512);
    expect(estimateGeminiVideoUsd('gemini-omni-1.2-flash', '720p', 30)).toBeCloseTo(2.1);
  });
});
