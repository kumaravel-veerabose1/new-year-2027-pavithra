import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { heartGeometry } from './heart.js';
import { envelopeFrontTexture, paperTexture } from './textures.js';

/* ----------------------------- shared materials ---------------------------- */
export function goldMaterial(extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xffb0c4,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.5,
    emissive: 0x4d1033,
    emissiveIntensity: 0.45,
    ...extra,
  });
}

function additiveSprite(map, color, size, opacity = 1) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  s.scale.setScalar(size);
  return s;
}

/* ---------------------------------- text ----------------------------------- */
export function makeText(font, str, { size = 1, depth = 0.3, bevel = 0.04 } = {}) {
  const g = new TextGeometry(str, {
    font,
    size,
    depth,
    curveSegments: 6,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 4,
  });
  g.center();
  g.computeBoundingBox();
  return g;
}

/* ------------------------------- 3D gold star ------------------------------ */
export function starGeometry() {
  const s = new THREE.Shape();
  const pts = 5;
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.22;
    const a = (i / (pts * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
  g.center();
  return g;
}

/* ---------------------------------- gift ----------------------------------- */
function wrapTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#ffc2dc');
  bg.addColorStop(1, '#ff8fc0');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * 64 + (y % 2 ? 32 : 0) + 16;
      const cy = y * 64 + 32;
      g.beginPath();
      if ((x + y) % 2) {
        g.arc(cx, cy, 4, 0, Math.PI * 2);
      } else {
        g.moveTo(cx, cy + 7);
        g.bezierCurveTo(cx - 12, cy - 2, cx - 6, cy - 12, cx, cy - 5);
        g.bezierCurveTo(cx + 6, cy - 12, cx + 12, cy - 2, cx, cy + 7);
      }
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function pillarTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, 'rgba(255,235,245,1)');
  gr.addColorStop(0.5, 'rgba(255,170,215,0.35)');
  gr.addColorStop(1, 'rgba(255,170,215,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createGift(glowTex) {
  const root = new THREE.Group();
  const shake = new THREE.Group();
  root.add(shake);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xff2d95, roughness: 0.3, metalness: 0.1, sheen: 1, sheenColor: new THREE.Color(0xffa0d0), clearcoat: 0.6, emissive: 0x4a0a2a, emissiveIntensity: 0.4 });
  const boxMat = new THREE.MeshPhysicalMaterial({
    map: wrapTexture(),
    roughness: 0.35,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
  });

  const body = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.8, 2.4, 4, 0.08), boxMat);
  shake.add(body);
  [
    [0.42, 1.82, 2.44],
    [2.44, 1.82, 0.42],
  ].forEach((d) => shake.add(new THREE.Mesh(new THREE.BoxGeometry(...d), gold)));

  const lid = new THREE.Group();
  lid.position.y = 0.9;
  shake.add(lid);
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.6, 2.6, 4, 0.08), boxMat);
  lidMesh.position.y = 0.3;
  lid.add(lidMesh);
  [
    [0.42, 0.62, 2.64],
    [2.64, 0.62, 0.42],
  ].forEach((d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...d), gold);
    m.position.y = 0.3;
    lid.add(m);
  });

  // bow
  const bow = new THREE.Group();
  bow.position.y = 0.6;
  lid.add(bow);
  const loops = [];
  for (let i = 0; i < 4; i++) {
    const lg = new THREE.Group();
    lg.rotation.y = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 12, 32), gold);
    loop.position.set(0.45, 0.32, 0);
    loop.scale.set(1, 1.25, 0.7);
    loop.rotation.z = 0.25;
    lg.add(loop);
    bow.add(lg);
    loops.push(lg);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), gold);
  knot.position.y = 0.18;
  knot.scale.set(1, 0.8, 1);
  bow.add(knot);
  const tails = [];
  [-1, 1].forEach((s) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.1), gold);
    t.position.set(s * 0.18, 0.06, s * 0.6);
    t.rotation.x = s * 0.35;
    bow.add(t);
    tails.push(t);
  });

  // magic inside
  const glowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffd0e6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = 0.93;
  shake.add(glowPlane);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.95, 8, 32, 1, true),
    new THREE.MeshBasicMaterial({ map: pillarTexture(), color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  pillar.position.y = 0.9 + 4;
  shake.add(pillar);
  const flare = additiveSprite(glowTex, 0xffb3d9, 6, 0);
  flare.position.y = 1.2;
  shake.add(flare);
  const light = new THREE.PointLight(0xffb0d4, 0, 16, 1.6);
  light.position.y = 1.8;
  shake.add(light);

  function reset() {
    root.rotation.set(0, 0, 0);
    shake.rotation.set(0, 0, 0);
    shake.scale.set(1, 1, 1);
    lid.position.set(0, 0.9, 0);
    lid.rotation.set(0, 0, 0);
    lid.scale.set(1, 1, 1);
    loops.forEach((l) => {
      l.scale.set(1, 1, 1);
      l.rotation.set(0, l.userData.ry ?? l.rotation.y, 0);
    });
    knot.scale.set(1, 0.8, 1);
    tails.forEach((t, i) => {
      const s = i === 0 ? -1 : 1;
      t.position.set(s * 0.18, 0.06, s * 0.6);
      t.rotation.set(s * 0.35, 0, 0);
      t.scale.set(1, 1, 1);
    });
    bow.scale.set(1, 1, 1);
    glowPlane.material.opacity = 0;
    pillar.material.opacity = 0;
    flare.material.opacity = 0;
    light.intensity = 0;
  }
  loops.forEach((l) => (l.userData.ry = l.rotation.y));

  return { root, shake, lid, bow, loops, knot, tails, glowPlane, pillar, flare, light, reset };
}

/* -------------------------------- envelope --------------------------------- */
export const ENV_W = 4.2;
export const ENV_H = 2.7;
const LET_W = 3.6;
const LET_H = 1.4;

export function createEnvelope(name, glowTex) {
  const root = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xe8aebf, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide });

  const back = new THREE.Mesh(new THREE.BoxGeometry(ENV_W, ENV_H, 0.06), new THREE.MeshStandardMaterial({ color: 0xe9aebf, roughness: 0.7 }));
  back.position.z = -0.03;
  root.add(back);

  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(ENV_W, ENV_H),
    new THREE.MeshStandardMaterial({ map: envelopeFrontTexture(name), roughness: 0.55, metalness: 0.05 })
  );
  front.position.z = 0.031;
  root.add(front);

  // flap (hinged on the top edge)
  const FH = ENV_H * 0.58;
  const flap = new THREE.Group();
  flap.position.set(0, ENV_H / 2, 0.045);
  root.add(flap);
  const fs = new THREE.Shape();
  fs.moveTo(-ENV_W / 2, 0);
  fs.lineTo(ENV_W / 2, 0);
  fs.lineTo(0, -FH);
  fs.closePath();
  flap.add(new THREE.Mesh(new THREE.ShapeGeometry(fs), paperMat));
  const edge = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-ENV_W / 2 + 0.03, -0.03, 0.002), new THREE.Vector3(ENV_W / 2 - 0.03, -0.03, 0.002), new THREE.Vector3(0, -FH + 0.05, 0.002)]),
    new THREE.LineBasicMaterial({ color: 0xff7ab8 })
  );
  flap.add(edge);

  // wax seal with a golden heart
  const seal = new THREE.Group();
  seal.position.set(0, -FH + 0.32, 0.04);
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.33, 0.07, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xff2d95, roughness: 0.35, clearcoat: 1 })
  );
  wax.rotation.x = Math.PI / 2;
  seal.add(wax);
  const sh = new THREE.Mesh(heartGeometry(0.4, 0.15), goldMaterial());
  sh.scale.setScalar(0.07);
  sh.position.z = 0.06;
  seal.add(sh);
  flap.add(seal);

  // letter (3 panels, Z-folded)
  const letter = new THREE.Group();
  const paper = paperTexture();
  const mats = [0, 1, 2].map((i) => {
    const t = paper.clone();
    t.needsUpdate = true;
    t.repeat.set(1, 1);
    t.offset.set(0, 0);
    return new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffd9a0, emissiveIntensity: 0.05 });
  });
  const panel = (m) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(LET_W, LET_H), m);
    p.position.y = LET_H / 2;
    return p;
  };
  letter.add(panel(mats[0]));
  const hingeB = new THREE.Group();
  hingeB.position.set(0, LET_H, -0.006);
  hingeB.add(panel(mats[1]));
  const hingeC = new THREE.Group();
  hingeC.position.set(0, LET_H, 0.006);
  hingeC.add(panel(mats[2]));
  hingeB.add(hingeC);
  letter.add(hingeB);
  const letterGlow = additiveSprite(glowTex, 0xffb3d9, 8, 0);
  letterGlow.position.set(0, LET_H * 1.5, -0.1);
  letter.add(letterGlow);
  const letterLight = new THREE.PointLight(0xffc4e0, 0, 12, 1.6);
  letterLight.position.set(0, LET_H * 1.5, 1.2);
  letter.add(letterLight);
  root.add(letter);

  function reset() {
    flap.rotation.set(0, 0, 0);
    seal.scale.setScalar(1);
    seal.visible = true;
    letter.position.set(0, -1.0, 0.02);
    letter.scale.setScalar(1);
    hingeB.rotation.x = Math.PI;
    hingeC.rotation.x = -Math.PI;
    letterGlow.material.opacity = 0;
    letterLight.intensity = 0;
    root.position.set(0, 0, 0);
    root.scale.setScalar(1);
  }
  reset();

  return { root, flap, seal, letter, hingeB, hingeC, letterGlow, letterLight, reset, LET_H };
}

