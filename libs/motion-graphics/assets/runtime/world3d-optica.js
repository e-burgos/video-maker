import * as THREE from './three.module.min.js';
import { ACCENT, clamp01, easeInOut, easeOutBack, lerp, window01 } from './world3d-kit.js';
import { screenPainter } from './world3d-screens.js';

export const OPTICA_PROPS = new Set(['receta', 'sobres', 'estuche', 'armazones', 'computadora']);

const OAK = '#d9b98c';
const OAK_DARK = '#b8925f';
const PETROL = '#0d2a33';
const PETROL_DEEP = '#08141b';
const KRAFT = '#c9a06a';
const INK = '#1e3a8a';
const PAPER = '#f7f3ea';
const HAND = '"Geist", "Outfit", sans-serif';

const FRAME_STYLES = {
  carey: { rim: '#6b3518', accent: '#a0582a', tube: 0.0052, metal: false },
  negro: { rim: '#111214', accent: '#2a2c30', tube: 0.0056, metal: false },
  dorado: { rim: '#c9a24a', accent: '#e3c77a', tube: 0.0024, metal: true },
  cristal: { rim: '#d7e3e6', accent: '#eef4f5', tube: 0.0048, metal: false, clear: true },
  verde: { rim: ACCENT, accent: '#7ee6cf', tube: 0.005, metal: false },
};
const STYLE_ORDER = ['carey', 'negro', 'dorado', 'cristal', 'verde'];

const geometryCache = new Map();
const cached = (key, make) => {
  if (!geometryCache.has(key)) geometryCache.set(key, make());
  return geometryCache.get(key);
};

const materialCache = new Map();
function frameMaterial(style) {
  const key = `frame:${style.rim}`;
  if (!materialCache.has(key)) {
    materialCache.set(
      key,
      style.clear
        ? new THREE.MeshPhysicalMaterial({ color: style.rim, roughness: 0.15, transparent: true, opacity: 0.55, clearcoat: 1 })
        : new THREE.MeshPhysicalMaterial({ color: style.rim, roughness: style.metal ? 0.22 : 0.32, metalness: style.metal ? 0.95 : 0.05, clearcoat: style.metal ? 0.2 : 0.9 }),
    );
  }
  return materialCache.get(key);
}

function lensMaterial() {
  return cached('lens-mat', () => new THREE.MeshPhysicalMaterial({ color: '#e9f6f4', roughness: 0.02, transparent: true, opacity: 0.18, clearcoat: 1, side: THREE.DoubleSide }));
}

function roundedOutline(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r * 0.6);
  shape.quadraticCurveTo(x + w, y + h, x + w - r * 0.6, y + h);
  shape.lineTo(x + r * 0.6, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r * 0.6);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

const LENS_W = 0.05;
const LENS_H = 0.038;
const LENS_R = 0.015;

function rimGeometry(style) {
  return cached(`rim:${style.tube}`, () => {
    const t = style.tube;
    const outer = roundedOutline(LENS_W + t * 2, LENS_H + t * 2, LENS_R + t);
    outer.holes.push(roundedOutline(LENS_W, LENS_H, LENS_R));
    const geo = new THREE.ExtrudeGeometry(outer, { depth: style.metal ? 0.0016 : 0.0045, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 14 });
    geo.translate(0, 0, -0.002);
    return geo;
  });
}

function lensGeometry() {
  return cached('lens', () => new THREE.ShapeGeometry(roundedOutline(LENS_W, LENS_H, LENS_R), 14));
}

export function glasses(styleName, folded = false) {
  const style = FRAME_STYLES[styleName] || FRAME_STYLES.carey;
  const material = frameMaterial(style);
  const group = new THREE.Group();
  const half = LENS_W / 2 + style.tube + 0.0085;
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(rimGeometry(style), material);
    rim.position.x = side * half;
    rim.castShadow = true;
    const lens = new THREE.Mesh(lensGeometry(), lensMaterial());
    lens.position.set(side * half, 0, 0.0005);
    const hingeX = side * (half + LENS_W / 2 + style.tube);
    const hinge = new THREE.Mesh(cached(`hinge:${style.tube}`, () => new THREE.BoxGeometry(0.006, 0.007, 0.008)), material);
    hinge.position.set(hingeX, LENS_H * 0.3, -0.003);
    const temple = new THREE.Mesh(cached(`temple:${style.tube}`, () => new THREE.BoxGeometry(Math.max(0.0022, style.tube * 0.7), Math.max(0.003, style.tube * 0.9), 0.135)), material);
    temple.castShadow = true;
    if (folded) {
      temple.rotation.y = side * -(Math.PI / 2 - 0.06);
      temple.position.set(hingeX - side * 0.066, LENS_H * 0.3, -0.008 - (side > 0 ? 0.005 : 0));
    } else {
      temple.position.set(hingeX + side * 0.004, LENS_H * 0.3, -0.07);
      temple.rotation.y = side * 0.05;
    }
    group.add(rim, lens, hinge, temple);
  });
  const bridge = new THREE.Mesh(cached(`bridge:${style.tube}`, () => new THREE.TorusGeometry(0.0085, Math.max(0.0016, style.tube * 0.55), 8, 18, Math.PI)), material);
  bridge.position.set(0, LENS_H * 0.18, 0);
  group.add(bridge);
  return group;
}

