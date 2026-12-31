import { z } from 'zod';

const Text = z.string().trim().min(1);

export const WORLD3D_SETS = ['cafe', 'store', 'office', 'studio', 'butcher', 'window', 'checkout', 'branch', 'dev-desk', 'dev-team', 'optica', 'optica-taller', 'optica-gabinete', 'webs-calle', 'webs-mostrador', 'webs-taller', 'webs-escenario'] as const;
export const WORLD3D_SHOTS = ['dolly-in', 'orbit', 'over-shoulder', 'hero-object', 'crane-down', 'hand-off', 'plug-in'] as const;
export const WORLD3D_POWER = ['off', 'turn-on'] as const;
export const WORLD3D_OBJECTS = ['tv', 'phone', 'laptop', 'tablet', 'chalkboard', 'screen-wall', 'poster', 'map', 'receta', 'sobres', 'estuche', 'armazones', 'computadora', 'burbujas', 'carrito', 'pedido', 'paquetes', 'pago', 'chat-pago', 'checkout', 'editor-web', 'sitio', 'vitrina', 'dispositivos'] as const;
export const WORLD3D_FRAMES = ['carey', 'negro', 'dorado', 'cristal', 'verde'] as const;
export const WORLD3D_ACTIONS = ['wait', 'look-phone', 'turn', 'celebrate'] as const;
export const WORLD3D_FOODS = ['coffee', 'croissant', 'toast', 'salad', 'milanesa', 'cake', 'juice', 'pizza', 'burger', 'pasta', 'icecream'] as const;
export const WORLD3D_TONES = ['gold', 'brown', 'purple', 'green', 'blue', 'red', 'brand'] as const;
export const WORLD3D_AGENT_TOOLS = ['read', 'edit', 'test', 'run', 'search', 'pr', 'deploy'] as const;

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
const CodeLine = z.string().max(64).refine((line) => !/[\n\t]/u.test(line), 'one line, spaces instead of tabs');
const CodeScreen = z.strictObject({
  kind: z.literal('code'),
  file: Text.describe('File name on the editor tab, for example auth.ts').optional(),
  language: Text.describe('Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments').optional(),
  lines: z.array(CodeLine).min(1).max(14).describe('Source lines, indented with spaces; keep them under 40 characters so they read on a phone'),
  highlight: z.number().int().min(0).max(13).describe('Index of the line that lights up with an accent band once the code is written').optional(),
  typing: z.boolean().describe('The lines are typed character by character (default true); false shows the file already written').optional(),
});
const TerminalCommand = z.strictObject({
  run: Text.max(48).describe('Command typed after the prompt, for example pnpm test'),
  output: z.array(Text.max(48)).max(6).describe('Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber').optional(),
});
const TerminalScreen = z.strictObject({
  kind: z.literal('terminal'),
  title: Text.describe('Window title, for example zsh — mi-app').optional(),
  commands: z.array(TerminalCommand).min(1).max(4).describe('Commands typed one after another, each followed by its output; the terminal scrolls smoothly'),
  done: Text.describe('Green pill that pops at the end, for example Deploy listo').optional(),
});
const AgentStep = z.strictObject({
  text: Text.max(40).describe('What the agent does, for example Lee 4 archivos or Corre los tests'),
  detail: Text.max(16).describe('Result shown in green when the step ends, for example 12/12 or #128').optional(),
  tool: z.enum(WORLD3D_AGENT_TOOLS).describe('Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted').optional(),
});
const AgentScreen = z.strictObject({
  kind: z.literal('agent'),
  name: Text.describe('Name of the agent on the header, for example Claude or Agente').optional(),
  title: Text.describe('Window title').optional(),
  prompt: Text.max(90).describe('What the person types to the agent, short and natural'),
  steps: z.array(AgentStep).min(2).max(6).describe('Steps the agent runs in order: each spins, then gets a green check'),
  done: Text.describe('Green pill when the agent finishes, for example PR #128 abierto; it is the publish moment for shot hand-off').optional(),
});
const DiffLine = z.strictObject({ text: CodeLine, change: z.enum(['add', 'remove']).describe('add (green, +) or remove (red, −); omit for an unchanged line').optional() });
const DiffScreen = z.strictObject({
  kind: z.literal('diff'),
  title: Text.max(48).describe('Title of the pull request, for example Login con Google'),
  number: Text.describe('Number of the pull request, for example #128').optional(),
  branch: Text.describe('Branch merged into main, for example feat/login-google').optional(),
  repo: Text.describe('Window title, for example mi-app · Pull request').optional(),
  file: Text.describe('File of the diff, for example src/auth.ts').optional(),
  lines: z.array(DiffLine).min(2).max(10),
  checks: Text.describe('Green line before the button; Todos los checks pasaron when omitted').optional(),
  button: Text.describe('Button that is pressed; Aprobar y mergear when omitted').optional(),
  done: Text.describe('Button label after the press; Mergeado when omitted').optional(),
});
const PipelineStage = z.strictObject({ name: Text.max(18).describe('Stage name, for example Tests'), detail: Text.max(16).describe('Small line under the name, for example 42 s').optional() });
const PipelineScreen = z.strictObject({
  kind: z.literal('pipeline'),
  title: Text.describe('Header, for example CI · main').optional(),
  stages: z.array(PipelineStage).min(2).max(6).describe('Stages that go from queued to running (amber) to passed (green) one after another'),
  fail: z.number().int().min(0).max(5).describe('Index of the stage that fails in red and stops the rest: the pain before the fix').optional(),
  done: Text.describe('Green pill when every stage passed, for example En producción').optional(),
});
const Fraction = z.number().min(0).max(1);
const CapturaShot = z.strictObject({
  image: Text.describe('A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn'),
  focus: z.strictObject({ x: Fraction, y: Fraction, w: Fraction, h: Fraction }).describe('Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card').optional(),
  tap: z.strictObject({ x: Fraction, y: Fraction }).describe('Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button').optional(),
  label: Text.max(28).describe('Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp').optional(),
});
const CapturaScreen = z.strictObject({
  kind: z.literal('captura'),
  shots: z.array(CapturaShot).min(1).max(4).describe('Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step'),
});
const PosScreen = z.strictObject({
  kind: z.literal('pos'),
  title: Text.describe('Top bar of the cash register, for example Caja · Óptica Mirada').optional(),
  shift: Text.describe('Right of the top bar, for example Turno tarde').optional(),
  client: Text.describe('Client of the sale, on the ticket header').optional(),
  items: z.array(z.strictObject({ name: Text.describe('Product tile that is tapped and added to the ticket, for example Armazón carey'), detail: Text.describe('Second line on the ticket, for example Con lentes graduados').optional(), price: Text.describe('Amount on its ticket line; omit it when the brand shows no prices and the line reads x1').optional() })).min(1).max(5).describe('Products added to the sale one by one'),
  catalog: z.array(Text).max(6).describe('Other product tiles on the grid; defaults to optical products').optional(),
  payment: z.enum(['Efectivo', 'Tarjeta', 'Transferencia']).describe('Payment method chosen before charging').optional(),
  total: Text.describe('Total line above the button; omit it when the brand shows no prices').optional(),
  button: Text.describe('Charge button, defaults to Cobrar').optional(),
  done: Text.describe('Green confirmation after the press, defaults to Venta registrada').optional(),
});
export const World3dScreenSchema = z.discriminatedUnion('kind', [CapturaScreen, PosScreen, MenuScreen, ScheduleScreen, PromoScreen, AiPromoScreen, ListScreen, ChalkScreen, ChatScreen, PublishScreen, OffScreen, PricesScreen, PriceEditScreen, BeforeAfterScreen, StaleScreen, FichaScreen, CodeScreen, TerminalScreen, AgentScreen, DiffScreen, PipelineScreen]);

