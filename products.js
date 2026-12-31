// Refino demo catalogue: every floor's showroom products, real-scale (metres).
// A product is either a real 3D model (model: name of models/<name>.js) or built here in code (build).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dressed, GARMENTS } from './wear.js';
import { PHOTO } from './photo.js';

// ── materials and textures
const texCache = {};
const canvasTex = (key, w, h, draw, repeat = [1, 1], srgb = true) => {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = t);
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const woodTex = () => canvasTex('wood', 512, 512, (g, w, h) => {
  g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    const y = rnd() * h, a = 0.05 + rnd() * 0.12;
    g.strokeStyle = `rgba(60,40,25,${a})`; g.lineWidth = 1 + rnd() * 3; g.beginPath();
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 70 + i) * 4 + Math.sin(x / 23) * 1.5);
    g.stroke();
  }
});
export const weaveTex = () => canvasTex('weave', 256, 256, (g, w, h) => {
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.05})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.06})`; g.fillRect(x, 0, 1, h); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
}, [6, 6]);
const leatherTex = () => canvasTex('leather', 256, 256, (g, w, h) => {
  g.fillStyle = '#dedede'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = rnd(); g.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${0.04 + rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 0, 7); g.fill(); }
}, [3, 3]);
const pegTex = () => canvasTex('peg', 256, 256, (g, w, h) => {
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9a9a9a';
  for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
}, [5, 7]);
const matTex = () => canvasTex('cutmat', 512, 256, (g, w, h) => {
  g.fillStyle = '#2f6b4f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
  for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(255,230,120,0.6)'; g.lineWidth = 2;
  for (let x = 0; x <= w; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
});
const artTex = () => canvasTex('art', 512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d2a44'); gr.addColorStop(0.55, '#7a2234'); gr.addColorStop(1, '#e9b872');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  [['#f5c76b', 0.62, 0.38, 90], ['#ff1f3d', 0.3, 0.62, 120], ['#f4efe6', 0.78, 0.7, 50]].forEach(([c, x, y, r]) => { g.globalAlpha = 0.8; g.fillStyle = c; g.beginPath(); g.arc(x * w, y * h, r, 0, 7); g.fill(); });
  g.globalAlpha = 0.25; for (let i = 0; i < 400; i++) { g.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
}, [1, 1]);
const screenTex = () => canvasTex('screen', 512, 288, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(0.5, '#c2365f'); gr.addColorStop(1, '#2a1846');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(w * 0.68, h * 0.5, 46, 0, 7); g.fill();
  g.fillStyle = '#1a0f2a'; g.beginPath(); g.moveTo(0, h); [[0, 0.72], [0.2, 0.6], [0.38, 0.7], [0.6, 0.55], [0.82, 0.68], [1, 0.6], [1, 1]].forEach(([x, y]) => g.lineTo(x * w, y * h)); g.fill();
});

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, ...o });
const metal = (color = 0xe6e6ea, rough = 0.15) => std(color, { metalness: 1, roughness: rough });
const glassM = () => phys(0xffffff, { roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
const tint = m => { m.userData.tint = true; return m; };
const wood = c => std(c, { map: woodTex(), roughness: 0.42 });
const fabric = c => std(c, { map: weaveTex(), roughness: 0.92 });
const leather = c => phys(c, { map: leatherTex(), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 });

// ── geometry helpers
const rbox = (w, h, d, r = 0.015) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
};
const cyl = (r1, r2, h, s = 32) => new THREE.CylinderGeometry(r1, r2, h, s);
const lathe = (pts, s = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s);

// a leafy pot plant (used as a prop, not a product)
export function plant(scale = 1) {
  const g = new THREE.Group();
  put(g, lathe([[0, 0], [0.16, 0], [0.2, 0.05], [0.22, 0.42], [0.24, 0.44], [0.2, 0.44], [0, 0.4]]), std(0x2a2a2e, { roughness: 0.6 }));
  put(g, cyl(0.19, 0.19, 0.02), std(0x3b2a1e, { roughness: 1 }), 0, 0.41, 0);
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.09, 0.18, 0, 0.42); leaf.quadraticCurveTo(-0.09, 0.18, 0, 0);
  const lg = new THREE.ShapeGeometry(leaf, 8);
  const lm = std(0x3f7d4a, { side: THREE.DoubleSide, roughness: 0.55 }), lm2 = std(0x2f6a3c, { side: THREE.DoubleSide, roughness: 0.55 });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39, tilt = 0.25 + rnd() * 0.75, s = 0.8 + rnd() * 0.7;
    const m = put(g, lg, i % 2 ? lm : lm2, Math.cos(a) * 0.04, 0.42, Math.sin(a) * 0.04);
    m.rotation.set(0, -a + Math.PI / 2, 0); m.rotateX(-tilt); m.scale.setScalar(s);
  }
  g.scale.setScalar(scale);
  return g;
}

// ── procedural products
const B = {
  wear(p) { return dressed(p.wear.kind, p.wear); },
  gondola() {
    const g = new THREE.Group(), body = tint(std(0xf2f2f2, { roughness: 0.4, metalness: 0.2 }));
    put(g, rbox(1.2, 0.12, 0.52, 0.01), std(0x2a2a2e, { roughness: 0.5 }), 0, 0.06, 0);
    put(g, new THREE.BoxGeometry(1.16, 1.62, 0.025), std(0xffffff, { map: pegTex(), roughness: 0.5 }), 0, 0.95, -0.22);
    [-0.59, 0.59].forEach(x => put(g, rbox(0.04, 1.75, 0.06, 0.006), body, x, 0.875, -0.22));
    const items = [0xff1f3d, 0x2a6fdb, 0xf5c76b, 0x1d9a6c, 0xf4f4f5, 0x8b5cf6, 0x111827];
    for (let k = 0; k < 4; k++) {
      const y = 0.32 + k * 0.4;
      put(g, rbox(1.16, 0.025, 0.42, 0.005), body, 0, y, -0.01);
      put(g, new THREE.BoxGeometry(1.16, 0.035, 0.01), std(0xff1f3d, { roughness: 0.4 }), 0, y + 0.005, 0.2);
      for (let x = -0.5; x < 0.52; x += 0.13 + rnd() * 0.04) {
        const c = items[Math.floor(rnd() * items.length)], hh = 0.12 + rnd() * 0.16;
        if (rnd() > 0.45) put(g, rbox(0.1, hh, 0.16, 0.01), std(c, { roughness: 0.35 }), x, y + 0.012 + hh / 2, 0);
        else put(g, lathe([[0, 0], [0.04, 0], [0.042, 0.02], [0.042, hh * 0.7], [0.02, hh * 0.85], [0.016, hh], [0, hh]], 24), phys(c, { roughness: 0.2, clearcoat: 0.6 }), x, y + 0.012, 0);
      }
    }
    return g;
  },
  rail() {
    const g = new THREE.Group(), m = tint(metal(0xe6e6ea, 0.12));
    [-0.62, 0.62].forEach(x => {
      put(g, rbox(0.06, 0.04, 0.5, 0.01), m, x, 0.06, 0);
      [-0.22, 0.22].forEach(z => put(g, new THREE.SphereGeometry(0.035, 16, 12), std(0x18181b, { roughness: 0.4 }), x, 0.035, z));
      put(g, cyl(0.016, 0.016, 1.5), m, x, 0.83, 0);
    });
    put(g, cyl(0.014, 0.014, 1.3), m, 0, 1.58, 0, 0, 0, Math.PI / 2);
    const shirt = new THREE.Shape();
    [[0, 0.02], [0.09, 0], [0.2, -0.04], [0.28, -0.25], [0.2, -0.29], [0.15, -0.18], [0.15, -0.74], [-0.15, -0.74], [-0.15, -0.18], [-0.2, -0.29], [-0.28, -0.25], [-0.2, -0.04], [-0.09, 0]].forEach(([x, y], i) => (i ? shirt.lineTo(x, y) : shirt.moveTo(x, y)));
    const sg = new THREE.ExtrudeGeometry(shirt, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3, curveSegments: 4 });
    sg.translate(0, 0, -0.02);
    const cols = [0xf4efe6, 0x1f2a44, 0x8b1a24, 0x6b7a5a, 0xd9c3a0, 0x2b2b2f, 0x7a8fb0];
    cols.forEach((c, i) => {
      const x = -0.5 + i * 0.165, h = new THREE.Group(); h.position.set(x, 1.56, 0); h.rotation.y = Math.PI / 2 + (rnd() - 0.5) * 0.2; g.add(h);
      put(h, new THREE.TorusGeometry(0.02, 0.003, 6, 16, Math.PI * 1.4), metal(0xcccccc), 0, 0.02, 0, 0, 0, -0.6);
      put(h, new THREE.TorusGeometry(0.18, 0.006, 6, 24, Math.PI * 0.6), std(0x6b4a2f, { roughness: 0.5 }), 0, -0.14, 0, 0, 0, Math.PI * 0.2);
      put(h, sg, fabric(c), 0, -0.06, 0);
    });
    return g;
  },
  counter() {
    const g = new THREE.Group(), fr = tint(metal(0xd9b46a, 0.2));
    put(g, rbox(1.4, 0.3, 0.6, 0.01), wood(0x2a1d15), 0, 0.15, 0);
    put(g, rbox(1.4, 0.02, 0.6, 0.004), std(0xf4f1ec, { roughness: 0.15 }), 0, 0.31, 0);
    const gl = glassM();
    put(g, new THREE.BoxGeometry(1.38, 0.62, 0.004), gl, 0, 0.63, 0.298);
    put(g, new THREE.BoxGeometry(1.38, 0.62, 0.004), gl, 0, 0.63, -0.298);
    put(g, new THREE.BoxGeometry(0.004, 0.62, 0.6), gl, -0.69, 0.63, 0); put(g, new THREE.BoxGeometry(0.004, 0.62, 0.6), gl, 0.69, 0.63, 0);
    put(g, new THREE.BoxGeometry(1.38, 0.008, 0.6), gl, 0, 0.94, 0); put(g, new THREE.BoxGeometry(1.36, 0.006, 0.56), gl, 0, 0.62, 0);
    for (const y of [0.32, 0.94]) for (const z of [-0.3, 0.3]) put(g, new THREE.BoxGeometry(1.4, 0.012, 0.012), fr, 0, y, z);
    for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) put(g, new THREE.BoxGeometry(0.012, 0.62, 0.012), fr, x, 0.63, z);
    put(g, new THREE.BoxGeometry(1.3, 0.01, 0.02), std(0xffffff, { emissive: 0xfff1d0, emissiveIntensity: 2 }), 0, 0.93, -0.26);
    for (let i = 0; i < 5; i++) {
      const x = -0.52 + i * 0.26;
      put(g, rbox(0.16, 0.05, 0.12, 0.01), std(0x111827, { roughness: 0.9 }), x, 0.355, 0);
      put(g, new THREE.TorusGeometry(0.035, 0.008, 12, 32), metal(i % 2 ? 0xd9b46a : 0xe6e6ea, 0.15), x, 0.42, 0, 0.5, 0, 0);
      put(g, rbox(0.14, 0.04, 0.1, 0.01), std(0x7a1a28, { roughness: 0.8 }), x, 0.645, 0);
      put(g, new THREE.SphereGeometry(0.012, 12, 10), phys(0xffffff, { roughness: 0, metalness: 0, clearcoat: 1, transmission: 0 }), x, 0.675, 0);
    }
    return g;
  },
  desk() {
    const g = new THREE.Group(), w = tint(wood(0x6b4528)), leg = metal(0x2a2a2e, 0.35);
    put(g, rbox(1.8, 0.05, 0.85, 0.012), w, 0, 0.745, 0);
    put(g, rbox(0.46, 0.7, 0.8, 0.01), w, -0.62, 0.36, 0);
    for (let k = 0; k < 3; k++) { put(g, new THREE.BoxGeometry(0.4, 0.002, 0.01), std(0x111111), -0.62, 0.24 + k * 0.2, 0.401); put(g, rbox(0.12, 0.015, 0.015, 0.005), metal(), -0.62, 0.3 + k * 0.2, 0.41); }
    put(g, rbox(0.04, 0.72, 0.78, 0.01), leg, 0.86, 0.36, 0);
    put(g, rbox(1.2, 0.4, 0.02, 0.005), w, 0.2, 0.5, -0.38);
    put(g, rbox(0.7, 0.006, 0.42, 0.004), leather(0x1c1c1f), 0.1, 0.772, 0.12);
    const lap = new THREE.Group(); lap.position.set(0.1, 0.775, 0.05); g.add(lap);
    put(lap, rbox(0.34, 0.015, 0.24, 0.006), metal(0xc9ccd1, 0.3), 0, 0.008, 0);
    const scr = put(lap, rbox(0.34, 0.23, 0.01, 0.006), metal(0xc9ccd1, 0.3), 0, 0.12, -0.12, -0.25);
    put(scr, new THREE.PlaneGeometry(0.31, 0.2), std(0x000000, { emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 0.9 }), 0, 0, 0.0055);
    put(g, cyl(0.035, 0.03, 0.1), leather(0x1c1c1f), -0.6, 0.82, -0.2);
    for (let i = 0; i < 3; i++) put(g, cyl(0.004, 0.004, 0.14, 8), std([0xff1f3d, 0x111111, 0xf5c76b][i]), -0.6 + (i - 1) * 0.012, 0.88, -0.2, 0.15 * (i - 1), 0, 0.1);
    return g;
  },
  chair() {
    const g = new THREE.Group(), lt = tint(leather(0x1c1c1f)), m = metal(0xd4d4d8, 0.18);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, arm = new THREE.Group(); arm.rotation.y = a; g.add(arm);
      put(arm, rbox(0.3, 0.035, 0.05, 0.012), m, 0.15, 0.08, 0, 0, 0, 0.12);
      put(arm, new THREE.SphereGeometry(0.03, 16, 12), std(0x111111, { roughness: 0.4 }), 0.3, 0.03, 0);
    }
    put(g, cyl(0.025, 0.025, 0.32), m, 0, 0.26, 0);
    put(g, rbox(0.4, 0.04, 0.38, 0.01), std(0x111111), 0, 0.43, 0);
    put(g, rbox(0.54, 0.1, 0.52, 0.045), lt, 0, 0.5, 0.02);
    const back = new THREE.Group(); back.position.set(0, 0.56, -0.24); back.rotation.x = -0.14; g.add(back);
    put(back, rbox(0.06, 0.18, 0.04, 0.01), m, 0, 0.06, -0.02);
    put(back, rbox(0.5, 0.62, 0.09, 0.04), lt, 0, 0.42, 0);
    for (let k = 0; k < 4; k++) put(back, rbox(0.46, 0.005, 0.005, 0.002), std(0x0a0a0a), 0, 0.22 + k * 0.13, 0.047);
    put(back, rbox(0.32, 0.15, 0.08, 0.035), lt, 0, 0.83, 0.02);
    [-0.29, 0.29].forEach(x => { put(g, rbox(0.03, 0.2, 0.04, 0.01), m, x, 0.62, 0); put(g, rbox(0.07, 0.03, 0.26, 0.012), std(0x111111, { roughness: 0.5 }), x, 0.73, 0.03); });
    return g;
  },
  bookcase() {
    const g = new THREE.Group(), w = tint(wood(0x6b4528));
    put(g, rbox(1.0, 2.0, 0.02, 0.005), w, 0, 1.0, -0.16);
    [-0.49, 0.49].forEach(x => put(g, rbox(0.03, 2.0, 0.34, 0.006), w, x, 1.0, 0));
    const cols = [0x7a1a28, 0x1f2a44, 0xd9c3a0, 0x2b2b2f, 0x3b5a46, 0xb7892f, 0xf4efe6];
    for (let k = 0; k < 6; k++) {
      const y = 0.02 + k * 0.39;
      put(g, rbox(0.96, 0.025, 0.32, 0.005), w, 0, y, 0);
      if (k === 5) break;
      let x = -0.44;
      while (x < 0.36) {
        if (rnd() < 0.14 && x < 0.2) { put(g, lathe([[0, 0], [0.05, 0], [0.07, 0.08], [0.04, 0.16], [0.03, 0.2], [0, 0.2]]), phys(0xf4efe6, { roughness: 0.2, clearcoat: 1 }), x + 0.06, y + 0.012, 0); x += 0.16; continue; }
        const bw = 0.025 + rnd() * 0.03, bh = 0.2 + rnd() * 0.12;
        put(g, rbox(bw, bh, 0.22, 0.004), std(cols[Math.floor(rnd() * cols.length)], { roughness: 0.75 }), x, y + 0.012 + bh / 2, 0.02);
        x += bw + 0.004;
      }
    }
    return g;
  },
  mirror() {
    const g = new THREE.Group(), gm = tint(metal(0xd9b46a, 0.22));
    const f = new THREE.Group(); f.position.y = 1.4; g.add(f);
    put(f, new THREE.CircleGeometry(0.4, 64), std(0xffffff, { metalness: 1, roughness: 0.02 }), 0, 0, 0.012);
    put(f, new THREE.TorusGeometry(0.42, 0.03, 16, 96), gm);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, L = i % 2 ? 0.12 : 0.2; const r = put(f, rbox(0.012, L, 0.012, 0.004), gm, Math.cos(a) * (0.45 + L / 2), Math.sin(a) * (0.45 + L / 2), -0.005); r.rotation.z = a - Math.PI / 2; }
    put(g, cyl(0.012, 0.012, 1.3, 12), metal(0x2a2a2e), 0, 0.65, -0.05);
    put(g, cyl(0.18, 0.2, 0.03), metal(0x2a2a2e, 0.3), 0, 0.015, -0.05);
    return g;
  },
  painting() {
    const g = new THREE.Group();
    const easel = std(0x8a6a48, { map: woodTex(), roughness: 0.5 });
    [[-0.32, 0.18], [0.32, 0.18]].forEach(([x, z]) => put(g, rbox(0.035, 1.7, 0.035, 0.006), easel, x * 0.8, 0.85, z * 0.3, 0.12, 0, -x * 0.12));
    put(g, rbox(0.035, 1.6, 0.035, 0.006), easel, 0, 0.8, -0.28, -0.3);
    put(g, rbox(0.7, 0.04, 0.08, 0.008), easel, 0, 0.72, 0.1);
    const art = new THREE.Group(); art.position.set(0, 1.12, 0.07); art.rotation.x = -0.12; g.add(art);
    put(art, rbox(0.84, 0.64, 0.04, 0.008), tint(metal(0xd9b46a, 0.3)), 0, 0, -0.02);
    put(art, new THREE.PlaneGeometry(0.76, 0.56), std(0xffffff, { map: artTex(), roughness: 0.8 }), 0, 0, 0.001);
    return g;
  },
  handbag() {
    const g = new THREE.Group(), lt = tint(leather(0x8b1a24)), gd = metal(0xd9b46a, 0.2);
    // a trapezoid body: wider at the base, slimmer at the top
    const bg = rbox(0.34, 0.24, 0.13, 0.04), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const k = (bp.getY(i) + 0.12) / 0.24; bp.setX(i, bp.getX(i) * (1 - 0.18 * k)); bp.setZ(i, bp.getZ(i) * (1 - 0.3 * k)); }
    bg.computeVertexNormals();
    put(g, bg, lt, 0, 0.12, 0);
    const fg = rbox(0.29, 0.11, 0.012, 0.005); put(g, fg, lt, 0, 0.19, 0.052, -0.18);
    put(g, rbox(0.045, 0.03, 0.012, 0.005), gd, 0, 0.145, 0.066);
    put(g, new THREE.TorusGeometry(0.08, 0.009, 12, 32, Math.PI), lt, 0, 0.245, 0);
    [-0.08, 0.08].forEach(x => put(g, new THREE.TorusGeometry(0.012, 0.004, 8, 16), gd, x, 0.245, 0, 0, Math.PI / 2, 0));
    return g;
  },
  hat() {
    const g = new THREE.Group(), fe = tint(std(0x6b6b70, { map: weaveTex(), roughness: 0.95 }));
    put(g, lathe([[0, 0.012], [0.11, 0.012], [0.17, 0.004], [0.2, 0.012], [0.2, 0.02], [0.17, 0.014], [0.11, 0.022], [0.1, 0.03], [0.104, 0.1], [0.098, 0.15], [0.075, 0.172], [0.04, 0.165], [0.015, 0.152], [0, 0.155]], 64), fe);
    put(g, cyl(0.1035, 0.1005, 0.032, 64), std(0x1a1a1a, { roughness: 0.6 }), 0, 0.047, 0);
    return g;
  },
  fridge() {
    const g = new THREE.Group(), st = tint(std(0xc9ccd1, { metalness: 0.85, roughness: 0.32 })), h = metal(0xeeeeee, 0.12);
    put(g, rbox(0.9, 1.78, 0.7, 0.03), st, 0, 0.9, 0);
    put(g, new THREE.BoxGeometry(0.004, 1.74, 0.02), std(0x111111), 0, 0.9, 0.351);
    [-0.04, 0.04].forEach(x => put(g, rbox(0.022, 0.9, 0.03, 0.01), h, x, 1.0, 0.38));
    put(g, rbox(0.2, 0.3, 0.01, 0.02), std(0x18181b, { roughness: 0.2 }), -0.22, 1.12, 0.352);
    put(g, new THREE.PlaneGeometry(0.1, 0.04), std(0x000000, { emissive: 0x6ec3ff, emissiveIntensity: 1.5 }), -0.22, 1.22, 0.358);
    put(g, rbox(0.9, 0.06, 0.68, 0.01), std(0x18181b), 0, 0.03, 0);
    return g;
  },
  washer() {
    const g = new THREE.Group(), body = tint(phys(0xf4f4f5, { roughness: 0.25, clearcoat: 0.6 }));
    put(g, rbox(0.6, 0.85, 0.6, 0.03), body, 0, 0.425, 0);
    put(g, rbox(0.58, 0.12, 0.02, 0.01), std(0xe4e4e7, { roughness: 0.3 }), 0, 0.77, 0.3);
    put(g, cyl(0.035, 0.035, 0.03), metal(), 0.18, 0.77, 0.315, Math.PI / 2);
    put(g, new THREE.PlaneGeometry(0.14, 0.04), std(0x000000, { emissive: 0x7dd3fc, emissiveIntensity: 1.4 }), -0.05, 0.77, 0.322);
    put(g, new THREE.TorusGeometry(0.2, 0.03, 20, 64), metal(0xd4d4d8, 0.15), 0, 0.4, 0.305);
    put(g, new THREE.CircleGeometry(0.19, 48), glassM(), 0, 0.4, 0.315);
    put(g, cyl(0.17, 0.17, 0.25, 48, 1, true), std(0x9ca3af, { metalness: 0.9, roughness: 0.3, side: THREE.BackSide }), 0, 0.4, 0.17, Math.PI / 2);
    put(g, new THREE.CircleGeometry(0.17, 48), std(0x6b7280, { metalness: 0.9, roughness: 0.35 }), 0, 0.4, 0.05);
    return g;
  },
  tv() {
    const g = new THREE.Group();
    put(g, rbox(1.3, 0.76, 0.03, 0.008), std(0x0b0b0e, { roughness: 0.25, metalness: 0.4 }), 0, 0.9, 0);
    put(g, new THREE.PlaneGeometry(1.27, 0.72), std(0x000000, { emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 1, roughness: 0.1 }), 0, 0.9, 0.016);
    put(g, cyl(0.03, 0.03, 0.5, 16), metal(0x2a2a2e, 0.3), 0, 0.27, -0.03);
    put(g, rbox(0.4, 0.02, 0.25, 0.008), metal(0x2a2a2e, 0.3), 0, 0.01, -0.03);
    return g;
  },
  sewing() {
    const g = new THREE.Group(), en = tint(phys(0xf4f4f5, { roughness: 0.2, clearcoat: 1 })), m = metal(0xd4d4d8, 0.2);
    put(g, rbox(1.2, 0.04, 0.6, 0.008), std(0xe8e4dc, { roughness: 0.35 }), 0, 0.76, 0);
    [-0.55, 0.55].forEach(x => { put(g, rbox(0.04, 0.74, 0.04, 0.006), metal(0x3a3a3e, 0.4), x, 0.37, -0.25); put(g, rbox(0.04, 0.74, 0.04, 0.006), metal(0x3a3a3e, 0.4), x, 0.37, 0.25); put(g, rbox(0.04, 0.04, 0.54, 0.006), metal(0x3a3a3e, 0.4), x, 0.08, 0); });
    put(g, rbox(0.3, 0.02, 0.18, 0.006), std(0x18181b), 0.1, 0.06, 0.1, 0.25);
    put(g, rbox(0.22, 0.16, 0.18, 0.02), std(0x27272a, { metalness: 0.5, roughness: 0.4 }), 0.3, 0.62, -0.05);
    const head = new THREE.Shape();
    [[-0.26, 0], [0.22, 0], [0.22, 0.3], [-0.2, 0.3], [-0.26, 0.26], [-0.26, 0.2], [-0.2, 0.2], [-0.2, 0.06], [-0.26, 0.06]].forEach(([x, y], i) => (i ? head.lineTo(x, y) : head.moveTo(x, y)));
    const hole = new THREE.Path(); [[-0.12, 0.06], [0.13, 0.06], [0.13, 0.22], [-0.12, 0.22]].forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y))); head.holes.push(hole);
    const hg = new THREE.ExtrudeGeometry(head, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 });
    hg.translate(0, 0, -0.07);
    put(g, hg, en, 0, 0.78, 0);
    put(g, rbox(0.5, 0.03, 0.2, 0.008), m, 0, 0.795, 0);
    put(g, cyl(0.07, 0.07, 0.04, 32), std(0x27272a, { metalness: 0.4, roughness: 0.4 }), 0.27, 0.98, 0, 0, 0, Math.PI / 2);
    put(g, cyl(0.004, 0.004, 0.08, 8), m, -0.23, 0.82, 0.05);
    put(g, cyl(0.02, 0.02, 0.05, 20), std(0xff1f3d, { roughness: 0.8 }), 0.05, 1.12, 0);
    put(g, cyl(0.003, 0.003, 0.08, 6), m, 0.05, 1.12, 0);
    return g;
  },
  bolts() {
    const g = new THREE.Group(), fr = metal(0x3a3a3e, 0.4);
    [-0.5, 0.5].forEach(x => { put(g, rbox(0.04, 1.3, 0.04, 0.006), fr, x, 0.65, -0.22); put(g, rbox(0.04, 1.3, 0.04, 0.006), fr, x, 0.65, 0.22); });
    const cols = [0x8b1a24, 0x1f2a44, 0xd9c3a0, 0x3b5a46, 0xf4efe6, 0x2b2b2f, 0xc2410c, 0x7a8fb0, 0xe9a8b8];
    [0.25, 0.65, 1.05].forEach((y, row) => {
      put(g, rbox(1.04, 0.02, 0.48, 0.005), fr, 0, y - 0.13, 0);
      for (let i = 0; i < 3; i++) {
        const z = -0.14 + i * 0.14, c = cols[row * 3 + i];
        put(g, cyl(0.065, 0.065, 0.96, 40), fabric(c), 0, y - 0.05, z, 0, 0, Math.PI / 2);
        [-0.485, 0.485].forEach(x => put(g, cyl(0.02, 0.02, 0.01, 16), std(0xc8a97a, { roughness: 0.9 }), x, y - 0.05, z, 0, 0, Math.PI / 2));
      }
    });
    return g;
  },
  dressform() {
    const g = new THREE.Group(), lin = tint(std(0xe9dcc4, { map: weaveTex(), roughness: 0.95 }));
    const t = put(g, lathe([[0, 0], [0.13, 0], [0.16, 0.06], [0.15, 0.16], [0.12, 0.28], [0.15, 0.42], [0.17, 0.5], [0.14, 0.6], [0.06, 0.66], [0.045, 0.72], [0, 0.72]], 48), lin, 0, 0.82, 0);
    t.scale.set(1, 1, 0.72);
    put(g, cyl(0.05, 0.05, 0.02, 24), wood(0x5b3a24), 0, 1.55, 0);
    put(g, cyl(0.012, 0.012, 0.82, 12), metal(0x2a2a2e, 0.3), 0, 0.41, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; put(g, rbox(0.32, 0.02, 0.03, 0.008), metal(0x2a2a2e, 0.3), Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14, 0, -a, 0); }
    put(g, new THREE.TorusGeometry(0.1, 0.006, 8, 40, Math.PI * 1.2), std(0xf5c76b, { roughness: 0.6 }), 0, 1.38, 0.02, Math.PI / 2.4, 0, 0.3);
    return g;
  },
  cutting() {
    const g = new THREE.Group();
    put(g, rbox(2.0, 0.05, 0.95, 0.01), std(0xe8e4dc, { roughness: 0.35 }), 0, 0.88, 0);
    [[-0.95, -0.42], [0.95, -0.42], [-0.95, 0.42], [0.95, 0.42]].forEach(([x, z]) => put(g, rbox(0.05, 0.86, 0.05, 0.008), metal(0x3a3a3e, 0.4), x, 0.43, z));
    put(g, rbox(1.85, 0.4, 0.8, 0.01), wood(0xb58a5a), 0, 0.25, 0).scale.set(1, 1, 1);
    put(g, new THREE.BoxGeometry(1.8, 0.004, 0.86), std(0xffffff, { map: matTex(), roughness: 0.7 }), 0, 0.908, 0);
    const cloth = new THREE.PlaneGeometry(1.1, 0.7, 20, 12);
    const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.004 + (p.getX(i) > 0.4 ? (p.getX(i) - 0.4) * 0.05 : 0)); cloth.computeVertexNormals();
    put(g, cloth, fabric(0x8b1a24), -0.2, 0.915, 0, -Math.PI / 2);
    put(g, cyl(0.07, 0.07, 0.9, 40), fabric(0x8b1a24), 0.6, 0.98, 0, Math.PI / 2, 0, 0);
    put(g, rbox(0.6, 0.004, 0.04, 0.002), metal(0xd4d4d8, 0.2), -0.2, 0.922, 0.38);
    const sc = new THREE.Group(); sc.position.set(0.15, 0.92, 0.25); sc.rotation.y = 0.6; g.add(sc);
    [-0.2, 0.2].forEach(a => { const b = put(sc, rbox(0.18, 0.004, 0.018, 0.002), metal(0xe6e6ea, 0.1), 0.09, 0, 0, 0, a, 0); put(sc, new THREE.TorusGeometry(0.025, 0.007, 8, 20), std(0xff1f3d, { roughness: 0.4 }), -0.03, 0, a * 0.18, Math.PI / 2, 0, 0); });
    return g;
  },
};

// variant colours for code-built products: name + colour (+ optional metal/rough)
const V = {
  shelf: [{ n: 'سفید', c: 0xf2f2f2 }, { n: 'طوسی', c: 0x8a8f98 }, { n: 'مشکی', c: 0x2a2a2e }],
  metal: [{ n: 'کروم', c: 0xe6e6ea, m: 1, r: 0.12 }, { n: 'طلایی', c: 0xd9b46a, m: 1, r: 0.2 }, { n: 'مشکی مات', c: 0x2a2a2e, m: 0.6, r: 0.5 }],
  wood: [{ n: 'گردویی', c: 0x6b4528 }, { n: 'بلوطی', c: 0xb58a5a }, { n: 'مشکی', c: 0x2a2522 }],
  leather: [{ n: 'مشکی', c: 0x1c1c1f }, { n: 'قهوه‌ای', c: 0x5a3420 }, { n: 'کرم', c: 0xd8c6a8 }],
  bag: [{ n: 'زرشکی', c: 0x8b1a24 }, { n: 'مشکی', c: 0x1c1c1f }, { n: 'کرم', c: 0xd9c3a0 }, { n: 'زیتونی', c: 0x4d5a2c }],
  hat: [{ n: 'طوسی', c: 0x6b6b70 }, { n: 'قهوه‌ای', c: 0x6a4a2f }, { n: 'مشکی', c: 0x232326 }],
  appliance: [{ n: 'استیل', c: 0xc9ccd1, m: 0.85, r: 0.32 }, { n: 'سفید', c: 0xf4f4f5, m: 0, r: 0.25 }, { n: 'مشکی', c: 0x232326, m: 0.5, r: 0.3 }],
  enamel: [{ n: 'سفید', c: 0xf4f4f5 }, { n: 'سبز یشمی', c: 0x2f6f64 }, { n: 'مشکی', c: 0x1c1c1f }],
  linen: [{ n: 'کرم', c: 0xe9dcc4 }, { n: 'مشکی', c: 0x2b2b2f }],
  gold: [{ n: 'طلایی', c: 0xd9b46a, m: 1, r: 0.22 }, { n: 'نقره‌ای', c: 0xe6e6ea, m: 1, r: 0.15 }],
};
export const MODEL_COLOR_FA = { Champagne: 'شامپاینی', Navy: 'سرمه‌ای', Gray: 'طوسی', Black: 'مشکی', 'Pale Pink': 'صورتی روشن', 'Mango Velvet': 'نارنجی', 'Peacock Velvet': 'آبی طاووسی', Beach: 'ساحلی', Midnight: 'نیمه‌شب', Street: 'خیابانی', midnight: 'سرمه‌ای', beach: 'ساحلی', street: 'طوسی خیابانی' };

const W8 = 'Wayfair · Eric Chadwick · CC BY 4.0';
// pos: [x, z] on the floor of a 9 × 7 m room; plinth: height of a display stand for small things
export const CATALOG = {
  shelf: [
    { id: 'gondola', build: 'gondola', short: 'قفسه گوندولا', name: 'قفسه‌ی فروشگاهی گوندولا', price: '۱۴٬۸۰۰٬۰۰۰', mat: 'ورق فولادی رنگ کوره‌ای، پشت‌بند سوراخ‌دار', desc: 'قفسه‌ی یک‌طرفه با چهار طبقه‌ی قابل تنظیم و لبه‌ی قیمت‌گذاری؛ مناسب سوپرمارکت و فروشگاه.', pos: [-2.6, -2.6], ry: 0, variants: V.shelf },
    { id: 'rail', build: 'rail', short: 'رگال استیل', name: 'رگال لباس استیل چرخ‌دار', price: '۶٬۲۰۰٬۰۰۰', mat: 'لوله‌ی استیل، چرخ لاستیکی', desc: 'رگال دوپایه با میله‌ی ۱۳۰ سانتی و چهار چرخ قفل‌دار؛ برای بوتیک و انبار.', pos: [0.2, -2.4], ry: 0, variants: V.metal },
    { id: 'counter', build: 'counter', short: 'ویترین شیشه‌ای', name: 'ویترین شیشه‌ای جواهر و ساعت', price: '۲۲٬۵۰۰٬۰۰۰', mat: 'شیشه‌ی سکوریت، قاب فلزی، نور ال‌ای‌دی', desc: 'ویترین ایستاده با طبقه‌ی شیشه‌ای و نور داخلی؛ برای طلا، ساعت و اکسسوری.', pos: [-0.6, 0.6], ry: 0, variants: V.gold },
    { id: 'fridge-d', model: 'fridge', short: 'یخچال ویترینی', name: 'یخچال ویترینی تک‌در', price: '۴۸٬۰۰۰٬۰۰۰', mat: 'بدنه‌ی فلزی، درب شیشه‌ای دوجداره', desc: 'یخچال ایستاده‌ی فروشگاهی با نور داخلی و طبقه‌های قابل تنظیم.', pos: [2.9, -2.5], ry: 0, credit: 'Darmstadt Graphics Group · Eric Chadwick · Sean Thomas · CC BY 4.0' },
  ],
  office: [
    { id: 'desk', build: 'desk', short: 'میز مدیریت', name: 'میز مدیریت با کشوی کناری', price: '۳۹٬۰۰۰٬۰۰۰', mat: 'روکش چوب طبیعی، پایه‌ی فلزی', desc: 'میز ۱۸۰ سانتی با فایل سه‌کشو و صفحه‌ی چرمی تحریر.', pos: [-1.2, -1.6], ry: 0, variants: V.wood },
    { id: 'chair', build: 'chair', short: 'صندلی مدیریتی', name: 'صندلی مدیریتی ارگونومیک', price: '۱۸٬۵۰۰٬۰۰۰', mat: 'چرم مصنوعی درجه‌یک، پایه‌ی آلومینیومی', desc: 'پشتی بلند با پشت‌سری، جک گازی و چرخ‌های نرم.', pos: [-1.0, -0.7], ry: Math.PI, variants: V.leather },
    { id: 'bookcase', build: 'bookcase', short: 'کتابخانه', name: 'کتابخانه‌ی اداری', price: '۲۱٬۰۰۰٬۰۰۰', mat: 'ام‌دی‌اف با روکش چوب', desc: 'کتابخانه‌ی دو متری با پنج طبقه؛ مناسب اتاق مدیریت.', pos: [2.4, -3.0], ry: 0, variants: V.wood },
    { id: 'desklamp', model: 'desklamp', short: 'آباژور', name: 'آباژور پایه‌برنجی', price: '۹٬۲۰۰٬۰۰۰', mat: 'پایه‌ی برنجی، کلاهک شیشه‌ای', desc: 'آباژور ایستاده با پایه‌ی پیچان؛ نور گرم برای اتاق کار.', pos: [3.2, 0.2], ry: -0.6, credit: 'DGG · CC BY 4.0' },
  ],
  decor: [
    { id: 'mirror', build: 'mirror', short: 'آینه', name: 'آینه‌ی خورشیدی ایستاده', price: '۱۲٬۸۰۰٬۰۰۰', mat: 'آینه‌ی کریستال، قاب فلزی', desc: 'آینه‌ی گرد با قاب خورشیدی و پایه‌ی فلزی.', pos: [-3.3, -2.6], ry: 0.3, variants: V.gold },
    { id: 'painting', build: 'painting', short: 'تابلو', name: 'تابلو نقاشی آبستره روی سه‌پایه', price: '۸٬۵۰۰٬۰۰۰', mat: 'رنگ روغن روی بوم، قاب طلایی', desc: 'تابلوی ۷۶ × ۵۶ سانتی با سه‌پایه‌ی چوبی.', pos: [-1.6, -2.7], ry: 0.1 },
    { id: 'vase', model: 'vase', short: 'گلدان شیشه‌ای', name: 'جفت گلدان شیشه‌ای با گل', price: '۲٬۴۰۰٬۰۰۰', mat: 'شیشه‌ی دست‌ساز', desc: 'دو گلدان پایه‌دار شیشه‌ای برای میز و طاقچه.', pos: [0.0, -2.4], ry: 0, plinth: 1.0, credit: 'Eric Chadwick · Rico Cilliers · CC0' },
    { id: 'dish', model: 'dish', short: 'ظرف سرو', name: 'ظرف سرو با درپوش شیشه‌ای', price: '۳٬۹۰۰٬۰۰۰', mat: 'شیشه‌ی رنگین‌کمانی، سینی فلزی', desc: 'ظرف پذیرایی با درپوش گنبدی؛ برای آجیل و شیرینی.', pos: [1.3, -2.4], ry: 0, plinth: 0.9, credit: W8 },
    { id: 'barnlamp', model: 'barnlamp', short: 'چراغ دیواری', name: 'چراغ دیواری مسی', price: '۵٬۶۰۰٬۰۰۰', mat: 'مس صیقلی', desc: 'چراغ دیواری صنعتی با بازوی متحرک.', pos: [2.5, -2.4], ry: -0.3, plinth: 1.3, credit: W8 },
    { id: 'plant', model: 'plant', short: 'گیاه', name: 'گیاه آپارتمانی با گلدان سفالی', price: '۱٬۹۰۰٬۰۰۰', mat: 'گلدان سفال، گیاه طبیعی', desc: 'گیاه سینگونیوم در گلدان سفالی دست‌ساز.', pos: [3.4, -0.6], ry: 0, credit: 'Darmstadt Graphics Group · Eric Chadwick · Rico Cilliers · CC BY 4.0' },
    { id: 'lantern', model: 'lantern', short: 'فانوس پایه‌دار', name: 'فانوس پایه‌دار چوبی', price: '۷٬۲۰۰٬۰۰۰', mat: 'چوب و فلز، فانوس شیشه‌ای', desc: 'پایه‌چراغ فانوسی برای حیاط، ورودی و کافه.', pos: [-3.4, 0.6], ry: 0.8, h: 2.3, credit: 'Frank Galligan · Microsoft · CC0' },
  ],
  boutique: [
    { id: 'shoe', model: 'shoe', short: 'کفش ورزشی', name: 'کفش ورزشی بافتنی', price: '۴٬۸۰۰٬۰۰۰', mat: 'رویه‌ی بافتنی، زیره‌ی فوم', desc: 'کفش سبک روزمره با رویه‌ی تنفس‌پذیر؛ در سه طرح رنگی.', pos: [-1.3, 0.85], ry: 0.4, plinth: 1.0, credit: 'Shopify · CC BY 4.0' },
    { id: 'handbag', build: 'handbag', short: 'کیف دستی', name: 'کیف دستی چرم', price: '۷٬۹۰۰٬۰۰۰', mat: 'چرم طبیعی، یراق طلایی', desc: 'کیف دستی با درِ برگردان و دسته‌ی چرمی؛ در چهار رنگ.', pos: [0.1, 0.85], ry: -0.3, plinth: 1.0, variants: V.bag },
    { id: 'hat', build: 'hat', short: 'کلاه شاپو', name: 'کلاه شاپو نمدی', price: '۲٬۶۰۰٬۰۰۰', mat: 'نمد پشم، نوار ساتن', desc: 'کلاه کلاسیک لبه‌دار با نوار مشکی.', pos: [1.5, 0.85], ry: 0.3, plinth: 1.1, variants: V.hat },
    { id: 'coat-b', build: 'photo', photo: { kind: 'coat' }, tryon: true, short: 'پالتو بلند', name: 'پالتو بلند یقه‌کت زنانه', price: '۶٬۹۰۰٬۰۰۰', mat: 'فاستونی پشم، آستر ساتن', desc: 'پالتو دوطرفه با یقه‌ی کت و سرآستین برگردان؛ سایز S تا XXL.', pos: [-4.19, -2.31], ry: Math.PI / 2, display: 'hang', hh: 1.0, lift: 0.80, variants: PHOTO.coat.colors },
    { id: 'top-b', start: 1, build: 'photo', photo: { kind: 'top' }, tryon: true, short: 'بلوز یقه‌گرد', name: 'بلوز یقه‌گرد کش', price: '۱٬۲۰۰٬۰۰۰', mat: 'ویسکوز کش‌دار', desc: 'بلوز آستین‌بلند جذب با یقه‌ی گرد؛ سایز S تا XXL.', pos: [4.4, -1.69], ry: -Math.PI / 2, display: 'fold', lift: 1.02, variants: PHOTO.top.colors },
    { id: 'wide-b', start: 1, build: 'photo', photo: { kind: 'wide' }, tryon: true, short: 'شلوار پاچه‌گشاد', name: 'شلوار پاچه‌گشاد فاق‌بلند', price: '۲٬۸۰۰٬۰۰۰', mat: 'کرپ مازراتی', desc: 'شلوار فاق‌بلند با پاچه‌ی گشاد و جیب مخفی؛ سایز S تا XXL.', pos: [-4.19, 0.06], ry: Math.PI / 2, display: 'hang', hh: 1.04, lift: 0.76, variants: PHOTO.wide.colors },
    { id: 'mtee-b', build: 'photo', photo: { kind: 'mtee' }, tryon: true, short: 'تی‌شرت', name: 'تی‌شرت نخی یقه‌گرد', price: '۸۹۰٬۰۰۰', mat: 'نخ پنبه‌ی ۱۰۰٪', desc: 'تی‌شرت ساده‌ی یقه‌گرد برای هر روز؛ سایز S تا XXL.', pos: [4.4, 0.25], ry: -Math.PI / 2, display: 'fold', lift: 1.02, variants: PHOTO.mtee.colors },
    { id: 'jacket-b', start: 2, build: 'photo', photo: { kind: 'jacket' }, tryon: true, short: 'کت جین', name: 'کت جین مردانه', price: '۳٬۹۰۰٬۰۰۰', mat: 'جین کتان ۱۴ اونس', desc: 'کت جین دو جیب با دکمه‌ی فلزی؛ سایز S تا XXL.', pos: [-4.19, -1.125], ry: Math.PI / 2, display: 'hang', hh: 0.70, lift: 1.10, variants: PHOTO.jacket.colors },
    { id: 'jeans-b', start: 1, build: 'photo', photo: { kind: 'jeans' }, tryon: true, short: 'شلوار جین', name: 'شلوار جین راسته', price: '۲٬۴۰۰٬۰۰۰', mat: 'جین کتان ۱۲ اونس', desc: 'شلوار جین راسته با دکمه‌ی فلزی؛ سایز S تا XXL.', pos: [-4.19, 1.25], ry: Math.PI / 2, display: 'hang', hh: 1.04, lift: 0.76, variants: PHOTO.jeans.colors },
  ],
  home: [
    { id: 'fridge-h', build: 'fridge', short: 'یخچال ساید', name: 'یخچال ساید بای ساید', price: '۱۲۸٬۰۰۰٬۰۰۰', mat: 'بدنه‌ی استیل ضدلک', desc: 'یخچال دوقلو با آب‌سردکن و نمایشگر دما؛ در سه رنگ.', pos: [-2.8, -2.7], ry: 0, variants: V.appliance },
    { id: 'washer', build: 'washer', short: 'لباسشویی', name: 'ماشین لباسشویی درب جلو', price: '۴۶٬۰۰۰٬۰۰۰', mat: 'بدنه‌ی فلزی، درب شیشه‌ای', desc: 'لباسشویی ۸ کیلویی با نمایشگر دیجیتال.', pos: [-1.5, -2.8], ry: 0, variants: V.appliance },
    { id: 'tv', build: 'tv', short: 'تلویزیون', name: 'تلویزیون ۵۵ اینچ', price: '۵۴٬۰۰۰٬۰۰۰', mat: 'صفحه‌ی فوق‌باریک', desc: 'تلویزیون با حاشیه‌ی باریک و پایه‌ی رومیزی.', pos: [0.6, -2.8], ry: 0 },
    { id: 'boombox', model: 'boombox', short: 'رادیو ضبط', name: 'رادیو ضبط پرتابل', price: '۳٬۴۰۰٬۰۰۰', mat: 'بدنه‌ی پلاستیک براق', desc: 'پخش‌کننده‌ی قابل حمل با آنتن و دسته.', pos: [2.4, -0.6], ry: -0.5, h: 0.28, plinth: 0.9, credit: 'Microsoft · CC0' },
    { id: 'teacup', model: 'teacup', short: 'فنجان', name: 'فنجان و نعلبکی چینی', price: '۹۵۰٬۰۰۰', mat: 'چینی با طرح گل', desc: 'فنجان چای‌خوری با لبه‌ی طلایی.', pos: [0.9, -0.4], ry: 0, plinth: 1.0, credit: 'Poly Haven · Eric Chadwick · CC0' },
  ],
  furn: [
    { id: 'velvet', model: 'sofa-velvet', short: 'مبل مخمل', name: 'مبل سه‌نفره‌ی مخمل', price: '۴۸٬۵۰۰٬۰۰۰', mat: 'پارچه‌ی مخمل، پایه‌ی فلزی', desc: 'مبل سه‌نفره با خطوط نرم و کوسن‌های پر؛ در پنج رنگ مخمل.', pos: [-1.6, -2.05], ry: 0, credit: W8 },
    { id: 'leather', model: 'sofa-leather', short: 'کاناپه‌ی چرم', name: 'کاناپه‌ی چرم و چوب', price: '۶۲٬۰۰۰٬۰۰۰', mat: 'چرم، قاب چوبی', desc: 'کاناپه با قاب چوب و رویه‌ی چرم؛ مناسب پذیرایی و دفتر کار.', pos: [2.1, -2.05], ry: 0, credit: 'Darmstadt Graphics Group · Eric Chadwick · Fran Calvente · CC BY 4.0' },
    { id: 'damask', model: 'chair-damask', short: 'صندلی دمسک', name: 'صندلی دمسک بنفش و طلایی', price: '۱۸٬۹۰۰٬۰۰۰', mat: 'پارچه‌ی دمسک، پایه‌ی چوبی', desc: 'صندلی تک با طرح دمسک کلاسیک.', pos: [-3.4, 0.1], ry: Math.PI / 2, credit: W8 },
    { id: 'sheen', model: 'chair-sheen', short: 'صندلی راحتی', name: 'صندلی راحتی مخمل', price: '۲۲٬۴۰۰٬۰۰۰', mat: 'مخمل، پایه‌ی چوبی', desc: 'صندلی راحتی با نشیمن پهن؛ در دو رنگ مخمل.', pos: [0.4, 0.6], ry: -0.5, credit: 'Wayfair · Eric Chadwick · CC0' },
    { id: 'pouf', model: 'pouf', short: 'پاف', name: 'پاف ابریشمی', price: '۶٬۸۰۰٬۰۰۰', mat: 'پارچه‌ی ابریشم', desc: 'پاف گرد چین‌دار؛ هم زیرپایی، هم نشیمن.', pos: [-1.6, -0.5], ry: 0, credit: W8 },
    { id: 'irlamp', model: 'lamp', short: 'آباژور', name: 'آباژور شیشه‌ای رنگین‌کمانی', price: '۷٬۸۰۰٬۰۰۰', mat: 'شیشه‌ی رنگین‌کمانی، پایه‌ی فلزی', desc: 'آباژور رومیزی با شیشه‌ای که با نور رنگش عوض می‌شه.', pos: [3.6, 0.5], ry: 0, plinth: 0.55, credit: 'Wayfair · CC BY 4.0' },
  ],
  prod: [
    { id: 'coat-p', start: 1, build: 'photo', photo: { kind: 'coat' }, order: true, tiers: [[50, 1950000], [200, 1780000], [500, 1620000]], short: 'پالتو', name: 'پالتو بلند یقه‌کت زنانه', price: '۱٬۹۵۰٬۰۰۰', mat: 'فاستونی پشم، آستر ساتن', desc: 'تولید سفارشی در رنگ دلخواه؛ کمترین سفارش ۵۰ عدد.', pos: [-4.19, -2.31], ry: Math.PI / 2, display: 'hang', hh: 1.0, lift: 0.80, variants: PHOTO.coat.colors },
    { id: 'top-p', start: 2, build: 'photo', photo: { kind: 'top' }, order: true, tiers: [[50, 340000], [200, 300000], [500, 270000]], logoPrice: 25000, short: 'بلوز', name: 'بلوز یقه‌گرد کش', price: '۳۴۰٬۰۰۰', mat: 'ویسکوز کش‌دار', desc: 'با امکان چاپ لوگوی فروشگاه شما؛ کمترین سفارش ۵۰ عدد.', pos: [4.4, -1.69], ry: -Math.PI / 2, display: 'fold', lift: 1.02, variants: PHOTO.top.colors },
    { id: 'wide-p', start: 2, build: 'photo', photo: { kind: 'wide' }, order: true, tiers: [[50, 820000], [200, 750000], [500, 690000]], short: 'شلوار پاچه‌گشاد', name: 'شلوار پاچه‌گشاد فاق‌بلند', price: '۸۲۰٬۰۰۰', mat: 'کرپ مازراتی', desc: 'دوخت تمیز با جیب مخفی؛ کمترین سفارش ۵۰ عدد.', pos: [-4.19, 0.06], ry: Math.PI / 2, display: 'hang', hh: 1.04, lift: 0.76, variants: PHOTO.wide.colors },
    { id: 'mtee-p', start: 4, build: 'photo', photo: { kind: 'mtee' }, order: true, tiers: [[50, 280000], [200, 245000], [500, 215000]], logoPrice: 25000, short: 'تی‌شرت', name: 'تی‌شرت نخی یقه‌گرد', price: '۲۸۰٬۰۰۰', mat: 'نخ پنبه‌ی ۱۰۰٪، ۱۸۰ گرمی', desc: 'ساده یا با چاپ لوگوی فروشگاه شما؛ کمترین سفارش ۵۰ عدد.', pos: [4.4, 0.25], ry: -Math.PI / 2, display: 'fold', lift: 1.02, variants: PHOTO.mtee.colors },
    { id: 'jacket-p', start: 1, build: 'photo', photo: { kind: 'jacket' }, order: true, tiers: [[50, 1150000], [200, 1050000], [500, 960000]], short: 'کت جین', name: 'کت جین مردانه', price: '۱٬۱۵۰٬۰۰۰', mat: 'جین کتان ۱۴ اونس', desc: 'دوخت دوبل با دکمه‌ی فلزی؛ کمترین سفارش ۵۰ عدد.', pos: [-4.19, -1.125], ry: Math.PI / 2, display: 'hang', hh: 0.70, lift: 1.10, variants: PHOTO.jacket.colors },
    { id: 'jeans-p', start: 2, build: 'photo', photo: { kind: 'jeans' }, order: true, tiers: [[50, 740000], [200, 680000], [500, 620000]], short: 'شلوار جین', name: 'شلوار جین راسته', price: '۷۴۰٬۰۰۰', mat: 'جین کتان ۱۲ اونس', desc: 'دوخت دوبل با دکمه‌ی فلزی؛ کمترین سفارش ۵۰ عدد.', pos: [-4.19, 1.25], ry: Math.PI / 2, display: 'hang', hh: 1.04, lift: 0.76, variants: PHOTO.jeans.colors },
  ],
};

export function build(p) {
  seed = p.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647 || 7;
  return B[p.build](p);
}
// apply a code-built product's colour variant to every tinted material
export function applyVariant(root, v) {
  if (root.userData.photoSet) return root.userData.photoSet(v);
  root.traverse(m => {
    if (!m.isMesh || !m.material.userData.tint) return;
    m.material.color.setHex(v.c);
    if (v.m !== undefined) m.material.metalness = v.m;
    if (v.r !== undefined) m.material.roughness = v.r;
  });
}
