import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Parametric heart, normalised so it is ~3.2 units wide and centred on the origin.
export const HEART_S = 0.1;
const hx = (t) => 16 * Math.pow(Math.sin(t), 3);
const hy = (t) => 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
const Y_OFFSET = 2.5;

export function heartShape(scale = 1) {
  const s = new THREE.Shape();
  const n = 80;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = hx(t) * HEART_S * scale;
    const y = (hy(t) + Y_OFFSET) * HEART_S * scale;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

/** Puffy, smooth-shaded 3D heart. */
export function heartGeometry(depth = 0.7, bevel = 0.22) {
  let g = new THREE.ExtrudeGeometry(heartShape(), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 40,
  });
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  g.center();
  return g;
}

/** Random point inside the heart volume (denser toward the surface). */
export function randomHeartPoint(out = new THREE.Vector3()) {
  const t = Math.random() * Math.PI * 2;
  const r = Math.pow(Math.random(), 0.4);
  const x = hx(t) * HEART_S * r;
  const y = (hy(t) + Y_OFFSET) * HEART_S * r;
  const zMax = 0.7 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.15;
  out.set(x, y, (Math.random() - 0.5) * 2 * zMax);
  return out;
}