/* --------------------------------- balloons -------------------------------- */
const BALLOON_COLORS = [0xffb3d9, 0xff69b4, 0xff2d95, 0xd9a0ff, 0xffd9ea, 0xff8fc0, 0xffe08a];

export function createBalloons(n) {
  const group = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.5, 24, 18);
  const knotGeo = new THREE.ConeGeometry(0.09, 0.16, 8);
  const items = [];
  for (let i = 0; i < n; i++) {
    const color = BALLOON_COLORS[i % BALLOON_COLORS.length];
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      bodyGeo,
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1, emissive: color, emissiveIntensity: 0.18 })
    );
    body.scale.set(1, 1.25, 1);
    const knot = new THREE.Mesh(knotGeo, body.material);
    knot.position.y = -0.66;
    const pts = [];
    for (let k = 0; k <= 8; k++) pts.push(new THREE.Vector3(Math.sin(k * 0.9) * 0.08, -0.74 - k * 0.2, 0));
    const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
    g.add(body, knot, string);
    g.userData = { x: (Math.random() * 2 - 1) * 0.95, z: -2 - Math.random() * 5, speed: 0.35 + Math.random() * 0.35, phase: Math.random() * 10, s: 0.85 + Math.random() * 0.7 };
    g.scale.setScalar(g.userData.s);
    group.add(g);
    items.push(g);
  }
  function update(t, halfW, halfH) {
    const range = halfH * 2 + 6;
    items.forEach((g) => {
      const d = g.userData;
      const y = ((((t * d.speed + d.phase) % range) + range) % range) - range / 2 - 0.5;
      g.position.set(d.x * halfW + Math.sin(t * 0.8 + d.phase) * 0.3, y, d.z);
      g.rotation.z = Math.sin(t * 0.9 + d.phase) * 0.12;
    });
  }
  return { group, update };
}