const POSTER_WEAR = ['sun', 'corner', 'crossed'] as const;
const PosterNoteSchema = z.strictObject({
  title: Text.describe('Big word of the sign, for example Liquidación, 2x1 or Nuevo horario'),
  detail: Text.describe('Small line under it, for example Hasta el 30/11').optional(),
  worn: z.enum(POSTER_WEAR).describe('sun (faded by the sun), corner (a corner came unstuck and curls) or crossed (crossed out by hand); omit it and the sign looks new').optional(),
});
const PosterSchema = z
  .strictObject({
    title: Text.describe('Red band on top of each card, for example Oferta').optional(),
    item: Text.describe('Product of the card, for example Queso cremoso x kg; required without notes').optional(),
    prices: z.array(Text).min(3).max(6).describe('Each price in order; a new card is stuck on top for every rise, with the previous price crossed out; required without notes').optional(),
    stamp: Text.describe('Word of the red seal before its number, for example Reimpresión').optional(),
    notes: z.array(PosterNoteSchema).min(4).max(12).describe('A wall covered with different paper signs taped on crooked, each in its own place, size and color, some worn out, that appear one by one while the camera moves in: the pain of a shop window full of old signs. Use it instead of item and prices').optional(),
  })
  .refine((poster) => Boolean(poster.notes) || Boolean(poster.item && poster.prices), { message: 'A poster takes either notes or item and prices', path: ['notes'] });

