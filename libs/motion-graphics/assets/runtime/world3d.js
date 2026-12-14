import * as THREE from './three.module.min.js';

const root = document.getElementById('root');
const canvas = document.getElementById('w3d-canvas');
const dataNode = document.getElementById('w3d-data');
const DATA = dataNode ? JSON.parse(dataNode.textContent || '{"scenes":[]}') : { scenes: [] };
const WIDTH = canvas ? canvas.width : 1080;
const HEIGHT = canvas ? canvas.height : 1920;
const PORTRAIT = HEIGHT > WIDTH;
const FADE_IN = 0.3;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, p) => a + (b - a) * p;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeOutBack = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
const window01 = (t, from, len) => clamp01((t - from) / len);

const probe = document.createElement('canvas').getContext('2d');
const cssVar = (name, fallback) => {
  const raw = root ? getComputedStyle(root).getPropertyValue(name).trim() : '';
  return raw || fallback;
};
const cssColor = (name, fallback) => {
  probe.fillStyle = fallback;
  probe.fillStyle = cssVar(name, fallback);
  return probe.fillStyle;
};
const FONT = cssVar('--mg-font-display', 'sans-serif');
const ACCENT = cssColor('--mg-accent', '#0ea5e9');
const HIGHLIGHT = cssColor('--mg-highlight', '#facc15');
const TONES = { gold: '#c9a24a', brown: '#b8582f', purple: '#9b4f86', green: '#3f7a52', blue: '#3b6ea5', red: '#dc2626', brand: ACCENT };
const tone = (name, fallback) => TONES[name] || fallback;
const font = (weight, size) => `${weight} ${Math.round(size)}px ${FONT}`;

const hoursOf = (text) => (String(text || '').match(/\d{1,2}/gu) || []).map(Number);
const clockText = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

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

const SETS = { cafe: buildCafe, store: buildStore, office: buildOffice, studio: buildStudio };

function paintMenu(ctx, w, h, screen, t, plan) {
  const pages = screen.pages;
  const index = plan.pageAt(t);
  const slide = plan.slideAt(t);
  const drawPage = (page, offsetX) => {
    ctx.save();
    ctx.translate(offsetX, 0);
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(0, 0, w, h);
    const header = h * 0.2;
    ctx.fillStyle = tone(page.tone, '#c9a24a');
    ctx.fillRect(0, 0, w, header);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.font = font(900, header * 0.6);
    const name = page.name.toUpperCase();
    ctx.fillText(name, w * 0.05, header / 2);
    const nameWidth = ctx.measureText(name).width;
    if (page.hours) {
      ctx.font = font(500, header * 0.26);
      ctx.fillText(page.hours, w * 0.075 + nameWidth, header / 2 + header * 0.05);
    }
    const rows = page.rows;
    const rowH = (h - header) / (rows.length + 1);
    rows.forEach((row, i) => {
      const y = header + rowH * (i + 1);
      ctx.fillStyle = '#f8fafc';
      ctx.font = font(500, rowH * 0.36);
      ctx.fillText(row.text, w * 0.06, y);
      const itemW = ctx.measureText(row.text).width;
      ctx.font = font(800, rowH * 0.42);
      const price = row.detail || '';
      const priceW = ctx.measureText(price).width;
      ctx.fillStyle = 'rgba(248,250,252,0.35)';
      for (let x = w * 0.06 + itemW + 20; x < w * 0.94 - priceW - 20; x += 22) ctx.fillRect(x, y + rowH * 0.1, 7, 7);
      ctx.fillStyle = HIGHLIGHT;
      ctx.textAlign = 'right';
      ctx.fillText(price, w * 0.94, y);
      ctx.textAlign = 'left';
    });
    ctx.restore();
  };
  const previous = pages[Math.max(0, index - 1)];
  if (slide < 1 && index > 0) {
    drawPage(previous, -easeInOut(slide) * w);
    drawPage(pages[index], (1 - easeInOut(slide)) * w);
  } else {
    drawPage(pages[index], 0);
  }
  if (plan.clock) {
    const text = plan.clockAt(t);
    const pop = plan.popAt(t);
    const cw = w * 0.2 * pop;
    const ch = h * 0.13 * pop;
    const x = w - w * 0.03 - cw;
    const y = h * 0.1 - ch / 2;
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, ch * 0.25);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = font(800, ch * 0.66);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + cw / 2, y + ch / 2 + 2);
    ctx.textAlign = 'left';
  }
}

