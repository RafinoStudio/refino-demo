// Refino demo: the two photo models of floors 4 and 7.
// A garment is recoloured on the photo itself: its folds and shading come from the photo, only the colour changes.
// Used for the standees on the floor, «روی مدل ببین», bulk orders and the garment laid over a buyer's own photo.
import * as THREE from 'three';

export const PHOTO = {
  coat: { sex: 'f', g: 'f_coat', fa: 'پالتو بلند', key: 'chest', colors: [{ n: 'زرشکی', c: null }, { n: 'سبز یشمی', c: [24, 92, 70] }, { n: 'شتری', c: [196, 160, 112] }, { n: 'سرمه‌ای', c: [28, 38, 72] }, { n: 'مشکی', c: [36, 34, 38] }] },
  wide: { sex: 'f', g: 'f_pants', fa: 'شلوار پاچه‌گشاد', key: 'hip', colors: [{ n: 'مشکی', c: null }, { n: 'کرم', c: [232, 226, 214] }, { n: 'طوسی', c: [128, 128, 134] }, { n: 'قهوه‌ای', c: [98, 68, 50] }] },
  top: { sex: 'f', g: 'f_top', fa: 'بلوز یقه‌گرد', key: 'chest', logo: [0.62, 0.3], colors: [{ n: 'مشکی', c: null }, { n: 'سفید', c: [238, 234, 228] }, { n: 'کرم', c: [222, 202, 172] }, { n: 'زرشکی', c: [124, 28, 42] }] },
  jacket: { sex: 'm', g: 'm_jacket', fa: 'کت جین', key: 'chest', colors: [{ n: 'مشکی', c: null }, { n: 'سرمه‌ای', c: [40, 58, 100] }, { n: 'آبی جین', c: [86, 120, 164] }, { n: 'شتری', c: [152, 122, 86] }, { n: 'زیتونی', c: [86, 94, 62] }] },
  jeans: { sex: 'm', g: 'm_jeans', fa: 'شلوار جین', key: 'hip', colors: [{ n: 'مشکی', c: null }, { n: 'آبی روشن', c: [112, 146, 190] }, { n: 'آبی تیره', c: [44, 62, 100] }, { n: 'کرم کتان', c: [200, 182, 140] }] },
  mtee: { sex: 'm', g: 'm_tee', fa: 'تی‌شرت', key: 'chest', logo: [0.6, 0.2], colors: [{ n: 'سفید', c: null }, { n: 'مشکی', c: [40, 40, 44] }, { n: 'طوسی', c: [128, 130, 136] }, { n: 'سبز زیتونی', c: [92, 102, 64] }, { n: 'خردلی', c: [206, 160, 58] }] },
};

// size table: the body measure (cm) where each size starts, S … XXL, and where XXL ends
const SZ = { f: { chest: [80, 87, 94, 101, 109, 118], hip: [88, 95, 102, 109, 117, 126] }, m: { chest: [88, 95, 102, 109, 117, 126], hip: [90, 97, 104, 111, 119, 128] } };
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
export function sizeFor(kind, body) {
  const K = PHOTO[kind], t = SZ[K.sex][K.key], v = body[K.key];
  let i = t.findIndex((b, k) => k < 5 && v >= b && v < t[k + 1]);
  if (i < 0) i = v < t[0] ? 0 : 4;
  return { best: SIZES[i], feel: s => { const d = SIZES.indexOf(s) - i; return d < 0 ? 'tight' : d > 0 ? 'loose' : 'fit'; } };
}

const loadScript = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
const pixels = src => new Promise((ok, bad) => {
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); ok(g.getImageData(0, 0, im.width, im.height)); }; im.onerror = bad; im.src = src;
});
let ready = null;
export function loadPhoto() {
  if (ready) return ready;
  ready = (async () => {
    if (!(window.RF_MODELS && window.RF_MODELS.photo)) await loadScript('models/photo.js');
    const P = window.RF_MODELS.photo, out = {};
    for (const sex of ['f', 'm']) {
      const [img, lab] = await Promise.all([pixels(P[sex].img), pixels(P[sex].lab)]);
      const ids = {}; Object.entries(P[sex].garments).forEach(([k, v]) => { ids[k] = v.id; });
      out[sex] = { img, lab, w: img.width, h: img.height, ids };
    }
    return out;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

// sRGB ↔ linear, as lookup tables
const TO_LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const TO_SRGB = new Uint8ClampedArray(4096).map((_, i) => { const c = i / 4095; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); });
const lin = c => c.map(v => TO_LIN[v]);

// the model with some of its garments recoloured: { f_coat: [r,g,b] | null }
export function render(M, colors, logo) {
  const { img, lab, w, h, ids } = M, src = img.data, L = lab.data;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), out = g.createImageData(w, h), d = out.data;
  d.set(src);
  const tint = [];
  Object.entries(colors).forEach(([k, col]) => { if (col && ids[k]) tint[ids[k]] = lin(col); });
  if (tint.length) for (let i = 0; i < d.length; i += 4) {
    const t = tint[Math.round(L[i] / 20)]; if (!t) continue;
    const s = L[i + 1] / 85, wt = L[i + 2] / 255;
    for (let k = 0; k < 3; k++) {
      const v = TO_SRGB[Math.min(4095, (t[k] * s * 4095) | 0)];
      d[i + k] = src[i + k] * (1 - wt) + v * wt;
    }
  }
  g.putImageData(out, 0, 0);
  if (logo) stamp(g, M, logo.g, logo.at);
  return c;
}

// a garment alone (for the buyer's own photo), cropped to its box
export function layer(M, key, col) {
  const { img, lab, w, h, ids } = M, src = img.data, L = lab.data, id = ids[key], t = col && lin(col);
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (Math.round(L[(y * w + x) * 4] / 20) === id) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d'), out = g.createImageData(cw, ch), d = out.data;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = ((y + y0) * w + x + x0) * 4, o = (y * cw + x) * 4;
    if (Math.round(L[i] / 20) !== id) continue;
    const s = L[i + 1] / 85;
    for (let k = 0; k < 3; k++) d[o + k] = t ? TO_SRGB[Math.min(4095, (t[k] * s * 4095) | 0)] : src[i + k];
    d[o + 3] = src[i + 3] * Math.min(1, L[i + 2] / 200);
  }
  g.putImageData(out, 0, 0);
  return { canvas: c, box: [x0, y0, cw, ch] };
}