function paperTexture(tools, width, height, paint) {
  const surface = tools.canvasTexture(width, height);
  paint(surface.ctx, width, height);
  surface.texture.needsUpdate = true;
  return surface.texture;
}

function inkText(ctx, text, x, y, size, color = INK, weight = 500, italic = true) {
  ctx.fillStyle = color;
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${HAND}`;
  ctx.fillText(text, x, y);
}

function scribble(ctx, x, y, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  const steps = 7;
  for (let i = 1; i <= steps; i += 1) {
    const px = x + (width * i) / steps;
    ctx.quadraticCurveTo(px - width / steps / 2, y + (i % 2 ? -34 : 26), px, y + (i % 2 ? -6 : 8));
  }
  ctx.stroke();
}

function stamp(ctx, x, y, r, text) {
  ctx.save();
  ctx.strokeStyle = 'rgba(37, 70, 160, 0.78)';
  ctx.fillStyle = 'rgba(37, 70, 160, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `700 17px ${HAND}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = text.toUpperCase().split('');
  chars.forEach((char, i) => {
    const angle = -Math.PI / 2 + (i / chars.length) * Math.PI * 2;
    ctx.save();
    ctx.translate(x + Math.cos(angle) * (r - 7), y + Math.sin(angle) * (r - 7));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });
  ctx.font = `700 26px ${HAND}`;
  ctx.fillText('M.N.', x, y - 8);
  ctx.font = `600 20px ${HAND}`;
  ctx.fillText('48.215', x, y + 18);
  ctx.restore();
}

function recetaRows(o) {
  return o.rows && o.rows.length ? o.rows : [{ eye: 'OD', sph: '-1,25', cyl: '-0,50', axis: '180' }, { eye: 'OI', sph: '-1,00', cyl: '-0,75', axis: '10' }];
}

function paintReceta(ctx, w, h, o) {
  const faded = Boolean(o.faded);
  ctx.fillStyle = faded ? '#ece2c8' : PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1f2a44';
  ctx.font = `700 46px ${HAND}`;
  ctx.fillText(o.doctor || 'Dra. Paula Ríos', 60, 92);
  ctx.font = `500 24px ${HAND}`;
  ctx.fillStyle = '#4b5563';
  ctx.fillText('Médica oftalmóloga · M.N. 48.215', 60, 130);
  ctx.fillRect(60, 152, w - 120, 3);
  inkText(ctx, 'Paciente:', 60, 214, 28, '#374151', 600, false);
  inkText(ctx, o.patient || 'Laura Méndez', 200, 214, 36);
  inkText(ctx, 'Fecha:', 60, 268, 28, '#374151', 600, false);
  inkText(ctx, o.date || '12/11/2026', 160, 268, 34);
  ctx.fillStyle = '#111827';
  ctx.font = `700 40px ${HAND}`;
  ctx.fillText('Rp/', 60, 340);
  inkText(ctx, 'Anteojos', 140, 340, 38);
  const top = 376;
  const cols = [60, 220, 420, 590, w - 60];
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 2;
  [top, top + 56, top + 126, top + 196].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(cols[0], y);
    ctx.lineTo(cols[4], y);
    ctx.stroke();
  });
  cols.forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + 196);
    ctx.stroke();
  });
  ctx.fillStyle = '#374151';
  ctx.font = `600 24px ${HAND}`;
  ['Lejos', 'Esf.', 'Cil.', 'Eje'].forEach((label, i) => ctx.fillText(label, cols[i] + 18, top + 38));
  recetaRows(o).forEach((row, i) => {
    const y = top + 106 + i * 70;
    ctx.fillStyle = '#111827';
    ctx.font = `700 28px ${HAND}`;
    ctx.fillText(row.eye, cols[0] + 18, y);
    [row.sph, row.cyl, row.axis].forEach((value, k) => {
      const text = faded && k === 0 ? '¿?' : value;
      inkText(ctx, text, cols[k + 1] + 18, y, 40, faded ? 'rgba(30,58,138,0.45)' : INK);
    });
  });
  inkText(ctx, 'Cerca: adición', 60, top + 262, 28, '#374151', 600, false);
  inkText(ctx, o.add || '+2,00', 290, top + 264, 40, faded ? 'rgba(30,58,138,0.45)' : INK);
  scribble(ctx, 80, h - 130, 280, '#1e2a5a');
  ctx.fillStyle = '#6b7280';
  ctx.font = `500 20px ${HAND}`;
  ctx.fillText('Firma y sello', 90, h - 60);
  stamp(ctx, w - 170, h - 140, 96, `${o.doctor || 'Dra. Paula Ríos'} · Oftalmología · `);
  if (faded) agePaper(ctx, w, h);
}

