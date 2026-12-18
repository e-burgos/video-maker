import * as THREE from './three.module.min.js';
import { ACCENT, clamp01, easeInOut, easeOutBack, lerp, window01 } from './world3d-kit.js';
import { aiTimeline, publishTimeline, screenPainter, withPower } from './world3d-screens.js';
import { fichaTimeline } from './world3d-ficha.js';
import { loadPeople, placeRealPeople } from './world3d-people.js';
import { paintPublishedCheck, paintReprintCard, priceEditTimeline } from './world3d-prices.js';
import { DEV_SCREENS, devPublishMoment } from './world3d-devflow.js';
import { buildDevDesk, buildDevTeam } from './world3d-dev-sets.js';
import { WEBS_PROPS, buildWebsCalle, buildWebsEscenarioMovil, buildWebsMostrador, buildWebsProp, buildWebsTaller } from './world3d-webs.js';
import { buildPosterWall } from './world3d-poster-wall.js';
import { SITE_PROPS, buildSiteProp, collectSiteImages, loadSiteImages } from './world3d-sitios.js';
import { collectCapturaImages, useCapturaImages } from './world3d-captura.js';
import { OPTICA_PROPS, buildOpticaGabinete, buildOpticaProp, buildOpticaSalon, buildOpticaTaller, opticaPropPose } from './world3d-optica.js';

const canvas = document.getElementById('w3d-canvas');
const dataNode = document.getElementById('w3d-data');
const DATA = dataNode ? JSON.parse(dataNode.textContent || '{"scenes":[]}') : { scenes: [] };
const WIDTH = canvas ? canvas.width : 1080;
const HEIGHT = canvas ? canvas.height : 1920;
const PORTRAIT = HEIGHT > WIDTH;
const FADE_IN = 0.3;


const renderer = canvas ? new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }) : null;
if (renderer) {
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

const mat = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const shadowed = (mesh, cast = true, receive = true) => {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
};

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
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

function slab(w, h, depth, r, bevel, material) {
  const geo = new THREE.ExtrudeGeometry(roundedRect(w, h, r), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12 });
  geo.translate(0, 0, -depth / 2);
  return shadowed(new THREE.Mesh(geo, material));
}

function canvasTexture(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas: c, ctx: c.getContext('2d'), texture };
}

function environmentFor(tint) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: tint.room, side: THREE.BackSide })));
  [[tint.top, 0, 2.8, 0, 3, 0.6, 0], [tint.side, -5.9, 1.5, 0, 3, 2, Math.PI / 2], ['#9fd8ff', 5.9, 1.5, -2, 2, 1.5, -Math.PI / 2]].forEach(([color, x, y, z, w, h, ry]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    env.add(m);
  });
  return new THREE.PMREMGenerator(renderer).fromScene(env, 0.04).texture;
}

function keyLight(scene, intensity) {
  scene.add(new THREE.HemisphereLight('#ffe9d2', '#1b2230', 0.55));
  const key = new THREE.SpotLight('#fff1dc', intensity, 16, 0.62, 0.7, 1.4);
  key.position.set(1.6, 4.4, 3.4);
  key.target.position.set(-0.2, 1.2, -1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.radius = 6;
  scene.add(key, key.target);
}

function floor(scene, painter) {
  const { canvas: c, ctx, texture } = canvasTexture(512, 512);
  painter(ctx, c.width, c.height);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 8);
  const mesh = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 })), false, true);
  mesh.rotation.x = -Math.PI / 2;
  scene.add(mesh);
}

function wall(scene, color, position, rotationY, width = 16) {
  const mesh = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(width, 7), mat(color, 0.9)), false, true);
  mesh.position.copy(position);
  mesh.rotation.y = rotationY;
  scene.add(mesh);
}

function pendant(scene, x, z) {
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
  shade.position.set(x, 3.05, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
  bulb.position.set(x, 2.95, z);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.2), mat('#111'));
  cord.position.set(x, 3.75, z);
  const light = new THREE.PointLight('#ffb36b', 9, 7, 1.6);
  light.position.set(x, 2.85, z);
  scene.add(shade, bulb, cord, light);
}

function counter(scene, x, z, body, top) {
  const group = new THREE.Group();
  group.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.7), mat(body, 0.5))));
  const slabTop = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.78), new THREE.MeshStandardMaterial({ color: top, roughness: 0.18 })));
  slabTop.position.y = 0.525;
  group.add(slabTop);
  group.position.set(x, 0.5, z);
  scene.add(group);
  return group;
}

function buildCafe(scene) {
  scene.background = new THREE.Color('#0b0f17');
  scene.fog = new THREE.Fog('#0b0f17', 8, 16);
  floor(scene, (ctx, w) => {
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#5a3c28' : '#4e3322';
      ctx.fillRect(0, i * 64, w, 64);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, i * 64, w, 2);
    }
  });
  wall(scene, '#243241', new THREE.Vector3(0, 3.5, -3), 0);
  const wainscot = shadowed(new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 0.06), mat('#3b2618', 0.6)), false, true);
  wainscot.position.set(0, 0.55, -2.97);
  scene.add(wainscot);
  wall(scene, '#6b3f2a', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const bar = counter(scene, 2.25, -1.9, '#2b1b12', '#e7e2dc');
  const machine = slab(0.55, 0.42, 0.34, 0.04, 0.01, mat('#c0c4c8', 0.25, 0.9));
  machine.position.set(-0.45, 0.78, -0.12);
  bar.add(machine);
  [-0.05, 0.15, 0.35].forEach((x, i) => {
    const cup = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.09, 24), mat(i % 2 ? '#f5f5f4' : ACCENT, 0.3)));
    cup.position.set(x, 0.595, 0.12 + (i % 2) * 0.1);
    bar.add(cup);
  });
  [-1.4, 0.2, 1.8].forEach((x) => pendant(scene, x, -0.6));
  keyLight(scene, 70);
  return { env: { room: '#1a1410', top: '#ffd6a0', side: '#ffe8c8' }, counterTop: new THREE.Vector3(2.15, 1.05, -1.85) };
}

function buildStore(scene) {
  scene.background = new THREE.Color('#0e1218');
  scene.fog = new THREE.Fog('#0e1218', 9, 18);
  floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#d7dbe0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 128, 0);
      ctx.lineTo(i * 128, h);
      ctx.moveTo(0, i * 128);
      ctx.lineTo(w, i * 128);
      ctx.stroke();
    }
  });
  wall(scene, '#e8e4dc', new THREE.Vector3(0, 3.5, -3), 0);
  wall(scene, '#cfd8dc', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  const colors = ['#ef4444', '#f59e0b', '#22c55e', ACCENT, '#a855f7', '#f97316'];
  [-2.9, -2.1].forEach((z, row) => {
    const shelf = new THREE.Group();
    for (let level = 0; level < 4; level += 1) {
      const board = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 1.6), mat('#9ca3af', 0.4, 0.6)));
      board.position.y = 0.3 + level * 0.5;
      shelf.add(board);
      for (let k = 0; k < 5; k += 1) {
        const box = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.22), mat(colors[(k + level + row) % colors.length], 0.6)));
        box.position.set(0, 0.48 + level * 0.5, -0.6 + k * 0.3);
        shelf.add(box);
      }
    }
    shelf.position.set(-3.2, 0, z + 1.6);
    scene.add(shelf);
  });
  counter(scene, 2.25, -1.9, '#1f2937', '#f8fafc');
  [-1.2, 1.2].forEach((x) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
    panel.position.set(x, 3.6, -0.4);
    panel.rotation.x = Math.PI / 2;
    scene.add(panel);
    const light = new THREE.PointLight('#ffffff', 10, 8, 1.5);
    light.position.set(x, 3.4, -0.4);
    scene.add(light);
  });
  keyLight(scene, 55);
  return { env: { room: '#d6d3d1', top: '#ffffff', side: '#f1f5f9' }, counterTop: new THREE.Vector3(2.15, 1.05, -1.85) };
}

