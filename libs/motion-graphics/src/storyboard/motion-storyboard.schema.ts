import { VoiceDirectionSchema } from '@video-maker/timeline-core';
import { z } from 'zod';

import { ImageBoxListSchema } from './image-box';
import { StoryboardLookSchema } from './look.schema';
import { hasWorld3dContent, world3dFields } from './world3d.schema';

export const ICON_NAMES = [
  'alert',
  'bell',
  'box',
  'cable',
  'calendar',
  'chart',
  'check',
  'clock',
  'cloud',
  'dollar',
  'image',
  'lock',
  'message',
  'monitor-off',
  'phone',
  'pin',
  'play',
  'plug',
  'router',
  'shield',
  'signal',
  'sparkles',
  'sun',
  'trending-up',
  'tv',
  'usb',
  'users',
  'wifi',
  'wifi-off',
  'x',
  'zap',
] as const;

export const ACCENT_COLORS = ['brand', 'highlight'] as const;
export type AccentColor = (typeof ACCENT_COLORS)[number];

export const ANIMATION_NAMES = ['delivery', 'payment', 'orders', 'secure-cloud', 'domain', 'publish', 'old-screen', 'hdmi-plug', 'ai-design', 'screen-wall', 'group-chat', 'campaign-publish', 'screen-monitor', 'store-map', 'chalk-menu', 'menu-board', 'day-schedule', 'ai-menu-promo'] as const;
export const ANIMATION_ITEM_TONES = ['red', 'dark', 'green', 'paper', 'purple', 'blue', 'gold', 'stripes', 'brown'] as const;

const Text = z.string().trim().min(1);
const Cue = Text.describe('Prefix of a word spoken in this scene voice line; the element appears when the voice says it');
const Icon = z.enum(ICON_NAMES);
const Tone = z.enum(['sky', 'teal', 'warm', 'zinc']);
const ImageRef = Text.describe('Project image path like images/photo.jpg, or brand asset like brand:counter-15');

const Accent = Text.describe('Words shown right AFTER the title (or tagline) in the accent gradient; never repeat words of the title');

const AccentColor = z.enum(ACCENT_COLORS).describe('Color of the accent words: brand (the brand gradient) or highlight (the brand highlight color, used for boxes and key words). Defaults to highlight when the brand defines one, otherwise brand');
const Headline = { title: Text, accent: Accent.optional(), accentColor: AccentColor.optional() };

const PromoScreen = z.strictObject({ type: z.literal('promo'), kicker: Text.optional(), big: Text, small: Text.optional(), tone: Tone.optional() });
const ListScreen = z.strictObject({
  type: z.literal('list'),
  title: Text,
  sub: Text.optional(),
  items: z.array(Text).min(1).max(5),
  select: z.number().int().nonnegative().optional(),
  field: Text.optional(),
  button: Text.optional(),
});
const UrlScreen = z.strictObject({ type: z.literal('url'), url: Text, toggle: Text.optional() });
const StatusScreen = z.strictObject({ type: z.literal('status'), title: Text, status: Text, ok: z.boolean().optional() });
const BootScreen = z.strictObject({ type: z.literal('boot') });
const OffScreen = z.strictObject({ type: z.literal('off'), text: Text.optional() });
const ImageScreen = z.strictObject({
  type: z.literal('image'),
  src: ImageRef,
  scroll: z.boolean().describe('Scroll the capture from its top to its bottom during the scene; use a full-page capture').optional(),
});

export const ScreenSchema = z.discriminatedUnion('type', [PromoScreen, ListScreen, UrlScreen, StatusScreen, BootScreen, OffScreen, ImageScreen]);
const ScreenState = z.strictObject({ screen: ScreenSchema, cue: Cue.optional() });
const ScreenStates = z.array(ScreenState).min(1).max(4);

