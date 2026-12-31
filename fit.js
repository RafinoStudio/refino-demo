// Refino demo: virtual fitting (boutique) and bulk orders (clothing makers), both over a small 3D stage.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GARMENTS, SIZES, mannequin, garment, fitFor, defaultBody } from './wear.js';
import { PHOTO, sizeFor, loadPhoto, render as renderPhoto, layer as photoLayer } from './photo.js';

const $ = id => document.getElementById(id);
const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const toman = n => Math.round(n).toLocaleString('fa-IR');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const chips = (arr, on, attr = 'i') => arr.map((x, i) => `<button type="button" data-${attr}="${i}" class="${i === on ? 'on' : ''}">${x}</button>`).join('');
const mark = (el, i) => el.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));

const HTML = `
<section class="hv fit" id="tryv" hidden aria-labelledby="tyTitle">
  <header><div><h3 id="tyTitle"></h3><div class="mute">پرو روی مانکنی هم‌اندازه‌ی خودت</div></div><button class="x" id="tyClose" aria-label="بستن">×</button></header>
  <div class="hvview" id="tyView">
    <img id="tyBg" alt="عکس تو" hidden>
    <div class="fitbadge" id="tyFit"></div>
    <div class="hvtag fitnote" id="tyTag" hidden>پیش‌نمایش ساده‌ست. تو سایت اصلی، لباس دقیق و با چین و سایه روی عکست پوشونده می‌شه.</div>
    <div class="hvhint" id="tyHint">بکش تا بچرخه · با دو انگشت زوم کن</div>
  </div>
  <div class="hvctl fitctl">
    <div class="frow"><span class="lb">مدل</span><div class="sw" id="tyModels"></div></div>
    <div class="frow"><span class="lb">رنگ</span><div class="sw" id="tyColors"></div></div>
    <div class="frow" id="tyPatRow"><span class="lb">طرح</span><div class="sw" id="tyPats"></div></div>
    <div class="frow"><span class="lb">سایز</span><div class="sw" id="tySizes"></div></div>
    <details id="tyMe" open><summary>اندازه‌های من</summary>
      <div class="me">
        <div class="sw" id="tySex"><button type="button" data-s="f">زن</button><button type="button" data-s="m">مرد</button></div>
        <label>قد (سانت)<input type="number" id="tyH" inputmode="numeric" min="140" max="205"></label>
        <label>دور سینه (سانت)<input type="number" id="tyC" inputmode="numeric" min="70" max="140"></label>
        <label>دور کمر (سانت)<input type="number" id="tyW" inputmode="numeric" min="55" max="135"></label>
        <label>دور باسن (سانت)<input type="number" id="tyP" inputmode="numeric" min="75" max="145"></label>
      </div>
    </details>
    <div class="hvbtns"><label class="btn gold" id="tySelf">رو عکس خودم ببینم<input type="file" id="tyFile" accept="image/*" hidden></label><button type="button" class="btn ghost" id="tyBack" hidden>برگشت به مانکن</button></div>
    <p class="fine">عکست فقط تو دستگاه خودت می‌مونه و جایی فرستاده نمی‌شه.</p>
  </div>
</section>
<section class="hv fit" id="ordv" hidden aria-labelledby="odTitle">
  <header><div><h3 id="odTitle"></h3><div class="mute">سفارش عمده از همین تولیدی</div></div><button class="x" id="odClose" aria-label="بستن">×</button></header>
  <div class="hvview" id="odView"><div class="hvhint">بکش تا بچرخه</div></div>
  <form class="hvctl fitctl" id="odForm" novalidate>
    <div class="frow"><span class="lb">رنگ</span><div class="sw" id="odColors"></div></div>
    <div class="frow" id="odPatRow"><span class="lb">طرح</span><div class="sw" id="odPats"></div></div>
    <label class="chk" id="odLogoRow"><input type="checkbox" id="odLogo"> چاپ لوگوی فروشگاه شما <small id="odLogoP"></small></label>
    <div class="lb">تعداد از هر سایز</div>
    <div class="qty" id="odQty"></div>
    <div class="sum" id="odSum" aria-live="polite"></div>
    <div class="tiers" id="odTiers"></div>
    <div class="ofields">
      <label>نام و نام خانوادگی<input id="odName" autocomplete="name"></label>
      <label>شماره‌ی تماس<input id="odPhone" type="tel" inputmode="tel" autocomplete="tel"></label>
      <label>نام فروشگاه<input id="odShop"></label>
      <label>توضیح (پارچه، طرح، زمان تحویل)<textarea id="odNote" rows="2"></textarea></label>
    </div>
    <button class="btn red" id="odSend" type="submit">ثبت سفارش</button>
    <div class="msg" id="odMsg" role="status"></div>
  </form>
</section>`;