function buildOffice(scene) {
  scene.background = new THREE.Color('#0c1220');
  scene.fog = new THREE.Fog('#0c1220', 9, 18);
  floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#3b4656';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((i * 97) % w, (i * 61) % h, 3, 3);
    }
  });
  wall(scene, '#e2e8f0', new THREE.Vector3(0, 3.5, -3), 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', roughness: 0.05, transparent: true, opacity: 0.18 }));
  glass.position.set(-3.6, 3.5, 0);
  glass.rotation.y = Math.PI / 2;
  scene.add(glass);
  [[-1.6, 1.2], [1.6, 1.4]].forEach(([x, z]) => {
    const desk = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.7), mat('#f5f5f4', 0.35)));
    desk.position.set(x, 0.75, z - 3.2);
    scene.add(desk);
    [-0.6, 0.6].forEach((dx) => {
      const leg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.75, 0.6), mat('#334155', 0.4, 0.6)));
      leg.position.set(x + dx, 0.375, z - 3.2);
      scene.add(leg);
    });
  });
  const pot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 24), mat('#f8fafc', 0.4)));
  pot.position.set(-2.8, 0.2, -2.4);
  scene.add(pot);
  [0, 1, 2, 3].forEach((i) => {
    const leaf = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.22 - i * 0.03, 16, 12), mat('#15803d', 0.8)));
    leaf.position.set(-2.8 + (i % 2) * 0.1, 0.55 + i * 0.22, -2.4);
    scene.add(leaf);
  });
  counter(scene, 2.25, -1.9, '#e2e8f0', '#ffffff');
  [-1, 1.4].forEach((x) => {
    const light = new THREE.PointLight('#f8fafc', 9, 8, 1.5);
    light.position.set(x, 3.3, 0);
    scene.add(light);
  });
  keyLight(scene, 55);
  return { env: { room: '#cbd5e1', top: '#ffffff', side: '#dbeafe' }, counterTop: new THREE.Vector3(2.15, 1.05, -1.85) };
}

function buildStudio(scene) {
  scene.background = new THREE.Color('#0a0f1c');
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.95, side: THREE.BackSide }));
  cyc.receiveShadow = true;
  scene.add(cyc);
  const ground = shadowed(new THREE.Mesh(new THREE.CircleGeometry(14, 64), mat('#111827', 0.9)), false, true);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const podium = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.3, 64), new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.4, clearcoat: 0.8 })));
  podium.position.set(0, 0.15, -1.6);
  scene.add(podium);
  const rim = new THREE.SpotLight(ACCENT, 60, 14, 0.5, 0.8, 1.3);
  rim.position.set(-3, 3.5, -4);
  rim.target.position.set(0, 1, -1.6);
  scene.add(rim, rim.target);
  keyLight(scene, 60);
  return { env: { room: '#0f172a', top: '#ffffff', side: ACCENT }, counterTop: new THREE.Vector3(0, 1.45, -1.6), standTv: true };
}

function tileTexture(base, grout, repeatX, repeatY) {
  const { canvas: c, ctx, texture } = canvasTexture(256, 256);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, c.width, c.height);
  for (let r = 0; r < 4; r += 1) {
    for (let k = 0; k < 2; k += 1) {
      ctx.fillStyle = base;
      ctx.fillRect(k * 128 + 3, r * 64 + 3, 122, 58);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(k * 128 + 6, r * 64 + 6, 116, 8);
    }
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function tiledWall(group, z, width, color) {
  const upper = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(width, 5.8), new THREE.MeshStandardMaterial({ map: tileTexture('#f4f4f2', '#c9ccd0', width / 1.2, 5.8 / 0.6), roughness: 0.35 })), false, true);
  upper.position.set(0, 4.1, z);
  const band = shadowed(new THREE.Mesh(new THREE.BoxGeometry(width, 1.2, 0.05), mat(color, 0.5)), false, true);
  band.position.set(0, 0.6, z + 0.02);
  group.add(upper, band);
}

function vitrine(group, x, z) {
  const base = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.8), mat('#7f1d1d', 0.5)));
  base.position.set(x, 0.45, z);
  const top = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.85), mat('#d4d4d8', 0.25, 0.85)));
  top.position.set(x, 0.92, z);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.7), new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', roughness: 0.05, transparent: true, opacity: 0.22 }));
  glass.position.set(x, 1.16, z);
  group.add(base, top, glass);
  [-0.85, -0.3, 0.25, 0.8].forEach((dx, i) => {
    const tray = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.45), mat('#f8fafc', 0.4)));
    tray.position.set(x + dx, 0.97, z);
    const cut = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 12), mat(i % 2 ? '#b91c1c' : '#c2410c', 0.55)));
    cut.scale.set(1.2, 0.35, 0.9);
    cut.position.set(x + dx, 1.02, z);
    group.add(tray, cut);
  });
  const light = new THREE.PointLight('#fff7ed', 2.4, 2, 1.5);
  light.position.set(x, 1.3, z);
  group.add(light);
}

function buildButcher(scene) {
  scene.background = new THREE.Color('#0e1116');
  scene.fog = new THREE.Fog('#0e1116', 9, 18);
  floor(scene, (ctx, w, h) => {
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 128, 0);
      ctx.lineTo(i * 128, h);
      ctx.moveTo(0, i * 128);
      ctx.lineTo(w, i * 128);
      ctx.stroke();
    }
  });
  const room = new THREE.Group();
  tiledWall(room, -3, 16, '#991b1b');
  scene.add(room);
  wall(scene, '#e7e5e4', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  vitrine(scene, 2.6, -1.6);
  [-1.4, 0.2, 1.8].forEach((x) => pendant(scene, x, -0.6));
  keyLight(scene, 60);
  return { env: { room: '#e7e5e4', top: '#fff7ed', side: '#fde68a' }, counterTop: new THREE.Vector3(2.4, 1.2, -1.7) };
}

function streetTexture() {
  const { ctx, texture } = canvasTexture(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#1e3a5f');
  sky.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  [[40, 180, 140], [210, 120, 120], [360, 220, 160], [560, 150, 130], [720, 200, 150], [900, 130, 110]].forEach(([x, h, w]) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, 512 - h - 120, w, h + 120);
    ctx.fillStyle = 'rgba(253,224,71,0.75)';
    for (let k = 0; k < 6; k += 1) ctx.fillRect(x + 14 + (k % 3) * 40, 512 - h - 100 + Math.floor(k / 3) * 50, 18, 24);
  });
  return texture;
}

function shopWindow(scene) {
  const street = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ map: streetTexture(), toneMapped: false }));
  street.position.set(0, 3.2, -4.2);
  scene.add(street);
  [-3, -1, 1, 3].forEach((x) => {
    const mullion = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 7, 0.12), mat('#18181b', 0.4, 0.7)));
    mullion.position.set(x, 3.5, -3);
    scene.add(mullion);
  });
  const sill = shadowed(new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 0.5), mat('#27272a', 0.5, 0.3)));
  sill.position.set(0, 0.3, -2.9);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshPhysicalMaterial({ color: '#dbeafe', roughness: 0.02, transparent: true, opacity: 0.12 }));
  glass.position.set(0, 3.5, -3.02);
  scene.add(sill, glass);
}

function wallSign(scene, text, color) {
  const { ctx, texture } = canvasTexture(1024, 256);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(8, 8, 1008, 240, 40);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 140px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 512, 136);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  sign.position.set(0, 2.85, -2.95);
  scene.add(sign);
  const light = new THREE.PointLight(color, 4, 3, 1.5);
  light.position.set(0, 2.85, -2.4);
  scene.add(light);
}

function plainFloor(scene, base, line) {
  floor(scene, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, i * 64);
      ctx.lineTo(w, i * 64);
      ctx.stroke();
    }
  });
}

