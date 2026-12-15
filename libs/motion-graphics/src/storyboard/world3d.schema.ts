import { z } from 'zod';

const Text = z.string().trim().min(1);

export const WORLD3D_SETS = ['cafe', 'store', 'office', 'studio', 'butcher', 'window', 'checkout', 'branch'] as const;
export const WORLD3D_SHOTS = ['dolly-in', 'orbit', 'over-shoulder', 'hero-object', 'crane-down', 'hand-off', 'plug-in'] as const;
export const WORLD3D_POWER = ['off', 'turn-on'] as const;
export const WORLD3D_OBJECTS = ['tv', 'phone', 'laptop', 'tablet', 'chalkboard', 'screen-wall', 'poster', 'map'] as const;
export const WORLD3D_ACTIONS = ['wait', 'look-phone', 'turn', 'celebrate'] as const;
export const WORLD3D_FOODS = ['coffee', 'croissant', 'toast', 'salad', 'milanesa', 'cake', 'juice', 'pizza', 'burger', 'pasta', 'icecream'] as const;
export const WORLD3D_TONES = ['gold', 'brown', 'purple', 'green', 'blue', 'red', 'brand'] as const;

const Food = z.enum(WORLD3D_FOODS).describe('Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado)');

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
  total: z.number().int().min(2).max(500).describe('Screens in the whole network: a pill on the header counts up to total/total en línea as the rows turn green').optional(),
  footer: Text.describe('Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local').optional(),
});

const ChalkScreen = z.strictObject({
  kind: z.literal('chalk'),
  title: Text.describe('Header written on top of the board, for example Precios').optional(),
  rows: z.array(Row).min(1).max(5),
  rewrite: Text.describe('What is chalked again on the clean board after the eraser, one or two characters, for example ¿?').optional(),
  erase: z.boolean().describe('An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry').optional(),
});