function menuPlan(screen, dur) {
  const pages = screen.pages;
  const n = pages.length;
  const switches = pages.map((_, i) => (i === 0 ? -Infinity : dur * (0.18 + (0.62 * i) / n)));
  const starts = pages.map((page, i) => hoursOf(page.hours)[0] ?? 7 + i * 4);
  const pageAt = (t) => switches.reduce((acc, at, i) => (t >= at ? i : acc), 0);
  return {
    switches,
    clock: screen.clock ?? n > 1,
    pageAt,
    slideAt: (t) => clamp01((t - switches[pageAt(t)]) / 0.6),
    clockAt: (t) => {
      const i = pageAt(t);
      const next = i + 1 < n ? i + 1 : i;
      if (i + 1 < n) return clockText(starts[next] - 1, 59);
      return clockText(starts[i], 0);
    },
    popAt: (t) => {
      const since = t - switches[pageAt(t)];
      return since >= 0 && since < 0.3 ? 1 + 0.18 * Math.sin((since / 0.3) * Math.PI) : 1;
    },
  };
}

function paintSchedule(ctx, w, h, screen, t, dur) {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  const pad = w * 0.07;
  const tall = h > w;
  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'alphabetic';
  const titleSize = tall ? w * 0.09 : h * 0.1;
  ctx.font = font(800, titleSize);
  ctx.fillText(screen.title || 'Programación', pad, pad + titleSize);
  if (screen.subtitle) {
    ctx.fillStyle = '#64748b';
    ctx.font = font(500, titleSize * 0.55);
    ctx.fillText(screen.subtitle, pad, pad + titleSize * 1.8);
  }
  const blocks = screen.blocks;
  const hours = blocks.flatMap((b) => hoursOf(b.hours));
  const first = Math.min(...hours, 7);
  const last = Math.max(...hours, 21);
  const top = pad + titleSize * 2.4;
  const bottom = screen.toggle ? h - h * (tall ? 0.13 : 0.22) : h - pad;
  const span = Math.max(1, last - first);
  blocks.forEach((block, i) => {
    const [from = first + i * 4, to = from + 4] = hoursOf(block.hours);
    const p = easeOut(window01(t, dur * 0.15 + i * 0.45, 0.4));
    if (p <= 0) return;
    ctx.fillStyle = tone(block.tone, ['#c9a24a', '#b8582f', '#9b4f86', '#3f7a52', '#3b6ea5'][i % 5]);
    ctx.beginPath();
    if (tall) {
      const y0 = top + ((from - first) / span) * (bottom - top) + 4;
      const full = ((to - from) / span) * (bottom - top) - 8;
      ctx.roundRect(pad * 1.6, y0, w - pad * 2.6, full * p, 18);
      ctx.fill();
      if (p > 0.6) {
        ctx.fillStyle = '#fff';
        ctx.font = font(800, w * 0.065);
        ctx.fillText(block.name, pad * 2.1, y0 + w * 0.1);
        ctx.font = font(500, w * 0.042);
        ctx.fillText(block.hours, pad * 2.1, y0 + w * 0.165);
      }
    } else {
      const x0 = pad + ((from - first) / span) * (w - pad * 2) + 4;
      const full = ((to - from) / span) * (w - pad * 2) - 8;
      ctx.roundRect(x0, top, full * p, bottom - top, 18);
      ctx.fill();
      if (p > 0.6) {
        ctx.fillStyle = '#fff';
        ctx.font = font(800, h * 0.07);
        ctx.fillText(block.name, x0 + 18, top + h * 0.1);
        ctx.font = font(500, h * 0.045);
        ctx.fillText(block.hours, x0 + 18, top + h * 0.17);
      }
    }
  });
  if (screen.toggle) {
    const on = easeOut(window01(t, dur * 0.15 + blocks.length * 0.45 + 0.3, 0.25));
    const rowY = bottom + (h - bottom) * 0.15;
    const rowH = (h - bottom) * 0.7;
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(pad * 0.6, rowY, w - pad * 1.2, rowH, 26);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = font(700, rowH * 0.3);
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.toggle, pad, rowY + rowH / 2);
    const sw = rowH * 0.9;
    const sh = rowH * 0.5;
    const sx = w - pad - sw;
    const sy = rowY + rowH / 2 - sh / 2;
    ctx.fillStyle = on > 0.5 ? '#22c55e' : '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, sh / 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sx + sh / 2 + on * (sw - sh), sy + sh / 2, sh * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';
  }
}

