// Camera feed + brick scene + phone orientation = the "echo" view.
// Without a camera or motion sensors the same scene opens on a night backdrop and you drag to look.
import { THREE } from './bricks.js';
import { SIZE } from './scenes.js';

const zee = new THREE.Vector3(0, 0, 1), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), q0 = new THREE.Quaternion(), eu = new THREE.Euler();

export class Stage {
  constructor(canvas, video) {
    this.canvas = canvas; this.video = video;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.2));
    const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(300, 520, 380); this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(-380, 160, -260); this.scene.add(fill);
    this.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 300);
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.ar = false; this.motion = null; this.yaw = 0; this.pitch = 0; this.spin = 0; this.zoom = 1; this.t = 0; this.anchor = null;
    this.onOrient = (e) => { if (e.alpha !== null && e.beta !== null) { this.motion = e; this.motionAt = performance.now(); } };
    this.gestures();
    this.tick = this.tick.bind(this);
  }
  async openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      this.video.srcObject = this.stream; this.video.setAttribute('playsinline', ''); this.video.muted = true;
      await this.video.play(); this.video.hidden = false; this.ar = true;
      return true;
    } catch (e) { this.camError = e.name; this.video.hidden = true; return false; }
  }
  async askMotion() {
    try { if (window.DeviceOrientationEvent?.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return false; } } catch { return false; }
    addEventListener('deviceorientation', this.onOrient); return true;
  }
  show(made) {
    this.clear(); this.made = made; this.root.add(made.group); this.t = 0; this.zoom = 1; this.spin = made.view?.[0] ?? 0.42; this.pitch = made.world ? 0 : made.view?.[1] ?? 0.2; this.yaw = 0; this.anchor = null; this.lift = 0;
    this.fit(); this.play();
  }
  // Size: about as tall as a van, a few steps away, and never wider than the screen.
  fit() {
    const m = this.made; if (!m) return;
    if (m.world) { this.scale = 1; this.root.position.set(0, 0, 0); return this.points(1); }
    const aspect = this.cam.aspect, tan = Math.tan(this.cam.fov * Math.PI / 360);
    this.dist = 7; const hMax = 2 * this.dist * tan * 0.62, wMax = 2 * this.dist * tan * aspect * 0.98;
    this.scale = Math.min(hMax / m.h, wMax / (m.w || m.h * 0.8)); this.points(this.scale);
  }
  points(k) { this.made.group.traverse((o) => { if (o.isPoints) o.material.size = o.userData.size * k * this.zoom; }); }
  place() { this.anchor = null; }
  clear() {
    if (this.made) { this.root.remove(this.made.group); this.made.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.material?.map) o.material.map.dispose(); for (const m of [o.material].flat()) m?.dispose?.(); }); this.made = null; }
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w > h ? 48 : 62; this.cam.updateProjectionMatrix(); this.fit();
  }
  play() { if (!this.on) { this.on = true; this.last = performance.now(); this.resize(); requestAnimationFrame(this.tick); } }
  stop() { this.on = false; this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.ar = false; this.video.hidden = true; this.video.srcObject = null; removeEventListener('deviceorientation', this.onOrient); this.motion = null; this.clear(); }
  get sensing() { return this.motion && performance.now() - this.motionAt < 1500; }
  tick(now) {
    if (!this.on) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.canvas.clientWidth !== this._w || this.canvas.clientHeight !== this._h) { this._w = this.canvas.clientWidth; this._h = this.canvas.clientHeight; this.resize(); }
    this.frame(dt); requestAnimationFrame(this.tick);
  }
  frame(dt) {
    const m = this.made; if (!m) return;
    this.t += dt; this.pose(); SIZE.k = m.world ? 1 : this.scale * this.zoom; m.update(this.t, dt, this.cam); this.gl.render(this.scene, this.cam);
  }
  pose() {
    const m = this.made, c = this.cam, D = Math.PI / 180;
    if (this.sensing) {
      const e = this.motion, so = ((screen.orientation?.angle ?? window.orientation ?? 0) || 0) * D;
      eu.set(e.beta * D, e.alpha * D, -e.gamma * D, 'YXZ'); c.quaternion.setFromEuler(eu).multiply(q1).multiply(q0.setFromAxisAngle(zee, -so));
      c.position.set(0, 1.6, 0);
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), yaw = Math.atan2(f.x, -f.z);
      // The first steady look decides where the echo stands.
      if (this.anchor === null) { if (Math.abs(f.y) > 0.8 && this.t < 3) this.anchorSoft = yaw; else this.anchor = yaw; }
      const a = this.anchor ?? yaw;
      if (m.world) { this.root.rotation.y = -a + this.yaw; this.root.scale.setScalar(1); return; }
      this.root.position.set(Math.sin(a) * this.dist, 0, -Math.cos(a) * this.dist); this.root.rotation.y = -a + this.spin; this.root.scale.setScalar(this.scale * this.zoom);
      return;
    }
    if (m.world) { this.root.rotation.y = 0; this.root.scale.setScalar(1); c.position.set(0, 1.6, 0); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); return; }
    this.root.position.set(0, 0, 0); this.root.rotation.y = 0; this.root.scale.setScalar(this.scale * this.zoom);
    const d = this.dist, H = m.h * this.scale * this.zoom * 0.45, a = -this.spin, p = this.pitch;
    c.position.set(Math.sin(a) * Math.cos(p) * d, H + Math.sin(p) * d, Math.cos(a) * Math.cos(p) * d); c.lookAt(0, H - (this.lift || 0) * d, 0);
  }
  gestures() {
    const P = new Map(); let gap = 0; const el = this.canvas; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture?.(e.pointerId); gap = 0; });
    const up = (e) => { P.delete(e.pointerId); gap = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', (e) => {
      const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.setZoom(this.zoom * g / gap); gap = g; return; }
      if (this.made?.world) { this.yaw += dx * 0.005; if (!this.sensing) this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + dy * 0.004)); }
      else { this.spin += dx * 0.008; if (!this.sensing) this.pitch = Math.max(-0.02, Math.min(1.2, this.pitch + dy * 0.005)); }
    });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * 0.001)); }, { passive: false });
  }
  setZoom(z) { this.zoom = Math.max(0.4, Math.min(4, z)); if (this.made && !this.made.world) this.points(this.scale); }
  // Camera picture + bricks + caption strip, as a JPEG blob.
  async snap(caption, sub, still) {
    const W = 1080, asp = Math.min(1.9, this.canvas.clientHeight / this.canvas.clientWidth), H = Math.round(W * asp), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const cover = (img, iw, ih) => { const k = Math.max(W / iw, H / ih); x.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); };
    if (still) cover(still, still.naturalWidth, still.naturalHeight);
    else if (this.ar && this.video.videoWidth) cover(this.video, this.video.videoWidth, this.video.videoHeight);
    else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c0810'); g.addColorStop(1, '#6a2230'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    this.frame(0); cover(this.canvas, this.canvas.width, this.canvas.height);
    return stamp(c, caption, sub);
  }
}
export function stamp(c, caption, sub) {
  const x = c.getContext('2d'), W = c.width, H = c.height, b = Math.round(W * 0.13);
  x.fillStyle = '#720e1f'; x.fillRect(0, H - b, W, b);
  for (let i = 0; i < 9; i++) { x.fillStyle = '#8f1a2d'; x.beginPath(); x.roundRect(W * (i + 0.28) / 9, H - b - W * 0.012, W * 0.05, W * 0.014, 5); x.fill(); }
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `600 ${W * 0.052}px 'Grenze Gotisch', serif`; x.fillText(caption, W * 0.04, H - b * 0.62, W * 0.92);
  x.font = `500 ${W * 0.026}px 'Alegreya Sans', sans-serif`; x.fillStyle = '#f3d9c4'; x.fillText(sub, W * 0.04, H - b * 0.22, W * 0.92);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
}
