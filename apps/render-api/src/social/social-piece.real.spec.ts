import { execFile } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createBrand } from '../brands/brand-library';
import type { StoreConfig } from '../config/store-config';
import { createNodeRenderApiDependencies } from '../deps/node-render-api-dependencies';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { resolveHeadlessBrowser } from '../deps/svg-rasterizer';
import { saveSocialImage } from './social-images';
import { createSocialPiece, renderSocialPieceById } from './social-pieces-service';

const MOTION_ASSETS = fileURLToPath(new URL('../../../../libs/motion-graphics/assets', import.meta.url));
const KEEP_OUTPUT = process.env.SOCIAL_REAL_OUTPUT;
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

let root = '';
let store: StoreConfig;
let deps: RenderApiDependencies;
let brandId = '';

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'social-piece-'));
  await mkdir(join(root, 'media'), { recursive: true });
  store = {
    mediaRoot: join(root, 'media'),
    dbPath: join(root, 'media', '.studio', 'studio.db'),
    maxUploadBytes: 1_000_000,
    objectStore: 'fs',
    motionAssetsRoot: MOTION_ASSETS,
    brandsRoot: join(root, 'brands'),
  };
  deps = createNodeRenderApiDependencies(process.env, store);
  brandId = (await createBrand(deps, store, { name: 'Social Demo' })).id;
});

afterAll(async () => {
  deps.localStore.close();
  if (KEEP_OUTPUT !== undefined) {
    await cp(join(store.mediaRoot, 'social'), KEEP_OUTPUT, { recursive: true });
  }
  await rm(root, { recursive: true, force: true });
});

const SLIDES = [
  { kind: 'template', layout: 'cover', eyebrow: 'Webs para negocios', title: 'Tu web *vende* mientras atendés' },
  { kind: 'template', layout: 'list', title: 'Qué trae', items: ['Dominio propio', 'Catálogo con pedidos por WhatsApp', 'Cobros con Mercado Pago', 'Panel para facturar'] },
  { kind: 'template', layout: 'statement', theme: 'light', eyebrow: 'Sin vueltas', title: 'La IA prepara, vos decidís', body: 'Cargás tus productos una vez y el panel arma la web, el catálogo y las respuestas.' },
  { kind: 'template', layout: 'cta', title: 'Escribinos y la armamos juntos', footer: 'iagestion.com.ar' },
];

const browserAvailable = (await resolveHeadlessBrowser(process.env.REMOTION_BROWSER_EXECUTABLE ?? null, process.cwd())) !== null;

describe.skipIf(!browserAvailable)('social pieces rendered for real', () => {
  it('renders an Instagram carousel to 1080×1350 JPGs', async () => {
    const piece = await createSocialPiece(deps, store, { brand: brandId, format: 'instagram-carousel', title: 'Carrusel real', content: { slides: SLIDES, caption: 'Prueba' } });

    const rendered = await renderSocialPieceById(deps, store, piece.id);

    expect(rendered.files).toHaveLength(4);
    for (const file of rendered.files) {
      const bytes = await readFile(join(store.mediaRoot, file));
      expect([...bytes.subarray(0, 3)]).toEqual(JPEG_MAGIC);
      expect(bytes.readUInt16BE(bytes.indexOf(Buffer.from([0xff, 0xc0])) + 5)).toBe(1350);
    }
  }, 120_000);

  it('renders a LinkedIn image under 300 KB and a LinkedIn document as a PDF', async () => {
    const image = await createSocialPiece(deps, store, { brand: brandId, format: 'linkedin-image', title: 'Imagen real', content: { slides: [SLIDES[0]] } });
    const imageFile = (await renderSocialPieceById(deps, store, image.id)).files[0] ?? '';
    expect((await stat(join(store.mediaRoot, imageFile))).size).toBeLessThanOrEqual(300 * 1024);

    const document = await createSocialPiece(deps, store, { brand: brandId, format: 'linkedin-document', title: 'Documento real', content: { slides: SLIDES } });
    const files = (await renderSocialPieceById(deps, store, document.id)).files;
    const pdf = await readFile(join(store.mediaRoot, files[0] ?? ''));
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/gu)).toHaveLength(4);
  }, 120_000);

  it('keeps an uploaded design as a full-bleed slide next to a template slide', async () => {
    const designPath = join(root, 'diseño.png');
    await promisify(execFile)(process.env.FFMPEG_PATH ?? 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xE4572E:s=1080x1350', '-frames:v', '1', designPath]);
    const { source } = await saveSocialImage(deps, store, { name: 'diseño.png', contentLength: (await stat(designPath)).size, body: createReadStream(designPath) });

    const piece = await createSocialPiece(deps, store, {
      brand: brandId,
      format: 'instagram-carousel',
      title: 'Carrusel con diseño propio',
      content: { slides: [{ kind: 'image', source }, SLIDES[3]] },
    });
    const files = (await renderSocialPieceById(deps, store, piece.id)).files;

    const { stdout } = await promisify(execFile)(process.env.FFMPEG_PATH ?? 'ffmpeg', ['-loglevel', 'error', '-i', join(store.mediaRoot, files[0] ?? ''), '-vf', 'crop=1:1:540:675', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
    const [red = 0, green = 0, blue = 0] = [...Buffer.from(stdout, 'latin1')];
    expect(Math.abs(red - 0xe4) + Math.abs(green - 0x57) + Math.abs(blue - 0x2e)).toBeLessThan(40);
    expect(files).toHaveLength(2);
  }, 120_000);
});
