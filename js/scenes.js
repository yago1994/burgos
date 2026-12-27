// The echoes: one animated brick scene per stop, plus the title rider and the finale.
// A scene is { group, h: height in studs, update(t, dt, cam), acts: [{ id, en, es, run }] }.
// Scenes with world:true are laid out around the viewer in metres instead of on a base.
import { THREE, Kit, C, PL, folk, walk, sword, horse, gallop, rider, plaque, part, pin, sparks } from './bricks.js';

const STONE = [C.tan, C.tan, C.cream, C.sand];
const ROUGH = [C.gray, C.gray, C.steel, C.dark];
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const V = (...a) => new THREE.Vector3(...a);

function base(w, d, color = C.dark, x = -w / 2, z = -d / 2) {
  const k = new Kit();
  for (let i = 0; i < w; i += 8) for (let j = 0; j < d; j += 8) k.b(x + i, -1, z + j, Math.min(8, w - i), 1, Math.min(8, d - j), color, {});
  return k.build();
}
// Runs a list of [seconds, fn] once started, plus tweens.
class Reel {
  constructor() { this.jobs = []; }
  at(d, fn) { this.jobs.push({ d, fn }); return this; }
  tween(d, len, fn, end) { this.jobs.push({ d, len, fn, u: 0, end }); return this; }
  step(dt) {
    for (const j of [...this.jobs]) {
      if ((j.d -= dt) > 0) continue;
      if (j.len) {
        j.u = Math.min(1, j.u + dt / j.len); j.fn(j.u);
        if (j.u >= 1) { this.jobs.splice(this.jobs.indexOf(j), 1); j.end?.(); }
      } else { this.jobs.splice(this.jobs.indexOf(j), 1); j.fn(); }
    }
  }
}
// Point lights ignore the size of the group they sit in, so they are dimmed to match the scale of the scene.
export const SIZE = { k: 1 };
const lamp = (color, k, dist, x, y, z) => {
  const l = new THREE.PointLight(color, k, dist, 1.4); l.base = k; l.position.set(x, y, z);
  Object.defineProperty(l, 'intensity', { get() { return this.base * SIZE.k ** 1.4; }, set(v) { this.base = v; } });
  Object.defineProperty(l, 'distance', { get: () => dist * SIZE.k });
  return l;
};

// ---- 1. The oath ---------------------------------------------------------------------
function oath(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit();
  k.wall(-9, 0, -6, 18, 11, STONE, { unit: 3, skip: (a, n, c) => { const x = -9 + a + n / 2, w = c < 6 ? 3.1 : 3.1 - (c - 5) * 0.8; return Math.abs(x) < w; } });
  for (const s of [-1, 1]) {
    k.b(s * 9 - (s < 0 ? 1 : 1), 0, -5.5, 2, 36, 2, C.sand);
    for (let i = 0; i < 6; i++) k.b(s * (3.2 - i * 0.55) - 0.5, 15 + i * 3, -5.4, 1, 3, 0.8, C.cream, { tile: 1, rz: s * 0.25 });
  }
  k.b(-3.6, 0, -6.6, 7.2, 32, 0.5, C.black, { tile: 1 });
  for (const x of [-7, 5.4]) for (let i = 0; i < 3; i++) k.b(x, 14 + i * 5, -5, 1.6, 4, 0.3, [C.red, C.blue, C.yellow][i], { glow: 1 });
  k.b(-1.5, 0, 0, 3, 4, 2, C.gray); k.b(-2, 4, -0.5, 4, 1, 3, C.wine, { tile: 1 });
  g.add(base(22, 18, C.dark, -11, -8), k.build());
  const bolt = pin(0, 2.35, 0.9, part('cyl', 0.5, 3.4, 0.5, C.steel)); bolt.children[0].rotation.z = Math.PI / 2;
  bolt.add(part('ball', 0.7, 0.7, 0.7, C.dark, 1.7), part('box', 0.3, 0.9, 0.9, C.black, -1), part('box', 0.3, 0.9, 0.9, C.black, 0.8));
  const bow = pin(0, 2.15, 1.6, part('box', 0.3, 0.25, 2.2, C.brown, 0, 0, 0), part('box', 2.4, 0.2, 0.25, C.brown, 0, 0.05, 0.9)); bow.rotation.y = Math.PI / 2;
  const king = folk({ torso: C.blue, legs: C.black, hat: 'crown', cape: C.red, beard: C.brown });
  const cid = folk({ torso: C.gray, legs: C.dark, hat: 'helmet', cape: C.wine, beard: C.black, prop: 'sword' });
  king.position.set(-3.6, 0, 1); king.rotation.y = 1.2;
  cid.position.set(3.8, 0, 1); cid.rotation.y = -1.2;
  const court = [[-7.5, -2, C.green], [-8, 1, C.orange], [7.6, -2.4, C.azure], [8.2, 0.8, C.yellow]].map(([x, z, c], i) => {
    const f = folk({ torso: c, hat: i % 2 ? 'cap' : 'hair', beard: i % 2 ? C.dark : 0 }); f.position.set(x, 0, z); f.rotation.y = x < 0 ? 1.1 : -1.1; return f;
  });
  const lA = lamp('#ffb45a', 60, 22, -5, 5, 3), lB = lamp('#ffb45a', 60, 22, 5, 5, 3), sp = sparks(50, '#ffd257', 0.28);
  g.add(bolt, bow, king, cid, ...court, lA, lB, sp);
  let n = 0, shake = 0, leaving = 0;
  const KP = king.userData.P, CP = cid.userData.P; CP.holdR = 1; CP.armR.rotation.x = -0.35;
  return {
    group: g, h: 14, w: 21,
    acts: [{ id: 'swear', en: ['Make the king swear', 'Again!', 'A third time!'], es: ['Que jure el rey', '¡Otra vez!', '¡Y una tercera!'], n: 3,
      run(i) {
        n = i + 1;
        r.tween(0, 0.45, (u) => { KP.armR.rotation.x = -1.35 * smooth(u); }).at(0.45, () => { shake = 0.5; ctx.s.clang(); sp.userData.emit(0, 2.6, 1, 16, 7); })
          .tween(1.1, 0.5, (u) => { KP.armR.rotation.x = -1.35 * (1 - smooth(u)); });
        if (n === 3) r.at(2, () => ctx.done('swear')).tween(2.2, 0.5, (u) => { KP.armR.rotation.z = 1.5 * u; }).at(2.6, () => { leaving = 1e-3; ctx.s.drum(); });
      } }],
    update(t, dt) {
      r.step(dt);
      shake = Math.max(0, shake - dt);
      bolt.position.y = 2.35 + Math.sin(t * 70) * shake * 0.25;
      lA.intensity = 50 + Math.sin(t * 9) * 10 + Math.sin(t * 23) * 8 - n * 9; lB.intensity = 50 + Math.sin(t * 8 + 2) * 12 - n * 9;
      KP.head.rotation.y = Math.sin(t * 0.8) * 0.25; CP.cape.rotation.x = 0.16 + Math.sin(t * 1.6) * 0.05;
      king.position.x = -3.6 + Math.sin(t * 40) * 0.02 * n;
      court.forEach((f, i) => { f.userData.P.head.rotation.y = Math.sin(t * 0.7 + i) * 0.4; });
      if (leaving) { leaving = Math.min(1, leaving + dt / 5); cid.rotation.y = lerp(-1.2, 0.5, smooth(leaving * 3)); cid.position.set(3.8 + leaving * 2, 0, 1 + leaving * 7); walk(cid, t * 7, leaving < 1 ? 0.5 : 0); }
      sp.userData.step(dt);
    },
  };
}

