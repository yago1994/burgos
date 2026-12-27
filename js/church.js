// The brick Cathedral as something to explore: turn, move, zoom, visit its parts,
// run its five centuries, and watch a crowd of builders climb with the walls.
import * as THREE from '../vendor/three.module.min.js';
import { loadCathedral, buildCathedral } from './cathedral.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const raw = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const YEARS = [[0, 1221], [0.2, 1245], [0.32, 1260], [0.5, 1300], [0.6, 1380], [0.63, 1442], [0.755, 1458], [0.775, 1482], [0.825, 1496], [0.862, 1539], [0.905, 1550], [0.965, 1567], [0.975, 1731], [1, 1736]];
export const yearAt = (p) => { for (let i = 1; i < YEARS.length; i++) if (p <= YEARS[i][0]) { const [a, y] = YEARS[i - 1], [b, z] = YEARS[i]; return Math.round(y + (z - y) * (p - a) / (b - a)); } return 1736; };

// ---- What stands where, and when it was laid -------------------------------------------
const X0 = -34, Z0 = -54, NX = 88, NZ = 108;
function survey(D) {
  const cells = Array.from({ length: NX * NZ }, () => []), put = (x0, x1, z0, z1, top, t) => { for (let x = Math.max(0, Math.floor(x0 - X0 + 0.3)); x < Math.min(NX, x1 - X0 - 0.3); x++) for (let z = Math.max(0, Math.floor(z0 - Z0 + 0.3)); z < Math.min(NZ, z1 - Z0 - 0.3); z++) cells[x * NZ + z].push(t, top); };
  const p = new Int16Array(raw(D.box.p)), s = new Int16Array(raw(D.box.s)), t = new Uint16Array(raw(D.box.t));
  for (let i = 0; i < D.box.n; i++) { const [x, y, z] = [p[i * 3] / 40, p[i * 3 + 1] / 40, p[i * 3 + 2] / 40], a = s[i * 3] / 80, b = s[i * 3 + 1] / 80, c = s[i * 3 + 2] / 80; put(x - a, x + a, z - c, z + c, y + b, t[i] / 65535); }
  for (const h of D.shapes) {
    const q = new Int16Array(raw(h.g)), r = new Uint8Array(raw(h.r)), P = new Int16Array(raw(h.p)), T = new Uint16Array(raw(h.t)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < q.length; i++) { const v = q[i] / 2000; lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }
    for (let i = 0; i < h.n; i++) { const R = D.rots[r[i]], c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), e = [0, 1, 2].map((k) => (hi[k] - lo[k]) / 2), m = [0, 1, 2].map((k) => R[k * 3] * c[0] + R[k * 3 + 1] * c[1] + R[k * 3 + 2] * c[2] + P[i * 3 + k] / 40), w = [0, 1, 2].map((k) => Math.abs(R[k * 3]) * e[0] + Math.abs(R[k * 3 + 1]) * e[1] + Math.abs(R[k * 3 + 2]) * e[2]); put(m[0] - w[0], m[0] + w[0], m[2] - w[2], m[2] + w[2], m[1] + w[1], T[i] / 65535); }
  }
  const at = (x, z) => cells[clamp(Math.floor(x - X0), 0, NX - 1) * NZ + clamp(Math.floor(z - Z0), 0, NZ - 1)];
  const top = (x, z, pr) => { const c = at(x, z); let y = -2, last = 0; for (let i = 0; i < c.length; i += 2) if (c[i] <= pr && c[i + 1] > y) { y = c[i + 1]; last = c[i]; } return [y, last]; };
  return { top, empty: (x, z) => !at(x, z).length };
}