const CSS = `
.fit{grid-template-columns:minmax(0,1fr) 360px;grid-template-rows:auto minmax(0,1fr)}
.fit>header{grid-column:1/-1}
.fit .fitctl{display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:12px;overflow:auto;border-top:0;border-inline-start:1px solid var(--line);padding:14px 16px}
.fit .fitctl>*{flex:none}
.fit .frow{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:start}
.fit .lb{font-size:13px;color:var(--mute);padding-top:8px}
.fit .sw{display:flex;flex-wrap:wrap;gap:6px}
.fit .sw button{min-height:36px;padding:2px 12px;border-radius:999px;border:1px solid #3a3a44;background:#18181d;color:var(--ink);font-size:13px;cursor:pointer}
.fit .sw button.on{border-color:var(--gold);color:var(--gold)}
.fit .sw button.best::after{content:' ★';color:var(--gold)}
.fit details{border:1px solid var(--line);border-radius:14px;padding:8px 12px}
.fit summary{cursor:pointer;font-size:14px;font-weight:700;min-height:32px;display:flex;align-items:center}
.fit .me{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin-top:8px}
.fit .me .sw{grid-column:1/-1}
.fit .me label,.fit .ofields label{display:grid;gap:4px;font-size:13px;color:var(--mute)}
.fit input[type=number],.fit .ofields input,.fit .ofields textarea{min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid #3a3a44;background:#121216;color:var(--ink);font:inherit;font-size:15px;width:100%}
.fit .hvbtns .btn{min-height:44px}
.fit .fine{font-size:12px;color:var(--mute);margin:0}
.fitbadge{position:absolute;top:10px;inset-inline:10px;display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-start;pointer-events:none}
.fitbadge span{font-size:13px;padding:4px 12px;border-radius:999px;background:rgba(10,10,12,.78)}
.fitbadge .fok{color:#9be7b6}.fitbadge .fwarn{color:#ffd08a}
.fitnote{top:46px;bottom:auto;inset-inline:10px;border-radius:12px;white-space:normal}
.fit .chk{display:flex;gap:8px;align-items:center;font-size:14px}
.fit .chk input{width:20px;height:20px;accent-color:var(--red)}
.fit .chk small{color:var(--mute)}
.qty{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.qty label{display:grid;gap:4px;text-align:center;font-size:13px;font-weight:700}
.qty input{text-align:center;padding:6px 4px!important}
.sum{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:14px;background:#141418;border:1px solid var(--line);border-radius:14px;padding:10px 12px}
.sum dt{color:var(--mute)}.sum dd{margin:0}.sum .big{color:var(--gold);font-weight:900;font-size:17px}
.sum .warn{grid-column:1/-1;color:#ffd08a;font-size:13px}
.tiers{display:flex;gap:6px;flex-wrap:wrap;font-size:12px}
.tiers span{padding:4px 10px;border-radius:999px;border:1px solid #33333b;color:var(--mute)}
.tiers span.on{border-color:var(--gold);color:var(--gold)}
.ofields{display:grid;gap:8px}
.fit .msg{font-size:13px;color:#c9f5dc;display:none}
.fit .msg.err{color:#ffb4b4}

.pst{position:absolute;inset:0;overflow:hidden;touch-action:none;background:radial-gradient(ellipse 70% 60% at 50% 38%,#f7f4ef,#d8d0c3)}
.pst::after{content:'';position:absolute;left:50%;bottom:3%;width:46%;height:5%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(0,0,0,.28),transparent);pointer-events:none}
.pst.user{background:none}.pst.user::after{display:none}
.hvview .pst canvas{position:absolute;inset:auto;left:50%;top:50%;width:auto;height:auto;object-fit:fill;transform-origin:50% 50%;will-change:transform}
.hvview .pst canvas.pmodel{height:94%}
.pst .pload{position:absolute;inset:0;display:grid;place-items:center;color:#5a544c;font-size:14px}
.fit .pmodelnote{font-size:12px;color:var(--mute);margin:0}
@media(max-width:700px){.fit{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(220px,44%) minmax(0,1fr)}.fit .fitctl{border-inline-start:0;border-top:1px solid var(--line);padding:12px}.fit .sw{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.fit .sw button{flex:none}.fit .me .sw{flex-wrap:wrap}}
`;