const VisualImage = z.strictObject({ kind: z.literal('image'), src: ImageRef });
const VisualDevice = z.strictObject({ kind: z.literal('device'), device: Text, states: ScreenStates.optional() });
const VisualPhone = z.strictObject({ kind: z.literal('phone'), states: ScreenStates });
const VisualTablet = z.strictObject({ kind: z.literal('tablet'), states: ScreenStates });
const VisualTv = z.strictObject({ kind: z.literal('tv'), states: ScreenStates });
const VisualIcon = z.strictObject({ kind: z.literal('icon'), icon: Icon });
const VisualCountdown = z.strictObject({ kind: z.literal('countdown'), seconds: z.number().int().min(2).max(30), cue: Cue.optional(), icon: Icon.optional() });
const VisualDevices = z.strictObject({
  kind: z.literal('devices'),
  images: z.tuple([ImageRef, ImageRef, ImageRef]).describe('Full-page captures of the same site for [desktop monitor, tablet, phone]'),
  scroll: z.boolean().describe('Scroll each capture inside its frame during the scene').optional(),
});
const AnimationLabels = z
  .strictObject({
    kicker: Text.optional(),
    headline: Text.optional(),
    detail: Text.optional(),
    offText: Text.optional(),
    prompt: Text.optional(),
    sticker: Text.optional(),
  })
  .describe('Texts of the screen-wall to store-map animations: group-chat headline is the group name and sticker the counter (×29); campaign-publish kicker is the panel title, headline and detail the promo card, prompt the publish button and sticker the text after the click; screen-monitor headline is the list title, kicker the thumbnail text, sticker the status badge and detail the closing pill; store-map headline is the final badge. Texts of old-screen, hdmi-plug and ai-design: kicker, headline and detail of the promo shown on the screen, offText of the switched-off screen (old-screen), prompt typed to the AI and sticker (ai-design). Omitted texts keep the default ice-cream promo, so set them for any other business');
const AnimationItem = z
  .strictObject({
    text: Text,
    detail: Text.optional(),
    tone: z.enum(ANIMATION_ITEM_TONES).describe('screen-wall: look of the screen tile (dark is a switched-off screen, stripes a screen without signal, paper a hand-made sign); menu-board, day-schedule and ai-menu-promo: color of the menu header').optional(),
    rows: z.array(z.strictObject({ text: Text, detail: Text.optional() })).min(1).max(4).describe('menu-board and ai-menu-promo: lines of that menu (product and price)').optional(),
  })
  .describe('One element of the animation: a screen tile (screen-wall), a chat message (group-chat: with detail it is a message received from that author, without detail a message sent by the brand), a store chip (campaign-publish) or a monitored store with what it is playing (screen-monitor)');
const VisualAnimation = z.strictObject({
  kind: z.literal('animation'),
  name: z.enum(ANIMATION_NAMES).describe('Animated illustration: delivery (a van reaching the store pin), payment (a payment landing in the account), orders (cards moving across status columns), secure-cloud (a padlock closing on a cloud), domain (an address typed in a browser bar), publish (a draft switching to published), old-screen (an unused dusty tv or monitor that powers on showing a promo), hdmi-plug (the back of a screen in perspective with the HDMI port marked in red, the player plugs in and the screen turns around switched on), ai-design (a prompt typed to the AI and a screen in perspective where a full promo design paints itself layer by layer), screen-wall (a flat 3x3 wall of store screens, each one showing something different and wrong), group-chat (a flat phone with a group chat where the same question repeats and a red counter climbs), campaign-publish (a flat laptop with the campaign panel: the promo card, the store chips and a cursor that clicks the publish button), screen-monitor (a flat list of stores with what each screen plays and a check per store) , store-map (a city map in perspective whose store pins turn green one by one and a final badge), chalk-menu (a chalkboard menu being erased and rewritten by hand while a queue of customers waits; items are the chalk lines, labels.kicker the clock, labels.headline what gets rewritten), menu-board (a tv with stand showing the menu that changes by itself when the clock reaches each menu start hour; items are the menus with detail "07 a 12 h" and rows), day-schedule (a phone with the day schedule: each menu block fills its hours and the repeat-every-day switch turns on; items are the menus, labels headline/detail/prompt the app title, screen and switch) or ai-menu-promo (a phone where a prompt is typed to the AI, Generar is pressed and the generated menu appears with its AI badge and a scheduled pill; labels kicker, prompt, detail button, sticker badge, headline scheduled pill; items[0] the menu)'),
  cue: Cue.optional(),
  labels: AnimationLabels.optional(),
  items: z.array(AnimationItem).min(1).max(9).describe('Elements of screen-wall (up to 9 tiles), group-chat (messages in order), campaign-publish (store chips), screen-monitor (store rows), chalk-menu (chalk lines), menu-board and day-schedule (menus in order) and ai-menu-promo (the generated menu)').optional(),
  motif: ImageRef.describe('ai-design only: image painted on the design instead of the default ice cream (product photo, logo with transparency)').optional(),
});
export const OBJECT3D_SHAPES = ['card', 'box', 'phone', 'screen', 'coin'] as const;
export const OBJECT3D_MOTIONS = ['turntable', 'float', 'reveal'] as const;
const VisualObject3d = z.strictObject({
  kind: z.literal('object3d'),
  shape: z.enum(OBJECT3D_SHAPES).describe('Real 3D object drawn with lights and shadows: card (thick rounded card, the image on its face: a product, a photo, a promo), box (a package with the image on its faces), phone (a smartphone with the image on its screen), screen (a monitor or tv with the image on its screen), coin (a thick disc with the image, usually the logo, on both faces)'),
  image: ImageRef.describe('Image on the object face or screen; omit it to use the brand logo').optional(),
  motion: z.enum(OBJECT3D_MOTIONS).describe('turntable (keeps turning), float (hovers with a soft sway, the default), reveal (turns from its back to its face on the cue)').optional(),
  cue: Cue.optional(),
});
const VisualTimer = z.strictObject({ kind: z.literal('timer'), labels: z.array(Text).min(2).max(6), caption: Text.optional(), cue: Cue.optional() });

