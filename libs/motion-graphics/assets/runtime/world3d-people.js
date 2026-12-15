import * as THREE from './three.module.min.js';
import { GLTFLoader } from './addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from './addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from './addons/libs/meshopt_decoder.module.js';
import { clamp01, easeInOut, lerp, window01 } from './world3d-kit.js';

const CAST = [
  { id: 'Male_Adult_06', rig: 'male' },
  { id: 'Female_Adult_01', rig: 'female' },
  { id: 'Male_Adult_12', rig: 'male' },
  { id: 'Female_Adult_08', rig: 'female' },
  { id: 'Male_Adult_03', rig: 'male' },
  { id: 'Female_Adult_05', rig: 'female' },
];

const IDLES = ['idle', 'idle_breathe', 'idle'];
const fileUrl = (name) => new URL(`./people/${name}.glb`, import.meta.url).href;

export async function loadPeople(count) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cast = CAST.slice(0, Math.max(1, Math.min(count, CAST.length)));
  const [female, male, ...avatars] = await Promise.all([fileUrl('anims-female'), fileUrl('anims-male'), ...cast.map((c) => fileUrl(c.id))].map((url) => loader.loadAsync(url)));
  return { clips: { female: female.animations, male: male.animations }, avatars: cast.map((c, i) => ({ ...c, gltf: avatars[i] })) };
}

function phoneIn(model) {
  const hand = model.getObjectByName('Bip01_R_Hand');
  if (!hand) return null;
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.009), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3, metalness: 0.5, emissive: '#93c5fd', emissiveIntensity: 0.3 }));
  phone.position.set(0.09, 0.02, 0.03);
  phone.rotation.set(0, 0, Math.PI / 2);
  hand.add(phone);
  const light = new THREE.PointLight('#9fd8ff', 0.8, 0.8, 1.5);
  light.position.set(0, 0, 0.1);
  phone.add(light);
  return light;
}

function roleOf(action, index, count) {
  if (action === 'look-phone' && index === 1) return 'phone';
  if (action === 'turn' && index === Math.min(2, count - 1)) return 'turn';
  if (action === 'celebrate') return 'celebrate';
  return 'wait';
}

function clipsFor(role, index, change) {
  const idle = IDLES[index % IDLES.length];
  if (role === 'phone') return [['phone_text', 0, change + 0.2], [idle, change + 0.2, 999]];
  if (role === 'turn') return [[idle, 0, 999]];
  if (role === 'celebrate') return [[idle, 0, change + 0.15], ['wave', change + 0.15, 999]];
  return [[idle, 0, 999]];
}

function aimHead(person, target, amount) {
  if (!person.head || amount <= 0) return;
  person.model.updateMatrixWorld(true);
  const headPos = person.head.getWorldPosition(new THREE.Vector3());
  const want = target.clone().sub(headPos).normalize();
  const body = new THREE.Vector3(Math.sin(person.model.rotation.y), 0, Math.cos(person.model.rotation.y));
  const delta = new THREE.Quaternion().setFromUnitVectors(body, want);
  const angle = 2 * Math.acos(Math.min(1, Math.abs(delta.w)));
  const part = new THREE.Quaternion().slerp(delta, (amount * Math.min(1, 1.2 / Math.max(angle, 0.0001))) / 2);
  [person.neck, person.head].forEach((bone) => {
    if (!bone) return;
    const world = bone.getWorldQuaternion(new THREE.Quaternion());
    const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(parent.invert().multiply(part.clone().multiply(world)));
    bone.updateMatrixWorld(true);
  });
}

function spawn(kit, scene, index, position, look, role, change) {
  const avatar = kit.avatars[index % kit.avatars.length];
  const model = cloneSkinned(avatar.gltf.scene);
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
  });
  model.position.copy(position);
  model.rotation.y = Math.atan2(look.x - position.x, look.z - position.z);
  scene.add(model);
  const phoneLight = role === 'phone' ? phoneIn(model) : null;
  const mixer = new THREE.AnimationMixer(model);
  const actions = clipsFor(role, index, change).map(([name, from, to]) => {
    const clip = THREE.AnimationClip.findByName(kit.clips[avatar.rig], name);
    const action = mixer.clipAction(clip);
    action.play();
    return { action, from, to, duration: clip.duration, loops: name !== 'wave' };
  });
  return { model, mixer, actions, role, phoneLight, phase: index * 1.7 + 0.4, baseYaw: model.rotation.y, head: model.getObjectByName('Bip01_Head'), neck: model.getObjectByName('Bip01_Neck'), bones: [model.getObjectByName('Bip01_Neck'), model.getObjectByName('Bip01_Head')], animated: [], aimed: null };
}

function restoreAnimated(person) {
  person.bones.forEach((bone, i) => {
    if (!bone) return;
    const untouched = person.aimed && person.aimed[i] && bone.quaternion.equals(person.aimed[i]);
    if (untouched) bone.quaternion.copy(person.animated[i]);
    person.animated[i] = bone.quaternion.clone();
  });
}

function gazeTarget(person, look, t) {
  const drift = Math.sin(t * 0.55 + person.phase) * 0.22 + Math.sin(t * 0.23 + person.phase * 2.1) * 0.12;
  const rise = Math.sin(t * 0.37 + person.phase * 1.3) * 0.08;
  return look.clone().add(new THREE.Vector3(drift, rise, 0));
}

function pose(person, t, look, change, dur) {
  person.actions.forEach(({ action, from, to, duration, loops }) => {
    const fadeIn = from === 0 ? 1 : clamp01((t - from) / 0.45);
    const fadeOut = 1 - clamp01((t - to) / 0.45);
    const local = from === 0 ? t + person.phase : Math.max(0, t - from);
    action.time = loops ? local % duration : Math.min(local, duration - 0.001);
    action.setEffectiveWeight(Math.max(0, Math.min(fadeIn, fadeOut)));
  });
  const turn = person.role === 'turn' ? 0.9 * easeInOut(window01(t, dur * 0.18, 0.5)) * (1 - easeInOut(window01(t, dur * 0.45, 0.5))) : 0;
  person.model.rotation.y = person.baseYaw + turn;
  person.mixer.update(0);
  restoreAnimated(person);
  const lookUp = person.role === 'phone' ? easeInOut(window01(t, change + 0.2, 1.1)) : 1;
  aimHead(person, gazeTarget(person, look, t), lerp(0, 0.75, lookUp));
  person.aimed = person.bones.map((bone) => bone && bone.quaternion.clone());
  if (person.phoneLight) person.phoneLight.intensity = 0.9 * (1 - lookUp) + 0.2;
}

export function placeRealPeople(kit, scene, people, target) {
  if (!kit || !people) return null;
  const look = new THREE.Vector3(target.x, Math.max(1.6, target.y || 1.8), target.z);
  const spots = Array.from({ length: people.count }, (_, i) => {
    const spread = (i - (people.count - 1) / 2) * 0.72;
    const depth = 0.35 + (i % 2) * 0.5 + Math.floor(i / 3) * 0.55;
    return new THREE.Vector3(target.x + spread, 0, Math.max(target.z + 2.6, -0.4) + depth);
  });
  let crowd = [];
  return {
    center: spots.reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(1 / spots.length),
    start(change) {
      crowd = spots.map((spot, i) => spawn(kit, scene, i, spot, look, roleOf(people.action, i, people.count), change));
    },
    animate(t, dur, change) {
      crowd.forEach((person) => pose(person, t, look, change, dur));
    },
  };
}
