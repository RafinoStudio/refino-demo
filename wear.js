// Refino demo clothes: a mannequin shaped by real body measurements, and garments built around it.
// Units are metres; the mannequin faces +z. Garments follow the body and never cut into it.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ── body tables at a height of 1.70 m. torso rings: [y, half width, front depth, back depth, centre z]
const BODY = {
  f: {
    torso: [[0.715, 0.05, 0.03, 0.03, 0], [0.735, 0.12, 0.058, 0.085, 0], [0.77, 0.165, 0.088, 0.12, 0], [0.84, 0.178, 0.118, 0.138, 0], [0.92, 0.168, 0.108, 0.122, 0], [1.0, 0.142, 0.092, 0.096, 0], [1.06, 0.126, 0.086, 0.086, 0], [1.14, 0.136, 0.098, 0.086, 0], [1.22, 0.158, 0.132, 0.086, 0], [1.3, 0.158, 0.108, 0.085, 0], [1.37, 0.172, 0.08, 0.08, -0.005], [1.42, 0.13, 0.062, 0.066, -0.005], [1.455, 0.052, 0.048, 0.05, 0]],
    arm: [[0.115, 1.33, 0.048], [0.172, 1.345, 0.049], [0.203, 1.22, 0.041], [0.222, 1.1, 0.035], [0.236, 0.98, 0.032], [0.246, 0.86, 0.026]],
    hand: [0.25, 0.8],
    leg: [[0.085, 0.84, 0.085], [0.088, 0.78, 0.088], [0.078, 0.62, 0.07], [0.068, 0.47, 0.05], [0.065, 0.37, 0.054], [0.06, 0.14, 0.035], [0.059, 0.07, 0.031]],
    neck: [0.043, 1.44, 1.56], head: [1.645, 0.083, 0.108, 0.095],
    base: { chest: 88, waist: 68, hip: 96, h: 168 },
    sizes: { S: 84, M: 90, L: 96, XL: 102, XXL: 108 },
  },
  m: {
    torso: [[0.735, 0.05, 0.03, 0.03, 0], [0.755, 0.12, 0.055, 0.08, 0], [0.79, 0.16, 0.08, 0.11, 0], [0.86, 0.168, 0.11, 0.115, 0], [0.94, 0.16, 0.1, 0.105, 0], [1.02, 0.152, 0.1, 0.098, 0], [1.1, 0.158, 0.106, 0.098, 0], [1.2, 0.172, 0.12, 0.1, 0], [1.28, 0.182, 0.115, 0.098, 0], [1.36, 0.2, 0.09, 0.09, -0.005], [1.42, 0.15, 0.07, 0.07, -0.005], [1.46, 0.06, 0.055, 0.055, 0]],
    arm: [[0.13, 1.335, 0.056], [0.196, 1.35, 0.058], [0.228, 1.22, 0.046], [0.245, 1.1, 0.04], [0.258, 0.98, 0.036], [0.268, 0.86, 0.03]],
    hand: [0.272, 0.8],
    leg: [[0.09, 0.86, 0.095], [0.092, 0.78, 0.092], [0.082, 0.62, 0.074], [0.072, 0.47, 0.054], [0.07, 0.37, 0.058], [0.064, 0.14, 0.038], [0.063, 0.07, 0.033]],
    neck: [0.05, 1.45, 1.56], head: [1.65, 0.088, 0.112, 0.1],
    base: { chest: 98, waist: 84, hip: 98, h: 178 },
    sizes: { S: 92, M: 98, L: 104, XL: 110, XXL: 116 },
  },
};
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
export const defaultBody = sex => ({ sex, ...BODY[sex].base });

// how much wider than the table a body is, at each height: hips, waist, chest
const widthAt = (sex, m) => {
  const b = BODY[sex].base, hF = m.hip / b.hip, wF = m.waist / b.waist, cF = m.chest / b.chest;
  const keys = sex === 'f' ? [[0.7, hF], [0.9, hF], [1.05, wF], [1.2, cF], [1.36, (cF + 1) / 2], [1.47, 1]] : [[0.7, hF], [0.92, hF], [1.03, wF], [1.2, cF], [1.36, (cF + 1) / 2], [1.47, 1]];
  return y => {
    if (y <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) { const t = smooth(keys[i - 1][0], keys[i][0], y); return lerp(keys[i - 1][1], keys[i][1], t); }
    return 1;
  };
};