// ---- 2. Eight hundred years of building ------------------------------------------------
const YEARS = [[0, 1221], [0.42, 1260], [0.6, 1300], [0.63, 1442], [0.76, 1458], [0.8, 1482], [0.86, 1539], [0.9, 1540], [1, 1568]];
function yearAt(p) { for (let i = 1; i < YEARS.length; i++) if (p <= YEARS[i][0]) { const [a, y] = YEARS[i - 1], [b, z] = YEARS[i]; return Math.round(lerp(y, z, (p - a) / (b - a))); } return 1568; }
export function cathedralKits() {
  const k = new Kit({ allStuds: true });
  const S = STONE;
  // Nave and aisles, built from the apse (far end) towards the viewer.
  const zt = (z) => 0.02 + (1 - (z + 40) / 40) * 0 + ((z + 40) / 34) * 0.16;
  for (let z = -40; z < -6; z += 3) for (const s of [-1, 1]) {
    k.wall(s < 0 ? -9 : 8, 0, z, 3, 6, S, { axis: 'z', t: zt(z), dt: 0.012, unit: 2 });
    k.wall(s < 0 ? -5 : 4, 18, z, 3, 5, S, { axis: 'z', t: zt(z) + 0.1, dt: 0.012, unit: 2 });
    if (((z + 40) / 3) % 2 === 0) {
      k.b(s < 0 ? -10 : 9, 0, z + 1, 1, 24, 1, C.sand, { t: zt(z) + 0.06 });
      k.b(s < 0 ? -10 : 9, 24, z + 1, 1, 5, 1, C.cream, { k: 'spike', t: zt(z) + 0.09 });
      k.b(s < 0 ? -8.4 : 5.4, 23, z + 1.1, 3.6, 1.4, 0.8, C.sand, { tile: 1, rz: s * -0.5, t: zt(z) + 0.14 });
      k.b(s < 0 ? -5.06 : 4.96, 21, z + 0.7, 0.1, 9, 1.4, '#5b8fd0', { glass: 1, t: zt(z) + 0.17 });
      k.b(s < 0 ? -9.06 : 8.96, 5, z + 0.7, 0.1, 9, 1.4, '#c05b6a', { glass: 1, t: zt(z) + 0.1 });
    }
    k.b(s < 0 ? -8.5 : 5, 18, z, 3.5, 1, 3, C.orange, { tile: 1, t: zt(z) + 0.12 });
  }
  for (let z = -40; z < -6; z += 2) {
    k.b(-5, 33, z, 5, 5, 2, C.orange, { k: 'slope', ry: 0, t: zt(z) + 0.2, tile: 1 }).ry = -Math.PI / 2;
    const it = k.items.at(-1); it.w = 2; it.d = 5;
    k.b(0, 33, z, 5, 5, 2, C.orange, { k: 'slope', t: zt(z) + 0.2, tile: 1 }).ry = Math.PI / 2;
    const jt = k.items.at(-1); jt.w = 2; jt.d = 5;
  }
  // Transept.
  for (const s of [-1, 1]) {
    k.wall(s < 0 ? -15 : 9, 0, -27, 6, 12, S, { t: 0.2, dt: 0.012 }); k.wall(s < 0 ? -15 : 9, 0, -20, 6, 12, S, { t: 0.2, dt: 0.012 });
    k.wall(s < 0 ? -15 : 14, 0, -26, 6, 13, S, { axis: 'z', t: 0.21, dt: 0.012 });
    k.b(s < 0 ? -15 : 9, 36, -27, 6, 1, 8, C.orange, { tile: 1, t: 0.39 });
    for (const z of [-27, -20]) k.b(s < 0 ? -15.3 : 14.3, 36, z, 1, 8, 1, C.cream, { k: 'spike', t: 0.4 });
    k.b(s < 0 ? -15.1 : 15, 20, -24.5, 0.1, 9, 3, '#d9a520', { glass: 1, t: 0.4 });
  }
  // West front: two towers and the centre between them.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -11 : 4, win = (a, n, c) => { const m = a + n / 2; return (c >= 9 && c <= 13 || c >= 16 && c <= 20) && Math.abs(m - 3.5) < 1.7; };
    k.wall(x0, 0, 0, 7, 23, S, { t: 0.36, dt: 0.0095, unit: 2, skip: win }); k.wall(x0, 0, -6, 7, 23, S, { t: 0.36, dt: 0.0095, unit: 3, skip: win });
    k.wall(x0, 0, -5, 5, 23, S, { axis: 'z', t: 0.365, dt: 0.0095, unit: 3 }); k.wall(x0 + 6, 0, -5, 5, 23, S, { axis: 'z', t: 0.365, dt: 0.0095, unit: 3 });
    for (const [c, h] of [[9, 15], [16, 15]]) { k.b(x0 + 2, c * 3, -0.8, 3, h, 0.5, C.black, { tile: 1, t: 0.41 + c * 0.0095 }); k.b(x0 + 3.35, c * 3, -0.2, 0.3, h, 0.6, C.cream, { tile: 1, t: 0.42 + c * 0.0095 }); }
    for (const c of [8, 15, 22]) k.b(x0 - 0.3, c * 3 + 2, -6.3, 7.6, 1, 7.6, C.cream, { tile: 1, t: 0.36 + c * 0.0098 });
    for (const [dx, dz] of [[-.4, .4], [6.4, .4], [-.4, -6.4], [6.4, -6.4]]) {
      k.b(x0 + dx, 0, dz, 1, 66, 1, C.sand, { tile: 1, t: 0.575 });
      k.b(x0 + dx, 69, dz, 1, 9, 1, C.cream, { k: 'spike', t: 0.6 });
    }
    // Portal
    k.b(x0 + 1.5, 0, 0.9, 4, 14, 0.4, C.black, { tile: 1, t: 0.39 }); for (const q of [-1, 1]) k.b(x0 + 3.5 + q * 1.1 - 1.4, 15.5, 1, 2.8, 1.6, 0.7, C.cream, { tile: 1, rz: -q * 0.75, t: 0.4 });
    // Openwork spires
    const cx = x0 + 3.5, cz = -2.5;
    for (let L = 0; L < 12; L++) {
      const R = 3 * (1 - L / 12.6), t = 0.635 + L * 0.0095;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; k.b(cx + Math.cos(a) * R - 0.32, 70 + L * 4, cz + Math.sin(a) * R - 0.32, 0.64, 4, 0.64, L % 2 ? C.cream : C.tan, { k: 'cyl', t }); }
      if (L % 2 === 0) k.b(cx - R - 0.35, 69.4 + L * 4, cz - R - 0.35, R * 2 + 0.7, 0.9, R * 2 + 0.7, C.sand, { k: 'cyl', t });
    }
    k.b(cx - 0.5, 117, cz - 0.5, 1, 6, 1, C.cream, { k: 'spike', t: 0.755 }); k.b(cx - 0.7, 116, cz - 0.7, 1.4, 2, 1.4, C.tan, { k: 'cyl', t: 0.752 });
  }
  k.wall(-4, 0, 0, 8, 17, S, { t: 0.365, dt: 0.0095, unit: 2, skip: (a, n, c) => c < 7 && Math.abs(a + n / 2 - 4) < 2.2 });
  k.b(-2.4, 0, -0.5, 4.8, 20, 0.5, C.black, { tile: 1, t: 0.37 });
  for (const q of [-1, 1]) for (let i = 0; i < 2; i++) k.b(q * 1.5 - 1.9, 21 + i * 1.6, 0.9 - i * 0.2, 3.8 + i * 0.5, 1.6, 0.8, i ? C.cream : C.sand, { tile: 1, rz: -q * 0.8, t: 0.44 });
  // Rose window with its six-pointed star.
  k.b(-3.1, 27.5, 0.75, 6.2, 15.5, 0.35, C.cream, { k: 'cyl', t: 0.51 }).rx = Math.PI / 2; Object.assign(k.items.at(-1), { h: 0.5, d: 6.2 });
  k.b(-2.6, 28.8, 0.9, 5.2, 13, 0.4, '#24448c', { k: 'cyl', t: 0.515 }).rx = Math.PI / 2; Object.assign(k.items.at(-1), { h: 0.52, d: 5.2 });
  for (let i = 0; i < 6; i++) k.b(-2.2 + (i < 3 ? 0 : 0) + Math.cos(i * 2.094 + (i < 3 ? 1.571 : -1.571) + Math.PI) * 1.12, 34.9, 1.35, 4.2, 0.9, 0.2, i < 3 ? C.yellow : C.gold, { tile: 1, t: 0.52 + i * 0.003, rz: i * 2.094 });
  for (let i = 0; i < 6; i++) { const it = k.items[k.items.length - 6 + i], a = i * 2.094 + (i < 3 ? 1.571 : -1.571); it.x = Math.cos(a) * 1.1; it.y = 35.3 * PL + Math.sin(a) * 1.1; it.rz = a + Math.PI / 2; }
  // Gallery of kings, balustrade and Virgin.
  k.b(-4, 51, -0.2, 8, 1, 1.6, C.cream, { tile: 1, t: 0.55 });
  for (let i = 0; i < 8; i++) { const x = -3.8 + i; k.b(x, 52, 0.4, 0.55, 4.5, 0.55, [C.gray, C.sand][i % 2], { k: 'cyl', t: 0.56 + i * 0.002 }); k.b(x + 0.03, 56.5, 0.43, 0.5, 1.25, 0.5, C.cream, { k: 'ball', t: 0.565 + i * 0.002 }); k.b(x + 0.06, 57.7, 0.46, 0.42, 0.7, 0.42, C.yellow, { k: 'cyl', t: 0.57 + i * 0.002 }); k.b(x + 0.62, 52, 0.5, 0.26, 8, 0.4, C.cream, { tile: 1, t: 0.56 }); }
  k.b(-4, 60, -0.2, 8, 1.4, 1.4, C.cream, { tile: 1, t: 0.58 });
  // Constable's chapel at the far end.
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, x = Math.cos(a) * 4.6, z = -45 + Math.sin(a) * 4.6; for (let c = 0; c < 9; c++) k.b(x - 1.7, c * 3, z - 0.5, 3.4, 3, 1, S[(i + c) % 4], { ry: -a + Math.PI / 2, t: 0.77 + c * 0.005 }); k.b(x - 0.5, 27, z - 0.5, 1, 12, 1, C.cream, { k: 'spike', t: 0.825 }); }
  k.b(-4.5, 27, -49.5, 9, 6, 9, C.orange, { k: 'cone', t: 0.828 });

  // The first lantern tower (which falls) and the one that replaced it.
  const L1 = new Kit({ allStuds: true });
  L1.wall(-4, 33, -28, 8, 8, S, { t: 0.79, dt: 0.006 }); L1.wall(-4, 33, -21, 8, 8, S, { t: 0.79, dt: 0.006 });
  L1.wall(-4, 33, -27, 6, 8, S, { axis: 'z', t: 0.79, dt: 0.006 }); L1.wall(3, 33, -27, 6, 8, S, { axis: 'z', t: 0.79, dt: 0.006 });
  for (const x of [-4, 3]) for (const z of [-28, -21]) L1.b(x, 57, z, 1, 10, 1, C.cream, { k: 'spike', t: 0.84 });
  L1.b(-3.5, 57, -27.5, 7, 7, 7, C.orange, { k: 'cone', t: 0.842 });
  const L2 = new Kit({ allStuds: true });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.39, x = Math.cos(a) * 4.3, z = -24 + Math.sin(a) * 4.3;
    for (let c = 0; c < 10; c++) if (c < 3 || c > 6 || true) L2.b(x - 1.6, 33 + c * 3, z - 0.45, 3.2, 3, 0.9, c > 2 && c < 7 ? C.cream : S[(i + c) % 4], { ry: -a + Math.PI / 2, t: 0.905 + c * 0.006 });
    L2.b(x * 1.12 - 0.5, 42, z + Math.sin(a) * 0.5 - 0.45, 1.1, 12, 0.3, '#6b9bd8', { glass: 1, ry: -a + Math.PI / 2, t: 0.95 });
    const q = a + Math.PI / 8, px = Math.cos(q) * 5, pz = -24 + Math.sin(q) * 5;
    L2.b(px - 0.5, 33, pz - 0.5, 1, 34, 1, C.sand, { k: 'cyl', t: 0.94 }); L2.b(px - 0.55, 67, pz - 0.55, 1.1, 14, 1.1, C.cream, { k: 'spike', t: 0.97 + i * 0.002 });
  }
  L2.b(-3.6, 63, -27.6, 7.2, 4, 7.2, C.cream, { k: 'cyl', t: 0.965 });
  for (const [x, z] of [[-6, -30], [5, -30], [-6, -19], [5, -19]]) { L2.b(x, 24, z, 1.4, 36, 1.4, C.tan, { k: 'cyl', t: 0.935 }); L2.b(x - 0.1, 60, z - 0.1, 1.6, 12, 1.6, C.cream, { k: 'spike', t: 0.985 }); }
  return { k, L1, L2 };
}
function cathedral(ctx) {
  const g = new THREE.Group(), inner = new THREE.Group(), { k, L1, L2 } = cathedralKits();
  inner.position.z = 18; g.add(inner);
  const old = new Kit(); // the smaller church that stood here first
  old.wall(-3, 0, -30, 6, 5, ROUGH); old.wall(-3, 0, -20, 6, 5, ROUGH, { skip: (a, n, c) => c < 3 && Math.abs(a + n / 2 - 3) < 1 }); old.wall(-3, 0, -29, 9, 5, ROUGH, { axis: 'z' }); old.wall(2, 0, -29, 9, 5, ROUGH, { axis: 'z' });
  old.b(-3.4, 15, -30.4, 6.8, 6, 11, C.brown, { k: 'slope' }); old.b(-1, 15, -20.8, 2, 14, 2, C.gray);
  inner.add(k.build(), L1.build(), L2.build(), old.build());
  g.add(base(40, 72, C.dark, -20, -34));
  const text = plaque('PULCHRA · ES · ET · DECORA', { h: 1, bg: null, fg: '#3a1a08', font: "700 64px 'Grenze Gotisch', serif" }); text.position.set(0, 24.35, 1.32); text.scale.setScalar(7.6 / text.userData.w);
  const year = plaque('1221', { h: 5, bg: C.wine }); year.position.set(0, 5, 26);
  const dust = sparks(160, '#d9cbb0', 1.6), masons = [0, 1, 2, 3].map((i) => { const f = folk({ torso: [C.red, C.blue, C.green, C.yellow][i], hat: i % 2 ? 'cap' : 'hair' }); f.scale.setScalar(0.75); g.add(f); return f; });
  inner.add(text, dust); g.add(year);
  let p = 0, play = false, shown = -1, wall = 0, fell = false, falling = 0, lastTick = 0;
  const set = (np, scrub) => {
    if (Math.abs(np - shown) < 0.0004) return; const fwd = np > shown; shown = np;
    k.progress(np, { span: 0.02, drop: 9 });
    old.progress(np < 0.02 ? 1 : 0, { span: 0.5 });
    if (!falling) { for (const it of L1.items) { it.v = null; it.rot.identity(); it.t0 ??= it.t; it.t = np >= 0.862 ? 9 : it.t0; } L1.progress(np, { span: 0.02 }); }
    L2.progress(np, { span: 0.02 });
    text.visible = np > 0.59;
    const y = yearAt(np); if (y !== wall) { wall = y; year.material.map.dispose(); const n = plaque(String(y), { h: 5, bg: C.wine }); year.geometry.dispose(); year.geometry = n.geometry; year.material = n.material; ctx.year?.(y); }
    if (fwd && !scrub && performance.now() - lastTick > 70) { lastTick = performance.now(); ctx.s.click(); }
  };
  set(0);
  return {
    group: g, h: 50, w: 50, view: [0.34, 0.14], scrub: { get: () => p, set: (v) => { play = false; falling = 0; fell = v > 0.862; p = v; set(v, true); } },
    acts: [{ id: 'build', en: ['Build it'], es: ['Constrúyela'], n: 1, again: 1, run() { if (p >= 1) { p = 0; fell = false; } play = true; ctx.s.tune('build'); } }],
    update(t, dt) {
      if (play && !falling) {
        p = Math.min(1, p + dt / 26);
        if (p >= 0.862 && !fell) { p = 0.862; fell = true; falling = 3; L1.burst([0, 16, -24], 9); ctx.s.boom(0.7); dust.userData.emit(0, 18, -24, 150, 11, 0.8); ctx.cap({ en: '1539. One March night the lantern tower collapses.', es: '1539. Una noche de marzo se hunde el cimborrio.' }); }
        if (p >= 1) { play = false; ctx.done('build'); ctx.s.bell(); ctx.cap({ en: '1568. A new lantern, and the skyline you know.', es: '1568. Cimborrio nuevo y la silueta que conoces.' }); }
      }
      if (falling) { falling -= dt; L1.step(dt); if (falling <= 0) { falling = 0; for (const it of L1.items) it.show = 0; L1.flush(); } }
      set(p); dust.userData.step(dt, 2);
      masons.forEach((f, i) => { const a = t * 0.25 + i * 1.6, x = Math.sin(a) * 15; f.position.set(x, 0, 21 + (i % 2) * 2.4); f.rotation.y = Math.cos(a) > 0 ? 1.57 : -1.57; walk(f, t * 6 + i, 0.5); });
    },
  };
}