// "your logo" print on the chest
function stamp(g, M, key, at) {
  const { lab, w, h, ids } = M, L = lab.data, id = ids[key];
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { if (Math.round(L[(y * w + x) * 4] / 20) === id) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const cx = x0 + (x1 - x0) * at[0], cy = y0 + (y1 - y0) * at[1], r = Math.max((x1 - x0) * 0.09, (y1 - y0) * 0.06);
  g.save(); g.globalAlpha = 0.9; g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.85; g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(cx, cy - r * 0.55); g.lineTo(cx + r * 0.45, cy); g.lineTo(cx, cy + r * 0.55); g.lineTo(cx - r * 0.45, cy); g.closePath(); g.fill();
  g.restore();
}

// a studio picture of the model (for the gallery)
export function studio(canvas) {
  const pad = 40, c = document.createElement('canvas'); c.width = canvas.width + pad * 2; c.height = canvas.height + pad;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, c.height);
  gr.addColorStop(0, '#f6f3ee'); gr.addColorStop(1, '#e6e0d6'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  const sh = g.createRadialGradient(c.width / 2, c.height - 18, 4, c.width / 2, c.height - 18, canvas.width * 0.42);
  sh.addColorStop(0, 'rgba(0,0,0,.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, c.height - 60, c.width, 60);
  g.drawImage(canvas, pad, pad * 0.6);
  return c.toDataURL('image/jpeg', 0.9);
}

// a life-size model on the floor: turns to face the visitor; wear(garment, colour) dresses it
const radial = (() => { let t = null; return () => {
  if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(c); t.userData.shared = true; return t; }; })();
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export async function standee(sex, height) {
  const all = await loadPhoto(), M = all[sex];
  const H = height, W = H * M.w / M.h, state = {};
  const geo = new THREE.PlaneGeometry(W, H); geo.translate(0, H / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex(render(M, {})), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false, color: 0xeae5de });
  const card = new THREE.Mesh(geo, mat), wp = new THREE.Vector3();
  card.onBeforeRender = (r, s, cam) => {
    card.getWorldPosition(wp); let ry = 0; for (let o = card.parent; o; o = o.parent) ry += o.rotation.y;
    card.rotation.y = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z) - ry; card.updateMatrixWorld();
  };
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.1, W * 0.5), new THREE.MeshBasicMaterial({ map: radial(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.004; sh.raycast = () => {};
  const root = new THREE.Group(); root.add(card, sh);
  root.userData.card = card;
  root.userData.wear = (g, col) => {
    if (g) state[g] = col;
    const old = mat.map; mat.map = tex(render(M, state)); mat.needsUpdate = true; old.dispose();
  };
  return root;
}

// a garment on a hanger (cut from the model photo), for the rail
export async function hanging(kind, height) {
  const all = await loadPhoto(), K = PHOTO[kind], M = all[K.sex];
  const L0 = layer(M, K.g, null), H = height, W = H * L0.canvas.width / L0.canvas.height;
  const mat = new THREE.MeshStandardMaterial({ map: tex(L0.canvas), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
  const geo = new THREE.PlaneGeometry(W, H); geo.translate(0, -H / 2, 0);
  const card = new THREE.Mesh(geo, mat);
  const wire = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.25 });
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 8, 20, Math.PI * 1.3), wire); hook.position.y = 0.06; hook.rotation.z = -0.3;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, W * 0.8, 8), wire); bar.rotation.z = Math.PI / 2; bar.position.y = -0.01;
  const root = new THREE.Group(); root.add(card, hook, bar);
  root.userData.photoSet = v => { const old = mat.map; mat.map = tex(layer(M, K.g, v.c).canvas); mat.needsUpdate = true; old.dispose(); };
  return root;
}

// a stack of folded pieces in every colour, the chosen one on top
export function folded(kind) {
  const K = PHOTO[kind], root = new THREE.Group(), boxes = [];
  const orig = { f_top: 0x1c1c20, m_tee: 0xf0eee9 }[K.g];
  const hex = c => c ? (c[0] << 16) | (c[1] << 8) | c[2] : orig;
  K.colors.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.26), new THREE.MeshStandardMaterial({ color: hex(c.c), roughness: 0.85 }));
    m.position.set((i % 2 ? 0.006 : -0.006), 0.0225 + i * 0.047, (i % 3 - 1) * 0.004); m.castShadow = m.receiveShadow = true; root.add(m); boxes.push(m);
  });
  root.userData.photoSet = v => {
    const order = [...K.colors.keys()].filter(i => K.colors[i] !== v).concat(K.colors.indexOf(v));
    order.forEach((ci, k) => boxes[k].material.color.setHex(hex(K.colors[ci].c)));
  };
  return root;
}
