// An old photograph standing in the real view. The past slides in from the left.
import * as THREE from '../vendor/three.module.min.js';
export function oldWindow({ url, w, h, horizon = 0, fold = 0 }, onReady) {
  const g = new THREE.Group(), ratio = w / h, W = 30, H = W / ratio, geo = new THREE.PlaneGeometry(W, H, 40, 60), p = geo.attributes.position, uC = { value: 1 }, uO = { value: 1 };
  if (fold) for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + H / 2) / H; if (v < horizon) p.setZ(i, fold * ((horizon - v) / horizon) ** 1.3); }
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: null }, uC, uO }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uC,uO; varying vec2 v; void main(){ vec4 c=texture2D(map,v); float e=uC*1.24-.12; float a=smoothstep(e+.1,e-.1,v.x); vec2 q=min(v,1.-v); a*=smoothstep(0.,.025,min(q.x,q.y)); gl_FragColor=vec4(c.rgb,a*uO);
#include <colorspace_fragment>
}` });
  new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.uniforms.map.value = t; onReady?.(); });
  const mesh = new THREE.Mesh(geo, m); mesh.position.y = H / 2; g.add(mesh);
  return { group: g, h: H, w: W, view: [0, 0.02], set: (v) => { uC.value = v; }, fade: (v) => { uO.value = v; }, update() {} };
}
