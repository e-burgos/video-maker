import { describe, expect, it } from 'vitest';

import { parseMotionStoryboard } from './parse-motion-storyboard';

const aiPromoScene = {
  id: 'ia',
  kind: 'world3d',
  vo: '¿Una promo para la merienda? La inteligencia artificial te la arma.',
  props: {
    title: 'Promos con',
    accent: 'IA',
    set: 'cafe',
    shot: 'hand-off',
    objects: [
      { kind: 'phone', screen: { kind: 'ai-promo', prompt: 'Armame una promo para la merienda', headline: 'Merienda', detail: 'Café + tostado', badge: 'Promo IA', icon: 'coffee' } },
      { kind: 'tv', screen: { kind: 'promo', headline: 'Merienda', detail: 'Café + tostado', badge: 'Promo IA' } },
    ],
  },
};

const menuScene = {
  id: 'carta',
  kind: 'world3d',
  vo: 'A las doce, la carta pasa sola al almuerzo.',
  props: {
    title: 'Cambia sola',
    set: 'cafe',
    shot: 'dolly-in',
    objects: [{ kind: 'tv', screen: { kind: 'menu', pages: [{ name: 'Desayuno', hours: '07 a 12 h', feature: 'croissant', rows: [{ text: 'Café con leche', icon: 'coffee' }] }] } }],
  },
};

const storyboard = (scenes: unknown[]) => ({ version: 1, title: 'Video 3D', brand: 'acme', format: '9:16', beatSync: false, music: null, scenes });

