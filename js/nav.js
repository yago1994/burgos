// Where are we, which way are we facing, and how far is the next stop.
// With GPS the position is real. Without it (some viewers block it) the last confirmed
// stop is the starting point and steps + compass carry the position forward.
const R = 6371000, D = Math.PI / 180;
export const dist = (a, b) => { const p = (b.lat - a.lat) * D, l = (b.lng - a.lng) * D, h = Math.sin(p / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(l / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
export const bearing = (a, b) => { const l = (b.lng - a.lng) * D, y = Math.sin(l) * Math.cos(b.lat * D), x = Math.cos(a.lat * D) * Math.sin(b.lat * D) - Math.sin(a.lat * D) * Math.cos(b.lat * D) * Math.cos(l); return (Math.atan2(y, x) / D + 360) % 360; };
export const move = (p, m, deg) => ({ lat: p.lat + (m * Math.cos(deg * D)) / R / D, lng: p.lng + (m * Math.sin(deg * D)) / (R * Math.cos(p.lat * D)) / D });
export const turn = (from, to) => ((to - from + 540) % 360) - 180;

// Compass heading from a deviceorientation event, for a phone held flat or upright.
export function headingOf(e, screenAngle = 0) {
  if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) return (e.webkitCompassHeading + screenAngle + 360) % 360;
  if (e.alpha === null || !(e.absolute || e.type === 'deviceorientationabsolute')) return null;
  const a = e.alpha * D, b = e.beta * D, g = e.gamma * D; let h;
  if (Math.abs(e.beta) < 50) h = 360 - e.alpha;
  else { const x = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g), y = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g); h = Math.atan2(x, y) / D; }
  return (h + screenAngle + 720) % 360;
}
// Counts steps from the size of the acceleration: one peak above the running average per step.
export class Steps {
  constructor(on) { this.on = on; this.avg = 9.81; this.last = -9; this.up = false; }
  feed(mag, t) { this.avg += (mag - this.avg) * 0.02; const d = mag - this.avg; if (d > 1.1 && !this.up && t - this.last > 0.32) { this.up = true; this.last = t; this.on(); } else if (d < 0.2) this.up = false; }
}
export class Nav extends EventTarget {
  constructor() { super(); this.pos = null; this.heading = null; this.src = 'none'; this.hx = 0; this.hy = 0; this.trail = []; this.stride = 0.72; this.steps = new Steps(() => this.step()); }
  fire() { this.dispatchEvent(new Event('change')); }
  startGPS() {
    if (!navigator.geolocation) { this.gps = 'none'; return; }
    clearTimeout(this.retry); if (this.watch !== undefined) navigator.geolocation.clearWatch(this.watch);
    this.gps = this.gps === 'ok' ? 'ok' : 'wait';
    this.watch = navigator.geolocation.watchPosition((p) => {
      const { latitude: lat, longitude: lng, accuracy: acc, heading, speed } = p.coords;
      this.gps = 'ok'; this.src = 'gps'; this.fixAt = Date.now();
      // Ignore a wild jump unless it repeats.
      if (this.pos && this.pos.acc < 40 && acc > 90 && this.skipped !== 2) { this.skipped = (this.skipped || 0) + 1; return; } this.skipped = 0;
      this.pos = { lat, lng, acc }; if (typeof heading === 'number' && !isNaN(heading) && speed > 0.7) { this.course = heading; if (!this.compassAt || Date.now() - this.compassAt > 4000) this.heading = heading; }
      this.fire();
    }, (e) => { this.gps = e.code === 1 ? 'denied' : 'wait'; this.gpsMsg = e.message; this.fire(); if (e.code !== 1) this.retry = setTimeout(() => this.startGPS(), 4000); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
  }
  async startSensors() {
    let ok = true;
    for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) try { if (E?.requestPermission && (await E.requestPermission()) !== 'granted') ok = false; } catch { ok = false; }
    if (this.bound) return ok; this.bound = true;
    const h = (e) => { if (e.type === 'deviceorientation' && this.abs) return; const v = headingOf(e, screen.orientation?.angle || 0); if (v === null) return; if (e.type === 'deviceorientationabsolute') this.abs = true; this.feedHeading(v); };
    addEventListener('deviceorientationabsolute', h); addEventListener('deviceorientation', h);
    addEventListener('devicemotion', (e) => { const a = e.accelerationIncludingGravity; if (a && a.x !== null) { this.moves = true; this.steps.feed(Math.hypot(a.x, a.y, a.z), performance.now() / 1000); } });
    return ok;
  }
  feedHeading(v) { this.compassAt = Date.now(); const k = this.heading === null ? 1 : 0.18; this.hx += (Math.cos(v * D) - this.hx) * k; this.hy += (Math.sin(v * D) - this.hy) * k; this.heading = (Math.atan2(this.hy, this.hx) / D + 360) % 360; }
  // Dead reckoning.
  origin(p) { this.stepCount = 0; if (this.gps !== 'ok') { this.pos = { lat: p.lat, lng: p.lng, acc: 15 }; this.src = 'steps'; } }
  step() { this.stepCount = (this.stepCount || 0) + 1; if (this.src !== 'steps' || !this.pos || this.heading === null) return; const p = move(this.pos, this.stride, this.heading); this.pos = { ...p, acc: 15 + this.stepCount * 0.12 }; this.fire(); }
  to(target) { if (!this.pos) return null; return { m: dist(this.pos, target), b: bearing(this.pos, target), acc: this.pos.acc }; }
  // Close enough: inside the stop's circle, with a little slack for a poor fix.
  arrived(target) { const v = this.to(target); return !!v && this.src === 'gps' && v.acc < 70 && v.m < target.r + Math.min(18, v.acc * 0.4); }
}
