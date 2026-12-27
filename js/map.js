// The 1877 army survey as a live map: every real position is carried onto the old sheet.
import { START } from './legs.js';
import { STOPS } from './stops.js';
// Points found on both the old map (its pixels at 3840 wide) and today's.
const PTS = [[2006, 1642, 42.33976, -3.70385], [2145.3, 1516.7, 42.34101, -3.70208], [1960, 1299, 42.34354, -3.70449], [2135, 1280, 42.34385, -3.70201], [2201.7, 1408, 42.34256, -3.70088], [2308, 1438, 42.34196, -3.69938], [2256, 1575, 42.34047, -3.70051], [2521, 1340, 42.34315, -3.69625], [2475, 1365, 42.34286, -3.69681], [1921.7, 1450, 42.34196, -3.70511], [1899, 1558, 42.34072, -3.70548], [1985, 1550, 42.34068, -3.70415], [1850, 1641, 42.33979, -3.70658], [2311.7, 1605, 42.34019, -3.6993], [2048, 1675, 42.33943, -3.70333], [1517, 1480, 42.3415, -3.71109], [1557.3, 1499.7, 42.34146, -3.7106], [1791, 1600.7, 42.34032, -3.70705], [1474, 1577, 42.34059, -3.71185], [1393, 1493, 42.34159, -3.71304]];
const KX = 111320 * Math.cos(42.341 * Math.PI / 180), KY = 111132, OX = 1120, OY = 1040, UP = 2, en = (a, b) => [(b + 3.703) * KX, (a - 42.341) * KY];
function fit(k) { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], V = [0, 0, 0]; for (const p of PTS) { const r = [...en(p[2], p[3]), 1]; for (let i = 0; i < 3; i++) { V[i] += r[i] * p[k]; for (let j = 0; j < 3; j++) M[i][j] += r[i] * r[j]; } } const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(M); return [0, 1, 2].map((c) => det(M.map((r, i) => r.map((v, j) => (j === c ? V[i] : v)))) / D); }
const AX = fit(0), AY = fit(1), RES = PTS.map((p) => { const [e, n] = en(p[2], p[3]); return [e, n, p[0] - (AX[0] * e + AX[1] * n + AX[2]), p[1] - (AY[0] * e + AY[1] * n + AY[2])]; });
// Latitude and longitude to pixels of old/map.jpg: a best straight fit, plus a nudge from nearby known points.
export function toMap(lat, lng) { const [e, n] = en(lat, lng); let w = 1 / 90 ** 2, dx = 0, dy = 0; for (const r of RES) { const k = 1 / ((e - r[0]) ** 2 + (n - r[1]) ** 2 + 12 ** 2); w += k; dx += k * r[2]; dy += k * r[3]; } return [(AX[0] * e + AX[1] * n + AX[2] + dx / w - OX) * UP, (AY[0] * e + AY[1] * n + AY[2] + dy / w - OY) * UP]; }
export const PXM = 0.806 * UP;
const origin = toMap(...START);
const XY = STOPS.map((s) => toMap(s.lat, s.lng)), LEG = STOPS.map((s) => s.leg?.map((p) => toMap(p[0], p[1])) || null);
LEG.forEach((l, i) => { if (l) { l[0] = i ? XY[i - 1] : origin; l[l.length - 1] = XY[i]; } });

