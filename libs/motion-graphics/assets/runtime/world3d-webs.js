import * as THREE from './three.module.min.js';
import { easeInOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';

export const WEBS_PROPS = new Set(['burbujas', 'carrito', 'pedido', 'paquetes']);

const NIGHT = '#0b1e2b';
const NIGHT_DEEP = '#06121b';
const VIOLET = '#7c3aed';
const LILAC = '#a78bfa';
const AMBER = '#f5a623';
const KRAFT = '#c9a06a';
const KRAFT_DARK = '#a8814f';
const FROST = '#dfe6ee';

function glowMaterial(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.35 });
}

function soft(tools, color, roughness = 0.55) {
  return new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.5, clearcoatRoughness: 0.4 });
}

function labelTexture(tools, width, height, paint) {
  const { canvas, ctx, texture } = tools.canvasTexture(width, height);
  paint(ctx, canvas.width, canvas.height);
  texture.needsUpdate = true;
  return texture;
}

function dropIn(t, at, len = 0.5) {
  const p = window01(t, at, len);
  return { p, y: lerp(0.25, 0, easeOutBack(p)), spin: lerp(0.6, 0, easeInOut(p)) };
}

function bubbleShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w * 0.32, y);
  s.lineTo(x + w * 0.18, y - h * 0.32);
  s.lineTo(x + w * 0.5, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function bubbleMesh(tools, color, text, ink, scale = 1) {
  const w = 0.11 * scale;
  const h = 0.075 * scale;
  const geo = new THREE.ExtrudeGeometry(bubbleShape(w, h, 0.022 * scale), { depth: 0.018 * scale, bevelEnabled: true, bevelThickness: 0.006 * scale, bevelSize: 0.006 * scale, bevelSegments: 4, curveSegments: 10 });
  geo.translate(0, 0, -0.009 * scale);
  const group = new THREE.Group();
  const body = new THREE.Mesh(geo, soft(tools, color, 0.4));
  body.castShadow = true;
  group.add(body);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.9), new THREE.MeshBasicMaterial({ transparent: true, map: labelTexture(tools, 256, 176, (ctx, cw, ch) => {
    ctx.fillStyle = ink;
    ctx.font = font(800, text.length > 2 ? 64 : 120);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cw / 2, ch / 2 + 6);
  }) }));
  face.position.z = 0.0155 * scale;
  group.add(face);
  return group;
}

function buildBurbujas(tools, o, dur) {
  const group = new THREE.Group();
  const count = Math.min(24, Math.max(6, o.count || 16));
  const words = o.messages && o.messages.length ? o.messages : ['?'];
  const span = Math.max(1.2, dur * 0.7);
  const pieces = Array.from({ length: count }, (_, i) => {
    const unread = i % 4 === 1;
    const word = words[i % words.length];
    const bubble = bubbleMesh(tools, unread ? AMBER : FROST, word, unread ? '#3b2405' : '#556070', word.length > 2 ? 1.5 : 1);
    const ring = Math.floor(i / 6);
    const angle = i * 2.4;
    const rest = { x: Math.cos(angle) * (0.05 + ring * 0.035), y: 0.03 + i * 0.016, z: Math.sin(angle) * (0.04 + ring * 0.03), ry: Math.sin(i * 1.9) * 0.5, rz: Math.cos(i * 2.7) * 0.35 };
    const at = 0.15 + span * Math.pow(i / count, 0.75);
    bubble.userData = { rest, at };
    group.add(bubble);
    return bubble;
  });
  const animate = (t) => pieces.forEach((bubble) => {
    const { rest, at } = bubble.userData;
    const pop = window01(t, at, 0.35);
    bubble.visible = t >= at;
    bubble.scale.setScalar(Math.max(0.001, easeOutBack(pop)));
    bubble.position.set(rest.x, rest.y + Math.sin(t * 1.4 + at * 5) * 0.004, rest.z);
    bubble.rotation.set(-0.25, rest.ry, rest.rz);
  });
  return { group, paints: [animate], switches: [0, pieces[pieces.length - 1].userData.at], prop: true, frame: 0.78, tilt: 0.3 };
}