function buildWindow(scene) {
  scene.background = new THREE.Color('#0b1220');
  plainFloor(scene, '#a16207', 'rgba(0,0,0,0.18)');
  shopWindow(scene);
  wall(scene, '#f5f5f4', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  pendant(scene, -1.2, -0.8);
  pendant(scene, 1.2, -0.8);
  keyLight(scene, 50);
  return { env: { room: '#e7e5e4', top: '#fde68a', side: '#93c5fd' }, counterTop: new THREE.Vector3(1.6, 1.05, -1.6), standTv: true };
}

function register(scene, x, z) {
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.4), mat('#111827', 0.4, 0.4)));
  body.position.set(x, 1.13, z);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  screen.position.set(x, 1.38, z - 0.08);
  screen.rotation.x = -0.3;
  scene.add(body, screen);
}

function buildCheckout(scene) {
  scene.background = new THREE.Color('#10131a');
  scene.fog = new THREE.Fog('#10131a', 9, 18);
  plainFloor(scene, '#e5e7eb', 'rgba(0,0,0,0.1)');
  wall(scene, '#fde7c8', new THREE.Vector3(0, 3.5, -3), 0);
  wall(scene, '#f8fafc', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  counter(scene, 0.2, -1.4, '#0f766e', '#f8fafc');
  register(scene, 0.75, -1.4);
  [-1.4, 1.4].forEach((x) => pendant(scene, x, -0.4));
  keyLight(scene, 55);
  return { env: { room: '#fde7c8', top: '#ffffff', side: '#99f6e4' }, counterTop: new THREE.Vector3(0.1, 1.05, -1.45) };
}

function buildBranch(scene) {
  scene.background = new THREE.Color('#0c0f17');
  scene.fog = new THREE.Fog('#0c0f17', 9, 18);
  plainFloor(scene, '#334155', 'rgba(255,255,255,0.06)');
  wall(scene, '#e0e7ff', new THREE.Vector3(0, 3.5, -3), 0);
  wall(scene, '#c7d2fe', new THREE.Vector3(-3.6, 3.5, 0), Math.PI / 2);
  wallSign(scene, currentWorld.sign || 'Sucursal 2', ACCENT);
  counter(scene, 2.25, -1.9, '#312e81', '#f8fafc');
  [-1.2, 1.2].forEach((x) => pendant(scene, x, -0.5));
  keyLight(scene, 55);
  return { env: { room: '#e0e7ff', top: '#ffffff', side: '#a5b4fc' }, counterTop: new THREE.Vector3(2.15, 1.05, -1.85) };
}

const siteLoad = loadSiteImages([...new Set([...collectSiteImages(DATA.scenes), ...collectCapturaImages(DATA.scenes)])]);
useCapturaImages((ref) => siteLoad.images.get(ref) || null);
const DEV_TOOLS = { canvasTexture, floor, keyLight, mat, shadowed, slab, wall, siteImage: (ref) => siteLoad.images.get(ref) || null };
const opticaBuilders = Object.fromEntries([...OPTICA_PROPS].map((kind) => [kind, (o, dur) => buildOpticaProp(DEV_TOOLS, o, dur)]));
const websBuilders = Object.fromEntries([...WEBS_PROPS].map((kind) => [kind, (o, dur) => buildWebsProp(DEV_TOOLS, o, dur)]));
const siteBuilders = Object.fromEntries([...SITE_PROPS].map((kind) => [kind, (o, dur) => buildSiteProp(DEV_TOOLS, o, dur)]));
const SETS = { cafe: buildCafe, store: buildStore, office: buildOffice, studio: buildStudio, butcher: buildButcher, window: buildWindow, checkout: buildCheckout, branch: buildBranch, 'dev-desk': (scene) => buildDevDesk(DEV_TOOLS, scene), 'dev-team': (scene) => buildDevTeam(DEV_TOOLS, scene), optica: (scene) => buildOpticaSalon(DEV_TOOLS, scene), 'optica-taller': (scene) => buildOpticaTaller(DEV_TOOLS, scene), 'optica-gabinete': (scene) => buildOpticaGabinete(DEV_TOOLS, scene), 'webs-calle': (scene) => buildWebsCalle(DEV_TOOLS, scene), 'webs-mostrador': (scene) => buildWebsMostrador(DEV_TOOLS, scene), 'webs-taller': (scene) => buildWebsTaller(DEV_TOOLS, scene), 'webs-escenario': (scene) => buildWebsEscenarioMovil(DEV_TOOLS, scene) };


let currentWorld = { publishAt: null };

function liveScreen(width, height, aspectW, aspectH, screen, dur, powerAt = null) {
  const surface = canvasTexture(width, height);
  const content = screenPainter(screen, dur, currentWorld);
  const painter = Object.assign(withPower(content, powerAt), { switches: Number.isFinite(powerAt) ? [0, powerAt] : content.switches });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(aspectW, aspectH), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false }));
  const paint = (t) => {
    painter(surface.ctx, width, height, t);
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint, switches: painter.switches || [] };
}

export function plugTimeline(dur) {
  const at = Math.min(2.4, Math.max(1.4, dur * 0.38));
  return { at, on: at + 0.55 };
}

function labelPlane(text, color, width, height) {
  const surface = canvasTexture(256, 96);
  surface.ctx.fillStyle = color;
  surface.ctx.font = '800 72px sans-serif';
  surface.ctx.textAlign = 'center';
  surface.ctx.textBaseline = 'middle';
  surface.ctx.fillText(text, 128, 52);
  surface.texture.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: surface.texture, transparent: true, toneMapped: false }));
}

function buildEasyPro() {
  const player = new THREE.Group();
  const head = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.024, 0.05), mat('#a1a1aa', 0.35, 0.8)));
  const cable = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 12), mat('#18181b', 0.6)));
  cable.rotation.x = Math.PI / 2;
  cable.position.z = -0.1;
  const body = slab(0.17, 0.17, 0.04, 0.035, 0.008, new THREE.MeshPhysicalMaterial({ color: '#1f1f23', roughness: 0.35, metalness: 0.5, clearcoat: 0.7 }));
  body.position.z = -0.2;
  const led = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.008), new THREE.MeshBasicMaterial({ color: '#3f3f46', toneMapped: false }));
  led.rotation.y = Math.PI;
  led.position.set(0, -0.06, -0.222);
  const brand = labelPlane('Easy Pro', '#e4e4e7', 0.13, 0.05);
  brand.rotation.y = Math.PI;
  brand.position.set(0, 0.02, -0.222);
  player.add(head, cable, body, led, brand);
  return { player, led };
}

function addPlug(group, dur) {
  const timing = plugTimeline(dur);
  const port = new THREE.Vector3(0.55, -0.32, -0.072);
  const socket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.01), mat('#09090b', 0.5));
  socket.position.copy(port);
  const red = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, toneMapped: false });
  const frame = new THREE.Group();
  [[0.16, 0.012, 0, 0.045], [0.16, 0.012, 0, -0.045], [0.012, 0.1, 0.075, 0], [0.012, 0.1, -0.075, 0]].forEach(([w, h, x, y]) => {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, h), red);
    bar.position.set(x, y, 0);
    frame.add(bar);
  });
  frame.rotation.y = Math.PI;
  frame.position.copy(port).add(new THREE.Vector3(0, 0, -0.012));
  const tag = labelPlane('HDMI', '#ef4444', 0.2, 0.075);
  tag.material.color = new THREE.Color('#ffffff');
  tag.rotation.y = Math.PI;
  tag.position.copy(port).add(new THREE.Vector3(0, 0.1, -0.012));
  const { player, led } = buildEasyPro();
  const spark = new THREE.PointLight('#e0f2fe', 0, 1.2, 2);
  spark.position.copy(port).add(new THREE.Vector3(0, 0, -0.15));
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 0.04), mat('#52525b', 0.55, 0.2)));
  back.position.set(0, -0.02, -0.05);
  group.add(back);
  socket.position.z = -0.075;
  frame.position.z = -0.088;
  tag.position.z = -0.088;
  const fill = new THREE.SpotLight('#dbeafe', 9, 4, 0.7, 0.6, 1.2);
  fill.position.copy(port).add(new THREE.Vector3(0.6, 0.5, -1.4));
  fill.target.position.copy(port);
  const backLight = new THREE.PointLight('#93c5fd', 1.6, 3, 1.5);
  backLight.position.set(-0.4, 0.3, -0.9);
  group.add(socket, frame, tag, player, spark, fill, fill.target, backLight);
  const inserted = port.clone().add(new THREE.Vector3(0, 0, -0.03));
  const ready = port.clone().add(new THREE.Vector3(0, 0, -0.16));
  const start = port.clone().add(new THREE.Vector3(0.1, -0.32, -0.42));
  return (t) => {
    const approach = easeInOut(window01(t, 0.2, timing.at - 0.55));
    const push = easeInOut(window01(t, timing.at - 0.3, 0.3));
    player.position.copy(start).lerp(ready, approach).lerp(inserted, push);
    player.rotation.z = lerp(0.35, 0, approach);
    const plugged = t >= timing.at + 0.12;
    led.material.color.set(plugged ? '#f8fafc' : '#3f3f46');
    const pulse = 0.55 + 0.45 * Math.sin(t * 6);
    const fade = 1 - window01(t, timing.at + 0.5, 0.5);
    red.opacity = (t < timing.at ? pulse : 1) * fade;
    tag.material.opacity = fade;
    const since = t - timing.at;
    spark.intensity = since > 0 && since < 0.4 ? 3 * Math.sin((since / 0.4) * Math.PI) : 0;
  };
}