function agePaper(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 90, 40, 0.28)';
  ctx.lineWidth = 3;
  [[0, h * 0.34, w, h * 0.3], [w * 0.52, 0, w * 0.47, h], [0, h * 0.7, w, h * 0.74]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(120, 72, 30, 0.35)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.5, 92, 0.4, Math.PI * 1.75);
  ctx.stroke();
  const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(110, 80, 30, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function crumpled(width, height, amount) {
  const geo = new THREE.PlaneGeometry(width, height, 18, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const wave = Math.sin(x * 61 + y * 17) * 0.5 + Math.sin(y * 47 - x * 23) * 0.5;
    pos.setZ(i, wave * amount + Math.abs(Math.sin(y * 9)) * amount * 0.6);
  }
  geo.computeVertexNormals();
  return geo;
}

function sheet(tools, width, height, px, paint, amount) {
  const texture = paperTexture(tools, px[0], px[1], paint);
  const geo = amount ? crumpled(width, height, amount) : new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92, side: THREE.DoubleSide }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function dropIn(t, at, len = 0.55) {
  const p = window01(t, at, len);
  return { p, y: lerp(0.22, 0, easeOutBack(p)), spin: lerp(0.5, 0, easeInOut(p)) };
}

function buildReceta(tools, o) {
  const group = new THREE.Group();
  const paper = new THREE.Group();
  const width = 0.17;
  const height = 0.24;
  paper.add(sheet(tools, width, height, [860, 1214], (ctx, w, h) => paintReceta(ctx, w, h, o), o.faded ? 0.0035 : 0.0006));
  const lift = o.faded ? 0.009 : 0.003;
  paper.position.y = lift;
  group.add(paper);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 16), tools.mat('#1f2937', 0.3, 0.7));
  pen.rotation.set(0, 0, Math.PI / 2);
  pen.rotation.y = 0.6;
  pen.position.set(0.12, 0.006, 0.05);
  pen.castShadow = true;
  group.add(pen);
  if (o.frame) {
    const spec = glasses(o.frame, true);
    spec.rotation.x = -Math.PI / 2;
    spec.position.set(0.11, 0.008, -0.06);
    spec.rotation.z = 0.4;
    group.add(spec);
  }
  const animate = (t) => {
    const drop = dropIn(t, 0.05);
    paper.position.y = lift + drop.y;
    paper.rotation.y = drop.spin;
  };
  return { group, paints: [animate], switches: [0], prop: true, frame: o.frame ? 0.27 : 0.21, tilt: 1.0 };
}

function envelopeTexture(tools, item, index) {
  return paperTexture(tools, 512, 720, (ctx, w, h) => {
    ctx.fillStyle = index % 2 ? '#c49a62' : KRAFT;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w / 2, 120);
    ctx.lineTo(w, 0);
    ctx.fill();
    ctx.fillStyle = '#3b2a18';
    ctx.font = `700 30px ${HAND}`;
    ctx.fillText('ORDEN DE TRABAJO', 40, 190);
    ctx.fillRect(40, 204, w - 80, 2);
    inkText(ctx, item.name, 40, 268, 46, '#1f2937');
    if (item.detail) inkText(ctx, item.detail, 40, 330, 34, '#1f2937', 500);
    ctx.fillStyle = 'rgba(235, 245, 248, 0.55)';
    ctx.fillRect(60, 400, w - 120, 210);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(60, 400, w - 120, 210);
    ctx.strokeStyle = '#3b2a18';
    ctx.lineWidth = 7;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(w / 2 + side * 70, 505, 58, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, 500);
    ctx.quadraticCurveTo(w / 2, 488, w / 2 + 14, 500);
    ctx.stroke();
    if (item.note) {
      ctx.fillStyle = '#fde68a';
      ctx.save();
      ctx.translate(w - 190, 40);
      ctx.rotate(0.12);
      ctx.fillRect(0, 0, 160, 130);
      inkText(ctx, item.note, 14, 76, 34, '#7c2d12', 600);
      ctx.restore();
    }
  });
}