export const VisualSchema = z.discriminatedUnion('kind', [VisualImage, VisualDevice, VisualPhone, VisualTablet, VisualTv, VisualIcon, VisualCountdown, VisualTimer, VisualDevices, VisualAnimation, VisualObject3d]);

const Chip = z.strictObject({ text: Text, icon: Icon.optional(), tone: z.enum(['ok', 'no', 'warn']).optional(), cue: Cue.optional() });

const Backdrop = z
  .strictObject({
    image: ImageRef.describe('Photo or screen of the product'),
    frame: z.enum(['photo', 'phone', 'browser']).describe('How it is framed; default photo').optional(),
  })
  .describe('Large image that rises from the bottom edge and fills the lower half of the frame, under the text')
  .optional();
const HookProps = z.strictObject({
  lines: z.array(z.strictObject({ ...Headline, cue: Cue.optional() })).min(1).max(2),
  screen: z.strictObject({ kicker: Text.optional(), text: Text, stamp: Text.optional(), offCue: Cue.optional(), stampCue: Cue.optional() }).optional(),
  backdrop: Backdrop,
});
const ProblemProps = z.strictObject({ kicker: Text.optional(), items: z.array(z.strictObject({ icon: Icon, label: Text, cue: Cue.optional() })).min(2).max(4), strike: z.boolean() });
const BrandRevealProps = z.strictObject({ tagline: Text.optional(), accent: Accent.optional(), accentColor: AccentColor.optional(), chips: z.array(Text).max(3).optional(), backdrop: Backdrop });
const World3dProps = z.strictObject({ ...Headline, ...world3dFields }).refine(hasWorld3dContent, { message: 'A world3d scene takes either objects or stations, not both', path: ['objects'] });
const FeatureProps = z.strictObject({ ...Headline, kicker: Text.optional(), text: Text.optional(), bullets: z.array(Chip).max(5), visual: VisualSchema.optional() });
const RemoteUpdateProps = z.strictObject({
  ...Headline,
  campaign: z.strictObject({ name: Text, meta: Text.optional(), badge: Text }),
  publishCue: Cue.optional(),
  screens: z.array(z.strictObject({ label: Text, before: Text, after: Text, kicker: Text.optional() })).min(1).max(3),
});
const ScheduleProps = z.strictObject({
  ...Headline,
  axis: z.strictObject({ from: z.number().int().min(0).max(23), to: z.number().int().min(1).max(24) }),
  days: z.strictObject({ on: z.array(Text).max(7), highlight: z.array(Text).max(7).optional(), cue: Cue.optional() }).optional(),
  blocks: z.array(z.strictObject({ label: Text, start: z.number().min(0).max(24), end: z.number().min(0).max(24), row: z.union([z.literal(0), z.literal(1)]).optional(), tone: Tone.optional(), cue: Cue.optional() })).min(1).max(6),
  tags: z.array(z.strictObject({ text: Text, cue: Cue.optional() })).max(3).optional(),
});
const DashboardProps = z.strictObject({
  ...Headline,
  rows: z.array(z.strictObject({ name: Text, place: Text, now: Text })).min(1).max(5),
  stat: z.strictObject({ label: Text, value: z.number().int().nonnegative(), total: z.number().int().positive().optional(), cue: Cue.optional() }),
  alert: z.strictObject({ row: z.number().int().nonnegative(), title: Text, detail: Text, cue: Cue.optional() }).optional(),
});
const AiGenerateProps = z.strictObject({
  ...Headline,
  label: Text.optional(),
  prompt: Text,
  result: z.union([z.strictObject({ image: ImageRef }), z.strictObject({ kicker: Text.optional(), big: Text, small: Text.optional(), tone: Tone.optional() })]),
  badge: Text.optional(),
  resultCue: Cue.optional(),
});
const ContextProps = z.strictObject({ ...Headline, chips: z.array(Chip).min(1).max(4), radar: z.strictObject({ label: Text, pins: z.number().int().min(0).max(6), cue: Cue.optional() }).optional() });
const SuggestionProps = z.strictObject({ label: Text, text: Text, accent: Text.describe('Words of `text` to highlight in the accent gradient').optional(), action: Text, done: Text, actionCue: Cue.optional() });
const ProductProps = z.strictObject({
  kicker: Text.optional(),
  name: Text,
  accent: Accent.optional(),
  text: Text,
  specs: z.array(Text).max(4).optional(),
  visual: VisualSchema,
  textCue: Cue.optional(),
});
const GalleryProps = z.strictObject({ images: z.array(ImageRef).min(2).max(4), caption: Text.optional() });
const StepProps = z.strictObject({ n: z.number().int().positive().optional(), label: Text, ...Headline, text: Text.optional(), chips: z.array(Chip).max(4).optional(), visual: VisualSchema.optional() });
const ConnectionsProps = z.strictObject({
  ...Headline,
  device: Text.describe('Device id from the brand manifest'),
  links: z.array(z.strictObject({ to: z.enum(['tv', 'router', 'power', 'phone']), label: Text, cue: Cue.optional() })).min(1).max(3),
  tv: ScreenStates.optional(),
});
const DoDontProps = z.strictObject({ ...Headline, bad: z.strictObject({ title: Text, items: z.array(Text).min(1).max(3), cue: Cue.optional() }), good: z.strictObject({ title: Text, items: z.array(Text).min(1).max(3), cue: Cue.optional() }) });
const CtaProps = z.strictObject({ tagline: Text.optional(), accent: Accent.optional(), accentColor: AccentColor.optional(), button: Text, url: Text.optional(), buttonCue: Cue.optional(), backdrop: Backdrop });

