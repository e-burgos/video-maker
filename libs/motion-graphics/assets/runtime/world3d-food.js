const FOOD_WORDS = [
  ['coffee', ['cafe', 'cortado', 'capuchino', 'cappuccino', 'latte', 'espresso', 'te ', 'te,', 'submarino', 'chocolatada']],
  ['croissant', ['medialuna', 'croissant', 'facturas', 'factura']],
  ['toast', ['tostado', 'sandwich', 'tostada', 'chipa', 'tostadas']],
  ['salad', ['ensalada', 'veggie', 'bowl', 'wrap']],
  ['milanesa', ['milanesa', 'mila', 'suprema', 'carne', 'pollo']],
  ['cake', ['torta', 'budin', 'postre', 'cheesecake', 'brownie', 'alfajor', 'lemon pie', 'chocotorta']],
  ['juice', ['jugo', 'licuado', 'limonada', 'exprimido', 'smoothie', 'gaseosa', 'agua']],
  ['pizza', ['pizza', 'empanada', 'fugazzeta']],
  ['burger', ['hamburguesa', 'burger', 'lomo', 'lomito']],
  ['icecream', ['helado', 'helados', 'cucurucho', 'paleta']],
  ['pasta', ['pasta', 'fideos', 'ravioles', 'noquis', 'sorrentinos', 'menu ejecutivo', 'menu del dia', 'plato del dia']],
];

export const FOOD_KINDS = ['coffee', 'croissant', 'toast', 'salad', 'milanesa', 'cake', 'juice', 'pizza', 'burger', 'pasta', 'icecream'];

const plain = (text) => ` ${String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/gu, '')} `;

export function foodFor(...texts) {
  const words = plain(texts.join(' '));
  const hit = FOOD_WORDS.find(([, keys]) => keys.some((key) => words.includes(key)));
  return hit ? hit[0] : null;
}

const circle = (ctx, x, y, r, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const ellipse = (ctx, x, y, rx, ry, fill, rotation = 0) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
};

const shade = (ctx, x0, y0, x1, y1, from, to) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
};

function plate(ctx, s) {
  ellipse(ctx, 0, s * 0.32, s * 0.5, s * 0.15, 'rgba(0,0,0,0.25)');
  ellipse(ctx, 0, s * 0.26, s * 0.48, s * 0.15, '#f4f1ec');
  ellipse(ctx, 0, s * 0.25, s * 0.36, s * 0.1, '#e6e1d8');
}

