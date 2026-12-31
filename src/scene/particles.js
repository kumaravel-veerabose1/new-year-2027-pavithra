import * as THREE from 'three';
import { randomHeartPoint } from './heart.js';

/** Shared uniforms so every point-sprite material is world-sized and in sync. */
export const U = {
  time: { value: 0 },
  scale: { value: 500 },
};

const SPRITE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 t = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(vColor * t.rgb, t.a * vAlpha);
    #include <colorspace_fragment>
  }
`;

function additive(params) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    ...params,
  });
}

/* -------------------------------------------------------------------------- */
/*  FloatField – GPU-animated drifting sprites (stars, dust, tiny hearts).     */
/* -------------------------------------------------------------------------- */
export class FloatField extends THREE.Points {
  constructor({
    count,
    map,
    color = 0xffffff,
    color2 = color,
    size = 0.2,
    area = [30, 20, 20],
    speed = 0.15,
    sway = 0.3,
    opacity = 1,
  }) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = (Math.random() - 0.5) * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    const mat = additive({
      uniforms: {
        uTime: U.time,
        uScale: U.scale,
        uMap: { value: map },
        uSize: { value: size },
        uSpeed: { value: speed },
        uRange: { value: area[1] },
        uSway: { value: sway },
        uOpacity: { value: opacity },
        uColor: { value: new THREE.Color(color) },
        uColor2: { value: new THREE.Color(color2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale, uSize, uSpeed, uRange, uSway, uOpacity;
        uniform vec3 uColor, uColor2;
        attribute vec4 aRand;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uRange * 0.5 + uTime * uSpeed * (0.4 + aRand.x), uRange) - uRange * 0.5;
          p.x += sin(uTime * 0.5 + aRand.y * 6.2831) * uSway;
          p.z += cos(uTime * 0.4 + aRand.w * 6.2831) * uSway;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.55 + 0.45 * sin(uTime * (1.2 + aRand.z * 2.5) + aRand.w * 6.2831);
          float edge = smoothstep(0.0, 0.12, 1.0 - abs(p.y / (uRange * 0.5)));
          vAlpha = tw * edge * uOpacity;
          vColor = mix(uColor, uColor2, aRand.y);
          gl_PointSize = max(1.0, uSize * (0.4 + aRand.z) * uScale / (-mv.z));
        }
      `,
      fragmentShader: SPRITE_FRAG,
    });
    super(geo, mat);
    this.frustumCulled = false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Sparks – CPU particles for fireworks, bursts and sparkle trails.           */