function buildSobres(tools, o, dur) {
  const group = new THREE.Group();
  const items = o.items && o.items.length ? o.items : [{ name: 'Laura M.' }, { name: 'Martín R.' }, { name: 'Sofía L.' }];
  const span = Math.max(0.6, dur * 0.55);
  const pieces = items.map((item, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.003, 0.225), [
      tools.mat(KRAFT, 0.9),
      tools.mat(KRAFT, 0.9),
      new THREE.MeshStandardMaterial({ map: envelopeTexture(tools, item, i), roughness: 0.9 }),
      tools.mat(KRAFT, 0.9),
      tools.mat(KRAFT, 0.9),
      tools.mat(KRAFT, 0.9),
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const rest = { x: Math.sin(i * 2.3) * 0.035, z: Math.cos(i * 1.7) * 0.03, y: 0.0025 + i * 0.0045, ry: Math.sin(i * 3.1) * 0.35 };
    mesh.userData = { rest, at: 0.1 + (span * i) / Math.max(1, items.length) };
    group.add(mesh);
    return mesh;
  });
  const animate = (t) => pieces.forEach((mesh) => {
    const { rest, at } = mesh.userData;
    const drop = dropIn(t, at, 0.4);
    mesh.visible = t >= at;
    mesh.position.set(rest.x, rest.y + drop.y, rest.z);
    mesh.rotation.y = rest.ry + drop.spin;
  });
  return { group, paints: [animate], switches: [0, pieces[pieces.length - 1].userData.at], prop: true, frame: 0.3, tilt: 0.85 };
}

function tagTexture(tools, o) {
  return paperTexture(tools, 480, 280, (ctx, w, h) => {
    ctx.fillStyle = '#e8d3ad';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(46, h / 2, 16, 0, Math.PI * 2);
    ctx.fill();
    inkText(ctx, o.name || 'Laura Méndez', 86, 108, 50, '#1f2937', 600);
    ctx.fillStyle = '#12a588';
    ctx.beginPath();
    ctx.arc(104, 186, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(93, 186);
    ctx.lineTo(101, 195);
    ctx.lineTo(116, 177);
    ctx.stroke();
    ctx.fillStyle = '#0d7f69';
    ctx.font = `700 34px ${HAND}`;
    ctx.fillText(o.status || 'Listo para retirar', 140, 198);
  });
}

function caseShell(tools, color, open) {
  const shell = new THREE.Mesh(cached('case-shell', () => {
    const geo = new THREE.CapsuleGeometry(0.032, 0.11, 8, 24);
    geo.rotateZ(Math.PI / 2);
    geo.scale(1, 0.62, 1);
    return geo;
  }), new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4 }));
  shell.castShadow = true;
  shell.receiveShadow = true;
  if (open) shell.scale.y = 0.5;
  return shell;
}

function buildEstuche(tools, o, dur) {
  const group = new THREE.Group();
  const color = o.color === 'negro' ? '#1f2933' : ACCENT;
  const base = caseShell(tools, color, true);
  base.position.y = 0.011;
  group.add(base);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.05), tools.mat('#0f5c4e', 0.95));
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.0205;
  group.add(inner);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.02, -0.03);
  const lid = caseShell(tools, color, true);
  lid.position.set(0, 0.0, 0.03);
  lidPivot.add(lid);
  group.add(lidPivot);
  const specs = glasses(o.frame || 'carey', true);
  specs.rotation.x = -Math.PI / 2;
  specs.position.set(0, 0.026, 0.002);
  specs.scale.setScalar(0.92);
  group.add(specs);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.002, 0.07), tools.mat('#7ee6cf', 0.95));
  cloth.position.set(-0.075, 0.001, -0.065);
  cloth.rotation.y = 0.35;
  cloth.receiveShadow = true;
  group.add(cloth);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.096, 0.056), new THREE.MeshStandardMaterial({ map: tagTexture(tools, o), roughness: 0.9 }));
  tag.rotation.x = -Math.PI / 2;
  tag.castShadow = true;
  group.add(tag);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.05, 6), tools.mat('#8b6b3e'));
  string.rotation.set(Math.PI / 2, 0, 0.9);
  string.position.set(-0.01, 0.004, 0.05);
  group.add(string);
  const openAt = Math.max(0.3, dur * 0.18);
  const tagAt = Math.max(openAt + 0.5, dur * 0.42);
  const animate = (t) => {
    lidPivot.rotation.x = lerp(0, -1.95, easeInOut(window01(t, openAt, 0.7)));
    const p = window01(t, tagAt, 0.45);
    tag.visible = t >= tagAt;
    tag.position.set(0.035, 0.003 + lerp(0.12, 0, easeOutBack(p)), 0.078);
    tag.rotation.z = lerp(0.9, 0.12, easeInOut(p));
  };
  return { group, paints: [animate], switches: [0, tagAt], prop: true, frame: 0.27, tilt: 0.62 };
}