function steam(ctx, s, t, x = 0, top = -0.45) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = s * 0.035;
  [-0.12, 0.02, 0.16].forEach((dx, i) => {
    const phase = (t * 0.7 + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${(0.5 * Math.sin(phase * Math.PI)).toFixed(3)})`;
    ctx.beginPath();
    for (let k = 0; k <= 12; k += 1) {
      const p = k / 12;
      const yy = s * (top - p * 0.32 - phase * 0.12);
      const xx = s * (x + dx + 0.04 * Math.sin(p * 6 + t * 3 + i));
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  });
  ctx.restore();
}

function coffee(ctx, s, t) {
  ellipse(ctx, 0, s * 0.3, s * 0.46, s * 0.12, 'rgba(0,0,0,0.25)');
  ellipse(ctx, 0, s * 0.26, s * 0.44, s * 0.12, '#f4f1ec');
  ctx.fillStyle = shade(ctx, -s * 0.3, 0, s * 0.3, 0, '#ffffff', '#d9d4cc');
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.18);
  ctx.lineTo(s * 0.3, -s * 0.18);
  ctx.quadraticCurveTo(s * 0.28, s * 0.22, 0, s * 0.24);
  ctx.quadraticCurveTo(-s * 0.28, s * 0.22, -s * 0.3, -s * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#e6e1d8';
  ctx.lineWidth = s * 0.06;
  ctx.beginPath();
  ctx.ellipse(s * 0.34, s * 0.0, s * 0.1, s * 0.09, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ellipse(ctx, 0, -s * 0.18, s * 0.3, s * 0.08, '#8a5a3b');
  ellipse(ctx, 0, -s * 0.18, s * 0.24, s * 0.06, '#c89b72');
  ctx.fillStyle = '#f5e6d3';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.15);
  ctx.bezierCurveTo(-s * 0.1, -s * 0.2, -s * 0.05, -s * 0.25, 0, -s * 0.2);
  ctx.bezierCurveTo(s * 0.05, -s * 0.25, s * 0.1, -s * 0.2, 0, -s * 0.15);
  ctx.fill();
  steam(ctx, s, t, 0, -0.26);
}

function croissant(ctx, s) {
  plate(ctx, s);
  const parts = [[-0.32, 0.12, 0.14, 0.6], [-0.18, 0.02, 0.17, 0.3], [0, -0.03, 0.2, 0], [0.18, 0.02, 0.17, -0.3], [0.32, 0.12, 0.14, -0.6]];
  parts.forEach(([x, y, r, rot], i) => {
    ctx.save();
    ctx.translate(x * s, y * s);
    ctx.rotate(rot);
    ellipse(ctx, 0, 0, r * s, r * s * 0.72, shade(ctx, 0, -r * s, 0, r * s, i === 2 ? '#f2b45a' : '#e39b3c', '#a85d1c'));
    ctx.strokeStyle = 'rgba(120,60,20,0.45)';
    ctx.lineWidth = s * 0.015;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * s * 0.6, r * s * 0.45, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  });
  ellipse(ctx, -s * 0.05, -s * 0.1, s * 0.08, s * 0.025, 'rgba(255,255,255,0.35)', -0.2);
}

function toast(ctx, s) {
  plate(ctx, s);
  const half = (dx, dy, flip) => {
    ctx.save();
    ctx.translate(dx * s, dy * s);
    ctx.scale(flip, 1);
    const tri = (offset, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * (0.12 + offset));
      ctx.lineTo(s * 0.28, s * (0.12 + offset));
      ctx.lineTo(-s * 0.26, s * (-0.32 + offset));
      ctx.closePath();
      ctx.fill();
    };
    tri(0.05, '#c98a43');
    tri(0.0, '#f6d27a');
    tri(-0.03, '#e88f8f');
    tri(-0.08, '#e2a95a');
    ctx.restore();
  };
  half(-0.1, 0.02, 1);
  half(0.12, 0.08, -1);
}

function salad(ctx, s) {
  ellipse(ctx, 0, s * 0.3, s * 0.48, s * 0.13, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = shade(ctx, 0, 0, 0, s * 0.3, '#ffffff', '#cfd8dc');
  ctx.beginPath();
  ctx.ellipse(0, s * 0.02, s * 0.46, s * 0.3, 0, 0, Math.PI);
  ctx.fill();
  [[-0.28, -0.02, 0.14, '#4d9a3a'], [-0.08, -0.1, 0.17, '#6cbf4a'], [0.16, -0.06, 0.15, '#3f8a2f'], [0.3, 0.0, 0.11, '#7ccf58'], [-0.18, -0.16, 0.1, '#8fd96a'], [0.04, -0.2, 0.11, '#55a83f']].forEach(([x, y, r, c]) => circle(ctx, x * s, y * s, r * s, c));
  [[-0.1, -0.05], [0.2, -0.12], [0.02, 0.0]].forEach(([x, y]) => {
    circle(ctx, x * s, y * s, s * 0.06, '#e53935');
    circle(ctx, x * s - s * 0.015, y * s - s * 0.015, s * 0.015, 'rgba(255,255,255,0.6)');
  });
  [[-0.24, -0.12], [0.28, -0.08]].forEach(([x, y]) => ellipse(ctx, x * s, y * s, s * 0.05, s * 0.03, '#fff3b0'));
  ellipse(ctx, 0, s * 0.02, s * 0.46, s * 0.06, 'rgba(0,0,0,0.08)');
}

function milanesa(ctx, s) {
  plate(ctx, s);
  ctx.save();
  ctx.rotate(-0.12);
  ellipse(ctx, -s * 0.04, s * 0.02, s * 0.34, s * 0.2, shade(ctx, 0, -s * 0.2, 0, s * 0.2, '#e8a94c', '#a8621f'));
  for (let i = 0; i < 40; i += 1) {
    const a = i * 2.39996;
    const r = Math.sqrt(i / 40) * 0.3;
    circle(ctx, (Math.cos(a) * r - 0.04) * s, (Math.sin(a) * r * 0.6 + 0.02) * s, s * 0.012, i % 2 ? 'rgba(255,220,150,0.7)' : 'rgba(120,60,15,0.5)');
  }
  ctx.restore();
  ctx.fillStyle = '#f7e14b';
  ctx.beginPath();
  ctx.moveTo(s * 0.3, s * 0.12);
  ctx.arc(s * 0.3, s * 0.12, s * 0.13, Math.PI * 1.05, Math.PI * 1.75);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath();
  ctx.moveTo(s * 0.3, s * 0.12);
  ctx.arc(s * 0.3, s * 0.12, s * 0.1, Math.PI * 1.1, Math.PI * 1.7);
  ctx.closePath();
  ctx.fill();
}

function cake(ctx, s) {
  plate(ctx, s);
  const layer = (y0, y1, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * y1);
    ctx.lineTo(s * 0.32, s * (y1 - 0.06));
    ctx.lineTo(s * 0.32, s * (y0 - 0.06));
    ctx.lineTo(-s * 0.3, s * y0);
    ctx.closePath();
    ctx.fill();
  };
  layer(0.1, 0.2, '#5b3220');
  layer(0.04, 0.1, '#fff1dc');
  layer(-0.08, 0.04, '#6d3b24');
  layer(-0.13, -0.08, '#fff1dc');
  ctx.fillStyle = '#f8f0e3';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.13);
  ctx.lineTo(s * 0.32, -s * 0.19);
  ctx.lineTo(s * 0.05, -s * 0.3);
  ctx.closePath();
  ctx.fill();
  [[-0.15, -0.18], [0.02, -0.21], [0.18, -0.22]].forEach(([x, y]) => circle(ctx, x * s, y * s, s * 0.045, '#ffffff'));
  circle(ctx, s * 0.04, -s * 0.3, s * 0.06, '#d81b3c');
  circle(ctx, s * 0.025, -s * 0.315, s * 0.015, 'rgba(255,255,255,0.7)');
}

function juice(ctx, s, t) {
  ellipse(ctx, 0, s * 0.34, s * 0.26, s * 0.06, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, -s * 0.36);
  ctx.lineTo(s * 0.22, -s * 0.36);
  ctx.lineTo(s * 0.17, s * 0.32);
  ctx.lineTo(-s * 0.17, s * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(ctx, 0, -s * 0.25, 0, s * 0.3, '#ffb74d', '#ef6c00');
  ctx.beginPath();
  ctx.moveTo(-s * 0.205, -s * 0.24);
  ctx.lineTo(s * 0.205, -s * 0.24);
  ctx.lineTo(s * 0.165, s * 0.3);
  ctx.lineTo(-s * 0.165, s * 0.3);
  ctx.closePath();
  ctx.fill();
  [0, 1, 2].forEach((i) => {
    const y = (((t * 0.4 + i * 0.33) % 1) * 0.5 - 0.2) * s;
    circle(ctx, (-0.08 + i * 0.07) * s, -y, s * 0.018, 'rgba(255,255,255,0.45)');
  });
  ctx.strokeStyle = '#e53935';
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  ctx.moveTo(s * 0.05, s * 0.1);
  ctx.lineTo(s * 0.12, -s * 0.5);
  ctx.lineTo(s * 0.24, -s * 0.56);
  ctx.stroke();
  circle(ctx, -s * 0.2, -s * 0.36, s * 0.12, '#ffa726');
  circle(ctx, -s * 0.2, -s * 0.36, s * 0.095, '#ffe0a3');
  ctx.strokeStyle = 'rgba(255,167,38,0.9)';
  ctx.lineWidth = s * 0.01;
  for (let k = 0; k < 6; k += 1) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.36);
    ctx.lineTo(-s * 0.2 + Math.cos((k * Math.PI) / 3) * s * 0.09, -s * 0.36 + Math.sin((k * Math.PI) / 3) * s * 0.09);
    ctx.stroke();
  }
}

function pizza(ctx, s) {
  plate(ctx, s);
  ctx.fillStyle = '#d9913f';
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.12);
  ctx.quadraticCurveTo(0, -s * 0.3, s * 0.32, -s * 0.12);
  ctx.lineTo(0, s * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.moveTo(-s * 0.27, -s * 0.09);
  ctx.quadraticCurveTo(0, -s * 0.24, s * 0.27, -s * 0.09);
  ctx.lineTo(0, s * 0.22);
  ctx.closePath();
  ctx.fill();
  [[-0.1, -0.08], [0.1, -0.1], [0.0, 0.06], [-0.02, -0.16]].forEach(([x, y]) => circle(ctx, x * s, y * s, s * 0.05, '#c62828'));
  [[0.12, 0.0], [-0.13, 0.0]].forEach(([x, y]) => circle(ctx, x * s, y * s, s * 0.025, '#2e7d32'));
}

function burger(ctx, s) {
  ellipse(ctx, 0, s * 0.32, s * 0.42, s * 0.08, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = '#d9913f';
  ctx.beginPath();
  ctx.roundRect(-s * 0.36, s * 0.14, s * 0.72, s * 0.14, s * 0.06);
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.roundRect(-s * 0.38, s * 0.02, s * 0.76, s * 0.13, s * 0.06);
  ctx.fill();
  ctx.fillStyle = '#ffc107';
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, s * 0.02);
  ctx.lineTo(s * 0.38, s * 0.02);
  ctx.lineTo(s * 0.3, s * 0.1);
  ctx.lineTo(s * 0.15, s * 0.04);
  ctx.lineTo(-s * 0.05, s * 0.11);
  ctx.lineTo(-s * 0.25, s * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#66bb6a';
  ctx.beginPath();
  for (let k = 0; k <= 10; k += 1) ctx.lineTo(-s * 0.4 + k * s * 0.08, -s * 0.02 + (k % 2) * s * 0.04);
  ctx.lineTo(s * 0.4, -s * 0.06);
  ctx.lineTo(-s * 0.4, -s * 0.06);
  ctx.fill();
  ctx.fillStyle = shade(ctx, 0, -s * 0.35, 0, -s * 0.05, '#f0a94b', '#c47a28');
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, -s * 0.05);
  ctx.quadraticCurveTo(-s * 0.36, -s * 0.36, 0, -s * 0.36);
  ctx.quadraticCurveTo(s * 0.36, -s * 0.36, s * 0.38, -s * 0.05);
  ctx.closePath();
  ctx.fill();
  [[-0.15, -0.22], [0.0, -0.28], [0.14, -0.2], [0.05, -0.15], [-0.05, -0.18]].forEach(([x, y]) => ellipse(ctx, x * s, y * s, s * 0.02, s * 0.01, '#fff3d6', 0.4));
}

function pasta(ctx, s, t) {
  plate(ctx, s);
  ellipse(ctx, 0, s * 0.08, s * 0.3, s * 0.16, '#f6d27a');
  ctx.strokeStyle = '#e8bd5c';
  ctx.lineWidth = s * 0.025;
  for (let k = 0; k < 7; k += 1) {
    ctx.beginPath();
    ctx.ellipse(0, s * 0.06, s * (0.08 + k * 0.03), s * (0.04 + k * 0.016), k * 0.4, 0, Math.PI * 1.6);
    ctx.stroke();
  }
  ellipse(ctx, s * 0.02, s * 0.02, s * 0.14, s * 0.07, '#d84315');
  [[-0.04, 0.0], [0.08, 0.04]].forEach(([x, y]) => circle(ctx, x * s, y * s, s * 0.03, '#2e7d32'));
  steam(ctx, s, t, 0, -0.05);
}

function icecream(ctx, s) {
  ctx.fillStyle = '#d99a4e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.17, -s * 0.02);
  ctx.lineTo(s * 0.17, -s * 0.02);
  ctx.lineTo(0, s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.45)';
  ctx.lineWidth = s * 0.012;
  [-0.1, 0, 0.1].forEach((k) => {
    ctx.beginPath();
    ctx.moveTo(k * s - s * 0.08, -s * 0.02);
    ctx.lineTo(k * s + s * 0.1, s * 0.25);
    ctx.stroke();
  });
  circle(ctx, 0, -s * 0.08, s * 0.17, '#f9a8d4');
  circle(ctx, -s * 0.06, -s * 0.24, s * 0.14, '#fde68a');
  circle(ctx, s * 0.07, -s * 0.33, s * 0.12, '#7c4a2a');
  circle(ctx, -s * 0.1, -s * 0.12, s * 0.035, 'rgba(255,255,255,0.6)');
  circle(ctx, s * 0.06, -s * 0.47, s * 0.035, '#d81b3c');
}

const DRAWERS = { coffee, croissant, toast, salad, milanesa, cake, juice, pizza, burger, pasta, icecream };

export function drawFood(ctx, kind, x, y, size, t = 0) {
  const draw = DRAWERS[kind];
  if (!draw) return;
  ctx.save();
  ctx.translate(x, y);
  draw(ctx, size, t);
  ctx.restore();
}