function stationScreen(o, dur, switchAt) {
  const before = screenPainter(o.before || { kind: 'stale' }, dur, currentWorld);
  const saved = currentWorld;
  currentWorld = { ...saved, publishAt: switchAt };
  const after = screenPainter(o.screen, dur, currentWorld);
  currentWorld = saved;
  const surface = canvasTexture(1280, 720);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.08), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false }));
  const paint = (t) => {
    if (t < switchAt) before(surface.ctx, 1280, 720, t);
    else {
      after(surface.ctx, 1280, 720, t);
      if (o.label) paintPublishedCheck(surface.ctx, 1280, 720, o.label, t - switchAt);
    }
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint, switches: [0, switchAt] };
}

const LABEL_FONT = '800 64px sans-serif';
const LABEL_PX_PER_METER = 512 / 0.9;

function hangingLabel(text) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = LABEL_FONT;
  const width = Math.ceil(probe.measureText(text).width + 96);
  const surface = canvasTexture(width, 128);
  surface.ctx.fillStyle = '#0f172a';
  surface.ctx.beginPath();
  surface.ctx.roundRect(4, 4, width - 8, 120, 28);
  surface.ctx.fill();
  surface.ctx.fillStyle = '#ffffff';
  surface.ctx.font = LABEL_FONT;
  surface.ctx.textAlign = 'center';
  surface.ctx.textBaseline = 'middle';
  surface.ctx.fillText(text, width / 2, 68);
  surface.texture.needsUpdate = true;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(width / LABEL_PX_PER_METER, 0.225), new THREE.MeshBasicMaterial({ map: surface.texture, transparent: true, toneMapped: false }));
  plate.position.set(0, -0.78, 0.03);
  return plate;
}

function buildTv(o, dur, onStand, powerAt) {
  const screen = o.screen;
  const group = new THREE.Group();
  group.add(slab(2.02, 1.18, 0.06, 0.03, 0.012, new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: 0.3, metalness: 0.7, clearcoat: 0.6 })));
  const switchAt = currentWorld.switchFor ? currentWorld.switchFor.get(o) : undefined;
  const live = switchAt === undefined ? liveScreen(1280, 720, 1.92, 1.08, screen, dur, powerAt) : stationScreen(o, dur, switchAt);
  live.mesh.position.z = 0.043;
  if (o.label) group.add(hangingLabel(o.label));
  group.add(live.mesh);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.08), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, opacity: 0.07, clearcoat: 1 }));
  glass.position.z = 0.046;
  group.add(glass);
  if (onStand) {
    const neck = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.06), mat('#27272a', 0.4, 0.7)));
    neck.position.set(0, -0.8, -0.05);
    const foot = slab(0.9, 0.3, 0.03, 0.06, 0.01, mat('#3f3f46', 0.35, 0.8));
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(0, -1.06, 0);
    group.add(neck, foot);
  } else {
    const mount = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.08), mat('#18181b', 0.5, 0.6)));
    mount.position.z = -0.07;
    group.add(mount);
  }
  const paints = o.plug ? [live.paint, addPlug(group, dur)] : [live.paint];
  return { group, paints, switches: live.switches, glow: true };
}

function flipTimeline(dur) {
  const at = Math.max(0.8, dur * 0.38);
  return { at, done: at + 0.85 };
}

function flipBack(group, screen, dur) {
  const back = new THREE.Group();
  back.add(slab(2.02, 1.18, 0.06, 0.03, 0.012, new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: 0.3, metalness: 0.7, clearcoat: 0.6 })));
  const live = liveScreen(1280, 720, 1.92, 1.08, screen, dur);
  live.mesh.position.z = 0.043;
  back.add(live.mesh);
  back.rotation.y = Math.PI;
  back.position.z = -0.1;
  group.add(back);
  return live.paint;
}

function buildChalkboard(o, dur) {
  const screen = o.screen;
  const board = new THREE.Group();
  board.add(slab(2.1, 1.45, 0.08, 0.02, 0.01, mat('#7c4a24', 0.6)));
  const live = liveScreen(1024, 700, 1.9, 1.25, screen && screen.kind === 'chalk' ? screen : { kind: 'chalk', rows: [{ text: 'Menú del día' }], erase: true }, dur);
  live.mesh.position.z = 0.058;
  board.add(live.mesh);
  const group = new THREE.Group();
  group.add(board);
  if (!o.flip) return { group, paints: [live.paint], switches: [] };
  const backPaint = flipBack(board, o.flip, dur);
  const tl = flipTimeline(dur);
  const turn = (t) => {
    const p = easeInOut(window01(t, tl.at, tl.done - tl.at));
    board.rotation.y = Math.PI * p;
    board.position.z = 1.15 * Math.sin(p * Math.PI);
  };
  return { group, paints: [live.paint, backPaint, turn], switches: [0, tl.done], glow: true };
}

function reprintTimes(count, dur) {
  const first = 0.3;
  const gap = Math.max(0.35, (dur * 0.78 - first) / count);
  return Array.from({ length: count }, (_, i) => first + i * gap);
}

function reprintCard(screen, index) {
  const surface = canvasTexture(720, 940);
  paintReprintCard(surface.ctx, 720, 940, screen, index);
  surface.texture.needsUpdate = true;
  const card = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.2), new THREE.MeshStandardMaterial({ map: surface.texture, roughness: 0.92 })));
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.6, transparent: true, opacity: 0.85 }));
  tape.position.set(0, 0.6, 0.002);
  tape.rotation.z = 0.08;
  card.add(tape);
  return card;
}

function buildPoster(o, dur) {
  if (o.poster.notes) return buildPosterWall(DEV_TOOLS, o, dur);
  const screen = o.poster;
  const group = new THREE.Group();
  const count = screen.prices.length - 1;
  const times = reprintTimes(count, dur);
  const cards = Array.from({ length: count }, (_, i) => {
    const card = reprintCard(screen, i);
    card.userData.rest = { z: 0.01 + i * 0.006, rz: (i % 2 ? 1 : -1) * (0.03 + i * 0.015), x: (i % 2 ? 0.04 : -0.03) };
    group.add(card);
    return card;
  });
  const animate = (t) => cards.forEach((card, i) => {
    const p = window01(t, times[i], 0.28);
    const rest = card.userData.rest;
    card.visible = t >= times[i];
    const ease = easeOutBack(p);
    card.scale.setScalar(lerp(1.35, 1, ease));
    card.position.set(rest.x, 0, lerp(rest.z + 0.45, rest.z, easeInOut(p)));
    card.rotation.z = lerp(rest.rz * 4, rest.rz, ease);
  });
  return { group, paints: [animate], switches: [0, times[times.length - 1]] };
}

