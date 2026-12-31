import { activeDeviceIds, brandImageCaption } from '../brand/brand-manifest';
import type { BrandManifest } from '../brand/brand-manifest';
import { motionStoryboardJsonSchema } from '../storyboard/parse-motion-storyboard';
import { SCENE_KINDS } from '../storyboard/motion-storyboard.schema';
import type { MotionSceneKind } from '../storyboard/motion-storyboard.schema';
import { briefImageRef } from './motion-brief';
import type { MotionBrief } from './motion-brief';
import { SCENE_GUIDE } from './scene-guide';
import { toAgentJsonSchema } from './to-agent-json-schema';

export interface AutoStoryboardRequest {
  systemPrompt: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
}

const MIN_SCENES = 6;
const MAX_SCENES = 12;

const MIN_GALLERY_IMAGES = 2;

function availableImageCount(brief: MotionBrief, brand: BrandManifest): number {
  return brief.images.length + Object.keys(brand.images).length;
}

const WORLD3D_VIDEO_KINDS: readonly MotionSceneKind[] = ['world3d', 'brand-reveal', 'cta'];

function offeredSceneKinds(brief: MotionBrief, brand: BrandManifest, videoMode: StoryboardVideoMode): readonly MotionSceneKind[] {
  if (videoMode === '3d') return WORLD3D_VIDEO_KINDS;
  const hasDevices = activeDeviceIds(brand).length > 0;
  const hasGalleryImages = availableImageCount(brief, brand) >= MIN_GALLERY_IMAGES;
  return SCENE_KINDS.filter((kind) => kind !== 'world3d' && (kind !== 'connections' || hasDevices) && (kind !== 'gallery' || hasGalleryImages) && (kind !== 'ui-walkthrough' || brief.images.length > 0));
}

function sceneGuideLines(kinds: readonly MotionSceneKind[]): string {
  return kinds.map((kind) => `- ${kind}: ${SCENE_GUIDE[kind]}`).join('\n');
}