/* ------------------------------ floating hearts ----------------------------- */
export function createGlowHearts(n, glowTex) {
  const group = new THREE.Group();
  const geo = heartGeometry(0.5, 0.18);
  const items = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({ color: 0xff3d7f, emissive: 0xff2d6f, emissiveIntensity: 0.9, roughness: 0.25, clearcoat: 1 })
    );
    m.scale.setScalar(0.1 + Math.random() * 0.08);
    g.add(m);
    const halo = additiveSprite(glowTex, 0xff5c9d, 1.1, 0.75);
    g.add(halo);
    g.userData = { x: (Math.random() * 2 - 1) * 0.95, y: (Math.random() * 2 - 1) * 0.9, z: -1 + Math.random() * 3, phase: Math.random() * 10, m };
    group.add(g);
    items.push(g);
  }
  function update(t, halfW, halfH) {
    items.forEach((g) => {
      const d = g.userData;
      g.position.set(d.x * halfW, d.y * halfH + Math.sin(t * 0.9 + d.phase) * 0.35, d.z);
      d.m.rotation.y = t * 0.8 + d.phase;
      const beat = 1 + 0.12 * Math.pow(Math.max(0, Math.sin(t * 3 + d.phase)), 6);
      g.scale.setScalar(beat);
    });
  }
  return { group, update };
}