let mounted = false;
const mount = () => {
  if (mounted) return; mounted = true;
  document.querySelector('.room').insertAdjacentHTML('beforeend', HTML);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
};

// a small lit stage: drag to turn the model, pinch or wheel to zoom; in photo mode drag moves it over the photo
function stage(view) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio));
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.9;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const img = view.querySelector('img'); if (img) img.after(R.domElement); else view.prepend(R.domElement);
  const S = new THREE.Scene(), bgCol = new THREE.Color(0x1a1a20); S.background = bgCol;
  const pm = new THREE.PMREMGenerator(R); const envRT = pm.fromScene(new RoomEnvironment(), 0.04); S.environment = envRT.texture; pm.dispose();
  S.add(new THREE.HemisphereLight(0xffffff, 0x554a44, 0.45));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.5); sun.position.set(1.6, 4.5, 3.2); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 2.2, bottom: -0.4, near: 0.5, far: 12 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0005;
  S.add(sun);
  const rim = new THREE.DirectionalLight(0xc8d8ff, 0.6); rim.position.set(-3, 3, -3); S.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshStandardMaterial({ color: 0x2a2a31, roughness: 0.6, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const holder = new THREE.Group(), spin = new THREE.Group(); holder.add(spin); S.add(holder);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  let H = 1.8, zoom = 1, photo = false, auto = true;
  const place = () => {
    const tv = Math.tan(THREE.MathUtils.degToRad(15)), d = Math.max((H * 0.58) / tv, 0.62 / (tv * cam.aspect)) / zoom;
    cam.position.set(0, H * (photo ? 0.5 : 0.56), d); cam.lookAt(0, H * 0.5, 0);
  };
  const size = () => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); place(); };
  const ro = new ResizeObserver(size); ro.observe(view);
  const pts = new Map(); let last = null, pinch = null;
  const down = e => { if (e.target.closest('button,label,input')) return; view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; pinch = null; auto = false; };
  const move = e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
      if (photo) { const k = (2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(15))) / view.clientHeight; holder.position.x += dx * k; holder.position.y -= dy * k; }
      else spin.rotation.y += dx * 0.012;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) { if (photo) holder.scale.multiplyScalar(d / pinch); else { zoom = Math.min(2.6, Math.max(0.8, zoom * d / pinch)); place(); } }
      pinch = d;
    }
  };
  const up = e => { pts.delete(e.pointerId); pinch = null; if (pts.size === 1) last = [...pts.values()][0]; };
  const wheel = e => { e.preventDefault(); const k = e.deltaY < 0 ? 1.07 : 0.93; if (photo) holder.scale.multiplyScalar(k); else { zoom = Math.min(2.6, Math.max(0.8, zoom * k)); place(); } };
  view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move); view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', wheel, { passive: false });
  let raf = 0, alive = true;
  const loop = () => { if (!alive) return; if (auto && !reduce && !photo) spin.rotation.y += 0.004; R.render(S, cam); raf = requestAnimationFrame(loop); };
  size(); loop();
  return {
    spin, holder,
    frame(h) { H = h; place(); },
    photoMode(on) {
      photo = on; floor.visible = !on; S.background = on ? null : bgCol; zoom = 1;
      holder.position.set(0, 0, 0); holder.scale.setScalar(1); spin.rotation.y = 0; auto = !on; place();
    },
    stop() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      view.removeEventListener('pointerdown', down); view.removeEventListener('pointermove', move); view.removeEventListener('pointerup', up); view.removeEventListener('pointercancel', up); view.removeEventListener('wheel', wheel);
      clear(spin); floor.geometry.dispose(); floor.material.dispose(); envRT.dispose();
      R.dispose(); R.forceContextLoss && R.forceContextLoss(); R.domElement.remove();
    },
  };
}
const clear = g => {
  [...g.children].forEach(c => { g.remove(c); c.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map && !m.material.map.userData.shared) m.material.map.dispose(); if (m.material.normalMap && !m.material.normalMap.userData.shared) m.material.normalMap.dispose(); m.material.dispose(); } }); });
};