const CELL_STAGGER = 0.12;
const CELL_DELAY = 1.0;
const LARGE_STAGGER = 0.04;
const LARGE_DELAY = 0.7;

function wallGrid(o) {
  const large = Boolean(o.cells && o.cells.length > 6);
  return large
    ? { large, cols: 4, rows: 5, w: 0.62, h: 0.35, gapX: 0.66, gapY: 0.39, px: [512, 288] }
    : { large, cols: 3, rows: 2, w: 0.96, h: 0.54, gapX: 1.08, gapY: 0.66, px: [640, 360] };
}

function cellSwitchAt(grid, index, count) {
  const publishAt = currentWorld.publishAt;
  if (publishAt === null) return null;
  if (!grid.large) return publishAt + CELL_DELAY + index * CELL_STAGGER;
  return publishAt + LARGE_DELAY + ((index * 7) % count) * LARGE_STAGGER;
}

function cellScreen(o, grid, index, dur, powerAt) {
  const own = o.cells[index % o.cells.length];
  const [pw, ph] = grid.px;
  const switchAt = cellSwitchAt(grid, index, grid.cols * grid.rows);
  if (switchAt === null) return liveScreen(pw, ph, grid.w, grid.h, own, dur, powerAt);
  const saved = currentWorld;
  currentWorld = { ...saved, publishAt: switchAt };
  const after = screenPainter(o.screen, dur, currentWorld);
  currentWorld = saved;
  const ownPainter = screenPainter(own, dur, DEV_SCREENS.has(own.kind) ? { ...saved, publishAt: null } : saved);
  const surface = canvasTexture(pw, ph);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(grid.w, grid.h), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false }));
  const paint = (t) => {
    if (t < switchAt) ownPainter(surface.ctx, pw, ph, t);
    else after(surface.ctx, pw, ph, t);
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint, switches: [0, switchAt] };
}

function buildScreenWall(o, dur, powerAt) {
  const group = new THREE.Group();
  const grid = wallGrid(o);
  const count = grid.cols * grid.rows;
  const shared = o.cells ? null : liveScreen(1280, 720, grid.w, grid.h, o.screen, dur, powerAt);
  const cells = o.cells ? Array.from({ length: count }, (_, i) => cellScreen(o, grid, i, dur, powerAt)) : [];
  const live = shared || cells[0];
  const paints = shared ? [shared.paint] : cells.map((cell) => cell.paint);
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const cell = new THREE.Group();
      cell.add(slab(grid.w + 0.06, grid.h + 0.06, 0.05, 0.02, 0.008, mat('#0d0d10', 0.3, 0.7)));
      const source = shared || cells[r * grid.cols + c];
      const face = new THREE.Mesh(source.mesh.geometry, source.mesh.material);
      face.position.z = 0.035;
      cell.add(face);
      cell.position.set((c - (grid.cols - 1) / 2) * grid.gapX, ((grid.rows - 1) / 2 - r) * grid.gapY, 0);
      group.add(cell);
    }
  }
  return { group, paints, switches: live.switches, glow: true };
}

const ARGENTINA = [[0.28, 0], [0.55, 0], [0.62, 0.05], [0.78, 0.04], [0.95, 0.11], [0.9, 0.19], [0.79, 0.2], [0.73, 0.29], [0.76, 0.35], [0.83, 0.41], [0.71, 0.47], [0.61, 0.5], [0.58, 0.58], [0.5, 0.62], [0.53, 0.69], [0.45, 0.74], [0.47, 0.82], [0.41, 0.89], [0.46, 0.97], [0.33, 1], [0.28, 0.92], [0.3, 0.8], [0.25, 0.7], [0.27, 0.55], [0.22, 0.45], [0.25, 0.3], [0.22, 0.15], [0.26, 0.05]];
const MAP_W = 1.6;
const MAP_H = 2.2;
const mapPoint = ([x, y]) => new THREE.Vector2((x - 0.58) * 1.25, (0.5 - y) * 1.9);

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function pinSpots(count) {
  const spots = [];
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  while (spots.length < count) {
    const x = 0.2 + next() * 0.75;
    const y = Math.pow(next(), 1.4) * 0.92;
    if (insidePolygon(x, y, ARGENTINA)) spots.push([x, y]);
  }
  return spots;
}

function mapBoard() {
  const surface = canvasTexture(640, 880);
  const { ctx } = surface;
  ctx.fillStyle = '#0b1530';
  ctx.fillRect(0, 0, 640, 880);
  ctx.strokeStyle = 'rgba(148,163,184,0.16)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 640; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 880);
    ctx.stroke();
  }
  for (let y = 0; y <= 880; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(640, y);
    ctx.stroke();
  }
  surface.texture.needsUpdate = true;
  const board = new THREE.Group();
  board.add(slab(MAP_W, MAP_H, 0.06, 0.05, 0.012, mat('#1e293b', 0.5, 0.3)));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W - 0.04, MAP_H - 0.04), new THREE.MeshStandardMaterial({ map: surface.texture, roughness: 0.8 }));
  face.position.z = 0.043;
  board.add(face);
  return board;
}

function landmass() {
  const shape = new THREE.Shape(ARGENTINA.map(mapPoint));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  const mesh = shadowed(new THREE.Mesh(geometry, mat('#1d4ed8', 0.55, 0.15)));
  mesh.position.z = 0.04;
  return mesh;
}

function buildPin(spot) {
  const pin = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, emissive: '#000000' });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.13, 8), mat('#e2e8f0', 0.4, 0.6));
  stick.rotation.x = Math.PI / 2;
  stick.position.z = 0.065;
  const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), material));
  head.position.z = 0.14;
  pin.add(stick, head);
  const point = mapPoint(spot);
  pin.position.set(point.x, point.y, 0.1);
  return { pin, head, material };
}

function counterPill() {
  const surface = canvasTexture(640, 140);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.25), new THREE.MeshBasicMaterial({ map: surface.texture, transparent: true, toneMapped: false }));
  mesh.position.set(0, -MAP_H / 2 + 0.25, 0.24);
  const paint = (text, done) => {
    const { ctx } = surface;
    ctx.clearRect(0, 0, 640, 140);
    ctx.fillStyle = done ? '#16a34a' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(6, 6, 628, 128, 64);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? `${text} ✓` : text, 320, 74);
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint };
}

function pinTimes(count, dur) {
  const start = dur * 0.15;
  const spread = dur * 0.5;
  return Array.from({ length: count }, (_, i) => start + (((i * 11) % count) / Math.max(1, count - 1)) * spread);
}

function buildMap(o, dur) {
  const count = (o.map && o.map.pins) || 30;
  const label = (o.map && o.map.label) || 'locales';
  const group = new THREE.Group();
  group.add(mapBoard(), landmass());
  const pins = pinSpots(count).map(buildPin);
  pins.forEach(({ pin }) => group.add(pin));
  const pill = counterPill();
  group.add(pill.mesh);
  const times = pinTimes(count, dur);
  const fullAt = Math.max(...times);
  const green = new THREE.Color('#22c55e');
  const grey = new THREE.Color('#94a3b8');
  const paint = (t) => {
    let lit = 0;
    pins.forEach(({ head, material }, i) => {
      const since = t - times[i];
      const on = since >= 0;
      lit += on ? 1 : 0;
      material.color.copy(on ? green : grey);
      material.emissive.set(on ? '#15803d' : '#000000');
      head.scale.setScalar(on && since < 0.3 ? 1 + Math.sin((since / 0.3) * Math.PI) * 0.6 : 1);
    });
    pill.paint(`${lit}/${count} ${label}`, lit === count);
  };
  return { group, paints: [paint], switches: [0, fullAt], glow: true };
}