const WORLD3D_RULES = [
  'This is a 3D video: every scene except `brand-reveal` and `cta` is a `world3d` scene. Open with a `world3d` scene that shows the pain (for example a chalkboard being erased with people waiting), then `brand-reveal`, then the solution in `world3d` scenes, and close with `cta`.',
  '- Each `world3d` scene has one idea: pick the set where it happens, the object the camera looks at (first in `objects`) and its `screen` content taken from the script, and add `people` only when they tell something (waiting, checking the phone, celebrating).',
  '- Vary `shot` between consecutive scenes (dolly-in, orbit, over-shoulder, hero-object, crane-down); use hero-object for a phone or tablet the viewer has to read.',
  '- Screen texts are short and real: product names and prices only when the script gives them, menu hours written like "07 a 12 h".',
  '- Give every `world3d` scene `minSec` so its screen has time to play: 4.5 for a chalkboard, 5.5 for a menu that changes pages, 5 for a schedule, 4.5 for the rest. Every object carries a `screen`, except a chalkboard without text.',
  '- When the script says the AI creates a promo, show it: a `world3d` scene with `shot: "hand-off"`, first object a `phone` (or `laptop`) whose `screen` is `ai-promo` (the owner types the `prompt`, the AI builds the promo with `headline`, `detail` and a short `badge`) and second object a `tv` whose `screen` is `promo` with the same texts: the tv receives it when it is published.',
  '- When the script says the owner publishes or changes a promo from the phone or a panel (no AI), use `shot: "hand-off"` with a `phone` or `laptop` whose `screen` is `publish` (the promo, a `button` like "Publicar en 30 locales" that is pressed and a `done` confirmation) and a second object `tv` or `screen-wall` whose `screen` is `promo` with the same texts.',
  '- People appear in one scene at most, usually the first: seen from behind looking at the board or screen (`shot: "over-shoulder"`), one of them distracted with the phone (`look-phone`). After that the screens tell the story.',
  '- A tv that nobody uses takes `power: "off"`; to show that any tv or monitor with HDMI works, plug the Easy Pro: a `tv` with `plug: true` and `shot: "plug-in"`. A group chat that explodes with messages is a `phone` with a `chat` screen.',
  '- Each place is its own set: never show screens of different branches or rooms in one set. To show several screens in different places updating from the platform, use one scene with `stations` (2 to 4: the shop window, the counter, the checkout, another branch with `set: "branch"` and a `sign`), each with its `label`, the old content in `before` and the new piece in `screen`.',
  '- To show the pain of reprinting price cards, use a `poster` object (`poster.item` and every price in `poster.prices`). To show a shop window or wall covered with old paper signs, give the `poster` 4 to 12 `notes` instead (`title`, an optional `detail` and `worn`: `sun`, `corner` or `crossed`). To turn a chalkboard into a screen, give the chalkboard a `flip` screen, usually `prices` with the same lines. To change a price from the phone, use `shot: "hand-off"` with a `phone` whose `screen` is `price-edit` and a `tv` whose `screen` is `prices` with the same lines and the same `change`. To compare the old board with the screen, a `tv` with a `before-after` screen.',
  '- For chains and franchises: branches out of control are `stations` without `screen` (each keeps its wrong `before`); many different versions of the brand are a `screen-wall` with more than six `cells` (a large 4 x 5 wall); central monitoring is a `tablet` or `laptop` with a `list` screen with `total` and a `footer` about permissions; the whole country is a `map` object (`map.pins`, `map.label`).',
  '- For client records (an optician, a clinic): a `laptop` or `tablet` with a `ficha` screen (the client `title`, the prescription `rows` with `eye`, `sph`, `cyl` and `axis`, the `add` and up to three `fields`). To notify the client, a `ficha` with `filled: true`, a `status` that changes to ready and a WhatsApp `button`, plus a second object `phone` with a `chat` screen and `shot: "hand-off"`: the chat starts after the press.',
  '- For an optical shop, use its own sets: `optica` (the shop with frame displays), `optica-taller` (the lab bench) and `optica-gabinete` (the exam room), and its props, which the camera looks down at with `hero-object`: `receta` (a real prescription; `faded: true` is the old crumpled paper for the pain), `sobres` (work order envelopes piling up), `estuche` (the open case with a «Listo para retirar» tag and the client `name`) and `armazones` (a tray of `frames`). Never use a `poster` for a prescription. A sale or the till is a `computadora` whose `screen` is `pos` (`items` tapped into the ticket, a `payment` method and the `button` that charges), without `price` or `total` when the brand shows no prices.',
  '- For an online shop, a catalog or a website for a business (brand iagestion-webs), use its own sets: `webs-calle` (the shop street at night with the shutters down and a glowing window), `webs-mostrador` (the counter with kraft boxes), `webs-taller` (the desk where the web is built) and `webs-escenario` (a giant phone as a stage), and its props, which the camera looks down at with `hero-object`, `orbit` or `dolly-in`: `burbujas` (chat bubbles piling up, the pain of answering by chat), `carrito` (a cart that fills), `pedido` (an order card that arrives with a bell, never prices) and `paquetes` (boxes that pile up, `ready: true` for the amber checks). To show how easy it is to sell and get paid online: `pago` (an online checkout by `method` tarjeta, qr or transferencia that ends in Pago aprobado), `chat-pago` (the order and its pay link inside a WhatsApp chat, answered Pagado), `checkout` (Carrito, Pago and Envío lighting up in a row) and `editor-web` (a block dragged into the page in the platform editor and the Publicar button). To show the finished websites, from full-page captures given as project images: `sitio` (one phone scrolling a site), `vitrina` (2 to 4 phones with client sites) and `dispositivos` (one site on laptop, tablet and phone). To show the real panel or a website explaining a step, from captures given as project images: a `laptop`, `tablet`, `tv` or `computadora` with a `captura` screen (1 to 4 `shots`, each an `image` with an optional `focus` zoom box, a `tap` point and a short `label`), never redrawn by hand. Never prices. A phone with a `chat` or `list` screen also works on these sets.',
  '- For software, programming and AI agents: `set: "dev-desk"` (a monitor `tv` on the desk and a `laptop`) or `set: "dev-team"` (a `screen-wall` dashboard and a `laptop`). Screens: `code` (`file`, `language`, `lines` under 40 characters, the `highlight` line), `terminal` (`commands` with `run` and `output`, green lines with ✓), `agent` (the person `prompt` and 2 to 6 `steps` with a short `detail`, `done` like "PR #128 abierto"), `diff` (a pull request `title`, `number`, `lines` with `change` add or remove, a merge `button`) and `pipeline` (`stages` that turn green, `fail` for the red one). To show the agent shipping, `shot: "hand-off"` with a `laptop` whose `screen` is `agent` and a `screen-wall` whose `screen` is a green `pipeline` and whose `cells` mix `pipeline` with `fail`, `code` and `terminal`: after the agent finishes every cell turns green. Give these scenes `minSec` 6, and 8 with hand-off.',
  '- Menus and promos draw food illustrations from the item names; set `icon` or `feature` only when the words do not say the dish.',
  '- Titles are flat and short: `title` in white and `accent` with the key words, an accent in at most three scenes.',
].join('\n');