const Unit = z.number().min(0).max(1);
const UnitSize = z.number().gt(0).max(1);

export const WALKTHROUGH_ACTIONS = ['move', 'click', 'type', 'highlight', 'callout', 'zoom'] as const;
const TEXT_ACTIONS: ReadonlySet<string> = new Set(['type', 'callout']);
const BOX_ACTIONS: ReadonlySet<string> = new Set(['type', 'highlight', 'zoom']);
const OVERFLOW_TOLERANCE = 1e-6;

const WalkthroughStep = z
  .strictObject({
    action: z.enum(WALKTHROUGH_ACTIONS).describe('move: cursor travels to x,y. click: cursor clicks at x,y. type: text is typed inside the field box. highlight: outlines the box. callout: speech bubble with text anchored at x,y. zoom: magnifies the region and returns'),
    box: Text.describe('Name of a measured box of the capture (see boxes). Use it instead of x,y,w,h whenever the brief gives the box: move, click and callout go to its center, type, highlight and zoom cover it').optional(),
    x: Unit.describe('Horizontal position over the capture, 0 = left edge, 1 = right edge. For boxes (type, highlight, zoom) it is the left edge of the box. Omit when box is set').optional(),
    y: Unit.describe('Vertical position over the capture, 0 = top edge, 1 = bottom edge. For boxes it is the top edge of the box. Omit when box is set').optional(),
    w: UnitSize.describe('Box width as a fraction of the capture width (type, highlight, zoom)').optional(),
    h: UnitSize.describe('Box height as a fraction of the capture height (type, highlight, zoom)').optional(),
    text: Text.describe('Required for type (the text typed) and callout (the bubble text)').optional(),
    cue: Cue.optional(),
    at: z.number().nonnegative().describe('Seconds from the scene start when the step happens; used only when there is no cue').optional(),
  })
  .superRefine((step, ctx) => {
    if (TEXT_ACTIONS.has(step.action) && step.text === undefined) ctx.addIssue({ code: 'custom', path: ['text'], message: `text is required when action is "${step.action}"` });
    if (step.box !== undefined) {
      if (step.x !== undefined || step.y !== undefined || step.w !== undefined || step.h !== undefined) ctx.addIssue({ code: 'custom', path: ['box'], message: 'a step uses either box or x,y,w,h, not both' });
      return;
    }
    if (step.x === undefined || step.y === undefined) ctx.addIssue({ code: 'custom', path: ['x'], message: 'x and y are required unless box is set' });
    if ((step.w !== undefined || step.h !== undefined) && !BOX_ACTIONS.has(step.action)) ctx.addIssue({ code: 'custom', path: ['w'], message: `w and h only apply to type, highlight and zoom, not "${step.action}"` });
    if (step.x !== undefined && step.w !== undefined && step.x + step.w > 1 + OVERFLOW_TOLERANCE) ctx.addIssue({ code: 'custom', path: ['w'], message: `box leaves the capture: x + w = ${step.x + step.w} must be at most 1` });
    if (step.y !== undefined && step.h !== undefined && step.y + step.h > 1 + OVERFLOW_TOLERANCE) ctx.addIssue({ code: 'custom', path: ['h'], message: `box leaves the capture: y + h = ${step.y + step.h} must be at most 1` });
  });

