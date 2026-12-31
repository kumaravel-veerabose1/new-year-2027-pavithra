import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Tweens, ease } from './tween.js';
import { U, FloatField, Sparks, Confetti, HeartParticles } from './particles.js';
import { glowTexture, starTexture, heartTexture, petalTexture } from './textures.js';
import { heartGeometry } from './heart.js';
import {
  goldMaterial,
  makeText,
  starGeometry,
  createGift,
  createEnvelope,
  createBalloons,
  createGlowHearts,
  createButterflies,
  createTeddies,
} from './objects.js';

const FOV = 45;
const TAN = Math.tan((FOV * Math.PI) / 360);
const NAME = 'Pavithra';
const GIFT_Y = -0.6;
const FIREWORK_COLORS = [0xff7ab8, 0xff3d9a, 0xffb3d9, 0xd49bff, 0xffd9ea, 0xffe08a, 0xffffff];

function gradientBackground() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#150a35');
  gr.addColorStop(0.5, '#3f1560');
  gr.addColorStop(0.85, '#8a2a7a');
  gr.addColorStop(1, '#c2478f');
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class MagicScene {
  constructor(canvas, { mobile }) {
    this.canvas = canvas;
    this.mobile = mobile;
    this.tweens = new Tweens();
    this.time = 0;
    this.ptr = new THREE.Vector2();
    this.ptrS = new THREE.Vector2();
    this.stageName = 'gift';
    this.stages = {};
    this.cam = { z: 14, y: 0, ly: 0 };
    this.camGoal = { z: 14, y: 0, ly: 0, rate: 3 };
    this.fireworks = null; // null | 'calm' | 'big'
    this.fwTimer = 0;
    this.busy = false;
    this.onGiftTap = null;
    this.onSparkle = null;
    this.raf = 0;
    this.disposed = false;
  }

  /* ------------------------------------------------------------------ init */
  async init(onProgress = () => {}) {
    const { canvas, mobile } = this;
    const step = async (p) => {
      onProgress(p);
      await new Promise((r) => setTimeout(r, 16));
    };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = gradientBackground();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

    scene.add(new THREE.AmbientLight(0xd69bd8, 0.6));
    const key = new THREE.DirectionalLight(0xfff0f0, 1.7);
    key.position.set(4, 6, 6);
    const rim = new THREE.DirectionalLight(0xff7ac8, 1.0);
    rim.position.set(-5, 2, -4);
    scene.add(key, rim);

    this.glowTex = glowTexture();
    const starTex = starTexture();
    const heartTex = heartTexture();
    await step(0.15);

    // ---- persistent background layers
    const bg = new THREE.Group();
    scene.add(bg);
    this.bg = bg;
    [
      [0xb05cff, -14, 6, 70, 0.26],
      [0xff4fa0, 16, -8, 60, 0.24],
      [0xff9ad0, -6, -14, 60, 0.18],
    ].forEach(([c, x, y, s, o]) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.position.set(x, y, -45);
      sp.scale.setScalar(s);
      bg.add(sp);
    });
    const stars = new FloatField({ count: mobile ? 420 : 1000, map: starTex, color: 0xffc2de, color2: 0xfff3e6, size: 0.5, area: [110, 70, 50], speed: 0, sway: 0 });
    stars.position.z = -28;
    bg.add(stars);
    const dust = new FloatField({ count: mobile ? 90 : 220, map: this.glowTex, color: 0xffd9ea, color2: 0xff9ad5, size: 0.28, area: [28, 18, 16], speed: 0.22, sway: 0.4 });
    bg.add(dust);
    const tinyHearts = new FloatField({ count: mobile ? 14 : 30, map: heartTex, color: 0xff7aa8, color2: 0xffb3d1, size: 0.55, area: [22, 16, 10], speed: 0.32, sway: 0.5 });
    bg.add(tinyHearts);
    const petals = new FloatField({ count: mobile ? 35 : 70, map: petalTexture(), color: 0xffb7d5, color2: 0xff8fb8, size: 0.45, area: [26, 18, 14], speed: -0.35, sway: 0.8 });
    bg.add(petals);
    await step(0.3);

    // ---- shared effect systems
    this.sparks = new Sparks(mobile ? 1600 : 3200, this.glowTex);
    this.confetti = new Confetti(mobile ? 160 : 320);
    scene.add(this.sparks, this.confetti);

    const bf = createButterflies(mobile ? 4 : 6, this.glowTex);
    this.butterflies = bf;
    scene.add(bf.group);

    // ---- stages
    this._buildGiftStage(heartTex);
    await step(0.45);
    await this._buildRevealStage();
    await step(0.7);
    await this._buildEnvelopeStage();
    await step(0.85);
    this._buildHeartStage();

    // ---- post
    if (!mobile) {
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.28, 0.5, 0.95);
      composer.addPass(this.bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
    }

    this._bind();
    this.resize();
    this.setStage('gift', { snap: true });
    this._animate();
    await step(1);
  }

  /* ---------------------------------------------------------------- stages */
  _makeStage(name, tilt = [0.4, 0.2]) {
    const root = new THREE.Group();
    const pivot = new THREE.Group();
    root.add(pivot);
    root.visible = false;
    root.scale.setScalar(0.001);
    this.scene.add(root);
    const st = { name, root, pivot, tilt, update: () => {} };
    this.stages[name] = st;
    return st;
  }

  _buildGiftStage(heartTex) {
    const st = this._makeStage('gift', [0.55, 0.25]);
    const gift = createGift(this.glowTex);
    gift.root.position.y = GIFT_Y;
    st.pivot.add(gift.root);
    this.gift = gift;

    // slowly rotating golden rings
    const ringMat = goldMaterial({ roughness: 0.2 });
    const rings = [
      [2.6, new THREE.Euler(Math.PI / 2.3, 0, 0.3), 0.35],
      [3.0, new THREE.Euler(1.1, 0.4, 0.8), -0.28],
      [3.4, new THREE.Euler(0.45, 0, -0.9), 0.2],
    ].map(([r, rot, speed]) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 12, 120), ringMat);
      m.rotation.copy(rot);
      m.userData.speed = speed;
      st.pivot.add(m);
      return m;
    });

    // floating golden 3D stars
    const sg = starGeometry();
    const sm = goldMaterial({ emissiveIntensity: 0.8 });
    const stars = [];
    for (let i = 0; i < (this.mobile ? 7 : 11); i++) {
      const m = new THREE.Mesh(sg, sm);
      m.userData = { a: (i / 11) * Math.PI * 2, r: 2.2 + Math.random() * 1.6, y: (Math.random() - 0.5) * 4, s: 0.25 + Math.random() * 0.3, sp: 0.15 + Math.random() * 0.2, ph: Math.random() * 6 };
      m.scale.setScalar(m.userData.s);
      st.pivot.add(m);
      stars.push(m);
    }

    // sparkling hearts near the gift
    const hearts = new FloatField({ count: this.mobile ? 12 : 22, map: heartTex, color: 0xff6fa5, color2: 0xffc2da, size: 0.5, area: [8, 8, 5], speed: 0.4, sway: 0.3 });
    st.pivot.add(hearts);

    // stage glow beneath
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshBasicMaterial({ map: this.glowTex, color: 0xff7ab8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    st.pivot.add(floor);

    st.update = (dt, t) => {
      gift.root.position.y = GIFT_Y + Math.sin(t * 1.2) * 0.15;
      if (!this.busy) gift.root.rotation.y = Math.sin(t * 0.4) * 0.25 + t * 0.12;
      rings.forEach((r, i) => {
        r.rotation.z += dt * r.userData.speed;
        r.rotation.x += dt * 0.05 * (i + 1);
      });
      stars.forEach((s) => {
        const d = s.userData;
        const a = d.a + t * d.sp;
        s.position.set(Math.cos(a) * d.r, d.y + Math.sin(t + d.ph) * 0.3, Math.sin(a) * d.r * 0.7);
        s.rotation.y = t * 1.2 + d.ph;
        s.rotation.z = Math.sin(t + d.ph) * 0.4;
      });
    };
  }

  async _buildRevealStage() {
    const st = this._makeStage('reveal', [0.38, 0.16]);
    const font = await new Promise((resolve, reject) => {
      fetch(`${import.meta.env.BASE_URL}fonts/helvetiker_bold.typeface.json`)
        .then((r) => r.json())
        .then((j) => resolve(new FontLoader().parse(j)))
        .catch(reject);
    });
    const gold = goldMaterial({ roughness: 0.2, envMapIntensity: 1.8 });
    const small = { size: 0.9, depth: 0.35, bevel: 0.05 };
    const happy = new THREE.Mesh(makeText(font, 'HAPPY', small), gold);
    const newYear = new THREE.Mesh(makeText(font, 'NEW YEAR', small), gold);
    const year = new THREE.Mesh(makeText(font, '2027', { size: 2.7, depth: 1.0, bevel: 0.1 }), gold);
    st.pivot.add(happy, newYear, year);
    const wd = (m) => m.geometry.boundingBox.max.x - m.geometry.boundingBox.min.x;
    const ht = (m) => m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y;
    this.reveal = { happy, newYear, year, wd, ht };

    // moving glints across the metal
    const glint = new THREE.PointLight(0xffe0f0, 10, 18, 1.5);
    glint.position.z = 4;
    st.pivot.add(glint);
    const warm = new THREE.PointLight(0xff7ac0, 6, 20, 1.5);
    warm.position.set(-4, -2, 4);
    st.pivot.add(warm);

    const balloons = createBalloons(this.mobile ? 6 : 10);
    const hearts = createGlowHearts(this.mobile ? 5 : 9, this.glowTex);
    const teddies = createTeddies(3);
    st.root.add(balloons.group, hearts.group, teddies.group);
    this.revealSpread = { halfW: 6, halfH: 6 };

    st.update = (dt, t) => {
      glint.position.x = Math.sin(t * 0.9) * 6;
      glint.position.y = Math.cos(t * 0.6) * 2.5 + 1;
      const { halfW, halfH } = this.revealSpread;
      balloons.update(t, halfW, halfH);
      hearts.update(t, halfW, halfH);
      teddies.update(t, halfW, halfH);
    };
  }

  _layoutReveal() {
    const { happy, newYear, year, wd, ht } = this.reveal;
    const aspect = this.camera.aspect;
    let fit;
    if (aspect >= 1.1) {
      const gap = 0.9;
      const total = wd(happy) + gap + wd(newYear);
      happy.position.set(-total / 2 + wd(happy) / 2, 2.6, 0);
      newYear.position.set(total / 2 - wd(newYear) / 2, 2.6, 0);
      year.position.set(0, -0.5, 0);
      year.scale.setScalar(1);
      const w = Math.max(total, wd(year)) * 1.06;
      fit = { w, h: 6.2 / 0.55, cy: 0.55, shift: 0.1 };
    } else {
      const s = Math.min(1, (wd(newYear) * 1.12) / wd(year));
      happy.position.set(0, 3.5, 0);
      newYear.position.set(0, 2.2, 0);
      year.position.set(0, -0.4, 0);
      year.scale.setScalar(s);
      const w = Math.max(wd(newYear), wd(year) * s) * 1.12;
      fit = { w, h: ((3.9 + 1.2 + ht(year) * s) / 0.4), cy: 1.3, shift: 0.12 };
    }
    return fit;
  }

  async _buildEnvelopeStage() {
    const st = this._makeStage('envelope', [0.5, 0.25]);
    try {
      await Promise.race([document.fonts.load('150px "Great Vibes"'), new Promise((r) => setTimeout(r, 1500))]);
    } catch {
      /* fall back to cursive */
    }
    const env = createEnvelope(NAME, this.glowTex);
    st.pivot.add(env.root);
    this.env = env;
    const sg = starGeometry();
    const sm = goldMaterial({ emissiveIntensity: 0.8 });
    const stars = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(sg, sm);
      m.userData = { a: (i / 8) * Math.PI * 2, r: 3.2 + (i % 3) * 0.5, y: ((i % 4) - 1.5) * 1.1, s: 0.22 + (i % 3) * 0.1 };
      m.scale.setScalar(m.userData.s);
      st.pivot.add(m);
      stars.push(m);
    }
    const hearts = new FloatField({ count: this.mobile ? 10 : 20, map: heartTexture(), color: 0xff6fa5, color2: 0xffc2da, size: 0.5, area: [9, 8, 5], speed: 0.35, sway: 0.3 });
    st.pivot.add(hearts);
    st.update = (dt, t) => {
      if (!this.envOpened) env.root.position.y = Math.sin(t * 1.1) * 0.12;
      stars.forEach((s, i) => {
        const d = s.userData;
        const a = d.a + t * 0.2;
        s.position.set(Math.cos(a) * d.r, d.y + Math.sin(t + i) * 0.25, Math.sin(a) * d.r * 0.6);
        s.rotation.y = t + i;
      });
    };
  }

  _buildHeartStage() {
    const st = this._makeStage('heart', [0.6, 0.3]);
    const mesh = new THREE.Mesh(
      heartGeometry(0.8, 0.28),
      new THREE.MeshPhysicalMaterial({ color: 0xff3d9a, emissive: 0xff1f8a, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 })
    );
    st.pivot.add(mesh);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff5cae, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(6);
    halo.position.z = -0.8;
    st.pivot.add(halo);
    const particles = new HeartParticles(this.mobile ? 2600 : 6500, this.glowTex);
    st.pivot.add(particles);
    const light = new THREE.PointLight(0xff5cae, 6, 14, 1.5);
    light.position.set(0, 0, 3.5);
    st.pivot.add(light);
    this.heart = { mesh, halo, particles, light, wish: 0, wished: false };

    st.update = (dt, t) => {
      const h = this.heart;
      const f = (t * 0.8) % 1;
      const pulse = Math.exp(-Math.pow((f - 0.05) / 0.07, 2)) + 0.7 * Math.exp(-Math.pow((f - 0.27) / 0.08, 2));
      const s = (1 + 0.09 * pulse) * (1 + h.wish * 0.55);
      mesh.scale.setScalar(s);
      halo.scale.setScalar(5.5 + pulse * 0.8 + h.wish * 3);
      halo.material.opacity = h.wished ? 0.12 : 0.3 + pulse * 0.15;
      light.intensity = 5 + pulse * 4 + h.wish * 14;
      mesh.rotation.y = Math.sin(t * 0.5) * 0.35;
      mesh.material.emissiveIntensity = 0.3 + pulse * 0.3 + h.wish * 0.9;
      particles.material.uniforms.uBase.value = h.wished ? 1.55 : 1 + pulse * 0.05;
    };
  }

  /* ------------------------------------------------------------- stage mgmt */
  setStage(name, { snap = false } = {}) {
    this.stageName = name;
    const T = this.tweens;
    Object.values(this.stages).forEach((st) => {
      if (st.name === name) return;
      if (!st.root.visible) return;
      const from = st.root.scale.x;
      T.to(snap ? 0 : 0.6, (t) => st.root.scale.setScalar(Math.max(0.001, from * (1 - t))), { ease: ease.inOutCubic }).then(() => {
        if (this.stageName !== st.name) st.root.visible = false;
      });
    });
    const st = this.stages[name];
    st.root.visible = true;
    if (snap) st.root.scale.setScalar(1);
    else T.to(1.3, (t) => st.root.scale.setScalar(Math.max(0.001, t)), { ease: ease.outBack, delay: 0.25 });

    this.fireworks = name === 'reveal' ? 'calm' : null;
    this.fwTimer = 0.2;
    this._fit(snap);
  }

  _stageFit(name) {
    switch (name) {
      case 'gift':
        return { w: 7.8, h: 11.5, cy: 0, shift: -0.05 };
      case 'reveal':
        return this._layoutReveal();
      case 'envelope':
        return this.envOpened ? this._stageFit('letter') : { w: 5, h: 7.2, cy: 0, shift: 0.02 };
      case 'letter':
        return { w: 5.2, h: 7.2, cy: 1.45, shift: 0 };
      default:
        return { w: 5.4, h: 7.4, cy: 0, shift: 0.02 };
    }
  }

  _setCamFit({ w, h, cy = 0, shift = 0 }, rate = 3, snap = false) {
    const a = this.camera.aspect;
    const z = Math.max(w / 2 / (TAN * a), h / 2 / TAN);
    const y = cy - shift * 2 * z * TAN;
    this.camGoal = { z, y, ly: y, rate };
    if (snap) Object.assign(this.cam, { z, y, ly: y });
  }

  _fit(snap = false, rate = 2.4) {
    this._setCamFit(this._stageFit(this.stageName), rate, snap);
    this._updateSpread();
  }

  _updateSpread() {
    const dist = this.camGoal.z + 3;
    const halfH = dist * TAN;
    this.revealSpread = { halfW: halfH * this.camera.aspect * 0.95, halfH: halfH * 0.95 };
    this.spread = { halfW: Math.min(6.5, Math.max(2.4, this.camGoal.z * TAN * this.camera.aspect * 0.8)) };
  }

  /** Visible half extents at a given world z for the current camera goal. */
  _visibleAt(z) {
    const dist = this.camGoal.z - z;
    const halfH = dist * TAN;
    return { halfW: halfH * this.camera.aspect, halfH, cy: this.camGoal.y };
  }

  /* ---------------------------------------------------------- choreography */
  async openGift() {
    if (this.busy) return;
    this.busy = true;
    const T = this.tweens;
    const g = this.gift;
    const bowWorldY = GIFT_Y + 1.75;

    // 1. playful shake
    await T.to(
      1.2,
      (t, raw) => {
        const amp = Math.sin(raw * Math.PI);
        g.shake.rotation.z = Math.sin(raw * Math.PI * 10) * 0.17 * amp;
        g.shake.rotation.x = Math.sin(raw * Math.PI * 7 + 1) * 0.08 * amp;
        const sq = 1 + Math.sin(raw * Math.PI * 12) * 0.03 * amp;
        g.shake.scale.set(sq, 1 / sq, sq);
      },
      { ease: ease.linear }
    );
    g.shake.rotation.set(0, 0, 0);
    g.shake.scale.set(1, 1, 1);

    // 2. ribbon unties itself
    this.onSparkle?.();
    await T.to(
      1.3,
      (t) => {
        g.loops.forEach((l, i) => {
          l.rotation.y = l.userData.ry + t * Math.PI * 2.2 * (i % 2 ? 1 : -1);
          l.scale.setScalar(Math.max(0.001, 1 - t));
          l.position.y = Math.sin(t * Math.PI) * 0.5 + t * 0.5;
        });
        g.knot.scale.setScalar(Math.max(0.001, 1 - t));
        g.tails.forEach((tl, i) => {
          const s = i === 0 ? -1 : 1;
          tl.position.z = s * (0.6 + t * 2.4);
          tl.position.y = 0.06 - t * 1.4;
          tl.rotation.x = s * (0.35 + t * 1.8);
          tl.rotation.z = t * 3 * s;
        });
      },
      { ease: ease.inOutCubic }
    );
    g.bow.visible = false;
    this.sparks.burst({ x: 0, y: bowWorldY, z: 0, color: 0xffd36b, count: 120, speed: 3.2, size: 0.28, gravity: 1.2 });

    // 3. lid pops open, magic pours out
    await T.wait(0.15);
    this.onSparkle?.();
    this.confetti.burst({ x: 0, y: bowWorldY - 0.4, z: 0, count: this.mobile ? 120 : 260, speed: 6, up: 8 });
    this.sparks.burst({ x: 0, y: bowWorldY - 0.3, z: 0, color: 0xffe08a, count: 320, speed: 6.5, size: 0.3, life: 2.4 });
    this.sparks.burst({ x: 0, y: bowWorldY - 0.3, z: 0, color: 0xff7ac8, count: 140, speed: 5, size: 0.25, life: 2.2, shape: 'ring' });
    T.to(
      1.4,
      (t) => {
        g.glowPlane.material.opacity = t;
        g.pillar.material.opacity = t * 0.6;
        g.flare.material.opacity = t * 0.5;
        g.light.intensity = t * 16;
      },
      { ease: ease.outCubic }
    );
    T.to(
      1.3,
      (t) => {
        g.lid.position.y = 0.9 + t * 3.6;
        g.lid.rotation.set(-t * 0.7, t * Math.PI * 2, t * 0.9);
      },
      { ease: ease.outCubic }
    );
    T.to(
      1.7,
      (t) => {
        g.lid.position.x = t * 3.4;
        g.lid.position.z = -t * 2.5;
        g.lid.scale.setScalar(1 - t * 0.35);
      },
      { ease: ease.inOutCubic, delay: 0.9 }
    );

    // 4. camera dives into the gift
    await T.wait(0.7);
    this.camGoal = { z: 3.8, y: 1.6, ly: 0.2, rate: 1.9 };
    await T.wait(1.5);
    this.confetti.burst({ x: 0, y: 1, z: 1, count: this.mobile ? 60 : 120, speed: 5, up: 4 });
  }

  /** Called after the reveal screen takes over. */
  enterReveal() {
    this.busy = false;
    this.setStage('reveal', { snap: true });
    const v = this._visibleAt(-8);
    for (let i = 0; i < 3; i++) {
      this.tweens.wait(0.2 + i * 0.35).then(() => this._launch(v));
    }
    this.confetti.burst({ x: 0, y: -v.halfH * 0.6 + this.camGoal.y, z: 0, count: this.mobile ? 80 : 180, speed: 9, up: 11 });
  }

  _launch(v = this._visibleAt(-8)) {
    const { halfW, halfH, cy } = v;
    this.sparks.launch({
      x: (Math.random() * 2 - 1) * halfW * 0.8,
      y: cy - halfH * 1.05,
      z: -8 + (Math.random() - 0.5) * 3,
      targetY: cy + halfH * (0.0 + Math.random() * 0.55),
      color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
    });
  }

  async openEnvelope() {
    if (this.busy) return;
    this.busy = true;
    this.envOpened = true;
    const T = this.tweens;
    const e = this.env;

    // wax seal pops, flap swings open
    this.onSparkle?.();
    await T.to(
      0.45,
      (t) => {
        e.seal.scale.setScalar(Math.max(0.001, 1 + Math.sin(t * Math.PI) * 0.35 - t));
      },
      { ease: ease.linear }
    );
    e.seal.visible = false;
    this.sparks.burst({ x: 0, y: 0.15, z: 0.4, color: 0xff7aa8, count: 70, speed: 2.5, size: 0.2, gravity: 1 });
    await T.to(1.0, (t) => (e.flap.rotation.x = -t * 1.05 * Math.PI), { ease: ease.inOutCubic });

    // letter glows and rises
    T.to(
      1.4,
      (t) => {
        e.letterGlow.material.opacity = t * 0.4;
        e.letterLight.intensity = t * 2.5;
      },
      { ease: ease.outCubic }
    );
    await T.to(1.4, (t) => (e.letter.position.y = -1.0 + t * 1.6), { ease: ease.inOutCubic });
    await T.wait(0.15);

    // glides forward, camera follows, paper unfolds
    this._setCamFit(this._stageFit('letter'), 1.8);
    this.onSparkle?.();
    T.to(
      1.2,
      (t) => {
        e.letter.position.z = 0.02 + t * 0.7;
        e.letter.position.y = 0.6 - t * 0.85;
      },
      { ease: ease.inOutCubic }
    );
    await T.to(1.0, (t) => (e.hingeB.rotation.x = Math.PI * (1 - t)), { ease: ease.outCubic, delay: 0.3 });
    await T.to(1.0, (t) => (e.hingeC.rotation.x = -Math.PI * (1 - t)), { ease: ease.outCubic });
    this.sparks.burst({ x: 0, y: 2.2, z: 1, color: 0xffd36b, count: 140, speed: 4, size: 0.25, gravity: 0.8 });
    this.confetti.burst({ x: 0, y: 3.5, z: 0.5, count: this.mobile ? 40 : 90, speed: 4, up: 3 });
    this.busy = false;
  }

  /** Letter 3D disappears (HTML paper takes over) before the heart appears. */
  hideEnvelope() {
    this.setStage('heart');
  }

  async makeWish() {
    if (this.busy) return;
    this.busy = true;
    const T = this.tweens;
    const h = this.heart;
    this.onSparkle?.();
    await T.to(1.0, (t) => (h.wish = t), { ease: ease.inCubic });
    // heart transforms into particles
    this.onSparkle?.();
    h.mesh.visible = false;
    h.wished = true;
    h.particles.material.uniforms.uOpacity.value = 1;
    this.sparks.burst({ x: 0, y: 0, z: 0.5, color: 0xff7aa8, count: 150, speed: 7, size: 0.22, life: 2.4 });
    this.sparks.burst({ x: 0, y: 0, z: 0.5, color: 0xffe08a, count: 110, speed: 5, size: 0.2, life: 2.6, shape: 'ring' });
    this.fireworks = 'big';
    this.fwTimer = 0.1;
    h.wish = 0;
    T.to(3.6, (t) => (h.particles.material.uniforms.uExplode.value = t), { ease: ease.linear });
    const v = this._visibleAt(-8);
    for (let i = 0; i < 5; i++) T.wait(0.1 + i * 0.22).then(() => this._launch(v));
    await T.wait(1.4);
  }

  reset() {
    this.tweens.clear();
    this.sparks.clear();
    this.confetti.clear();
    this.busy = false;
    this.envOpened = false;
    this.gift.reset();
    this.gift.bow.visible = true;
    this.env.reset();
    const h = this.heart;
    h.mesh.visible = true;
    h.wish = 0;
    h.wished = false;
    h.particles.material.uniforms.uExplode.value = 0;
    h.particles.material.uniforms.uOpacity.value = 0.6;
    Object.values(this.stages).forEach((s) => {
      s.root.visible = false;
      s.root.scale.setScalar(0.001);
    });
    this.setStage('gift', { snap: false });
    this.camera.position.z = this.cam.z;
    this._fit(false, 1.6);
  }

  /** Move to the third screen (envelope). */
  showEnvelope() {
    this.env.reset();
    this.envOpened = false;
    this.setStage('envelope');
  }

  /* ----------------------------------------------------------- loop & misc */
  _bind() {
    this._onMove = (e) => {
      this.ptr.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    this._onLeave = () => this.ptr.set(0, 0);
    this._onResize = () => this.resize();
    this._onDown = (e) => {
      this._onMove(e);
      if (this.stageName !== 'gift' || this.busy || !this.onGiftTap) return;
      const rc = new THREE.Raycaster();
      rc.setFromCamera(this.ptr, this.camera);
      if (rc.intersectObject(this.gift.root, true).length) this.onGiftTap();
    };
    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerup', (this._onUp = (e) => e.pointerType === 'touch' && this._onLeave()), { passive: true });
    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointerdown', this._onDown);
    document.addEventListener('mouseleave', this._onLeave);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.composer.setSize(w, h);
    }
    U.scale.value = this.renderer.domElement.height / (2 * TAN);
    if (this.stageName && this.stages[this.stageName] && !this.busy) this._fit(false, 4);
    else this._updateSpread();
  }

  _animate = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this._animate);
    const dt = Math.min(0.05, this._lastT ? (performance.now() - this._lastT) / 1000 : 0.016);
    this._lastT = performance.now();
    this.time += dt;
    const t = this.time;
    U.time.value = t;
    this.tweens.update(dt);

    this.ptrS.lerp(this.ptr, 1 - Math.exp(-dt * 4));

    // camera
    const k = 1 - Math.exp(-this.camGoal.rate * dt);
    this.cam.z += (this.camGoal.z - this.cam.z) * k;
    this.cam.y += (this.camGoal.y - this.cam.y) * k;
    this.cam.ly += (this.camGoal.ly - this.cam.ly) * k;
    this.camera.position.set(this.ptrS.x * 0.35, this.cam.y + this.ptrS.y * 0.25, this.cam.z);
    this.camera.lookAt(0, this.cam.ly, 0);

    // active stage tilt (mouse / touch driven)
    const st = this.stages[this.stageName === 'letter' ? 'envelope' : this.stageName];
    Object.values(this.stages).forEach((s) => {
      if (!s.root.visible) return;
      const active = s === st;
      const ty = active ? this.ptrS.x * s.tilt[0] + Math.sin(t * 0.35) * 0.08 : 0;
      const tx = active ? -this.ptrS.y * s.tilt[1] : 0;
      s.pivot.rotation.y += (ty - s.pivot.rotation.y) * Math.min(1, dt * 5);
      s.pivot.rotation.x += (tx - s.pivot.rotation.x) * Math.min(1, dt * 5);
      s.update(dt, t);
    });

    // background parallax
    this.bg.rotation.y = this.ptrS.x * 0.05 + t * 0.004;
    this.bg.rotation.x = -this.ptrS.y * 0.03;
    const halfW = this.spread?.halfW ?? 4;
    this.butterflies.update(t, halfW);

    // fireworks director
    if (this.fireworks) {
      this.fwTimer -= dt;
      if (this.fwTimer <= 0) {
        this._launch();
        if (this.fireworks === 'big') this._launch();
        this.fwTimer = this.fireworks === 'big' ? 0.45 + Math.random() * 0.4 : 1.1 + Math.random() * 1.0;
      }
    }
    this.sparks.update(dt);
    this.confetti.update(dt);

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('mouseleave', this._onLeave);
    this.canvas.removeEventListener('pointerdown', this._onDown);
    this.renderer?.dispose();
  }
}