// ---- 3. Every door shut ----------------------------------------------------------------
function doors(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit(), wins = [], leaves = [];
  g.add(base(30, 20, C.black, -15, -11));
  [[-13, C.cream, C.wine, 8], [-4, C.tan, C.orange, 10], [5, C.sand, C.brown, 8]].forEach(([x, col, roof, H], i) => {
    k.wall(x, 0, -6, 8, H, [col, col, C.sand], { skip: (a, n, c) => c < 5 && Math.abs(a + n / 2 - 4) < 1.4 });
    k.wall(x, 0, -10, 8, H, col); k.wall(x, 0, -9, 3, H, col, { axis: 'z' }); k.wall(x + 7, 0, -9, 3, H, col, { axis: 'z' });
    k.b(x - 0.4, H * 3, -10.4, 8.8, 7, 6, roof, { k: 'slope' });
    for (const c of [0, 6.9]) k.b(x + c, 0, -4.98, 0.9, H * 3, 0.3, C.brown, { tile: 1 });
    k.b(x, 15.5, -4.98, 8, 1.2, 0.3, C.brown, { tile: 1 });
    k.b(x + 2.6, 0, -5.8, 2.8, 15, 0.3, '#ffcf6b', { glow: 1 });
    for (const wx of [1.2, 5]) { const w = part('box', 1.6, 1.7, 0.2, '#ffcf6b', x + wx + 0.8, H * 1.2 - 2.3, -4.85); w.material = new THREE.MeshBasicMaterial({ color: '#ffcf6b' }); wins.push(w); g.add(w); }
    const d = pin(x + 2.6, 0, -5, part('box', 2.8, 5.9, 0.3, C.brown, 1.4, 2.95, 0), part('ball', 0.35, 0.35, 0.35, C.gold, 2.4, 3, 0.25), part('box', 2.8, 0.3, 0.36, C.black, 1.4, 1.2, 0), part('box', 2.8, 0.3, 0.36, C.black, 1.4, 4.7, 0));
    d.rotation.y = -1.5; leaves.push(d); g.add(d);
  });
  g.add(k.build());
  const h = horse(C.white, C.red), cid = rider({ torso: C.gray, legs: C.dark, hat: 'helmet', cape: C.wine, beard: C.black }); h.userData.P.body.add(cid); h.position.set(-20, 0, 2.5); h.rotation.y = Math.PI / 2;
  const men = [0, 1].map((i) => { const m = folk({ torso: [C.blue, C.green][i], hat: 'helmet', beard: C.brown }); m.position.set(-25 - i * 3, 0, 3 - i); m.rotation.y = 1.57; const pole = part('cyl', 0.16, 7, 0.16, C.brown, 0, 1.6, 0.2), fl = part('box', 0.1, 1.2, 1.8, C.red, 0, 4.4, -0.8); m.userData.P.armR.add(pole, fl); m.userData.P.holdR = 1; return m; });
  const girl = folk({ torso: C.azure, hat: 'hair', girl: 1 }); girl.position.set(0, 0, -7.2); girl.visible = false;
  const moon = lamp('#9db8ff', 90, 60, 8, 20, 12), glow = lamp('#ffb45a', 70, 16, 0, 4, -2);
  g.add(h, ...men, girl, moon, glow);
  let ride = 0, knocks = 0, out = 0, dark = 0; const cap = cid.userData.P.cape;
  return {
    group: g, h: 16, w: 27,
    acts: [{ id: 'knock', en: ['Knock', 'Knock harder', 'Kick the door'], es: ['Llamar', 'Llamar más fuerte', 'Patear la puerta'], n: 3,
      run(i) {
        ctx.s.knock(2 + i);
        const j = [0, 2, 1][i];
        r.tween(0.5, 0.35, (u) => { leaves[j].rotation.y = -1.5 * (1 - u); }, () => ctx.s.boom(0.25))
          .at(1.1, () => { wins[j * 2].material.color.set('#1b1b22'); }).at(1.4, () => { wins[j * 2 + 1].material.color.set('#1b1b22'); dark++; ctx.s.click(); });
        if (i === 2) r.at(2.6, () => { girl.visible = true; ctx.s.tune('girl'); }).tween(2.6, 0.6, (u) => { leaves[1].rotation.y = -1.5 * u; }).tween(2.8, 2.2, (u) => { out = u; })
          .at(4.4, () => ctx.cap({ en: '"We dare not open to you, for anything in the world. Go, and may God help you."', es: '«No nos atreveríamos a abriros por nada del mundo. Seguid, y que Dios os valga».' })).at(6, () => ctx.done('knock'));
      } }],
    update(t, dt) {
      r.step(dt);
      ride = Math.min(1, ride + dt / 4.5); const e = smooth(ride);
      h.position.x = lerp(-20, 6.4, e); gallop(h, ride < 1 ? t * 7 : 0); if (ride >= 1) h.userData.P.neck.rotation.x = 0.28 + Math.sin(t * 1.3) * 0.08;
      if (ride >= 1) h.rotation.y = lerp(h.rotation.y, -2.2, dt * 2);
      men.forEach((m, i) => { m.position.x = lerp(-25 - i * 3, -6.5 - i * 3.2, e); walk(m, t * 8, ride < 1 ? 0.6 : 0); });
      cap.rotation.x = 0.2 + Math.sin(t * 2.2) * 0.1 + (ride < 1 ? 0.5 : 0);
      glow.intensity = Math.max(6, 70 - dark * 20) + (out ? 30 * out : 0);
      girl.position.z = lerp(-7.2, -2.2, smooth(out)); girl.position.y = Math.abs(Math.sin(out * 14)) * 0.15 * (out < 1 ? 1 : 0); if (out >= 1) girl.userData.P.armR.rotation.x = -0.5 + Math.sin(t * 2) * 0.2;
    },
  };
}