const Frame = z.enum(WORLD3D_FRAMES);
const RecetaRowSchema = z.strictObject({
  eye: z.enum(['OD', 'OI']).describe('OD right eye, OI left eye'),
  sph: Text.describe('Sphere, for example -1,25'),
  cyl: Text.describe('Cylinder, for example -0,50'),
  axis: Text.describe('Axis in degrees, for example 180'),
});
const RecetaSchema = z.strictObject({
  doctor: Text.describe('Ophthalmologist on the letterhead and the stamp, for example Dra. Paula Ríos').optional(),
  patient: Text.describe('Patient name written by hand').optional(),
  date: Text.describe('Date of the prescription, for example 12/11/2025').optional(),
  rows: z.array(RecetaRowSchema).length(2).describe('OD and OI rows of the distance grid').optional(),
  add: Text.describe('Near addition, for example +2,00').optional(),
  faded: z.boolean().describe('An old crumpled prescription with a coffee stain and the sphere unreadable: the pain of a lost or worn paper').optional(),
  frame: Frame.describe('Folded glasses resting beside the prescription').optional(),
});
const SobresSchema = z.strictObject({
  items: z.array(z.strictObject({ name: Text.describe('Client on the work order envelope, for example Laura M.'), detail: Text.describe('Second line, for example Orden 315').optional(), note: Text.describe('Yellow sticky note on that envelope, for example ¿avisé?').optional() })).min(1).max(6).describe('Kraft work order envelopes that drop one by one into a pile on the bench'),
});
const EstucheSchema = z.strictObject({
  name: Text.describe('Client name on the tag, for example Laura Méndez').optional(),
  status: Text.describe('Green line of the tag; defaults to Listo para retirar').optional(),
  frame: Frame.describe('Glasses inside the case').optional(),
  color: z.enum(['brand', 'negro']).describe('Case color: brand (the brand accent) or negro').optional(),
});
const ArmazonesSchema = z.strictObject({
  frames: z.array(Frame).min(2).max(6).describe('Frames on the velvet tray, in order').optional(),
  pick: z.number().int().min(0).max(5).describe('Index of the frame that lifts off the tray toward the camera halfway through').optional(),
});
const BurbujasSchema = z.strictObject({
  count: z.number().int().min(6).max(24).describe('How many chat bubbles pop and pile up on the counter, the pain of answering the same question many times').optional(),
  messages: z.array(Text.max(12)).min(1).max(4).describe('Short words inside the bubbles, for example ¿precio?; omit it for a question mark').optional(),
});
const CarritoSchema = z.strictObject({
  items: z.number().int().min(1).max(4).describe('Products that drop into the shopping cart one by one, then an amber counter pops').optional(),
});
const PedidoSchema = z.strictObject({
  title: Text.max(24).describe('Header of the order card, defaults to Nuevo pedido').optional(),
  time: Text.max(8).describe('Time on the card, for example 02:14').optional(),
  name: Text.max(24).describe('Client of the order, for example Lucía G.').optional(),
  items: z.array(Text.max(28)).min(1).max(3).describe('Lines of the order, for example Combo Brindis or Retiro en el local; never prices').optional(),
});
const PaquetesSchema = z.strictObject({
  items: z.array(z.strictObject({ name: Text.max(18).describe('Client on the box label, for example Lucía G.'), detail: Text.max(22).describe('Second line of the label, for example Envío a domicilio').optional() })).min(1).max(6).describe('Kraft shipping boxes with violet tape that drop one by one onto the counter'),
  ready: z.boolean().describe('Every box gets an amber check: the orders are ready to ship').optional(),
});
const PagoSchema = z.strictObject({
  method: z.enum(['tarjeta', 'qr', 'transferencia']).describe('How the client pays online: tarjeta (a card taps the checkout), qr (a QR code on screen) or transferencia').optional(),
  title: Text.max(26).describe('Title of the checkout, defaults to Pagá como quieras').optional(),
  button: Text.max(18).describe('Pay button, defaults to Pagar').optional(),
  status: Text.max(22).describe('Line under the amber check when it is paid, defaults to Pago aprobado').optional(),
  name: Text.max(24).describe('Client or order under the status, for example Pedido de Lucía G.').optional(),
});
const ChatPagoSchema = z.strictObject({
  title: Text.max(28).describe('Chat header, defaults to WhatsApp · Tu tienda').optional(),
  ask: Text.max(34).describe('What the client writes, for example ¿Tienen el Combo Brindis?').optional(),
  order: Text.max(24).describe('Title of the order the shop sends back, defaults to Pedido armado').optional(),
  items: z.array(Text.max(26)).min(1).max(2).describe('Lines of the order; never prices').optional(),
  button: Text.max(18).describe('Pay link button inside the order, defaults to Pagar online').optional(),
  paid: Text.max(14).describe('The client answer with a check after paying, defaults to Pagado').optional(),
});
const CheckoutSchema = z.strictObject({
  steps: z.array(Text.max(12)).length(3).describe('The three steps of the purchase that light up one after another, defaults to Carrito, Pago, Envío').optional(),
});
const EditorWebSchema = z.strictObject({
  blocks: z.array(Text.max(14)).min(2).max(3).describe('Blocks of the editor palette; the second one is dragged into the page, for example Portada, Catálogo, WhatsApp').optional(),
  theme: z.boolean().describe('The page accent changes from violet to amber after the block is placed: editing the look in one click').optional(),
  button: Text.max(14).describe('Publish button, defaults to Publicar').optional(),
  done: Text.max(14).describe('Button text once published, defaults to Publicada').optional(),
});
const SiteCapture = z.string().min(1).describe('A full-page capture of a real website made by the brand, uploaded as a project image (images/<file>.png); the device scrolls it from top to bottom');
const SiteName = Text.max(22).describe('Name of the client or the website, shown on a violet tag');
const SitioSchema = z.strictObject({
  image: SiteCapture.describe('Full-page capture of the website in phone size (about 390 px wide)'),
  name: SiteName.optional(),
});
const VitrinaSchema = z.strictObject({
  sites: z.array(z.strictObject({ image: SiteCapture.describe('Full-page capture in phone size'), name: SiteName })).min(2).max(4).describe('The websites of the showcase, one phone each; they come forward one after another and scroll'),
});
const DispositivosSchema = z.strictObject({
  name: SiteName.optional(),
  desktop: z.strictObject({ image: SiteCapture.describe('Full-page capture in desktop size (about 1440 px wide)') }).describe('What the laptop shows'),
  mobile: z.strictObject({ image: SiteCapture.describe('Full-page capture in phone size') }).describe('What the tablet and the phone show'),
});
const MapSchema = z.strictObject({
  pins: z.number().int().min(5).max(40).describe('Branch pins on the map, they turn green one by one').optional(),
  label: Text.describe('Word of the counter under the map, for example locales: it reads 30/30 locales with a check').optional(),
});