function buildPhone(screen, dur, wide) {
  const group = new THREE.Group();
  const w = wide ? 0.62 : 0.36;
  const h = wide ? 0.86 : 0.745;
  group.add(slab(w, h, 0.03, 0.05, 0.01, new THREE.MeshPhysicalMaterial({ color: '#334155', roughness: 0.22, metalness: 0.95, clearcoat: 0.8 })));
  const live = liveScreen(wide ? 900 : 600, wide ? 1250 : 1240, w - 0.025, h - 0.053, screen, dur);
  live.mesh.position.z = 0.027;
  group.add(live.mesh);
  const lens = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 24), mat('#0b0b0d', 0.2, 0.5)));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(-w / 2 + 0.07, h / 2 - 0.07, -0.027);
  group.add(lens);
  return { group, paints: [live.paint], switches: live.switches, device: true };
}

function buildLaptop(screen, dur) {
  const group = new THREE.Group();
  const base = slab(1.0, 0.68, 0.025, 0.03, 0.006, mat('#9ca3af', 0.3, 0.9));
  base.rotation.x = -Math.PI / 2;
  group.add(base);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.34), mat('#1f2937', 0.6));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.021, -0.08);
  group.add(keys);
  const lid = new THREE.Group();
  lid.position.set(0, 0.012, -0.33);
  lid.rotation.x = -0.25;
  const shell = slab(1.0, 0.64, 0.02, 0.03, 0.005, mat('#9ca3af', 0.3, 0.9));
  shell.position.y = 0.32;
  lid.add(shell);
  const live = liveScreen(1280, 800, 0.92, 0.575, screen, dur);
  live.mesh.position.set(0, 0.32, 0.016);
  lid.add(live.mesh);
  group.add(lid);
  return { group, paints: [live.paint], switches: live.switches, device: true };
}

const OBJECT_BUILDERS = {
  tv: (o, dur, layout, powerAt) => buildTv(o, dur, layout.standTv || o.plug, powerAt),
  chalkboard: (o, dur) => buildChalkboard(o, dur),
  poster: (o, dur) => buildPoster(o, dur),
  'screen-wall': (o, dur, layout, powerAt) => buildScreenWall(o, dur, powerAt),
  map: (o, dur) => buildMap(o, dur),
  phone: (o, dur) => buildPhone(o.screen, dur, false),
  tablet: (o, dur) => buildPhone(o.screen, dur, true),
  laptop: (o, dur) => buildLaptop(o.screen, dur),
  ...opticaBuilders,
  ...websBuilders,
  ...siteBuilders,
};

const WALL_KINDS = new Set(['tv', 'chalkboard', 'screen-wall', 'poster', 'map']);
const WALL_SLOTS = [new THREE.Vector3(-0.25, 2.05, -2.86), new THREE.Vector3(-1.9, 1.95, -2.86), new THREE.Vector3(1.4, 2.05, -2.86)];

function powerFor(spec, dur) {
  if (spec.plug) return plugTimeline(dur).on;
  if (spec.power === 'off') return Infinity;
  if (spec.power === 'turn-on') return dur * 0.45;
  return null;
}

function placeObjects(scene, objects, dur, layout) {
  let wallIndex = 0;
  let deviceIndex = 0;
  return objects.map((spec, index) => {
    const built = OBJECT_BUILDERS[spec.kind](spec, dur, layout, powerFor(spec, dur));
    const isWall = WALL_KINDS.has(spec.kind);
    if (isWall) {
      const slot = (layout.standTv || spec.plug) && spec.kind === 'tv' ? (layout.standSlot || new THREE.Vector3(0, 1.85 + 0.25, -1.6)).clone() : WALL_SLOTS[wallIndex % WALL_SLOTS.length];
      wallIndex += 1;
      built.group.position.copy(slot);
      if (spec.kind === 'screen-wall') built.group.position.y = 2.1;
    } else if (built.prop) {
      const top = layout.counterTop.clone();
      top.x += deviceIndex * -0.5;
      deviceIndex += 1;
      built.group.position.copy(top);
    } else {
      const top = layout.counterTop.clone();
      top.x += 0.35 + deviceIndex * -0.6;
      top.z += 0.25;
      deviceIndex += 1;
      if (spec.kind === 'laptop') {
        built.group.position.copy(top);
        built.group.rotation.y = -0.35;
      } else {
        built.group.position.set(top.x, top.y + (spec.kind === 'tablet' ? 0.45 : 0.39), top.z);
        built.group.rotation.set(-0.12, -0.4, 0);
      }
    }
    scene.add(built.group);
    return { ...built, spec, index, isWall };
  });
}

function capsule(radius, length, material) {
  return shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 20), material));
}

const OUTFITS = [
  { shirt: '#1e3a5f', pants: '#1f2937', hair: '#2b1d14', skin: '#c08a63', h: 1.72, long: false },
  { shirt: '#3f6212', pants: '#334155', hair: '#8b5a2b', skin: '#e0b08a', h: 1.62, long: true },
  { shirt: '#475569', pants: '#111827', hair: '#111827', skin: '#9a6a4a', h: 1.8, long: false },
  { shirt: '#7c2d12', pants: '#1f2937', hair: '#9ca3af', skin: '#d9a07a', h: 1.68, long: false },
  { shirt: '#0e7490', pants: '#27272a', hair: '#3f2a1c', skin: '#b67a55', h: 1.75, long: true },
  { shirt: '#9d174d', pants: '#1e293b', hair: '#1c1917', skin: '#8d5a3b', h: 1.66, long: false },
];

function buildPerson(outfit, holdsPhone) {
  const s = outfit.h / 1.75;
  const rootGroup = new THREE.Group();
  const shirt = mat(outfit.shirt, 0.85);
  const pants = mat(outfit.pants, 0.8);
  const skin = mat(outfit.skin, 0.6);
  const hairMat = mat(outfit.hair, 0.75);
  const legLen = 0.62 * s;
  [-0.1, 0.1].forEach((x) => {
    const leg = capsule(0.075, legLen, pants);
    leg.position.set(x, legLen / 2 + 0.08, 0);
    const shoe = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), mat('#111', 0.5)));
    shoe.position.set(x, 0.035, -0.04);
    rootGroup.add(leg, shoe);
  });
  const upper = new THREE.Group();
  upper.position.y = legLen + 0.12;
  rootGroup.add(upper);
  const torso = capsule(0.17, 0.4 * s, shirt);
  torso.scale.set(1.22, 1, 0.78);
  torso.position.y = 0.3 * s;
  upper.add(torso);
  const shoulderY = 0.52 * s;
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.25, shoulderY, 0);
    upper.add(shoulder);
    const arm = capsule(0.055, 0.26 * s, shirt);
    arm.position.y = -0.16 * s;
    shoulder.add(arm);
    const elbow = new THREE.Group();
    elbow.position.y = -0.32 * s;
    shoulder.add(elbow);
    const forearm = capsule(0.048, 0.24 * s, skin);
    forearm.position.y = -0.14 * s;
    elbow.add(forearm);
    shoulder.rotation.z = side * 0.09;
    return { side, shoulder, elbow };
  });
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 16), skin));
  neck.position.y = shoulderY + 0.06;
  upper.add(neck);
  const head = new THREE.Group();
  head.position.y = shoulderY + 0.2;
  upper.add(head);
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 24), skin));
  skull.scale.set(0.95, 1.1, 1);
  head.add(skull);
  [-1, 1].forEach((side) => {
    const ear = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), skin));
    ear.position.set(side * 0.108, 0, 0.01);
    ear.scale.set(0.6, 1, 0.8);
    head.add(ear);
  });
  const hair = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.124, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat));
  hair.rotation.x = 0.55;
  hair.position.y = 0.02;
  hair.scale.set(1, 1.1, 1.02);
  head.add(hair);
  if (outfit.long) {
    const tail = capsule(0.1, 0.22, hairMat);
    tail.position.set(0, -0.12, 0.07);
    tail.scale.set(1.1, 1, 0.55);
    head.add(tail);
  }
  let phoneLight = null;
  if (holdsPhone) {
    const right = arms[1];
    right.shoulder.rotation.set(0.55, 0, 0.12);
    right.elbow.rotation.set(1.45, 0, 0);
    const phone = slab(0.075, 0.15, 0.008, 0.012, 0.003, mat('#0b0b0d', 0.3, 0.8));
    phone.position.set(0, -0.3 * s, -0.02);
    phone.rotation.x = -1.2;
    right.elbow.add(phone);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ color: '#bfe6ff', toneMapped: false }));
    glow.position.z = 0.0075;
    phone.add(glow);
    phoneLight = new THREE.PointLight('#9fd8ff', 0, 1.2, 1.5);
    phoneLight.position.set(0, 0, 0.12);
    phone.add(phoneLight);
  }
  return { root: rootGroup, upper, head, arms, phoneLight };
}