function cartBasket(tools) {
  const group = new THREE.Group();
  const wire = soft(tools, LILAC, 0.35);
  const w = 0.2;
  const d = 0.13;
  const h = 0.11;
  const bars = 7;
  for (let i = 0; i <= bars; i += 1) {
    const x = -w / 2 + (w * i) / bars;
    [-d / 2, d / 2].forEach((z) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, h, 8), wire);
      bar.position.set(x, h / 2 + 0.06, z);
      group.add(bar);
    });
  }
  [0.06, 0.06 + h / 2, 0.06 + h].forEach((y) => {
    [-d / 2, d / 2].forEach((z) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, w, 8), wire);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, y, z);
      group.add(rail);
    });
    [-w / 2, w / 2].forEach((x) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, d, 8), wire);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(x, y, 0);
      group.add(rail);
    });
  });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 8, 24, Math.PI), wire);
  handle.position.set(-w / 2 - 0.01, 0.06 + h + 0.02, 0);
  handle.rotation.set(0, Math.PI / 2, Math.PI / 2);
  group.add(handle);
  [[-w / 2 + 0.02, -d / 2], [w / 2 - 0.02, -d / 2], [-w / 2 + 0.02, d / 2], [w / 2 - 0.02, d / 2]].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 18), tools.mat(NIGHT_DEEP, 0.5));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.018, z);
    wheel.castShadow = true;
    group.add(wheel);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.045, 6), wire);
    leg.position.set(x, 0.04, z);
    group.add(leg);
  });
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

const GOODS = [
  (tools) => {
    const bottle = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 20), soft(tools, '#3b0d1d', 0.25));
    body.position.y = 0.045;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.016, 0.045, 16), soft(tools, '#3b0d1d', 0.25));
    neck.position.y = 0.112;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.035, 20, 1, true), tools.mat('#f4ead8', 0.8));
    label.position.y = 0.045;
    bottle.add(body, neck, label);
    return bottle;
  },
  (tools) => {
    const bag = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.03), soft(tools, VIOLET, 0.6));
    body.position.y = 0.035;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 16, Math.PI), tools.mat(AMBER, 0.5));
    handle.position.y = 0.07;
    bag.add(body, handle);
    return bag;
  },
  (tools) => {
    const gift = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.05), soft(tools, AMBER, 0.5));
    box.position.y = 0.0225;
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.047, 0.01), tools.mat(VIOLET, 0.5));
    ribbon.position.y = 0.0225;
    const ribbon2 = ribbon.clone();
    ribbon2.rotation.y = Math.PI / 2;
    gift.add(box, ribbon, ribbon2);
    return gift;
  },
  (tools) => {
    const sweater = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.05), soft(tools, '#d9cfe0', 0.9));
    sweater.position.y = 0.009;
    const g = new THREE.Group();
    g.add(sweater);
    return g;
  },
];

function buildCarrito(tools, o, dur) {
  const group = new THREE.Group();
  group.add(cartBasket(tools));
  const count = Math.min(4, Math.max(1, o.items || 3));
  const span = Math.max(0.8, dur * 0.5);
  const goods = Array.from({ length: count }, (_, i) => {
    const good = GOODS[i % GOODS.length](tools);
    good.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    const rest = new THREE.Vector3(-0.06 + i * 0.045, 0.068, (i % 2 ? 0.025 : -0.02));
    good.userData = { rest, at: 0.3 + (span * i) / count };
    group.add(good);
    return good;
  });
  const badge = bubbleMesh(tools, AMBER, String(count), '#3b2405', 0.9);
  group.add(badge);
  const badgeAt = goods[goods.length - 1].userData.at + 0.45;
  const animate = (t) => {
    goods.forEach((good, i) => {
      const { rest, at } = good.userData;
      const drop = window01(t, at, 0.45);
      good.visible = t >= at;
      good.position.set(rest.x, rest.y + lerp(0.22, 0, easeOutBack(drop)), rest.z);
      good.rotation.y = lerp(0.8, i * 0.3, easeInOut(drop));
    });
    const pop = window01(t, badgeAt, 0.35);
    badge.visible = t >= badgeAt;
    badge.scale.setScalar(Math.max(0.001, easeOutBack(pop)));
    badge.position.set(0.13, 0.22 + Math.sin(t * 2) * 0.004, 0);
    badge.rotation.set(-0.2, -0.3, 0);
  };
  return { group, paints: [animate], switches: [0, badgeAt], prop: true, frame: 0.62, tilt: 0.42 };
}

