import * as THREE from './three.module.min.js';
import { easeInOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';

export const SITE_PROPS = new Set(['sitio', 'vitrina', 'dispositivos']);

const NIGHT = '#0b1e2b';
const BEZEL = '#14102a';
const VIOLET = '#7c3aed';
const LILAC = '#a78bfa';

function bodyMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
}

function swipeProgress(t, start, span, swipes) {
  const slot = span / swipes;
  let progress = 0;
  let finger = null;
  for (let i = 0; i < swipes; i += 1) {
    const at = start + slot * i + slot * 0.35;
    const p = window01(t, at, slot * 0.55);
    progress += easeInOut(p) / swipes;
    if (p > 0 && p < 1) finger = p;
  }
  return { progress, finger };
}

function placeholder(ctx, w, h, name) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a2350');
  g.addColorStop(1, NIGHT);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = LILAC;
  ctx.font = font(800, Math.round(w * 0.08));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name || 'Tu web', w / 2, h / 2);
  ctx.textAlign = 'left';
}

function drawFinger(ctx, w, h, finger) {
  if (finger === null) return;
  const y = lerp(h * 0.78, h * 0.32, easeInOut(finger));
  const alpha = Math.sin(finger * Math.PI);
  ctx.fillStyle = `rgba(255,255,255,${(0.55 * alpha).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(w * 0.62, y, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(124,58,237,${(0.8 * alpha).toFixed(3)})`;
  ctx.lineWidth = w * 0.012;
  ctx.stroke();
}

function pageScreen(tools, width, height, px, image, name) {
  const { canvas, ctx, texture } = tools.canvasTexture(px[0], px[1]);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  const img = image ? tools.siteImage(image) : null;
  let last = '';
  const draw = (progress, finger) => {
    const key = `${progress.toFixed(4)}|${finger === null ? '-' : finger.toFixed(3)}`;
    if (key === last) return;
    last = key;
    const w = canvas.width;
    const h = canvas.height;
    if (!img) placeholder(ctx, w, h, name);
    else {
      const scale = w / img.naturalWidth;
      const visible = Math.min(img.naturalHeight, h / scale);
      const offset = Math.max(0, img.naturalHeight - visible) * progress;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, offset, img.naturalWidth, visible, 0, 0, w, visible * scale);
    }
    drawFinger(ctx, w, h, finger);
    texture.needsUpdate = true;
  };
  draw(0, null);
  return { mesh, draw };
}

function nameTag(tools, text, width) {
  const height = width * 0.22;
  const { canvas, ctx, texture } = tools.canvasTexture(512, Math.round(512 * 0.22));
  ctx.fillStyle = VIOLET;
  ctx.beginPath();
  ctx.roundRect(0, 0, canvas.width, canvas.height, canvas.height / 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, Math.round(canvas.height * 0.5));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2, canvas.width * 0.9);
  texture.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
}

function phone(tools, height, image, name) {
  const width = height * 0.49;
  const group = new THREE.Group();
  const body = tools.slab(width, height, 0.012, width * 0.14, 0.004, bodyMaterial(BEZEL));
  body.castShadow = true;
  const screen = pageScreen(tools, width * 0.92, height * 0.95, [540, 1100], image, name);
  screen.mesh.position.z = 0.0118;
  const island = new THREE.Mesh(new THREE.CapsuleGeometry(width * 0.05, width * 0.16, 4, 12), new THREE.MeshBasicMaterial({ color: '#000000' }));
  island.rotation.z = Math.PI / 2;
  island.position.set(0, height * 0.43, 0.0122);
  group.add(body, screen.mesh, island);
  return { group, screen, width, height };
}

function laptop(tools, width, image, name) {
  const height = width * 0.62;
  const group = new THREE.Group();
  const base = tools.slab(width * 1.04, width * 0.66, 0.012, 0.012, 0.003, bodyMaterial('#2b2540'));
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, 0.006, width * 0.33);
  base.castShadow = true;
  const lid = new THREE.Group();
  const shell = tools.slab(width, height, 0.01, 0.012, 0.003, bodyMaterial(BEZEL));
  shell.position.y = height / 2;
  const screen = pageScreen(tools, width * 0.94, height * 0.9, [1280, 790], image, name);
  screen.mesh.position.set(0, height / 2, 0.0098);
  lid.add(shell, screen.mesh);
  lid.rotation.x = -0.18;
  group.add(base, lid);
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return { group, screen, width, height };
}

function tablet(tools, height, image, name) {
  const width = height * 0.72;
  const group = new THREE.Group();
  const body = tools.slab(width, height, 0.01, width * 0.08, 0.003, bodyMaterial(BEZEL));
  body.castShadow = true;
  const screen = pageScreen(tools, width * 0.92, height * 0.94, [760, 1050], image, name);
  screen.mesh.position.z = 0.0098;
  group.add(body, screen.mesh);
  return { group, screen, width, height };
}