export const World3dObjectSchema = z.strictObject({
  kind: z.enum(WORLD3D_OBJECTS).describe('tv (wall-mounted screen), phone, laptop and tablet (on the counter or in the hand of the camera), chalkboard (a hand-written board, the pain before), screen-wall (a wall of 3 x 2 screens that change together), poster (printed price cards stuck one over the other on the wall, the pain of reprinting; with notes, a shop window covered with different old paper signs), map (a raised map of Argentina on the wall with branch pins that turn green one by one and a counter); optical shop props that lie on the counter and the camera looks down at: receta (a real eye prescription with letterhead, OD/OI grid, signature and stamp), sobres (work order envelopes piling up), estuche (an open glasses case with the glasses and a «Listo para retirar» tag with the client name), armazones (a velvet tray of frames), computadora (a desktop computer on the counter, its monitor showing the screen, usually pos: the shop cash register); online shop props for the IA Gestión Webs world that lie on the counter: burbujas (chat bubbles with question marks piling up, the pain of selling by chat), carrito (a shopping cart that fills with products), pedido (an amber order card that arrives with a ringing bell), paquetes (kraft boxes with violet tape that pile up and get an amber check when ready), pago (an online checkout standing on the counter where the client pays by card, QR or transfer and an amber check says Pago aprobado), chat-pago (a WhatsApp chat in 3D bubbles: the client asks, the shop sends the order with a pay link, the client answers Pagado), checkout (the three steps of an online purchase, Carrito, Pago and Envío, lighting up in a row), editor-web (the web editor of the platform: a block is dragged from the palette into the page and the Publicar button turns into Publicada); real websites made by the brand, from full-page captures uploaded as project images: sitio (one big phone that scrolls the website with a finger, with the client name), vitrina (2 to 4 phones in a row, each with a website, that come forward one by one and scroll), dispositivos (the same website on a laptop, a tablet and a phone that scroll together: it fits every screen)'),
  screen: World3dScreenSchema.describe('What its screen shows; a chalkboard only takes chalk').optional(),
  power: z.enum(WORLD3D_POWER).describe('off (a dusty switched-off screen that never turns on) or turn-on (starts switched off and lights up halfway through the scene). Omit it and the screen is on').optional(),
  cells: z.array(World3dScreenSchema).min(2).max(20).describe('Only on a screen-wall: what each of its screens shows on its own (a promo each, or off), so they look different; up to 6 builds a 3 x 2 wall, more builds a large 4 x 5 wall of twenty smaller screens; when a phone or laptop of the scene publishes, every screen switches to the wall\'s `screen`').optional(),
  flip: World3dScreenSchema.describe('Only on a chalkboard: the board turns around and its back is a tv showing this screen, for example prices with the same lines').optional(),
  poster: PosterSchema.describe('Only on a poster: the reprinted price cards, or notes for a wall of different signs').optional(),
  map: MapSchema.describe('Only on a map: how many pins and the counter word').optional(),
  receta: RecetaSchema.describe('Only on a receta: what the prescription says').optional(),
  sobres: SobresSchema.describe('Only on sobres: the envelopes').optional(),
  estuche: EstucheSchema.describe('Only on an estuche: the case and its tag').optional(),
  armazones: ArmazonesSchema.describe('Only on armazones: the tray').optional(),
  burbujas: BurbujasSchema.describe('Only on burbujas: how many bubbles and their words').optional(),
  carrito: CarritoSchema.describe('Only on carrito: how many products drop in').optional(),
  pedido: PedidoSchema.describe('Only on pedido: what the order card says').optional(),
  paquetes: PaquetesSchema.describe('Only on paquetes: the boxes and whether they are ready').optional(),
  pago: PagoSchema.describe('Only on pago: the payment method and texts').optional(),
  'chat-pago': ChatPagoSchema.describe('Only on chat-pago: the conversation').optional(),
  checkout: CheckoutSchema.describe('Only on checkout: the three steps').optional(),
  'editor-web': EditorWebSchema.describe('Only on editor-web: the blocks and the publish button').optional(),
  sitio: SitioSchema.describe('Only on sitio: the capture and the client').optional(),
  vitrina: VitrinaSchema.describe('Only on vitrina: the websites of the showcase').optional(),
  dispositivos: DispositivosSchema.describe('Only on dispositivos: the desktop and phone captures').optional(),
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
  set: z.enum(WORLD3D_SETS).describe('Where the scene happens: cafe (counter, pendant lamps, wooden floor), store (shelves and a checkout), office (desks and a glass wall), studio (a clean podium with soft light, for a hero object), butcher (white tiles, a red band and a meat display case), window (the shop window to the street with a tv on a stand), checkout (the cash desk with a register), branch (another branch with a big sign on the wall), dev-desk (a developer desk at night: a monitor on its stand, the laptop beside it, a warm desk lamp, a keyboard, a mug and the city through the window; its tv is the monitor on the desk), dev-team (a team room at night with a big dashboard screen-wall on the back wall, a desk for the laptop and side monitors with code), optica (an optical shop: oak counter, lit wall displays full of frames, a try-on mirror and a teal stool), optica-taller (the optical lab bench: lensometer, lens edger, a bench lamp and shelves of work envelopes), optica-gabinete (the eye exam room in dark petrol: phoropter, exam chair and a lit acuity chart), webs-calle (a shop street at night with the roller shutters down and one shop window glowing violet; its counter is the window sill), webs-mostrador (a shop counter at night with kraft boxes and violet tape, shelves of packages and a window to the street), webs-taller (a desk at night where translucent violet web page blocks float on the wall), webs-escenario (a giant glowing phone lying on a round pedestal like a stage, its screen an online store, with a tiny lit shop in the distance)'),
  shot: z.enum(WORLD3D_SHOTS).describe('Camera move of the scene: dolly-in (slow push toward the main object), orbit (slow turn around it), over-shoulder (behind the people, looking at the object), hero-object (the object floats in front of the camera and turns to face it), crane-down (comes down from above to the object), hand-off (starts on the phone, tablet or laptop held up to the camera and, when the AI or the owner publishes, travels to the second object, a tv or screen-wall that receives the promo; an `agent` screen publishes when it finishes and a `diff` when its button is pressed), plug-in (starts behind the tv on the HDMI port while the Easy Pro is plugged in and turns to the front as the tv lights up)'),
  objects: z.array(World3dObjectSchema).min(1).max(3).describe('The first object is the main one the camera looks at; omit it only when the scene has stations').optional(),
  stations: z.array(World3dStationSchema).min(2).max(4).describe('A tour of separate places (branches, the shop window, the checkout): the scene cuts from one to the next and in each one its tv updates from old content to its new piece with a green check. Use it instead of objects to show several screens in different places changing from the central platform').optional(),
  people: World3dPeopleSchema.describe('People in the set; omit for a scene with no people').optional(),
};

export const hasWorld3dContent = (props: { objects?: unknown[] | undefined; stations?: unknown[] | undefined }) => Boolean(props.objects?.length) !== Boolean(props.stations?.length);