function systemPrompt(kinds: readonly MotionSceneKind[], videoMode: StoryboardVideoMode): string {
  return [
    'You are the storyboard director of a motion-graphics video maker. You turn a script, described photos and a brand kit into a storyboard made only of scenes from a fixed catalog.',
    'Hard rules:',
    '- Reply with ONLY a JSON object that matches the provided JSON schema. No prose, no markdown, no HTML.',
    '- The `vo` of every scene is the exact voice-over line, written in the language of the script. Split or rephrase the script so it sounds natural when spoken.',
    '- Write every number in `vo` as words (never digits). Say the brand with its spoken name and introduce it and keep talking after it, preferably "Esto es <spoken name>: …": the brand name is never the first words of a line, never its last words and never a line on its own, because the voice engine garbles it without context on both sides.',
    `- Use between ${MIN_SCENES} and ${MAX_SCENES} scenes. Start with a \`${videoMode === '3d' ? 'world3d' : 'hook'}\` and finish with a \`cta\`. Use \`brand-reveal\` once, with \`anchor: "drop"\` when the chosen music track has a drop.`,
    '- Variety: never put two scenes of the same `kind` in a row (they enter with the same animation). Leave `exit` out so the studio rotates how scenes leave; never set the same `exit` on two scenes in a row.',
    '- Every `cue` must be the beginning of a word that appears in the `vo` of the same scene: the element shows up when the voice says it.',
    '- Use only the images listed in the brief (as images/<file>) or the brand images (as brand:<key>), and only the devices and music tracks of the brand. Never invent files.',
    '- Direct the voice with the optional `direction` of a scene only where the line asks for it: `pace` slow for a claim to land or fast for a list, `energy` lively for the hook and the cta or calm for reassurance, `pauseAfterMs` (0-2000) for a breath before a reveal, `emphasis` with words that appear in that same `vo`. Most lines need none: leave `direction` out of neutral lines, and never give every scene the same direction.',
    '- Leave `music.mode` out (the music runs under the voice). Set it to `segments` only when the brief asks for the music to breathe: full in the intro, the outro and the silences between lines, and very low while the voice speaks.',
    '- Keep on-screen texts short, in the language of the script, and consistent with the voice.',
    '- Never invent a URL: leave `url` out so the brand url applies. Leave `voice` out: the brand voice applies. In `brand-reveal` and `cta` leave `tagline` and `accent` out to show the brand tagline; set them only for a different phrase.',
    ...(videoMode === '3d' ? [WORLD3D_RULES] : []),
    'Scene catalog (what each kind is for):',
    sceneGuideLines(kinds),
  ].join('\n');
}

function brandSection(brand: BrandManifest): string {
  const devices = activeDeviceIds(brand).map((id) => {
    const device = brand.devices[id];
    const spoken = device?.spokenName === undefined ? '' : `; in vo write it "${device.spokenName}"`;
    return `${id} (${device?.name}, ${device?.kind}${spoken})`;
  });
  const images = Object.keys(brand.images).map((key) => {
    const caption = brandImageCaption(brand, key);
    return caption === undefined ? `brand:${key}` : `brand:${key} (${caption})`;
  });
  const music = brand.music.map((track) => `${track.id} (${track.mood}, ${track.bpm} BPM${track.drop === undefined ? ', no drop' : `, drop at ${track.drop}s`}${track.videoTypes === undefined ? '' : `, for ${track.videoTypes.join('/')} videos`})`);
  return [
    'BRAND',
    `name: ${brand.name}`,
    `spoken name: ${brand.spokenName}`,
    ...(brand.url === undefined ? [] : [`url: ${brand.url}`]),
    `tagline: ${brand.tagline}${brand.taglineAccent === undefined ? '' : ` ${brand.taglineAccent}`}`,
    `devices: ${devices.length === 0 ? 'none' : devices.join('; ')}`,
    `brand images: ${images.length === 0 ? 'none' : images.join('; ')}`,
    `music tracks: ${music.length === 0 ? 'none' : music.join('; ')}`,
    `voice: ${brand.voice.id}`,
  ].join('\n');
}