let cur = null;
export function closeFit() {
  if (!cur) return;
  cur.stop(); cur = null;
  ['tryv', 'ordv'].forEach(id => { const el = $(id); if (el) el.hidden = true; });
}
const bodies = {}; // the visitor's measurements, kept while the page is open

// photo stage: the model photo (pinch to zoom, drag to look closer), or the visitor's photo with the garment to drag into place
function photoStage(view) {
  const bg = view.querySelector('img'), box = document.createElement('div'); box.className = 'pst';
  if (bg) bg.after(box); else view.prepend(box);
  box.innerHTML = '<div class="pload">در حال آوردن مدل…</div>';
  let el = null, tf = { x: 0, y: 0, s: 1 }, w0 = 0;
  const apply = () => { if (el) el.style.transform = `translate(-50%,-50%) translate(${tf.x}px,${tf.y}px) scale(${tf.s})`; };
  const pts = new Map(); let last = null, pinch = null;
  const down = e => { if (e.target.closest('button,label,input')) return; view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; pinch = null; };
  const move = e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { tf.x += e.clientX - last[0]; tf.y += e.clientY - last[1]; last = [e.clientX, e.clientY]; }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) tf.s = Math.min(4, Math.max(0.3, tf.s * d / pinch)); pinch = d; }
    apply();
  };
  const up = e => { pts.delete(e.pointerId); pinch = null; if (pts.size === 1) last = [...pts.values()][0]; };
  const wheel = e => { e.preventDefault(); tf.s = Math.min(4, Math.max(0.3, tf.s * (e.deltaY < 0 ? 1.08 : 0.93))); apply(); };
  view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move); view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', wheel, { passive: false });
  return {
    model(c, reset) { box.className = 'pst'; if (el) el.remove(); box.innerHTML = ''; el = c; c.className = 'pmodel'; c.style.width = ''; box.appendChild(c); if (reset) tf = { x: 0, y: 0, s: 1 }; apply(); },
    // garment over the visitor's photo; first time: centred, about half the frame wide
    user(c, reset) {
      box.className = 'pst user'; if (el) el.remove(); box.innerHTML = ''; el = c; c.className = 'player';
      if (reset || !w0) { w0 = box.clientWidth * 0.5; tf = { x: 0, y: -box.clientHeight * 0.04, s: 1 }; }
      c.style.width = Math.min(w0, box.clientHeight * 0.75 * c.width / c.height) + 'px'; box.appendChild(c); apply();
    },
    stop() {
      view.removeEventListener('pointerdown', down); view.removeEventListener('pointermove', move); view.removeEventListener('pointerup', up); view.removeEventListener('pointercancel', up); view.removeEventListener('wheel', wheel);
      box.remove();
    },
  };
}