function velvetTray(tools, width, depth) {
  const tray = new THREE.Group();
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, 0.008, depth), tools.mat('#0a3a34', 0.98));
  bottom.receiveShadow = true;
  tray.add(bottom);
  const rim = tools.mat('#0b4038', 0.95);
  [[0, depth / 2, width, 0.012], [0, -depth / 2, width, 0.012], [width / 2, 0, 0.012, depth], [-width / 2, 0, 0.012, depth]].forEach(([x, z, w, d]) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, d), rim);
    side.position.set(x, 0.01, z);
    side.castShadow = true;
    tray.add(side);
  });
  return tray;
}

function buildArmazones(tools, o, dur) {
  const group = new THREE.Group();
  const styles = o.frames && o.frames.length ? o.frames : ['carey', 'dorado', 'negro', 'cristal'];
  const cols = styles.length > 4 ? 3 : 2;
  const rows = Math.ceil(styles.length / cols);
  const tray = velvetTray(tools, 0.2 * cols + 0.04, 0.16 * rows + 0.06);
  group.add(tray);
  const pieces = styles.map((style, i) => {
    const spec = glasses(style, true);
    const col = i % cols;
    const row = Math.floor(i / cols);
    spec.rotation.x = -0.42;
    spec.position.set((col - (cols - 1) / 2) * 0.2, 0.032, (row - (rows - 1) / 2) * 0.16 + 0.02);
    spec.userData.rest = spec.position.clone();
    group.add(spec);
    return spec;
  });
  const pick = Number.isInteger(o.pick) ? pieces[o.pick] : null;
  const pickAt = Math.max(0.5, dur * 0.4);
  const animate = (t) => {
    if (!pick) return;
    const p = easeInOut(window01(t, pickAt, 0.8));
    const rest = pick.userData.rest;
    pick.position.set(lerp(rest.x, 0, p), lerp(rest.y, 0.09, p), lerp(rest.z, 0.06, p));
    pick.rotation.x = lerp(-0.42, -0.08, p);
  };
  return { group, paints: [animate], switches: pick ? [0, pickAt] : [0], prop: true, frame: 0.2 * cols + 0.08, tilt: 0.7 };
}

function monitorScreen(tools, screen, dur) {
  const width = 1600;
  const height = 1000;
  const surface = tools.canvasTexture(width, height);
  const painter = screenPainter(screen || { kind: 'pos', items: [{ name: 'Armazón carey' }] }, dur);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.625), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false }));
  const paint = (t) => {
    painter(surface.ctx, width, height, t);
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint, switches: painter.switches || [] };
}

function keyboard(tools) {
  const group = new THREE.Group();
  const base = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.16), tools.mat('#e5e7eb', 0.5, 0.3)));
  base.position.y = 0.009;
  group.add(base);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.13), tools.mat('#cbd5e1', 0.6));
  keys.rotation.x = -Math.PI / 2;
  keys.position.y = 0.0185;
  group.add(keys);
  return group;
}

function buildComputadora(tools, o, dur, spec) {
  const group = new THREE.Group();
  const shellMat = tools.mat('#e5e7eb', 0.35, 0.6);
  const foot = tools.slab(0.3, 0.2, 0.014, 0.05, 0.006, shellMat);
  foot.rotation.x = -Math.PI / 2;
  foot.position.set(0, 0.007, -0.12);
  const neck = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.03), shellMat));
  neck.position.set(0, 0.17, -0.16);
  neck.rotation.x = -0.12;
  const monitor = new THREE.Group();
  monitor.position.set(0, 0.48, -0.12);
  monitor.rotation.x = -0.06;
  monitor.add(tools.slab(1.06, 0.72, 0.035, 0.025, 0.008, tools.mat('#111827', 0.3, 0.5)));
  const chin = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.06), tools.mat('#e5e7eb', 0.35, 0.6));
  chin.position.set(0, -0.33, 0.029);
  monitor.add(chin);
  const live = monitorScreen(tools, spec.screen, dur);
  live.mesh.position.set(0, 0.025, 0.03);
  monitor.add(live.mesh);
  const keys = keyboard(tools);
  keys.position.set(-0.05, 0, 0.22);
  const mouse = tools.shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.03, 6, 12), tools.mat('#e5e7eb', 0.4, 0.3)));
  mouse.rotation.x = Math.PI / 2;
  mouse.scale.set(1, 1, 0.5);
  mouse.position.set(0.32, 0.012, 0.24);
  group.add(foot, neck, monitor, keys, mouse);
  return { group, paints: [live.paint], switches: live.switches, prop: true, monitor: true, frame: 1.0, focusY: 0.5, glow: true };
}

const PROP_BUILDERS = { receta: buildReceta, sobres: buildSobres, estuche: buildEstuche, armazones: buildArmazones, computadora: buildComputadora };

export function buildOpticaProp(tools, spec, dur) {
  return PROP_BUILDERS[spec.kind](tools, spec[spec.kind] || {}, dur, spec);
}

const HALF_FOV = Math.atan(Math.tan((50 * Math.PI) / 360) * (9 / 16));