function orderCardTexture(tools, o) {
  return labelTexture(tools, 900, 520, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 60);
    ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, 120, [60, 60, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#3b2405';
    ctx.font = font(800, 54);
    ctx.textBaseline = 'middle';
    ctx.fillText(o.title || 'Nuevo pedido', 48, 62);
    ctx.textAlign = 'right';
    ctx.font = font(600, 40);
    ctx.fillText(o.time || '02:14', w - 48, 62);
    ctx.textAlign = 'left';
    ctx.fillStyle = NIGHT;
    ctx.font = font(800, 58);
    ctx.fillText(o.name || 'Lucía G.', 48, 190);
    const items = o.items && o.items.length ? o.items : ['Combo Brindis', 'Envío a domicilio'];
    ctx.font = font(500, 42);
    ctx.fillStyle = '#3a4a5a';
    items.slice(0, 3).forEach((item, i) => {
      ctx.fillStyle = VIOLET;
      ctx.beginPath();
      ctx.arc(64, 272 + i * 66, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a4a5a';
      ctx.fillText(item, 96, 274 + i * 66);
    });
  });
}

function bell(tools) {
  const group = new THREE.Group();
  const points = [[0, 0.075], [0.012, 0.072], [0.022, 0.06], [0.028, 0.035], [0.034, 0.012], [0.042, 0.004], [0.042, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(points, 32), soft(tools, AMBER, 0.3));
  body.castShadow = true;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), soft(tools, AMBER, 0.3));
  clapper.position.y = -0.004;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 10), soft(tools, AMBER, 0.3));
  knob.position.y = 0.08;
  group.add(body, clapper, knob);
  return group;
}

function buildPedido(tools, o, dur) {
  const group = new THREE.Group();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.173), new THREE.MeshStandardMaterial({ map: orderCardTexture(tools, o), roughness: 0.6, transparent: true }));
  card.castShadow = true;
  group.add(card);
  const ring = bell(tools);
  group.add(ring);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 40), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, toneMapped: false }));
  group.add(halo);
  const arriveAt = Math.max(0.35, dur * 0.22);
  const animate = (t) => {
    const ringP = window01(t, 0.1, Math.max(0.6, arriveAt));
    ring.position.set(0.17, 0.11, 0.02);
    ring.rotation.z = Math.sin(t * 22) * 0.35 * (1 - ringP) + Math.sin(t * 3) * 0.05;
    halo.position.copy(ring.position).add(new THREE.Vector3(0, 0.035, -0.01));
    const wave = (t * 1.2) % 1;
    halo.scale.setScalar(0.45 + wave * 0.6);
    halo.material.opacity = (1 - wave) * 0.8;
    const p = window01(t, arriveAt, 0.6);
    card.visible = t >= arriveAt;
    card.position.set(0, lerp(0.32, 0.1, easeOutBack(p)), lerp(-0.06, 0, p));
    card.rotation.set(lerp(-0.6, -0.12, easeInOut(p)), lerp(0.4, -0.08, easeInOut(p)), 0);
  };
  return { group, paints: [animate], switches: [0, arriveAt], prop: true, frame: 0.62, tilt: 0.22 };
}

