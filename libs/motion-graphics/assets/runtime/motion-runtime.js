window.createMotionRuntime = function createMotionRuntime(T, W, compositionId) {
  const tl = gsap.timeline({ paused: true });
  const root = document.getElementById('root');
  const scenes = new Map(T.scenes.map((s) => [s.id, s]));
  const S = (id) => scenes.get(id).start;
  const E = (id) => scenes.get(id).end;
  const L = T.beatLength || 0.5;
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const ACCENT = token('--mg-accent') || '#0ea5e9';
  const ACCENT_SOFT = token('--mg-accent-soft') || 'rgba(14,165,233,0.18)';
  const GLOW = token('--mg-glow') || '0 10px 80px rgba(14,165,233,0.9)';
  const DEPTH = root.classList.contains('mg-depth');
  const DEPTH_PERSPECTIVE = 1100;
  const deep = (flat, extra) => (DEPTH ? { ...flat, ...extra, transformPerspective: DEPTH_PERSPECTIVE } : flat);
  const settled = (flat, extra) => (DEPTH ? { ...flat, ...extra } : flat);
  window.__mgObjects = [];
  window.__mgFrameHooks = window.__mgFrameHooks || [];
  const plain = (text) => String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

  const wordAt = (id, prefix) => {
    const slot = scenes.get(id);
    const wanted = plain(prefix);
    const found = (W[id] || []).find((w) => plain(w.w).startsWith(wanted));
    if (found) return slot.voStart + found.t;
    const scriptWords = String(slot.vo || '').split(/\s+/).map(plain).filter(Boolean);
    const index = scriptWords.findIndex((w) => w.startsWith(wanted));
    return slot.voStart + (index < 0 ? 0 : (slot.voDuration * index) / Math.max(1, scriptWords.length));
  };
  const beatFrom = (t, n) => {
    const after = T.beats.filter((b) => b >= t - 1e-3);
    return after[Math.max(0, n)] ?? t;
  };

  const UI_LEAD = 0.9;
  const UI_TAIL = 1.4;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const timeFor = (el, id, order) => {
    const start = S(id);
    if (el.dataset.cue) return Math.max(start + 0.05, wordAt(id, el.dataset.cue) - 0.12);
    if (el.dataset.at) return start + Number(el.dataset.at);
    if (el.dataset.slot !== undefined) return start + UI_LEAD + (Math.max(1, E(id) - start - UI_LEAD - UI_TAIL) * Number(el.dataset.slot)) / Math.max(1, Number(el.dataset.count));
    if (el.dataset.beat) return beatFrom(start, Number(el.dataset.beat));
    return start + 0.15 + order * (L / 2);
  };

  const dur = (el, fallback) => (el.dataset.dur ? Number(el.dataset.dur) : fallback);
  const sceneLength = (id) => E(id) - S(id);

  const nextUiStepTime = (el, id) => {
    let next = el.nextElementSibling;
    while (next && !next.hasAttribute('data-ui-step')) next = next.nextElementSibling;
    return next ? timeFor(next, id, 0) : null;
  };
  const nextUiZoomTime = (el, id) => {
    let next = el.nextElementSibling;
    while (next && next.dataset.uiStep !== 'zoom') next = next.nextElementSibling;
    return next ? timeFor(next, id, 0) : null;
  };
  const uiZoomHoldEnd = (el, id, t) => Math.max(t + 1.7, Math.min(E(id) - 0.5, nextUiZoomTime(el, id) ?? E(id)) - 0.35);
  const uiHoldEnd = (el, id, t, fallbackHold) => Math.min(E(id) - 0.5, Math.max(t + 0.9, nextUiStepTime(el, id) ?? t + fallbackHold));
  const uiRest = { scale: 1, xPercent: 0, yPercent: 0 };
  const uiFocus = ({ scale, cx, cy }) => ({ scale, xPercent: clamp((0.5 - scale * cx) * 100, (1 - scale) * 100, 0), yPercent: clamp((0.5 - scale * cy) * 100, (1 - scale) * 100, 0) });

  const canSplit = typeof SplitText !== 'undefined';
  if (canSplit) gsap.registerPlugin(SplitText);
  const TITLE_ENTRANCES = new Set(['rise', 'left', 'right', 'pop', 'fade', 'blur']);
  const SCRAMBLE_GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=?';
  const scrambleGlyph = (index, step) => SCRAMBLE_GLYPHS[((Math.imul(index + 1, 2654435761) ^ Math.imul(step + 7, 40503)) >>> 0) % SCRAMBLE_GLYPHS.length];
  const splitStagger = (count, total, max) => Math.min(max, total / Math.max(1, count));
  const splitTitle = (el, t, vars, build) => {
    if (!canSplit) return ANIMS.rise(el, t);
    const byLines = /lines/.test(vars.type);
    SplitText.create(el, {
      ...vars,
      ...(byLines ? { autoSplit: true } : {}),
      onSplit: (self) => {
        const tween = build(self);
        tl.add(tween, t);
        return tween;
      },
    });
  };
  const scrambleChars = (chars, duration) => {
    const finals = chars.map((c) => c.textContent);
    const state = { p: 0 };
    const paint = () => {
      const step = Math.floor(state.p * 36);
      chars.forEach((c, i) => {
        const reveal = (i + 1) / chars.length;
        const shown = state.p >= reveal;
        const scrambling = !shown && state.p > 0 && state.p > reveal - 0.45;
        c.textContent = shown ? finals[i] : scrambleGlyph(i, step);
        c.style.opacity = shown || scrambling ? '1' : '0';
      });
    };
    chars.forEach((c) => {
      c.style.opacity = '0';
    });
    return gsap.to(state, { p: 1, duration, ease: 'none', onUpdate: paint, onComplete: paint });
  };

  const ANIMS = {
    'split-chars': (el, t) => splitTitle(el, t, { type: 'words,chars', charsClass: 'mg-split-char' }, (self) =>
      gsap.from(self.chars, { opacity: 0, yPercent: 70, rotate: 6, duration: dur(el, 0.5), ease: 'back.out(1.7)', stagger: splitStagger(self.chars.length, 0.7, 0.035) })),
    'split-words': (el, t) => splitTitle(el, t, { type: 'words', wordsClass: 'mg-split-word' }, (self) =>
      gsap.from(self.words, { opacity: 0, y: 38, filter: 'blur(8px)', duration: dur(el, 0.55), ease: 'power3.out', stagger: splitStagger(self.words.length, 0.6, 0.09) })),
    'split-lines': (el, t) => splitTitle(el, t, { type: 'lines', linesClass: 'mg-split-line' }, (self) =>
      gsap.from(self.lines, { opacity: 0, x: -70, duration: dur(el, 0.6), ease: 'power3.out', stagger: 0.14 })),
    'mask-up': (el, t) => splitTitle(el, t, { type: 'lines', mask: 'lines', linesClass: 'mg-split-line' }, (self) =>
      gsap.from(self.lines, { yPercent: 110, duration: dur(el, 0.75), ease: 'expo.out', stagger: 0.12 })),
    'flip-words': (el, t) => splitTitle(el, t, { type: 'words', wordsClass: 'mg-split-word' }, (self) =>
      gsap.from(self.words, { opacity: 0, rotationX: -95, y: 24, transformOrigin: '50% 100%', transformPerspective: 700, duration: dur(el, 0.7), ease: 'back.out(1.6)', stagger: splitStagger(self.words.length, 0.6, 0.1) })),
    'depth-chars': (el, t) => splitTitle(el, t, { type: 'words,chars', charsClass: 'mg-split-char' }, (self) =>
      gsap.from(self.chars, { opacity: 0, z: 180, rotationY: -28, transformPerspective: 900, duration: dur(el, 0.5), ease: 'power3.out', stagger: splitStagger(self.chars.length, 0.45, 0.025) })),
    scramble: (el, t) => splitTitle(el, t, { type: 'words,chars', charsClass: 'mg-split-char' }, (self) =>
      scrambleChars(self.chars, dur(el, Math.min(1.2, 0.35 + 0.03 * self.chars.length)))),
    rise: (el, t) => tl.fromTo(el, deep({ opacity: 0, y: 46 }, { rotationX: -32, z: -140, transformOrigin: '50% 100%' }), settled({ opacity: 1, y: 0, duration: dur(el, 0.6), ease: 'power3.out' }, { rotationX: 0, z: 0, duration: dur(el, 0.75) }), t),
    left: (el, t) => tl.fromTo(el, deep({ opacity: 0, x: -70 }, { rotationY: 38, z: -160, transformOrigin: '0% 50%' }), settled({ opacity: 1, x: 0, duration: dur(el, 0.65), ease: 'power3.out' }, { rotationY: 0, z: 0, duration: dur(el, 0.8) }), t),
    right: (el, t) => tl.fromTo(el, deep({ opacity: 0, x: 90 }, { rotationY: -38, z: -180, transformOrigin: '100% 50%' }), settled({ opacity: 1, x: 0, duration: dur(el, 0.7), ease: 'power3.out' }, { rotationY: 0, z: 0, duration: dur(el, 0.85) }), t),
    pop: (el, t) => tl.fromTo(el, deep({ opacity: 0, scale: 0.6 }, { z: -260, rotationX: 18 }), settled({ opacity: 1, scale: 1, duration: dur(el, 0.45), ease: 'back.out(2.2)' }, { z: 0, rotationX: 0, duration: dur(el, 0.6) }), t),
    object3d: (el, t, id) => {
      window.__mgObjects.push({ el, cue: t, start: S(id), end: E(id) });
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' }, t);
    },
    fade: (el, t) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur(el, 0.4) }, t),
    blur: (el, t) => tl.fromTo(el, { opacity: 0, scale: 1.22, filter: 'blur(16px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: dur(el, 0.9), ease: 'expo.out' }, t),
    wipe: (el, t) => tl.fromTo(el, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: dur(el, 0.55), ease: 'power3.inOut' }, t),
    'wipe-up': (el, t) => tl.fromTo(el, { opacity: 0, clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, clipPath: 'inset(0% 0 0 0)', duration: dur(el, 0.6), ease: 'power3.inOut' }, t),
    swap: (el, t) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur(el, 0.3) }, t),
    hide: (el, t) => tl.fromTo(el, { opacity: 1 }, { opacity: 0, duration: dur(el, 0.25), immediateRender: false }, t),
    strike: (el, t) => tl.fromTo(el, { scaleX: 0 }, { scaleX: 1, duration: dur(el, 0.25), ease: 'power3.out' }, t),
    dim: (el, t) => tl.fromTo(el, { opacity: 1 }, { opacity: 0.4, duration: dur(el, 0.3), immediateRender: false }, t),
    draw: (el, t) => tl.fromTo(el, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur(el, 0.7), ease: 'power2.inOut' }, t),
    ring: (el, t) => tl.fromTo(el, { strokeDasharray: '0 1' }, { strokeDasharray: '1 0', duration: dur(el, 2), ease: 'none' }, t),
    press: (el, t) => {
      tl.to(el, { scale: 0.92, duration: 0.1, ease: 'power2.in' }, t);
      tl.to(el, { scale: 1, duration: 0.35, ease: 'back.out(3)' }, t + 0.1);
    },
    tap: (el, t) => {
      tl.fromTo(el, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.2 }, t);
      tl.to(el, { opacity: 0, scale: 1.7, duration: 0.4 }, t + 0.25);
    },
    select: (el, t) => tl.to(el, { borderColor: ACCENT, backgroundColor: ACCENT_SOFT, duration: 0.25 }, t),
    glow: (el, t) => tl.fromTo(el, { boxShadow: '0 0 0 rgba(0,0,0,0)' }, { boxShadow: GLOW, duration: L, yoyo: true, repeat: 5, ease: 'sine.inOut' }, t),
    shake: (el, t) => tl.fromTo(el, { x: 0 }, { x: 10, duration: 0.05, yoyo: true, repeat: 5, ease: 'none' }, t),
    float: (el, t, id) => tl.fromTo(el, { y: 0 }, { y: -16, duration: Math.max(1, sceneLength(id) - (t - S(id))), ease: 'sine.inOut', immediateRender: false }, t),
    kenburns: (el, t, id) => tl.fromTo(el, { scale: 1.14 }, { scale: 1, duration: Math.max(1, E(id) - t), ease: 'none' }, t),
    sweep: (el, t, id) => tl.fromTo(el, { rotate: 0 }, { rotate: 720, duration: Math.max(1, E(id) - t), ease: 'none' }, t),
    scroll: (el, t, id) => tl.fromTo(el, { objectPosition: '50% 0%' }, { objectPosition: '50% 80%', duration: Math.max(1, E(id) - t - 0.6), ease: 'sine.inOut' }, t),
    plug: (el, t) => {
      tl.fromTo(el, { x: -340, opacity: 0 }, { x: -18, opacity: 1, duration: dur(el, 0.55), ease: 'power3.out' }, t);
      tl.to(el, { x: 0, duration: 0.18, ease: 'back.in(3)' }, t + 0.6);
    },
    flip: (el, t) => tl.fromTo(el, { rotationY: 158, rotationX: 6 }, { rotationY: 0, rotationX: 0, duration: dur(el, 1.1), ease: 'power3.inOut' }, t),
    tilt: (el, t, id) => tl.fromTo(el, { rotationY: -16 }, { rotationY: -8, duration: Math.max(1, E(id) - t), ease: 'sine.inOut' }, t),
    'power-on': (el, t) => {
      tl.fromTo(el, { opacity: 0, clipPath: 'inset(49.5% 0 49.5% 0)', filter: 'brightness(4)' }, { opacity: 1, duration: 0.12 }, t);
      tl.to(el, { clipPath: 'inset(0% 0 0% 0)', filter: 'brightness(1)', duration: dur(el, 0.45), ease: 'expo.out' }, t + 0.12);
    },
    dust: (el, t, id) => tl.fromTo(el, { y: 0, opacity: 0.8 }, { y: Number(el.dataset.fall || 160), opacity: 0, duration: Math.max(1, E(id) - t), ease: 'none' }, t),
    scan: (el, t) => tl.fromTo(el, { xPercent: -120, opacity: 1 }, { xPercent: 1100, opacity: 0.2, duration: dur(el, 1.3), ease: 'power1.inOut' }, t),
    settle: (el, t, id) => tl.fromTo(el, { rotationY: -28, rotationX: 14, scale: 0.9 }, { rotationY: -7, rotationX: 4, scale: 1, duration: Math.max(1, E(id) - t), ease: 'power2.out' }, t),
    drop: (el, t) => tl.fromTo(el, { opacity: 0, y: -160 }, { opacity: 1, y: 0, duration: dur(el, 0.5), ease: 'bounce.out' }, t),
    drive: (el, t) => tl.fromTo(el, { x: -520, opacity: 0 }, { x: 0, opacity: 1, duration: dur(el, 1.6), ease: 'power2.out' }, t),
    spin: (el, t) => tl.fromTo(el, { rotation: 0 }, { rotation: 900, transformOrigin: '50% 50%', duration: dur(el, 1.6), ease: 'power2.out' }, t),
    shackle: (el, t) => tl.fromTo(el, { y: -22 }, { y: 0, duration: dur(el, 0.35), ease: 'back.in(2)' }, t),
    advance: (el, t) => {
      const step = Number(el.dataset.step || 200);
      tl.to(el, { x: step, duration: 0.55, ease: 'power3.inOut' }, t);
      tl.to(el, { x: step * 2, duration: 0.55, ease: 'power3.inOut' }, t + 0.9);
    },
    type: (el, t) => {
      const text = el.dataset.text || '';
      const state = { i: 0 };
      el.textContent = '';
      tl.to(state, { i: text.length, duration: dur(el, Math.min(1.6, 0.04 * text.length + 0.3)), ease: 'none', onUpdate: () => { el.textContent = text.slice(0, Math.round(state.i)); } }, t);
    },
    dots: (el, t) => {
      const count = Number(el.dataset.count || 9);
      const state = { i: 0 };
      el.textContent = '';
      tl.to(state, { i: count, duration: dur(el, 0.9), ease: 'none', onUpdate: () => { el.textContent = '•'.repeat(Math.round(state.i)); } }, t);
    },
    count: (el, t) => {
      const from = Number(el.dataset.from || 0);
      const to = Number(el.dataset.to || 0);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const state = { n: from };
      el.textContent = prefix + String(from) + suffix;
      tl.to(state, { n: to, duration: dur(el, 1.3), ease: 'power2.out', onUpdate: () => { el.textContent = prefix + String(Math.round(state.n)) + suffix; } }, t);
    },
    aim: (el, t) => tl.fromTo(el, { opacity: 0, x: 260, y: 220 }, { opacity: 1, x: 0, y: 0, duration: dur(el, 0.8), ease: 'power2.inOut' }, t),
    banner: (el, t) => {
      const plates = Array.from(el.querySelectorAll('.mg-h-title, .mg-grad'));
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.01 }, t);
      plates.forEach((plate, i) => {
        const at = t + i * 0.24;
        tl.fromTo(plate, { clipPath: 'inset(0 100% 0 0)', scaleX: 0.92, transformOrigin: '0% 50%' }, { clipPath: 'inset(0 0% 0 0)', scaleX: 1, duration: 0.42, ease: 'expo.out' }, at);
        tl.fromTo(plate, { scale: 1 }, { scale: 1.06, duration: 0.09, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, at + 0.34);
        if (canSplit) {
          SplitText.create(plate, { type: 'words', wordsClass: 'mg-split-word', onSplit: (self) => {
            const tween = gsap.from(self.words, { yPercent: 90, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.045 });
            tl.add(tween, at + 0.1);
            return tween;
          } });
        }
      });
    },
    orient: (el, t, id) => {
      const d = el.dataset;
      const n = (key, fallback) => (d[key] === undefined ? fallback : Number(d[key]));
      tl.fromTo(el, { rotationX: n('rx0', 0), rotationY: n('ry0', 0), rotationZ: n('rz0', 0), scale: n('s0', 1) }, { rotationX: n('rx1', 0), rotationY: n('ry1', 0), rotationZ: n('rz1', 0), scale: 1, duration: Math.max(1, E(id) - t), ease: 'expo.out' }, t);
    },
    'open-lid': (el, t) => tl.fromTo(el, { rotationX: -86 }, { rotationX: 0, duration: dur(el, 1), ease: 'power3.out' }, t),
    'pin-fall': (el, t) => tl.fromTo(el, { z: 360, opacity: 0 }, { z: 0, opacity: 1, duration: dur(el, 0.6), ease: 'bounce.out' }, t),
    clock: (el, t) => {
      const times = (el.dataset.times || '').split('|');
      const steps = (el.dataset.steps || '').split('|').map(Number);
      const last = Math.max(0.1, steps[steps.length - 1] || 0.1);
      const state = { s: 0 };
      el.textContent = times[0];
      tl.to(state, { s: last, duration: last, ease: 'none', onUpdate: () => {
        let index = 0;
        steps.forEach((step, i) => { if (state.s >= step) index = i; });
        el.textContent = times[index];
      } }, t);
      steps.slice(1).forEach((step) => tl.fromTo(el, { scale: 1 }, { scale: 1.22, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, t + step));
    },
    'slide-in': (el, t) => {
      tl.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: dur(el, 0.6), ease: 'power3.inOut' }, t);
      const prev = el.previousElementSibling;
      if (prev) tl.to(prev, { xPercent: -100, duration: dur(el, 0.6), ease: 'power3.inOut' }, t);
    },
    rub: (el, t) => tl.to(el, { opacity: 0.12, filter: 'blur(4px)', duration: 0.35, ease: 'power1.out' }, t),
    erase: (el, t) => {
      tl.fromTo(el, { opacity: 0, x: 0, y: 0 }, { opacity: 1, duration: 0.15 }, t);
      [[300, 30], [40, 90], [320, 150], [60, 210], [260, 260]].forEach(([x, y], i) => tl.to(el, { x, y, duration: 0.3, ease: 'sine.inOut' }, t + 0.15 + i * 0.3));
      tl.to(el, { opacity: 0, duration: 0.2 }, t + 1.75);
    },
    bob: (el, t, id) => tl.fromTo(el, { y: 0 }, { y: -7, duration: 0.32, yoyo: true, repeat: Math.max(1, Math.floor((E(id) - t) / 0.32) - 1), ease: 'sine.inOut', immediateRender: false }, t),
    sway: (el, t, id) => tl.fromTo(el, { rotation: -1.5, transformOrigin: '50% 100%' }, { rotation: 1.5, duration: 0.9, yoyo: true, repeat: Math.max(1, Math.floor((E(id) - t) / 0.9) - 1), ease: 'sine.inOut', immediateRender: false }, t),
    'turn-head': (el, t) => {
      tl.to(el, { rotation: -16, x: -14, duration: 0.35, ease: 'power2.out' }, t);
      tl.to(el, { rotation: 0, x: 0, duration: 0.4, ease: 'power2.inOut' }, t + 1.3);
    },
    'look-down': (el, t) => tl.to(el, { y: 16, scaleY: 0.94, duration: 0.45, ease: 'power2.out' }, t),
    'glow-on': (el, t) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power1.out' }, t),
    'grow-down': (el, t) => tl.fromTo(el, { opacity: 0, scaleY: 0, transformOrigin: '50% 0%' }, { opacity: 1, scaleY: 1, duration: dur(el, 0.4), ease: 'power3.out' }, t),
    'toggle-on': (el, t) => {
      tl.to(el, { backgroundColor: '#22c55e', duration: 0.25 }, t);
      tl.to(el.firstElementChild, { x: 30, duration: 0.25, ease: 'power2.out' }, t);
    },
    drift: (el, t, id) => tl.fromTo(el, { scale: 0.97 }, { scale: 1.04, duration: Math.max(1, E(id) - t), ease: 'sine.inOut' }, t),
    flicker: (el, t) => tl.fromTo(el, { opacity: 0 }, { opacity: 0.55, duration: 0.05, yoyo: true, repeat: 9, ease: 'steps(1)' }, t),
    jitter: (el, t, id) => tl.fromTo(el, { x: -6 }, { x: 6, duration: 0.06, yoyo: true, repeat: Math.max(1, Math.floor((E(id) - t) / 0.06) - 1), ease: 'steps(2)' }, t),
    stamp: (el, t) => {
      tl.fromTo(el, { opacity: 0, scale: 2.4, rotation: -14 }, { opacity: 1, scale: 1, rotation: -7, duration: 0.28, ease: 'power4.in' }, t);
      tl.fromTo(el.parentElement, { x: 0 }, { x: 9, duration: 0.04, yoyo: true, repeat: 5, ease: 'none', immediateRender: false }, t + 0.28);
    },
    'typing-dots': (el, t) => {
      tl.fromTo(el, { opacity: 0, scale: 0.7, display: 'flex' }, { opacity: 1, scale: 1, duration: 0.15, ease: 'back.out(2)' }, t);
      Array.from(el.children).forEach((dot, i) => tl.fromTo(dot, { y: 0 }, { y: -8, duration: 0.12, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, t + 0.05 + i * 0.08));
      tl.to(el, { opacity: 0, scale: 0.7, display: 'none', duration: 0.1 }, t + dur(el, 0.34) - 0.05);
    },
    bubble: (el, t) => tl.fromTo(el, { opacity: 0, scale: 0.5, y: 24, display: 'none', transformOrigin: el.classList.contains('out') ? '100% 100%' : '0% 100%' }, { opacity: 1, scale: 1, y: 0, display: 'block', duration: 0.38, ease: 'back.out(2.4)' }, t),
    read: (el, t) => tl.fromTo(el, { color: '#94a3b8' }, { color: '#38bdf8', duration: 0.2 }, t),
    pulse: (el, t, id) => {
      const step = 0.62;
      for (let at = t; at < Math.min(E(id), t + dur(el, 3)); at += step) tl.fromTo(el, { scale: 1 }, { scale: 1.18, duration: 0.1, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, at);
    },
    fill: (el, t) => tl.fromTo(el, { scaleX: 0, opacity: 1, transformOrigin: '0% 50%' }, { scaleX: 1, duration: dur(el, 0.45), ease: 'power1.inOut' }, t),
    own: (el, t) => tl.to(el, { scale: 1.03, boxShadow: '0 0 0 4px ' + ACCENT + ', 0 18px 40px rgba(0,0,0,0.35)', duration: 0.35, ease: 'back.out(2)' }, t),
    ripple: (el, t) => tl.fromTo(el, { scale: 0.3, opacity: 0.9, transformOrigin: '50% 50%' }, { scale: 9, opacity: 0, duration: 1.3, ease: 'power2.out' }, t),
    'ui-mark': () => undefined,
    'ui-click': (el, t) => {
      tl.fromTo(el, { opacity: 0, scale: 0.25 }, { opacity: 1, scale: 1, duration: 0.18, ease: 'power2.out' }, t);
      tl.to(el, { opacity: 0, scale: 1.3, duration: 0.45, ease: 'power1.out' }, t + 0.18);
    },
    'ui-type': (el, t) => {
      const text = el.dataset.text || '';
      const target = el.firstElementChild;
      const state = { i: 0 };
      target.textContent = '';
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 }, t);
      tl.to(state, { i: text.length, duration: Math.min(2.4, 0.06 * text.length + 0.3), ease: 'none', onUpdate: () => { target.textContent = text.slice(0, Math.round(state.i)); } }, t + 0.2);
    },
    'ui-highlight': (el, t, id) => {
      tl.fromTo(el, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }, t);
      tl.to(el, { opacity: 0, duration: 0.3 }, uiHoldEnd(el, id, t, 2.4));
    },
    'ui-callout': (el, t, id) => {
      tl.fromTo(el, { opacity: 0, scale: 0.8, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(2)' }, t);
      tl.to(el, { opacity: 0, duration: 0.3 }, uiHoldEnd(el, id, t, 3));
    },
    'ui-zoom': (el, t, id) => {
      const zoom = el.closest('.mg-ui-zoom');
      const focus = uiFocus({ scale: Number(el.dataset.scale), cx: Number(el.dataset.cx), cy: Number(el.dataset.cy) });
      tl.fromTo(zoom, uiRest, { ...focus, duration: 0.8, ease: 'power2.inOut', immediateRender: false }, t);
      tl.fromTo(zoom, focus, { ...uiRest, duration: 0.7, ease: 'power2.inOut', immediateRender: false }, uiZoomHoldEnd(el, id, t));
    },
    'ui-autocamera': (el, t, id) => {
      const zoom = el.closest('.mg-ui-zoom');
      const scene = el.closest('[data-scene]');
      const bodies = Array.from(scene.querySelectorAll('.mg-ui-bubble-body'));
      const anchors = Array.from(scene.querySelectorAll('.mg-ui-anchor'));
      const pin = scene.querySelector('.mg-ui-pin');
      const keyframes = Array.from(scene.querySelectorAll('[data-cam-scale]'))
        .map((step) => ({ t: timeFor(step, id, 0), scale: Number(step.dataset.camScale), cx: Number(step.dataset.camCx), cy: Number(step.dataset.camCy) }))
        .sort((a, b) => a.t - b.t)
        .filter((frame, i, all) => i === 0 || frame.scale !== all[i - 1].scale || frame.cx !== all[i - 1].cx || frame.cy !== all[i - 1].cy);
      let previous = { scale: 1, cx: 0.5, cy: 0.5 };
      let previousArrival = S(id) + 0.3;
      keyframes.forEach((frame) => {
        const arrival = Math.max(previousArrival + 0.3, frame.t - 0.12);
        const start = Math.max(previousArrival + 0.05, arrival - 0.75);
        const duration = arrival - start;
        const timing = { duration, ease: 'power2.inOut', immediateRender: false };
        tl.fromTo(zoom, uiFocus(previous), { ...uiFocus(frame), ...timing }, start);
        bodies.forEach((body) => tl.fromTo(body, { scale: 1 / previous.scale }, { scale: 1 / frame.scale, ...timing }, start));
        anchors.forEach((anchor) => tl.fromTo(anchor, { '--mg-inv': 1 / previous.scale }, { '--mg-inv': 1 / frame.scale, ...timing }, start));
        if (pin) tl.fromTo(pin, { scale: 1 / previous.scale }, { scale: 1 / frame.scale, ...timing }, start);
        previous = frame;
        previousArrival = arrival;
      });
    },
    'ui-cursor': (el, t, id) => {
      const waypoints = Array.from(el.closest('[data-scene]').querySelectorAll('[data-ui-step][data-px]'))
        .map((step) => ({ t: timeFor(step, id, 0), x: Number(step.dataset.px), y: Number(step.dataset.py), click: step.dataset.uiStep === 'click' }))
        .sort((a, b) => a.t - b.t);
      if (!waypoints.length) return;
      const arrow = el.querySelector('.mg-ui-cursor');
      const first = waypoints[0];
      let previous = { x: clamp(first.x - 0.14, 0, 1), y: clamp(first.y + 0.14, 0, 1), t: first.t - 0.9 };
      gsap.set(el, { xPercent: previous.x * 100, yPercent: previous.y * 100 });
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 }, Math.max(S(id) + 0.05, first.t - 0.9));
      waypoints.forEach((point) => {
        const travelStart = Math.max(previous.t + 0.12, point.t - 0.75, S(id) + 0.05);
        tl.fromTo(el, { xPercent: previous.x * 100, yPercent: previous.y * 100 }, { xPercent: point.x * 100, yPercent: point.y * 100, duration: Math.max(0.12, point.t - travelStart), ease: 'power2.inOut', immediateRender: false }, travelStart);
        if (point.click) {
          tl.to(arrow, { scale: 0.8, duration: 0.08, ease: 'power2.in' }, point.t);
          tl.to(arrow, { scale: 1, duration: 0.2, ease: 'back.out(3)' }, point.t + 0.08);
        }
        previous = point;
      });
    },
    seq: (el, t) => {
      const items = Array.from(el.children);
      const step = dur(el, 3) / items.length;
      items.forEach((child, i) => {
        tl.fromTo(child, { opacity: 0 }, { opacity: 1, duration: 0.04 }, t + i * step);
        if (i < items.length - 1) tl.to(child, { opacity: 0, duration: 0.04 }, t + (i + 1) * step);
      });
    },
  };

  const curve = (a, b, vertical) => {
    if (vertical) {
      const my = (a.y + b.y) / 2;
      return `M${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
    }
    const mx = (a.x + b.x) / 2;
    return `M${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  };
  const renderScale = () => root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
  const anchorPoint = (el, side, base) => {
    const k = renderScale();
    const box = el.getBoundingClientRect();
    const r = { width: box.width / k, height: box.height / k };
    const x = (box.left - base.left) / k;
    const y = (box.top - base.top) / k;
    if (side === 'right') return { x: x + r.width, y: y + r.height / 2 };
    if (side === 'left') return { x, y: y + r.height / 2 };
    if (side === 'top') return { x: x + r.width / 2, y };
    if (side === 'bottom') return { x: x + r.width / 2, y: y + r.height };
    return { x: x + r.width / 2, y: y + r.height / 2 };
  };
  const drawLinks = () => {
    const vertical = root.classList.contains('fmt-9x16');
    document.querySelectorAll('svg[data-links]').forEach((svg) => {
      if (svg.getClientRects().length === 0) return;
      const scope = svg.closest('.scene-in');
      const base = svg.getBoundingClientRect();
      svg.querySelectorAll('path[data-from]').forEach((path) => {
        const from = scope.querySelector(path.dataset.from);
        const to = scope.querySelector(path.dataset.to);
        if (!from || !to) return;
        const fromBox = from.getBoundingClientRect();
        const toBox = to.getBoundingClientRect();
        const targetAbove = toBox.top + toBox.height / 2 < fromBox.top + fromBox.height / 2;
        const insideSide = (el, side) => (el.classList.contains('mg-box') || (el.classList.contains('dev') && (side === 'top' || side === 'bottom')) ? 'center' : side);
        const a = anchorPoint(from, insideSide(from, vertical ? (targetAbove ? 'top' : 'bottom') : path.dataset.fromSide || 'right'), base);
        const b = anchorPoint(to, insideSide(to, vertical ? (targetAbove ? 'bottom' : 'top') : path.dataset.toSide || 'left'), base);
        path.setAttribute('d', curve(a, b, vertical));
      });
    });
  };

  document.querySelectorAll('[data-scene]').forEach((section) => {
    section.style.visibility = 'hidden';
    section.style.display = 'block';
  });
  drawLinks();
  document.querySelectorAll('[data-scene]').forEach((section) => {
    section.style.visibility = '';
    section.style.display = '';
  });

  tl.fromTo('#mg-progress', { scaleX: 0 }, { scaleX: 1, duration: T.duration, ease: 'none' }, 0);
  tl.fromTo('#mg-glow-a', { x: 0, y: 0 }, { x: 420, y: 160, duration: T.duration, ease: 'sine.inOut' }, 0);
  tl.fromTo('#mg-glow-b', { x: 0, y: 0 }, { x: -380, y: -120, duration: T.duration, ease: 'sine.inOut' }, 0);
  tl.fromTo('#mg-dots', { x: 0, y: 0 }, { x: -68, y: -34, duration: T.duration, ease: 'none' }, 0);
  const ticks = Array.from(document.querySelectorAll('#mg-ticks i'));
  T.beats.forEach((b, i) => {
    if (ticks.length) tl.fromTo(ticks[i % ticks.length], { backgroundColor: ACCENT, scale: 1.35 }, { backgroundColor: 'rgba(255,255,255,0.18)', scale: 1, duration: L * 0.9, ease: 'power2.out' }, b);
    if (i % 4 === 0) tl.fromTo('#mg-glow-a', { opacity: 1, scale: 1.07 }, { opacity: 0.78, scale: 1, duration: L * 3, ease: 'power2.out' }, b);
  });

  const chapterHost = document.getElementById('mg-chapter');
  const chapters = Array.from(document.querySelectorAll('[data-scene][data-chapter]')).map((section) => ({ ...scenes.get(section.dataset.scene), chapter: section.dataset.chapter }));
  const chapterStops = Array.from(document.querySelectorAll('[data-scene][data-chapter-end]')).map((section) => scenes.get(section.dataset.scene).start);
  chapters.forEach((s, i) => {
    const el = document.createElement('div');
    el.className = 'mg-chap mg-label';
    const number = document.createElement('span');
    number.className = 'mg-chap-n';
    number.textContent = String(i + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.textContent = s.chapter;
    el.append(number, label);
    chapterHost.appendChild(el);
    const ends = [chapters[i + 1]?.start, ...chapterStops.filter((t) => t > s.start)].filter((t) => t !== undefined);
    tl.fromTo(el, { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.3, ease: 'power3.out' }, Math.max(0.3, s.start + 0.02));
    if (ends.length) tl.to(el, { opacity: 0, x: -16, duration: 0.18, ease: 'power2.in' }, Math.min(...ends) - 0.18);
  });

  tl.fromTo('#mg-bug', { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.3);

  const HOLDS_ENDING = document.getElementById('root')?.dataset.ending === 'hold';
  const PUSHES = document.getElementById('root')?.dataset.transition === 'push';
  const PUSH_SEC = 0.45;
  const arrivesComposed = (el) => PUSHES && !el.dataset.cue && !el.dataset.beat && !el.dataset.slot && !(Number(el.dataset.at) > 1);
  let cornerLogoVisible = true;
  document.querySelectorAll('[data-scene]').forEach((section) => {
    const visible = section.dataset.cornerLogo !== 'off';
    if (visible === cornerLogoVisible) return;
    const start = scenes.get(section.dataset.scene).start;
    tl.to('#mg-bug', { autoAlpha: visible ? 1 : 0, duration: 0.2, ease: 'power2.out', overwrite: false }, Math.max(0.81, start));
    cornerLogoVisible = visible;
  });

  const SCENE_EXITS = {
    'blur-up': (inner, end) => tl.to(inner, { opacity: 0, y: -24, filter: 'blur(8px)', duration: 0.35, ease: 'power2.in' }, end - 0.35),
    'slide-left': (inner, end) => tl.to(inner, { opacity: 0, x: -140, duration: 0.4, ease: 'power3.in' }, end - 0.4),
    'scale-down': (inner, end) => tl.to(inner, { opacity: 0, scale: 0.9, duration: 0.38, ease: 'power2.in' }, end - 0.38),
    drop: (inner, end) => tl.to(inner, { opacity: 0, y: 70, duration: 0.36, ease: 'power2.in' }, end - 0.36),
    wipe: (inner, end) => tl.fromTo(inner, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.5, ease: 'power3.inOut', immediateRender: false }, end - 0.5),
    iris: (inner, end) => tl.fromTo(inner, { clipPath: 'circle(80% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', duration: 0.5, ease: 'power2.in', immediateRender: false }, end - 0.5),
    fold: (inner, end) => tl.fromTo(inner, { opacity: 1, rotationY: 0, x: 0, transformOrigin: '0% 50%', transformPerspective: 1500 }, { opacity: 0, rotationY: -72, x: -120, duration: 0.5, ease: 'power3.in', immediateRender: false }, end - 0.5),
    'push-back': (inner, end) => tl.fromTo(inner, { opacity: 1, z: 0, rotationX: 0, transformPerspective: 1500 }, { opacity: 0, z: -900, rotationX: 8, duration: 0.45, ease: 'power3.in', immediateRender: false }, end - 0.45),
    whip: (inner, end) => tl.fromTo(inner, { x: 0, opacity: 1, filter: 'blur(0px)' }, { x: -420, opacity: 0, filter: 'blur(18px)', duration: 0.3, ease: 'power4.in', immediateRender: false }, end - 0.3),
    'zoom-through': (inner, end) => tl.fromTo(inner, { scale: 1, opacity: 1, filter: 'blur(0px)' }, { scale: 1.45, opacity: 0, filter: 'blur(14px)', duration: 0.38, ease: 'power3.in', immediateRender: false }, end - 0.38),
    tumble: (inner, end) => tl.fromTo(inner, { opacity: 1, rotationX: 0, y: 0, transformOrigin: '50% 100%', transformPerspective: 1500 }, { opacity: 0, rotationX: 75, y: 120, duration: 0.5, ease: 'power3.in', immediateRender: false }, end - 0.5),
  };

  const SCENE_ENTRANCES = {
    whip: (inner, start) => tl.fromTo(inner, { x: 420, opacity: 0, filter: 'blur(18px)' }, { x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.34, ease: 'power4.out' }, start),
    'zoom-through': (inner, start) => tl.fromTo(inner, { scale: 0.72, opacity: 0, filter: 'blur(14px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.42, ease: 'power3.out' }, start),
  };

  const CAMERA_MOVES = {
    orbit: (stage, id, side) => {
      tl.fromTo(stage, { rotationY: 9 * side, rotationX: 5, z: -110 }, { rotationY: -4 * side, rotationX: -2, z: 30, duration: sceneLength(id), ease: 'sine.inOut', immediateRender: false }, S(id));
    },
    dolly: (stage, id) => {
      tl.fromTo(stage, { z: -70, rotationX: 2 }, { z: 25, rotationX: 0, duration: sceneLength(id), ease: 'sine.inOut', immediateRender: false }, S(id));
    },
    still: () => undefined,
  };
  let cameraSide = 1;

  const animNamesFor = (el, titleStyle) => {
    const names = el.dataset.anim.split(' ');
    if (!titleStyle || !el.classList.contains('mg-h')) return names;
    return names.map((name) => (TITLE_ENTRANCES.has(name) ? titleStyle : name));
  };

  const firstSection = document.querySelector('[data-scene]');
  document.querySelectorAll('[data-scene]').forEach((section) => {
    const id = section.dataset.scene;
    let order = 0;
    const lastSiblingTime = new Map();
    section.querySelectorAll('[data-anim]').forEach((el) => {
      const timed = el.dataset.cue || el.dataset.at || el.dataset.beat || el.dataset.slot;
      const natural = timeFor(el, id, timed ? 0 : order) + Number(el.dataset.after || 0);
      const previousSibling = lastSiblingTime.get(el.parentElement);
      const t = !timed && previousSibling !== undefined ? Math.max(natural, previousSibling + L / 2) : natural;
      if (!el.dataset.parallel) lastSiblingTime.set(el.parentElement, t);
      if (!timed && !el.dataset.parallel) order += 1;
      const composed = section !== firstSection && arrivesComposed(el);
      const moment = PUSHES && el.dataset.at ? S(id) + Number(el.dataset.at) / 2 : t;
      el.dataset.anim.split(' ').forEach((name, index) => {
        if (composed && TITLE_ENTRANCES.has(name)) return;
        const styled = animNamesFor(el, section.dataset.titleStyle)[index];
        if (ANIMS[styled]) ANIMS[styled](el, moment, id);
      });
    });
    if (section.dataset.flash) {
      tl.fromTo('#mg-flash', { opacity: 0 }, { opacity: 0.85, duration: 0.06 }, S(id));
      tl.to('#mg-flash', { opacity: 0, duration: 0.9, ease: 'power2.out' }, S(id) + 0.06);
    }
    const stage = section.querySelector('.mg-stage');
    if (DEPTH && stage) {
      (CAMERA_MOVES[section.dataset.camera] || CAMERA_MOVES.still)(stage, id, cameraSide);
      cameraSide = -cameraSide;
    }
    const inner = section.querySelector('.scene-in');
    const previous = section.previousElementSibling;
    const previousExit = previous && previous.dataset && previous.dataset.scene ? previous.dataset.exit : undefined;
    if (PUSHES && section !== firstSection) tl.fromTo(inner, { xPercent: 100 }, { xPercent: 0, duration: PUSH_SEC, ease: 'power3.inOut' }, S(id));
    else if (previousExit && SCENE_ENTRANCES[previousExit]) SCENE_ENTRANCES[previousExit](inner, S(id));
    const isLast = T.scenes[T.scenes.length - 1].id === id;
    if (isLast && HOLDS_ENDING) return;
    if (!isLast && PUSHES) tl.fromTo(inner, { xPercent: 0 }, { xPercent: -100, duration: PUSH_SEC, ease: 'power3.inOut', immediateRender: false }, E(id));
    else if (isLast) tl.to(inner, { opacity: 0, duration: 1.1, ease: 'power2.in' }, E(id) - 1.2);
    else (SCENE_EXITS[section.dataset.exit] || SCENE_EXITS['blur-up'])(inner, E(id));
  });
  if (!HOLDS_ENDING) tl.to('#mg-hud', { opacity: 0, duration: 1 }, T.duration - 1.2);

  const onFrame = () => {
    drawLinks();
    window.__mgFrameHooks.forEach((hook) => hook(tl.time()));
  };
  tl.eventCallback('onUpdate', onFrame);
  window.__timelines[compositionId] = tl;
  return tl;
};
