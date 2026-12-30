// Textures — every surface is painted procedurally on a canvas at load:
// asphalt, brick, plaster, wood, rust, building facades, signs and posters.
// No external (and no copyrighted) assets. Deterministic seeds keep the
// city identical on every run (design doc, Phase 9).
import * as THREE from 'three';

/** mulberry32 — tiny deterministic PRNG. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, repeatX = 1, repeatY = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function grain(ctx, w, h, rng, n, alpha, dark = true) {
  for (let i = 0; i < n; i++) {
    const v = rng() * 255 | 0;
    ctx.fillStyle = dark && rng() > 0.5 ? `rgba(0,0,0,${alpha * rng()})` : `rgba(${v},${v},${v},${alpha * rng()})`;
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
  }
}

function blotches(ctx, w, h, rng, n, color, aMax, rMax) {
  for (let i = 0; i < n; i++) {
    const r = 8 + rng() * rMax;
    const g = ctx.createRadialGradient(rng() * w, rng() * h, 0, rng() * w, rng() * h, r);
    g.addColorStop(0, color.replace('A', String(aMax * (0.4 + rng() * 0.6))));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

export function asphaltTexture(seed = 11, rx = 10, ry = 2) {
  const [c, x] = canvas(512, 512); const rng = seededRng(seed);
  x.fillStyle = '#23272d'; x.fillRect(0, 0, 512, 512);
  blotches(x, 512, 512, rng, 26, 'rgba(8,10,14,A)', 0.5, 130);
  blotches(x, 512, 512, rng, 14, 'rgba(120,130,145,A)', 0.16, 60);
  grain(x, 512, 512, rng, 9000, 0.5);
  // cracks
  x.strokeStyle = 'rgba(10,12,16,0.55)'; x.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    x.beginPath(); let px = rng() * 512, py = rng() * 512; x.moveTo(px, py);
    for (let s = 0; s < 6; s++) { px += (rng() - 0.3) * 70; py += (rng() - 0.5) * 40; x.lineTo(px, py); }
    x.stroke();
  }
  // faded road marking
  x.fillStyle = 'rgba(190,180,150,0.20)'; x.fillRect(0, 250, 512, 7);
  return toTexture(c, rx, ry);
}

export function concreteTexture(seed = 23, rx = 4, ry = 1, base = '#3a3f45') {
  const [c, x] = canvas(512, 256); const rng = seededRng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 512, 256);
  blotches(x, 512, 256, rng, 20, 'rgba(0,0,0,A)', 0.45, 90);
  blotches(x, 512, 256, rng, 10, 'rgba(150,155,160,A)', 0.14, 60);
  grain(x, 512, 256, rng, 6000, 0.4);
  // panel seams
  x.strokeStyle = 'rgba(12,14,18,0.6)'; x.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 256); x.stroke(); }
  x.beginPath(); x.moveTo(0, 128); x.lineTo(512, 128); x.stroke();
  // wet streaks from top
  for (let i = 0; i < 16; i++) {
    const sx = rng() * 512; const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(10,14,18,0.5)'); g.addColorStop(1, 'rgba(10,14,18,0)');
    x.fillStyle = g; x.fillRect(sx, 0, 3 + rng() * 10, 256);
  }
  return toTexture(c, rx, ry);
}

export function brickTexture(seed = 37, rx = 4, ry = 2, base = '#3d3230') {
  const [c, x] = canvas(512, 512); const rng = seededRng(seed);
  x.fillStyle = '#2a2422'; x.fillRect(0, 0, 512, 512);
  const bw = 62, bh = 26;
  for (let row = 0; row * bh < 512; row++) {
    const off = (row % 2) * bw / 2;
    for (let col = -1; col * bw < 512; col++) {
      const l = 0.82 + rng() * 0.36;
      x.fillStyle = shade(base, l);
      x.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  blotches(x, 512, 512, rng, 18, 'rgba(0,0,0,A)', 0.5, 120);
  grain(x, 512, 512, rng, 5000, 0.35);
  return toTexture(c, rx, ry);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f) | 0;
  const g = Math.min(255, ((n >> 8) & 255) * f) | 0;
  const b = Math.min(255, (n & 255) * f) | 0;
  return `rgb(${r},${g},${b})`;
}

export function plasterTexture(seed = 41, rx = 3, ry = 1) {
  const [c, x] = canvas(512, 256); const rng = seededRng(seed);
  x.fillStyle = '#4a4238'; x.fillRect(0, 0, 512, 256);
  blotches(x, 512, 256, rng, 24, 'rgba(20,16,10,A)', 0.45, 110);
  blotches(x, 512, 256, rng, 12, 'rgba(140,125,100,A)', 0.18, 70);
  grain(x, 512, 256, rng, 5000, 0.3);
  // damp rising from the floor + peeling patches
  const g = x.createLinearGradient(0, 256, 0, 120);
  g.addColorStop(0, 'rgba(12,14,10,0.65)'); g.addColorStop(1, 'rgba(12,14,10,0)');
  x.fillStyle = g; x.fillRect(0, 120, 512, 136);
  for (let i = 0; i < 9; i++) {
    x.fillStyle = `rgba(96,84,66,${0.25 + rng() * 0.3})`;
    x.beginPath();
    x.ellipse(rng() * 512, rng() * 256, 14 + rng() * 40, 8 + rng() * 22, rng(), 0, 7);
    x.fill();
  }
  return toTexture(c, rx, ry);
}

export function woodTexture(seed = 53, rx = 6, ry = 1) {
  const [c, x] = canvas(512, 256); const rng = seededRng(seed);
  x.fillStyle = '#3d2f22'; x.fillRect(0, 0, 512, 256);
  const plankH = 256 / 6;
  for (let p = 0; p < 6; p++) {
    x.fillStyle = shade('#4a3826', 0.85 + rng() * 0.3);
    x.fillRect(0, p * plankH + 1, 512, plankH - 2);
    x.strokeStyle = 'rgba(20,12,6,0.5)'; x.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      x.beginPath();
      const yy = p * plankH + rng() * plankH;
      x.moveTo(0, yy); x.bezierCurveTo(170, yy + (rng() - 0.5) * 5, 340, yy + (rng() - 0.5) * 5, 512, yy);
      x.stroke();
    }
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(rng() * 512, p * plankH, 3, plankH);
  }
  blotches(x, 512, 256, rng, 10, 'rgba(0,0,0,A)', 0.35, 80);
  return toTexture(c, rx, ry);
}

export function rustTexture(seed = 67, rx = 2, ry = 1) {
  const [c, x] = canvas(256, 256); const rng = seededRng(seed);
  x.fillStyle = '#43484e'; x.fillRect(0, 0, 256, 256);
  blotches(x, 256, 256, rng, 30, 'rgba(122,66,34,A)', 0.55, 60);
  blotches(x, 256, 256, rng, 16, 'rgba(10,10,12,A)', 0.5, 50);
  grain(x, 256, 256, rng, 4000, 0.45);
  x.strokeStyle = 'rgba(15,16,18,0.6)'; x.lineWidth = 2;
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, i * 86); x.lineTo(256, i * 86); x.stroke(); }
  return toTexture(c, rx, ry);
}

/** A whole building facade painted in one texture — cheap and moody. */
export function facadeTexture(seed, tint = '#33383f', litRatio = 0.16) {
  const [c, x] = canvas(256, 512); const rng = seededRng(seed);
  x.fillStyle = tint; x.fillRect(0, 0, 256, 512);
  blotches(x, 256, 512, rng, 12, 'rgba(0,0,0,A)', 0.5, 120);
  grain(x, 256, 512, rng, 3000, 0.3);
  const cols = 5, rows = 10, cw = 256 / cols, ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + cw * 0.24, wy = r * ch + ch * 0.2, ww = cw * 0.5, wh = ch * 0.55;
      const lit = rng() < litRatio;
      x.fillStyle = lit ? `rgba(255,${190 + rng() * 40 | 0},120,${0.5 + rng() * 0.5})` : 'rgba(8,12,18,0.92)';
      x.fillRect(wx, wy, ww, wh);
      x.strokeStyle = 'rgba(0,0,0,0.5)'; x.strokeRect(wx, wy, ww, wh);
      x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.stroke();
    }
  }
  // grime at the base
  const g = x.createLinearGradient(0, 512, 0, 400);
  g.addColorStop(0, 'rgba(5,6,8,0.8)'); g.addColorStop(1, 'rgba(5,6,8,0)');
  x.fillStyle = g; x.fillRect(0, 400, 256, 112);
  return toTexture(c, 1, 1);
}