const UiWalkthroughProps = z
  .strictObject({
    title: Text.optional(),
    note: Text.describe('Small line under the title, for a condition or a clarification; only with title').optional(),
    accent: Accent.optional(),
    accentColor: AccentColor.optional(),
    image: ImageRef.describe('Capture of the interface: project image path or brand asset. All step coordinates are fractions of this image'),
    frame: z.enum(['browser', 'phone', 'none']).describe('Frame around the capture; default browser').optional(),
    url: Text.describe('Address shown in the browser bar; only with frame browser').optional(),
    boxes: ImageBoxListSchema.describe('Measured boxes of the capture, copied from the brief image; steps point at them by name with box').optional(),
    autoZoom: z.boolean().describe('The studio camera follows the steps (zooms into each one and pans between them) when the scene has no zoom step; set false to keep the full capture in view').optional(),
    swaps: z
      .array(z.strictObject({ image: ImageRef, cue: Cue }))
      .max(3)
      .describe('Other captures of the same size that replace the first one, each on its spoken word')
      .optional(),
    steps: z.array(WalkthroughStep).max(8).describe('What the pointer does over the capture, in order; only a scene with swaps may leave it empty'),
  })
  .refine((props) => props.steps.length > 0 || props.swaps !== undefined, { message: 'A walkthrough without swaps needs at least one step', path: ['steps'] });

export const SCENE_EXITS = ['blur-up', 'slide-left', 'scale-down', 'wipe', 'iris', 'drop', 'fold', 'push-back', 'tumble', 'whip', 'zoom-through'] as const;
export const SceneExitSchema = z.enum(SCENE_EXITS);

export const FLAT_TITLE_STYLES = ['split-chars', 'split-words', 'split-lines', 'mask-up', 'scramble'] as const;
export const TITLE_STYLES = [...FLAT_TITLE_STYLES, 'flip-words', 'depth-chars'] as const;
export const SCENE_CAMERAS = ['orbit', 'dolly', 'still'] as const;
export const SCHEMA_TITLE_STYLES = [...TITLE_STYLES, 'banner'] as const;
export const SceneCameraSchema = z.enum(SCENE_CAMERAS);
export const TitleStyleSchema = z.enum(SCHEMA_TITLE_STYLES);

const sceneBase = {
  id: z.string().regex(/^[a-z][a-z0-9-]*$/u, 'kebab-case id'),
  chapter: Text.optional(),
  vo: Text.describe('Exact voice-over line for this scene, spoken in the target language'),
  minBars: z.number().positive().max(16).optional(),
  minSec: z.number().positive().max(60).describe('Minimum scene length in seconds, kept with or without beat sync and never cutting the voice; use it for scenes that carry several visual steps').optional(),
  anchor: z.union([z.literal('drop'), z.number().nonnegative()]).optional(),
  direction: VoiceDirectionSchema.describe('How this voice-over line is delivered: pace, energy, pause after the line and words to stress. Omit it for the voice default').optional(),
  camera: SceneCameraSchema.describe('3D camera of the scene: orbit (slow turn around the content, text and visual on different depth planes), dolly (slow push in, no turn; the default for ui-walkthrough) or still (no camera move; the default for connections). Omit it and the studio picks it').optional(),
  titleStyle: TitleStyleSchema.describe('How the scene headline enters: by letter, word or line, rising out of a mask, scrambled, words flipping up in 3D (flip-words) letters flying in from the depth (depth-chars) or flat plates that wipe in, the title on a highlight plate and the accent on a white plate below (banner, never picked on its own). Omit it and the studio rotates it, never repeating the two previous scenes').optional(),
  exit: SceneExitSchema.describe('How the scene leaves the frame. Never repeat the exit of the previous scene; use wipe, iris or slide-left before a new chapter. fold turns the scene away like a page, push-back sends it into the depth, tumble tips it over backwards, whip throws it to the left with motion blur and the next scene comes in from the right the same way, zoom-through flies into the camera and the next scene grows out of the blur. Omit it and the studio rotates exits on its own; the last scene always fades out').optional(),
};

