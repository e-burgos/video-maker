import * as THREE from './three.module.min.js';
import { ACCENT } from './world3d-kit.js';
import { paintCode } from './world3d-code.js';
import { paintPipeline } from './world3d-devflow.js';

const DECOR_CODE = {
  kind: 'code',
  file: 'agent.ts',
  language: 'TypeScript',
  typing: false,
  lines: ['export async function run(task: Task) {', '  const plan = await agent.plan(task);', '  for (const step of plan.steps) {', '    await step.apply();', '  }', '  return tests.run();', '}'],
};
const DECOR_PIPELINE = { kind: 'pipeline', title: 'CI · main', stages: [{ name: 'Lint' }, { name: 'Tests' }, { name: 'Build' }, { name: 'Deploy' }] };

function nightCity(tools, width, height) {
  const { canvas: c, ctx, texture } = tools.canvasTexture(512, 448);
  const sky = ctx.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#05070d');
  sky.addColorStop(1, '#1a1f3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, c.width, c.height);
  let seed = 11;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let x = 0; x < c.width; ) {
    const bw = 40 + next() * 60;
    const bh = 120 + next() * 260;
    ctx.fillStyle = next() > 0.5 ? '#0b1020' : '#0e1428';
    ctx.fillRect(x, c.height - bh, bw, bh);
    for (let wy = c.height - bh + 10; wy < c.height - 8; wy += 16) {
      for (let wx = x + 6; wx < x + bw - 8; wx += 12) {
        if (next() > 0.68) {
          ctx.fillStyle = next() > 0.8 ? 'rgba(165,180,252,0.75)' : 'rgba(253,224,171,0.7)';
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    x += bw + 4;
  }
  texture.needsUpdate = true;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, color: '#9aa3b8' }));
  const frame = new THREE.Group();
  frame.add(pane);
  const bar = tools.mat('#1f2937', 0.5, 0.4);
  [[0, height / 2, width + 0.08, 0.05], [0, -height / 2, width + 0.08, 0.05], [width / 2, 0, 0.05, height], [-width / 2, 0, 0.05, height], [0, 0, 0.035, height]].forEach(([x, y, w, h]) => {
    const piece = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), bar);
    piece.position.set(x, y, 0.02);
    frame.add(piece);
  });
  return frame;
}

function decorScreen(tools, screen, w, h, px) {
  const surface = tools.canvasTexture(px[0], px[1]);
  if (screen.kind === 'code') paintCode(surface.ctx, px[0], px[1], screen, 99, 10);
  else paintPipeline(surface.ctx, px[0], px[1], screen, 99, 10);
  surface.texture.needsUpdate = true;
  const group = new THREE.Group();
  group.add(tools.slab(w + 0.05, h + 0.05, 0.035, 0.015, 0.006, tools.mat('#0d0d10', 0.3, 0.7)));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false, color: '#c7cbe0' }));
  face.position.z = 0.025;
  group.add(face);
  return group;
}

function deskLamp(tools, scene, x, z, top) {
  const metal = tools.mat('#1f2937', 0.35, 0.8);
  const base = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 32), metal));
  base.position.set(x, top + 0.02, z);
  const lower = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 12), metal));
  lower.position.set(x + 0.12, top + 0.38, z);
  lower.rotation.z = -0.35;
  const upper = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.6, 12), metal));
  upper.position.set(x + 0.42, top + 0.78, z + 0.05);
  upper.rotation.z = -1.2;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
  shade.position.set(x + 0.68, top + 0.72, z + 0.08);
  shade.rotation.z = -0.5;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }));
  bulb.position.set(x + 0.71, top + 0.66, z + 0.08);
  const light = new THREE.SpotLight('#ffb36b', 18, 4, 0.75, 0.65, 1.4);
  light.position.copy(bulb.position);
  light.target.position.set(x + 1.0, top, z + 0.2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0005;
  const warm = new THREE.PointLight('#ffb36b', 2.2, 2.6, 1.6);
  warm.position.copy(bulb.position);
  scene.add(base, lower, upper, shade, bulb, light, light.target, warm);
}

function desk(tools, scene, x, z, width, depth, top, color) {
  const board = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, depth), tools.mat(color, 0.55)));
  board.position.set(x, top - 0.025, z);
  scene.add(board);
  [-1, 1].forEach((side) => {
    const leg = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, top - 0.05, depth * 0.85), tools.mat('#111827', 0.4, 0.7)));
    leg.position.set(x + side * (width / 2 - 0.12), (top - 0.05) / 2, z);
    scene.add(leg);
  });
}

function mug(tools, scene, x, y, z) {
  const body = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.17, 28), tools.mat('#e2e8f0', 0.35)));
  body.position.set(x, y + 0.085, z);
  const handle = tools.shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 24), tools.mat('#e2e8f0', 0.35)));
  handle.position.set(x + 0.08, y + 0.09, z);
  scene.add(body, handle);
}

function keyboard(tools, scene, x, y, z) {
  const board = tools.slab(0.95, 0.3, 0.025, 0.02, 0.005, tools.mat('#1f2533', 0.45, 0.3));
  board.rotation.x = -Math.PI / 2;
  board.position.set(x, y + 0.02, z);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.24), tools.mat('#2b3345', 0.7));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(x, y + 0.036, z);
  scene.add(board, keys);
}