describe('world3d scenes', () => {
  it('accept a tv that turns on with the Easy Pro plugged in and a wall whose screens differ until the promo is published', () => {
    const plugScene = { id: 'hdmi', kind: 'world3d', vo: 'Lo enchufás al HDMI y arranca sola.', props: { title: 'Al HDMI', set: 'studio', shot: 'plug-in', objects: [{ kind: 'tv', plug: true, screen: { kind: 'promo', headline: '2x1' } }] } };
    const publishScene = {
      id: 'publicar',
      kind: 'world3d',
      vo: 'Publicás una vez y llega a todos tus locales.',
      props: {
        title: 'Una vez',
        set: 'store',
        shot: 'hand-off',
        objects: [
          { kind: 'laptop', screen: { kind: 'publish', headline: '2x1', button: 'Publicar en 30 locales', done: 'Publicada' } },
          { kind: 'screen-wall', screen: { kind: 'promo', headline: '2x1' }, cells: [{ kind: 'promo', headline: '-20%' }, { kind: 'off' }] },
        ],
      },
    };
    const chatScene = { id: 'grupo', kind: 'world3d', vo: 'Y el grupo explota de mensajes.', props: { title: 'Mil mensajes', set: 'office', shot: 'hero-object', objects: [{ kind: 'phone', screen: { kind: 'chat', title: 'Franquiciados', messages: [{ name: 'Local 7', text: '¿Cuál promo?' }, { name: 'Local 22', text: 'No me llegó' }], unread: '×29' } }] } };
    const oldTv = { id: 'tele', kind: 'world3d', vo: '¿Una tele que no usás?', props: { title: 'Sin usar', set: 'store', shot: 'dolly-in', objects: [{ kind: 'tv', power: 'turn-on', screen: { kind: 'promo', headline: 'Oferta' } }] } };
    const parsed = parseMotionStoryboard(storyboard([plugScene, publishScene, chatScene, oldTv]));
    expect(parsed.scenes.map((scene) => scene.kind)).toEqual(['world3d', 'world3d', 'world3d', 'world3d']);
  });

  it('accept the AI that builds a promo on the phone and hands it off to the tv', () => {
    const parsed = parseMotionStoryboard(storyboard([aiPromoScene, menuScene]));
    expect(parsed.scenes[0]?.kind).toBe('world3d');
  });

  it('reject a food illustration the engine cannot draw', () => {
    const wrongIcon = { ...menuScene, props: { ...menuScene.props, objects: [{ kind: 'tv', screen: { kind: 'menu', pages: [{ name: 'Desayuno', rows: [{ text: 'Mate', icon: 'mate' }] }] } }] } };
    expect(() => parseMotionStoryboard(storyboard([wrongIcon, menuScene]))).toThrow();
  });

  it('accept the butcher pain, the board that flips into a tv, the price edited from the phone and a tour of branches', () => {
    const rows = [{ text: 'Asado', detail: '$12.900' }, { text: 'Vacío', detail: '$14.500' }];
    const board = { id: 'pizarra', kind: 'world3d', vo: 'Chau pizarra.', props: { title: 'Chau pizarra', set: 'butcher', shot: 'dolly-in', objects: [{ kind: 'chalkboard', screen: { kind: 'chalk', title: 'Precios', rows, rewrite: '¿?' }, flip: { kind: 'prices', title: 'Nuestros precios', rows } }] } };
    const poster = { id: 'cartel', kind: 'world3d', vo: 'Cada aumento, un cartel nuevo.', props: { title: 'Cartel nuevo', set: 'store', shot: 'dolly-in', objects: [{ kind: 'poster', poster: { item: 'Queso cremoso x kg', prices: ['$8.990', '$9.750', '$10.400'] } }] } };
    const edit = { id: 'celular', kind: 'world3d', vo: 'Lo cambiás desde el celular.', props: { title: 'Desde el celular', set: 'butcher', shot: 'hand-off', objects: [{ kind: 'phone', screen: { kind: 'price-edit', rows, change: { row: 0, to: '$13.500' } } }, { kind: 'tv', screen: { kind: 'prices', rows, change: { row: 0, to: '$13.500' } } }] } };
    const tour = { id: 'sucursales', kind: 'world3d', vo: 'Todas tus pantallas, bajo control.', props: { title: 'Bajo control', set: 'window', shot: 'dolly-in', stations: [{ set: 'window', label: 'Vidriera', screen: { kind: 'promo', headline: 'Menú del día' } }, { set: 'branch', label: 'Sucursal 2', sign: 'Sucursal 2', before: { kind: 'stale' }, screen: { kind: 'promo', headline: 'Nuevos precios' } }] } };
    const parsed = parseMotionStoryboard(storyboard([board, poster, edit, tour]));
    expect(parsed.scenes).toHaveLength(4);
  });

  it('accept a shop window covered with different worn signs and reject a poster without notes or prices', () => {
    const notes = [{ title: 'Liquidación', worn: 'sun' }, { title: '2x1', detail: 'Solo martes' }, { title: 'Nuevo horario', worn: 'corner' }, { title: 'Promo vencida', worn: 'crossed' }];
    const wallScene = (poster: unknown) => ({ id: 'afiche', kind: 'world3d', vo: '¿Tu afiche sigue pegado?', props: { title: 'Tu afiche', set: 'window', shot: 'dolly-in', objects: [{ kind: 'poster', poster }] } });
    expect(parseMotionStoryboard(storyboard([wallScene({ notes }), menuScene])).scenes).toHaveLength(2);
    expect(() => parseMotionStoryboard(storyboard([wallScene({ title: 'Oferta' }), menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([wallScene({ notes: [{ title: 'Vieja', worn: 'torn' }, ...notes] }), menuScene]))).toThrow();
  });

  it('accept the chain pieces: branches out of control, a large wall, the monitor with permissions and the map', () => {
    const cells = Array.from({ length: 8 }, (_, i) => ({ kind: 'promo', headline: `Promo ${i + 1}` }));
    const chaos = { id: 'locales', kind: 'world3d', vo: '¿Sabés qué muestra cada local?', props: { title: 'Cada local', set: 'branch', shot: 'dolly-in', stations: [{ set: 'checkout', label: 'Sucursal Centro', before: { kind: 'promo', headline: '-20%', detail: 'Promo vencida' } }, { set: 'branch', label: 'Sucursal Rosario', sign: 'Rosario', before: { kind: 'stale', text: 'Sin señal' } }] } };
    const wall = { id: 'versiones', kind: 'world3d', vo: 'Treinta versiones de tu marca.', props: { title: '30 versiones', set: 'office', shot: 'dolly-in', objects: [{ kind: 'screen-wall', screen: { kind: 'promo', headline: '2x1' }, cells }] } };
    const monitor = { id: 'control', kind: 'world3d', vo: 'Control central.', props: { title: 'Control central', set: 'office', shot: 'hero-object', objects: [{ kind: 'tablet', screen: { kind: 'list', title: 'Monitoreo', total: 30, footer: 'Cada franquiciado ve solo su local', items: [{ text: 'Sucursal Centro' }, { text: 'Sucursal Rosario' }] } }] } };
    const map = { id: 'mapa', kind: 'world3d', vo: 'Tu marca, igual en todo el país.', props: { title: 'Todo el país', set: 'office', shot: 'orbit', objects: [{ kind: 'map', map: { pins: 30, label: 'locales' } }] } };
    const parsed = parseMotionStoryboard(storyboard([chaos, wall, monitor, map]));
    expect(parsed.scenes).toHaveLength(4);
  });

  it('accept the optician record: the ficha that fills in and the WhatsApp notice that travels to the phone', () => {
    const rows = [{ eye: 'OD', sph: '-1,25', cyl: '-0,50', axis: '90°' }, { eye: 'OI', sph: '-1,00', cyl: '-0,25', axis: '85°' }];
    const record = { id: 'ficha', kind: 'world3d', vo: 'Cargás su receta.', props: { title: 'Su ficha', set: 'store', shot: 'hero-object', objects: [{ kind: 'laptop', screen: { kind: 'ficha', title: 'Laura Gómez', rows, add: '+2,00', fields: [{ label: 'Armazón', value: 'Acetato carey' }] } }] } };
    const notice = { id: 'aviso', kind: 'world3d', vo: 'Le avisás por WhatsApp.', props: { title: 'Listo', set: 'store', shot: 'hand-off', objects: [{ kind: 'laptop', screen: { kind: 'ficha', title: 'Laura Gómez', rows, filled: true, status: { from: 'En taller', to: 'Listo para retirar' }, button: 'Avisar por WhatsApp' } }, { kind: 'phone', screen: { kind: 'chat', title: 'Óptica Visión', large: true, messages: [{ name: 'Óptica Visión', text: 'Tus anteojos ya están listos' }, { name: 'Laura', text: 'Paso a la tarde' }] } }] } };
    const parsed = parseMotionStoryboard(storyboard([record, notice]));
    expect(parsed.scenes).toHaveLength(2);
  });

  it('reject a ficha with three eyes in the prescription', () => {
    const eye = { eye: 'OD', sph: '-1,25', cyl: '-0,50', axis: '90°' };
    const wrong = { id: 'ficha', kind: 'world3d', vo: 'Su ficha.', props: { title: 'Su ficha', set: 'store', shot: 'hero-object', objects: [{ kind: 'laptop', screen: { kind: 'ficha', title: 'Laura', rows: [eye, eye, eye] } }] } };
    expect(() => parseMotionStoryboard(storyboard([wrong, menuScene]))).toThrow();
  });

  it('accept the optical shop story: the faded prescription on the counter, the pile of envelopes on the bench, the tray of frames and the case ready to pick up', () => {
    const lost = { id: 'receta', kind: 'world3d', vo: 'La receta vieja ya no se lee.', props: { title: 'La receta perdida', set: 'optica', shot: 'hero-object', objects: [{ kind: 'receta', receta: { patient: 'Laura Méndez', faded: true } }] } };
    const bench = { id: 'taller', kind: 'world3d', vo: 'Los sobres se apilan.', props: { title: 'El taller', set: 'optica-taller', shot: 'dolly-in', objects: [{ kind: 'sobres', sobres: { items: [{ name: 'Laura M.', detail: 'Orden 315' }, { name: 'Martín R.', note: '¿avisé?' }] } }] } };
    const tray = { id: 'armazones', kind: 'world3d', vo: 'Elige el armazón.', props: { title: 'Elegí tu armazón', set: 'optica', shot: 'orbit', objects: [{ kind: 'armazones', armazones: { frames: ['carey', 'dorado', 'negro'], pick: 1 } }] } };
    const ready = { id: 'listo', kind: 'world3d', vo: 'Listo para retirar.', props: { title: 'Listo', set: 'optica', shot: 'hero-object', objects: [{ kind: 'estuche', estuche: { name: 'Laura Méndez', frame: 'carey' } }] } };
    const record = { id: 'ficha', kind: 'world3d', vo: 'Su ficha.', props: { title: 'Su ficha', set: 'optica-gabinete', shot: 'dolly-in', objects: [{ kind: 'tablet', screen: { kind: 'list', title: 'Fichas', items: [{ text: 'Ficha N.º 2048' }] } }] } };
    expect(parseMotionStoryboard(storyboard([lost, bench, tray, ready, record])).scenes).toHaveLength(5);
  });

  it('accept the shop cash register: a desktop computer whose pos adds products to the sale and charges by transfer, without prices', () => {
    const pos = { kind: 'pos', title: 'Caja · Óptica Mirada', client: 'Laura Méndez', items: [{ name: 'Armazón carey', detail: 'Con lentes graduados' }, { name: 'Estuche' }], payment: 'Transferencia' };
    const sale = { id: 'venta', kind: 'world3d', vo: 'Cada venta, a la caja.', props: { title: 'Cada venta', set: 'optica', shot: 'dolly-in', objects: [{ kind: 'computadora', screen: pos }] } };
    expect(parseMotionStoryboard(storyboard([sale, menuScene])).scenes).toHaveLength(2);
  });

  it('reject a pos with no products or a payment method the register does not have', () => {
    const empty = { id: 'venta', kind: 'world3d', vo: 'Caja.', props: { title: 'Caja', set: 'optica', shot: 'dolly-in', objects: [{ kind: 'computadora', screen: { kind: 'pos', items: [] } }] } };
    const crypto = { id: 'venta', kind: 'world3d', vo: 'Caja.', props: { title: 'Caja', set: 'optica', shot: 'dolly-in', objects: [{ kind: 'computadora', screen: { kind: 'pos', items: [{ name: 'Estuche' }], payment: 'Bitcoin' } }] } };
    expect(() => parseMotionStoryboard(storyboard([empty, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([crypto, menuScene]))).toThrow();
  });

  it('reject a prescription with a single eye and a frame style the shop does not have', () => {
    const oneEye = { id: 'receta', kind: 'world3d', vo: 'La receta.', props: { title: 'Receta', set: 'optica', shot: 'hero-object', objects: [{ kind: 'receta', receta: { rows: [{ eye: 'OD', sph: '-1', cyl: '0', axis: '0' }] } }] } };
    const oddFrame = { id: 'bandeja', kind: 'world3d', vo: 'Armazones.', props: { title: 'Bandeja', set: 'optica', shot: 'orbit', objects: [{ kind: 'armazones', armazones: { frames: ['carey', 'violeta'] } }] } };
    expect(() => parseMotionStoryboard(storyboard([oneEye, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([oddFrame, menuScene]))).toThrow();
  });

  it('accept the online shop story: the chat bubbles piling up on the street at night, the cart that fills on the giant phone, the order that arrives at the counter and the boxes ready to ship', () => {
    const pain = { id: 'burbujas', kind: 'world3d', vo: '¿Precio? Cuarenta veces por día.', props: { title: '¿Precio? × 40', set: 'webs-calle', shot: 'hero-object', objects: [{ kind: 'burbujas', burbujas: { count: 18, messages: ['?', '¿precio?'] } }] } };
    const cart = { id: 'carrito', kind: 'world3d', vo: 'Tu cliente arma el carrito.', props: { title: 'Arma su pedido', set: 'webs-escenario', shot: 'orbit', objects: [{ kind: 'carrito', carrito: { items: 3 } }] } };
    const order = { id: 'pedido', kind: 'world3d', vo: 'El pedido te llega completo.', props: { title: 'Nuevo pedido', set: 'webs-taller', shot: 'dolly-in', objects: [{ kind: 'pedido', pedido: { name: 'Lucía G.', time: '02:14', items: ['Combo Brindis', 'Retiro en el local'] } }] } };
    const boxes = { id: 'paquetes', kind: 'world3d', vo: 'Vos solo preparás el envío.', props: { title: 'Listos para enviar', set: 'webs-mostrador', shot: 'hero-object', objects: [{ kind: 'paquetes', paquetes: { items: [{ name: 'Lucía G.' }, { name: 'Martín R.', detail: 'Envío a domicilio' }], ready: true } }] } };
    expect(parseMotionStoryboard(storyboard([pain, cart, order, boxes])).scenes).toHaveLength(4);
  });

  it('accept the online payment story: the order paid inside the chat, the checkout by QR, the three steps of the purchase and the web edited and published from the platform', () => {
    const chat = { id: 'chat', kind: 'world3d', vo: 'Te escribe, le mandás el pedido y paga ahí mismo.', props: { title: 'Pagá por WhatsApp', set: 'webs-escenario', shot: 'hero-object', objects: [{ kind: 'chat-pago', 'chat-pago': { ask: '¿Tienen el Combo Brindis?', items: ['Combo Brindis'], paid: 'Pagado' } }] } };
    const pay = { id: 'pago', kind: 'world3d', vo: 'Paga con QR.', props: { title: 'Pago online', set: 'webs-calle', shot: 'dolly-in', objects: [{ kind: 'pago', pago: { method: 'qr', name: 'Pedido de Lucía G.' } }] } };
    const steps = { id: 'checkout', kind: 'world3d', vo: 'Carrito, pago y envío.', props: { title: 'Así de fácil', set: 'webs-mostrador', shot: 'orbit', objects: [{ kind: 'checkout' }] } };
    const editor = { id: 'editor', kind: 'world3d', vo: 'Editás tu web y publicás.', props: { title: 'Tu web, editada por vos', set: 'webs-taller', shot: 'hero-object', objects: [{ kind: 'editor-web', 'editor-web': { blocks: ['Portada', 'Catálogo', 'WhatsApp'], theme: true } }] } };
    expect(parseMotionStoryboard(storyboard([chat, pay, steps, editor])).scenes).toHaveLength(4);
  });

  it('reject a checkout with two steps and a payment method the platform does not show', () => {
    const twoSteps = { id: 'checkout', kind: 'world3d', vo: 'Checkout.', props: { title: 'Checkout', set: 'webs-mostrador', shot: 'orbit', objects: [{ kind: 'checkout', checkout: { steps: ['Carrito', 'Pago'] } }] } };
    const crypto = { id: 'pago', kind: 'world3d', vo: 'Pago.', props: { title: 'Pago', set: 'webs-calle', shot: 'dolly-in', objects: [{ kind: 'pago', pago: { method: 'cripto' } }] } };
    expect(() => parseMotionStoryboard(storyboard([twoSteps, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([crypto, menuScene]))).toThrow();
  });

  it('accept the showcase of real websites: a vitrina of client sites, one site scrolled on a phone and the same site on every device', () => {
    const vitrina = { id: 'vitrina', kind: 'world3d', vo: 'Estas son algunas de nuestras webs.', props: { title: 'Nuestras webs', set: 'webs-escenario', shot: 'hero-object', objects: [{ kind: 'vitrina', vitrina: { sites: [{ image: 'images/feelwine-movil.png', name: 'Feel Wine' }, { image: 'images/optica-movil.png', name: 'Óptica Mirada' }] } }] } };
    const sitio = { id: 'sitio', kind: 'world3d', vo: 'Tu cliente la recorre con el dedo.', props: { title: 'Se recorre con el dedo', set: 'webs-calle', shot: 'dolly-in', objects: [{ kind: 'sitio', sitio: { image: 'images/feelwine-movil.png', name: 'Feel Wine' } }] } };
    const devices = { id: 'dispositivos', kind: 'world3d', vo: 'Y se ve bien en cualquier pantalla.', props: { title: 'En cualquier pantalla', set: 'webs-taller', shot: 'orbit', objects: [{ kind: 'dispositivos', dispositivos: { name: 'Feel Wine', desktop: { image: 'images/feelwine-escritorio.png' }, mobile: { image: 'images/feelwine-movil.png' } } }] } };
    expect(parseMotionStoryboard(storyboard([vitrina, sitio, devices])).scenes).toHaveLength(3);
  });

  it('reject a showcase with a single website and a site without its capture', () => {
    const single = { id: 'vitrina', kind: 'world3d', vo: 'Webs.', props: { title: 'Webs', set: 'webs-escenario', shot: 'hero-object', objects: [{ kind: 'vitrina', vitrina: { sites: [{ image: 'images/a.png', name: 'A' }] } }] } };
    const blind = { id: 'sitio', kind: 'world3d', vo: 'Web.', props: { title: 'Web', set: 'webs-calle', shot: 'dolly-in', objects: [{ kind: 'sitio', sitio: { name: 'Feel Wine' } }] } };
    expect(() => parseMotionStoryboard(storyboard([single, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([blind, menuScene]))).toThrow();
  });

  it('accept real captures of the panel on a laptop and a tablet: a zoom to the order, a click on the button and a chip that names the step', () => {
    const laptop = { id: 'panel', kind: 'world3d', vo: 'Y lo ves en tu panel.', props: { title: 'Pedidos en tu panel', set: 'webs-taller', shot: 'hero-object', objects: [{ kind: 'laptop', screen: { kind: 'captura', shots: [{ image: 'images/tienda-catalogo.png', label: 'Tu catálogo' }, { image: 'images/pedido-panel.png', focus: { x: 0.6, y: 0.1, w: 0.4, h: 0.6 }, tap: { x: 0.8, y: 0.5 }, label: 'Pedido en el panel' }] } }] } };
    const tablet = { id: 'asistente', kind: 'world3d', vo: 'El asistente te responde.', props: { title: 'Asistente IA', set: 'webs-escenario', shot: 'dolly-in', objects: [{ kind: 'tablet', screen: { kind: 'captura', shots: [{ image: 'images/asistente-pregunta.png' }] } }] } };
    expect(parseMotionStoryboard(storyboard([laptop, tablet])).scenes).toHaveLength(2);
  });

  it('reject a captura without shots, with more than four or with a zoom outside the capture', () => {
    const empty = { id: 'a', kind: 'world3d', vo: 'Panel.', props: { title: 'Panel', set: 'webs-taller', shot: 'orbit', objects: [{ kind: 'laptop', screen: { kind: 'captura', shots: [] } }] } };
    const many = { id: 'b', kind: 'world3d', vo: 'Panel.', props: { title: 'Panel', set: 'webs-taller', shot: 'orbit', objects: [{ kind: 'laptop', screen: { kind: 'captura', shots: Array.from({ length: 5 }, () => ({ image: 'images/a.png' })) } }] } };
    const outside = { id: 'c', kind: 'world3d', vo: 'Panel.', props: { title: 'Panel', set: 'webs-taller', shot: 'orbit', objects: [{ kind: 'laptop', screen: { kind: 'captura', shots: [{ image: 'images/a.png', focus: { x: 0.5, y: 0.5, w: 1.4, h: 0.5 } }] } }] } };
    [empty, many, outside].forEach((scene) => expect(() => parseMotionStoryboard(storyboard([scene, menuScene]))).toThrow());
  });

  it('reject a pile of boxes without clients and an order card with more lines than it can show', () => {
    const empty = { id: 'paquetes', kind: 'world3d', vo: 'Paquetes.', props: { title: 'Paquetes', set: 'webs-mostrador', shot: 'hero-object', objects: [{ kind: 'paquetes', paquetes: { items: [] } }] } };
    const long = { id: 'pedido', kind: 'world3d', vo: 'Pedido.', props: { title: 'Pedido', set: 'webs-taller', shot: 'dolly-in', objects: [{ kind: 'pedido', pedido: { items: ['A', 'B', 'C', 'D'] } }] } };
    expect(() => parseMotionStoryboard(storyboard([empty, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([long, menuScene]))).toThrow();
  });

  it('accept the developer story: code typed on the desk monitor, green tests, the agent that opens a PR and a dashboard wall that turns green', () => {
    const code = { kind: 'code', file: 'auth.ts', language: 'TypeScript', highlight: 2, lines: ['export async function login() {', '  const user = await google.signIn();', '  return session.create(user);', '}'] };
    const terminal = { kind: 'terminal', commands: [{ run: 'pnpm test', output: ['✓ auth.spec.ts (8)', 'Tests 12 passed'] }], done: 'Todo en verde' };
    const desk = { id: 'codigo', kind: 'world3d', vo: 'El agente escribe el código.', props: { title: 'Escribe el código', set: 'dev-desk', shot: 'dolly-in', objects: [{ kind: 'tv', screen: code }, { kind: 'laptop', screen: terminal }] } };
    const agent = { kind: 'agent', name: 'Claude', prompt: 'Sumá login con Google y abrí el PR', steps: [{ text: 'Lee 4 archivos', tool: 'read' }, { text: 'Corre los tests', detail: '12/12' }, { text: 'Abre el pull request', detail: '#128' }], done: 'PR #128 abierto' };
    const pipeline = { kind: 'pipeline', title: 'CI · main', stages: [{ name: 'Lint' }, { name: 'Tests' }, { name: 'Deploy' }], done: 'En producción' };
    const team = { id: 'pr', kind: 'world3d', vo: 'Abre el PR y todo pasa a verde.', props: { title: 'Todo en verde', set: 'dev-team', shot: 'hand-off', objects: [{ kind: 'laptop', screen: agent }, { kind: 'screen-wall', screen: pipeline, cells: [{ ...pipeline, fail: 1 }, { ...code, typing: false }, terminal] }] } };
    const diff = { id: 'merge', kind: 'world3d', vo: 'Lo revisás y lo mergeás.', props: { title: 'Revisás y mergeás', set: 'dev-desk', shot: 'hero-object', objects: [{ kind: 'tablet', screen: { kind: 'diff', title: 'Login con Google', number: '#128', branch: 'feat/login-google', file: 'src/auth.ts', lines: [{ text: 'const user = await google.signIn();', change: 'add' }, { text: 'const user = await legacyLogin();', change: 'remove' }] } }] } };
    const parsed = parseMotionStoryboard(storyboard([desk, team, diff]));
    expect(parsed.scenes).toHaveLength(3);
  });

  it('reject an agent with a single step and a code line that breaks in two', () => {
    const lonely = { id: 'agente', kind: 'world3d', vo: 'El agente.', props: { title: 'Agente', set: 'dev-desk', shot: 'hero-object', objects: [{ kind: 'laptop', screen: { kind: 'agent', prompt: 'Arreglá el bug', steps: [{ text: 'Edita auth.ts' }] } }] } };
    const broken = { id: 'codigo', kind: 'world3d', vo: 'El código.', props: { title: 'Código', set: 'dev-desk', shot: 'dolly-in', objects: [{ kind: 'tv', screen: { kind: 'code', lines: ['const a = 1;\nconst b = 2;'] } }] } };
    expect(() => parseMotionStoryboard(storyboard([lonely, menuScene]))).toThrow();
    expect(() => parseMotionStoryboard(storyboard([broken, menuScene]))).toThrow();
  });

  it('reject a world3d scene with both objects and stations', () => {
    const mixed = { ...menuScene, props: { ...menuScene.props, stations: [{ set: 'checkout', label: 'Caja', screen: { kind: 'stale' } }, { set: 'branch', label: 'Sucursal 2', screen: { kind: 'stale' } }] } };
    expect(() => parseMotionStoryboard(storyboard([mixed, menuScene]))).toThrow();
  });
});