// a smooth ring lookup by height (Catmull-Rom over the table)
const ringLookup = (rings, scale) => y => {
  const n = rings.length;
  if (y <= rings[0][0]) y = rings[0][0];
  if (y >= rings[n - 1][0]) y = rings[n - 1][0];
  let i = 0; while (i < n - 2 && y > rings[i + 1][0]) i++;
  const t = (y - rings[i][0]) / (rings[i + 1][0] - rings[i][0] || 1);
  const p0 = rings[Math.max(0, i - 1)], p1 = rings[i], p2 = rings[i + 1], p3 = rings[Math.min(n - 1, i + 2)];
  const cr = k => { const a = p0[k], b = p1[k], c = p2[k], d = p3[k]; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); };
  const f = scale ? scale(y) : 1;
  return { rx: Math.max(0.005, cr(1) * f), zf: Math.max(0.005, cr(2) * f), zb: Math.max(0.005, cr(3) * f), zo: cr(4) };
};

// a point on a soft-cornered ring at angle th (th = PI/2 is the front)
const ringPt = (r, th, n = 2.35) => {
  const c = Math.cos(th), s = Math.sin(th);
  return [r.rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), r.zo + (s > 0 ? r.zf : r.zb) * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
};

// a surface swept up a ring function. Each column runs from y0+dy0(th) to y1+dy1(th), so necklines can dip.
function surf(ringAt, { y0, y1, dy0 = () => 0, dy1 = () => 0, th0 = 0, th1 = TAU, seg = 72, step = 0.012, mod, off = 0 }) {
  const full = Math.abs(th1 - th0 - TAU) < 1e-6;
  const rows = Math.max(2, Math.ceil((y1 - y0) / step)) + 1, cols = seg + 1;
  const pos = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2), idx = [];
  for (let j = 0; j < cols; j++) {
    const u = j / seg, th = th0 + (th1 - th0) * u;
    const ya = y0 + dy0(th), yb = y1 + dy1(th);
    for (let i = 0; i < rows; i++) {
      const v = i / (rows - 1), y = lerp(ya, yb, v);
      const r = ringAt(y);
      let [x, z] = ringPt(r, th);
      let k = 1 + (mod ? mod(y, th, v) : 0);
      if (off) { const l = Math.hypot(x, z - r.zo) || 1; k += off / l; }
      x *= k; z = r.zo + (z - r.zo) * k;
      const q = (i * cols + j) * 3; pos[q] = x; pos[q + 1] = y; pos[q + 2] = z;
      const w = (i * cols + j) * 2; uv[w] = u; uv[w + 1] = (y - y0) / Math.max(0.01, y1 - y0);
    }
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (full) { // weld the seam's normals
    const nr = g.attributes.normal;
    for (let i = 0; i < rows; i++) {
      const a = i * cols, b = a + seg, v = new THREE.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
      nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z);
    }
  }
  // the top and bottom edges, for ribs and hems
  g.userData.edge = k => { const out = []; const i = k ? rows - 1 : 0; for (let j = 0; j < cols; j++) { const q = (i * cols + j) * 3; out.push(new THREE.Vector3(pos[q], pos[q + 1], pos[q + 2])); } return out; };
  return g;
}

// a limb or sleeve: a tube along points [x, y, z, r], its radius eased between them
function limb(pts, { seg = 28, open = true } = {}) {
  const P = pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0));
  const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal');
  const n = Math.max(8, Math.round(curve.getLength() / 0.015));
  const g = new THREE.TubeGeometry(curve, n, 1, seg, false);
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const rAt = u => { const d = u * L[L.length - 1]; let i = 0; while (i < L.length - 2 && d > L[i + 1]) i++; return lerp(pts[i][3], pts[i + 1][3], smooth(L[i], L[i + 1], d)); };
  const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n, r = rAt(u); curve.getPointAt(u, c);
    for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; v.fromBufferAttribute(pos, q).sub(c).multiplyScalar(r).add(c); pos.setXYZ(q, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  g.userData.end = k => { const out = []; const i = k ? n : 0; for (let j = 0; j <= seg; j++) out.push(new THREE.Vector3().fromBufferAttribute(pos, i * (seg + 1) + j)); return out; };
  return g;
}
const rim = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, -1), true), Math.max(24, pts.length), r, 8, true);
const mirrorX = g => { const m = g.clone(); m.scale(-1, 1, 1); const ix = m.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } m.index.needsUpdate = true; m.computeVertexNormals(); return m; };

