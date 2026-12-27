// Brick engine. One stud = 1 unit, one plate = 0.4 units, one brick = 3 plates.
// Colours and lighting follow the brickwright viewer. Every brick is an instance, so a
// few thousand of them stay cheap on a phone, and each can be moved on its own.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const PL = 0.4;
export const C = {
  red: '#b40000', blue: '#1e5aa8', yellow: '#fac80a', green: '#00852b', orange: '#d67923', white: '#f4f4f4',
  gray: '#969696', dark: '#646464', black: '#1b2a34', tan: '#d7ba8c', lime: '#a5ca18', azure: '#68c3e2',
  brown: '#5f3109', sand: '#c9a978', cream: '#e8d6b0', skin: '#e9b98a', gold: '#d9a520', wine: '#720e1f', steel: '#b9c2c9',
};

const geo = {};
function geometry(kind) {
  if (geo[kind]) return geo[kind];
  let g;
  if (kind === 'cyl') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  else if (kind === 'cone') g = new THREE.CylinderGeometry(0.14, 0.5, 1, 12);
  else if (kind === 'spike') g = new THREE.CylinderGeometry(0.02, 0.5, 1, 8);
  else if (kind === 'ball') g = new THREE.SphereGeometry(0.5, 14, 10);
  else if (kind === 'stud') g = new THREE.CylinderGeometry(0.3, 0.3, 0.17, 9);
  else if (kind === 'slope') {
    // Wedge: full height at the back (-z), zero at the front (+z).
    const p = [[-.5, -.5, .5], [.5, -.5, .5], [.5, -.5, -.5], [-.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5]];
    const f = [[0, 1, 4], [0, 4, 5], [2, 3, 5], [2, 5, 4], [0, 5, 3], [1, 2, 4], [0, 3, 2], [0, 2, 1]];
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap((i) => p[i]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(f.length * 6).fill(0.5), 2));
    g.computeVertexNormals();
  } else g = new THREE.BoxGeometry(1, 1, 1);
  return (geo[kind] = g);
}