function monitorPose(shot, main, t, dur) {
  const p = easeInOut(clamp01(t / dur));
  const focus = main.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, main.focusY, -0.1));
  const base = (main.frame / 2 / Math.tan(HALF_FOV)) * 1.02;
  const pull = shot === 'dolly-in' ? lerp(1.4, 1.0, p) : lerp(1.04, 0.98, p);
  const angle = shot === 'orbit' ? lerp(-0.35, 0.35, p) : lerp(0.08, 0.02, p);
  const distance = base * pull;
  const position = new THREE.Vector3(focus.x + Math.sin(angle) * distance, focus.y + 0.06, focus.z + Math.cos(angle) * distance);
  return { position, look: focus };
}

export function opticaPropPose(shot, main, t, dur) {
  if (main.monitor) return monitorPose(shot, main, t, dur);
  const p = easeInOut(clamp01(t / dur));
  const focus = main.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, main.lift || 0, 0));
  const base = (main.frame / 2 / Math.tan(HALF_FOV)) * 1.05;
  const pull = shot === 'dolly-in' ? lerp(1.55, 1.0, p) : lerp(1.08, 0.98, p);
  const angle = shot === 'orbit' ? lerp(-0.5, 0.5, p) : lerp(0.12, 0.02, p);
  const distance = base * pull;
  const elevation = main.tilt || 0.72;
  const position = new THREE.Vector3(
    focus.x + Math.sin(angle) * Math.cos(elevation) * distance,
    focus.y + Math.sin(elevation) * distance,
    focus.z + Math.cos(angle) * Math.cos(elevation) * distance,
  );
  const look = focus.clone().add(new THREE.Vector3(0, 0, -main.frame * 0.16));
  return { position, look };
}

function frameShelves(tools, scene, x, width, rows, z, styles) {
  const panel = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, rows * 0.32 + 0.3, 0.08), tools.mat(OAK, 0.6)));
  panel.position.set(x, 0.75 + (rows * 0.32) / 2, z - 0.06);
  scene.add(panel);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(width, rows * 0.32), new THREE.MeshBasicMaterial({ color: '#fff3da', toneMapped: false }));
  glow.position.set(x, 0.75 + (rows * 0.32) / 2, z - 0.015);
  scene.add(glow);
  const perRow = Math.floor(width / 0.2);
  for (let r = 0; r < rows; r += 1) {
    const y = 0.9 + r * 0.32;
    const board = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 0.02, 0.16), tools.mat(OAK_DARK, 0.5)));
    board.position.set(x, y - 0.05, z + 0.06);
    scene.add(board);
    for (let k = 0; k < perRow; k += 1) {
      const spec = glasses(styles[(r * 3 + k) % styles.length], false);
      spec.scale.setScalar(1.15);
      spec.position.set(x - width / 2 + 0.1 + k * 0.2, y + 0.008, z + 0.1);
      spec.rotation.y = Math.sin(r + k) * 0.08;
      scene.add(spec);
    }
  }
  const light = new THREE.PointLight('#ffd9a8', 5, 3.2, 1.6);
  light.position.set(x, 0.75 + rows * 0.32, z + 0.7);
  scene.add(light);
}

function opticaCounter(tools, scene, x, z, width) {
  const body = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 1.0, 0.75), tools.mat(PETROL, 0.6)));
  body.position.set(x, 0.5, z);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.1, 0.02), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }));
  strip.position.set(x, 0.12, z + 0.376);
  const top = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.05, 0.82), tools.mat(OAK, 0.38)));
  top.position.set(x, 1.025, z);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), tools.mat('#2a4a46', 0.98));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(x - 0.25, 1.051, z - 0.05);
  mat.receiveShadow = true;
  scene.add(body, strip, top, mat);
}

function mirror(tools, scene, x, z, rotationY) {
  const frame = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.9, 0.05), tools.mat(OAK, 0.5)));
  frame.position.set(x, 1.15, z);
  frame.rotation.y = rotationY;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.8), new THREE.MeshStandardMaterial({ color: '#cfe0e4', roughness: 0.04, metalness: 1 }));
  glass.position.set(x + Math.sin(rotationY) * 0.03, 1.15, z + Math.cos(rotationY) * 0.03);
  glass.rotation.y = rotationY;
  scene.add(frame, glass);
}

function stool(tools, scene, x, z) {
  const seat = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 28), tools.mat(ACCENT, 0.85)));
  seat.position.set(x, 0.66, z);
  const leg = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.62, 12), tools.mat(OAK_DARK, 0.5)));
  leg.position.set(x, 0.31, z);
  scene.add(seat, leg);
}