function tryPhoto(start, models, setVariant) {
  const box = $('tryv'); box.hidden = false;
  const st = photoStage($('tyView'));
  let it = start, ci = it.cur || 0, size = null, photo = false, M = null, gen = 0;
  const K = () => PHOTO[it.p.photo.kind];
  const body = () => (bodies[K().sex] = bodies[K().sex] || defaultBody(K().sex));
  const fillMe = () => { const b = body(); $('tyH').value = b.h; $('tyC').value = b.chest; $('tyW').value = b.waist; $('tyP').value = b.hip; mark($('tySex'), K().sex === 'f' ? 0 : 1); };
  const draw = async (reset) => {
    const my = ++gen, all = await loadPhoto(); if (my !== gen || !cur) return;
    M = all[K().sex]; const col = K().colors[ci].c;
    if (photo) st.user(photoLayer(M, K().g, col).canvas, reset); else st.model(renderPhoto(M, { [K().g]: col }), reset);
  };
  const ui = () => {
    const k = K(), fit = sizeFor(it.p.photo.kind, body());
    if (!size) size = fit.best;
    $('tyTitle').textContent = it.p.name;
    $('tyColors').innerHTML = chips(k.colors.map(c => c.n), ci);
    $('tyPatRow').hidden = true;
    $('tySizes').innerHTML = SIZES.map((x, i) => `<button type="button" data-i="${i}" class="${x === size ? 'on' : ''} ${x === fit.best ? 'best' : ''}">${x}</button>`).join('');
    const msg = { fit: ['fok', 'اندازه‌ته'], tight: ['fwarn', 'برات تنگه'], loose: ['fwarn', 'برات گشاده'] }[fit.feel(size)];
    $('tyFit').innerHTML = `<span>★ سایز پیشنهادی تو ${fit.best}</span><span class="${msg[0]}">سایز ${size} ${msg[1]}</span>`;
  };
  box.querySelector('.mute').textContent = 'لباس رو تن مدل، با رنگ و سایز دلخواه';
  // the visitor's own photo comes with the hosted site; for now the button is shown, switched off
  $('tyFile').disabled = true; $('tySelf').classList.replace('gold', 'ghost'); $('tySelf').classList.add('soon'); $('tySelf').setAttribute('aria-disabled', 'true');
  $('tySelf').firstChild.textContent = 'رو عکس خودم ببینم'; $('tySelf').insertAdjacentHTML('beforeend', '<small>به‌زودی</small>');
  box.querySelector('.fine').hidden = true;
  $('tyHint').textContent = 'با دو انگشت زوم کن · بکش تا جابه‌جا بشه';
  $('tyModels').innerHTML = chips(models.map(m => m.p.short), models.indexOf(it));
  fillMe(); ui(); draw(true);
  const on = (id, ev, fn) => { $(id).addEventListener(ev, fn); return () => $(id).removeEventListener(ev, fn); };
  const pick = fn => e => { const b = e.target.closest('button'); if (b) fn(+b.dataset.i, b); };
  const readMe = () => {
    const n = (id, lo, hi, d) => { const v = +$(id).value; return v >= lo && v <= hi ? v : d; };
    const b = body(); Object.assign(b, { h: n('tyH', 140, 205, b.h), chest: n('tyC', 70, 140, b.chest), waist: n('tyW', 55, 135, b.waist), hip: n('tyP', 75, 145, b.hip) });
    size = null; ui();
  };
  let tmr = 0;
  const offs = [
    on('tyModels', 'click', pick(i => { const sex0 = K().sex; it = models[i]; ci = it.cur || 0; size = null; mark($('tyModels'), i); if (K().sex !== sex0) fillMe(); ui(); draw(true); })),
    on('tyColors', 'click', pick(i => { ci = i; setVariant(it, i); mark($('tyColors'), i); draw(false); })),
    on('tySizes', 'click', pick(i => { size = SIZES[i]; ui(); })),
    on('tySex', 'click', e => { e.preventDefault(); mark($('tySex'), K().sex === 'f' ? 0 : 1); }),
    ...['tyH', 'tyC', 'tyW', 'tyP'].map(id => on(id, 'input', () => { clearTimeout(tmr); tmr = setTimeout(readMe, 350); })),
    on('tyFile', 'change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = '';
      const bg = $('tyBg'); if (bg.dataset.url) URL.revokeObjectURL(bg.dataset.url);
      bg.src = bg.dataset.url = URL.createObjectURL(f); bg.hidden = false;
      photo = true; draw(true);
      $('tyTag').hidden = false; $('tyBack').hidden = false; $('tyBack').textContent = 'برگشت به مدل'; $('tyHint').textContent = 'لباس رو بکش روی بدنت · با دو انگشت بزرگ و کوچیکش کن';
    }),
    on('tyBack', 'click', () => {
      photo = false; draw(true); $('tyBg').hidden = true; $('tyTag').hidden = true; $('tyBack').hidden = true; $('tyHint').textContent = 'با دو انگشت زوم کن · بکش تا جابه‌جا بشه';
    }),
  ];
  $('tyClose').onclick = closeFit;
  cur = { stop() { gen++; offs.forEach(f => f()); clearTimeout(tmr); st.stop(); box.querySelector('.mute').textContent = 'پرو روی مانکنی هم‌اندازه‌ی خودت'; $('tyFile').disabled = false; $('tySelf').classList.remove('soon'); $('tySelf').classList.replace('ghost', 'gold'); $('tySelf').removeAttribute('aria-disabled'); const sm = $('tySelf').querySelector('small'); if (sm) sm.remove(); box.querySelector('.fine').hidden = false; $('tyBack').textContent = 'برگشت به مانکن'; if ($('tyBg').dataset.url) { URL.revokeObjectURL($('tyBg').dataset.url); delete $('tyBg').dataset.url; } $('tyBg').hidden = true; $('tyTag').hidden = true; $('tyBack').hidden = true; } };
}