function tapeTexture(tools) {
  return labelTexture(tools, 64, 64, (ctx, w, h) => {
    ctx.fillStyle = VIOLET;
    ctx.fillRect(0, 0, w, h);
  });
}

function boxLabelTexture(tools, item) {
  return labelTexture(tools, 512, 300, (ctx, w, h) => {
    ctx.fillStyle = '#f6efe2';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 26);
    ctx.fill();
    ctx.fillStyle = NIGHT;
    ctx.font = font(800, 92);
    ctx.textBaseline = 'middle';
    ctx.fillText(item.name, 30, 104);
    ctx.font = font(600, 58);
    ctx.fillStyle = '#4b5b6b';
    ctx.fillText(item.detail || 'Pedido online', 30, 214);
  });
}

function checkBadge(tools) {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 28), soft(tools, AMBER, 0.3));
  disc.rotation.x = Math.PI / 2;
  const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ transparent: true, map: labelTexture(tools, 128, 128, (ctx) => {
    ctx.strokeStyle = '#3b2405';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(30, 68);
    ctx.lineTo(54, 92);
    ctx.lineTo(98, 40);
    ctx.stroke();
  }) }));
  tick.position.z = 0.0045;
  group.add(disc, tick);
  return group;
}

function kraftBox(tools, item, size) {
  const group = new THREE.Group();
  const [w, h, d] = size;
  const kraft = soft(tools, KRAFT, 0.85);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [kraft, kraft, kraft, kraft, kraft, kraft]);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  const tape = new THREE.MeshStandardMaterial({ map: tapeTexture(tools), roughness: 0.4 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.001, 0.002, d * 0.28), tape);
  top.position.y = h + 0.0005;
  const front = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, h * 0.5, 0.002), tape);
  front.position.set(0, h * 0.75, d / 2 + 0.0005);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.0015, 0.004, d + 0.0015), tools.mat(KRAFT_DARK, 0.9));
  edge.position.y = h;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, w * 0.42), new THREE.MeshStandardMaterial({ map: boxLabelTexture(tools, item), roughness: 0.8 }));
  label.position.set(-w * 0.08, h * 0.38, d / 2 + 0.0015);
  group.add(box, top, front, edge, label);
  const badge = checkBadge(tools);
  badge.position.set(w * 0.42, h + 0.035, d * 0.2);
  group.add(badge);
  return { group, badge };
}

function buildPaquetes(tools, o, dur) {
  const group = new THREE.Group();
  const items = o.items && o.items.length ? o.items : [{ name: 'Lucía G.' }, { name: 'Martín R.' }, { name: 'Sofía P.' }];
  const sizes = [[0.16, 0.1, 0.12], [0.13, 0.09, 0.1], [0.12, 0.08, 0.1], [0.1, 0.07, 0.08], [0.14, 0.09, 0.11], [0.11, 0.07, 0.09]];
  const slots = [[-0.09, 0, 0.02], [0.09, 0, 0.0], [-0.01, 0.1, 0.01], [0.17, 0.09, 0.0], [-0.17, 0, -0.08], [0.0, 0.18, 0.0]];
  const span = Math.max(0.8, dur * 0.45);
  const readyAt = Math.max(span + 0.4, dur * 0.62);
  const boxes = items.slice(0, 6).map((item, i) => {
    const built = kraftBox(tools, item, sizes[i]);
    const [x, y, z] = slots[i];
    built.group.userData = { rest: new THREE.Vector3(x, y, z), at: 0.1 + (span * i) / Math.max(1, items.length), ry: Math.sin(i * 2.1) * 0.25, badgeAt: readyAt + i * 0.18 };
    group.add(built.group);
    return built;
  });
  const animate = (t) => boxes.forEach(({ group: box, badge }) => {
    const { rest, at, ry, badgeAt } = box.userData;
    const drop = dropIn(t, at, 0.45);
    box.visible = t >= at;
    box.position.set(rest.x, rest.y + drop.y, rest.z);
    box.rotation.y = ry + drop.spin;
    if (!o.ready) {
      badge.visible = false;
      return;
    }
    const pop = window01(t, badgeAt, 0.35);
    badge.visible = t >= badgeAt;
    badge.scale.setScalar(Math.max(0.001, easeOutBack(pop)));
    badge.rotation.y = -box.rotation.y;
  });
  const switches = o.ready ? [0, readyAt] : [0, boxes[boxes.length - 1].group.userData.at];
  return { group, paints: [animate], switches, prop: true, frame: 0.7, tilt: 0.36 };
}