function warmPendant(scene, x, y, z) {
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 0.22, 32, 1, true), new THREE.MeshStandardMaterial({ color: PETROL, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
  shade.position.set(x, y, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe0ac' }));
  bulb.position.set(x, y - 0.08, z);
  const light = new THREE.PointLight('#ffc98a', 7, 6, 1.6);
  light.position.set(x, y - 0.15, z);
  scene.add(shade, bulb, light);
}

function oakFloor(tools, scene) {
  tools.floor(scene, (ctx, w) => {
    for (let i = 0; i < 16; i += 1) {
      ctx.fillStyle = i % 2 ? '#cfc6b8' : '#d8d0c3';
      ctx.fillRect(0, i * 32, w, 32);
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, i * 32, w, 1);
    }
  });
}

export function buildOpticaSalon(tools, scene) {
  scene.background = new THREE.Color('#10171b');
  scene.fog = new THREE.Fog('#10171b', 9, 18);
  oakFloor(tools, scene);
  tools.wall(scene, '#efe8dc', new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, PETROL, new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const wainscot = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.72), tools.mat(PETROL, 0.7));
  wainscot.position.set(0, 0.36, -2.99);
  scene.add(wainscot);
  frameShelves(tools, scene, -1.55, 1.8, 5, -2.92, STYLE_ORDER);
  frameShelves(tools, scene, 1.6, 1.6, 5, -2.92, ['dorado', 'carey', 'negro', 'verde', 'cristal']);
  mirror(tools, scene, -3.5, -1.2, Math.PI / 2);
  stool(tools, scene, -2.6, -0.6);
  opticaCounter(tools, scene, 0.3, -1.45, 2.2);
  [-0.6, 1.2].forEach((x) => warmPendant(scene, x, 2.9, -1.3));
  tools.keyLight(scene, 40);
  return { env: { room: '#2b2420', top: '#ffe3b8', side: '#7ee6cf' }, counterTop: new THREE.Vector3(0.05, 1.05, -1.5), glowColor: '#ffd9a8' };
}

function lensometer(tools, scene, x, z, top) {
  const body = tools.mat('#e5e7eb', 0.4, 0.2);
  const dark = tools.mat('#1f2937', 0.4, 0.5);
  const base = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.26), body));
  base.position.set(x, top + 0.03, z);
  const column = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), body));
  column.position.set(x, top + 0.23, z - 0.06);
  const tube = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 24), body));
  tube.rotation.x = Math.PI / 2.6;
  tube.position.set(x, top + 0.42, z + 0.03);
  const eyepiece = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 20), dark));
  eyepiece.rotation.x = Math.PI / 2.6;
  eyepiece.position.set(x, top + 0.5, z + 0.12);
  const rest = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), dark));
  rest.position.set(x, top + 0.18, z + 0.04);
  scene.add(base, column, tube, eyepiece, rest);
}

function edger(tools, scene, x, z, top) {
  const box = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.34), tools.mat('#f3f4f6', 0.45, 0.1)));
  box.position.set(x, top + 0.14, z);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 28, 1, false, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: '#dbeafe', roughness: 0.05, transparent: true, opacity: 0.35 }));
  lid.rotation.z = Math.PI / 2;
  lid.position.set(x, top + 0.28, z);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }));
  panel.position.set(x + 0.12, top + 0.16, z + 0.171);
  scene.add(box, lid, panel);
}

function benchLamp(tools, scene, x, z, top) {
  const metal = tools.mat('#e5e7eb', 0.35, 0.6);
  const arm = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.7, 12), metal));
  arm.position.set(x, top + 0.35, z);
  const reach = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12), metal));
  reach.rotation.z = Math.PI / 2.4;
  reach.position.set(x + 0.22, top + 0.72, z);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.4, side: THREE.DoubleSide }));
  shade.position.set(x + 0.45, top + 0.72, z);
  const light = new THREE.SpotLight('#fff1d6', 16, 3, 0.8, 0.6, 1.4);
  light.position.set(x + 0.45, top + 0.66, z);
  light.target.position.set(x + 0.6, top, z + 0.2);
  light.castShadow = true;
  scene.add(arm, reach, shade, light, light.target);
}

function envelopeShelf(tools, scene, x, y, z) {
  const shelf = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.3), tools.mat(OAK_DARK, 0.6)));
  shelf.position.set(x, y, z);
  scene.add(shelf);
  for (let i = 0; i < 9; i += 1) {
    const env = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.24, 0.18), tools.mat(i % 2 ? KRAFT : '#bf955d', 0.9)));
    env.position.set(x - 0.6 + i * 0.12 + (i > 4 ? 0.1 : 0), y + 0.135, z);
    env.rotation.z = Math.sin(i * 1.7) * 0.12;
    scene.add(env);
  }
}