export class OldMap extends EventTarget {
  constructor(canvas) { super(); this.c = canvas; this.x = canvas.getContext('2d'); this.img = new Image(); this.img.src = 'old/map.jpg'; this.img.onload = () => { this.dirty = 1; }; this.v = { x: 1740, y: 1000, z: 0.5, r: 0 }; this.at = 0; this.seen = new Set(); this.me = null; this.follow = false; this.pad = [90, 260]; this.t = 0; this.gestures(); this.tick = this.tick.bind(this); }
  start() { if (this.on) return; this.on = 1; this.dirty = 1; this.last = performance.now(); requestAnimationFrame(this.tick); } stop() { this.on = 0; }
  fly(to, ms = 900) { this.from = { ...this.v }; this.dest = to; this.f0 = performance.now(); this.fd = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : ms; }
  mid() { return [this.W / 2, this.pad[0] + (this.H - this.pad[0] - this.pad[1]) / 2]; }
  frame(pts) {
    if (this.follow) { this.follow = false; this.dispatchEvent(new Event('free')); }
    const xs = pts.map(([x]) => x), ys = pts.map(([, y]) => y);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    // Keep a screen-space margin for pins even when the whole walk is smaller than the usual zoom limit.
    const available = this.H - this.pad[0] - this.pad[1];
    const z = Math.min(1, Math.max(1, this.W - 56) / Math.max(1, right - left),
      Math.max(1, available - 56) / Math.max(1, bottom - top));
    this.fly({ x: (left + right) / 2, y: (top + bottom) / 2, z, r: 0 });
  }
  leg() {
    const pts = LEG[this.at] || [XY[this.at]];
    this.frame(this.near() ? [...pts, this.me] : pts);
  }
  all() { this.frame(LEG.flat().filter(Boolean)); }
  near() { return this.me && Math.hypot(this.me[0] - XY[this.at][0], this.me[1] - XY[this.at][1]) < 1300 * PXM && this.me[0] > 0 && this.me[0] < 4280 && this.me[1] > 0 && this.me[1] < 1920; }
  setMe(lat, lng, acc, head) { this.me = toMap(lat, lng); this.acc = acc; this.head = head; this.dirty = 1; }
  size() { const w = this.c.clientWidth, h = this.c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (w && (w !== this.W || h !== this.H)) { this.W = w; this.H = h; this.d = d; this.c.width = w * d; this.c.height = h * d; this.dirty = 1; this.dispatchEvent(new Event('size')); } }
  scr(p) { const v = this.v, c = Math.cos(v.r), s = Math.sin(v.r), x = (p[0] - v.x) * v.z, y = (p[1] - v.y) * v.z, m = this.mid(); return [m[0] + x * c - y * s, m[1] + x * s + y * c]; }
  tick(now) { if (!this.on) return; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; this.size();
    if (this.dest) { const k = Math.min(1, (now - this.f0) / this.fd), e = k * k * (3 - 2 * k); for (const q in this.dest) this.v[q] = this.from[q] + (this.dest[q] - this.from[q]) * e; if (k >= 1) this.dest = null; this.dirty = 1; }
    else if (this.follow && this.near()) { const k = Math.min(1, dt * 5), v = this.v; v.x += (this.me[0] - v.x) * k; v.y += (this.me[1] - v.y) * k; const want = -(this.head ?? 0) * Math.PI / 180; v.r += (((want - v.r) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * k; this.dirty = 1; }
    if (this.dirty || this.t - (this.lt || 0) > 0.05) { this.lt = this.t; this.dirty = 0; this.draw(); } requestAnimationFrame(this.tick); }
  path(l) { const x = this.x; x.beginPath(); l.forEach((p, i) => { const q = this.scr(p); i ? x.lineTo(...q) : x.moveTo(...q); }); }
  draw() {
    const x = this.x, v = this.v, m = this.mid(), d = this.d; if (!d) return; x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#d6cab6'; x.fillRect(0, 0, this.W, this.H);
    if (this.img.naturalWidth) { x.save(); x.translate(...m); x.rotate(v.r); x.scale(v.z, v.z); x.translate(-v.x, -v.y); x.drawImage(this.img, 0, 0); x.restore(); }
    x.lineJoin = x.lineCap = 'round'; const red = '#a3182b';
    LEG.forEach((l, i) => { if (!l || i === this.at) return; this.path(l); x.setLineDash(i < this.at ? [] : [2, 7]); x.lineWidth = i < this.at ? 2.5 : 2.5; x.strokeStyle = i < this.at ? '#2b2a2caa' : '#a3182b99'; x.stroke(); }); x.setLineDash([]);
    const L = LEG[this.at]; if (L) { this.path(L); x.lineWidth = 9; x.strokeStyle = '#fffdf6'; x.stroke(); x.lineWidth = 5; x.strokeStyle = red; x.stroke(); this.path(L); x.setLineDash([1, 15]); x.lineDashOffset = -this.t * 15; x.lineWidth = 3; x.strokeStyle = '#ffe9b0'; x.stroke(); x.setLineDash([]); }
    this.hit = [];
    const [sx, sy] = this.scr(origin);
    x.save(); x.translate(sx, sy);
    x.fillStyle = '#242326'; x.strokeStyle = '#fffdf6'; x.lineWidth = 2;
    x.beginPath(); x.arc(0, 0, 14, 0, 2 * Math.PI); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-5, 8); x.lineTo(-5, -8); x.lineTo(7, -4); x.lineTo(-5, 0); x.stroke();
    x.fillStyle = '#fffdf6'; x.fill(); x.restore();
    this.hit.push([sx, sy, 0]); const small = v.z < 0.34; XY.forEach((p, i) => { if (i === this.at) return; this.pin(p, i, small); }); this.pin(XY[this.at], this.at, false);
    if (this.me) { const q = this.scr(this.me), ar = Math.max(10, (this.acc || 10) * PXM * v.z); x.beginPath(); x.arc(...q, Math.min(ar, 160), 0, 7); x.fillStyle = '#1d5c8a22'; x.fill(); if (this.head !== null && this.head !== undefined) { const a = this.head * Math.PI / 180 + v.r - Math.PI / 2; x.beginPath(); x.moveTo(...q); x.arc(...q, 44, a - 0.42, a + 0.42); x.closePath(); x.fillStyle = '#1d5c8a66'; x.fill(); } x.beginPath(); x.arc(...q, 9, 0, 7); x.fillStyle = '#1d5c8a'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); }
  }
  pin(p, i, small) {
    const x = this.x, q = this.scr(p), now = i === this.at, done = this.seen.has(i), r = now ? 18 : small ? 9 : 13; if (q[0] < -30 || q[1] < -30 || q[0] > this.W + 30 || q[1] > this.H + 30) return;
    // Keep the Cathedral and printer selectable, without moving the geographic anchors.
    if (i === 17 || i === 22) {
      const other = this.scr(XY[i === 17 ? 22 : 17]);
      const distance = Math.hypot(q[0]-other[0], q[1]-other[1]);
      const gap = (this.at === 17 || this.at === 22) ? 39 : 32;
      if (distance < gap) {
        const offset = (gap-distance)/2;
        x.beginPath(); x.moveTo(...q);
        q[0] += offset*(q[0]-other[0])/distance;
        q[1] += offset*(q[1]-other[1])/distance;
        x.lineTo(...q); x.lineWidth=1.5; x.strokeStyle='#242326'; x.stroke();
      }
    }
    this.hit.push([q[0], q[1], i]);
    if (now && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const k = (this.t * 0.7) % 1; x.beginPath(); x.arc(...q, r + k * 22, 0, 7); x.strokeStyle = `rgba(163,24,43,${0.7 * (1 - k)})`; x.lineWidth = 3; x.stroke(); }
    x.beginPath(); x.arc(...q, r, 0, 7); x.fillStyle = now ? '#a3182b' : done ? '#2b2a2c' : '#fffdf6'; x.fill(); x.lineWidth = now ? 3 : 2; x.strokeStyle = now ? '#fffdf6' : '#2b2a2c'; x.stroke(); x.fillStyle = now || done ? '#fffdf6' : '#2b2a2c'; x.font = `700 ${now ? 18 : small ? 11 : 14}px 'Source Sans 3', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, q[0], q[1] + 1);
  }
  gestures() {
    const P = new Map(), el = this.c; let gap = 0, ang = 0, mx, my, moved = 0; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture?.(e.pointerId); gap = 0; if (P.size === 1) moved = 0; this.dest = null; });
    const up = (e) => { if (P.size === 1 && moved < 8 && e.type === 'pointerup') { const b = el.getBoundingClientRect(), hx = e.clientX - b.left, hy = e.clientY - b.top; let best = null, bd = 28; for (const h of this.hit || []) { const d = Math.hypot(h[0] - hx, h[1] - hy); if (d < bd) { bd = d; best = h[2]; } } if (best !== null) this.dispatchEvent(new CustomEvent('pin', { detail: best })); } P.delete(e.pointerId); gap = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const pan = (dx, dy) => { const v = this.v, c = Math.cos(-v.r), s = Math.sin(-v.r); v.x = Math.max(0, Math.min(4280, v.x - (dx * c - dy * s) / v.z)); v.y = Math.max(0, Math.min(1920, v.y - (dx * s + dy * c) / v.z)); this.dirty = 1; if (this.follow) { this.follow = false; this.dispatchEvent(new Event('free')); } };
    const zoom = (k, sx, sy) => { const v = this.v, m = this.mid(), z = Math.max(Math.min(0.1, v.z), Math.min(3, v.z * k)); k = z / v.z; const c = Math.cos(-v.r), s = Math.sin(-v.r), dx = sx - m[0], dy = sy - m[1], X = (dx * c - dy * s) / v.z, Y = (dx * s + dy * c) / v.z; v.x += X * (1 - 1 / k); v.y += Y * (1 - 1 / k); v.z = z; this.dirty = 1; };
    el.addEventListener('pointermove', (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (moved > 8) pan(dx, dy); return; } const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (gap) { zoom(g / gap, cx, cy); pan(cx - mx, cy - my); this.v.r += t - ang; } gap = g; ang = t; mx = cx; my = cy; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.dest = null; zoom(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false });
  }
  // A square of the old sheet around one stop.
  detail(i, canvas) { const w = canvas.width, h = canvas.height, x = canvas.getContext('2d'), [px, py] = XY[i], k = 1.15, go = () => { x.drawImage(this.img, px - w / k / 2, py - h / k / 2, w / k, h / k, 0, 0, w, h); x.lineWidth = 9; x.strokeStyle = '#a3182b'; x.beginPath(); x.arc(w / 2, h / 2, 34, 0, 7); x.stroke(); }; this.img.complete && this.img.naturalWidth ? go() : this.img.addEventListener('load', go, { once: true }); }
}
