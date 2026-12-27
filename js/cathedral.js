// The brickwright model of Burgos Cathedral (creations/burgos, 11,310 pieces), baked for phones by
// tools/bake.py: boxes, studs and simplified shaped parts, each with the moment it is laid.
// The build runs on the GPU: one number, uP, says how far along the work is.
import * as THREE from '../vendor/three.module.min.js';

let cached;
export const loadCathedral = () => (cached ||= fetch(new URL('./cathedral.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { cached = null; throw e; }));
const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };

function laid(mat, uP, seams) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uP = uP;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT; uniform float uP; varying vec2 vBu; varying vec2 vBs;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBu = uv; vec3 bs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec3 bn = abs(normal);
        vBs = bn.x > .5 ? vec2(bs.z, bs.y) : bn.y > .5 ? vec2(bs.x, bs.z) : vec2(bs.x, bs.y);`)
      .replace('#include <project_vertex>', `float lay = clamp((uP - aT) / .02, 0., 1.);
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); mvPosition.y += 12. * pow(1. - lay, 3.);
        mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;
        if (aT > 0. && lay <= 0.) gl_Position = vec4(2., 2., 2., 1.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBu; varying vec2 vBs;');
    if (seams) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 be = min(vBu, 1. - vBu) * vBs; diffuseColor.rgb *= mix(.55, 1., smoothstep(.01, .07, min(be.x, be.y)));');
  };
  mat.customProgramCacheKey = () => 'laid' + !!seams;
  return mat;
}
export function buildCathedral(D) {
  const g = new THREE.Group(), uP = { value: 0 }, cols = D.colors.map((c) => new THREE.Color(c)), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), v = new THREE.Vector3();
  const add = (geo, d, mat, put) => {
    const p = new Int16Array(bytes(d.p)), c = new Uint8Array(bytes(d.c)), t = new Uint16Array(bytes(d.t)), mesh = new THREE.InstancedMesh(geo, mat, d.n), at = new Float32Array(d.n);
    for (let i = 0; i < d.n; i++) { put(i); m4.setPosition(p[i * 3] / 40, p[i * 3 + 1] / 40, p[i * 3 + 2] / 40); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cols[c[i]]); at[i] = t[i] / 65535; }
    geo.setAttribute('aT', new THREE.InstancedBufferAttribute(at, 1)); mesh.frustumCulled = false; g.add(mesh);
  };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.02, ...o });
  const s = new Int16Array(bytes(D.box.s));
  add(new THREE.BoxGeometry(1, 1, 1), D.box, laid(std(), uP, true), (i) => m4.makeScale(s[i * 3] / 40, s[i * 3 + 1] / 40, s[i * 3 + 2] / 40));
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 6, 1, false).translate(0, 0.1, 0), D.stud, laid(std(), uP), () => m4.identity());
  const flat = laid(std({ flatShading: true, side: THREE.DoubleSide }), uP);
  for (const h of D.shapes) {
    const q = new Int16Array(bytes(h.g)), geo = new THREE.BufferGeometry(), f = new Float32Array(q.length), r = new Uint8Array(bytes(h.r));
    for (let i = 0; i < q.length; i++) f[i] = q[i] / 2000;
    geo.setAttribute('position', new THREE.BufferAttribute(f, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.length / 3 * 2), 2));
    add(geo, h, flat, (i) => { const R = D.rots[r[i]]; m4.set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1); });
  }
  return { group: g, set: (p) => { uP.value = p; } };
}