const PROP_BUILDERS = { burbujas: buildBurbujas, carrito: buildCarrito, pedido: buildPedido, paquetes: buildPaquetes };

export function buildWebsProp(tools, spec, dur) {
  return PROP_BUILDERS[spec.kind](tools, spec[spec.kind] || {}, dur);
}

function nightSky(scene) {
  scene.background = new THREE.Color(NIGHT_DEEP);
  scene.fog = new THREE.Fog(NIGHT_DEEP, 8, 17);
}

function cobbles(tools, scene) {
  tools.floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#0d1c28';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const x = col * 64 + (row % 2) * 32;
        ctx.fillStyle = (row + col) % 3 ? '#1a2c3b' : '#203547';
        ctx.beginPath();
        ctx.roundRect(x + 3, row * 32 + 3, 58, 26, 9);
        ctx.fill();
      }
    }
  });
}

function shutterTexture(tools) {
  return labelTexture(tools, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5b6b78';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = '#6f808d';
      ctx.fillRect(0, y, w, 8);
      ctx.fillStyle = '#44525e';
      ctx.fillRect(0, y + 13, w, 3);
    }
  });
}

function shutter(tools, scene, x, z, width, height, open = 0) {
  const visible = height * (1 - open);
  const mesh = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, visible, 0.04), new THREE.MeshStandardMaterial({ map: shutterTexture(tools), roughness: 0.55, metalness: 0.45 })));
  mesh.position.set(x, height - visible / 2, z);
  const box = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.22, 0.24), tools.mat('#2a3946', 0.6, 0.3)));
  box.position.set(x, height + 0.11, z + 0.08);
  scene.add(mesh, box);
}

function facade(tools, scene, x, z, width, color) {
  const wallMesh = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 4.6, 0.3), tools.mat(color, 0.85)), false, true);
  wallMesh.position.set(x, 2.3, z - 0.15);
  const ledge = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 0.4), tools.mat('#1f3242', 0.7)));
  ledge.position.set(x, 3.05, z);
  scene.add(wallMesh, ledge);
}

function streetLamp(tools, scene, x, z) {
  const pole = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 3.2, 12), tools.mat('#1b2a36', 0.5, 0.6)));
  pole.position.set(x, 1.6, z);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
  head.position.set(x, 3.25, z);
  const light = new THREE.PointLight('#ffc98a', 9, 7, 1.5);
  light.position.set(x, 3.1, z);
  scene.add(pole, head, light);
}

function glowingWindow(tools, scene, x, y, z, width, height) {
  const frame = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.12), tools.mat('#1a2a38', 0.5)));
  frame.position.set(x, y, z - 0.02);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: '#4c2a9a', toneMapped: false }));
  glass.position.set(x, y, z + 0.045);
  const phoneH = height * 0.86;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(phoneH * 0.5, phoneH), new THREE.MeshBasicMaterial({ map: storefrontTexture(tools), toneMapped: false }));
  inner.position.set(x, y, z + 0.06);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(phoneH * 0.5 + 0.08, phoneH + 0.08), new THREE.MeshBasicMaterial({ color: '#1b1438', toneMapped: false }));
  bezel.position.set(x, y, z + 0.055);
  scene.add(bezel);
  const light = new THREE.PointLight(LILAC, 14, 5, 1.4);
  light.position.set(x, y, z + 0.9);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.6, 1.6), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.22, toneMapped: false }));
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(x, 0.005, z + 0.9);
  scene.add(frame, glass, inner, light, spill);
}