const scene = <K extends string, P extends z.ZodTypeAny>(kind: K, props: P) =>
  z.strictObject({ ...sceneBase, kind: z.literal(kind), props });

export const MotionSceneSchema = z.discriminatedUnion('kind', [
  scene('hook', HookProps),
  scene('problem', ProblemProps),
  scene('brand-reveal', BrandRevealProps),
  scene('feature', FeatureProps),
  scene('remote-update', RemoteUpdateProps),
  scene('schedule', ScheduleProps),
  scene('dashboard', DashboardProps),
  scene('ai-generate', AiGenerateProps),
  scene('context', ContextProps),
  scene('suggestion', SuggestionProps),
  scene('product', ProductProps),
  scene('gallery', GalleryProps),
  scene('step', StepProps),
  scene('connections', ConnectionsProps),
  scene('ui-walkthrough', UiWalkthroughProps),
  scene('do-dont', DoDontProps),
  scene('cta', CtaProps),
  scene('world3d', World3dProps),
]);

export const SCENE_KINDS = MotionSceneSchema.options.map((option) => option.shape.kind.value);

export const MotionStoryboardSchema = z
  .strictObject({
    version: z.literal(1),
    title: Text,
    brand: z.string().regex(/^[a-z][a-z0-9-]*$/u),
    format: z.enum(['16:9', '9:16']),
    beatSync: z.boolean(),
    music: z
      .strictObject({
        track: Text,
        volume: z.number().min(0.05).max(1).describe('Legacy music level; the real level is calibrated automatically (about -27 LUFS without voice, 14.5 dB lower under the voice) and this value does not change it').optional(),
        mode: z.enum(['bed', 'segments']).describe('bed (default): the music runs under the voice, ducked while it speaks. segments: the music plays full in the intro, the outro and the voice-free gaps of 2 s or more, with 0.6 s fades, and drops to a very low floor while the voice speaks').optional(),
        floorDb: z.number().min(-60).max(-6).describe('Only with mode segments: dB below the full music level while the voice speaks; default -30').optional(),
      })
      .nullable(),
    voice: z.strictObject({ id: Text, lengthScale: z.number().min(0.7).max(1.4) }).optional(),
    depth: z.boolean().describe('3D staging (depth planes, camera moves, 3D entrances and exits). On by default; false gives a flat video').optional(),
    look: StoryboardLookSchema.describe('Optional presentation of the whole video; without it the video looks as always').optional(),
    scenes: z.array(MotionSceneSchema).min(2).max(16),
  })
  .superRefine((storyboard, ctx) => {
    const seen = new Set<string>();
    storyboard.scenes.forEach((s, index) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', path: ['scenes', index, 'id'], message: `duplicated scene id "${s.id}"` });
      seen.add(s.id);
      const voice = s.vo.toLowerCase();
      (s.direction?.emphasis ?? []).forEach((word, wordIndex) => {
        if (!voice.includes(word.toLowerCase())) ctx.addIssue({ code: 'custom', path: ['scenes', index, 'direction', 'emphasis', wordIndex], message: `emphasis "${word}" is not in the vo of scene "${s.id}"` });
      });
    });
  });

export type MotionScreen = z.infer<typeof ScreenSchema>;
export type MotionVisual = z.infer<typeof VisualSchema>;
export type WalkthroughStepSpec = z.infer<typeof WalkthroughStep>;
export type MotionChip = z.infer<typeof Chip>;
export type MotionStoryboardScene = z.infer<typeof MotionSceneSchema>;
export type MotionSceneKind = MotionStoryboardScene['kind'];
export type MotionStoryboard = z.infer<typeof MotionStoryboardSchema>;
export type SceneOf<K extends MotionSceneKind> = Extract<MotionStoryboardScene, { kind: K }>;
export type IconName = (typeof ICON_NAMES)[number];
export type AnimationName = (typeof ANIMATION_NAMES)[number];
export type AnimationItemTone = (typeof ANIMATION_ITEM_TONES)[number];
