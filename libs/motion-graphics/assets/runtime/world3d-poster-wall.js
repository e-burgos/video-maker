import * as THREE from './three.module.min.js';
import { easeInOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';
import { fitFont, texture, wrapText } from './world3d-draw.js';

const PAPERS = ['#fbf6e9', '#fdf0d5', '#f6eedf', '#fff6dc', '#f2e8d5'];
const BANDS = ['#e8704f', '#f0a04b', '#dc4a3a', '#3f7fc0', '#e3b43c', '#6fa25a'];
const INK = '#2b2118';
const TAPE = '#e8d7ab';
const PAPER_BACK = '#e6d8bc';
const WALL_W = 1.9;
const WALL_H = 2.15;
const PX_W = 512;
const PX_H = 680;

const noise = (i, k) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function wallSlots(count) {
  const cols = count <= 4 ? 2 : count <= 9 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  const cellW = WALL_W / cols;
  const cellH = WALL_H / rows;
  return Array.from({ length: count }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const width = Math.max(cellW * lerp(0.86, 1.04, noise(i, 1)), cellH * 0.84);
    return {
      x: -WALL_W / 2 + cellW * (col + 0.5) + (noise(i, 2) - 0.5) * cellW * 0.28,
      y: WALL_H / 2 - cellH * (row + 0.5) + (noise(i, 3) - 0.5) * cellH * 0.22,
      w: width,
      h: width * 1.3,
      rz: (noise(i, 4) - 0.5) * 0.3,
    };
  });
}

function appearOrder(count) {
  return Array.from({ length: count }, (_, i) => i).sort((a, b) => noise(a, 5) - noise(b, 5));
}

function placeholderLines(ctx, w, h, top, color) {
  ctx.fillStyle = color;
  [0.86, 0.7, 0.78].forEach((len, k) => {
    ctx.beginPath();
    ctx.roundRect(w * 0.12, top + k * h * 0.055, w * 0.76 * len, h * 0.022, h * 0.011);
    ctx.fill();
  });
}

function paintSun(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = 'rgba(128,128,128,0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(250,236,200,0.28)';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function paintCrossed(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = 'rgba(30,24,20,0.85)';
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.035;
  [[0.12, 0.2, 0.9, 0.86], [0.88, 0.18, 0.14, 0.84]].forEach(([x0, y0, x1, y1]) => {
    ctx.beginPath();
    ctx.moveTo(w * x0, h * y0);
    ctx.quadraticCurveTo(w * (x0 + x1) * 0.52, h * (y0 + y1) * 0.47, w * x1, h * y1);
    ctx.stroke();
  });
  ctx.restore();
}

function cutCorner(ctx, w, h, size) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(w - size, h);
  ctx.lineTo(w, h - size);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function titleLines(ctx, title, maxWidth, start) {
  let size = start;
  ctx.font = font(900, size);
  let lines = wrapText(ctx, title, maxWidth);
  while (size > 14 && (lines.length > 2 || lines.some((line) => ctx.measureText(line).width > maxWidth))) {
    size *= 0.92;
    ctx.font = font(900, size);
    lines = wrapText(ctx, title, maxWidth);
  }
  return { lines, size };
}

export function paintWallNote(ctx, w, h, note, index) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = PAPERS[index % PAPERS.length];
  ctx.fillRect(0, 0, w, h);
  texture(ctx, w, h, 0.08);
  const band = BANDS[index % BANDS.length];
  ctx.fillStyle = band;
  ctx.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.13);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { lines, size } = titleLines(ctx, note.title, w * 0.84, h * 0.15);
  ctx.font = font(900, size);
  lines.forEach((line, k) => ctx.fillText(line, w / 2, h * 0.34 + (k - (lines.length - 1) / 2) * size * 1.08));
  if (note.detail) {
    ctx.fillStyle = band;
    fitFont(ctx, note.detail, 700, h * 0.065, w * 0.8);
    ctx.fillText(note.detail, w / 2, h * 0.53);
  }
  placeholderLines(ctx, w, h, h * 0.66, 'rgba(43,33,24,0.22)');
  ctx.textAlign = 'left';
  if (note.worn === 'sun') paintSun(ctx, w, h);
  if (note.worn === 'crossed') paintCrossed(ctx, w, h);
  if (note.worn === 'corner') cutCorner(ctx, w, h, w * 0.3);
}

