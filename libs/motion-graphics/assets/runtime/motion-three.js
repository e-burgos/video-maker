import * as THREE from './three.module.min.js';

const root = document.getElementById('root');
const probe = document.createElement('canvas').getContext('2d');
const TEXTURE_SIZE = 1024;

const cssColor = (name, fallback) => {
  const raw = getComputedStyle(root).getPropertyValue(name).trim();
  probe.fillStyle = fallback;
  if (raw) probe.fillStyle = raw;
  return probe.fillStyle;
};

const PALETTE = {
  accent: cssColor('--mg-accent', '#0ea5e9'),
  accent2: cssColor('--mg-accent-2', '#38bdf8'),
  bg: cssColor('--mg-bg', '#0b1020'),
  surface: cssColor('--mg-surface', '#141a2e'),
  text: cssColor('--mg-text', '#ffffff'),
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const easeOutBack = (p) => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const roundedRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const faceTexture = (img, aspect, { fit, background, radius = 0, round = false }) => {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = Math.round(TEXTURE_SIZE / aspect);
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.save();
  if (round) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.clip();
  } else if (radius > 0) {
    roundedRectPath(ctx, 0, 0, w, h, radius * w);
    ctx.clip();
  }
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, background);
  gradient.addColorStop(1, PALETTE.bg);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  if (img) {
    const imageAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const scale = fit === 'cover' ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : Math.min((w * 0.72) / img.naturalWidth, (h * 0.72) / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = dw / imageAspect;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const roundedShape = (w, h, r) => {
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
};

const normalizedShapeGeometry = (w, h, r) => {
  const geometry = new THREE.ShapeGeometry(roundedShape(w, h, r), 24);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return geometry;
};

const slab = (w, h, r, depth, material) => {
  const geometry = new THREE.ExtrudeGeometry(roundedShape(w, h, r), { depth, bevelEnabled: true, bevelSize: Math.min(0.03, r * 0.4), bevelThickness: 0.025, bevelSegments: 4, curveSegments: 24 });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
};

const bodyMaterial = () => new THREE.MeshStandardMaterial({ color: new THREE.Color(PALETTE.surface).multiplyScalar(0.7), metalness: 0.55, roughness: 0.32 });
const accentMaterial = () => new THREE.MeshStandardMaterial({ color: PALETTE.accent, metalness: 0.35, roughness: 0.35 });
const screenMaterial = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const printMaterial = (map) => new THREE.MeshStandardMaterial({ map, metalness: 0.05, roughness: 0.55 });

const face = (geometry, material, z, flip = false) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = z;
  if (flip) mesh.rotation.y = Math.PI;
  return mesh;
};

const BUILDERS = {
  card: (img, spec) => {
    const aspect = spec.logo || !img ? 0.8 : Math.min(1.6, Math.max(0.62, img.naturalWidth / img.naturalHeight));
    const h = aspect >= 1 ? 2.2 / aspect : 2.4;
    const w = h * aspect;
    const depth = 0.12;
    const group = new THREE.Group();
    group.add(slab(w, h, 0.14, depth, accentMaterial()));
    const front = faceTexture(img, aspect, { fit: spec.logo ? 'contain' : 'cover', background: PALETTE.surface, radius: 0.05 });
    group.add(face(normalizedShapeGeometry(w * 0.985, h * 0.985, 0.13), printMaterial(front), depth / 2 + 0.03));
    const back = faceTexture(null, aspect, { fit: 'contain', background: PALETTE.accent, radius: 0.05 });
    group.add(face(normalizedShapeGeometry(w * 0.985, h * 0.985, 0.13), printMaterial(back), -depth / 2 - 0.03, true));
    return { group, size: Math.max(w, h) };
  },
  box: (img, spec) => {
    const side = 1.6;
    const art = printMaterial(faceTexture(img, 1, { fit: spec.logo ? 'contain' : 'cover', background: PALETTE.surface }));
    const lid = accentMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(side, side, side), [art, art, lid, lid, art, art]);
    const group = new THREE.Group();
    group.add(mesh);
    return { group, size: side * 1.45 };
  },
  phone: (img) => {
    const w = 1.05;
    const h = 2.15;
    const depth = 0.11;
    const group = new THREE.Group();
    group.add(slab(w, h, 0.17, depth, bodyMaterial()));
    const screen = faceTexture(img, (w * 0.9) / (h * 0.94), { fit: 'cover', background: PALETTE.surface, radius: 0.1 });
    group.add(face(normalizedShapeGeometry(w * 0.9, h * 0.94, 0.12), screenMaterial(screen), depth / 2 + 0.031));
    const notch = new THREE.Mesh(normalizedShapeGeometry(0.28, 0.07, 0.035), new THREE.MeshBasicMaterial({ color: '#000000' }));
    notch.position.set(0, h * 0.44, depth / 2 + 0.035);
    group.add(notch);
    group.add(face(normalizedShapeGeometry(w * 0.96, h * 0.97, 0.15), accentMaterial(), -depth / 2 - 0.03, true));
    return { group, size: h };
  },
  screen: (img) => {
    const w = 2.6;
    const h = 1.56;
    const depth = 0.09;
    const group = new THREE.Group();
    group.add(slab(w, h, 0.06, depth, bodyMaterial()));
    const screen = faceTexture(img, (w * 0.95) / (h * 0.92), { fit: 'cover', background: PALETTE.surface, radius: 0.01 });
    group.add(face(normalizedShapeGeometry(w * 0.95, h * 0.92, 0.02), screenMaterial(screen), depth / 2 + 0.031));
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.06), bodyMaterial());
    neck.position.set(0, -h / 2 - 0.2, -0.04);
    group.add(neck);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 48), bodyMaterial());
    base.scale.z = 0.5;
    base.position.set(0, -h / 2 - 0.42, -0.04);
    group.add(base);
    return { group, size: w * 1.05 };
  },
  coin: (img) => {
    const radius = 1;
    const art = faceTexture(img, 1, { fit: 'contain', background: PALETTE.surface, round: true });
    art.center.set(0.5, 0.5);
    art.rotation = Math.PI / 2;
    const material = [accentMaterial(), printMaterial(art), printMaterial(art)];
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.18, 96), material);
    mesh.rotation.x = Math.PI / 2;
    const group = new THREE.Group();
    group.add(mesh);
    return { group, size: radius * 2.2 };
  },
};