// ── materials
const texCache = {};
const canvasTex = (key, w, h, draw, srgb = true) => {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.shared = true;
  return (texCache[key] = t);
};
const foldN = (key, waves, knit = 0) => canvasTex(key, 512, 512, (g, w, h) => {
  const H = new Float32Array(w * h), R = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const W = waves.map(([fx, fy, a]) => [fx, fy, a, R() * TAU]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; const u = x / w, t = y / h;
    for (const [fx, fy, a, ph] of W) { const s = Math.sin(TAU * (fx * u + fy * t) + ph); v += a * (1 - Math.abs(s)) ** 2 * Math.sign(a); }
    if (knit) v += knit * Math.sin(TAU * x / 4);
    H[y * w + x] = v;
  }
  const img = g.createImageData(w, h), k = 2.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = H[y * w + (x + 1) % w] - H[y * w + (x - 1 + w) % w], dy = H[((y + 1) % h) * w + x] - H[((y - 1 + h) % h) * w + x];
    let nx = -dx * k, ny = -dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const q = (y * w + x) * 4; img.data[q] = (nx * 0.5 + 0.5) * 255; img.data[q + 1] = (ny * 0.5 + 0.5) * 255; img.data[q + 2] = (nz * 0.5 + 0.5) * 255; img.data[q + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, false);
// vertical drape with a few diagonal pulls, and finer crumples
const FOLDS = [[3, 0, 1.0], [4, 1, 0.5], [6, 0, 0.6], [8, -1, 0.35], [11, 0, 0.25], [15, 1, 0.15], [19, 0, 0.1]];
const drapeN = () => foldN('drapeN', FOLDS, 0.05);
const satinN = () => foldN('satinN', [[4, 0, 1.4], [6, 0, 0.9], [9, 1, 0.6], [3, 1, -0.4], [13, 0, 0.3], [17, -1, 0.2]]);
const knitN = () => canvasTex('knitN', 128, 128, (g, w, h) => {
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgb(160,128,255)'; g.fillRect(x, 0, 1, h); g.fillStyle = 'rgb(96,128,255)'; g.fillRect(x + 2, 0, 1, h); }
}, false);
const twillN = () => canvasTex('twillN', 128, 128, (g, w, h) => {
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgb(160,150,255)'; g.lineWidth = 1.5;
  for (let k = -h; k < w; k += 5) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
}, false);
const denimMap = () => canvasTex('denim', 256, 256, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1); }
});
const sequinN = () => canvasTex('sequinN', 256, 256, (g, w, h) => {
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h + 8; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w + 8; x += 8) {
    const a = Math.random() * TAU, k = 70;
    g.fillStyle = `rgb(${128 + Math.cos(a) * k | 0},${128 + Math.sin(a) * k | 0},230)`; g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill();
  }
}, false);
const stripeMap = () => canvasTex('stripe', 64, 256, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a3a40'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 12);
});
const printTex = () => canvasTex('print', 512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 80, 0, 360); gr.addColorStop(0, '#ff5a3d'); gr.addColorStop(1, '#ffb347');
  g.fillStyle = gr; g.beginPath(); g.arc(256, 230, 150, 0, TAU); g.fill();
  g.fillStyle = '#1d1f3a'; for (let i = 0; i < 5; i++) g.fillRect(96, 250 + i * 26, 320, 12 - i * 1.5);
  g.fillStyle = '#1d1f3a'; g.font = '900 64px Vazirmatn, Tahoma'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('تابستان', 256, 460);
});
const logoTex = () => canvasTex('logo', 256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#ff1f3d'; g.lineWidth = 12; g.setLineDash([22, 12]); g.beginPath(); g.arc(128, 128, 110, 0, TAU); g.stroke();
  g.fillStyle = '#ff1f3d'; g.font = '900 52px Vazirmatn, Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText('لوگوی', 128, 104); g.fillText('شما', 128, 160);
});
const tint = m => { m.userData.tint = true; return m; };
const cloth = (c, o = {}) => tint(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.9, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffffff).multiplyScalar(0.3), normalMap: drapeN(), normalScale: new THREE.Vector2(0.4, 0.4), side: THREE.DoubleSide, ...o }));
// a lumpy, low-frequency radial wobble so cloth never looks machined
const wob = (y, th, a = 0.006) => a * (Math.sin(th * 5 + y * 23) * 0.6 + Math.sin(th * 9 - y * 41 + 1.3) * 0.4);
const mannequinM = () => new THREE.MeshPhysicalMaterial({ color: 0xeae5de, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xfff1e6) });