// ── boutique: try a garment on a mannequin of your size, or over your own photo
export function tryOn(start, models, setVariant) {
  mount(); closeFit();
  if (start.p.photo) return tryPhoto(start, models, setVariant);
  const box = $('tryv'); box.hidden = false;
  const st = stage($('tyView'));
  let it = start, ci = it.cur || 0, pi = 0, size = null, photo = false, sex = GARMENTS[it.p.wear.kind].sex;
  const body = () => (bodies[sex] = bodies[sex] || defaultBody(sex));
  const fillMe = () => { const b = body(); $('tyH').value = b.h; $('tyC').value = b.chest; $('tyW').value = b.waist; $('tyP').value = b.hip; mark($('tySex'), sex === 'f' ? 0 : 1); };
  const build = () => {
    const G = GARMENTS[it.p.wear.kind], b = body(), fit = fitFor(it.p.wear.kind, b);
    if (!size) size = fit.best;
    clear(st.spin);
    const man = mannequin(b);
    man.visible = !photo;
    st.spin.add(man);
    st.spin.add(garment(it.p.wear.kind, man.userData.ctx, { size, color: G.colors[ci].c, pattern: pi }));
    st.frame(1.8 * b.h / 170);
    $('tyTitle').textContent = it.p.name;
    $('tyColors').innerHTML = chips(G.colors.map(c => c.n), ci);
    $('tyPatRow').hidden = !G.patterns.length; $('tyPats').innerHTML = chips(G.patterns, pi);
    $('tySizes').innerHTML = SIZES.map((s, i) => `<button type="button" data-i="${i}" class="${s === size ? 'on' : ''} ${s === fit.best ? 'best' : ''}">${s}</button>`).join('');
    const feel = fit.feel(size), msg = { fit: ['fok', 'این سایز اندازه‌ته'], tight: ['fwarn', 'این سایز برات تنگه'], loose: ['fwarn', 'این سایز برات گشاده'] }[feel];
    $('tyFit').innerHTML = `<span>★ سایز پیشنهادی تو ${fit.best}</span><span class="${msg[0]}">${msg[1].replace('این سایز', 'سایز ' + size)}</span>`;
  };
  $('tyModels').innerHTML = chips(models.map(m => m.p.short), models.indexOf(it));
  fillMe(); build();
  const on = (id, ev, fn) => { $(id).addEventListener(ev, fn); return () => $(id).removeEventListener(ev, fn); };
  const pick = fn => e => { const b = e.target.closest('button'); if (b) fn(+b.dataset.i, b); };
  const readMe = () => {
    const n = (id, lo, hi, d) => { const v = +$(id).value; return v >= lo && v <= hi ? v : d; };
    const b = body(); Object.assign(b, { h: n('tyH', 140, 205, b.h), chest: n('tyC', 70, 140, b.chest), waist: n('tyW', 55, 135, b.waist), hip: n('tyP', 75, 145, b.hip) });
    size = null; build();
  };
  let tmr = 0;
  const offs = [
    on('tyModels', 'click', pick(i => { it = models[i]; ci = it.cur || 0; pi = 0; size = null; mark($('tyModels'), i); build(); })),
    on('tyColors', 'click', pick(i => { ci = i; setVariant(it, i); build(); })),
    on('tyPats', 'click', pick(i => { pi = i; build(); })),
    on('tySizes', 'click', pick(i => { size = SIZES[i]; build(); })),
    on('tySex', 'click', e => { const b = e.target.closest('button'); if (!b) return; sex = b.dataset.s; size = null; fillMe(); build(); }),
    ...['tyH', 'tyC', 'tyW', 'tyP'].map(id => on(id, 'input', () => { clearTimeout(tmr); tmr = setTimeout(readMe, 350); })),
    on('tyFile', 'change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = '';
      const bg = $('tyBg'); if (bg.dataset.url) URL.revokeObjectURL(bg.dataset.url);
      bg.src = bg.dataset.url = URL.createObjectURL(f); bg.hidden = false;
      photo = true; st.photoMode(true); build();
      $('tyTag').hidden = false; $('tyBack').hidden = false; $('tyHint').textContent = 'لباس رو بکش روی بدنت · با دو انگشت بزرگ و کوچیکش کن';
    }),
    on('tyBack', 'click', () => {
      photo = false; st.photoMode(false); build(); $('tyBg').hidden = true; $('tyTag').hidden = true; $('tyBack').hidden = true; $('tyHint').textContent = 'بکش تا بچرخه · با دو انگشت زوم کن';
    }),
  ];
  $('tyClose').onclick = closeFit;
  cur = { stop() { offs.forEach(f => f()); clearTimeout(tmr); st.stop(); if ($('tyBg').dataset.url) { URL.revokeObjectURL($('tyBg').dataset.url); delete $('tyBg').dataset.url; } $('tyBg').hidden = true; $('tyTag').hidden = true; $('tyBack').hidden = true; } };
}

