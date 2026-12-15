import { z } from 'zod';

const Text = z.string().trim().min(1);

export const WORLD3D_SETS = ['cafe', 'store', 'office', 'studio'] as const;
export const WORLD3D_SHOTS = ['dolly-in', 'orbit', 'over-shoulder', 'hero-object', 'crane-down', 'hand-off', 'plug-in'] as const;
export const WORLD3D_POWER = ['off', 'turn-on'] as const;
export const WORLD3D_OBJECTS = ['tv', 'phone', 'laptop', 'tablet', 'chalkboard', 'screen-wall'] as const;
export const WORLD3D_ACTIONS = ['wait', 'look-phone', 'turn', 'celebrate'] as const;
export const WORLD3D_FOODS = ['coffee', 'croissant', 'toast', 'salad', 'milanesa', 'cake', 'juice', 'pizza', 'burger', 'pasta'] as const;
export const WORLD3D_TONES = ['gold', 'brown', 'purple', 'green', 'blue', 'red', 'brand'] as const;

const Food = z.enum(WORLD3D_FOODS).describe('Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta)');

const Row = z.strictObject({ text: Text, detail: Text.optional(), icon: Food.optional() });

const MenuPage = z.strictObject({
  name: Text.describe('Header of the page, for example Desayuno'),
  hours: Text.describe('Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock').optional(),
  tone: z.enum(WORLD3D_TONES).optional(),
  feature: Food.describe('Big illustration of the featured dish beside the list; defaults to the first line').optional(),
  rows: z.array(Row).min(1).max(4).describe('Product and price lines'),
});

const MenuScreen = z.strictObject({
  kind: z.literal('menu'),
  pages: z.array(MenuPage).min(1).max(4).describe('Pages shown in order; each next page slides in when the clock reaches its start hour'),
  clock: z.boolean().describe('Show the clock chip that ticks to the start hour of each page. Default true when there are several pages').optional(),
});

const ScheduleScreen = z.strictObject({
  kind: z.literal('schedule'),
  title: Text.optional(),
  subtitle: Text.optional(),
  blocks: z.array(z.strictObject({ name: Text, hours: Text.describe('Written like "07 a 12 h"'), tone: z.enum(WORLD3D_TONES).optional() })).min(1).max(5),
  toggle: Text.describe('Label of the switch that turns on at the end, for example Repetir todos los días').optional(),
});

const PromoScreen = z.strictObject({
  kind: z.literal('promo'),
  headline: Text,
  detail: Text.optional(),
  badge: Text.describe('Seal on the corner, one or two short words, for example 2x1 or Promo IA').optional(),
  tone: z.enum(WORLD3D_TONES).optional(),
  icon: Food.optional(),
});

const AiPromoScreen = z.strictObject({
  kind: z.literal('ai-promo'),
  prompt: Text.describe('What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda"'),
  headline: Text.describe('Headline of the promo the AI creates'),
  detail: Text.optional(),
  badge: Text.optional(),
  tone: z.enum(WORLD3D_TONES).optional(),
  icon: Food.optional(),
});

const ListScreen = z.strictObject({
  kind: z.literal('list'),
  title: Text,
  items: z.array(z.strictObject({ text: Text, status: z.enum(['ok', 'off', 'pending']).optional() })).min(1).max(6),
});

const ChalkScreen = z.strictObject({
  kind: z.literal('chalk'),
  rows: z.array(Row).min(1).max(5),
  erase: z.boolean().describe('An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry').optional(),
});

const ChatScreen = z.strictObject({
  kind: z.literal('chat'),
  title: Text.describe('Name of the group, for example Franquiciados'),
  subtitle: Text.describe('Line under the name, for example 30 participantes').optional(),
  messages: z.array(z.strictObject({ name: Text, text: Text })).min(2).max(6).describe('Messages that pile up faster and faster'),
  unread: Text.describe('Unread counter that climbs on the corner, for example ×29').optional(),
});
const PublishScreen = z.strictObject({
  kind: z.literal('publish'),
  headline: Text.describe('Headline of the promo being published'),
  detail: Text.optional(),
  badge: Text.optional(),
  tone: z.enum(WORLD3D_TONES).optional(),
  icon: Food.optional(),
  button: Text.describe('Label of the button that is pressed, for example Publicar en 30 locales'),
  done: Text.describe('Confirmation after the press, for example Publicada en 30 locales').optional(),
});
const OffScreen = z.strictObject({ kind: z.literal('off') });
export const World3dScreenSchema = z.discriminatedUnion('kind', [MenuScreen, ScheduleScreen, PromoScreen, AiPromoScreen, ListScreen, ChalkScreen, ChatScreen, PublishScreen, OffScreen]);

export const World3dObjectSchema = z.strictObject({
  kind: z.enum(WORLD3D_OBJECTS).describe('tv (wall-mounted screen), phone, laptop and tablet (on the counter or in the hand of the camera), chalkboard (a hand-written board, the pain before), screen-wall (a wall of 3 x 2 screens that change together)'),
  screen: World3dScreenSchema.describe('What its screen shows; a chalkboard only takes chalk').optional(),
  power: z.enum(WORLD3D_POWER).describe('off (a dusty switched-off screen that never turns on) or turn-on (starts switched off and lights up halfway through the scene). Omit it and the screen is on').optional(),
  cells: z.array(World3dScreenSchema).min(2).max(6).describe('Only on a screen-wall: what each of its six screens shows on its own (a promo each, or off), so they look different; when a phone or laptop of the scene publishes, every screen switches to the wall\'s `screen`').optional(),
  plug: z.boolean().describe('Only on a tv: the Easy Pro player is plugged into its HDMI port, marked in red, and the tv turns on. Use it with shot plug-in').optional(),
});

export const World3dPeopleSchema = z.strictObject({
  count: z.number().int().min(1).max(6),
  action: z.enum(WORLD3D_ACTIONS).describe('wait (they stand looking at the main object, breathing and swaying), look-phone (one of them checks the phone until the screen changes), turn (one turns the head as if asking), celebrate (they raise their arms when the screen changes)'),
});

export const world3dFields = {
  set: z.enum(WORLD3D_SETS).describe('Where the scene happens: cafe (counter, pendant lamps, wooden floor), store (shelves and a checkout), office (desks and a glass wall), studio (a clean podium with soft light, for a hero object)'),
  shot: z.enum(WORLD3D_SHOTS).describe('Camera move of the scene: dolly-in (slow push toward the main object), orbit (slow turn around it), over-shoulder (behind the people, looking at the object), hero-object (the object floats in front of the camera and turns to face it), crane-down (comes down from above to the object), hand-off (starts on the phone, tablet or laptop held up to the camera and, when the AI or the owner publishes, travels to the second object, a tv or screen-wall that receives the promo), plug-in (starts behind the tv on the HDMI port while the Easy Pro is plugged in and turns to the front as the tv lights up)'),
  objects: z.array(World3dObjectSchema).min(1).max(3).describe('The first object is the main one the camera looks at'),
  people: World3dPeopleSchema.describe('People in the set; omit for a scene with no people').optional(),
};