// ── garments. Each knows its colours, patterns, which body it is shown on, and how much room it leaves.
export const GARMENTS = {
  gown: { fa: 'پیراهن مجلسی بلند', sex: 'f', ease: 1.0, key: 'chest', colors: [{ n: 'زرشکی', c: 0x7a1020 }, { n: 'سبز زمردی', c: 0x0f5c46 }, { n: 'سرمه‌ای', c: 0x1c2a55 }, { n: 'مشکی', c: 0x1c1c20 }, { n: 'شامپاینی', c: 0xd9c3a0 }], patterns: [] },
  sequin: { fa: 'پیراهن مجلسی پولکی', sex: 'f', ease: 1.01, key: 'chest', colors: [{ n: 'طلایی', c: 0xc9a24a }, { n: 'نقره‌ای', c: 0xbfc3c9 }, { n: 'رزگلد', c: 0xc98f7a }, { n: 'مشکی', c: 0x2a2a2e }, { n: 'زرشکی', c: 0x7a1020 }], patterns: [] },
  tee: { logo: true, fa: 'تی‌شرت نخی', sex: 'f', ease: 1.07, key: 'chest', colors: [{ n: 'آبی آسمانی', c: 0x8fb6d9 }, { n: 'سفید', c: 0xf2f1ee }, { n: 'مشکی', c: 0x202024 }, { n: 'سبز زیتونی', c: 0x5b6640 }, { n: 'خردلی', c: 0xd2a23a }], patterns: ['ساده', 'راه‌راه', 'طرح چاپی'] },
  hoodie: { logo: true, fa: 'هودی دورس', sex: 'm', ease: 1.16, key: 'chest', colors: [{ n: 'سرمه‌ای', c: 0x24304f }, { n: 'طوسی ملانژ', c: 0x9a9ca1 }, { n: 'مشکی', c: 0x232327 }, { n: 'کرم', c: 0xe3d6bd }, { n: 'زرشکی', c: 0x6e1b25 }], patterns: ['ساده', 'راه‌راه', 'طرح چاپی'] },
  pants: { fa: 'شلوار جین', sex: 'm', ease: 1.04, key: 'hip', colors: [{ n: 'آبی تیره', c: 0x34496f }, { n: 'آبی روشن', c: 0x7d9cc4 }, { n: 'مشکی', c: 0x2a2a30 }, { n: 'کرم کتان', c: 0xcbb68c }], patterns: [] },
};

// which size fits these measurements, and how a chosen size will feel
export function fitFor(kind, m) {
  const G = GARMENTS[kind], T = BODY[m.sex].sizes, base = BODY[m.sex].base;
  const need = G.key === 'hip' ? m.hip - (base.hip - base.chest) : Math.max(m.chest, m.hip - (base.hip - base.chest) - 2);
  let best = SIZES[SIZES.length - 1];
  for (const s of SIZES) if (T[s] >= need - 2) { best = s; break; }
  const feel = s => { const d = T[s] - need; return d < -3 ? 'tight' : d > 7 ? 'loose' : 'fit'; };
  return { best, feel };
}

