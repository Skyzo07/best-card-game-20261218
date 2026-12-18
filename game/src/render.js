// Lanternfall renderer. Everything is drawn with canvas paths at draw time: the night
// harbour, the table, the cards and their little painted creatures. No image files,
// no fonts to load, so the game plays offline from its own folder.

import { CARD_BY_ID, SUITS } from './cards.js';

export const W = 1280;
export const H = 720;

const GOLD = '#f2c14e';
const CREAM = '#fdf6e3';
const INK = '#241a12';

// Deterministic starfield: same sky every frame, no flicker from Math.random.
const STARS = [];
{
  let a = 987654321;
  const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  for (let i = 0; i < 170; i++) STARS.push({ x: rnd() * W, y: rnd() * 430, r: 0.6 + rnd() * 1.7, tw: rnd() * 6.28 });
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700', font = 'Georgia, "Times New Roman", serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'left') {
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, align, '500', '"Segoe UI", system-ui, sans-serif');
      line = word; yy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, size, color, align, '500', '"Segoe UI", system-ui, sans-serif');
  return yy;
}

// ---------------------------------------------------------------- background

function drawHarbour(ctx, time, dim = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1030');
  sky.addColorStop(0.45, '#16255c');
  sky.addColorStop(0.72, '#1d3a6e');
  sky.addColorStop(1, '#0c1c38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (const s of STARS) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 0.0016 + s.tw));
    ctx.fillStyle = `rgba(255,244,214,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }

  // The moon, top right, with a soft halo.
  const halo = ctx.createRadialGradient(1152, 86, 8, 1152, 86, 150);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(980, -60, 340, 320);
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(1152, 86, 44, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,155,0.55)';
  for (const [cx, cy, r] of [[1138, 72, 9], [1166, 98, 7], [1148, 104, 5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
  }

  // Distant headland and the old lighthouse, far left.
  ctx.fillStyle = '#0a1730';
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.quadraticCurveTo(150, 400, 330, 452);
  ctx.quadraticCurveTo(520, 500, 760, 478); ctx.lineTo(W, 500); ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#081226';
  ctx.beginPath();
  ctx.moveTo(56, 452); ctx.lineTo(74, 330); ctx.lineTo(96, 330); ctx.lineTo(112, 452); ctx.closePath(); ctx.fill();
  ctx.fillRect(70, 306, 30, 26);
  const beam = ctx.createRadialGradient(85, 318, 2, 85, 318, 90);
  beam.addColorStop(0, 'rgba(255,214,120,0.85)');
  beam.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.arc(85, 318, 90, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(85, 318, 7, 0, 6.29); ctx.fill();

  // Water shimmer along the bottom edge.
  ctx.strokeStyle = 'rgba(140,190,255,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 668 + (i % 5) * 11;
    const x = ((i * 173) % 1240) + 12 * Math.sin(time * 0.001 + i);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }
  if (dim > 0) { ctx.fillStyle = `rgba(4,6,18,${dim})`; ctx.fillRect(0, 0, W, H); }
}

function drawTable(ctx) {
  // The duelling table: deep teal felt in a walnut rim, gold inlay line.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, 196, 116, 888, 404, 46);
  const felt = ctx.createRadialGradient(640, 318, 60, 640, 318, 560);
  felt.addColorStop(0, '#17605a');
  felt.addColorStop(0.7, '#0f4a47');
  felt.addColorStop(1, '#093633');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, 196, 116, 888, 404, 46);
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 14; ctx.stroke();
  roundRect(ctx, 212, 132, 856, 372, 38);
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // Centre compass rose, faint under the cards.
  ctx.save();
  ctx.translate(640, 318);
  ctx.strokeStyle = 'rgba(242,193,78,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * (i % 2 ? 30 : 44), Math.sin(a) * (i % 2 ? 30 : 44));
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- card art
// Each creature is a small painted silhouette scene, keyed by the card's art tag.

function drawArt(ctx, art, suit, x, y, w, h) {
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, suit.deep);
  sky.addColorStop(1, suit.bright);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // moon + hills inside every painting
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.24, h * 0.13, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.62, x + w * 0.62, y + h * 0.86);
  ctx.quadraticCurveTo(x + w * 0.85, y + h * 0.98, x + w, y + h * 0.8);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();

  const cx = x + w / 2, cy = y + h * 0.58, u = h / 64;
  ctx.fillStyle = '#141021';
  ctx.strokeStyle = '#141021';
  const eye = (ex, ey) => { ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(ex, ey, 2.4 * u, 0, 6.29); ctx.fill(); ctx.fillStyle = '#141021'; };
  const body = (rx, ry, dy = 0) => { ctx.beginPath(); ctx.ellipse(cx, cy + dy, rx * u, ry * u, 0, 0, 6.29); ctx.fill(); };
  const ear = (dx, dy, s = 1) => {
    ctx.beginPath();
    ctx.moveTo(cx + (dx - 6 * s) * u, cy + dy * u);
    ctx.lineTo(cx + dx * u, cy + (dy - 17 * s) * u);
    ctx.lineTo(cx + (dx + 7 * s) * u, cy + dy * u);
    ctx.closePath(); ctx.fill();
  };
  const wing = (dir) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4 * u);
    ctx.quadraticCurveTo(cx + dir * 34 * u, cy - 26 * u, cx + dir * 40 * u, cy - 2 * u);
    ctx.quadraticCurveTo(cx + dir * 26 * u, cy + 2 * u, cx + dir * 30 * u, cy + 12 * u);
    ctx.quadraticCurveTo(cx + dir * 14 * u, cy + 10 * u, cx, cy + 10 * u);
    ctx.closePath(); ctx.fill();
  };

  switch (art) {
    case 'imp': ear(-11, -12); ear(11, -12); body(15, 17); eye(cx - 6 * u, cy - 6 * u); eye(cx + 6 * u, cy - 6 * u); break;
    case 'sprite':
      ctx.beginPath(); ctx.moveTo(cx, cy - 26 * u);
      ctx.quadraticCurveTo(cx + 16 * u, cy + 2 * u, cx + 12 * u, cy + 14 * u);
      ctx.quadraticCurveTo(cx, cy + 24 * u, cx - 12 * u, cy + 14 * u);
      ctx.quadraticCurveTo(cx - 16 * u, cy + 2 * u, cx, cy - 26 * u); ctx.fill();
      eye(cx - 5 * u, cy + 4 * u); eye(cx + 5 * u, cy + 4 * u); break;
    case 'pup': ear(-13, -10, 0.8); ear(13, -10, 0.8); body(19, 15, 4); body(12, 11, -12); eye(cx - 4 * u, cy - 14 * u); eye(cx + 4 * u, cy - 14 * u); break;
    case 'moth': wing(-1); wing(1); body(7, 18); eye(cx - 3 * u, cy - 13 * u); eye(cx + 3 * u, cy - 13 * u); break;
    case 'warden':
      ctx.beginPath(); ctx.arc(cx, cy + 12 * u, 24 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      body(9, 9, -14); eye(cx - 3 * u, cy - 16 * u); eye(cx + 3 * u, cy - 16 * u); break;
    case 'fox':
      ear(-12, -12, 1.15); ear(12, -12, 1.15); body(16, 15);
      ctx.beginPath(); ctx.moveTo(cx + 12 * u, cy + 8 * u);
      ctx.quadraticCurveTo(cx + 38 * u, cy - 8 * u, cx + 30 * u, cy - 24 * u);
      ctx.quadraticCurveTo(cx + 22 * u, cy - 4 * u, cx + 10 * u, cy - 2 * u); ctx.closePath(); ctx.fill();
      eye(cx - 6 * u, cy - 5 * u); eye(cx + 6 * u, cy - 5 * u); break;
    case 'knight':
      body(15, 19, 4);
      ctx.fillRect(cx - 11 * u, cy - 30 * u, 22 * u, 20 * u);
      ctx.fillRect(cx - 2 * u, cy - 42 * u, 4 * u, 14 * u);
      ctx.fillStyle = '#ffd678'; ctx.fillRect(cx - 8 * u, cy - 22 * u, 16 * u, 3.4 * u); break;
    case 'bat': wing(-1); wing(1); ear(-7, -14, 0.7); ear(7, -14, 0.7); body(11, 13); eye(cx - 4 * u, cy - 6 * u); eye(cx + 4 * u, cy - 6 * u); break;
    case 'serpent':
      ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 30 * u, cy + 16 * u);
      ctx.quadraticCurveTo(cx - 8 * u, cy - 18 * u, cx + 10 * u, cy + 2 * u);
      ctx.quadraticCurveTo(cx + 22 * u, cy - 12 * u, cx + 28 * u, cy - 20 * u); ctx.stroke();
      body(0, 0); ctx.beginPath(); ctx.ellipse(cx + 29 * u, cy - 21 * u, 9 * u, 7 * u, -0.4, 0, 6.29); ctx.fill();
      eye(cx + 31 * u, cy - 23 * u); break;
    case 'golem':
      ctx.fillRect(cx - 20 * u, cy - 6 * u, 40 * u, 30 * u);
      ctx.fillRect(cx - 13 * u, cy - 28 * u, 26 * u, 22 * u);
      ctx.fillRect(cx - 32 * u, cy - 2 * u, 11 * u, 26 * u);
      ctx.fillRect(cx + 21 * u, cy - 2 * u, 11 * u, 26 * u);
      eye(cx - 6 * u, cy - 18 * u); eye(cx + 6 * u, cy - 18 * u); break;
    case 'boar':
      body(24, 16, 4); body(13, 12, -2);
      ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.arc(cx - 16 * u, cy + 6 * u, 8 * u, 2.6, 5.4); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 16 * u, cy + 6 * u, 8 * u, 3.9, 0.5); ctx.stroke();
      eye(cx - 5 * u, cy - 6 * u); eye(cx + 5 * u, cy - 6 * u); break;
    case 'heron':
      body(17, 12, 8);
      ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 10 * u, cy + 2 * u);
      ctx.quadraticCurveTo(cx + 24 * u, cy - 14 * u, cx + 18 * u, cy - 26 * u); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + 19 * u, cy - 27 * u, 8 * u, 6 * u, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 26 * u, cy - 27 * u); ctx.lineTo(cx + 40 * u, cy - 23 * u); ctx.lineTo(cx + 26 * u, cy - 22 * u); ctx.closePath(); ctx.fill();
      eye(cx + 20 * u, cy - 28 * u); break;
    case 'drake': wing(-1); wing(1); body(13, 17); ear(-8, -14, 0.8); ear(8, -14, 0.8); eye(cx - 5 * u, cy - 8 * u); eye(cx + 5 * u, cy - 8 * u); break;
    case 'lantern': {
      ctx.strokeStyle = '#141021'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.arc(cx, cy - 30 * u, 8 * u, Math.PI, 0); ctx.stroke();
      ctx.fillRect(cx - 15 * u, cy - 24 * u, 30 * u, 6 * u);
      ctx.fillRect(cx - 17 * u, cy + 18 * u, 34 * u, 6 * u);
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26 * u);
      glow.addColorStop(0, '#fff3c4'); glow.addColorStop(0.55, '#ffb84d'); glow.addColorStop(1, 'rgba(255,140,40,0.15)');
      ctx.fillStyle = glow;
      roundRect(ctx, cx - 14 * u, cy - 18 * u, 28 * u, 36 * u, 7 * u); ctx.fill();
      ctx.strokeStyle = '#141021'; ctx.lineWidth = 3 * u;
      roundRect(ctx, cx - 14 * u, cy - 18 * u, 28 * u, 36 * u, 7 * u); ctx.stroke();
      break;
    }
    case 'titan':
      ctx.beginPath(); ctx.moveTo(cx, cy - 34 * u);
      ctx.quadraticCurveTo(cx + 24 * u, cy - 6 * u, cx + 16 * u, cy + 16 * u);
      ctx.quadraticCurveTo(cx, cy + 28 * u, cx - 16 * u, cy + 16 * u);
      ctx.quadraticCurveTo(cx - 24 * u, cy - 6 * u, cx, cy - 34 * u); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.moveTo(cx, cy - 12 * u);
      ctx.quadraticCurveTo(cx + 11 * u, cy + 4 * u, cx, cy + 16 * u);
      ctx.quadraticCurveTo(cx - 11 * u, cy + 4 * u, cx, cy - 12 * u); ctx.fill();
      eye(cx - 6 * u, cy - 16 * u); eye(cx + 6 * u, cy - 16 * u); break;
    case 'bolt':
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(cx + 6 * u, cy - 32 * u); ctx.lineTo(cx - 14 * u, cy + 4 * u); ctx.lineTo(cx - 1 * u, cy + 4 * u);
      ctx.lineTo(cx - 8 * u, cy + 32 * u); ctx.lineTo(cx + 16 * u, cy - 6 * u); ctx.lineTo(cx + 2 * u, cy - 6 * u);
      ctx.closePath(); ctx.fill(); break;
    case 'wind': case 'squall':
      ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 30 * u, cy + i * 14 * u);
        ctx.quadraticCurveTo(cx + 6 * u, cy + i * 14 * u - 12 * u, cx + 26 * u, cy + i * 14 * u);
        ctx.quadraticCurveTo(cx + 34 * u, cy + i * 14 * u + 8 * u, cx + 24 * u, cy + i * 14 * u + 10 * u);
        ctx.stroke();
      }
      break;
    case 'chart':
      ctx.strokeStyle = 'rgba(253,246,227,0.85)'; ctx.lineWidth = 2 * u;
      const pts = [[-28, 14], [-12, -6], [2, 4], [14, -18], [30, -8]];
      ctx.beginPath();
      pts.forEach(([dx, dy], i) => { const px = cx + dx * u, py = cy + dy * u; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      for (const [dx, dy] of pts) { ctx.beginPath(); ctx.arc(cx + dx * u, cy + dy * u, 3.6 * u, 0, 6.29); ctx.fill(); }
      break;
    case 'bloom':
      ctx.strokeStyle = '#141021'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(cx, cy + 26 * u); ctx.quadraticCurveTo(cx - 4 * u, cy + 6 * u, cx, cy - 4 * u); ctx.stroke();
      ctx.fillStyle = '#fdf6e3';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 13 * u, cy - 14 * u + Math.sin(a) * 13 * u, 9 * u, 6 * u, a, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(cx, cy - 14 * u, 7 * u, 0, 6.29); ctx.fill(); break;
    case 'kindle': {
      const glow = ctx.createRadialGradient(cx, cy + 6 * u, 2, cx, cy, 34 * u);
      glow.addColorStop(0, '#fff3c4'); glow.addColorStop(0.5, '#ffb84d'); glow.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy, 34 * u, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ff8c3a';
      ctx.beginPath(); ctx.moveTo(cx, cy - 30 * u);
      ctx.quadraticCurveTo(cx + 16 * u, cy - 2 * u, cx + 8 * u, cy + 16 * u);
      ctx.quadraticCurveTo(cx, cy + 24 * u, cx - 8 * u, cy + 16 * u);
      ctx.quadraticCurveTo(cx - 16 * u, cy - 2 * u, cx, cy - 30 * u); ctx.fill();
      break;
    }
    default: body(16, 16); eye(cx - 5 * u, cy - 4 * u); eye(cx + 5 * u, cy - 4 * u);
  }
}

// ---------------------------------------------------------------- one card

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  const atk = opts.atk ?? card.atk;
  const hp = opts.hp ?? card.hp;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = opts.selected ? 'rgba(255,214,120,0.95)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.selected ? 26 : 12;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? GOLD : suit.deep;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.stroke();

  // Name banner in the suit colour.
  ctx.save();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 10);
  ctx.clip();
  ctx.fillStyle = suit.deep;
  ctx.fillRect(x, y, w, h * 0.17);
  drawArt(ctx, card.art, suit, x + 6, y + h * 0.19, w - 12, h * 0.42);
  ctx.strokeStyle = 'rgba(36,26,18,0.35)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 6, y + h * 0.19, w - 12, h * 0.42);
  ctx.restore();

  let nameSize = Math.min(17, w * 0.13);
  ctx.font = `700 ${nameSize}px Georgia, "Times New Roman", serif`;
  const nameRoom = w - w * 0.30 - 26;
  while (ctx.measureText(card.name).width > nameRoom && nameSize > 9.5) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px Georgia, "Times New Roman", serif`;
  }
  text(ctx, card.name, x + w * 0.30, y + h * 0.088, nameSize, '#fff8e6', 'left', '700');
  text(ctx, suit.glyph, x + w - 14, y + h * 0.088, 15, suit.pale);

  // Cost orb: a lit lantern, top left, impossible to miss.
  const orbR = w * 0.145;
  const orb = ctx.createRadialGradient(x + orbR, y + orbR, 2, x + orbR, y + orbR, orbR + 4);
  orb.addColorStop(0, '#fff3c4'); orb.addColorStop(0.6, GOLD); orb.addColorStop(1, '#c47f17');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(x + orbR + 1, y + orbR + 1, orbR, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a4d08'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), x + orbR + 1, y + orbR + 2, orbR * 1.25, '#4a2c04');

  if (card.keywords && card.keywords.length) {
    const kw = card.keywords.map((k) => k[0].toUpperCase() + k.slice(1)).join(' · ');
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    const kwW = ctx.measureText(kw).width + 18;
    ctx.fillStyle = 'rgba(10,14,36,0.85)';
    roundRect(ctx, x + 10, y + h * 0.205, kwW, 20, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, kw, x + 10 + kwW / 2, y + h * 0.205 + 11, 12, '#ffe9a8', 'center', '700', '"Segoe UI", system-ui, sans-serif');
  }

  // Rules text and suit line.
  const bodySize = Math.max(10.5, w * 0.088);
  wrap(ctx, card.text, x + w / 2, y + h * 0.665, w - 18, bodySize * 1.22, bodySize, '#4a3826', 'center');
  text(ctx, card.kind === 'creature' ? suit.label : `${suit.label} spell`, x + w / 2, y + h * 0.855, bodySize * 0.92, suit.deep, 'center', '700', '"Segoe UI", system-ui, sans-serif');

  if (card.kind === 'creature') {
    // Attack badge (crossed-swords amber) and health badge (heart red).
    const br = w * 0.16;
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath(); ctx.arc(x + br * 0.72, y + h - br * 0.72, br, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a4d08'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(atk), x + br * 0.72, y + h - br * 0.7, br * 1.15, '#3a2204');
    const hurt = opts.maxHp !== undefined && hp < opts.maxHp;
    const buffed = opts.maxHp !== undefined && hp > card.hp;
    ctx.fillStyle = hurt ? '#c0392b' : '#e05252';
    ctx.beginPath(); ctx.arc(x + w - br * 0.72, y + h - br * 0.72, br, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6e1420'; ctx.stroke();
    text(ctx, String(hp), x + w - br * 0.72, y + h - br * 0.7, br * 1.15, buffed ? '#d8ffd2' : '#ffffff');
    if (opts.ready) {
      ctx.strokeStyle = 'rgba(120,255,170,0.95)'; ctx.lineWidth = 3.5;
      roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 14); ctx.stroke();
    }
    if (opts.sleeping) {
      ctx.fillStyle = 'rgba(20,24,60,0.35)';
      roundRect(ctx, x, y, w, h, 12); ctx.fill();
      text(ctx, 'z z', x + w - 22, y + h * 0.3, 17, '#dfe8ff');
    }
  }
  if (opts.dim) { ctx.fillStyle = 'rgba(16,18,40,0.45)'; roundRect(ctx, x, y, w, h, 12); ctx.fill(); }
  if (opts.targetable) {
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 4;
    roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 15); ctx.stroke();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle); ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  roundRect(ctx, 0, 0, w, h, 10);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#2a1a5e'); g.addColorStop(0.55, '#173a6e'); g.addColorStop(1, '#0d4a47');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
  roundRect(ctx, 7, 7, w - 14, h - 14, 8);
  ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  // A little lantern at the centre of every back.
  const cx = w / 2, cy = h / 2, u = h / 120;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30 * u);
  glow.addColorStop(0, 'rgba(255,230,160,0.95)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, 30 * u, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd678';
  roundRect(ctx, cx - 10 * u, cy - 14 * u, 20 * u, 28 * u, 6 * u); ctx.fill();
  ctx.fillStyle = '#7a4d08';
  ctx.fillRect(cx - 12 * u, cy - 19 * u, 24 * u, 5 * u);
  ctx.fillRect(cx - 12 * u, cy + 14 * u, 24 * u, 5 * u);
  ctx.restore();
}

// ---------------------------------------------------------------- layout

export function computeLayout(game, view) {
  const L = {};
  const boardRow = (board, y) => {
    const w = 122, h = 168, gap = 14;
    const total = board.length * w + Math.max(0, board.length - 1) * gap;
    const startX = 640 - total / 2;
    return board.map((c, i) => ({ uid: c.uid, x: startX + i * (w + gap), y, w, h }));
  };
  L.foeBoard = boardRow(game.players[1].board, 132);
  L.myBoard = boardRow(game.players[0].board, 332);
  L.foeSlots = [0, 1, 2, 3].map((i) => ({ x: 640 - (4 * 122 + 3 * 14) / 2 + i * 136, y: 132, w: 122, h: 168 }));
  L.mySlots = L.foeSlots.map((s) => ({ ...s, y: 332 }));

  const hand = game.players[0].hand;
  const hw = 128, hh = 178;
  const spread = Math.min(121, hand.length > 1 ? 740 / hand.length : 121);
  const handW = hand.length ? hw + spread * (hand.length - 1) : 0;
  L.hand = hand.map((id, i) => {
    const lift = view.hoverHand === i || view.selectedHand === i ? 30 : 0;
    return {
      index: i, id, x: 640 - handW / 2 + i * spread, y: 528 - lift,
      w: hw, h: hh, angle: (i - (hand.length - 1) / 2) * 0.035,
    };
  });
  const foeHand = game.players[1].hand;
  const fw = 62, fh = 88, fspread = Math.min(46, foeHand.length > 1 ? 330 / foeHand.length : 46);
  const foeW = foeHand.length ? fw + fspread * (foeHand.length - 1) : 0;
  L.foeHand = foeHand.map((id, i) => ({
    x: 640 - foeW / 2 + i * fspread, y: 14, w: fw, h: fh,
    angle: (i - (foeHand.length - 1) / 2) * 0.05,
  }));
  L.endTurn = { x: 1096, y: 584, w: 158, h: 58 };
  L.foeFace = { x: 38, y: 26, w: 150, h: 104 };
  L.myFace = { x: 38, y: 566, w: 150, h: 104 };
  L.playButton = { x: 490, y: 560, w: 300, h: 68 };
  L.againButton = { x: 490, y: 520, w: 300, h: 64 };
  return L;
}

// ---------------------------------------------------------------- portraits

function drawKeeper(ctx, cx, cy, r, mood) {
  // The Keeper: a hooded harbour guardian with a lantern face.
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.clip();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, '#2a3a7a'); g.addColorStop(1, '#101c44');
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#0a1030';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.8, cy - r * 0.55, cx, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.8, cy - r * 0.55, cx + r * 0.72, cy + r);
  ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(cx, cy + r * 0.05, 2, cx, cy + r * 0.05, r * 0.62);
  glow.addColorStop(0, mood === 'dark' ? 'rgba(120,120,140,0.5)' : 'rgba(255,224,150,0.95)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.05, r * 0.62, 0, 6.29); ctx.fill();
  ctx.fillStyle = mood === 'dark' ? '#8a8fa8' : '#ffd678';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.02, r * 0.3, r * 0.4, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#241a12';
  const ey = cy - r * 0.06;
  ctx.beginPath(); ctx.arc(cx - r * 0.13, ey, r * 0.055, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.13, ey, r * 0.055, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = r * 0.05; ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'dark') ctx.arc(cx, cy + r * 0.34, r * 0.14, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(cx, cy + r * 0.1, r * 0.15, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
}

function drawYou(ctx, cx, cy, r) {
  // You: the apprentice keeper, scarf and all.
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.clip();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, '#7a3a5e'); g.addColorStop(1, '#2a1a4e');
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.08, r * 0.42, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2415';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.3, r * 0.44, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - r * 0.44, cy - r * 0.34, r * 0.88, r * 0.16);
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(cx - r * 0.16, cy - r * 0.06, r * 0.05, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.16, cy - r * 0.06, r * 0.05, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = r * 0.045; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.17, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  ctx.fillStyle = '#e05252';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy + r); ctx.quadraticCurveTo(cx, cy + r * 0.34, cx + r * 0.62, cy + r);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(cx - r * 0.62, cy + r * 0.62, r * 1.24, r * 0.1);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
}

function lifeBadge(ctx, x, y, life, maxLife) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, 104, 46, 23);
  ctx.fillStyle = life <= 6 ? '#8e1f2f' : '#5e1730';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ff8a9a'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, 104, 46, 23); ctx.stroke();
  text(ctx, '♥', x + 27, y + 24, 28, '#ff6b81');
  text(ctx, `${life}`, x + 66, y + 24, 30, '#ffffff');
  text(ctx, `/ ${maxLife}`, x + 90, y + 27, 13, '#ffb3c0');
}