function paintPromo(ctx, w, h, screen, t, dur) {
  const color = tone(screen.tone, ACCENT);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#0b1020');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const p = easeOutBack(window01(t, dur * 0.12, 0.6));
  const size = Math.min(w, h) * 0.16;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(Math.max(0.01, p), Math.max(0.01, p));
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, size);
  ctx.fillText(screen.headline, 0, screen.detail ? -size * 0.4 : 0, w * 0.9);
  if (screen.detail) {
    ctx.fillStyle = HIGHLIGHT;
    ctx.font = font(800, size * 0.55);
    ctx.fillText(screen.detail, 0, size * 0.55, w * 0.9);
  }
  ctx.restore();
  if (screen.badge) {
    ctx.font = font(800, size * 0.32);
    const bw = ctx.measureText(screen.badge.toUpperCase()).width + size * 0.5;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(w - bw - w * 0.05, h * 0.06, bw, size * 0.55, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.badge.toUpperCase(), w - bw - w * 0.05 + size * 0.25, h * 0.06 + size * 0.28);
  }
}

function paintList(ctx, w, h, screen, t, dur) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);
  const pad = Math.min(w, h) * 0.07;
  const size = Math.min(w, h) * 0.08;
  ctx.fillStyle = '#fff';
  ctx.font = font(800, size);
  ctx.textBaseline = 'middle';
  ctx.fillText(screen.title, pad, pad + size / 2);
  const rowH = (h - pad * 2 - size * 1.4) / screen.items.length;
  screen.items.forEach((item, i) => {
    const y = pad + size * 1.4 + rowH * (i + 0.5);
    const turned = window01(t, dur * 0.15 + i * 0.35, 0.2) >= 1;
    const status = item.status === 'off' ? 'off' : turned || item.status === 'ok' ? 'ok' : 'pending';
    ctx.fillStyle = status === 'ok' ? '#22c55e' : status === 'off' ? '#ef4444' : '#64748b';
    ctx.beginPath();
    ctx.arc(pad + size * 0.25, y, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = font(600, size * 0.6);
    ctx.fillText(item.text, pad + size * 0.7, y);
  });
}

function paintChalk(ctx, w, h, screen, t, dur) {
  const grad = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.8);
  grad.addColorStop(0, '#2f4f3e');
  grad.addColorStop(1, '#1f3529');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const pad = w * 0.08;
  const rowH = (h - pad * 2) / screen.rows.length;
  screen.rows.forEach((row, i) => {
    const erased = screen.erase ? window01(t, dur * 0.2 + i * 0.25, 0.4) : 0;
    ctx.save();
    ctx.globalAlpha = 0.9 - erased * 0.85;
    ctx.fillStyle = '#fff';
    ctx.font = `italic ${font(500, rowH * 0.42)}`;
    ctx.textBaseline = 'middle';
    ctx.translate(0, pad + rowH * (i + 0.5));
    ctx.rotate(-0.02);
    ctx.fillText(row.text, pad, 0);
    if (row.detail) {
      ctx.textAlign = 'right';
      ctx.fillText(row.detail, w - pad, 0);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  });
  if (screen.erase) {
    const p = window01(t, dur * 0.15, dur * 0.5);
    if (p > 0 && p < 1) {
      const path = [[0.15, 0.2], [0.75, 0.25], [0.2, 0.45], [0.7, 0.55], [0.25, 0.75]];
      const seg = Math.min(path.length - 2, Math.floor(p * (path.length - 1)));
      const local = p * (path.length - 1) - seg;
      const [ax, ay] = path[seg];
      const [bx, by] = path[seg + 1];
      const x = lerp(ax, bx, local) * w;
      const y = lerp(ay, by, local) * h;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.09, y + h * 0.05, w * 0.16, h * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.roundRect(x, y, w * 0.18, h * 0.05, 10);
      ctx.fill();
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.roundRect(x, y + h * 0.05, w * 0.18, h * 0.045, 8);
      ctx.fill();
    }
  }
}