function placePeople(scene, people, target) {
  if (!people) return [];
  return Array.from({ length: people.count }, (_, i) => {
    const holdsPhone = people.action === 'look-phone' && i === 1;
    const rig = buildPerson(OUTFITS[i % OUTFITS.length], holdsPhone);
    const spread = (i - (people.count - 1) / 2) * 0.78;
    const depth = 0.35 + (i % 2) * 0.45 + Math.floor(i / 3) * 0.55;
    rig.root.position.set(target.x + spread, 0, Math.max(target.z + 2.6, -0.4) + depth);
    rig.root.rotation.y = -spread * 0.09;
    scene.add(rig.root);
    return { ...rig, index: i, phase: i * 0.9 + 0.2, holdsPhone };
  });
}

function animatePeople(rigs, action, t, dur, change) {
  rigs.forEach((rig) => {
    rig.upper.rotation.z = 0.025 * Math.sin(t * 1.3 + rig.phase);
    rig.upper.scale.set(1, 1 + 0.012 * Math.sin(t * 2.1 + rig.phase), 1);
    let ry = 0.05 * Math.sin(t * 0.7 + rig.phase);
    let rx = -0.04 + 0.12 * easeInOut(window01(t, change + 0.1, 0.5));
    if (action === 'turn' && rig.index === Math.min(2, rigs.length - 1)) {
      ry += 0.75 * easeInOut(window01(t, dur * 0.18, 0.4)) * (1 - easeInOut(window01(t, dur * 0.45, 0.5)));
    }
    if (rig.holdsPhone) rx = 0.42 * (1 - easeInOut(window01(t, change + 0.2, 0.5)));
    rig.head.rotation.set(rig.holdsPhone ? -rx : -rx, ry, 0);
    if (rig.phoneLight) rig.phoneLight.intensity = 1.6 * (1 - window01(t, change + 0.2, 0.5)) + 0.3;
    if (action === 'celebrate') {
      const up = easeOutBack(window01(t, change + 0.15 + rig.index * 0.06, 0.5));
      rig.arms.forEach((arm) => {
        arm.shoulder.rotation.z = arm.side * lerp(0.09, 1.25, up);
        arm.elbow.rotation.z = arm.side * lerp(0, 0.9, up);
      });
    }
  });
}

const DISTANCE = PORTRAIT ? 4.6 : 3.4;
const EYE_LIFT = 0.55;

function shotPose(shot, main, t, dur, crowdCenter) {
  const p = easeInOut(clamp01(t / dur));
  const focus = main.group.getWorldPosition(new THREE.Vector3());
  const look = focus.clone().add(new THREE.Vector3(0, -0.12, 0));
  const position = new THREE.Vector3();
  if (main.prop && shot !== 'over-shoulder') return opticaPropPose(shot, main, t, dur);
  if (shot === 'orbit') {
    const angle = lerp(-0.45, 0.45, p);
    const r = DISTANCE * 0.95;
    position.set(focus.x + Math.sin(angle) * r, focus.y - 0.15, focus.z + Math.cos(angle) * r);
  } else if (shot === 'over-shoulder') {
    const base = crowdCenter || focus.clone().add(new THREE.Vector3(0, 0, 3));
    position.set(lerp(base.x - 0.9, base.x - 0.6, p), lerp(2.45, 2.3, p), lerp(base.z + 2.6, base.z + 2.1, p));
  } else if (shot === 'crane-down') {
    position.set(lerp(focus.x - 0.6, focus.x - 0.15, p), lerp(focus.y + 1.3, focus.y + 0.2, p), lerp(focus.z + DISTANCE * 1.1, focus.z + DISTANCE * 0.85, p));
  } else if ((shot === 'hero-object' || shot === 'hand-off') && !main.device) {
    position.set(lerp(focus.x + 0.5, focus.x + 0.1, p), lerp(focus.y - 0.05, focus.y - 0.12, p), lerp(focus.z + DISTANCE * 0.75, focus.z + DISTANCE * 0.5, p));
  } else if (shot === 'hero-object' || shot === 'hand-off') {
    const lift = main.spec && main.spec.kind === 'laptop' ? 0.24 : 0;
    const back = lift ? 0.45 : 0;
    position.set(lerp(focus.x + 0.22, focus.x + 0.05, p), lerp(focus.y + 0.1 + lift, focus.y + 0.06 + lift, p), lerp(focus.z + 1.9 + back, focus.z + 1.7 + back, p));
    look.copy(focus).add(new THREE.Vector3(0, -0.04 + lift, 0));
  } else {
    position.set(lerp(focus.x + 0.5, focus.x + 0.05, p), lerp(focus.y + EYE_LIFT, focus.y + EYE_LIFT * 0.6, p), lerp(focus.z + DISTANCE * 1.3, focus.z + DISTANCE * 0.85, p));
  }
  return { position, look };
}

function aimCamera(camera, { position, look }) {
  camera.position.copy(position);
  camera.lookAt(look);
}

function handOffPose(objects, t, dur, crowdCenter, at) {
  const from = shotPose('hand-off', objects[0], t, dur, crowdCenter);
  const target = objects[1];
  if (!target) return from;
  const focus = target.group.getWorldPosition(new THREE.Vector3());
  const q = easeInOut(window01(t, at - 0.15, 1.2));
  const drift = window01(t, at, dur - at);
  const to = {
    position: new THREE.Vector3(focus.x + 0.12, focus.y + 0.2, focus.z + lerp(DISTANCE * 1.12, DISTANCE * 1.02, drift) * (target.spec.kind === 'screen-wall' ? 1.3 : 1)),
    look: focus.clone().add(new THREE.Vector3(0, -0.05, 0)),
  };
  return { position: from.position.clone().lerp(to.position, q), look: from.look.clone().lerp(to.look, q) };
}

function plugInPose(main, t, dur) {
  const focus = main.group.getWorldPosition(new THREE.Vector3());
  const port = main.group.localToWorld(new THREE.Vector3(0.55, -0.32, -0.072));
  const { at } = plugTimeline(dur);
  const turn = easeInOut(window01(t, at + 0.25, 1.5));
  const drift = window01(t, 0, dur);
  const angle = lerp(2.45, 0.12, turn);
  const radius = lerp(1.25 - drift * 0.1, DISTANCE * 0.95, turn);
  const height = lerp(port.y + 0.05, focus.y - 0.1, turn);
  const center = new THREE.Vector3().lerpVectors(port, focus, turn);
  return {
    position: new THREE.Vector3(center.x + Math.sin(angle) * radius, height, center.z + Math.cos(angle) * radius),
    look: port.clone().lerp(focus.clone().add(new THREE.Vector3(0, -0.12, 0)), turn),
  };
}

function cameraPose(shot, objects, t, dur, crowdCenter, change) {
  if (shot === 'hand-off') return handOffPose(objects, t, dur, crowdCenter, change);
  if (shot === 'plug-in') return plugInPose(objects[0], t, dur);
  return shotPose(shot, objects[0], t, dur, crowdCenter);
}