function buildSitio(tools, o, dur) {
  const group = new THREE.Group();
  const device = phone(tools, 0.4, o.image, o.name);
  device.group.position.y = device.height / 2 + 0.03;
  group.add(device.group);
  const tag = o.name ? nameTag(tools, o.name, 0.2) : null;
  if (tag) {
    tag.position.set(0, 0.03, 0.07);
    group.add(tag);
  }
  const start = Math.min(0.8, dur * 0.15);
  const swipes = Math.max(2, Math.min(4, Math.round(dur / 1.6)));
  const animate = (t) => {
    const { progress, finger } = swipeProgress(t, start, dur - start - 0.3, swipes);
    device.screen.draw(progress, finger);
    device.group.rotation.y = Math.sin(t * 0.6) * 0.06;
    device.group.position.y = device.height / 2 + 0.03 + Math.sin(t * 1.4) * 0.003;
    if (tag) tag.scale.setScalar(Math.max(0.001, easeOutBack(window01(t, 0.2, 0.5))));
  };
  return { group, paints: [animate], switches: [0, start], prop: true, frame: 0.46, tilt: 0.08, lift: 0.21 };
}

function buildVitrina(tools, o, dur) {
  const group = new THREE.Group();
  const sites = (o.sites && o.sites.length ? o.sites : [{ name: 'Tu web' }]).slice(0, 4);
  const gap = 0.23;
  const items = sites.map((site, i) => {
    const device = phone(tools, 0.34, site.image, site.name);
    const tag = nameTag(tools, site.name || 'Tu web', 0.17);
    tag.position.set(0, -device.height / 2 - 0.035, 0.01);
    device.group.add(tag);
    group.add(device.group);
    return { device, home: (i - (sites.length - 1) / 2) * gap };
  });
  const start = Math.min(0.5, dur * 0.1);
  const slot = (dur - start) / items.length;
  const animate = (t) => {
    const focus = Math.min(items.length - 1, Math.max(0, Math.floor((t - start) / slot)));
    items.forEach((item, i) => {
      const at = start + slot * i;
      const rise = easeInOut(window01(t, at, 0.5)) * (1 - easeInOut(window01(t, at + slot - 0.45, 0.45)));
      const active = i === focus ? rise : 0;
      const enter = easeOutBack(window01(t, 0.05 * i, 0.6));
      item.device.group.position.set(item.home * lerp(1, 0.92, active), item.device.height / 2 + 0.07 + active * 0.04, active * 0.14);
      item.device.group.rotation.y = lerp(-item.home * 1.2, 0, active);
      item.device.group.scale.setScalar(Math.max(0.001, enter * lerp(0.86, 1.12, active)));
      const local = swipeProgress(t, at + 0.35, slot - 0.6, 2);
      const backToTop = i === items.length - 1 ? 0 : easeInOut(window01(t, at + slot - 0.2, 0.7));
      item.device.screen.draw(t < at ? 0 : local.progress * (1 - backToTop), i === focus ? local.finger : null);
    });
  };
  return { group, paints: [animate], switches: [0, start], prop: true, frame: 0.22 + items.length * 0.14, tilt: 0.06, lift: 0.2 };
}

function buildDispositivos(tools, o, dur) {
  const group = new THREE.Group();
  const desktop = o.desktop || {};
  const mobile = o.mobile || {};
  const name = o.name;
  const lap = laptop(tools, 0.46, desktop.image || mobile.image, name);
  lap.group.position.set(0.02, 0, -0.06);
  const tab = tablet(tools, 0.26, mobile.image || desktop.image, name);
  tab.group.position.set(-0.235, tab.height / 2 + 0.01, 0.06);
  tab.group.rotation.set(-0.08, 0.35, 0);
  const pho = phone(tools, 0.2, mobile.image || desktop.image, name);
  pho.group.position.set(0.245, pho.height / 2 + 0.01, 0.1);
  pho.group.rotation.set(-0.06, -0.4, 0);
  group.add(lap.group, tab.group, pho.group);
  const tag = name ? nameTag(tools, name, 0.22) : null;
  if (tag) {
    tag.position.set(0, -0.005, 0.2);
    tag.rotation.x = -0.6;
    group.add(tag);
  }
  const pieces = [lap, tab, pho];
  const start = Math.min(0.6, dur * 0.12);
  const animate = (t) => {
    const { progress, finger } = swipeProgress(t, start, dur - start - 0.3, 3);
    pieces.forEach((piece, i) => {
      const pop = easeOutBack(window01(t, 0.1 + i * 0.15, 0.55));
      piece.group.scale.setScalar(Math.max(0.001, pop));
      piece.screen.draw(progress, i === 2 ? finger : null);
    });
  };
  return { group, paints: [animate], switches: [0, start], prop: true, frame: 0.7, tilt: 0.14, lift: 0.14 };
}

const BUILDERS = { sitio: buildSitio, vitrina: buildVitrina, dispositivos: buildDispositivos };

export function buildSiteProp(tools, spec, dur) {
  return BUILDERS[spec.kind](tools, spec[spec.kind] || {}, dur);
}

export function collectSiteImages(scenes) {
  const found = new Set();
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      Object.entries(value).forEach(([key, v]) => {
        if (key === 'image' && typeof v === 'string') found.add(v);
        else walk(v);
      });
    }
  };
  (scenes || []).forEach((scene) => (scene.objects || []).filter((spec) => SITE_PROPS.has(spec.kind)).forEach(walk));
  return [...found];
}

export function loadSiteImages(refs) {
  const images = new Map();
  const loads = refs.map((ref) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images.set(ref, img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = ref;
  }));
  return { images, ready: Promise.all(loads) };
}