// ---- The crowd ---------------------------------------------------------------------------
const TUNIC = ['#b40000', '#1e5aa8', '#00852b', '#fac80a', '#d67923', '#91501c', '#8f1a2d', '#d9bb7b', '#6c6e68', '#5a93db', '#a5ca18', '#f4f4f4'], SKIN = '#fac80a';
class Crowd {
  constructor(map, n = 420) {
    this.map = map; this.n = n; this.group = new THREE.Group(); const m = () => new THREE.MeshStandardMaterial({ roughness: 0.55 }), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
    const inst = (geo, count = n) => { const i = new THREE.InstancedMesh(geo, m(), count); i.frustumCulled = false; this.group.add(i); return i; };
    this.P = { legL: inst(box), legR: inst(box), body: inst(box), armL: inst(box), armR: inst(box), head: inst(cyl), hat: inst(cyl), load: inst(box) };
    this.w = []; this.p = -1; const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const w = { i, k: 0.44 + Math.random() * 0.06, ph: Math.random() * 7, sp: 1.6 + Math.random() * 1.3, a: Math.random() * 6.28, next: Math.random() * 3, mode: i < n * 0.42 ? 'haul' : 'mason' };
      if (w.mode === 'haul') { const s = this.path(); if (s) w.path = s; else w.mode = 'mason'; }
      this.w.push(w); const T = TUNIC[Math.floor(Math.random() * TUNIC.length)], L = ['#33353a', '#4a2c14', '#1b2a34', '#6c6e68'][i % 4], H = ['#4a2c14', '#91501c', '#1b2a34', '#d9bb7b', '#b40000'][i % 5];
      this.P.body.setColorAt(i, c.set(T)); this.P.armL.setColorAt(i, c.set(T)); this.P.armR.setColorAt(i, c.set(T)); this.P.legL.setColorAt(i, c.set(L)); this.P.legR.setColorAt(i, c.set(L)); this.P.head.setColorAt(i, c.set(SKIN)); this.P.hat.setColorAt(i, c.set(H)); this.P.load.setColorAt(i, c.set(i % 5 ? '#d9bb7b' : '#91501c'));
    }
    this.M = new THREE.Matrix4(); this.A = new THREE.Matrix4(); this.B = new THREE.Matrix4(); this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  ground(x, z) { return this.map.top(x, z, 0)[0]; }
  free(x, z) { if (this.map.empty(x, z)) return false; const g = this.ground(x, z); return this.map.top(x, z, 1)[0] - g < 0.7; }
  // A straight stretch of open ground to carry stone along.
  path() {
    for (let t = 0; t < 60; t++) {
      const x = X0 + 1 + Math.random() * (NX - 2), z = Math.random() < 0.55 ? 36 + Math.random() * 16 : Z0 + 1 + Math.random() * (NZ - 2); if (!this.free(x, z)) continue;
      const a = Math.floor(Math.random() * 8) * Math.PI / 4; let l = 0, y = this.ground(x, z); while (l < 26) { const nx = x + Math.cos(a) * (l + 1), nz = z + Math.sin(a) * (l + 1), ny = this.free(nx, nz) ? this.ground(nx, nz) : 99; if (Math.abs(ny - y) > 1.1) break; y = ny; l++; }
      if (l >= 5) return { x, z, c: Math.cos(a), s: Math.sin(a), l };
    } return null;
  }
  // Somewhere level to stand, by preference where the last stones were laid.
  spot(p) {
    let best = null; for (let t = 0; t < 46; t++) {
      const x = -29 + Math.random() * 74, z = -50 + Math.random() * 97, [y, when] = this.map.top(x, z, p), g = this.ground(x, z); if (y < g + 1.4 && t < 34) continue;
      if (Math.abs(this.map.top(x + 0.8, z, p)[0] - y) > 0.5 || Math.abs(this.map.top(x - 0.8, z, p)[0] - y) > 0.5) continue;
      if (p < 0.99 && when < p - 0.05 && t < 26 && Math.random() < 0.85) { best ||= { x, z, y }; continue; } return { x, z, y };
    } return best;
  }
  update(t, dt, p) {
    const jump = Math.abs(p - this.p) > 0.0005; this.p = p;
    for (const w of this.w) {
      let x, y, z, yaw, swing = 0, armR = 0, armL = 0, load = false, bob = 0;
      if (w.mode === 'haul') {
        const s = w.path, u = ((t * w.sp + w.ph * 9) % (2 * s.l)), go = u < s.l, d = go ? u : 2 * s.l - u; x = s.x + s.c * d; z = s.z + s.s * d; const gy = this.ground(x, z); w.y = w.y === undefined ? gy : w.y + (gy - w.y) * Math.min(1, dt * 12); y = w.y;
        yaw = Math.atan2(s.c, s.s) + (go ? 0 : Math.PI); swing = Math.sin(t * w.sp * 5 + w.ph) * 0.65; if (go) { load = true; armL = armR = -2.7; } else { armL = -swing; armR = swing; }
      } else {
        w.next -= dt; if (!w.at || w.next < 0 || (jump && Math.abs(this.map.top(w.at.x, w.at.z, p)[0] - w.at.y) > 0.4)) { if (!w.at || w.next < 0 || Math.random() < 0.5) w.at = this.spot(p) || w.at; w.next = 5 + Math.random() * 12; if (w.at) w.at.y = this.map.top(w.at.x, w.at.z, p)[0]; }
        if (!w.at) { for (const k in this.P) this.P[k].setMatrixAt(w.i, this.zero); continue; }
        ({ x, y, z } = w.at); yaw = w.a + Math.sin(t * 0.3 + w.ph) * 0.5; const k = (t * (1.4 + w.sp * 0.3) + w.ph) % 1; armR = w.i % 3 ? -0.4 - 1.7 * (k < 0.7 ? k / 0.7 : (1 - k) / 0.3) : -1.2; armL = w.i % 3 ? -0.9 : -1.2; load = w.i % 3 === 0; bob = w.i % 3 ? 0 : 0.05 * Math.sin(t * 3 + w.ph);
      }
      this.M.makeRotationY(yaw).scale(new THREE.Vector3(w.k, w.k, w.k)); this.M.setPosition(x, y + bob, z);
      const set = (n, px, py, pz, rx, oy, sx, sy, sz, oz = 0) => { this.A.makeRotationX(rx); this.A.setPosition(px, py, pz); this.B.makeScale(sx, sy, sz); this.B.setPosition(0, oy, oz); this.P[n].setMatrixAt(w.i, this.A.multiply(this.B).premultiply(this.M)); };
      set('legL', -0.42, 1.5, 0, swing, -0.75, 0.78, 1.5, 0.85); set('legR', 0.42, 1.5, 0, -swing, -0.75, 0.78, 1.5, 0.85); set('body', 0, 2.25, 0, 0, 0, 1.7, 1.5, 0.95);
      set('armL', -1.04, 2.8, 0, armL, -0.6, 0.42, 1.4, 0.5); set('armR', 1.04, 2.8, 0, armR, -0.6, 0.42, 1.4, 0.5); set('head', 0, 3.5, 0, 0, 0, 1.12, 1.05, 1.12); set('hat', 0, 4.08, 0, 0, 0, 1.3, 0.38, 1.3);
      if (load) w.mode === 'haul' ? set('load', 0, 4.75, 0.1, 0, 0, 2, 0.95, 1.1) : set('load', 0, 2.4, 1.1, 0, 0, 1.5, 0.8, 0.8); else this.P.load.setMatrixAt(w.i, this.zero);
    }
    for (const k in this.P) { this.P[k].instanceMatrix.needsUpdate = true; }
  }
}
// ---- Cranes, carts and the yard ------------------------------------------------------------
const mat = {}; const mesh = (sx, sy, sz, c, x, y, z, geo) => { const m = new THREE.Mesh(geo || (mesh.g ||= new THREE.BoxGeometry(1, 1, 1)), mat[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; };
function crane() {
  const g = new THREE.Group(), W = '#91501c', D = '#4a2c14', wheel = new THREE.Group(), jib = new THREE.Group(), ring = (mesh.r ||= new THREE.TorusGeometry(1, 0.09, 6, 18));
  g.add(mesh(3, 0.3, 3, D, 0, 0.15, 0), mesh(0.4, 8, 0.4, W, 0, 4, 0)); for (const x of [-0.5, 0.5]) wheel.add(mesh(1.7, 1.7, 1.7, W, 0, 0, x, ring)); for (let i = 0; i < 6; i++) { const s = mesh(3.2, 0.12, 0.12, D, 0, 0, 0); s.rotation.z = i * Math.PI / 6; wheel.add(s); } wheel.position.set(-1.6, 2, 0);
  const arm = mesh(6.4, 0.36, 0.36, W, 2.2, 0, 0); jib.add(arm); jib.position.set(0, 7.8, 0); jib.rotation.z = 0.35; const rope = mesh(0.07, 1, 0.07, '#1b2a34', 5, 0, 0), stone = mesh(1.5, 0.9, 1, '#d9bb7b', 5, 0, 0); g.add(wheel, jib, rope, stone);
  g.userData.go = (t, ph) => { const k = (t * 0.09 + ph) % 1, up = k < 0.6 ? k / 0.6 : 1 - (k - 0.6) / 0.4, y = -5 + up * 12; wheel.rotation.z = -t * (k < 0.6 ? 1.6 : -2); rope.scale.y = 9.6 - y; rope.position.y = (9.6 + y) / 2; stone.position.y = y; stone.visible = k < 0.62; }; g.scale.setScalar(0.62); return g;
}
function cart() {
  const g = new THREE.Group(), w = [], ring = (mesh.r ||= new THREE.TorusGeometry(1, 0.09, 6, 18)); g.add(mesh(2.2, 0.3, 3.4, '#91501c', 0, 1.1, 0), mesh(1.6, 0.9, 1.4, '#d9bb7b', 0, 1.7, -0.5), mesh(1.2, 0.8, 1.2, '#f4e0b4', 0, 1.65, 0.8), mesh(0.2, 0.2, 3, '#4a2c14', 0, 1.1, 2.8)); for (const x of [-1.25, 1.25]) { const r = mesh(0.9, 0.9, 0.9, '#4a2c14', x, 0.95, 0, ring); r.rotation.y = Math.PI / 2; g.add(r); w.push(r); }
  for (const x of [-0.75, 0.75]) g.add(mesh(0.95, 1.1, 2.2, '#91501c', x, 1.5, 4.6), mesh(0.8, 0.8, 0.9, '#91501c', x, 1.9, 6), mesh(1.3, 0.15, 0.15, '#f4f4f4', x, 2.4, 6.1), ...[-0.3, 0.3].flatMap((a) => [3.8, 5.4].map((z) => mesh(0.25, 1, 0.25, '#4a2c14', x + a, 0.5, z)))); g.scale.setScalar(0.62); return g;
}
function yard(map) {
  // Rough ground around the model, so the work has somewhere to happen.
  const list = []; const near = (x, z) => { const cx = clamp(x, -31, 51), cz = clamp(z, -51, 51); return map.top(cx, cz, 0)[0]; };
  for (let x = -62; x < 82; x += 3) for (let z = -82; z < 86; z += 3) { if (x > -33 && x + 3 < 53 && z > -53 && z + 3 < 53) continue; const d = Math.hypot(Math.max(-32 - x, x - 52, 0), Math.max(-52 - z, z - 52, 0)); if (d > 30 + Math.sin(x * 0.7 + z) * 3) continue; list.push([x + 1.5, Math.round((near(x + 1.5, z + 1.5) - 0.3 - d * 0.03) * 2.5) / 2.5 + ((x * 7 + z * 13) % 5 === 0 ? 0.2 : 0), z + 1.5]); }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 14, 3), new THREE.MeshStandardMaterial({ roughness: 0.9 }), list.length), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(([x, y, z], i) => { M.makeTranslation(x, y - 7, z); m.setMatrixAt(i, M); m.setColorAt(i, c.set(['#a98f5f', '#b59a68', '#9c8353', '#8f8a5a'][Math.abs(Math.round(x * 3 + z * 5)) % 4])); }); m.frustumCulled = false;
  const g = new THREE.Group(); g.add(m); const S = ['#d9bb7b', '#f4e0b4', '#c9a968'];
  for (let i = 0; i < 26; i++) { const a = i * 0.77, r = 60 + (i % 5) * 3, x = 10 + Math.cos(a) * r * 0.86, z = Math.sin(a) * r + 2, y = near(x, z) - 0.3; if (x > -32 && x < 52 && z > -52 && z < 52) continue; if (i % 5 === 0) { g.add(mesh(6, 3, 5, '#91501c', x, y + 1.5, z)); const roof = mesh(4.8, 2.6, 4.4, '#d9bb7b', x, y + 4.2, z, (mesh.c ||= new THREE.ConeGeometry(1, 1, 4))); roof.rotation.y = Math.PI / 4; g.add(roof); } else for (let k = 0; k < 7; k++) g.add(mesh(1.5, 0.9, 1, S[k % 3], x + (k % 3) * 1.7, y + 0.45 + Math.floor(k / 4) * 0.9, z + (k % 2) * 1.2)); }
  return g;
}