const ChatScreen = z.strictObject({
  kind: z.literal('chat'),
  title: Text.describe('Name of the group, for example Franquiciados'),
  subtitle: Text.describe('Line under the name, for example 30 participantes').optional(),
  messages: z.array(z.strictObject({ name: Text, text: Text })).min(2).max(6).describe('Messages that pile up faster and faster'),
  unread: Text.describe('Unread counter that climbs on the corner, for example ×29').optional(),
  large: z.boolean().describe('Bigger bubbles for a short conversation the viewer has to read, for example the message to one client').optional(),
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
const PriceRow = z.strictObject({ text: Text, detail: Text.describe('Price as written, for example $12.900') });
const PriceChange = z.strictObject({
  row: z.number().int().min(0).max(5).describe('Index of the line whose price changes'),
  to: Text.describe('New price, for example $13.500'),
});
const PricesScreen = z.strictObject({
  kind: z.literal('prices'),
  title: Text.describe('Header of the price board, for example Nuestros precios').optional(),
  badge: Text.describe('Small word on the right of the header, for example Hoy').optional(),
  rows: z.array(PriceRow).min(2).max(6),
  change: PriceChange.describe('A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene)').optional(),
});
const PriceEditScreen = z.strictObject({
  kind: z.literal('price-edit'),
  title: Text.describe('Line under the app name, for example Pantalla: Mostrador').optional(),
  rows: z.array(PriceRow).min(2).max(6),
  change: PriceChange.describe('The field the owner retypes before pressing the button'),
  button: Text.describe('Label of the button, for example Publicar').optional(),
  done: Text.describe('Confirmation after the press, for example Publicado').optional(),
});
const BeforeAfterScreen = z.strictObject({
  kind: z.literal('before-after'),
  title: Text.describe('Header of the digital side, for example Nuestros precios').optional(),
  before: z.array(Row).min(2).max(6).describe('Chalk lines of the old board'),
  rows: z.array(PriceRow).min(2).max(6).describe('Lines of the digital board'),
  beforeLabel: Text.optional(),
  afterLabel: Text.optional(),
});
const StaleScreen = z.strictObject({ kind: z.literal('stale'), text: Text.describe('Faded words on an outdated screen, for example Contenido viejo').optional() });
const FichaEye = z.strictObject({
  eye: Text.describe('Eye of the row, for example OD or OI'),
  sph: Text.describe('Sphere as written, for example -1,25'),
  cyl: Text.describe('Cylinder as written, for example -0,50'),
  axis: Text.describe('Axis as written, for example 90°'),
});
const FichaScreen = z.strictObject({
  kind: z.literal('ficha'),
  title: Text.describe('Name of the client, typed at the start, for example Laura Gómez'),
  heading: Text.describe('App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted').optional(),
  grid: Text.describe('Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted').optional(),
  subtitle: Text.describe('Line under the app name, for example Ficha nueva').optional(),
  rows: z.array(FichaEye).min(1).max(2).describe('Prescription grid: each cell fills in one after another'),
  add: Text.describe('Near addition shown as a pill under the grid, for example +2,00').optional(),
  fields: z.array(z.strictObject({ label: Text, value: Text })).min(1).max(3).describe('Cards that appear after the grid, for example Armazón, Cristal, Historial').optional(),
  status: z.strictObject({ from: Text, to: Text }).describe('Status pill that changes near the end, for example En taller to Listo para retirar').optional(),
  button: Text.describe('Green WhatsApp button pressed at the end, for example Avisar por WhatsApp; with shot hand-off the camera then travels to the phone of the scene, whose chat starts after the press').optional(),
  done: Text.describe('Confirmation after the press, for example Mensaje enviado').optional(),
  filled: z.boolean().describe('The ficha is already complete when the scene starts: only the status and the button play').optional(),
});
export const World3dScreenSchema = z.discriminatedUnion('kind', [MenuScreen, ScheduleScreen, PromoScreen, AiPromoScreen, ListScreen, ChalkScreen, ChatScreen, PublishScreen, OffScreen, PricesScreen, PriceEditScreen, BeforeAfterScreen, StaleScreen, FichaScreen]);

const PosterSchema = z.strictObject({
  title: Text.describe('Red band on top of each card, for example Oferta').optional(),
  item: Text.describe('Product of the card, for example Queso cremoso x kg'),
  prices: z.array(Text).min(3).max(6).describe('Each price in order; a new card is stuck on top for every rise, with the previous price crossed out'),
  stamp: Text.describe('Word of the red seal before its number, for example Reimpresión').optional(),
});

const MapSchema = z.strictObject({
  pins: z.number().int().min(5).max(40).describe('Branch pins on the map, they turn green one by one').optional(),
  label: Text.describe('Word of the counter under the map, for example locales: it reads 30/30 locales with a check').optional(),
});

export const World3dObjectSchema = z.strictObject({
  kind: z.enum(WORLD3D_OBJECTS).describe('tv (wall-mounted screen), phone, laptop and tablet (on the counter or in the hand of the camera), chalkboard (a hand-written board, the pain before), screen-wall (a wall of 3 x 2 screens that change together), poster (printed price cards stuck one over the other on the wall, the pain of reprinting), map (a raised map of Argentina on the wall with branch pins that turn green one by one and a counter)'),
  screen: World3dScreenSchema.describe('What its screen shows; a chalkboard only takes chalk').optional(),
  power: z.enum(WORLD3D_POWER).describe('off (a dusty switched-off screen that never turns on) or turn-on (starts switched off and lights up halfway through the scene). Omit it and the screen is on').optional(),
  cells: z.array(World3dScreenSchema).min(2).max(20).describe('Only on a screen-wall: what each of its screens shows on its own (a promo each, or off), so they look different; up to 6 builds a 3 x 2 wall, more builds a large 4 x 5 wall of twenty smaller screens; when a phone or laptop of the scene publishes, every screen switches to the wall\'s `screen`').optional(),
  flip: World3dScreenSchema.describe('Only on a chalkboard: the board turns around and its back is a tv showing this screen, for example prices with the same lines').optional(),
  poster: PosterSchema.describe('Only on a poster: the reprinted price cards').optional(),
  map: MapSchema.describe('Only on a map: how many pins and the counter word').optional(),
  plug: z.boolean().describe('Only on a tv: the Easy Pro player is plugged into its HDMI port, marked in red, and the tv turns on. Use it with shot plug-in').optional(),
});

export const World3dPeopleSchema = z.strictObject({
  count: z.number().int().min(1).max(6),
  action: z.enum(WORLD3D_ACTIONS).describe('wait (they stand looking at the main object, breathing and swaying), look-phone (one of them checks the phone until the screen changes), turn (one turns the head as if asking), celebrate (they raise their arms when the screen changes)'),
});

export const World3dStationSchema = z.strictObject({
  set: z.enum(WORLD3D_SETS),
  label: Text.describe('Name of that screen or branch shown under the tv and on its check, for example Vidriera or Sucursal 2'),
  sign: Text.describe('Only on set branch: the big sign on its wall, for example Sucursal 2').optional(),
  before: World3dScreenSchema.describe('What the tv shows before the update; defaults to a faded old screen').optional(),
  screen: World3dScreenSchema.describe('What the tv shows after the update; omit it and the tv keeps showing `before`, with no update, to show a branch out of control').optional(),
});

export const world3dFields = {
  set: z.enum(WORLD3D_SETS).describe('Where the scene happens: cafe (counter, pendant lamps, wooden floor), store (shelves and a checkout), office (desks and a glass wall), studio (a clean podium with soft light, for a hero object), butcher (white tiles, a red band and a meat display case), window (the shop window to the street with a tv on a stand), checkout (the cash desk with a register), branch (another branch with a big sign on the wall)'),
  shot: z.enum(WORLD3D_SHOTS).describe('Camera move of the scene: dolly-in (slow push toward the main object), orbit (slow turn around it), over-shoulder (behind the people, looking at the object), hero-object (the object floats in front of the camera and turns to face it), crane-down (comes down from above to the object), hand-off (starts on the phone, tablet or laptop held up to the camera and, when the AI or the owner publishes, travels to the second object, a tv or screen-wall that receives the promo), plug-in (starts behind the tv on the HDMI port while the Easy Pro is plugged in and turns to the front as the tv lights up)'),
  objects: z.array(World3dObjectSchema).min(1).max(3).describe('The first object is the main one the camera looks at; omit it only when the scene has stations').optional(),
  stations: z.array(World3dStationSchema).min(2).max(4).describe('A tour of separate places (branches, the shop window, the checkout): the scene cuts from one to the next and in each one its tv updates from old content to its new piece with a green check. Use it instead of objects to show several screens in different places changing from the central platform').optional(),
  people: World3dPeopleSchema.describe('People in the set; omit for a scene with no people').optional(),
};

export const hasWorld3dContent = (props: { objects?: unknown[] | undefined; stations?: unknown[] | undefined }) => Boolean(props.objects?.length) !== Boolean(props.stations?.length);