const shadowBlob = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0,0,0,0.55)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

const environmentFor = (renderer) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.bg);
  const light = (color, intensity, x, y, z, w, h) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  light('#ffffff', 3, 0, 6, 4, 8, 3);
  light(PALETTE.accent, 2, -6, 1, -2, 4, 6);
  light(PALETTE.accent2, 1.5, 6, 0, 2, 3, 5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.04);
  pmrem.dispose();
  return target.texture;
};

const MOTIONS = {
  float: (local) => ({ ry: -0.42 + 0.3 * Math.sin(local * 0.7), rx: 0.1 * Math.sin(local * 0.9 + 0.6), y: 0.06 * Math.sin(local * 1.3) }),
  turntable: (local) => ({ ry: -0.6 + local * 0.85, rx: 0.16, y: 0.04 * Math.sin(local * 1.1) }),
  reveal: (local, sinceCue) => {
    const turn = easeInOut(clamp01(sinceCue / 1.3));
    const sway = MOTIONS.float(local);
    return { ry: Math.PI * (1 - turn) + sway.ry * turn, rx: sway.rx, y: sway.y };
  },
};

const measure = (el) => {
  if (el.clientWidth > 1 && el.clientHeight > 1) return { width: el.clientWidth, height: el.clientHeight };
  const section = el.closest('[data-scene]');
  if (!section) return { width: 0, height: 0 };
  const { visibility, display } = section.style;
  section.style.visibility = 'hidden';
  section.style.display = 'block';
  const size = { width: el.clientWidth, height: el.clientHeight };
  section.style.visibility = visibility;
  section.style.display = display;
  return size;
};

const buildObject = async (entry) => {
  const { el } = entry;
  const spec = JSON.parse(el.dataset.object3d);
  const img = await loadImage(spec.image);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(1, 1, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = environmentFor(renderer);
  scene.add(new THREE.HemisphereLight('#ffffff', PALETTE.bg, 1.1));
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(PALETTE.accent, 2.2);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const { group, size } = (BUILDERS[spec.shape] || BUILDERS.card)(img, spec);
  const pivot = new THREE.Group();
  pivot.add(group);
  scene.add(pivot);
  const shadow = shadowBlob();
  shadow.position.y = -size * 0.62;
  shadow.scale.setScalar(size * 0.55);
  scene.add(shadow);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  let fitted = '';
  const fitTo = (width, height) => {
    const key = `${width}x${height}`;
    if (key === fitted) return;
    fitted = key;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const distance = Math.max(size * 1.25, (size * 1.25) / camera.aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, size * 0.12, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  const laidOut = measure(el);
  const motion = MOTIONS[spec.motion] || MOTIONS.float;
  return (time) => {
    const timing = (window.__mgObjects || []).find((item) => item.el === el) || entry;
    if (time < timing.start - 0.05 || time > timing.end + 0.05) return;
    const visible = el.clientWidth > 1 && el.clientHeight > 1 ? { width: el.clientWidth, height: el.clientHeight } : laidOut;
    if (visible.width < 2 || visible.height < 2) return;
    fitTo(visible.width, visible.height);
    const local = time - timing.start;
    const sinceCue = time - timing.cue;
    const enter = easeOutBack(clamp01(sinceCue / 0.8));
    const pose = motion(local, sinceCue);
    pivot.rotation.set(pose.rx, pose.ry + (1 - clamp01(sinceCue / 0.8)) * 0.9, 0);
    pivot.position.y = pose.y + (1 - enter) * -0.4;
    pivot.scale.setScalar(0.55 + 0.45 * enter);
    shadow.material.opacity = 0.35 + 0.65 * enter;
    renderer.render(scene, camera);
  };
};

const renderers = [];
let lastTime = 0;
const renderAll = (time) => {
  lastTime = time;
  renderers.forEach((render) => render(time));
};
const ready = Promise.all(Array.from(document.querySelectorAll('.mg-object3d')).map((el) => buildObject({ el, start: 0, end: Infinity, cue: 0 }))).then((built) => {
  renderers.push(...built);
  renderAll(lastTime);
});

window.__mgFrameHooks = window.__mgFrameHooks || [];
window.__mgFrameHooks.push(renderAll);
window.addEventListener('hf-seek', (event) => {
  const time = Number(event.detail?.time) || 0;
  if (renderers.length === 0) event.detail?.waitUntil?.(ready);
  renderAll(time);
});