function poseHero(main, t) {
  const enter = easeOutBack(clamp01(t / 1.1));
  main.group.rotation.set(lerp(-0.5, 0.04, enter) + 0.03 * Math.sin(t * 1.2), lerp(1.2, -0.12, enter) + 0.05 * Math.sin(t * 0.8), lerp(-0.25, 0.02, enter));
  main.group.position.y = main.baseY + 0.3 + 0.02 * Math.sin(t * 1.6) + (1 - clamp01(t / 0.8)) * -0.25;
}

function publishMoment(screens, dur, specs = []) {
  if (screens.includes('ai-promo')) return aiTimeline(dur).publish;
  if (screens.includes('price-edit')) return priceEditTimeline(dur).publish;
  if (screens.includes('publish')) return publishTimeline(dur).publish;
  const ficha = specs.find((screen) => screen && screen.kind === 'ficha' && screen.button);
  if (ficha) return fichaTimeline(ficha, dur).publish;
  return devPublishMoment(specs, dur);
}

const STATION_SWITCH = 0.32;

function stationTv(station, switchAt) {
  if (!station.screen) return { tv: { kind: 'tv', screen: station.before || { kind: 'stale' }, label: station.label }, switchFor: new Map() };
  const tv = { kind: 'tv', screen: station.screen, before: station.before, label: station.label };
  return { tv, switchFor: new Map([[tv, switchAt]]) };
}

function stationWorld(station, index, segment, dur) {
  const scene = new THREE.Scene();
  currentWorld = { publishAt: null, sign: station.sign };
  const layout = (SETS[station.set] || buildStore)(scene);
  scene.environment = environmentFor(layout.env);
  scene.environmentIntensity = 0.55;
  const start = index * segment;
  const { tv, switchFor } = stationTv(station, start + segment * STATION_SWITCH);
  currentWorld = { publishAt: null, switchFor };
  const [main] = placeObjects(scene, [tv], dur, layout);
  if (!layout.standTv) main.group.position.set(0, 2.0, -2.86);
  currentWorld = { publishAt: null };
  const glow = new THREE.PointLight('#ffd9b0', 3, 5, 1.5);
  glow.position.copy(main.group.position).add(new THREE.Vector3(0, -0.15, 0.7));
  scene.add(glow);
  return { scene, main, start, glow, switches: switchFor.size > 0 };
}

function buildTour(spec, dur) {
  const segment = dur / spec.stations.length;
  const worlds = spec.stations.map((station, i) => stationWorld(station, i, segment, dur));
  const camera = new THREE.PerspectiveCamera(PORTRAIT ? 50 : 34, WIDTH / HEIGHT, 0.05, 60);
  return (t) => {
    const index = Math.min(worlds.length - 1, Math.floor(t / segment));
    const world = worlds[index];
    world.main.paints.forEach((paint) => paint(t));
    const local = t - world.start;
    const flash = local - segment * STATION_SWITCH;
    const flashing = world.switches && flash >= 0 && flash < 0.6;
    world.glow.intensity = 2.6 + (flashing ? 4 * Math.sin((flash / 0.6) * Math.PI) : 0);
    aimCamera(camera, shotPose(index % 2 ? 'orbit' : 'dolly-in', world.main, local, segment, null));
    renderer.render(world.scene, camera);
  };
}

function buildWorld(spec, dur) {
  if (spec.stations) return buildTour(spec, dur);
  const scene = new THREE.Scene();
  const builder = SETS[spec.set] || buildCafe;
  const layout = builder(scene);
  scene.environment = environmentFor(layout.env);
  scene.environmentIntensity = 0.55;
  const screens = spec.objects.map((o) => o.screen && o.screen.kind);
  const publishAt = publishMoment(screens, dur, spec.objects.map((o) => o.screen));
  currentWorld = { publishAt };
  const objects = placeObjects(scene, spec.objects, dur, layout);
  const main = objects[0];
  main.baseY = main.group.position.y;
  const target = main.group.position.clone();
  const crowdTarget = main.isWall ? target : new THREE.Vector3(0, 1.8, -2.86);
  const real = placeRealPeople(peopleKit, scene, spec.people, crowdTarget);
  const rigs = real ? [] : placePeople(scene, spec.people, crowdTarget);
  const crowdCenter = real ? real.center : rigs.length ? rigs.reduce((acc, r) => acc.add(r.root.position), new THREE.Vector3()).multiplyScalar(1 / rigs.length) : null;
  const glowHost = spec.shot === 'hand-off' && objects[1] ? objects[1] : main;
  const glow = new THREE.PointLight(layout.glowColor || '#ffd9b0', glowHost.glow ? 3 : 0, 5, 1.5);
  glow.position.copy(glowHost.group.position).add(new THREE.Vector3(0, -0.15, 0.7));
  scene.add(glow);
  const camera = new THREE.PerspectiveCamera(PORTRAIT ? 50 : 34, WIDTH / HEIGHT, 0.05, 60);
  const change = main.switches && main.switches.length > 1 ? main.switches[1] : dur * 0.5;
  if (real) real.start(change);
  return (t) => {
    objects.forEach((o) => o.paints.forEach((paint) => paint(t)));
    if (real) real.animate(t, dur, change);
    else animatePeople(rigs, spec.people ? spec.people.action : 'wait', t, dur, change);
    if ((spec.shot === 'hero-object' || spec.shot === 'hand-off') && main.device) poseHero(main, t);
    const since = t - change;
    glow.intensity = glowHost.glow ? 2.6 + (since >= 0 && since < 0.6 ? 4 * Math.sin((since / 0.6) * Math.PI) : 0) : 0;
    aimCamera(camera, cameraPose(spec.shot, objects, t, dur, crowdCenter, change));
    renderer.render(scene, camera);
  };
}

const sectionTiming = (id) => {
  const el = document.getElementById(`s-${id}`);
  const start = Number(el?.dataset.start);
  const dur = Number(el?.dataset.duration);
  return Number.isFinite(start) && Number.isFinite(dur) ? { start, dur } : null;
};

const worlds = new Map();
let lastTime = 0;

function worldFor(spec, dur) {
  const key = `${spec.id}:${dur.toFixed(3)}`;
  if (!worlds.has(key)) worlds.set(key, buildWorld(spec, dur));
  return worlds.get(key);
}

function renderAt(time) {
  lastTime = time;
  if (!renderer || !canvas || !peopleSettled) return;
  const active = DATA.scenes.map((spec) => ({ spec, timing: sectionTiming(spec.id) })).find(({ timing }) => timing && time >= timing.start && time < timing.start + timing.dur);
  if (!active) {
    canvas.style.opacity = '0';
    return;
  }
  const local = time - active.timing.start;
  const previous = DATA.scenes.some((spec) => {
    const timing = sectionTiming(spec.id);
    return timing && Math.abs(timing.start + timing.dur - active.timing.start) < 0.05;
  });
  canvas.style.opacity = previous ? '1' : String(clamp01(local / FADE_IN));
  worldFor(active.spec, active.timing.dur)(local);
}

let peopleKit = null;
let peopleSettled = false;
const crowdSize = Math.max(0, ...DATA.scenes.map((spec) => (spec.people ? spec.people.count : 0)));
const peopleReady = crowdSize > 0 ? loadPeople(crowdSize).then((kit) => { peopleKit = kit; }, () => { peopleKit = null; }) : Promise.resolve();
peopleReady.then(() => { peopleSettled = true; });

const ready = Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), peopleReady, siteLoad.ready]).then(() => {
  DATA.scenes.forEach((spec) => {
    const timing = sectionTiming(spec.id);
    if (timing) worldFor(spec, timing.dur);
  });
  renderAt(lastTime);
});

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.world3d = ready;
window.__mgFrameHooks = window.__mgFrameHooks || [];
window.__mgFrameHooks.push(renderAt);
window.addEventListener('hf-seek', (event) => {
  const time = Number(event.detail?.time) || 0;
  event.detail?.waitUntil?.(ready);
  renderAt(time);
});