// ---- 4. The castle that blew itself up ---------------------------------------------------
function blast(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit(), hill = new Kit();
  for (let i = 0; i < 4; i++) { const w = 30 - i * 3; for (let x = 0; x < w; x += 6) for (let z = 0; z < w - 4; z += 6) hill.b(-w / 2 + x, i * 3 - 1, -w / 2 + 1 + z, Math.min(6, w - x), 3, Math.min(6, w - 4 - z), [C.green, '#2f6b2f', '#4d7d35', C.green][(x + z + i) / 1 % 4 | 0]); }
  const Y = 11;
  k.ground = (x, z) => { for (let i = 3; i >= 0; i--) { const w = 30 - i * 3; if (Math.abs(x) < w / 2 && z > -w / 2 + 1 && z < w / 2 - 3) return (i * 3 + 2) * PL; } return 0; };
  const tower = (x, z, w, H, col) => {
    k.wall(x, Y, z, w, H, col); k.wall(x, Y, z + w - 1, w, H, col, { skip: (a, n, c) => c > 3 && c < 6 && Math.abs(a + n / 2 - w / 2) < 0.9 }); k.wall(x, Y, z + 1, w - 2, H, col, { axis: 'z' }); k.wall(x + w - 1, Y, z + 1, w - 2, H, col, { axis: 'z' });
    for (let i = 0; i < w; i += 2) for (const zz of [z, z + w - 1]) k.b(x + i, Y + H * 3, zz, 1, 3, 1, col[0]);
    k.b(x, Y + H * 3 - 1, z, w, 1, w, C.dark, { tile: 1 });
  };
  tower(-3.5, -4, 7, 11, ROUGH); tower(-10, -8, 4, 7, STONE); tower(6, -8, 4, 7, STONE); tower(-10, 4, 4, 7, STONE); tower(6, 4, 4, 7, STONE);
  k.wall(-6, Y, 6, 12, 4, ROUGH, { skip: (a, n, c) => c < 3 && Math.abs(a + n / 2 - 6) < 1.4 }); k.wall(-6, Y, -7, 12, 4, ROUGH); k.wall(-9, Y, -4, 8, 4, ROUGH, { axis: 'z' }); k.wall(8, Y, -4, 8, 4, ROUGH, { axis: 'z' });
  const pole = part('cyl', 0.18, 5, 0.18, C.brown, 0, Y * PL + 15.5, 0), flag = pin(0, Y * PL + 16.8, 0, part('box', 1, 1.8, 0.1, C.blue, 0.6), part('box', 1, 1.8, 0.1, C.white, 1.6), part('box', 1, 1.8, 0.1, C.red, 2.6));
  // A cathedral window standing in the valley below.
  const glass = new Kit(), cols = [C.red, C.blue, C.yellow, C.green, '#7b3fa0', C.azure];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (y < 5 || Math.abs(x - 2) < 7 - y) glass.b(9 + x, 2 + y * 2.5, 14, 0.94, 2.4, 0.3, cols[(x * 2 + y * 5) % 6], { glow: 1 });
  const frame = new Kit(); for (const x of [8, 14]) frame.b(x, 0, 13.6, 1, 16, 1, C.tan); for (const s of [-1, 1]) frame.b(11.5 + s * 1.7 - 2, 18, 13.7, 4, 2, 0.9, C.cream, { tile: 1, rz: -s * 0.72 });
  const soldiers = [0, 1, 2].map((i) => { const f = folk({ torso: C.blue, legs: C.white, hat: 'bicorne' }); f.position.set(-5 + i * 2.6, Y * PL * 0 + 0, 14.2); f.rotation.y = Math.PI; return f; });
  const spark = lamp('#ffd257', 0, 14, 0, 2, 13), sp = sparks(260, '#ffb52e', 0.9), dust = sparks(160, '#b9ab93', 2.4), fl = lamp('#ff9a3c', 0, 80, 0, 10, 4);
  g.add(base(36, 36, C.dark, -18, -18), hill.build(), k.build(), pole, flag, glass.build(), frame.build(), ...soldiers, spark, sp, dust, fl);
  let fuse = 0, moving = false, mend = 0, blown = false, run = 0;
  const path = (u) => V(lerp(-2.4, 0, u) + Math.sin(u * 12) * 0.8, lerp(0.3, Y * PL + 0.5, smooth((u - 0.25) / 0.6)), lerp(13.4, 4, u));
  return {
    group: g, h: 22, w: 33,
    acts: [{ id: 'fuse', en: ['Light the fuse'], es: ['Enciende la mecha'], n: 1, run() { fuse = 1e-3; run = 1; ctx.s.hiss(3); } },
      { id: 'mend', en: ['Put it back together'], es: ['Vuelve a montarlo'], n: 1, after: 'fuse', loop: 'fuse', run() { mend = 1e-3; moving = false; ctx.s.tune('build'); } }],
    update(t, dt) {
      r.step(dt); flag.rotation.y = Math.sin(t * 2) * 0.25;
      soldiers.forEach((f, i) => { if (run) { f.rotation.y = lerp(f.rotation.y, 0.2, dt * 5); f.position.z = Math.min(17, f.position.z + dt * 1.4); walk(f, t * 12 + i, f.position.z < 17 ? 0.9 : 0); } });
      if (fuse) {
        fuse += dt / 3.2; const p = path(Math.min(1, fuse)); spark.position.copy(p); spark.intensity = 30 + Math.random() * 40; sp.userData.emit(p.x, p.y, p.z, 2, 4);
        if (fuse >= 1) {
          fuse = 0; spark.intensity = 0; blown = moving = true; pole.visible = flag.visible = false;
          k.burst([0, Y * PL, 0], 24); glass.burst([11.5, 2, 8], 7, undefined, 0.6); ctx.s.boom(1); ctx.buzz([200, 60, 400]); r.at(0.5, () => ctx.s.glass());
          sp.userData.emit(0, 8, 0, 240, 34); dust.userData.emit(0, 6, 2, 150, 16, 0.9); fl.intensity = 900; r.at(4.5, () => ctx.done('fuse'));
        }
      }
      fl.base *= 0.9;
      if (moving) { const a = k.step(dt), b = glass.step(dt); if (!a && !b) moving = false; }
      if (mend) { mend += dt / 4; k.mend(Math.min(1, mend)); glass.mend(Math.min(1, mend)); if (mend >= 1) { mend = 0; run = 0; blown = false; pole.visible = flag.visible = true; soldiers.forEach((f) => { f.position.z = 14.2; f.rotation.y = Math.PI; }); } }
      sp.userData.step(dt, 14); dust.userData.step(dt, 1.5);
    },
  };
}

