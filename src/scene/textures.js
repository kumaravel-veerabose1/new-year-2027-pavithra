import * as THREE from 'three';

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft round glow. */
export function glowTexture() {
  const [c, g] = canvas(128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** Four-pointed twinkle star. */
export function starTexture() {
  const [c, g] = canvas(128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const horizontal of [true, false]) {
    const lg = horizontal ? g.createLinearGradient(0, 0, 128, 0) : g.createLinearGradient(0, 0, 0, 128);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,1)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg;
    if (horizontal) g.fillRect(0, 61, 128, 6);
    else g.fillRect(61, 0, 6, 128);
  }
  return toTexture(c);
}

/** Glowing little heart sprite. */
export function heartTexture() {
  const [c, g] = canvas(128);
  g.translate(64, 60);
  g.scale(3.1, 3.1);
  g.beginPath();
  g.moveTo(0, 9);
  g.bezierCurveTo(-18, -4, -10, -17, 0, -8);
  g.bezierCurveTo(10, -17, 18, -4, 0, 9);
  g.closePath();
  g.shadowColor = 'rgba(255,255,255,1)';
  g.shadowBlur = 8;
  g.fillStyle = '#fff';
  g.fill();
  return toTexture(c);
}

/** Envelope front: name written on it in script. */
export function envelopeFrontTexture(name) {
  const w = 1024;
  const h = 660;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#ffe3ee');
  bg.addColorStop(1, '#ffb0d0');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  // painted pocket folds
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(200,70,130,0.4)';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w / 2, h * 0.58);
  g.lineTo(w, 0);
  g.moveTo(0, h);
  g.lineTo(w * 0.42, h * 0.45);
  g.moveTo(w, h);
  g.lineTo(w * 0.58, h * 0.45);
  g.stroke();
  // gold inner border
  g.strokeStyle = '#e08aae';
  g.lineWidth = 6;
  g.strokeRect(26, 26, w - 52, h - 52);
  g.lineWidth = 2;
  g.strokeRect(40, 40, w - 80, h - 80);
  // text
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#6d2a4d';
  g.font = '600 34px Manrope, sans-serif';
  g.fillText('A little surprise for', w / 2, h * 0.64);
  const grad = g.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  grad.addColorStop(0, '#b0125f');
  grad.addColorStop(0.5, '#ff3d9a');
  grad.addColorStop(1, '#b0125f');
  g.fillStyle = grad;
  g.shadowColor = 'rgba(150,20,90,0.35)';
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  g.font = '124px "Great Vibes", cursive';
  g.fillText(name, w / 2, h * 0.775);
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  g.fillStyle = '#a8326f';
  g.font = '46px "Great Vibes", cursive';
  g.fillText('with love, Kumaravel', w / 2, h * 0.9);
  return toTexture(c);
}

/** Paper for the letter with faint lines and a golden border. */
export function paperTexture() {
  const [c, g] = canvas(512);
  const bg = g.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#fff3f8');
  bg.addColorStop(1, '#ffd9e8');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(214,110,150,0.2)';
  g.lineWidth = 2;
  for (let y = 70; y < 512; y += 38) {
    g.beginPath();
    g.moveTo(36, y);
    g.lineTo(476, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(232,130,172,0.9)';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 504, 504);
  return toTexture(c);
}

/** Cherry-blossom petal sprite (very K-drama spring romance). */
export function petalTexture() {
  const [c, g] = canvas(128);
  g.translate(64, 64);
  g.rotate(0.5);
  g.beginPath();
  g.moveTo(0, 52);
  g.bezierCurveTo(-46, 22, -42, -36, -9, -52);
  g.lineTo(0, -42);
  g.lineTo(9, -52);
  g.bezierCurveTo(42, -36, 46, 22, 0, 52);
  g.closePath();
  const gr = g.createLinearGradient(0, -52, 0, 52);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0.55)');
  g.shadowColor = 'rgba(255,255,255,0.8)';
  g.shadowBlur = 6;
  g.fillStyle = gr;
  g.fill();
  return toTexture(c);
}