// the mannequin
export function mannequin(m) {
  const B = BODY[m.sex], s = m.h / 170 * (170 / (B.base.h)) * (B.base.h / 170), g = new THREE.Group(), mat = mannequinM();
  const wAt = widthAt(m.sex, m), body = ringLookup(B.torso, wAt);
  const lf = Math.sqrt((m.chest / B.base.chest + m.hip / B.base.hip) / 2);
  const add = geo => { const x = new THREE.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
  add(surf(body, { y0: B.torso[0][0], y1: B.torso[B.torso.length - 1][0] }));
  const arm = B.arm.map(([x, y, r], i) => [x * (i ? lf : 1), y, 0, r * lf]), leg = B.leg.map(([x, y, r]) => [x * Math.sqrt(m.hip / B.base.hip), y, 0, r * lf]);
  const aG = limb(arm), lG = limb(leg);
  add(aG); add(mirrorX(aG)); add(lG); add(mirrorX(lG));
  [1, -1].forEach(k => { const sh = add(new THREE.SphereGeometry(arm[1][3] * 1.12, 24, 16)); sh.position.set(k * (arm[1][0] - 0.006), arm[1][1] + 0.004, -0.004); });
  [1, -1].forEach(k => {
    const hx = k * B.hand[0] * lf;
    const hd = add(new THREE.SphereGeometry(1, 24, 16)); hd.scale.set(0.02 * lf, 0.07, 0.042); hd.position.set(hx, B.hand[1] - 0.005, 0.008); hd.rotation.set(0.12, k * 0.25, k * 0.06);
    const th = add(new THREE.SphereGeometry(1, 16, 12)); th.scale.set(0.011, 0.03, 0.012); th.position.set(hx - k * 0.004, B.hand[1] + 0.012, 0.04); th.rotation.set(0.5, 0, -k * 0.3);
    const ft = add(new THREE.SphereGeometry(1, 20, 14)); ft.scale.set(0.042, 0.036, 0.115); ft.position.set(k * leg[leg.length - 1][0], 0.035, 0.05);
  });
  const nk = add(new THREE.CylinderGeometry(B.neck[0], B.neck[0] * 1.15, B.neck[2] - B.neck[1], 24)); nk.position.y = (B.neck[1] + B.neck[2]) / 2;
  const hd = add(new THREE.SphereGeometry(1, 48, 32)); hd.scale.set(B.head[1], B.head[2], B.head[3]); hd.position.set(0, B.head[0], 0.01); hd.rotation.x = -0.12;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.02, 48), new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.3, metalness: 0.4 }));
  base.position.y = -0.01; base.receiveShadow = true; g.add(base);
  g.scale.setScalar(s); g.position.y = 0.02 * s;
  g.userData.ctx = { B, body, arm, leg, wAt, lf, s, m };
  return g;
}