// ---- 5. The horseshoe gate ----------------------------------------------------------------
function gate(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit(), brick = ['#a8522f', '#b8623a', C.tan];
  for (const s of [-1, 1]) {
    const x = s < 0 ? -13 : 7;
    k.wall(x, 0, 1, 6, 14, [C.tan, C.sand, C.gray], { t: 0, dt: 0.035 }); k.wall(x, 0, -5, 6, 14, C.sand, { t: 0, dt: 0.035 }); k.wall(x, 0, -4, 5, 14, C.tan, { axis: 'z', t: 0, dt: 0.035 }); k.wall(x + 5, 0, -4, 5, 14, C.tan, { axis: 'z', t: 0, dt: 0.035 });
    for (const c of [4, 9]) k.b(x - 0.1, c * 3, 1.1, 6.2, 1, 1.1, '#a8522f', { tile: 1, t: c * 0.035 });
    for (let i = 0; i < 6; i += 2) for (const z of [-5, 1]) k.b(x + i, 42, z, 1, 4, 1, C.tan, { t: 0.55 });
    k.wall(s < 0 ? -19 : 13, 0, -2, 6, 7, ROUGH, { t: 0.1, dt: 0.03 });
  }
  const R = 4, cy = 7.4;
  k.wall(-7, 0, 0, 14, 14, brick, { t: 0.05, dt: 0.035, unit: 2, skip: (a, n, c) => { const x = -7 + a + n / 2, y = c * 1.2 + 0.6; return y < cy ? Math.abs(x) < 5 - (y > 3.4 ? 0 : 0.6) : Math.hypot(x, y - cy) < R + 1.4; } });
  const V0 = -0.62, N = 17; let key;
  for (let i = 0; i < N; i++) {
    const a = V0 + (i + 0.5) / N * (Math.PI - 2 * V0), rr = R + 0.85, x = Math.cos(a) * rr, y = cy + Math.sin(a) * rr, mid = i === (N - 1) / 2;
    const it = k.b(x - 0.5, 0, 0.1, 1.72, 4.6, 1.5, mid ? C.yellow : i % 2 ? '#a8522f' : C.cream, { tile: 1, rz: a - Math.PI / 2, t: mid ? 2 : 0.62 + Math.min(i, N - 1 - i) * 0.035, from: [Math.cos(a) * 9, Math.sin(a) * 9 + 3, 5] });
    Object.assign(it, { x, y, w: (Math.PI - 2 * V0) * rr / N, h: 1.7 }); if (mid) key = it;
  }
  g.add(base(42, 20, C.dark, -21, -9), k.build());
  const guards = [C.green, C.red].map((c, i) => { const f = folk({ torso: c, legs: C.white, hat: 'turban', beard: C.black }); f.position.set(i ? 5.6 : -5.6, 0, 4.4); return f; });
  const cid = folk({ torso: C.gray, hat: 'helmet', cape: C.wine, beard: C.black }); cid.position.set(0, 0, -7); cid.visible = false;
  const l = lamp('#ffb45a', 0, 26, 0, 7, -3), names = [['سيدي', "700 84px 'Noto Naskh Arabic', serif"], ['sīdī', 0], ['mio Çid', "600 80px 'Grenze Gotisch', serif"], ['El Cid', "700 88px 'Grenze Gotisch', serif"]].map(([s, font]) => { const p = plaque(s, { h: 3.4, bg: C.wine, fg: '#fff', ...(font ? { font } : {}) }); p.position.set(0, 21, 2); p.visible = false; return p; });
  const sp = sparks(60, '#ffd257', 0.4);
  g.add(...guards, cid, l, ...names, sp);
  let p = 0, set = 0, out = 0;
  return {
    group: g, h: 23, w: 27,
    acts: [{ id: 'key', en: ['Drop in the keystone'], es: ['Coloca la clave'], n: 1, run() {
      set = 1; r.tween(0, 0.7, (u) => { key.show = 1; const e = 1 - u * u; key.off.set(0, 8 * e, 3 * e); k.flush(); }, () => { ctx.s.clang(); ctx.buzz(80); sp.userData.emit(0, cy + R + 1, 1.5, 40, 9); });
      r.at(1, () => { cid.visible = true; ctx.s.drum(); }).tween(1, 3, (u) => { out = u; });
      names.forEach((n, i) => r.at(1.8 + i * 1.7, () => { names.forEach((m) => { m.visible = m === n; }); ctx.s.click(); }).tween(1.8 + i * 1.7, 0.4, (u) => { n.scale.setScalar(0.4 + 0.6 * smooth(u)); }));
      r.at(8.6, () => ctx.done('key'));
    } }],
    update(t, dt) {
      if (p < 1.4) { p += dt / 5; k.progress(p, { span: 0.12, drop: 6, only: (it) => it !== key }); if (Math.random() < 0.3) ctx.s.click(); if (!set) { key.show = 1; key.off.set(0, 6 + Math.sin(t * 3) * 0.4, 1); } k.flush(); }
      else if (!set) { key.show = 1; key.off.set(0, 6 + Math.sin(t * 3) * 0.4, 1); k.flush(); }
      r.step(dt); l.intensity = set ? 120 : 20; cid.position.z = lerp(-7, 4.6, smooth(out)); walk(cid, t * 7, out > 0 && out < 1 ? 0.6 : 0);
      guards.forEach((f, i) => { f.userData.P.head.rotation.y = Math.sin(t * 0.7 + i * 2) * 0.4; if (out >= 1) f.userData.P.armR.rotation.x = -2.5 + Math.sin(t * 5 + i) * 0.25; });
      sp.userData.step(dt);
    },
  };
}

