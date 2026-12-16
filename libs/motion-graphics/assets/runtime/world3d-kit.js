const root = document.getElementById('root');

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const easeOutBack = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
export const window01 = (t, from, len) => clamp01((t - from) / len);

const probe = document.createElement('canvas').getContext('2d');
export const cssVar = (name, fallback) => {
  const raw = root ? getComputedStyle(root).getPropertyValue(name).trim() : '';
  return raw || fallback;
};
export const cssColor = (name, fallback) => {
  probe.fillStyle = fallback;
  probe.fillStyle = cssVar(name, fallback);
  return probe.fillStyle;
};
export const FONT = cssVar('--mg-font-display', 'sans-serif');
export const ACCENT = cssColor('--mg-accent', '#0ea5e9');
export const HIGHLIGHT = cssColor('--mg-highlight', '#facc15');
export const TONES = { gold: '#c9a24a', brown: '#b8582f', purple: '#9b4f86', green: '#3f7a52', blue: '#3b6ea5', red: '#dc2626', brand: ACCENT };
export const tone = (name, fallback) => TONES[name] || fallback;
export const font = (weight, size) => `${weight} ${Math.round(size)}px ${FONT}`;

export const hoursOf = (text) => (String(text || '').match(/\d{1,2}/gu) || []).map(Number);
export const clockText = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
export const MONO = cssVar('--mg-font-mono', 'ui-monospace, monospace');
export const mono = (weight, size) => `${weight} ${Math.round(size)}px ${MONO}`;