function sill(tools, scene, x, z, width) {
  const body = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 1.0, 0.6), tools.mat('#13263a', 0.6)));
  body.position.set(x, 0.5, z);
  const top = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.05, 0.66), tools.mat('#22374a', 0.4)));
  top.position.set(x, 1.025, z);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.1, 0.02), new THREE.MeshBasicMaterial({ color: VIOLET, toneMapped: false }));
  strip.position.set(x, 0.12, z + 0.301);
  scene.add(body, top, strip);
}

export function buildWebsCalle(tools, scene) {
  nightSky(scene);
  cobbles(tools, scene);
  facade(tools, scene, -3.3, -2.9, 3.0, '#1c2f3f');
  facade(tools, scene, 0, -3.0, 3.6, '#172838');
  facade(tools, scene, 3.4, -2.9, 3.2, '#1e3142');
  shutter(tools, scene, -3.3, -2.7, 2.2, 2.5);
  shutter(tools, scene, 3.4, -2.7, 2.3, 2.5);
  shutter(tools, scene, 0, -2.82, 2.8, 1.0, 0.0);
  glowingWindow(tools, scene, 0, 1.95, -2.85, 2.6, 1.6);
  sill(tools, scene, 0, -1.6, 2.0);
  streetLamp(tools, scene, -1.9, -1.9);
  streetLamp(tools, scene, 2.1, -1.9);
  tools.keyLight(scene, 18);
  return { env: { room: '#0b1622', top: '#c4b5fd', side: '#f5a623' }, counterTop: new THREE.Vector3(0.05, 1.05, -1.6), glowColor: LILAC };
}

function shelf(tools, scene, x, y, z, width) {
  const board = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.35), tools.mat('#23384b', 0.6)));
  board.position.set(x, y, z);
  scene.add(board);
  for (let i = 0; i < 4; i += 1) {
    const w = 0.28 + (i % 2) * 0.08;
    const box = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, 0.2 + (i % 3) * 0.05, 0.26), soft(tools, KRAFT, 0.85)));
    box.position.set(x - width / 2 + 0.25 + i * (width / 4.2), y + 0.12 + (i % 3) * 0.025, z);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(w * 0.26, 0.005, 0.262), tools.mat(VIOLET, 0.5));
    tape.position.set(box.position.x, box.position.y + (0.2 + (i % 3) * 0.05) / 2 + 0.002, z);
    scene.add(box, tape);
  }
}

function tapeRoll(tools, scene, x, y, z) {
  const roll = tools.shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.03, 14, 30), soft(tools, VIOLET, 0.4)));
  roll.rotation.x = Math.PI / 2;
  roll.position.set(x, y + 0.03, z);
  scene.add(roll);
}

function nightWindow(tools, scene, x, y, z) {
  const frame = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.08), tools.mat('#1a2a38', 0.5)));
  frame.position.set(x, y, z);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), new THREE.MeshBasicMaterial({ color: '#16263a', toneMapped: false }));
  glass.position.set(x, y, z + 0.045);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.36, 0.02), tools.mat('#1a2a38', 0.5));
  mullion.position.set(x, y, z + 0.05);
  const transom = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.02), tools.mat('#1a2a38', 0.5));
  transom.position.set(x, y, z + 0.05);
  scene.add(frame, glass, mullion, transom);
  [[-0.4, 0.3], [0.35, -0.2], [0.1, 0.45]].forEach(([dx, dy]) => {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false }));
    dot.position.set(x + dx, y + dy, z + 0.047);
    scene.add(dot);
  });
}