// ---- 6. The cord, the admiral and the family secret ---------------------------------------
function cord(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit(), W = [C.tan, C.cream, C.sand, C.tan];
  k.wall(-13, 0, -3, 26, 15, W, { skip: (a, n, c) => c < 7 && Math.abs(-13 + a + n / 2) < 3.2 });
  for (const x of [-15, 12]) { for (let c = 0; c < 18; c++) k.b(x, c * 3, -4, 3, 3, 3, W[c % 4]); for (const d of [0, 2]) k.b(x + d, 54, -4, 1, 5, 1, C.cream, { k: 'spike' }); }
  k.b(-4.2, 21, -2.4, 8.4, 4, 1.2, C.cream, { tile: 1 }); k.b(-3.2, 0, -5, 6.4, 22, 0.4, '#ffcf6b', { glow: 1 });
  for (const [x, c, c2] of [[-3, C.red, C.yellow], [1.2, C.green, C.white]]) { k.b(x, 28, -1.95, 1.9, 6, 0.4, c, { tile: 1 }); k.b(x + 0.45, 30, -1.8, 1, 2.4, 0.4, c2, { tile: 1 }); }
  for (const x of [-10.5, 8]) { k.b(x, 27, -2.2, 2.4, 9, 0.3, C.black, { tile: 1 }); k.b(x + 1.05, 27, -2, 0.3, 9, 0.3, C.cream, { tile: 1 }); }
  const sea = new Kit(); for (let x = -16; x < 16; x += 2) for (let z = 2; z < 14; z += 2) sea.b(x, 0, z, 2, 1.5, 2, (x + z) % 4 ? C.blue : '#2f74c4');
  g.add(base(34, 20, C.dark, -17, -6), k.build(), sea.build());
  const dl = pin(-3.2, 0, -2.4, part('box', 3.2, 8.2, 0.35, C.brown, 1.6, 4.1, 0)), dr = pin(3.2, 0, -2.4, part('box', 3.2, 8.2, 0.35, C.brown, -1.6, 4.1, 0));
  for (const d of [dl, dr]) for (let i = 0; i < 6; i++) d.add(part('ball', 0.3, 0.3, 0.3, C.gold, (d === dl ? 1 : -1) * (0.8 + i % 2 * 1.5), 1.6 + (i >> 1) * 2.4, 0.2));
  const pts = [[-6.4, 1.2], [-6.4, 5], [-6.4, 10], [-6.2, 14.6], [-3, 15.2], [0, 15.2], [3, 15.2], [6.2, 14.6], [6.4, 10], [6.4, 5], [6.4, 1.2]].map(([x, y]) => V(x, y, -1.7));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15), cg = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: C.cream, roughness: 0.6, emissive: '#d9a520', emissiveIntensity: 0 });
  for (const o of [0, Math.PI]) { const tw = new THREE.Curve(); tw.getPoint = (u, v = V()) => { curve.getPoint(u, v); v.x += Math.cos(u * 150 + o) * 0.22; v.z += Math.sin(u * 150 + o) * 0.22; return v; }; cg.add(new THREE.Mesh(new THREE.TubeGeometry(tw, 260, 0.24, 6), cm)); }
  for (const u of [0.02, 0.27, 0.5, 0.73, 0.98]) { const p = curve.getPoint(u), b = part('ball', 1.15, 1.15, 0.9, C.cream, p.x, p.y, p.z + 0.1); b.material = cm; cg.add(b); }
  // Caravel
  const ship = new THREE.Group(), hull = new Kit();
  [[-4, 8, 1.8], [-4.6, 9.6, 2.6], [-5, 10.6, 3]].forEach(([x, w, d], i) => hull.b(x, i * 3, -d / 2, w, 3, d, i === 1 ? C.yellow : C.brown, { tile: i < 2 }));
  hull.b(-5, 9, -1.5, 3, 4, 3, C.brown); hull.b(4.2, 9, -1, 1.6, 3, 2, C.brown);
  ship.add(hull.build(), part('cyl', 0.28, 9, 0.28, C.brown, 0.4, 7.6, 0), part('cyl', 0.24, 6.5, 0.24, C.brown, -3.4, 7.6, 0));
  const sail = part('box', 4.6, 4.4, 0.16, C.white, 0.4, 8.4, 0.35); ship.add(sail, part('box', 0.7, 3.4, 0.2, C.red, 0.4, 8.4, 0.38), part('box', 3.2, 0.7, 0.2, C.red, 0.4, 8.6, 0.38), part('box', 2.2, 2.6, 0.14, C.white, -3.4, 8.6, 0.3));
  const col = folk({ torso: C.wine, legs: C.black, hat: 'cap', cape: C.black }); col.scale.setScalar(0.72); col.position.set(3, 3.7, 0); ship.add(col); ship.position.set(-26, 0.4, 8);
  const birds = [C.red, C.green, C.yellow, C.azure].map((c, i) => { const b = pin(0, 0, 0, part('box', 0.5, 0.6, 1.1, c), part('ball', 0.55, 0.55, 0.55, c, 0, 0.35, 0.6), part('spike', 0.2, 0.4, 0.2, C.black, 0, 0.3, 1)); const wl = pin(-0.25, 0.15, 0, part('box', 1.2, 0.12, 0.7, C.blue, -0.6)), wr = pin(0.25, 0.15, 0, part('box', 1.2, 0.12, 0.7, C.blue, 0.6)); b.add(wl, wr); b.userData = { wl, wr, o: i * 1.57 }; b.visible = false; return b; });
  const chain = ['El Cid', 'Cristina', 'García, rey de Navarra', 'Blanca', 'Alfonso VIII', 'Berenguela', 'Fernando III', '· · ·', 'Isabel & Fernando'].map((s, i) => { const p = plaque(s, { h: 1.75, bg: i === 0 || i === 8 ? C.red : '#1e5aa8', font: "700 66px 'Alegreya Sans', sans-serif" }); p.position.set((i % 2 ? 1 : -1) * 1.1, 2.2 + i * 2.15, 0.6); p.visible = false; return p; });
  g.add(dl, dr, cg, ship, ...birds, ...chain, lamp('#ffb45a', 60, 24, 0, 8, 3));
  let sailU = 0, open = 0;
  return {
    group: g, h: 22, w: 25,
    acts: [{ id: 'ship', en: ['Let the admiral in'], es: ['Deja pasar al almirante'], n: 1, run() { ctx.s.tune('sea'); r.tween(0, 5, (u) => { sailU = u; }).tween(3.4, 1.4, (u) => { open = smooth(u); }).at(5, () => { birds.forEach((b) => { b.visible = true; }); ctx.s.squawk(); }).at(7.5, () => ctx.done('ship')); } },
      { id: 'pull', en: ['Pull the cord'], es: ['Tira del cordón'], n: 1, after: 'ship', run() { r.tween(0, 1, (u) => { cm.emissiveIntensity = u * 0.7; ship.position.z = lerp(8, 12, u); ship.position.x = lerp(1, -14, u); }); chain.forEach((c, i) => r.at(0.6 + i * 0.75, () => { c.visible = true; ctx.s.pluck(i); }).tween(0.6 + i * 0.75, 0.35, (u) => { c.scale.setScalar(0.3 + 0.7 * smooth(u)); })); r.at(8, () => ctx.done('pull')); } }],
    update(t, dt) {
      r.step(dt);
      if (sailU < 1 || ship.position.x > 0) { if (chain[0].visible === false) ship.position.x = lerp(-26, 1, smooth(sailU)); }
      ship.rotation.z = Math.sin(t * 1.4) * 0.035; ship.position.y = 0.4 + Math.sin(t * 1.9) * 0.18; col.userData.P.armR.rotation.x = -2.2 + Math.sin(t * 4) * 0.3;
      dl.rotation.y = -1.7 * open; dr.rotation.y = 1.7 * open;
      sea.items.forEach((it) => { it.off.y = Math.sin(t * 2 + it.x * 0.5 + it.z * 0.7) * 0.18; }); sea.flush();
      birds.forEach((b) => { const a = t * 0.9 + b.userData.o; b.position.set(Math.sin(a) * 9, 13 + Math.sin(a * 2.3) * 2.2, 4 + Math.cos(a) * 5); b.rotation.y = a + Math.PI / 2; const f = Math.sin(t * 16 + b.userData.o) * 0.8; b.userData.wl.rotation.z = -f; b.userData.wr.rotation.z = f; });
    },
  };
}

// ---- 7. The last ride (all around you) -----------------------------------------------------
function ride(ctx) {
  const g = new THREE.Group(), K = 0.42, R = 6.2;
  const h = horse(C.white, C.red), cid = rider({ torso: C.steel, legs: C.dark, hat: 'helmet', cape: C.red, beard: C.white, prop: 'sword' }); h.userData.P.body.add(cid); 
  const H = new THREE.Group(); H.add(h); H.scale.setScalar(K); g.add(H);
  const stat = [], ped = new Kit(); const outfits = [{ girl: 0, hat: 'veil', torso: C.cream }, { hat: 'helmet' }, { hat: 'helmet', beard: 1 }, { hat: 'cap', beard: 1 }, { hat: 'turban', beard: 1 }, { hat: 'cap' }, { hat: 'hair', beard: 1 }, { hat: 'helmet', beard: 1 }];
  outfits.forEach((o, i) => { const a = -0.98 + i * 0.28, f = folk({ torso: C.cream, legs: C.tan, arms: C.cream, hat: o.hat, beard: o.beard ? C.sand : 0, cape: C.sand }), s = new THREE.Group(); f.position.y = 2.4; s.add(part('box', 2.6, 2, 2.6, C.gray, 0, 1, 0), part('box', 3, 0.4, 3, C.steel, 0, 2.2, 0), f); s.position.set(Math.sin(a) * 10.5, -8, -Math.cos(a) * 10.5); s.rotation.y = -a; s.scale.setScalar(K); stat.push(s); g.add(s);
    if (i === 0) for (const q of [-1, 1]) { const d = pin(q * 1.5, 7.4, 1, part('box', 0.4, 0.45, 0.9, C.white), part('ball', 0.4, 0.4, 0.4, C.white, 0, 0.3, 0.4), part('box', 1.4, 0.1, 0.5, C.white, 0, 0.2, 0)); s.add(d); } });
  const trail = sparks(180, '#ffe9a8', 0.16), light = lamp('#ffe2a0', 3, 14, 0, 3, 0); g.add(trail, light);
  let a = 0, v = 0, on = false, rise = 0, laps = 0, beat = 0;
  const place = () => { H.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R); H.rotation.y = -a + Math.PI / 2; };
  place();
  return {
    group: g, world: true, h: 4,
    acts: [{ id: 'ride', en: ['Give him the reins'], es: ['Suéltale las riendas'], n: 1, again: 1, run() { on = true; laps = 0; ctx.s.tune('ride'); ctx.cap({ en: 'Turn around! Keep him in sight.', es: '¡Gírate! No lo pierdas de vista.' }); } }],
    update(t, dt) {
      v = lerp(v, on ? 0.95 : 0, dt * 1.2); a += v * dt; place();
      const ph = t * (v > 0.05 ? 11 : 0); if (v > 0.05) gallop(h, ph); else { gallop(h, 0); h.userData.P.body.rotation.x = -0.32 * (0.5 + 0.5 * Math.sin(t * 1.2)); h.userData.P.legs[0].rotation.x = h.userData.P.legs[1].rotation.x = -0.7 - 0.3 * Math.sin(t * 3); }
      cid.userData.P.cape.rotation.x = 0.4 + v * 0.9 + Math.sin(t * 9) * 0.15;
      light.position.set(H.position.x * 0.8, 2.6, H.position.z * 0.8);
      if (on) { rise = Math.min(1, rise + dt / 5); if ((beat -= dt) < 0) { beat = 0.29; ctx.s.hoof(); trail.userData.emit(H.position.x, 0.1, H.position.z, 6, 2.2); } }
      stat.forEach((s, i) => { s.position.y = lerp(-8, 0, smooth(rise * 2 - i * 0.12)); });
      if (on && a > Math.PI * 4 - 0.35) { on = false; a -= Math.PI * 4; ctx.done('ride'); ctx.s.bell(); }
      trail.userData.step(dt, 4);
    },
  };
}