/* -------------------------------- butterflies ------------------------------- */
function wingGeometry(inner, outer, mirror) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.05);
  s.bezierCurveTo(0.15, 0.8, 1.15, 1.15, 1.25, 0.5);
  s.bezierCurveTo(1.3, 0.15, 0.8, 0.02, 0.5, -0.02);
  s.bezierCurveTo(1.0, -0.2, 1.0, -0.95, 0.5, -0.85);
  s.bezierCurveTo(0.2, -0.8, 0.05, -0.4, 0, -0.05);
  const g = new THREE.ShapeGeometry(s, 12);
  g.rotateX(Math.PI / 2); // shape y -> local z (forward)
  if (mirror) g.scale(-1, 1, 1);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(inner);
  const b = new THREE.Color(outer);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const d = Math.min(1, Math.hypot(pos.getX(i), pos.getZ(i)) / 1.3);
    c.copy(a).lerp(b, d);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const BUTTERFLY_PALETTES = [
  [0xff7ac8, 0xd9a0ff],
  [0xffd9ea, 0xff6fa5],
  [0xc9a8ff, 0xffb3d9],
  [0xffffff, 0xffa8d6],
  [0xff9ad0, 0xffe0f0],
  [0xff6fb5, 0xc86bff],
];

export function createButterflies(n, glowTex) {
  const group = new THREE.Group();
  const items = [];
  for (let i = 0; i < n; i++) {
    const [inner, outer] = BUTTERFLY_PALETTES[i % BUTTERFLY_PALETTES.length];
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const b = new THREE.Group();
    const wl = new THREE.Mesh(wingGeometry(inner, outer, true), mat);
    const wr = new THREE.Mesh(wingGeometry(inner, outer, false), mat);
    b.add(wl, wr);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.4, 4, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    b.add(body);
    b.add(additiveSprite(glowTex, outer, 1.5, 0.55));
    b.scale.setScalar(0.3 + (i % 3) * 0.05);
    b.userData = {
      wl,
      wr,
      ph: Math.random() * 10,
      f: [0.23 + Math.random() * 0.2, 0.31 + Math.random() * 0.2, 0.19 + Math.random() * 0.2],
      a: [0.55 + Math.random() * 0.4, 0.3 + Math.random() * 0.3, 1 + Math.random()],
      flap: 11 + Math.random() * 5,
    };
    group.add(b);
    items.push(b);
  }
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const at = (d, t, halfW, out) =>
    out.set(Math.sin(t * d.f[0] + d.ph) * d.a[0] * halfW, Math.sin(t * d.f[1] + d.ph * 2) * d.a[1] * 3.2 + 0.4, Math.cos(t * d.f[2] + d.ph) * d.a[2] * 2 + 1);
  function update(t, halfW) {
    items.forEach((b) => {
      const d = b.userData;
      at(d, t, halfW, p);
      at(d, t + 0.1, halfW, q);
      b.position.copy(p);
      b.lookAt(q);
      const fl = Math.sin(t * d.flap + d.ph) * 0.85 + 0.15;
      d.wl.rotation.z = -fl;
      d.wr.rotation.z = fl;
    });
  }
  return { group, update };
}