export function buildOpticaTaller(tools, scene) {
  scene.background = new THREE.Color('#0f1416');
  scene.fog = new THREE.Fog('#0f1416', 8, 16);
  tools.floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#9aa3a6';
    ctx.fillRect(0, 0, w, h);
  });
  tools.wall(scene, '#e6ece9', new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, '#cfd9d6', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const top = 1.0;
  const bench = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.05, 1.0), tools.mat('#f5f5f4', 0.4)));
  bench.position.set(0, top - 0.025, -1.6);
  const cabinet = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.5, top - 0.05, 0.9), tools.mat(PETROL, 0.6)));
  cabinet.position.set(0, (top - 0.05) / 2, -1.62);
  const workMat = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), tools.mat('#0f6b5a', 0.95));
  workMat.rotation.x = -Math.PI / 2;
  workMat.position.set(0.05, top + 0.002, -1.4);
  workMat.receiveShadow = true;
  scene.add(bench, cabinet, workMat);
  lensometer(tools, scene, -1.1, -1.75, top);
  edger(tools, scene, 1.15, -1.8, top);
  benchLamp(tools, scene, -0.7, -1.95, top);
  envelopeShelf(tools, scene, 0.2, 2.1, -2.84);
  envelopeShelf(tools, scene, 0.2, 2.6, -2.84);
  tools.keyLight(scene, 38);
  return { env: { room: '#d1d5db', top: '#fff7e6', side: '#7ee6cf' }, counterTop: new THREE.Vector3(0.05, top, -1.45), glowColor: '#fff1d6' };
}

function phoropter(tools, scene, x, y, z) {
  const metal = tools.mat('#d1d5db', 0.35, 0.7);
  const dark = tools.mat('#111827', 0.45, 0.4);
  const group = new THREE.Group();
  const bar = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), metal));
  group.add(bar);
  [-1, 1].forEach((side) => {
    const housing = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 40), dark));
    housing.rotation.x = Math.PI / 2;
    housing.position.set(side * 0.17, -0.1, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 40), metal);
    ring.position.set(side * 0.17, -0.1, 0.05);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }));
    eye.position.set(side * 0.17, -0.1, 0.051);
    group.add(housing, ring, eye);
  });
  const arm = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 14), metal));
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.7, 0.1, -0.1);
  group.add(arm);
  group.position.set(x, y, z);
  scene.add(group);
}

function examChair(tools, scene, x, z) {
  const leather = tools.mat('#1c2a30', 0.55, 0.1);
  const seat = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.6), leather));
  seat.position.set(x, 0.62, z);
  const back = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.14), leather));
  back.position.set(x, 1.1, z + 0.3);
  back.rotation.x = -0.15;
  const base = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 0.55, 24), tools.mat('#cbd5e1', 0.35, 0.6)));
  base.position.set(x, 0.28, z);
  scene.add(seat, back, base);
}

function acuityChart(tools, scene, x, y, z) {
  const texture = paperTexture(tools, 512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#f8fbfb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0b1e2b';
    ctx.textAlign = 'center';
    [['E', 170], ['F P', 104], ['T O Z', 72], ['L P E D', 52], ['P E C F D', 38], ['E D F C Z P', 28]].forEach(([line, size], i) => {
      ctx.font = `700 ${size}px "Sora", sans-serif`;
      ctx.fillText(line, w / 2, 170 + i * 82 + (i ? 0 : 0));
    });
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  panel.position.set(x, y, z);
  const glow = new THREE.PointLight('#e6fffa', 3, 3, 1.6);
  glow.position.set(x, y, z + 0.6);
  scene.add(panel, glow);
}

export function buildOpticaGabinete(tools, scene) {
  scene.background = new THREE.Color(PETROL_DEEP);
  scene.fog = new THREE.Fog(PETROL_DEEP, 7, 14);
  tools.floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#1b2a30';
    ctx.fillRect(0, 0, w, h);
  });
  tools.wall(scene, '#16404c', new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, '#0d2530', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const ledStrip = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.025), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }));
  ledStrip.position.set(0, 0.05, -2.98);
  scene.add(ledStrip);
  const led = new THREE.PointLight(ACCENT, 3, 4, 1.6);
  led.position.set(0, 0.3, -2.6);
  scene.add(led);
  acuityChart(tools, scene, 0.9, 1.85, -2.97);
  examChair(tools, scene, -0.95, -0.7);
  phoropter(tools, scene, -0.95, 1.5, -1.05);
  const desk = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.7), tools.mat(OAK, 0.45)));
  desk.position.set(0.6, 1.0, -1.5);
  const legs = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 0.6), tools.mat(PETROL, 0.6)));
  legs.position.set(0.6, 0.48, -1.5);
  scene.add(desk, legs);
  warmPendant(scene, 0.6, 2.7, -1.4);
  tools.keyLight(scene, 34);
  return { env: { room: '#0b1e2b', top: '#e6fffa', side: ACCENT }, counterTop: new THREE.Vector3(0.45, 1.025, -1.5), glowColor: '#7ee6cf' };
}