// ---- 8. Six men over a gate ----------------------------------------------------------------
const HEROES = [['Nuño Rasura', 'cap', C.green, 0, 0], ['Diego Porcelos', 'helmet', C.blue, 1, 0], ['Laín Calvo', 'cap', C.orange, 2, 0], ['Fernán González', 'helmet', C.yellow, 0, 1], ['El Cid', 'helmet', C.wine, 2, 1], ['Carlos V', 'crown', C.black, 1, 1]];
function heroes(ctx) {
  const g = new THREE.Group(), r = new Reel(), k = new Kit();
  const cell = (x, c) => { for (let i = 0; i < 3; i++) for (const y0 of [12, 18.5]) { const cx = -5 + i * 5; if (Math.abs(x - cx) < 1.7 && c >= y0 - 0.2 && c < y0 + 5) return true; } return false; };
  k.wall(-8, 0, 0, 16, 26, STONE, { t: 0, dt: 0.022, unit: 2, skip: (a, n, c) => { const x = -8 + a + n / 2, y = c * 1.2; return (c < 6 ? Math.abs(x) < 3.4 : c < 9 && Math.hypot(x, y - 6.6) < 3.5) || cell(x, c); } });
  k.wall(-8, 0, -3, 16, 26, STONE, { t: 0, dt: 0.022, unit: 4, skip: (a, n, c) => c < 9 && Math.abs(-8 + a + n / 2) < 4 });
  for (let i = 0; i < 13; i++) { const a = (i + 0.5) / 13 * Math.PI, it = k.b(0, 0, 0.6, 1.2, 3, 1.2, i % 2 ? C.cream : C.sand, { tile: 1, rz: a - Math.PI / 2, t: 0.24 }); it.x = Math.cos(a) * 4; it.y = 7 + Math.sin(a) * 4; }
  for (const s of [-1, 1]) for (let c = 0; c < 28; c++) k.b(s * 10.5 - 2.6, c * 3, -2.6, 5.2, 3, 5.2, STONE[(c * 3) % 4], { k: 'cyl', t: c * 0.022 });
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const a = i * 0.785; k.b(s * 10.5 + Math.cos(a) * 2.2 - 0.5, 84, Math.sin(a) * 2.2 - 0.5, 1, 4, 1, C.cream, { t: 0.66 }); } k.b(s * 10.5 - 1.6, 84, -1.6, 3.2, 6, 3.2, C.tan, { k: 'cyl', t: 0.68 }); }
  for (let x = -8; x < 8; x += 2) k.b(x, 78, 0, 1, 4, 1, C.cream, { t: 0.62 });
  for (const y of [34.5, 54.5, 74]) k.b(-8, y, 0.7, 16, 1.4, 0.9, C.cream, { tile: 1, t: y / 3 * 0.022 });
  for (const s of [-3, 0, 3]) { k.b(s - 0.8, 78, -1.6, 1.6, 9, 1.6, C.tan, { k: 'cyl', t: 0.68 }); k.b(s - 0.8, 87, -1.6, 1.6, 6, 1.6, C.cream, { k: 'spike', t: 0.7 }); }
  k.b(-8, 36, -1.4, 16, 40, 0.3, C.wine, { tile: 1, t: 0.4 });
  g.add(base(30, 18, C.dark, -15, -8), k.build());
  const men = HEROES.map(([name, hat, c, i, row], n) => {
    const f = folk({ torso: c, legs: C.dark, hat, cape: n === 5 ? C.gold : C.red, beard: n === 1 ? 0 : C.brown, prop: n === 4 ? 'sword' : 0 }); f.position.set(-5 + i * 5, row ? 22.5 : 14.6, 0.2); f.scale.setScalar(0.001);
    const p = plaque(name, { h: 1.25, bg: n === 4 ? C.red : C.wine }); p.position.set(-5 + i * 5, (row ? 22.5 : 14.6) - 0.35, 1.9); p.scale.setScalar(Math.min(1, 4.7 / p.userData.w)); p.visible = false; g.add(f, p); return { f, p };
  });
  const l = lamp('#ffd9a0', 90, 40, 0, 16, 14), sp = sparks(60, '#ffd257', 0.45), ang = folk({ torso: C.white, legs: C.white, girl: 1, hat: 'hair' }); ang.position.set(0, 32.2, 0.4); ang.visible = false; g.add(l, sp, ang);
  let p = 0;
  return {
    group: g, h: 37, w: 28,
    acts: [{ id: 'call', en: ['Call the roll'], es: ['Pasa lista'], n: 1, run() {
      men.forEach((m, i) => r.at(i * 1.3, () => { m.p.visible = true; ctx.s.drum(); sp.userData.emit(m.f.position.x, m.f.position.y + 2, 2, 14, 6); }).tween(i * 1.3, 0.5, (u) => { m.f.scale.setScalar(Math.max(0.001, 0.92 * smooth(u) + Math.sin(u * Math.PI) * 0.15)); }));
      r.at(7.8, () => { ang.visible = true; ctx.s.bell(); ctx.done('call'); });
    } }],
    update(t, dt) {
      if (p < 1) { p += dt / 6; k.progress(p, { span: 0.08, drop: 8 }); if (Math.random() < 0.35) ctx.s.click(); }
      r.step(dt); sp.userData.step(dt); men.forEach((m, i) => { m.f.userData.P.head.rotation.y = Math.sin(t * 0.8 + i * 1.3) * 0.4; if (i === 4) m.f.userData.P.armR.rotation.x = -2.2 + Math.sin(t * 2) * 0.2; });
    },
  };
}

// ---- 9. The square fills with water (life size) -----------------------------------------------
function flood(ctx) {
  const g = new THREE.Group(), r = new Reel(), K = 0.2, k = new Kit();
  for (let i = 0; i < 4; i++) { const x = -15 + i * 9; for (let c = 0; c < 15; c++) k.b(x, c * 3, 0, 3, 3, 3, STONE[(i + c * 3) % 4]); k.b(x - 0.5, 45, -0.5, 4, 2, 4, C.cream, { tile: 1 }); }
  k.wall(-17, 47, 0, 34, 5, STONE, { depth: 3 }); k.b(-17, 62, -0.4, 34, 1.4, 4, C.cream, { tile: 1 });
  const hall = k.build(); hall.scale.setScalar(K); hall.position.set(0, 0, -4.6); g.add(hall);
  const mark = (y, s) => { const b = part('box', 0.62, 0.035, 0.02, C.red, -0.9, y, -3.98); b.material = new THREE.MeshBasicMaterial({ color: '#ff3326' }); const p = plaque(s, { h: 0.2, bg: null, fg: '#ff3326', font: "800 84px 'Alegreya Sans', sans-serif" }); p.position.set(-0.9, y + 0.13, -3.97); g.add(b, p); };
  mark(2.75, '1874'); mark(2.1, '1930');
  const W = new THREE.PlaneGeometry(44, 44, 44, 44).rotateX(-Math.PI / 2), wm = new THREE.MeshStandardMaterial({ color: '#4b7f78', transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.25, side: THREE.DoubleSide, flatShading: true }), water = new THREE.Mesh(W, wm); water.renderOrder = 3; g.add(water);
  const tint = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 12), new THREE.MeshBasicMaterial({ color: '#3f8f86', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, depthTest: false })); tint.renderOrder = -2; g.add(tint);
  const veil = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshBasicMaterial({ color: '#1f6f6a', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, depthTest: false })); veil.renderOrder = 9; g.add(veil);
  const fish = Array.from({ length: 26 }, (_, i) => [C.orange, C.yellow, C.red, C.azure, C.lime, C.white][i % 6]).map((c, i) => { const f = pin(0, 0, 0, part('box', 0.09, 0.17, 0.34, c), part('box', 0.1, 0.05, 0.14, C.white, 0, -0.04, 0.05), part('ball', 0.05, 0.05, 0.05, C.black, 0.05, 0.03, 0.11), part('ball', 0.05, 0.05, 0.05, C.black, -0.05, 0.03, 0.11)); const tl = pin(0, 0, -0.17, part('box', 0.05, 0.2, 0.13, c, 0, 0, -0.06)); f.add(tl); f.userData = { tl, o: i * 0.121, R: 1.7 + (i * 37 % 22) / 10, y: 0.5 + (i * 53 % 17) / 10, s: 0.1 + (i % 3) * 0.05 }; g.add(f); return f; });
  // Things the river picked up.
  const float = []; const add = (o, a, R2, dy) => { o.userData.fl = { a, R: R2, dy }; g.add(o); float.push(o); };
  const boat = new THREE.Group(), bk = new Kit(); bk.b(-4, 0, -1.5, 8, 2, 3, C.brown, { tile: 1 }); for (const z of [-2, 1.4]) bk.b(-4.4, 1, z, 8.8, 3, 0.6, C.red, { tile: 1 }); for (const x of [-4.8, 4]) bk.b(x, 1, -1.5, 0.8, 4, 3, C.red, { tile: 1 }); boat.add(bk.build());
  [[-2, C.blue, 'cap'], [1.6, C.green, 'veil']].forEach(([x, c, hat]) => { const f = folk({ torso: c, hat }); f.position.set(x, 0.3, 0); f.rotation.y = 0.4; f.scale.setScalar(0.85); boat.add(f); }); boat.scale.setScalar(0.15); add(boat, -0.3, 3.5, -0.06);
  [[1.1, 3.2, C.brown], [2.4, 3.6, C.brown], [-2.1, 3.1, C.tan]].forEach(([a, R2, c], i) => { const b = new THREE.Group(); b.add(part('cyl', 0.42, 0.6, 0.42, c), part('cyl', 0.45, 0.06, 0.45, C.black, 0, 0.17, 0), part('cyl', 0.45, 0.06, 0.45, C.black, 0, -0.17, 0)); b.rotation.z = 1.2; add(b, a, R2, 0); });
  const hat = new THREE.Group(); hat.add(part('cyl', 0.5, 0.05, 0.5, C.black), part('cyl', 0.3, 0.22, 0.3, C.black, 0, 0.12, 0)); add(hat, 0.45, 2.1, 0.03);
  const bub = sparks(90, '#dffcf4', 0.05), key = lamp('#bfe9e0', 10, 14, 0, 4, 1); g.add(bub, key);
  let lvl = -0.12, target = -0.12, rate = 0.22, was = false;
  return {
    group: g, world: true, h: 4, eye: 1.6,
    acts: [{ id: 'river', en: ['Let the river in'], es: ['Que entre el río'], n: 1, run() { target = 2.75; rate = 0.2; ctx.s.rumble(14); r.at(1, () => ctx.cap({ en: '11 June 1874. The Pico and the Vena burst their banks.', es: '11 de junio de 1874. El Pico y el Vena se desbordan.' })).at(15.2, () => { ctx.cap({ en: 'You are standing at the 1874 level. Look up: that is the surface.', es: 'Estás al nivel de 1874. Mira arriba: esa es la superficie.' }); ctx.done('river'); }); } },
      { id: 'drain', en: ['Dig the trenches'], es: ['Cava las zanjas'], n: 1, after: 'river', loop: 'river', run() { target = -0.12; rate = 0.42; ctx.s.rumble(6); ctx.cap({ en: 'Trenches through the promenade let the water run off to the Arlanzón.', es: 'Zanjas en el paseo llevan el agua hasta el Arlanzón.' }); } }],
    update(t, dt, cam) {
      r.step(dt); lvl += clamp(target - lvl, -rate * dt, rate * dt);
      const p = W.attributes.position, eye = cam ? cam.position.y : 1.6;
      for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 0.9 + t * 1.7) * 0.035 + Math.sin(p.getZ(i) * 1.3 + t * 2.1) * 0.03);
      p.needsUpdate = true; W.computeVertexNormals(); water.position.y = lvl; water.visible = lvl > -0.1;
      const under = lvl > eye; if (under !== was) { was = under; ctx.s.plunge(under); ctx.buzz(60); }
      const deep = clamp((lvl - eye) / 0.5); tint.material.opacity = lerp(tint.material.opacity, deep * 0.55, dt * 5); veil.material.opacity = lerp(veil.material.opacity, under ? 0.15 : 0, dt * 6); wm.opacity = under ? 0.5 : 0.8; wm.color.set(under ? '#a9e6da' : '#4b7f78');
      if (cam) { veil.position.copy(cam.position); tint.position.copy(cam.position); }
      fish.forEach((f) => { const u = f.userData, a = t * u.s + u.o * 2 * Math.PI / 3.02 * 2; f.visible = lvl > u.y + 0.15; f.position.set(Math.sin(a) * u.R, u.y + Math.sin(t + u.o) * 0.08, -Math.cos(a) * u.R); f.rotation.y = -a + Math.PI / 2; u.tl.rotation.y = Math.sin(t * 9 + u.o) * 0.6; });
      float.forEach((o, i) => { const f = o.userData.fl, a = f.a + Math.sin(t * 0.12 + i) * 0.25; o.visible = lvl > 0.02; o.position.set(Math.sin(a) * f.R, lvl + f.dy + Math.sin(t * 1.5 + i) * 0.04, -Math.cos(a) * f.R); if (o === boat) o.rotation.set(Math.sin(t * 1.3) * 0.06, -a, Math.sin(t) * 0.05); else o.rotation.y = t * 0.2 + i; });
      if (under && Math.random() < 0.3) { const a = Math.random() * 6.28; bub.userData.emit(Math.sin(a) * 1.8, 0.2, -Math.cos(a) * 1.8, 2, 0.4); } bub.userData.step(dt, -0.9);
    },
  };
}