/** Environmental text (design doc: messages live on walls, signs, screens). */
export function signTexture(lines, { w = 1024, h = 256, bg = '#14181e', fg = '#cfd6de', font = 92, sub = 40, damaged = false, seed = 7 } = {}) {
  const [c, x] = canvas(w, h); const rng = seededRng(seed);
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  grain(x, w, h, rng, 2600, 0.4);
  blotches(x, w, h, rng, 8, 'rgba(0,0,0,A)', 0.55, 160);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const main = lines[0] || '';
  x.fillStyle = fg;
  x.font = `600 ${font}px "Arial Narrow", Arial, sans-serif`;
  x.fillText(main, w / 2, lines[1] ? h * 0.38 : h * 0.5, w * 0.92);
  if (lines[1]) {
    x.font = `400 ${sub}px Arial, sans-serif`;
    x.fillStyle = fg;
    x.globalAlpha = 0.75;
    x.fillText(lines[1], w / 2, h * 0.74, w * 0.9);
    x.globalAlpha = 1;
  }
  if (damaged) {
    // scratches + a torn corner read as "abandoned infrastructure"
    x.strokeStyle = 'rgba(0,0,0,0.7)'; x.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      x.beginPath(); const sx = rng() * w; x.moveTo(sx, rng() * h * 0.4);
      x.lineTo(sx + (rng() - 0.5) * 160, h * (0.5 + rng() * 0.5)); x.stroke();
    }
    x.fillStyle = '#0a0d11';
    x.beginPath(); x.moveTo(w, h); x.lineTo(w - 130, h); x.lineTo(w, h - 84); x.closePath(); x.fill();
  }
  const t = toTexture(c, 1, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Soft radial sprite (lamp glow, aura, halo). */
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(',1)', ',0.45)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = toTexture(c, 1, 1, false);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Rain streak sprite for PointsMaterial. */
export function rainStreakTexture() {
  const [c, x] = canvas(16, 64);
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(180,205,235,0)');
  g.addColorStop(0.5, 'rgba(180,205,235,0.85)');
  g.addColorStop(1, 'rgba(180,205,235,0)');
  x.fillStyle = g; x.fillRect(7, 0, 2, 64);
  const t = toTexture(c, 1, 1, false);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