// Dark seams along the edges of each box, drawn in the shader so they cost nothing.
function seams(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBu; varying vec2 vBs;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBu = uv; vBs = vec2(9.);
        #ifdef USE_INSTANCING
        vec3 bs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec3 bn = abs(normal);
        vBs = bn.x > .5 ? vec2(bs.z, bs.y) : bn.y > .5 ? vec2(bs.x, bs.z) : vec2(bs.x, bs.y);
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBu; varying vec2 vBs;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 be = min(vBu, 1. - vBu) * vBs;
        diffuseColor.rgb *= mix(.5, 1., smoothstep(.015, .075, min(be.x, be.y)));`);
  };
  return mat;
}
const plastic = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.03, ...o });

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(),
  _o = new THREE.Vector3(), _e = new THREE.Euler();
const easeOut = (x) => 1 - (1 - x) ** 3;

export class Kit {
  constructor({ allStuds = false } = {}) {
    this.items = [];
    this.allStuds = allStuds;
    this.group = new THREE.Group();
  }
  // Corner x,z in studs; y and h in plates. o: { k kind, t build time, g group name, tile, ry, glow, glass }
  b(x, y, z, w, h, d, color, o = {}) {
    const it = {
      k: o.k || 'box', x: x + w / 2, y: (y + h / 2) * PL, z: z + d / 2, w, h: h * PL, d, color, ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0,
      t: o.t ?? 0, g: o.g || '', tile: o.tile || (o.k && o.k !== 'box') || o.glow || o.glass, mat: o.glow ? 'glow' : o.glass ? 'glass' : 'std',
      cell: [x, y, z], off: new THREE.Vector3(), rot: new THREE.Quaternion(), show: 1, from: o.from,
    };
    this.items.push(it);
    return it;
  }
  // A course of wall laid in alternating bricks, the way a mason would.
  wall(x, y, z, len, courses, color, o = {}) {
    const alongX = o.axis !== 'z', L = o.unit || 3, depth = o.depth || 1;
    for (let c = 0; c < courses; c++) {
      let a = 0, first = (c % 2) ? Math.ceil(L / 2) : L;
      while (a < len) {
        const n = Math.min(first, len - a); first = L;
        const col = Array.isArray(color) ? color[Math.abs(Math.floor(a * 7 + c * 13 + x * 3 + z * 5)) % color.length] : color;
        const t = o.t !== undefined ? o.t + (o.dt ?? 0.05) * c + (a / len) * (o.dt ?? 0.05) : 0;
        // Bricks are cut to fit round openings, stud by stud.
        for (let i = 0; i < n;) {
          if (o.skip?.(a + i, 1, c)) { i++; continue; }
          let m = 1; while (i + m < n && !o.skip?.(a + i + m, 1, c)) m++;
          this.b(alongX ? x + a + i : x, y + c * 3, alongX ? z : z + a + i, alongX ? m : depth, 3, alongX ? depth : m, col, { ...o, t });
          i += m;
        }
        a += n;
      }
    }
  }
  build() {
    const occ = new Set();
    for (const it of this.items) if (it.k === 'box') {
      const [x, y, z] = it.cell;
      for (let i = 0; i < it.w; i++) for (let j = 0; j < it.d; j++) occ.add(`${Math.floor(x + i)},${y},${Math.floor(z + j)}`);
    }
    const studs = [];
    const by = {};
    this.items.forEach((it, i) => {
      (by[it.k + '|' + it.mat] ||= []).push(i);
      if (it.tile || it.w < 1 || it.d < 1 || it.ry || it.rx || it.rz) return;
      const [x, y, z] = it.cell, top = y + Math.round(it.h / PL);
      for (let a = 0; a < Math.floor(it.w); a++) for (let c = 0; c < Math.floor(it.d); c++)
        if (this.allStuds || !occ.has(`${Math.floor(x + a)},${top},${Math.floor(z + c)}`))
          studs.push({ i, dx: a + 0.5 - it.w / 2, dz: c + 0.5 - it.d / 2 });
    });
    this.batches = Object.entries(by).map(([key, ids]) => {
      const [k, mat] = key.split('|');
      const material = mat === 'glow' ? new THREE.MeshBasicMaterial()
        : mat === 'glass' ? plastic({ transparent: true, opacity: 0.72, roughness: 0.15 }) : k === 'box' ? seams(plastic()) : plastic();
      const mesh = new THREE.InstancedMesh(geometry(k), material, ids.length);
      mesh.frustumCulled = false;
      ids.forEach((id, n) => mesh.setColorAt(n, new THREE.Color(this.items[id].color)));
      this.group.add(mesh);
      return { mesh, ids };
    });
    if (studs.length) {
      const mesh = new THREE.InstancedMesh(geometry('stud'), plastic(), studs.length);
      mesh.frustumCulled = false;
      studs.forEach((s, n) => mesh.setColorAt(n, new THREE.Color(this.items[s.i].color)));
      this.group.add(mesh);
      this.studs = { mesh, list: studs };
    }
    this.count = this.items.length;
    this.flush();
    return this.group;
  }
  matrix(it, out) {
    _e.set(it.rx, it.ry, it.rz);
    _q.setFromEuler(_e).premultiply(it.rot);
    const k = it.show;
    return out.compose(_p.set(it.x + it.off.x, it.y + it.off.y, it.z + it.off.z), _q,
      _s.set(Math.max(1e-4, (it.w - 0.03) * k), Math.max(1e-4, (it.h - 0.015) * k), Math.max(1e-4, (it.d - 0.03) * k)));
  }
  flush() {
    for (const { mesh, ids } of this.batches) {
      ids.forEach((id, n) => mesh.setMatrixAt(n, this.matrix(this.items[id], _m)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.studs) {
      const { mesh, list } = this.studs;
      list.forEach((s, n) => {
        const it = this.items[s.i], k = it.show > 0.99 ? 1 : 0.0001;
        _o.set(s.dx, it.h / 2 + 0.08, s.dz).applyQuaternion(it.rot);
        _m.compose(_p.set(it.x + it.off.x + _o.x, it.y + it.off.y + _o.y, it.z + it.off.z + _o.z), it.rot, _s.set(k, k, k));
        mesh.setMatrixAt(n, _m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  // Show the model as it stands at build time p. Bricks drop into place as p passes their t.
  progress(p, { drop = 7, span = 0.09, only } = {}) {
    let landed = 0;
    for (const it of this.items) {
      if (only && !only(it)) continue;
      const u = Math.min(1, Math.max(0, (p - it.t) / span));
      it.show = u > 0 ? 1 : 0;
      const k = 1 - easeOut(u);
      if (it.from) it.off.set(it.from[0] * k, it.from[1] * k, it.from[2] * k);
      else it.off.set(0, drop * k, 0);
      if (u >= 1) landed++;
    }
    this.flush();
    return landed;
  }
  // Throw the chosen bricks from a point; step() moves them until they rest.
  burst(center, power, only = () => true, delay = 0) {
    for (const it of this.items) if (only(it) && it.show) {
      const v = new THREE.Vector3(it.x - center[0], it.y - center[1] + 0.5, it.z - center[2]);
      const d = Math.max(1.2, v.length());
      v.normalize().multiplyScalar(power / Math.sqrt(d) * (0.6 + Math.random() * 0.8));
      v.y = Math.abs(v.y) * 0.9 + power * 0.18 * Math.random();
      it.v = v; it.wait = delay * Math.random();
      it.w3 = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(9);
    }
  }
  step(dt, g = 16) {
    let moving = 0;
    for (const it of this.items) if (it.v) {
      if ((it.wait -= dt) > 0) { moving++; continue; }
      it.v.y -= g * dt;
      it.off.addScaledVector(it.v, dt);
      const w = it.w3.length();
      if (w > 0.01) it.rot.premultiply(_q.setFromAxisAngle(_o.copy(it.w3).normalize(), w * dt));
      const floor = Math.min(it.w, it.h, it.d) / 2 + (this.ground?.(it.x + it.off.x, it.z + it.off.z) || 0);
      if (it.y + it.off.y < floor) {
        it.off.y = floor - it.y;
        it.v.set(it.v.x * 0.45, Math.abs(it.v.y) * 0.28, it.v.z * 0.45);
        it.w3.multiplyScalar(0.4);
        if (it.v.lengthSq() < 0.5) it.v = null;
      }
      moving++;
    }
    if (moving) this.flush();
    return moving;
  }
  // Fly every brick back home. k runs 0 to 1.
  mend(k, only = () => true) {
    for (const it of this.items) if (only(it)) {
      it.v = null;
      if (!it.o0) { it.o0 = it.off.clone(); it.r0 = it.rot.clone(); }
      const delay = Math.min(0.5, it.y / 40), u = easeOut(Math.min(1, Math.max(0, (k - delay) / 0.5)));
      it.off.copy(it.o0).multiplyScalar(1 - u);
      it.rot.copy(it.r0).slerp(_q.identity(), u);
      if (k >= 1) it.o0 = null;
    }
    this.flush();
  }
}

// ---- figures -------------------------------------------------------------------------
const mesh = (k, w, h, d, color, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry(k), plastic({ color }));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  return m;
};
const pivot = (x, y, z, ...kids) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(...kids);
  return g;
};
function faceTexture(beard, girl) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = C.skin; x.fillRect(0, 0, 256, 128);
  // u = 0.75 is the +z side of a three.js cylinder after a half turn below.
  const cx = 64;
  if (beard) { x.fillStyle = beard; x.beginPath(); x.moveTo(cx - 40, 56); x.lineTo(cx - 30, 70); x.lineTo(cx + 30, 70); x.lineTo(cx + 40, 56); x.lineTo(cx + 34, 128); x.lineTo(cx - 34, 128); x.fill(); }
  x.fillStyle = '#1a1512';
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 15, 46, 5, 8, 0, 0, 7); x.fill(); x.fillRect(cx + s * 15 - 9, 28 - (girl ? 2 : 0), 18, 4); }
  x.strokeStyle = beard ? '#f4d9c0' : '#7a2b1c'; x.lineWidth = 4; x.beginPath(); x.arc(cx, 74, 13, 0.25 * Math.PI, 0.75 * Math.PI); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// A little brick person, about 4.4 units tall, facing +z.
export function folk({ torso = C.red, legs = C.black, arms, hat, cape, beard, girl, prop } = {}) {
  const g = new THREE.Group(), P = {};
  P.legL = pivot(-0.42, 1.5, 0, mesh('box', 0.78, 1.4, 0.85, legs, 0, -0.75, 0), mesh('box', 0.78, 0.3, 1.1, legs, 0, -1.35, 0.13));
  P.legR = pivot(0.42, 1.5, 0, mesh('box', 0.78, 1.4, 0.85, legs, 0, -0.75, 0), mesh('box', 0.78, 0.3, 1.1, legs, 0, -1.35, 0.13));
  if (girl) g.add(mesh('cone', 2.3, 1.7, 1.9, torso, 0, 0.95, 0));
  const body = mesh('box', 1.7, 1.45, 0.95, torso, 0, 2.2, 0), belt = mesh('box', 1.74, 0.22, 0.99, C.brown, 0, 1.6, 0);
  P.armL = pivot(-1.02, 2.75, 0, mesh('box', 0.42, 1.2, 0.5, arms || torso, 0, -0.5, 0), mesh('cyl', 0.42, 0.36, 0.42, C.skin, 0, -1.2, 0));
  P.armR = pivot(1.02, 2.75, 0, mesh('box', 0.42, 1.2, 0.5, arms || torso, 0, -0.5, 0), mesh('cyl', 0.42, 0.36, 0.42, C.skin, 0, -1.2, 0));
  const head = new THREE.Mesh(geometry('cyl'), new THREE.MeshStandardMaterial({ map: faceTexture(beard, girl), roughness: 0.5 }));
  head.scale.set(1.12, 1.05, 1.12);
  head.rotation.y = -Math.PI / 2;
  P.head = pivot(0, 3.5, 0, head);
  if (hat === 'crown') {
    P.head.add(mesh('cyl', 1.25, 0.35, 1.25, C.yellow, 0, 0.62, 0));
    for (let i = 0; i < 6; i++) P.head.add(mesh('spike', 0.32, 0.5, 0.32, C.yellow, Math.sin(i * 1.047) * 0.5, 1, Math.cos(i * 1.047) * 0.5));
  } else if (hat === 'helmet') P.head.add(mesh('cyl', 1.28, 0.42, 1.28, C.steel, 0, 0.5, 0), mesh('spike', 1.26, 0.75, 1.26, C.steel, 0, 1.05, 0), mesh('box', 0.16, 0.6, 0.12, C.steel, 0, 0.2, 0.64));
  else if (hat === 'bicorne') P.head.add(mesh('box', 2, 0.7, 0.6, C.black, 0, 0.75, 0), mesh('box', 0.3, 0.3, 0.66, C.red, 0, 0.8, 0));
  else if (hat === 'cap') P.head.add(mesh('cyl', 1.5, 0.35, 1.5, C.wine, 0, 0.6, 0));
  else if (hat === 'hair') P.head.add(mesh('cyl', 1.24, 0.4, 1.24, girl ? C.brown : C.black, 0, 0.52, 0), mesh('box', 1.1, 0.95, 0.24, girl ? C.brown : C.black, 0, 0, -0.55));
  else if (hat === 'turban') P.head.add(mesh('ball', 1.55, 0.9, 1.55, C.white, 0, 0.6, 0), mesh('ball', 0.4, 0.5, 0.4, C.green, 0, 0.85, 0.6));
  else if (hat === 'veil') P.head.add(mesh('cyl', 1.34, 0.4, 1.34, C.white, 0, 0.55, 0), mesh('box', 1.3, 1.7, 0.28, C.white, 0, -0.3, -0.62));
  if (cape) { P.cape = pivot(0, 2.9, -0.55, mesh('box', 1.9, 2.4, 0.12, cape, 0, -1.2, -0.05)); P.cape.rotation.x = 0.16; }
  if (prop === 'sword') P.armR.add((P.sword = sword(1).translateY(-1.25).rotateX(Math.PI / 2)));
  if (prop === 'book') P.armR.add(mesh('box', 0.9, 1.1, 0.25, C.wine, 0, -1.25, 0.4));
  g.add(P.legL, P.legR, body, belt, P.armL, P.armR, P.head, ...(P.cape ? [P.cape] : []));
  if (girl) { P.legL.visible = P.legR.visible = false; g.scale.setScalar(0.78); }
  g.userData.P = P;
  return g;
}
export function walk(f, phase, amp = 0.6) {
  const P = f.userData.P, s = Math.sin(phase) * amp;
  P.legL.rotation.x = s; P.legR.rotation.x = -s; P.armL.rotation.x = -s * 0.8;
  if (!P.holdR) P.armR.rotation.x = s * 0.8;
}
export function sword(k = 1) {
  const g = new THREE.Group();
  g.add(mesh('ball', 0.34, 0.34, 0.34, C.gold, 0, -0.62, 0), mesh('cyl', 0.2, 0.55, 0.2, C.brown, 0, -0.28, 0), mesh('box', 1.25, 0.17, 0.26, C.gold, 0, 0.06, 0));
  const blade = plastic({ color: '#dfe8ee', metalness: 0.65, roughness: 0.2 });
  const b = new THREE.Mesh(geometry('box'), blade); b.scale.set(0.3, 2.5, 0.09); b.position.y = 1.38;
  const p = new THREE.Mesh(geometry('spike'), blade); p.scale.set(0.3, 0.42, 0.1); p.position.y = 2.83;
  g.add(b, p); g.scale.setScalar(k);
  return g;
}
// Brick horse, facing +z, about 5 units tall at the head.
export function horse(color = C.white, cloth = C.red) {
  const g = new THREE.Group(), P = { legs: [] };
  const body = pivot(0, 2.7, 0, mesh('box', 1.7, 1.5, 3.8, color), mesh('box', 1.86, 1.15, 1.8, cloth, 0, 0.24, -0.1), mesh('box', 1.9, 0.16, 1.84, C.yellow, 0, -0.32, -0.1));
  P.neck = pivot(0, 0.5, 1.6, mesh('box', 0.9, 2, 1.1, color, 0, 0.85, 0.25), mesh('box', 0.95, 0.9, 1.7, color, 0, 1.85, 0.75), mesh('box', 0.28, 2, 0.35, C.dark, 0, 1.2, -0.4),
    mesh('spike', 0.3, 0.45, 0.3, color, -0.28, 2.5, 0.2), mesh('spike', 0.3, 0.45, 0.3, color, 0.28, 2.5, 0.2), mesh('box', 0.99, 0.16, 0.16, C.brown, 0, 1.8, 1.1),
    mesh('ball', 0.2, 0.24, 0.24, C.black, -0.46, 2, 0.75), mesh('ball', 0.2, 0.24, 0.24, C.black, 0.46, 2, 0.75));
  P.neck.rotation.x = 0.28;
  P.tail = pivot(0, 0.5, -1.9, mesh('box', 0.32, 1.9, 0.32, C.dark, 0, -0.85, -0.1)); P.tail.rotation.x = 0.5;
  body.add(P.neck, P.tail);
  for (const [x, z] of [[-.55, 1.45], [.55, 1.45], [-.55, -1.45], [.55, -1.45]]) {
    const l = pivot(x, 2.1, z, mesh('box', 0.55, 1.8, 0.62, color, 0, -0.9, 0), mesh('box', 0.6, 0.35, 0.72, C.black, 0, -1.92, 0.04));
    P.legs.push(l); g.add(l);
  }
  g.add(body); P.body = body; g.userData.P = P;
  return g;
}
export function gallop(h, ph) {
  const P = h.userData.P;
  [0, 0.5, Math.PI, Math.PI + 0.5].forEach((o, i) => { P.legs[i].rotation.x = Math.sin(ph + o) * 0.85; });
  P.body.position.y = 2.7 + Math.abs(Math.sin(ph)) * 0.35;
  P.body.rotation.x = Math.sin(ph) * 0.07;
  P.neck.rotation.x = 0.28 + Math.sin(ph + 1) * 0.1;
  P.tail.rotation.x = 1 + Math.sin(ph * 1.3) * 0.2;
}
export function rider(o) {
  const f = folk(o), P = f.userData.P;
  P.legL.rotation.set(-0.45, 0, -0.72); P.legR.rotation.set(-0.45, 0, 0.72);
  if (P.sword) { P.armR.rotation.x = -2.6; P.sword.rotation.x = 2.45; P.holdR = 1; }
  f.position.set(0, 0.35, -0.15);
  return f;
}
// Flat printed tile with text.
export function plaque(text, { fg = '#fff', bg = C.wine, h = 1.2, font = "700 72px 'Alegreya Sans', sans-serif", pad = 34 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + pad * 2;
  c.width = w; c.height = 116;
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, 116, 14); x.fill(); }
  x.fillStyle = fg; x.fillText(text, w / 2, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * w / 116, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide }));
  m.userData.w = h * w / 116;
  return m;
}
export const part = mesh, pin = pivot;

// Puffs of flat sparks or dust.
export function sparks(n = 60, color = '#ffd257', size = 0.4) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = [], life = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, depthWrite: false }));
  m.frustumCulled = false;
  for (let i = 0; i < n; i++) { vel.push(new THREE.Vector3()); pos[i * 3 + 1] = -999; }
  let next = 0;
  m.userData = {
    size, emit(x, y, z, count, spd, up = 1) {
      for (let k = 0; k < count; k++) {
        const i = next++ % n; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; life[i] = 0.6 + Math.random() * 0.9;
        vel[i].set((Math.random() - .5) * spd, Math.random() * spd * up, (Math.random() - .5) * spd);
      }
    },
    step(dt, grav = 9) {
      for (let i = 0; i < n; i++) if (life[i] > 0) {
        life[i] -= dt; vel[i].y -= grav * dt;
        pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
        if (life[i] <= 0) pos[i * 3 + 1] = -999;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
  return m;
}