/* ---------------------------------- teddies --------------------------------- */
const TEDDY_COLORS = [
  { fur: 0xffc9b0, bow: 0xff2d95 },
  { fur: 0xffb3d1, bow: 0xffffff },
  { fur: 0xfff0e0, bow: 0xff69b4 },
];

export function createTeddy({ fur, bow }) {
  const g = new THREE.Group();
  const furMat = new THREE.MeshPhysicalMaterial({ color: fur, roughness: 0.9, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffa8cc) });
  const inner = new THREE.MeshStandardMaterial({ color: 0xffe3ea, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a1a2a, roughness: 0.4 });
  const bowMat = new THREE.MeshPhysicalMaterial({ color: bow, roughness: 0.3, clearcoat: 0.6 });
  const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    g.add(m);
    return m;
  };
  ball(0.55, furMat, 0, -0.35, 0, 1, 1.1, 0.95); // body
  ball(0.4, inner, 0, -0.3, 0.38, 1, 1.1, 0.5); // belly
  const head = new THREE.Group();
  head.position.y = 0.55;
  g.add(head);
  const h = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    head.add(m);
    return m;
  };
  h(0.45, furMat, 0, 0, 0);
  h(0.17, furMat, -0.34, 0.36, 0);
  h(0.17, furMat, 0.34, 0.36, 0);
  h(0.09, inner, -0.34, 0.36, 0.1);
  h(0.09, inner, 0.34, 0.36, 0.1);
  h(0.2, inner, 0, -0.1, 0.36, 1, 0.8, 0.8);
  h(0.06, dark, 0, -0.04, 0.54, 1.2, 0.8, 1);
  h(0.05, dark, -0.16, 0.1, 0.4);
  h(0.05, dark, 0.16, 0.1, 0.4);
  h(0.045, bowMat, -0.14, 0.52, 0.15, 1.6, 1, 1);
  h(0.045, bowMat, -0.3, 0.52, 0.1, 1.6, 1, 1);
  ball(0.17, furMat, -0.58, -0.2, 0.1); // arms
  ball(0.17, furMat, 0.58, -0.2, 0.1);
  ball(0.2, furMat, -0.28, -0.85, 0.25); // legs
  ball(0.2, furMat, 0.28, -0.85, 0.25);
  const tie = new THREE.Group();
  tie.position.set(0, 0.12, 0.34);
  [-1, 1].forEach((s) => {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 12), bowMat);
    w.rotation.z = s * Math.PI / 2;
    w.position.x = s * 0.13;
    tie.add(w);
  });
  tie.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), bowMat));
  g.add(tie);
  return { group: g, head };
}

export function createTeddies(n) {
  const group = new THREE.Group();
  const items = [];
  for (let i = 0; i < n; i++) {
    const { group: t, head } = createTeddy(TEDDY_COLORS[i % TEDDY_COLORS.length]);
    t.userData = { x: [-0.78, 0.8, 0.0][i % 3], y: [-0.55, -0.1, 0.62][i % 3], z: -2.5 - i * 0.6, phase: i * 2.1, s: 1.1 + (i % 2) * 0.3, head };
    t.scale.setScalar(t.userData.s);
    group.add(t);
    items.push(t);
  }
  function update(t, halfW, halfH) {
    items.forEach((m) => {
      const d = m.userData;
      m.position.set(d.x * halfW, d.y * halfH + Math.sin(t * 0.9 + d.phase) * 0.3, d.z);
      m.rotation.y = Math.sin(t * 0.6 + d.phase) * 0.5;
      m.rotation.z = Math.sin(t * 0.8 + d.phase) * 0.12;
      d.head.rotation.z = Math.sin(t * 1.4 + d.phase) * 0.1;
    });
  }
  return { group, update };
}