function energyRow(ctx, x, y, energy, maxEnergy) {
  for (let i = 0; i < Math.max(maxEnergy, 1); i++) {
    const lit = i < energy;
    const cx = x + i * 22, cy = y;
    if (lit) {
      const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 17);
      glow.addColorStop(0, 'rgba(255,230,160,0.95)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffd678' : 'rgba(160,170,200,0.35)';
    roundRect(ctx, cx - 7, cy - 10, 14, 20, 5); ctx.fill();
    ctx.fillStyle = lit ? '#7a4d08' : 'rgba(120,130,160,0.5)';
    ctx.fillRect(cx - 8, cy - 14, 16, 4);
    ctx.fillRect(cx - 8, cy + 10, 16, 4);
  }
  text(ctx, `${energy}/${maxEnergy}`, x + Math.max(maxEnergy, 1) * 22 + 12, y + 1, 17, '#ffe9a8', 'left', '700', '"Segoe UI", system-ui, sans-serif');
}

function button(ctx, r, label, sub, enabled = true, hot = false) {
  ctx.save();
  ctx.shadowColor = hot && enabled ? 'rgba(255,190,80,0.8)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = hot && enabled ? 24 : 12;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 16);
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  if (enabled) { g.addColorStop(0, '#ffb84d'); g.addColorStop(1, '#e07b24'); }
  else { g.addColorStop(0, '#4a5068'); g.addColorStop(1, '#323848'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = enabled ? '#ffe9a8' : '#6a7288'; ctx.lineWidth = 2.5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 16); ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 11 : 0), Math.min(27, r.h * 0.42), enabled ? '#3a1e04' : '#aab2c8');
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 17, 14, enabled ? '#6e3d0c' : '#8a92a8', 'center', '600', '"Segoe UI", system-ui, sans-serif');
}