function tapeStrip(width, x, y, rz) {
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.32), new THREE.MeshStandardMaterial({ color: TAPE, roughness: 0.7, transparent: true, opacity: 0.88 }));
  tape.position.set(x, y, 0.003);
  tape.rotation.z = rz;
  return tape;
}

function liftedCorner(slot) {
  const s = slot.w * 0.3;
  const a = new THREE.Vector3(slot.w / 2 - s, -slot.h / 2, 0);
  const b = new THREE.Vector3(slot.w / 2, -slot.h / 2 + s, 0);
  const c = new THREE.Vector3(slot.w / 2, -slot.h / 2, 0);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const geometry = new THREE.BufferGeometry().setFromPoints([a.sub(mid), b.clone().sub(mid), c.sub(mid)]);
  geometry.computeVertexNormals();
  const flap = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: PAPER_BACK, roughness: 0.95, side: THREE.DoubleSide }));
  flap.position.copy(mid);
  flap.quaternion.setFromAxisAngle(b.sub(mid).normalize(), -2.0);
  return flap;
}

function wallNote(tools, note, slot, index) {
  const surface = tools.canvasTexture(PX_W, PX_H);
  paintWallNote(surface.ctx, PX_W, PX_H, note, index);
  surface.texture.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({ map: surface.texture, roughness: 0.92, transparent: true, alphaTest: 0.5 });
  const card = tools.shadowed(new THREE.Mesh(new THREE.PlaneGeometry(slot.w, slot.h), material));
  const tapeW = slot.w * 0.34;
  if (noise(index, 6) > 0.5) card.add(tapeStrip(tapeW, 0, slot.h / 2 - tapeW * 0.08, (noise(index, 7) - 0.5) * 0.3));
  else {
    card.add(tapeStrip(tapeW, -slot.w / 2 + tapeW * 0.3, slot.h / 2 - tapeW * 0.12, 0.6));
    card.add(tapeStrip(tapeW, slot.w / 2 - tapeW * 0.3, slot.h / 2 - tapeW * 0.12, -0.6));
  }
  if (note.worn === 'corner') card.add(liftedCorner(slot));
  return card;
}

function stickTimes(count, dur) {
  const first = 0.25;
  const gap = Math.max(0.18, (dur * 0.72 - first) / count);
  return Array.from({ length: count }, (_, i) => first + i * gap);
}

export function buildPosterWall(tools, o, dur) {
  const notes = o.poster.notes;
  const group = new THREE.Group();
  const slots = wallSlots(notes.length);
  const times = stickTimes(notes.length, dur);
  const order = appearOrder(notes.length);
  const cards = notes.map((note, i) => {
    const card = wallNote(tools, note, slots[i], i);
    card.userData.at = times[order.indexOf(i)];
    card.userData.z = 0.01 + order.indexOf(i) * 0.008;
    group.add(card);
    return card;
  });
  const animate = (t) => cards.forEach((card, i) => {
    const slot = slots[i];
    const p = window01(t, card.userData.at, 0.26);
    const ease = easeOutBack(p);
    card.visible = t >= card.userData.at;
    card.scale.setScalar(lerp(1.3, 1, ease));
    card.position.set(slot.x, slot.y, lerp(card.userData.z + 0.4, card.userData.z, easeInOut(p)));
    card.rotation.z = lerp(slot.rz * 3, slot.rz, ease);
  });
  return { group, paints: [animate], switches: [0, Math.max(...times)] };
}