function amberPendant(scene, x, y, z) {
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: NIGHT, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
  shade.position.set(x, y, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe0ac' }));
  bulb.position.set(x, y - 0.07, z);
  const light = new THREE.PointLight('#ffc98a', 6, 6, 1.6);
  light.position.set(x, y - 0.14, z);
  scene.add(shade, bulb, light);
}

function counter(tools, scene, x, z, width) {
  const body = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 1.0, 0.75), tools.mat('#13263a', 0.6)));
  body.position.set(x, 0.5, z);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.1, 0.02), new THREE.MeshBasicMaterial({ color: VIOLET, toneMapped: false }));
  strip.position.set(x, 0.12, z + 0.376);
  const top = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.05, 0.82), tools.mat('#26394c', 0.38)));
  top.position.set(x, 1.025, z);
  scene.add(body, strip, top);
}

function plankFloor(tools, scene) {
  tools.floor(scene, (ctx, w) => {
    for (let i = 0; i < 16; i += 1) {
      ctx.fillStyle = i % 2 ? '#1a2b3a' : '#1e3142';
      ctx.fillRect(0, i * 32, w, 32);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, i * 32, w, 1);
    }
  });
}

export function buildWebsMostrador(tools, scene) {
  scene.background = new THREE.Color(NIGHT_DEEP);
  scene.fog = new THREE.Fog(NIGHT_DEEP, 9, 18);
  plankFloor(tools, scene);
  tools.wall(scene, '#16293a', new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, NIGHT, new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  shelf(tools, scene, -1.7, 1.75, -2.8, 1.9);
  shelf(tools, scene, -1.7, 2.45, -2.8, 1.9);
  nightWindow(tools, scene, 1.6, 1.9, -2.95);
  counter(tools, scene, 0.3, -1.45, 2.2);
  tapeRoll(tools, scene, 1.15, 1.05, -1.35);
  [-0.4, 1.1].forEach((x) => amberPendant(scene, x, 2.9, -1.3));
  tools.keyLight(scene, 30);
  return { env: { room: '#142333', top: '#ffe3b8', side: LILAC }, counterTop: new THREE.Vector3(0.05, 1.05, -1.5), glowColor: '#ffd9a8' };
}

function glassBlock(tools, w, h, color) {
  const geo = new THREE.BoxGeometry(w, h, 0.012);
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, transmission: 0.6, thickness: 0.02, transparent: true, opacity: 0.75, emissive: color, emissiveIntensity: 0.25 }));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: LILAC }));
  const group = new THREE.Group();
  group.add(mesh, edge);
  return group;
}

export function buildWebsTaller(tools, scene) {
  scene.background = new THREE.Color(NIGHT_DEEP);
  scene.fog = new THREE.Fog(NIGHT_DEEP, 8, 16);
  plankFloor(tools, scene);
  tools.wall(scene, '#12222f', new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, NIGHT, new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const desk = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.0), tools.mat('#22364a', 0.45)));
  desk.position.set(0.2, 1.0, -1.6);
  scene.add(desk);
  [[-0.95, -1.95], [1.35, -1.95], [-0.95, -1.25], [1.35, -1.25]].forEach(([x, z]) => {
    const leg = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), tools.mat('#0f1b26', 0.4, 0.5)));
    leg.position.set(x, 0.5, z);
    scene.add(leg);
  });
  const blocks = [
    [1.6, 0.5, -0.9, 2.3, -2.6, '#c4b5fd'],
    [0.5, 0.32, -1.6, 1.75, -2.5, '#8b5cf6'],
    [0.5, 0.32, -1.0, 1.75, -2.45, '#a78bfa'],
    [0.5, 0.32, -0.4, 1.75, -2.5, '#8b5cf6'],
    [0.6, 0.4, 1.4, 2.0, -2.4, '#c4b5fd'],
    [0.42, 0.42, 1.3, 2.75, -2.55, '#a78bfa'],
  ];
  blocks.forEach(([w, h, x, y, z, color], i) => {
    const block = glassBlock(tools, w, h, color);
    block.position.set(x, y, z);
    block.rotation.set(0.04 * (i % 2 ? 1 : -1), 0.12 * (i % 3 - 1), 0);
    scene.add(block);
  });
  const spark = new THREE.PointLight(AMBER, 5, 3, 1.6);
  spark.position.set(0.2, 2.0, -2.1);
  const violet = new THREE.PointLight(VIOLET, 10, 6, 1.4);
  violet.position.set(0, 2.4, -2.0);
  amberPendant(scene, -1.2, 2.9, -1.4);
  scene.add(spark, violet);
  tools.keyLight(scene, 22);
  return { env: { room: '#101c28', top: '#c4b5fd', side: AMBER }, counterTop: new THREE.Vector3(0.05, 1.03, -1.5), glowColor: LILAC };
}