function plant(tools, scene, x, y, z, size = 1) {
  const pot = tools.shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13 * size, 0.1 * size, 0.24 * size, 24), tools.mat('#e5e7eb', 0.5)));
  pot.position.set(x, y + 0.12 * size, z);
  scene.add(pot);
  [0, 1, 2].forEach((i) => {
    const leaf = tools.shadowed(new THREE.Mesh(new THREE.SphereGeometry((0.15 - i * 0.03) * size, 14, 10), tools.mat('#166534', 0.8)));
    leaf.position.set(x + (i % 2 ? 0.05 : -0.04) * size, y + (0.32 + i * 0.13) * size, z);
    scene.add(leaf);
  });
}

function books(tools, scene, x, y, z) {
  const shelf = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.28), tools.mat('#3f2a1c', 0.6)));
  shelf.position.set(x, y, z);
  scene.add(shelf);
  const colors = ['#334155', ACCENT, '#7c2d12', '#0f766e', '#475569', '#a16207', '#1e3a8a'];
  let offset = -0.52;
  colors.forEach((color, i) => {
    const h = 0.24 + (i % 3) * 0.04;
    const book = tools.shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.2), tools.mat(color, 0.7)));
    book.position.set(x + offset, y + 0.02 + h / 2, z);
    offset += 0.09;
    scene.add(book);
  });
}

function biasLight(scene, x, y, z, width) {
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.025), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false }));
  strip.position.set(x, y, z);
  const light = new THREE.PointLight(ACCENT, 3.5, 3.2, 1.6);
  light.position.set(x, y + 0.3, z + 0.25);
  scene.add(strip, light);
}

function nightRoom(tools, scene, back, side) {
  scene.background = new THREE.Color('#05070c');
  scene.fog = new THREE.Fog('#05070c', 8, 16);
  tools.floor(scene, (ctx, w) => {
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#2a1f18' : '#241a14';
      ctx.fillRect(0, i * 64, w, 64);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, i * 64, w, 2);
    }
  });
  tools.wall(scene, back, new THREE.Vector3(0, 3.5, -3), 0);
  tools.wall(scene, side, new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  scene.add(new THREE.HemisphereLight('#c7d2fe', '#0b0f17', 0.35));
}

export function buildDevDesk(tools, scene) {
  nightRoom(tools, scene, '#151c2c', '#10161f');
  const top = 1.05;
  desk(tools, scene, 0.1, -1.45, 4.8, 1.2, top, '#3b2a20');
  const city = nightCity(tools, 1.5, 1.3);
  city.position.set(-2.55, 2.45, -2.97);
  scene.add(city);
  books(tools, scene, 2.55, 2.75, -2.86);
  biasLight(scene, 0, 1.25, -2.96, 2.6);
  deskLamp(tools, scene, -2.1, -1.75, top);
  keyboard(tools, scene, -0.05, top, -1.05);
  mug(tools, scene, -1.45, top, -1.15);
  plant(tools, scene, 2.25, top, -1.85, 0.9);
  tools.keyLight(scene, 22);
  return {
    env: { room: '#0b0f1a', top: '#ffd6a0', side: '#a5b4fc' },
    counterTop: new THREE.Vector3(1.3, top, -1.45),
    standTv: true,
    standSlot: new THREE.Vector3(0, top + 1.06, -1.75),
    glowColor: '#a5b4fc',
  };
}

export function buildDevTeam(tools, scene) {
  nightRoom(tools, scene, '#121826', '#0f1520');
  const top = 1.05;
  desk(tools, scene, 2.25, -1.9, 1.9, 0.8, top, '#1f2937');
  desk(tools, scene, -2.4, -0.6, 1.6, 0.8, 0.78, '#2a3142');
  [[-2.75, -0.8, DECOR_CODE], [-2.0, -0.8, DECOR_PIPELINE]].forEach(([x, z, screen]) => {
    const monitor = decorScreen(tools, screen, 0.62, 0.38, [640, 400]);
    monitor.position.set(x, 0.78 + 0.33, z);
    monitor.rotation.y = 0.45;
    scene.add(monitor);
  });
  [-1.2, 1.2].forEach((x) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.12), new THREE.MeshBasicMaterial({ color: '#e0e7ff' }));
    panel.position.set(x, 4.4, -0.6);
    const light = new THREE.PointLight('#c7d2fe', 4, 6, 1.6);
    light.position.set(x, 3.3, -0.6);
    scene.add(panel, light);
  });
  biasLight(scene, -0.25, 0.95, -2.96, 4);
  plant(tools, scene, -3.1, 0, -2.5, 1.5);
  plant(tools, scene, -3.1, 0, 0.6, 1.2);
  tools.keyLight(scene, 30);
  return { env: { room: '#0b0f1a', top: '#e0e7ff', side: '#a5b4fc' }, counterTop: new THREE.Vector3(2.15, top, -1.85), glowColor: '#a5b4fc' };
}