// ---------------------------------------------------------------- screens

export function drawPlay(ctx, game, view, L) {
  drawHarbour(ctx, view.time);
  drawTable(ctx);
  const me = game.players[0], foe = game.players[1];
  const myTurn = game.active === 0 && game.winner === null;

  // Empty board slots, so the table reads as a place cards belong.
  for (const s of [...L.foeSlots, ...L.mySlots]) {
    roundRect(ctx, s.x, s.y, s.w, s.h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.22)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]);
  }

  // Opponent hand (backs), deck and graveyard counts.
  for (const b of L.foeHand) drawCardBack(ctx, b.x, b.y, b.w, b.h, b.angle);
  if (foe.hand.length) {
    ctx.fillStyle = 'rgba(8,12,34,0.8)';
    roundRect(ctx, 532, 96, 216, 23, 11); ctx.fill();
    text(ctx, `The Keeper's hand · ${foe.hand.length}`, 640, 108, 14, '#e6ecff', 'center', '600', '"Segoe UI", system-ui, sans-serif');
  }
  drawCardBack(ctx, 1156, 22, 62, 88, 0.06);
  ctx.fillStyle = 'rgba(8,12,34,0.78)';
  roundRect(ctx, 1140, 114, 94, 24, 12); ctx.fill();
  text(ctx, `deck ${foe.deck.length}`, 1187, 127, 14, '#e6ecff', 'center', '600', '"Segoe UI", system-ui, sans-serif');
  drawCardBack(ctx, 1156, 428, 62, 88, -0.05);
  ctx.fillStyle = 'rgba(8,12,34,0.78)';
  roundRect(ctx, 1132, 520, 110, 24, 12); ctx.fill();
  text(ctx, `your deck ${me.deck.length}`, 1187, 533, 14, '#e6ecff', 'center', '600', '"Segoe UI", system-ui, sans-serif');

  // Portraits, life totals, lantern energy.
  const foeTargetable = view.targetKeys.has('1:face');
  if (foeTargetable) {
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 4;
    roundRect(ctx, 30, 18, 166, 120, 20); ctx.stroke();
    text(ctx, '◎ strike!', 113, 152, 17, '#ff8a7e');
  }
  drawKeeper(ctx, 82, 70, 44, game.winner === 0 ? 'dark' : 'lit');
  text(ctx, 'THE KEEPER', 150, 42, 17, '#ffe9a8', 'left');
  lifeBadge(ctx, 140, 58, foe.life, foe.maxLife);
  energyRow(ctx, 42, 140, foe.energy, foe.maxEnergy);

  drawYou(ctx, 82, 612, 44);
  text(ctx, 'YOU · APPRENTICE', 150, 584, 17, '#ffe9a8', 'left');
  lifeBadge(ctx, 140, 600, me.life, me.maxLife);
  energyRow(ctx, 152, 664, me.energy, me.maxEnergy);

  // Board creatures.
  const drawBoard = (player, rects, side) => {
    player.board.forEach((c, i) => {
      const r = rects[i];
      const card = CARD_BY_ID.get(c.id);
      drawCard(ctx, r.x, r.y, r.w, r.h, card, {
        atk: c.atk, hp: c.hp, maxHp: c.maxHp,
        selected: view.selectedAttacker === c.uid,
        ready: side === 0 && myTurn && c.ready && c.atk > 0 && view.selectedAttacker !== c.uid,
        sleeping: side === 0 && !c.ready && c.justPlayed,
        targetable: view.targetKeys.has(`${side}:${c.uid}`),
      });
    });
  };
  drawBoard(foe, L.foeBoard, 1);
  drawBoard(me, L.myBoard, 0);

  // Centre banner: whose turn, and what to do next.
  ctx.fillStyle = 'rgba(8,12,34,0.78)';
  roundRect(ctx, 430, 300, 420, 34, 17); ctx.fill();
  ctx.strokeStyle = myTurn ? 'rgba(120,255,170,0.8)' : 'rgba(242,193,78,0.6)';
  ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, view.prompt, 640, 318, 16.5, '#fff3d6', 'center', '700', '"Segoe UI", system-ui, sans-serif');
  text(ctx, `Turn ${game.turn}`, 316, 318, 15, 'rgba(255,233,168,0.95)', 'center', '700', '"Segoe UI", system-ui, sans-serif');

  // Harbour log, right side.
  ctx.fillStyle = 'rgba(8,12,34,0.66)';
  roundRect(ctx, 1104, 150, 164, 252, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, 'HARBOUR LOG', 1186, 170, 13, GOLD, 'center', '700', '"Segoe UI", system-ui, sans-serif');
  let ly = 194;
  for (const line of game.log.slice(-6)) {
    ly = wrap(ctx, line, 1116, ly, 140, 15, 12, '#dbe4ff') + 19;
    if (ly > 392) break;
  }

  // Controls hint, left side.
  ctx.fillStyle = 'rgba(8,12,34,0.55)';
  roundRect(ctx, 14, 176, 168, 196, 14); ctx.fill();
  text(ctx, 'HOW TO DUEL', 98, 196, 13, GOLD, 'center', '700', '"Segoe UI", system-ui, sans-serif');
  const hints = [
    'Click a card in hand',
    'to play it (pay lanterns).',
    'Green ring = ready to',
    'attack. Click it, then',
    'click a red-ringed target.',
    'Guard must be struck first.',
    'Keys: 1–8 cards, Space',
    'ends turn, M mute, R new.',
  ];
  hints.forEach((h, i) => text(ctx, h, 26, 220 + i * 19, 12.5, '#dbe4ff', 'left', '500', '"Segoe UI", system-ui, sans-serif'));

  // Your hand, fanned along the bottom. Unaffordable cards sit dimmed.
  for (const slot of L.hand) {
    const card = CARD_BY_ID.get(slot.id);
    drawCard(ctx, slot.x, slot.y, slot.w, slot.h, card, {
      angle: slot.angle,
      selected: view.selectedHand === slot.index,
      dim: !myTurn || card.cost > me.energy,
    });
    text(ctx, String(slot.index + 1), slot.x + slot.w - 12, slot.y + slot.h - 10, 13, 'rgba(255,233,168,0.9)');
  }

  button(ctx, L.endTurn, myTurn ? 'End Turn' : "Keeper's Turn", myTurn ? 'Space' : 'the lanterns stir…', myTurn, myTurn);
  text(ctx, view.muted ? 'Sound: off (M)' : 'Sound: on (M)', 1175, 666, 13.5, '#aebadd', 'center', '500', '"Segoe UI", system-ui, sans-serif');

  // Floating combat numbers and sparks.
  for (const f of view.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    text(ctx, f.str, f.x, f.y - f.age * 0.045, f.size, f.color);
    ctx.globalAlpha = 1;
  }
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, view, L) {
  drawHarbour(ctx, view.time);
  // Hanging lanterns across the top.
  for (let i = 0; i < 7; i++) {
    const x = 120 + i * 173;
    const sway = Math.sin(view.time * 0.0011 + i * 1.7) * 7;
    const len = 26 + (i % 3) * 16;
    ctx.strokeStyle = 'rgba(220,200,160,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, len); ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, len + 16, 2, x + sway, len + 16, 46);
    glow.addColorStop(0, 'rgba(255,230,160,0.9)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + sway, len + 16, 46, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd678';
    roundRect(ctx, x + sway - 11, len + 2, 22, 30, 7); ctx.fill();
    ctx.fillStyle = '#7a4d08';
    ctx.fillRect(x + sway - 13, len - 3, 26, 5);
    ctx.fillRect(x + sway - 13, len + 32, 26, 5);
  }

  text(ctx, 'L A N T E R N F A L L', 640, 128, 84, GOLD);
  text(ctx, 'a card duel for the last light in the harbour', 640, 182, 24, '#dbe4ff', 'center', '500', 'Georgia, serif');
  ctx.strokeStyle = 'rgba(242,193,78,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(430, 208); ctx.lineTo(850, 208); ctx.stroke();
  text(ctx, '◆', 640, 208, 18, GOLD);

  // Three hero cards fanned in the middle.
  const heroes = ['ember-fox', 'old-lantern', 'storm-drake'];
  heroes.forEach((id, i) => {
    const angle = (i - 1) * 0.13;
    const x = 640 + (i - 1) * 196 - 82;
    const y = 230 + Math.abs(i - 1) * 24;
    drawCard(ctx, x, y, 164, 228, CARD_BY_ID.get(id), { angle, selected: i === 1 });
  });

  button(ctx, L.playButton, '▶  Light the Lanterns', 'duel the Keeper · Enter', true, true);
  text(ctx, 'Play creatures with lantern energy · strike past Guards · drain, burn and bloom your way to 24 → 0', 640, 656, 16.5, '#cdd8ff', 'center', '500', '"Segoe UI", system-ui, sans-serif');
  text(ctx, 'Mouse + keyboard · sound on (M) · a new duel every time (R)', 640, 684, 14, '#8fa0c8', 'center', '500', '"Segoe UI", system-ui, sans-serif');
}

export function drawEnd(ctx, game, view, L, won) {
  drawPlay(ctx, game, { ...view, prompt: won ? 'Victory' : 'Defeat', targetKeys: new Set() }, L);
  ctx.fillStyle = won ? 'rgba(30,20,4,0.62)' : 'rgba(4,6,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    // Golden rays behind the panel.
    ctx.save();
    ctx.translate(640, 300);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const g = ctx.createLinearGradient(0, 0, 0, -460);
      g.addColorStop(0, 'rgba(255,214,120,0.30)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-34, -460); ctx.lineTo(34, -460); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 12;
  roundRect(ctx, 340, 128, 600, 452, 26);
  const panel = ctx.createLinearGradient(0, 128, 0, 580);
  if (won) { panel.addColorStop(0, '#3a2a10'); panel.addColorStop(1, '#1c1408'); }
  else { panel.addColorStop(0, '#141a38'); panel.addColorStop(1, '#080c20'); }
  ctx.fillStyle = panel; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = won ? GOLD : '#5a6a9a'; ctx.lineWidth = 3;
  roundRect(ctx, 340, 128, 600, 452, 26); ctx.stroke();

  if (won) drawKeeper(ctx, 640, 222, 52, 'dark');
  else drawKeeper(ctx, 640, 222, 52, 'lit');
  text(ctx, won ? 'THE LAST LIGHT IS YOURS' : 'THE HARBOUR GOES DARK', 640, 322, 42, won ? GOLD : '#aebadd');
  wrap(ctx, won
    ? 'The Keeper bows, and every lantern in the harbour flares at once. The ships will find their way home tonight — because of you.'
    : 'Your lantern gutters and dies. Somewhere out in the fog, a ship turns away. The Keeper waits, patient as the tide.',
    640, 366, 500, 24, 17, '#e6ecff', 'center');

  const me = game.players[0], foe = game.players[1];
  const stats = [
    [`${Math.max(0, me.life)} ♥`, 'your life left'],
    [`${Math.max(0, foe.life)} ♥`, "Keeper's life"],
    [`${game.turn}`, 'turns fought'],
    [`${me.stats.played}`, 'cards played'],
    [`${me.stats.damageDealt}`, 'damage dealt'],
  ];
  stats.forEach(([big, small], i) => {
    const x = 440 + i * 100;
    text(ctx, big, x, 452, 27, won ? '#ffe9a8' : '#dbe4ff');
    text(ctx, small, x, 480, 12, '#9fb0d8', 'center', '500', '"Segoe UI", system-ui, sans-serif');
  });
  button(ctx, L.againButton, won ? '▶  Duel Again' : '▶  Relight & Retry', 'Enter or R · a fresh shuffle', true, true);
}