function storefrontTexture(tools) {
  return labelTexture(tools, 1024, 2048, (ctx, w, h) => {
    ctx.fillStyle = '#132a3c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = NIGHT_DEEP;
    ctx.fillRect(0, 0, w, 190);
    ctx.fillStyle = LILAC;
    ctx.beginPath();
    ctx.roundRect(60, 64, 260, 64, 32);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w - 110, 96, 34, 0, Math.PI * 2);
    ctx.fill();
    const colors = ['#2a2350', '#3a2a1a', '#1d3550', '#33224a'];
    for (let i = 0; i < 8; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 60 + col * 470;
      const y = 260 + row * 420;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.roundRect(x, y, 434, 380, 40);
      ctx.fill();
      ctx.fillStyle = i % 3 === 0 ? VIOLET : i % 3 === 1 ? '#7a1f3d' : AMBER;
      ctx.beginPath();
      ctx.roundRect(x + 170, y + 60, 90, 220, 26);
      ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.fillRect(x + 40, y + 310, 220, 22);
    }
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.roundRect(120, h - 200, w - 240, 120, 60);
    ctx.fill();
  });
}

export function buildWebsEscenarioMovil(tools, scene) {
  scene.background = new THREE.Color(NIGHT_DEEP);
  scene.fog = new THREE.Fog(NIGHT_DEEP, 9, 20);
  tools.floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#0a1823';
    ctx.fillRect(0, 0, w, h);
  });
  const phoneW = 2.2;
  const phoneD = 4.4;
  const body = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(phoneW + 0.16, 0.12, phoneD + 0.16), soft(tools, '#2b2350', 0.3)));
  body.position.set(0.05, 0.92, -2.4);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(phoneW + 0.2, 0.02, phoneD + 0.2), glowMaterial(VIOLET, 1.6));
  rim.position.set(0.05, 0.87, -2.4);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(phoneW, phoneD), new THREE.MeshStandardMaterial({ map: storefrontTexture(tools), roughness: 0.25, emissive: '#ffffff', emissiveMap: storefrontTexture(tools), emissiveIntensity: 0.55 }));
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0.05, 0.985, -2.4);
  screen.receiveShadow = true;
  const pedestal = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.86, 48), tools.mat('#0f2232', 0.5)));
  pedestal.position.set(0.05, 0.43, -2.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.02, 8, 96), glowMaterial(VIOLET, 2));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0.05, 0.03, -2.2);
  const store = new THREE.Group();
  const storeBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.36), soft(tools, '#2a3d52', 0.6));
  storeBody.position.y = 0.18;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.42), soft(tools, VIOLET, 0.5));
  awning.position.y = 0.38;
  const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false }));
  windowGlow.position.set(0, 0.2, 0.181);
  store.add(storeBody, awning, windowGlow);
  store.position.set(1.9, 2.4, -4.2);
  store.rotation.y = -0.4;
  const storeLight = new THREE.PointLight(AMBER, 4, 3, 1.5);
  storeLight.position.set(1.9, 2.6, -3.8);
  const glow = new THREE.PointLight(VIOLET, 12, 7, 1.3);
  glow.position.set(0, 2.2, -2.0);
  scene.add(pedestal, ring, body, rim, screen, store, storeLight, glow);
  tools.keyLight(scene, 24);
  return { env: { room: '#0d1a26', top: '#e9ddff', side: AMBER }, counterTop: new THREE.Vector3(0.05, 1.0, -1.5), glowColor: LILAC };
}