function screenPainter(screen, dur) {
  if (!screen) return () => undefined;
  if (screen.kind === 'menu') {
    const plan = menuPlan(screen, dur);
    return Object.assign((ctx, w, h, t) => paintMenu(ctx, w, h, screen, t, plan), { switches: plan.switches });
  }
  if (screen.kind === 'schedule') return (ctx, w, h, t) => paintSchedule(ctx, w, h, screen, t, dur);
  if (screen.kind === 'promo') return (ctx, w, h, t) => paintPromo(ctx, w, h, screen, t, dur);
  if (screen.kind === 'list') return (ctx, w, h, t) => paintList(ctx, w, h, screen, t, dur);
  return (ctx, w, h, t) => paintChalk(ctx, w, h, screen, t, dur);
}

function liveScreen(width, height, aspectW, aspectH, screen, dur) {
  const surface = canvasTexture(width, height);
  const painter = screenPainter(screen, dur);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(aspectW, aspectH), new THREE.MeshBasicMaterial({ map: surface.texture, toneMapped: false }));
  const paint = (t) => {
    painter(surface.ctx, width, height, t);
    surface.texture.needsUpdate = true;
  };
  return { mesh, paint, switches: painter.switches || [] };
}

function buildTv(screen, dur, onStand) {
  const group = new THREE.Group();
  group.add(slab(2.02, 1.18, 0.06, 0.03, 0.012, new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: 0.3, metalness: 0.7, clearcoat: 0.6 })));
  const live = liveScreen(1280, 720, 1.92, 1.08, screen, dur);
  live.mesh.position.z = 0.043;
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
  return { group, paints: [live.paint], switches: live.switches, glow: true };
}

function buildChalkboard(screen, dur) {
  const group = new THREE.Group();
  group.add(slab(2.1, 1.45, 0.08, 0.02, 0.01, mat('#7c4a24', 0.6)));
  const live = liveScreen(1024, 700, 1.9, 1.25, screen && screen.kind === 'chalk' ? screen : { kind: 'chalk', rows: [{ text: 'Menú del día' }], erase: true }, dur);
  live.mesh.position.z = 0.058;
  group.add(live.mesh);
  return { group, paints: [live.paint], switches: [] };
}

function buildScreenWall(screen, dur) {
  const group = new THREE.Group();
  const live = liveScreen(1280, 720, 0.96, 0.54, screen, dur);
  const paints = [live.paint];
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const cell = new THREE.Group();
      cell.add(slab(1.02, 0.6, 0.05, 0.02, 0.008, mat('#0d0d10', 0.3, 0.7)));
      const face = new THREE.Mesh(live.mesh.geometry, live.mesh.material);
      face.position.z = 0.035;
      cell.add(face);
      cell.position.set((c - 1) * 1.08, (0.5 - r) * 0.66, 0);
      group.add(cell);
    }
  }
  return { group, paints, switches: live.switches, glow: true };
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
  tv: (o, dur, layout) => buildTv(o.screen, dur, layout.standTv),
  chalkboard: (o, dur) => buildChalkboard(o.screen, dur),
  'screen-wall': (o, dur) => buildScreenWall(o.screen, dur),
  phone: (o, dur) => buildPhone(o.screen, dur, false),
  tablet: (o, dur) => buildPhone(o.screen, dur, true),
  laptop: (o, dur) => buildLaptop(o.screen, dur),
};

const WALL_KINDS = new Set(['tv', 'chalkboard', 'screen-wall']);
const WALL_SLOTS = [new THREE.Vector3(-0.25, 2.05, -2.86), new THREE.Vector3(-1.9, 1.95, -2.86), new THREE.Vector3(1.4, 2.05, -2.86)];