/* -------------------------------------------------------------------------- */
export class Sparks extends THREE.Points {
  constructor(cap, map) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(cap * 3);
    const col = new Float32Array(cap * 3);
    const size = new Float32Array(cap);
    const alpha = new Float32Array(cap);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = additive({
      uniforms: { uScale: U.scale, uMap: { value: map } },
      vertexShader: /* glsl */ `
        uniform float uScale;
        attribute vec3 aColor;
        attribute float aSize, aAlpha;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vAlpha = aAlpha;
          vColor = aColor;
          gl_PointSize = max(1.0, aSize * uScale / (-mv.z));
        }
      `,
      fragmentShader: SPRITE_FRAG,
    });
    super(geo, mat);
    this.frustumCulled = false;
    this.cap = cap;
    this.vel = new Float32Array(cap * 3);
    this.life = new Float32Array(cap);
    this.maxLife = new Float32Array(cap);
    this.baseSize = new Float32Array(cap);
    this.drag = new Float32Array(cap);
    this.grav = new Float32Array(cap);
    this.head = 0;
    this.rockets = [];
    this._c = new THREE.Color();
  }

  emit(x, y, z, vx, vy, vz, r, g, b, size, life, drag = 1.4, grav = 2.2) {
    const i = this.head;
    this.head = (this.head + 1) % this.cap;
    const p = this.geometry.attributes.position.array;
    const c = this.geometry.attributes.aColor.array;
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = z;
    this.vel[i * 3] = vx;
    this.vel[i * 3 + 1] = vy;
    this.vel[i * 3 + 2] = vz;
    c[i * 3] = r;
    c[i * 3 + 1] = g;
    c[i * 3 + 2] = b;
    this.baseSize[i] = size;
    this.life[i] = this.maxLife[i] = life;
    this.drag[i] = drag;
    this.grav[i] = grav;
  }

  /** Generic burst. shape: 'sphere' | 'ring' */
  burst({ x = 0, y = 0, z = 0, color = 0xffd36b, count = 120, speed = 4, size = 0.22, life = 1.8, shape = 'sphere', gravity = 2.2, drag = 1.4, hueJitter = 0.06 }) {
    const base = this._c.set(color);
    const hsl = {};
    base.getHSL(hsl);
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      let dx;
      let dy;
      let dz;
      if (shape === 'ring') {
        const a = (i / count) * Math.PI * 2;
        dx = Math.cos(a);
        dy = Math.sin(a) * 0.35;
        dz = Math.sin(a);
      } else {
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        dx = s * Math.cos(a);
        dy = u;
        dz = s * Math.sin(a);
      }
      const sp = speed * (0.45 + Math.random() * 0.65);
      tmp.setHSL(hsl.h + (Math.random() - 0.5) * hueJitter, hsl.s, Math.min(0.85, hsl.l + Math.random() * 0.12));
      this.emit(x, y, z, dx * sp, dy * sp, dz * sp, tmp.r, tmp.g, tmp.b, size * (0.6 + Math.random() * 0.8), life * (0.7 + Math.random() * 0.5), drag, gravity);
    }
  }

  /** Rocket that climbs, leaves a trail and explodes. */
  launch({ x, y = -6, z, targetY, color }) {
    this.rockets.push({ x, y, z, vy: 9 + Math.random() * 3, targetY, color });
  }

  update(dt) {
    const pos = this.geometry.attributes.position.array;
    const size = this.geometry.attributes.aSize.array;
    const alpha = this.geometry.attributes.aAlpha.array;
    for (let i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) {
        alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt;
      this.vel[i * 3 + 2] *= k;
      pos[i * 3] += this.vel[i * 3] * dt;
      pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const l = Math.max(0, this.life[i] / this.maxLife[i]);
      const flicker = 0.75 + 0.25 * Math.sin(U.time.value * 30 + i);
      alpha[i] = Math.min(1, l * 1.6) * flicker;
      size[i] = this.baseSize[i] * (0.4 + 0.6 * l);
    }
    for (let r = this.rockets.length - 1; r >= 0; r--) {
      const k = this.rockets[r];
      k.y += k.vy * dt;
      k.vy *= 1 - 0.35 * dt;
      const c = this._c.set(0xffe9b0);
      for (let n = 0; n < 2; n++) {
        this.emit(k.x + (Math.random() - 0.5) * 0.08, k.y, k.z, (Math.random() - 0.5) * 0.5, -1 - Math.random(), 0, c.r, c.g, c.b, 0.16, 0.5, 2, 0.5);
      }
      if (k.y >= k.targetY || k.vy < 0.8) {
        const ring = Math.random() < 0.3;
        this.burst({ x: k.x, y: k.y, z: k.z, color: k.color, count: ring ? 70 : 140, speed: ring ? 4.2 : 5, size: 0.3, shape: ring ? 'ring' : 'sphere', life: 2 });
        this.burst({ x: k.x, y: k.y, z: k.z, color: 0xffffff, count: 18, speed: 1.5, size: 0.25, life: 1.0, hueJitter: 0 });
        this.rockets.splice(r, 1);
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    this.rockets.length = 0;
  }
}

/* -------------------------------------------------------------------------- */
/*  Confetti – shiny tumbling paper bits.                                     */
/* -------------------------------------------------------------------------- */
const CONFETTI_COLORS = [0xffb3d9, 0xff69b4, 0xff2d95, 0xffd9ea, 0xd49bff, 0xffffff, 0xffe08a];

export class Confetti extends THREE.InstancedMesh {
  constructor(count) {
    super(
      new THREE.PlaneGeometry(0.16, 0.28),
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: 0.55, roughness: 0.3 }),
      count
    );
    this.count_ = count;
    this.frustumCulled = false;
    this.p = new Float32Array(count * 3);
    this.v = new Float32Array(count * 3);
    this.r = new Float32Array(count * 3);
    this.s = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.max = new Float32Array(count);
    this._o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      this.setColorAt(i, col.set(CONFETTI_COLORS[i % CONFETTI_COLORS.length]));
      this._hide(i);
    }
    this.instanceColor.needsUpdate = true;
    this.cursor = 0;
  }

  _hide(i) {
    this._o.position.set(0, -999, 0);
    this._o.scale.setScalar(0);
    this._o.updateMatrix();
    this.setMatrixAt(i, this._o.matrix);
  }

  burst({ x = 0, y = 0, z = 0, count = 150, speed = 7, up = 6 }) {
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.count_;
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * speed;
      this.p.set([x, y, z], i * 3);
      this.v.set([Math.cos(a) * sp, up * (0.5 + Math.random()), Math.sin(a) * sp * 0.6], i * 3);
      this.r.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
      this.s.set([(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12], i * 3);
      this.life[i] = this.max[i] = 3.5 + Math.random() * 2.5;
    }
  }

  update(dt) {
    const o = this._o;
    for (let i = 0; i < this.count_; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this._hide(i);
        continue;
      }
      const k = Math.exp(-1.6 * dt);
      this.v[i * 3] = this.v[i * 3] * k + Math.sin(U.time.value * 3 + i) * 0.6 * dt;
      this.v[i * 3 + 1] = this.v[i * 3 + 1] * k - 3.2 * dt;
      this.v[i * 3 + 2] *= k;
      for (let a = 0; a < 3; a++) {
        this.p[i * 3 + a] += this.v[i * 3 + a] * dt;
        this.r[i * 3 + a] += this.s[i * 3 + a] * dt;
      }
      o.position.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
      o.rotation.set(this.r[i * 3], this.r[i * 3 + 1], this.r[i * 3 + 2]);
      o.scale.setScalar(Math.min(1, this.life[i] / 0.6));
      o.updateMatrix();
      this.setMatrixAt(i, o.matrix);
    }
    this.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    for (let i = 0; i < this.count_; i++) this._hide(i);
    this.instanceMatrix.needsUpdate = true;
  }
}