function assetLimitsSection(brief: MotionBrief, brand: BrandManifest): string[] {
  const limits: string[] = [];
  if (activeDeviceIds(brand).length === 0) {
    limits.push('This brand has no devices: never use a `device` visual or the `connections` scene; show products with an `icon` visual or an image instead.');
  }
  if (availableImageCount(brief, brand) === 0) {
    limits.push('There are no images at all: never use an `image` visual or screen, and build every scene from text, icons and the other visuals.');
  }
  if (brand.music.length === 0) {
    limits.push('This brand has no music tracks: use `music: null` and never set an `anchor`.');
  }
  return limits.length === 0 ? [] : ['ASSET LIMITS', ...limits.map((limit) => `- ${limit}`)];
}

function boxLines(boxes: MotionBrief['images'][number]['boxes']): string[] {
  if (boxes === undefined || boxes.length === 0) return [];
  return [
    '  measured boxes (fractions of the image; in a ui-walkthrough step write `box: "<name>"` instead of x,y,w,h, and never estimate a position these boxes already give):',
    ...boxes.map((box) => `  * "${box.name}": x ${box.x}, y ${box.y}, w ${box.w}, h ${box.h}`),
  ];
}

function autoMusicInstruction(brief: MotionBrief, brand: BrandManifest, recentTracks: readonly string[]): string {
  const typed = brand.music.some((track) => track.videoTypes !== undefined);
  const fit = typed
    ? `choose a track made for this kind of video (${brief.format === '9:16' ? 'a 9:16 video is vertical' : 'product for a product or feature video, tutorial for a step-by-step walkthrough, institutional for a brand or company video'}) whose mood fits the script`
    : 'choose the track that fits the mood of the script';
  const recent = recentTracks.filter((id) => brand.music.some((track) => track.id === id));
  return recent.length === 0 ? fit : `${fit}; the last videos used ${recent.join(', ')}: pick a different one unless none other fits`;
}

function briefSection(brief: MotionBrief, brand: BrandManifest, recentTracks: readonly string[]): string {
  const silent = brief.music === null || (brief.music === 'auto' && brand.music.length === 0);
  const musicInstruction = silent
    ? 'no music (use music: null)'
    : brief.music === 'auto'
      ? autoMusicInstruction(brief, brand, recentTracks)
      : `use the track "${brief.music}"`;
  const images = brief.images.flatMap((image) => [`- ${briefImageRef(image.file)}: ${image.caption}`, ...boxLines(image.boxes)]);
  return [
    'BRIEF',
    ...(brief.title === undefined ? [] : [`title: ${brief.title}`]),
    ...(brief.goal === undefined ? [] : [`goal: ${brief.goal}`]),
    ...(brief.audience === undefined ? [] : [`audience: ${brief.audience}`]),
    `format: ${brief.format}`,
    `beat sync: ${brief.beatSync ? 'on' : 'off'}`,
    `music: ${musicInstruction}`,
    `images:${images.length === 0 ? ' none' : `\n${images.join('\n')}`}`,
  ].join('\n');
}

export type StoryboardVideoMode = 'motion' | '3d';

export interface AutoStoryboardOptions {
  readonly recentTracks?: readonly string[];
  readonly videoMode?: StoryboardVideoMode;
}

export function buildAutoStoryboardRequest(brief: MotionBrief, brand: BrandManifest, options: AutoStoryboardOptions = {}): AutoStoryboardRequest {
  return {
    systemPrompt: systemPrompt(offeredSceneKinds(brief, brand, options.videoMode ?? 'motion'), options.videoMode ?? 'motion'),
    userPrompt: [brandSection(brand), assetLimitsSection(brief, brand).join('\n'), briefSection(brief, brand, options.recentTracks ?? []), `SCRIPT\n${brief.script}`]
      .filter((section) => section !== '')
      .join('\n\n'),
    jsonSchema: toAgentJsonSchema(motionStoryboardJsonSchema()),
  };
}