// garment shaped for a size; ctx comes from the mannequin it is worn on
export function garment(kind, ctx, { size = 'M', color, pattern = 0, logo = false } = {}) {
  const G = GARMENTS[kind], { B, body, arm, leg, m } = ctx;
  const sc = B.sizes[size] / B.base.chest, scH = (B.sizes[size] + (B.base.hip - B.base.chest)) / B.base.hip;
  const nom = ringLookup(B.torso, y => (y < 0.98 ? scH : sc) * G.ease);
  const gAt = (shape, gap = 0.006) => y => {
    const b = body(y), n = shape ? shape(y, nom(y)) : nom(y);
    return { rx: Math.max(b.rx * 1.015 + gap, n.rx), zf: Math.max(b.zf * 1.015 + gap, n.zf), zb: Math.max(b.zb * 1.015 + gap, n.zb), zo: b.zo };
  };
  const col = color !== undefined ? color : G.colors[0].c;
  const g = new THREE.Group();
  const put = (geo, mat) => { const x = new THREE.Mesh(geo, mat); x.castShadow = true; x.receiveShadow = true; g.add(x); return x; };
  const pat = G.patterns[pattern] || '';
  const mat = cloth(col, pat === 'راه‌راه' ? { map: stripeMap() } : {});
  const sleeveMat = pat === 'راه‌راه' ? cloth(col, { map: (() => { const t = stripeMap().clone(); t.rotation = Math.PI / 2; t.repeat.set(1, 1); t.needsUpdate = true; t.userData.shared = false; return t; })() }) : mat;
  const front = (y0, y1, w, ring, tex, dz = 0.002, c = Math.PI / 2) => { // a flat print on the chest
    const geo = surf(ring, { y0, y1, th0: c - w, th1: c + w, seg: 24, off: dz });
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const pm = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
    const x = put(geo, pm); x.castShadow = false; return x;
  };
  const sleeve = (from, to, extra, rMin) => {
    const pts = arm.slice(from, to + 1).map(([x, y, z, r], i) => [x, y, z, Math.max(r + extra, rMin ? rMin[i] || 0 : 0)]);
    return pts;
  };

  if (kind === 'tee' || kind === 'hoodie') {
    const hood = kind === 'hoodie', chestY = m.sex === 'f' ? 1.22 : 1.2;
    const boxy = (y, n) => { const c = nom(chestY); if (y < chestY) { const k = hood && y < 0.85 ? 0.92 : 1; return { rx: Math.max(n.rx, c.rx * 0.96) * k, zf: Math.max(n.zf, c.zf * 0.9) * k, zb: Math.max(n.zb, c.zb * 0.95) * k, zo: n.zo }; } return { rx: n.rx * 1.02, zf: n.zf, zb: n.zb, zo: n.zo }; };
    const ring = gAt(boxy, hood ? 0.012 : 0.006);
    const y0 = hood ? 0.8 : 0.88, y1 = hood ? 1.455 : 1.448;
    const neck = th => (Math.sin(th) > 0 ? -0.03 * Math.pow(Math.sin(th), 2) : 0) - (hood ? 0 : 0.004);
    const t = surf(ring, { y0, y1, dy1: neck, mod: (y, th, v) => (y < y0 + 0.08 ? 0.012 * (1 - (y - y0) / 0.08) * Math.sin(th * 7) : 0) + wob(y, th, hood ? 0.01 : 0.006) + (y > 0.95 && y < 1.16 ? (hood ? 0.008 : 0.005) * Math.sin(y * 95 + th) * Math.cos(th) ** 2 * smooth(0.95, 1.02, y) * (1 - smooth(1.1, 1.16, y)) : 0) });
    put(t, mat);
    put(rim(t.userData.edge(1), hood ? 0.012 : 0.007), mat);
    put(rim(t.userData.edge(0), hood ? 0.014 : 0.004), mat);
    const sl = hood ? sleeve(0, 5, 0.032, [0.09, 0.09, 0.078, 0.07, 0.062, 0.042]) : [[arm[0][0], arm[0][1], 0, arm[0][3] + 0.028], [arm[1][0] + 0.004, arm[1][1], 0, arm[1][3] + 0.028], [lerp(arm[1][0], arm[2][0], 0.85), lerp(arm[1][1], arm[2][1], 0.85), 0, arm[2][3] + 0.03]];
    const sG = limb(sl);
    put(sG, sleeveMat); put(mirrorX(sG), sleeveMat);
    const cuff = sG.userData.end(1); put(rim(cuff, hood ? 0.012 : 0.005), mat); put(mirrorX(rim(cuff, hood ? 0.012 : 0.005)), mat);
    if (hood) {
      const hr = ring(1.4);
      const hb = ring(1.3), hd = put(new THREE.SphereGeometry(1, 32, 20), mat);
      hd.scale.set(hb.rx * 0.78, 0.13, 0.032); hd.rotation.x = -0.12; hd.position.set(0, 1.33, -hb.zb - 0.018);
      const lip = put(new THREE.TorusGeometry(1, 0.28, 12, 48), mat);
      lip.scale.set(0.085, 0.07, 0.11); lip.rotation.set(Math.PI / 2 - 0.25, 0, 0); lip.position.set(0, 1.455, -0.012);
      const zf = ring(1.38).zf;
      [-0.035, 0.035].forEach(x => {
        const st = put(new THREE.CylinderGeometry(0.003, 0.003, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.7 }));
        st.position.set(x, 1.31, zf + 0.012); st.rotation.x = -0.08;
        const ag = put(new THREE.CylinderGeometry(0.0045, 0.0045, 0.02, 8), new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.25 }));
        ag.position.set(x, 1.19, zf + 0.022);
      });
      const pr = th => ring;
      const pk = surf(ring, { y0: 0.87, y1: 1.02, th0: Math.PI / 2 - 0.85, th1: Math.PI / 2 + 0.85, seg: 30, off: 0.008, dy1: th => -0.02 * Math.pow(Math.cos(th) / 0.75, 2) });
      put(pk, mat);
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pk.userData.edge(1)), 30, 0.004, 6), mat);
    }
    if (pat === 'طرح چاپی') front(hood ? 1.05 : 1.08, hood ? 1.3 : 1.33, 0.62, ring, printTex(), hood ? 0.004 : 0.002);
    if (logo) { if (pat === 'طرح چاپی') front(1.25, 1.36, 0.2, ring, logoTex(), 0.004, Math.PI / 2 - 0.62); else front(1.12, 1.32, 0.42, ring, logoTex(), 0.003); }
  }

  if (kind === 'pants') {
    const wY = m.sex === 'f' ? 1.04 : 1.03, cY = 0.8;
    const ring = gAt((y, n) => ({ rx: n.rx * 1.01, zf: n.zf * lerp(1, 0.72, smooth(0.92, 0.78, y)), zb: n.zb * 1.02, zo: n.zo }), 0.008);
    const p = surf(ring, { mod: (y, th) => wob(y, th, 0.005), y0: 0.745, y1: wY, dy1: th => (Math.sin(th) > 0 ? -0.01 : 0.01) });
    const den = cloth(col, { map: denimMap(), normalMap: twillN(), normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.92, sheen: 0.4 });
    put(p, den);
    put(rim(p.userData.edge(1), 0.014), den);
    const lg = leg.map(([x, y, z, r], i) => [i === 0 ? 0.072 : i === 1 ? 0.078 : x, y, z, Math.max(r + 0.022, [0.1, 0.1, 0.088, 0.08, 0.077, 0.074, 0.073][i])]);
    lg[0][1] = 0.96; lg[1][1] = 0.8; lg[lg.length - 1][1] = 0.05;
    const L = limb(lg); put(L, den); put(mirrorX(L), den);
    const hem = L.userData.end(1); put(rim(hem, 0.006), den); put(mirrorX(rim(hem, 0.006)), den);
    const r0 = ring(wY - 0.03), stitch = new THREE.MeshStandardMaterial({ color: 0xc8933f, roughness: 0.6 });
    [-0.75, -0.35, 0.35, 0.75].forEach(a => { const th = Math.PI / 2 + a * 1.5, [x, z] = ringPt(r0, th); const bl = put(new THREE.BoxGeometry(0.012, 0.045, 0.006), den); bl.position.set(x * 1.06, wY - 0.022, z * 1.06); bl.lookAt(x * 3, wY - 0.022, z * 3); });
    const fly = put(new THREE.BoxGeometry(0.003, 0.16, 0.003), stitch); fly.position.set(0.012, wY - 0.1, ring(wY - 0.1).zf + 0.004);
    const bt = put(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), new THREE.MeshStandardMaterial({ color: 0xb9a37a, metalness: 1, roughness: 0.3 }));
    bt.rotation.x = Math.PI / 2; bt.position.set(0, wY - 0.012, ring(wY).zf + 0.02);
  }

  if (kind === 'gown' || kind === 'sequin') {
    const gown = kind === 'gown', hipY = 0.86;
    const end = gown ? 0.02 : 0.47;
    const flare = (y, n) => {
      if (y >= hipY) return n;
      const h = nom(hipY), t = gown ? (hipY - y) / (hipY - end) : (hipY - y) / (hipY - end);
      const p = gown ? Math.pow(t, 1.5) : t;
      return gown ? { rx: h.rx * (1 + 1.6 * p), zf: h.zf * (1 + 2.3 * p), zb: h.zb * (1 + 3.0 * p), zo: -0.07 * p } : { rx: h.rx * (1 + 0.32 * p), zf: h.zf * (1 + 0.45 * p), zb: h.zb * (1 + 0.5 * p), zo: 0 };
    };
    const ring = gAt(flare, 0.004);
    const top = gown
      ? th => { const s = Math.sin(th), c = Math.cos(th); const fr = -0.035 * Math.exp(-Math.pow(c / 0.1, 2)); return lerp(-0.07, fr, smooth(-0.1, 0.55, s)); }
      : th => { const s = Math.sin(th), c = Math.cos(th); return s > 0 ? -0.14 * Math.max(0, 1 - Math.abs(c) / 0.34) : -0.015; };
    const yTop = gown ? 1.335 : 1.448;
    const folds = (y, th) => {
      if (y >= hipY) return 0;
      const t = (hipY - y) / (hipY - end);
      return gown ? 0.045 * Math.pow(t, 1.3) * (Math.sin(th * 15 + 0.7) * 0.7 + Math.sin(th * 7 + 2.1) * 0.5) : 0.018 * t * Math.sin(th * 12);
    };
    const geo = surf(ring, { y0: end, y1: yTop, dy1: top, step: gown ? 0.015 : 0.012, seg: gown ? 120 : 84, mod: (y, th) => folds(y, th) + (y < hipY ? wob(y, th, 0.008) : 0) });
    const dm = gown
      ? tint(new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, sheen: 0.8, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xffffff).multiplyScalar(0.4), clearcoat: 0.12, anisotropy: 0.55, anisotropyRotation: Math.PI / 2, normalMap: satinN(), normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide }))
      : tint(new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.75, roughness: 0.3, normalMap: sequinN(), normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }));
    if (!gown) { dm.normalMap = dm.normalMap.clone(); dm.normalMap.repeat.set(18, 10); dm.normalMap.needsUpdate = true; dm.normalMap.userData.shared = false; }
    put(geo, dm);
    put(rim(geo.userData.edge(1), 0.004), dm);
    if (gown) {
      put(rim(geo.userData.edge(0), 0.006), dm);
      const w = ring(1.065); const sash = put(rim(Array.from({ length: 49 }, (_, i) => { const th = (i / 48) * TAU, [x, z] = ringPt(w, th); return new THREE.Vector3(x * 1.01, 1.065, z * 1.01); }), 0.016), dm);
      [-1, 1].forEach(k => {
        const r1 = ring(1.31), [x1, z1] = ringPt(r1, Math.PI / 2 - k * 0.62), r3 = ring(1.27), [x3, z3] = ringPt(r3, -Math.PI / 2 + k * 0.62), b2 = body(1.4);
        put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x1, 1.315, z1), new THREE.Vector3(k * 0.1, 1.405, b2.zf * 0.9), new THREE.Vector3(k * 0.105, 1.448, 0), new THREE.Vector3(k * 0.1, 1.405, -b2.zb * 0.9), new THREE.Vector3(x3, 1.265, z3)]), 40, 0.0045, 6), dm);
      });
    } else {
      put(rim(geo.userData.edge(0), 0.005), dm);
      const sl = [[arm[0][0], arm[0][1], 0, arm[0][3] + 0.016], [arm[1][0] + 0.004, arm[1][1], 0, arm[1][3] + 0.016], [lerp(arm[1][0], arm[2][0], 0.4), lerp(arm[1][1], arm[2][1], 0.4), 0, arm[2][3] + 0.02]];
      const sG = limb(sl); put(sG, dm); put(mirrorX(sG), dm);
      put(rim(sG.userData.end(1), 0.004), dm); put(mirrorX(rim(sG.userData.end(1), 0.004)), dm);
    }
  }
  g.scale.setScalar(ctx.s); g.position.y = 0.02 * ctx.s;
  return g;
}

// a mannequin dressed in one garment, as a showroom product
export function dressed(kind, o = {}) {
  const G = GARMENTS[kind], body = defaultBody(o.sex || G.sex);
  const man = mannequin(body), g = new THREE.Group();
  g.add(man); const gar = garment(kind, man.userData.ctx, { size: 'M', ...o }); g.add(gar);
  g.userData.wear = { kind, body, man, gar };
  return g;
}