/* -------------------------------------------------------------------------- */
/*  HeartParticles – thousands of GPU particles shaped like a heart that can   */
/*  explode into a glowing galaxy.                                             */
/* -------------------------------------------------------------------------- */
export class HeartParticles extends THREE.Points {
  constructor(count, map) {
    const geo = new THREE.BufferGeometry();
    const start = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      randomHeartPoint(v);
      start.set([v.x, v.y, v.z], i * 3);
      // outward direction = radial from heart centre + noise, long range
      const d = v.clone().normalize();
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 2 - 1;
      const s = Math.sqrt(1 - u * u);
      d.add(new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)).multiplyScalar(0.9)).normalize();
      const len = 2.2 + Math.pow(Math.random(), 0.6) * 7;
      dir.set([d.x * len, d.y * len * 0.8, d.z * len], i * 3);
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
    }
    geo.setAttribute('position', new THREE.BufferAttribute(start, 3));
    geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    const mat = additive({
      uniforms: {
        uTime: U.time,
        uScale: U.scale,
        uMap: { value: map },
        uExplode: { value: 0 },
        uOpacity: { value: 0.6 },
        uBase: { value: 1.0 },
        uSize: { value: 0.1 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale, uExplode, uOpacity, uBase, uSize;
        attribute vec3 aDir;
        attribute vec4 aRand;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          float e = 1.0 - pow(1.0 - uExplode, 3.0);
          vec3 p = position * uBase + aDir * e;
          // slow galaxy swirl once exploded
          float ang = uTime * 0.12 * (0.4 + aRand.x) * e;
          float c = cos(ang), s = sin(ang);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 0.9 + aRand.y * 6.2831) * (0.06 + 0.2 * e);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.5 + 0.5 * sin(uTime * (1.5 + aRand.z * 3.0) + aRand.w * 6.2831);
          vAlpha = uOpacity * (0.25 + 0.75 * tw) * mix(0.32, 0.85, e);
          vec3 pink = vec3(1.0, 0.22, 0.5);
          vec3 gold = vec3(1.0, 0.78, 0.55);
          vec3 white = vec3(1.0, 0.7, 0.8);
          vColor = aRand.y < 0.5 ? mix(pink, white, aRand.y * 2.0) : mix(white, gold, (aRand.y - 0.5) * 2.0);
          gl_PointSize = max(1.0, uSize * (0.5 + aRand.z * 1.2) * (1.0 + e * 0.6) * uScale / (-mv.z));
        }
      `,
      fragmentShader: SPRITE_FRAG,
    });
    super(geo, mat);
    this.frustumCulled = false;
  }
}