// ── clothing makers: pick colour and print, quantities per size, see the price per piece fall with volume
export function orderView(it, setVariant, floorName) {
  mount(); closeFit();
  $('ordv').hidden = false; $('odMsg').style.display = 'none';
  const p = it.p, ph = !!p.photo;
  const st = ph ? photoStage($('odView')) : stage($('odView'));
  const kind = ph ? p.photo.kind : p.wear.kind, G = ph ? { colors: PHOTO[kind].colors, patterns: [], sex: PHOTO[kind].sex } : GARMENTS[kind];
  let ci = it.cur || 0, pi = 0, logo = false;
  const qty = { S: 20, M: 40, L: 40, XL: 20, XXL: 0 };
  let gar = null, man = null, gen = 0;
  if (!ph) { man = mannequin(defaultBody(G.sex)); st.spin.add(man); st.frame(1.8 * defaultBody(G.sex).h / 170); }
  const dress = ph ? async () => {
    const my = ++gen, all = await loadPhoto(); if (my !== gen) return;
    const k = PHOTO[kind]; st.model(renderPhoto(all[k.sex], { [k.g]: G.colors[ci].c }, logo && k.logo ? { g: k.g, at: k.logo } : null), false);
  } : () => { if (gar) { st.spin.remove(gar); clear({ children: [gar], remove() {} }); } gar = garment(kind, man.userData.ctx, { size: 'M', color: G.colors[ci].c, pattern: pi, logo }); st.spin.add(gar); };
  $('odTitle').textContent = p.name;
  $('odColors').innerHTML = chips(G.colors.map(c => c.n), ci);
  $('odPatRow').hidden = !G.patterns.length; $('odPats').innerHTML = chips(G.patterns, pi);
  $('odLogoRow').hidden = !p.logoPrice; $('odLogo').checked = false; $('odLogoP').textContent = p.logoPrice ? `(+${toman(p.logoPrice)} تومان هر عدد)` : '';
  $('odQty').innerHTML = SIZES.map(s => `<label>${s}<input type="number" inputmode="numeric" min="0" step="10" data-s="${s}" value="${qty[s]}"></label>`).join('');
  const calc = () => {
    const n = SIZES.reduce((a, s) => a + qty[s], 0), min = p.tiers[0][0];
    let tier = 0; p.tiers.forEach((t, i) => { if (n >= t[0]) tier = i; });
    const unit = p.tiers[tier][1] + (logo ? p.logoPrice || 0 : 0);
    const days = n <= 200 ? '۱۰ تا ۱۴' : n <= 500 ? '۱۵ تا ۲۰' : '۲۵ تا ۳۰';
    $('odSum').innerHTML = `<dt>جمع سفارش</dt><dd>${fa(n)} عدد</dd><dt>قیمت هر عدد</dt><dd>${toman(unit)} تومان</dd><dt>جمع کل</dt><dd class="big">${toman(unit * n)} تومان</dd><dt>زمان تحویل</dt><dd>حدود ${days} روز کاری</dd>${n < min ? `<p class="warn">کمترین سفارش ${fa(min)} عدده.</p>` : ''}`;
    $('odTiers').innerHTML = p.tiers.map((t, i) => `<span class="${i === tier && n >= min ? 'on' : ''}">از ${fa(t[0])} عدد: ${toman(t[1])}</span>`).join('');
    return n;
  };
  dress(); calc();
  const on = (id, ev, fn) => { $(id).addEventListener(ev, fn); return () => $(id).removeEventListener(ev, fn); };
  const pick = fn => e => { const b = e.target.closest('button'); if (b) fn(+b.dataset.i); };
  const offs = [
    on('odColors', 'click', pick(i => { ci = i; mark($('odColors'), i); setVariant(it, i); dress(); })),
    on('odPats', 'click', pick(i => { pi = i; mark($('odPats'), i); dress(); })),
    on('odLogo', 'change', () => { logo = $('odLogo').checked; dress(); calc(); }),
    on('odQty', 'input', e => { const s = e.target.dataset.s; if (s) { qty[s] = Math.max(0, Math.round(+e.target.value || 0)); calc(); } }),
    on('odForm', 'submit', e => {
      e.preventDefault();
      const n = calc(), m = $('odMsg'); m.style.display = 'block';
      if (!$('odName').value.trim() || !/\d{7,}/.test($('odPhone').value.replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))) { m.className = 'msg err'; m.textContent = 'نام و شماره‌ی تماس رو کامل بنویس.'; return; }
      if (n < p.tiers[0][0]) { m.className = 'msg err'; m.textContent = `کمترین سفارش ${fa(p.tiers[0][0])} عدده.`; return; }
      m.className = 'msg'; m.textContent = `سفارش ${fa(n)} عدد ${p.name} آماده‌ست. این نسخه‌ی نمایشیه؛ تو سایت اصلی همین سفارش مستقیم به تولیدی ${floorName} می‌رسه.`;
    }),
  ];
  $('odClose').onclick = closeFit;
  const hint = $('odView').querySelector('.hvhint'); hint.textContent = ph ? 'با دو انگشت زوم کن' : 'بکش تا بچرخه';
  cur = { stop() { gen++; offs.forEach(f => f()); st.stop(); } };
}