function placeObjects(scene, objects, dur, layout) {
  let wallIndex = 0;
  let deviceIndex = 0;
  return objects.map((spec, index) => {
    const built = OBJECT_BUILDERS[spec.kind](spec, dur, layout);
    const isWall = WALL_KINDS.has(spec.kind);
    if (isWall) {
      const slot = layout.standTv && spec.kind === 'tv' ? new THREE.Vector3(0, 1.85 + 0.25, -1.6) : WALL_SLOTS[wallIndex % WALL_SLOTS.length];
      wallIndex += 1;
      built.group.position.copy(slot);
      if (spec.kind === 'screen-wall') built.group.position.y = 2.1;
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

function cameraFor(shot, main, t, dur, camera, crowdCenter) {
  const p = easeInOut(clamp01(t / dur));
  const focus = main.group.getWorldPosition(new THREE.Vector3());
  const look = focus.clone().add(new THREE.Vector3(0, -0.12, 0));
  if (shot === 'orbit') {
    const angle = lerp(-0.45, 0.45, p);
    const r = DISTANCE * 0.95;
    camera.position.set(focus.x + Math.sin(angle) * r, focus.y - 0.15, focus.z + Math.cos(angle) * r);
  } else if (shot === 'over-shoulder') {
    const base = crowdCenter || focus.clone().add(new THREE.Vector3(0, 0, 3));
    camera.position.set(lerp(base.x - 0.9, base.x - 0.6, p), lerp(2.45, 2.3, p), lerp(base.z + 2.6, base.z + 2.1, p));
  } else if (shot === 'crane-down') {
    camera.position.set(lerp(focus.x - 0.6, focus.x - 0.15, p), lerp(focus.y + 1.3, focus.y + 0.2, p), lerp(focus.z + DISTANCE * 1.1, focus.z + DISTANCE * 0.85, p));
  } else if (shot === 'hero-object' && !main.device) {
    camera.position.set(lerp(focus.x + 0.5, focus.x + 0.1, p), lerp(focus.y - 0.05, focus.y - 0.12, p), lerp(focus.z + DISTANCE * 0.75, focus.z + DISTANCE * 0.5, p));
  } else if (shot === 'hero-object') {
    camera.position.set(lerp(focus.x + 0.25, focus.x + 0.05, p), lerp(focus.y + 0.12, focus.y + 0.08, p), lerp(focus.z + 1.75, focus.z + 1.5, p));
    look.copy(focus).add(new THREE.Vector3(0, 0.16, 0));
  } else {
    camera.position.set(lerp(focus.x + 0.5, focus.x + 0.05, p), lerp(focus.y + EYE_LIFT, focus.y + EYE_LIFT * 0.6, p), lerp(focus.z + DISTANCE * 1.3, focus.z + DISTANCE * 0.85, p));
  }
  camera.lookAt(look);
}

function poseHero(main, t) {
  const enter = easeOutBack(clamp01(t / 1.1));
  main.group.rotation.set(lerp(-0.5, 0.04, enter) + 0.03 * Math.sin(t * 1.2), lerp(1.2, -0.12, enter) + 0.05 * Math.sin(t * 0.8), lerp(-0.25, 0.02, enter));
  main.group.position.y = main.baseY + 0.3 + 0.02 * Math.sin(t * 1.6) + (1 - clamp01(t / 0.8)) * -0.25;
}

function buildWorld(spec, dur) {
  const scene = new THREE.Scene();
  const builder = SETS[spec.set] || buildCafe;
  const layout = builder(scene);
  scene.environment = environmentFor(layout.env);
  scene.environmentIntensity = 0.55;
  const objects = placeObjects(scene, spec.objects, dur, layout);
  const main = objects[0];
  main.baseY = main.group.position.y;
  const target = main.group.position.clone();
  const rigs = placePeople(scene, spec.people, main.isWall ? target : new THREE.Vector3(0, 0, -2.86));
  const crowdCenter = rigs.length ? rigs.reduce((acc, r) => acc.add(r.root.position), new THREE.Vector3()).multiplyScalar(1 / rigs.length) : null;
  const glow = new THREE.PointLight('#ffd9b0', main.glow ? 3 : 0, 5, 1.5);
  glow.position.copy(target).add(new THREE.Vector3(0, -0.15, 0.7));
  scene.add(glow);
  const camera = new THREE.PerspectiveCamera(PORTRAIT ? 50 : 34, WIDTH / HEIGHT, 0.05, 60);
  const change = main.switches && main.switches.length > 1 ? main.switches[1] : dur * 0.5;
  return (t) => {
    objects.forEach((o) => o.paints.forEach((paint) => paint(t)));
    animatePeople(rigs, spec.people ? spec.people.action : 'wait', t, dur, change);
    if (spec.shot === 'hero-object' && main.device) poseHero(main, t);
    const since = t - change;
    glow.intensity = main.glow ? 2.6 + (since >= 0 && since < 0.6 ? 2 * Math.sin((since / 0.6) * Math.PI) : 0) : 0;
    cameraFor(spec.shot, main, t, dur, camera, crowdCenter);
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
  if (!renderer || !canvas) return;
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

const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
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