// ---- finale and title ---------------------------------------------------------------------------
function tizona(ctx) {
  const g = new THREE.Group(), k = new Kit(), P = 9;
  const seg = (i, fn) => { const n = k.items.length; fn(); for (const it of k.items.slice(n)) { it.t = i / P; it.from = [Math.sin(i * 2.4) * 22, 6 + i, Math.cos(i * 2.4) * 22]; } };
  seg(0, () => { k.b(-1.25, 0, -1.25, 2.5, 6, 2.5, C.gold, { k: 'ball' }); k.b(-0.6, 1.8, 0.7, 1.2, 3, 1, C.red, { k: 'ball' }); });
  seg(1, () => { for (let i = 0; i < 6; i++) k.b(-0.7, 6 + i * 2, -0.7, 1.4, 2, 1.4, i % 2 ? C.brown : C.wine, { k: 'cyl' }); });
  seg(2, () => { k.b(-4.5, 18, -0.75, 9, 2, 1.5, C.gold, { tile: 1 }); for (const s of [-1, 1]) k.b(s * 4.8 - 0.8, 17, -0.8, 1.6, 4, 1.6, C.gold, { k: 'ball' }); });
  for (let j = 3; j < 8; j++) seg(j, () => { for (let c = 0; c < 4; c++) { k.b(-1.5, 20 + (j - 3) * 12 + c * 3, -0.35, 1.2, 3, 0.7, c % 2 ? '#dfe8ee' : C.steel, { tile: 1 }); k.b(0.3, 20 + (j - 3) * 12 + c * 3, -0.35, 1.2, 3, 0.7, c % 2 ? C.steel : '#dfe8ee', { tile: 1 }); k.b(-0.3, 20 + (j - 3) * 12 + c * 3, -0.2, 0.6, 3, 0.4, C.gray, { tile: 1 }); } });
  seg(8, () => { k.b(-1.5, 80, -0.35, 3, 8, 0.7, '#dfe8ee', { k: 'spike' }); });
  const sw = new THREE.Group(); sw.add(k.build()); g.add(sw, base(26, 26, C.wine, -13, -13));
  const h = horse(C.white, C.red); h.userData.P.body.add(rider({ torso: C.steel, hat: 'helmet', cape: C.red, beard: C.black, prop: 'sword' })); g.add(h);
  const ring = [C.blue, C.green, C.yellow, C.azure, C.orange, C.wine].map((c, i) => { const f = folk({ torso: c, hat: ['cap', 'helmet', 'veil', 'turban', 'hair', 'crown'][i], beard: i % 2 ? C.brown : 0 }); f.position.set(Math.sin(i * 1.047) * 9.5, 0, Math.cos(i * 1.047) * 9.5); f.rotation.y = i * 1.047 + Math.PI; g.add(f); return f; });
  const sp = sparks(260, '#ffd257', 0.6), l = lamp('#fff2cc', 0, 60, 0, 20, 10); g.add(sp, l);
  let p = 0, hit = -1, fin = false;
  return {
    group: g, h: 38, w: 20, acts: [],
    update(t, dt) {
      p = Math.min(1.3, p + dt / 9); k.progress(p, { span: 0.12 }); const n = Math.floor((p - 0.12) * P + 1e-6);
      if (n > hit && n < P) { hit = n; ctx.s.clang(); ctx.buzz(40); sp.userData.emit(0, n * 3.8, 0, 20, 9); }
      if (p >= 1.15 && !fin) { fin = true; ctx.s.tune('win'); ctx.buzz([80, 60, 80, 60, 300]); ctx.done('fin'); for (let i = 0; i < 6; i++) sp.userData.emit(Math.sin(i) * 6, 22, Math.cos(i) * 6, 40, 20); }
      l.intensity = fin ? 160 : 30; sw.rotation.y = t * 0.35; const a = t * 0.8; h.position.set(Math.sin(a) * 6, 0, Math.cos(a) * 6); h.scale.setScalar(0.7); h.rotation.y = a + Math.PI / 2; gallop(h, t * 10);
      ring.forEach((f, i) => { const P2 = f.userData.P; if (fin) { P2.armL.rotation.x = P2.armR.rotation.x = -2.8 + Math.sin(t * 9 + i) * 0.3; f.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.7; } });
      if (fin && Math.random() < 0.05) sp.userData.emit((Math.random() - .5) * 20, 26, (Math.random() - .5) * 20, 30, 14); sp.userData.step(dt);
    },
  };
}
export function title() {
  const g = new THREE.Group(), h = horse(C.white, C.red), cid = rider({ torso: C.steel, legs: C.dark, hat: 'helmet', cape: C.red, beard: C.black, prop: 'sword' }); h.userData.P.body.add(cid);
  const road = new Kit(); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) road.b(j * 4 - 8, -3 + ((i * 5 + j * 3) % 3 === 0 ? 1 : 0), i * 4 - 60, 4, 3, 4, [C.dark, '#54303a', '#6b3b46', C.dark][(i + j * 2) % 4]);
  const thorn = new Kit(); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = s * (10 + (i * 7) % 5); thorn.b(x, 0, i * 7.4 - 60, 1, 6 + (i * 5) % 6, 1, C.brown); thorn.b(x - 1.5, 6 + (i * 5) % 6, i * 7.4 - 61.5, 4, 9, 4, i % 3 ? '#2f4a2f' : '#3d5a34', { k: 'cone' }); }
  g.add(h, road.build(), thorn.build());
  return { group: g, h: 9, acts: [], update(t, dt) {
    gallop(h, t * 9); cid.userData.P.cape.rotation.x = 1 + Math.sin(t * 8) * 0.2;
    for (const it of road.items) { it.off.z -= dt * 11; if (it.z + it.off.z < -44) it.off.z += 104; } road.flush();
    for (const it of thorn.items) { it.off.z -= dt * 11; if (it.z + it.off.z < -44) it.off.z += 104; } thorn.flush();
  } };
}
// A stand-in for the phone check, so that nothing is given away.
export function sentry() {
  const g = new THREE.Group(), f = folk({ torso: C.blue, hat: 'helmet', beard: C.brown, cape: C.red, prop: 'sword' }); g.add(base(8, 8, C.dark), f);
  return { group: g, h: 6.5, acts: [], update(t) { f.userData.P.armL.rotation.x = -2.6 + Math.sin(t * 6) * 0.35; f.position.y = Math.abs(Math.sin(t * 3)) * 0.3; f.rotation.y = Math.sin(t) * 0.4; } };
}
export const SCENES = { oath, cathedral, doors, blast, gate, cord, ride, heroes, flood, tizona };