export class Church {
  constructor(canvas) {
    this.canvas = canvas; this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#aebfc7'); this.scene.fog = new THREE.Fog('#aebfc7', 270, 460); this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8266, 1.5)); const sun = new THREE.DirectionalLight(0xfff2dc, 2.3); sun.position.set(90, 120, 110); this.scene.add(sun); const back = new THREE.DirectionalLight(0xdfe9ff, 0.9); back.position.set(-80, 60, -110); this.scene.add(back);
    this.cam = new THREE.PerspectiveCamera(45, 1, 0.5, 600); this.v = { x: 4, y: 17, z: 4, az: 0.55, el: 0.32, d: 128 }; this.p = 1; this.t = 0; this.gestures(); this.tick = this.tick.bind(this);
  }
  async load() { const D = await loadCathedral(); this.big = buildCathedral(D); this.map = survey(D); this.crowd = new Crowd(this.map); this.scene.add(this.big.group, this.crowd.group, yard(this.map)); this.cranes = [0, 1, 2, 3, 4].map(() => { const c = crane(); this.scene.add(c); return c; }); this.carts = [[-22, 57, 1, 46], [44, 60, -1, 40], [-6, 63, 1, 50]].map((a) => { const c = cart(); c.userData.a = a; this.scene.add(c); return c; }); this.set(1); }
  set(p) { this.p = clamp(p); this.big?.set(this.p); this.onYear?.(yearAt(this.p), this.p); this.seat = 0; }
  build(secs = 40) { if (this.p >= 1) this.set(0); this.run = 1 / secs; }
  fly(to, t = 1.4) { this.from = { ...this.v }; let a = ((to.az - this.v.az) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; this.dest = { ...this.v, ...to, az: this.v.az + a }; const wide = this.cam.aspect < 0.8 ? 1.3 : 1; if (to.d) this.dest.d = to.d * wide; this.ft = 0; this.fd = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.01 : t; }
  start() { if (this.on) return; this.on = true; this.last = performance.now(); requestAnimationFrame(this.tick); } stop() { this.on = false; this.run = 0; }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (w && h && (w !== this.W || h !== this.H)) { this.W = w; this.H = h; this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); } }
  tick(now) { if (!this.on) return; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frame(dt); requestAnimationFrame(this.tick); }
  frame(dt) {
    this.size(); this.t += dt; if (this.run) { this.set(this.p + dt * this.run); if (this.p >= 1) { this.run = 0; this.onDone?.(); } }
    if (this.dest) { this.ft += dt / this.fd; const k = ease(this.ft); for (const q in this.dest) this.v[q] = this.from[q] + (this.dest[q] - this.from[q]) * k; if (this.ft >= 1) this.dest = null; }
    if (this.crowd) {
      this.crowd.update(this.t, dt, this.p); this.seat = (this.seat || 0) - dt;
      this.cranes.forEach((c, i) => { const u = c.userData; if (!u.at || Math.abs(this.map.top(u.at.x, u.at.z, this.p)[0] - u.at.y) > 0.6 && (u.wait = (u.wait || 0) + dt) > 0.4) { u.wait = 0; u.at = this.crowd.spot(this.p) || u.at; if (u.at) c.position.set(u.at.x, u.at.y, u.at.z), c.rotation.y = Math.atan2(-u.at.z, u.at.x); } c.visible = !!u.at; u.go(this.t, i * 0.23); });
      for (const c of this.carts) { const [x, z, d, l] = c.userData.a, u = (this.t * 1.5) % (2 * l), go = u < l, k = go ? u : 2 * l - u; const X = x + d * k; c.position.set(X, this.map.top(clamp(X, -31, 51), 50, 0)[0] - 0.3, z); c.rotation.y = (go ? d : -d) * Math.PI / 2; }
    }
    const v = this.v, c = this.cam; c.position.set(v.x + v.d * Math.sin(v.az) * Math.cos(v.el), v.y + v.d * Math.sin(v.el), v.z + v.d * Math.cos(v.az) * Math.cos(v.el)); c.lookAt(v.x, v.y, v.z); c.setViewOffset(this.W || 1, this.H || 1, 0, (this.H || 1) * (this.shift || 0), this.W || 1, this.H || 1); this.gl.render(this.scene, c); this.onFrame?.();
  }
  project(x, y, z) { const p = new THREE.Vector3(x, y, z).project(this.cam); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * this.H, p.z]; }
  move(dx, dy) { const v = this.v, k = v.d * 0.00115 * (800 / (this.H || 800)); v.x -= (Math.cos(v.az) * dx) * k; v.z += (Math.sin(v.az) * dx) * k; const s = Math.sin(v.el); v.y += dy * k * Math.cos(v.el); v.x -= Math.sin(v.az) * s * dy * k; v.z -= Math.cos(v.az) * s * dy * k; v.x = clamp(v.x, -40, 60); v.y = clamp(v.y, 0, 62); v.z = clamp(v.z, -60, 60); }
  gestures() {
    const P = new Map(), el = this.canvas; let gap = 0, mx = 0, my = 0; el.style.touchAction = 'none'; el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => { P.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); el.setPointerCapture?.(e.pointerId); gap = 0; this.dest = null; }); const up = (e) => { P.delete(e.pointerId); gap = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
      if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; if (gap) { this.v.d = clamp(this.v.d * gap / g, 14, 260); this.move(cx - mx, cy - my); } gap = g; mx = cx; my = cy; return; }
      if (P.size > 2) return; if (o.pan || this.panMode) this.move(dx, dy); else { this.v.az -= dx * 0.007; this.v.el = clamp(this.v.el + dy * 0.005, 0.02, 1.45); } });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.dest = null; this.v.d = clamp(this.v.d * Math.exp(e.deltaY * 0.001), 14, 260); }, { passive: false });
  }
}
export const PARTS = [
  { id: 'front', n: 'West front', y: 'From about 1260', at: [1, 17, 42], v: { x: 1, y: 19, z: 38, az: 0.12, el: 0.1, d: 62 }, x: 'The main face, with three doors, a rose window and a gallery of kings above it. The two towers below the spires belong to the 13th century. The central doorway was rebuilt in the 18th century, so it is much plainer than the ones on the sides.' },
  { id: 'spires', n: 'The spires', y: '1442 to 1458', at: [1, 56, 35], v: { x: 1, y: 47, z: 33, az: 0.45, el: 0.08, d: 50 }, x: 'For two centuries the towers stood without tops. In 1442 Bishop Alonso de Cartagena gave the job to Juan de Colonia, a master from Cologne. He finished these openwork stone spires in 1458. You can see the sky through them, which was new in Castile.' },
  { id: 'sarmental', n: 'Sarmental door', y: 'About 1230 to 1240', at: [27, 14, 2], v: { x: 24, y: 13, z: 3, az: 1.45, el: 0.24, d: 44 }, x: 'The south door, and the oldest of the great sculpted ones. Christ sits in the middle with the symbols of the four evangelists. Around them the evangelists themselves are shown as scribes, bent over writing desks.' },
  { id: 'lantern', n: 'Lantern tower', y: '1539 to 1567', at: [0, 50, 0], v: { x: 0, y: 40, z: 0, az: 0.95, el: 0.32, d: 50 }, x: 'An earlier tower over the crossing collapsed in 1539. Juan de Vallejo raised this one on much thicker pillars, and it was complete by about 1567. Below it, since 1921, lie the bones of the Cid and Jimena.' },
  { id: 'coroneria', n: 'Coronería door', y: 'About 1250', at: [-26, 19, 1], v: { x: -23, y: 15, z: 1, az: -1.45, el: 0.24, d: 44 }, x: 'The north door opens onto the high street, far above the floor inside. To solve that, Diego de Siloé designed the Golden Staircase in 1519. The hill you climb outside is the reason it exists.' },
  { id: 'constable', n: "Constable's Chapel", y: 'From 1482', at: [0, 36, -43], v: { x: 0, y: 24, z: -42, az: 3.5, el: 0.24, d: 52 }, x: 'Almost a second church, added behind the high altar by Simón de Colonia, son of Juan. It was built for the Constable of Castile and his wife, Mencía de Mendoza. They also built the Casa del Cordón.' },
  { id: 'cloister', n: 'Cloister', y: '13th century', at: [36, 18, -20], v: { x: 32, y: 10, z: -20, az: 2.0, el: 0.55, d: 58 }, x: 'Two storeys of covered walks, set on the slope between the church and the street. The lower level deals with the fall of the ground. The Calle de la Paloma runs along its outer wall.' },
  { id: 'nave', n: 'Nave and vaults', y: '1221 to about 1260', at: [0, 30, 17], v: { x: 0, y: 24, z: 14, az: 0.75, el: 0.85, d: 56 }, x: 'The first stone was laid in 1221 under King Fernando III and Bishop Mauricio. The work moved from east to west, so the altar end could be used while the rest was still open to the sky.' },
  { id: 'tecla', n: 'Santa Tecla Chapel', y: '1731 to 1736', at: [-20, 26, 28], v: { x: -20, y: 14, z: 28, az: -0.75, el: 0.36, d: 46 }, x: 'The last large addition, five centuries after the first stone. It replaced several smaller chapels at the north-west corner.' }];
