// Refino · seller panel, tower-wide search, trust (verified badge, ratings, reviews).
// Demo: everything lives in this browser (localStorage, with an in-memory fallback). No server calls.
import { CATALOG } from './products.js';

const $ = id => document.getElementById(id);
const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const en = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const money = n => fa(Math.round(n).toLocaleString('en-US').replace(/,/g, '٬'));
const parsePrice = s => +en(s).replace(/[^\d]/g, '') || 0;
const norm = s => String(s || '').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u0652\u200c\u200f]/g, '').replace(/[ۀة]/g, 'ه').replace(/أ|إ|آ/g, 'ا').toLowerCase().trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const RF = () => window.RF || {};
const FLOORS = () => RF().FL || [];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ── storage (sandboxed pages may forbid localStorage: fall back to memory)
const KEY = 'rf_demo_v1';
let mem = null;
const load = () => { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { mem = {}; } return mem; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* memory only */ } };
const db = () => { const d = load(); d.products ??= []; d.orders ??= []; d.reviews ??= {}; d.store ??= null; return d; };

// ── styles
const css = `
.ib{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:50%;border:1px solid #33333b;background:#15151a;cursor:pointer;color:var(--ink)}
.ib svg{width:20px;height:20px}
nav .sel-link{min-height:40px;padding:4px 16px;font-size:15px}
nav .ib.sel-ic{display:none}
@media(max-width:760px){nav .sel-link{display:none}nav .ib.sel-ic{display:grid}}
@media(max-width:760px){nav .ib.srch-ic{margin-inline-start:auto}nav .btn.red{margin-inline-start:0}}
@media(min-width:761px){nav .ib.srch-ic{margin-inline-start:4px}}
.sel-badge{position:absolute;top:-5px;inset-inline-end:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--red);color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;line-height:1}
nav .btn{white-space:nowrap}
@media(max-width:420px){nav .in{gap:8px}nav .btn.red{padding:4px 14px;font-size:14px}.logo{font-size:20px}}
.fsearch{display:flex;align-items:center;gap:10px;margin-top:18px;max-width:560px;min-height:52px;padding:0 18px;border-radius:999px;border:1px solid #33333b;background:var(--bg2);color:var(--mute);cursor:text;font-size:15px;width:100%;text-align:start}
.fsearch svg{width:20px;height:20px;flex:none}
.sx{max-width:min(720px,96vw)}
.sxbox{background:#0d0d10;border:1px solid #2e2e36;border-radius:22px;overflow:hidden;display:grid;grid-template-rows:auto auto minmax(0,1fr);max-height:min(86vh,760px)}
.sxtop{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 16px;border-bottom:1px solid var(--line)}
.sxtop svg{width:22px;height:22px;flex:none;color:var(--mute)}
.sxtop input{flex:1;min-height:48px;border:0;background:transparent;font-size:18px;outline:none}
.sxchips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:10px 16px;border-bottom:1px solid var(--line)}
.chip{flex:none;min-height:36px;padding:2px 14px;border-radius:999px;border:1px solid #3a3a44;background:#18181d;font-size:14px;cursor:pointer;color:var(--ink)}
.chip.on{background:var(--red);border-color:var(--red);color:#fff}
.sxres{overflow:auto;padding:8px 8px 16px}
.sxh{font-size:13px;color:var(--mute);padding:10px 10px 6px}
.sxi{display:flex;align-items:center;gap:12px;width:100%;padding:10px;border-radius:14px;border:0;background:transparent;cursor:pointer;text-align:start;color:var(--ink)}
.sxi:hover,.sxi:focus-visible,.sxi.act{background:#18181e}
.sxi .th{width:52px;height:52px;flex:none;border-radius:12px;background:#1d1d23;display:grid;place-items:center;font-weight:900;color:var(--red);overflow:hidden}
.sxi .th img{width:100%;height:100%;object-fit:cover}
.sxi .tx{flex:1;display:grid;gap:2px}
.sxi .tx b{font-size:15px;line-height:1.4}
.sxi .tx span{font-size:13px;color:var(--mute)}
.sxi .pr{font-weight:900;color:var(--gold);font-size:14px;white-space:nowrap}
.sxi mark{background:none;color:var(--red)}
.sxempty{padding:30px 16px;text-align:center;color:var(--mute)}
.vf{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:#7ee2a8;padding:1px 9px;border-radius:999px;background:rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.35);white-space:nowrap}
.vf svg{width:13px;height:13px}
.stars{color:var(--gold);letter-spacing:1px}
#rTrust{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13px;color:#d4d4d8;margin-top:4px}
#rTrust .sv-open{min-height:32px;padding:0 12px;border-radius:999px;border:1px solid var(--gold);background:transparent;color:var(--gold);font-size:13px;font-weight:700;cursor:pointer}
.u.vu{position:relative}
.u.vu::after{content:'';position:absolute;top:6px;inset-inline-start:6px;width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px #22c55e}
.u.mine{border-color:var(--gold)!important;color:var(--gold)}
#pTrust{margin-top:12px;border-top:1px solid #2a2a31;padding-top:10px;font-size:14px}
#pTrust .rh{display:flex;align-items:center;justify-content:space-between;gap:8px}
#pTrust .rh button{border:0;background:none;color:var(--gold);font-size:13px;cursor:pointer;padding:6px 0}
#pTrust .rv{margin-top:8px;padding:8px 10px;border-radius:12px;background:#16161b}
#pTrust .rv b{font-size:13px}
#pTrust .rv p{margin:2px 0 0;font-size:13px;color:#d4d4d8}
#pTrust .rf{display:grid;gap:8px;margin-top:10px}
#pTrust .rf .st{display:flex;gap:2px;direction:ltr;justify-content:flex-end}
#pTrust .rf .st button{border:0;background:none;font-size:24px;line-height:1;color:#4a4a52;cursor:pointer;padding:2px}
#pTrust .rf .st button.on{color:var(--gold)}
#pTrust textarea,.sp input,.sp select,.sp textarea{width:100%;min-height:46px;padding:10px 14px;border-radius:12px;border:1px solid #33333b;background:#111115;color:var(--ink);font-size:15px}
#pTrust textarea{min-height:70px;resize:vertical}
#pTrust .rf .btn{min-height:40px;font-size:14px}
.sv{position:absolute;inset:0;z-index:6;background:#0b0b0e;display:grid;grid-template-rows:auto minmax(0,1fr)}
.sv header{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid var(--line)}
.sv .lg{width:52px;height:52px;border-radius:14px;flex:none;display:grid;place-items:center;font-weight:900;font-size:22px;color:#fff;overflow:hidden}
.sv .lg img{width:100%;height:100%;object-fit:cover}
.sv .grid{overflow:auto;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;align-content:start;grid-auto-rows:max-content}
.pc{border:1px solid #2a2a31;border-radius:16px;overflow:hidden;background:#121216;display:flex;flex-direction:column;align-self:start}
.pc .im{aspect-ratio:1;background:#1b1b21;display:grid;place-items:center;color:#55555e;font-size:40px;font-weight:900}
.pc .im img{width:100%;height:100%;object-fit:cover}
.pc .bd{padding:10px 12px;display:grid;gap:4px;flex:1}
.pc .bd b{font-size:15px;line-height:1.4}
.pc .bd .pr{color:var(--gold);font-weight:900;font-size:15px}
.pc .bd .cl{font-size:12px;color:var(--mute)}
.pc .btn{min-height:40px;font-size:14px;margin:0 12px 12px;padding:4px 12px}
.sel{max-width:min(1180px,98vw)}
.sp{background:#0b0b0e;border:1px solid #2e2e36;border-radius:22px;overflow:hidden;display:grid;grid-template-rows:auto minmax(0,1fr);height:min(92vh,860px);position:relative}
.sp>header{display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--line);background:#0e0e12}
.sp>header h3{font-size:19px}
.sp>header .who{font-size:13px;color:var(--mute)}
.sp .body{display:grid;grid-template-columns:220px minmax(0,1fr);min-height:0}
.sp .tabs{border-inline-end:1px solid var(--line);padding:12px;display:grid;gap:6px;align-content:start;background:#0d0d11}
.sp .tabs button{display:flex;align-items:center;gap:10px;min-height:46px;padding:0 14px;border-radius:12px;border:0;background:transparent;color:#d4d4d8;font-size:15px;font-weight:700;cursor:pointer;text-align:start}
.sp .tabs button svg{width:20px;height:20px;flex:none}
.sp .tabs button.on{background:rgba(255,31,61,.14);color:#fff;box-shadow:inset 3px 0 0 var(--red)}
.sp .tabs .cnt{margin-inline-start:auto;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--red);color:#fff;font-size:12px;display:grid;place-items:center}
.sp .main{overflow:auto;padding:20px clamp(14px,2.4vw,28px) 40px}
.sp h4{margin:0 0 4px;font-size:22px;font-weight:900}
.sp .sub{color:var(--mute);font-size:14px;margin-bottom:18px}
.kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.kp div{padding:16px;border-radius:16px;background:#121216;border:1px solid #24242b}
.kp b{display:block;font-size:28px;font-weight:900;line-height:1.3}
.kp span{font-size:13px;color:var(--mute)}
.kp i{font-style:normal;font-size:12px;color:#7ee2a8}
.cardx{margin-top:14px;padding:16px;border-radius:16px;background:#121216;border:1px solid #24242b}
.cardx h5{margin:0 0 10px;font-size:16px}
.cols2{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px}
.chart{display:flex;align-items:flex-end;gap:10px;height:160px;padding-top:10px}
.chart div{flex:1;display:grid;gap:6px;justify-items:center;font-size:12px;color:var(--mute);height:100%;align-content:end}
.chart i{display:block;width:100%;max-width:38px;border-radius:8px 8px 4px 4px;background:linear-gradient(180deg,var(--red),#7a0f1f);transform-origin:bottom;animation:grow .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes grow{from{transform:scaleY(0)}}
.todo{display:grid;gap:8px}
.todo button{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid #2a2a31;background:#15151a;color:var(--ink);cursor:pointer;text-align:start;font-size:14px}
.todo .ck{width:22px;height:22px;flex:none;border-radius:50%;border:2px solid #44444c;display:grid;place-items:center;font-size:12px}
.todo .done .ck{background:#22c55e;border-color:#22c55e;color:#04140a}
.todo .done span{color:var(--mute);text-decoration:line-through}
.bar{height:8px;border-radius:99px;background:#22222a;overflow:hidden;margin:6px 0 12px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--red),var(--gold));transition:width .5s}
.tb{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
.tb input{flex:1;min-width:180px}
.tb .btn{min-height:46px}
.plist2{display:grid;gap:10px}
.pr2{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px;border-radius:16px;background:#121216;border:1px solid #24242b}
.pr2 .im{width:64px;height:64px;border-radius:12px;background:#1d1d23;display:grid;place-items:center;font-weight:900;color:#55555e;overflow:hidden;font-size:24px}
.pr2 .im img{width:100%;height:100%;object-fit:cover}
.pr2 b{font-size:15px}
.pr2 .meta{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;color:var(--mute);margin-top:2px}
.pr2 .meta .g{color:var(--gold);font-weight:700}
.tag{display:inline-block;font-size:12px;padding:0 8px;border-radius:999px;border:1px solid #3a3a44}
.tag.r{color:#fda4af;border-color:#7f1d1d;background:#2a0d14}
.tag.y{color:#fde68a;border-color:#78590f;background:#2a210a}
.tag.g{color:#86efac;border-color:#1f5a3a;background:#0e2318}
.tag.b{color:#a5b4fc;border-color:#3730a3;background:#13143a}
.acts2{display:flex;gap:6px;align-items:center}
.acts2 button{width:40px;height:40px;border-radius:12px;border:1px solid #33333b;background:#17171c;color:var(--ink);cursor:pointer;display:grid;place-items:center}
.acts2 button svg{width:18px;height:18px}
.sw2{position:relative;width:46px;height:26px;flex:none;border-radius:99px;background:#33333b;border:0;cursor:pointer;transition:background .2s}
.sw2::after{content:'';position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:inset-inline-start .2s}
.sw2[aria-checked=true]{background:#22c55e}
.sw2[aria-checked=true]::after{inset-inline-start:23px}
.empty{padding:36px 16px;text-align:center;color:var(--mute);border:1px dashed #33333b;border-radius:16px}
.sheet{position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}
.sheet>div{width:min(560px,100%);max-height:100%;overflow:auto;background:#101014;border:1px solid #33333b;border-radius:20px;padding:18px}
.sheet h4{display:flex;align-items:center;justify-content:space-between}
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.fgrid label,.fcol label{display:grid;gap:6px;font-size:14px;color:#d4d4d8}
.fgrid .w{grid-column:1/-1}
.fcol{display:grid;gap:12px}
.drop{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;border:1.5px dashed #3a3a44;background:#121216;cursor:pointer}
.drop .im{width:72px;height:72px;border-radius:12px;background:#1d1d23;display:grid;place-items:center;overflow:hidden;color:#55555e;flex:none}
.drop .im img{width:100%;height:100%;object-fit:cover}
.err{color:#fda4af;font-size:13px;min-height:18px}
.ords{display:grid;gap:10px}
.or{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 14px;border-radius:16px;background:#121216;border:1px solid #24242b}
.or.new{border-color:rgba(255,31,61,.55);box-shadow:0 0 0 1px rgba(255,31,61,.2)}
.or b{font-size:15px}
.or .meta{font-size:13px;color:var(--mute);display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:2px}
.or select{min-height:40px;width:auto;padding:4px 10px;font-size:14px}
.or .acts2 a{width:40px;height:40px;border-radius:12px;border:1px solid #33333b;background:#17171c;display:grid;place-items:center;color:var(--ink)}
.or .acts2 a svg{width:18px;height:18px}
.store2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr);gap:18px;align-items:start}
.pv{position:sticky;top:0;border-radius:20px;overflow:hidden;border:1px solid #2a2a31;background:#0f0f13}
.pv .cov{height:90px;background:linear-gradient(120deg,var(--acc,#ff1f3d),#120509)}
.pv .hd{display:flex;align-items:flex-end;gap:12px;padding:0 16px;margin-top:-30px}
.pv .lg{width:72px;height:72px;border-radius:18px;border:3px solid #0f0f13;background:var(--acc,#ff1f3d);display:grid;place-items:center;font-size:30px;font-weight:900;color:#fff;overflow:hidden;flex:none}
.pv .lg img{width:100%;height:100%;object-fit:cover}
.pv .in2{padding:10px 16px 16px;display:grid;gap:8px;font-size:14px}
.pv .in2 h5{margin:0;font-size:20px}
.pv .bio{color:#d4d4d8}
.pv .ct{display:flex;flex-wrap:wrap;gap:6px}
.pv .mini{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.pv .mini div{aspect-ratio:1;border-radius:10px;background:#1b1b21;overflow:hidden;display:grid;place-items:center;color:#55555e;font-weight:900}
.pv .mini img{width:100%;height:100%;object-fit:cover}
.colors{display:flex;gap:8px;flex-wrap:wrap}
.colors button{width:36px;height:36px;border-radius:50%;border:2px solid transparent;cursor:pointer}
.colors button.on{border-color:#fff;box-shadow:0 0 0 2px #0b0b0e inset}
.lgn{display:grid;place-items:center;height:100%;padding:20px}
.lgn>div{width:min(420px,100%);display:grid;gap:14px;text-align:center}
.lgn h4{font-size:26px}
.lgn input{text-align:center;font-size:22px;letter-spacing:2px;min-height:56px}
.lgn .btn{min-height:52px}
.lgn .demo{font-size:13px;color:var(--gold);background:#1c170a;border:1px solid #4a3a12;border-radius:12px;padding:8px}
.feat{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:26px}
.feat div{padding:18px;border-radius:18px;background:var(--bg2);border:1px solid var(--line)}
.feat b{display:block;font-size:17px;margin:8px 0 4px}
.feat p{font-size:14px;color:var(--mute)}
.feat svg{width:30px;height:30px;color:var(--red)}
.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(30px);z-index:99;opacity:0;padding:12px 20px;border-radius:14px;background:#10241a;border:1px solid #1f5a3a;color:#c9f5dc;font-size:14px;transition:.3s;pointer-events:none;max-width:90vw;text-align:center}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
@media(max-width:860px){
  .sp .body{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  .sp .tabs{display:flex;overflow-x:auto;scrollbar-width:none;border-inline-end:0;border-bottom:1px solid var(--line);padding:8px}
  .sp .tabs button{flex:none;min-height:40px;font-size:14px;padding:0 12px}
  .sp .tabs button.on{box-shadow:inset 0 -3px 0 var(--red)}
  .kp{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cols2,.store2{grid-template-columns:minmax(0,1fr)}
  .pv{position:static}
}
@media(max-width:560px){
  .sel{max-width:100vw;max-height:100vh;margin:0}
  .sp{height:100dvh;border-radius:0;border:0}
  .fgrid{grid-template-columns:minmax(0,1fr)}
  .pr2{grid-template-columns:56px minmax(0,1fr)}
  .pr2 .im{width:56px;height:56px}
  .pr2 .acts2{grid-column:1/-1;justify-content:flex-end}
  .sx{max-width:100vw;max-height:100vh;margin:0}
  .sxbox{max-height:100dvh;height:100dvh;border-radius:0;border:0}
  .kp b{font-size:24px}
}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

// ── icons
const I = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 9h16l-1.5-5h-13zM5 9v11h14V9M9 20v-6h6v6"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
};
const vfBadge = '<span class="vf">' + I.check + 'تأییدشده</span>';

let toastT;
const toast = msg => { let t = $('rfToast'); if (!t) { document.body.insertAdjacentHTML('beforeend', '<div class="toast" id="rfToast" role="status"></div>'); t = $('rfToast'); } t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); };

// ── sample trust data: every unit is a demo shop; most are verified, ratings 4.3–4.9
const unitInfo = (i, u) => { const h = hash(i + ':' + u); return { verified: h % 7 !== 3, rating: 4.3 + (h % 7) / 10, count: 18 + (h % 140), reply: ['کمتر از ۱ ساعت', 'کمتر از ۳ ساعت', 'همون روز'][h % 3] }; };
const SAMPLE_REVIEWS = [
  ['سارا', 5, 'دقیقاً همون چیزی بود که تو واحد سه‌بعدی دیده بودم.'],
  ['محمد', 5, 'فروشنده خیلی خوش‌برخورد بود و سریع جواب داد.'],
  ['نگار', 4, 'کیفیت خوب، فقط ارسالش یه روز دیرتر رسید.'],
  ['علی', 5, 'رنگش زنده‌تر از عکس بود؛ راضی‌ام.'],
  ['مریم', 4, 'قیمتش منصفانه بود، بسته‌بندی هم تمیز.'],
];
const starStr = r => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));

// ═════════ 1 · search across the whole tower ═════════
function searchIndex() {
  const out = [], F = FLOORS();
  F.forEach((f, i) => {
    out.push({ type: 'floor', i, title: `طبقه‌ی ${fa(f.n)} · ${f.name}`, sub: f.d, key: norm(f.name + ' ' + f.d) });
    (CATALOG[f.k] || []).forEach(p => {
      const u = (hash(p.id) % f.c) + 1;
      const cols = (p.variants || []).map(v => (typeof v === 'string' ? v : v.n)).filter(Boolean);
      out.push({ type: 'product', i, u, pid: p.id, title: p.name, short: p.short, price: p.order ? `از ${p.price}` : p.price, sub: `طبقه‌ی ${fa(f.n)} · واحد ${fa(f.n + '-' + u)}${p.order ? ' · عمده' : ''}`, key: norm([p.name, p.short, p.mat, p.desc, f.name, cols.join(' ')].join(' ')) });
    });
  });
  const d = db();
  if (d.store) {
    const f = F[d.store.i];
    out.push({ type: 'store', i: d.store.i, u: d.store.u, title: d.store.name, sub: f ? `فروشگاه · طبقه‌ی ${fa(f.n)} · واحد ${fa(f.n + '-' + d.store.u)}` : 'فروشگاه', key: norm(d.store.name + ' ' + d.store.bio) });
    d.products.filter(p => p.active).forEach(p => out.push({ type: 'mine', i: d.store.i, u: d.store.u, id: p.id, title: p.name, img: p.img, price: money(p.price), sub: `${d.store.name} · واحد ${fa((f ? f.n : '') + '-' + d.store.u)}`, key: norm([p.name, p.desc, p.colors.join(' '), d.store.name].join(' ')) }));
  }
  return out;
}
const hl = (text, q) => { if (!q) return esc(text); const t = String(text); const nt = norm(t); const k = nt.indexOf(q); if (k < 0 || nt.length !== t.length) return esc(t); return esc(t.slice(0, k)) + '<mark>' + esc(t.slice(k, k + q.length)) + '</mark>' + esc(t.slice(k + q.length)); };
let sxFloor = -1;
function buildSearch() {
  document.body.insertAdjacentHTML('beforeend', `
<dialog id="sx" class="sx" aria-label="جستجو در برج رفینو">
  <div class="sxbox">
    <div class="sxtop">${I.search}<input id="sxIn" type="search" placeholder="دنبال چی می‌گردی؟ مثلاً مبل، پالتو، یخچال" autocomplete="off" enterkeyhint="search"><button class="x" id="sxClose" aria-label="بستن" style="margin:0">×</button></div>
    <div class="sxchips" id="sxChips"></div>
    <div class="sxres" id="sxRes" role="listbox"></div>
  </div>
</dialog>`);
  const run = () => {
    const q = norm($('sxIn').value), F = FLOORS();
    $('sxChips').innerHTML = `<button class="chip ${sxFloor < 0 ? 'on' : ''}" data-f="-1">همه‌ی طبقه‌ها</button>` + F.map((f, i) => `<button class="chip ${sxFloor === i ? 'on' : ''}" data-f="${i}">${fa(f.n)} · ${f.name}</button>`).join('');
    let all = searchIndex().filter(r => sxFloor < 0 || r.i === sxFloor);
    const words = q.split(/\s+/).filter(Boolean);
    if (words.length) all = all.filter(r => words.every(w => r.key.includes(w)));
    else all = all.filter(r => r.type !== 'floor' || sxFloor < 0);
    const groups = [['mine', 'محصولات فروشگاه تو'], ['store', 'فروشگاه‌ها'], ['product', 'کالاها'], ['floor', 'صنف‌ها']];
    let html = '';
    for (const [t, label] of groups) {
      const g = all.filter(r => r.type === t).slice(0, t === 'product' ? 40 : 10);
      if (!g.length) continue;
      html += `<div class="sxh">${label} · ${fa(g.length)}</div>` + g.map(r => {
        const th = r.img ? `<img src="${r.img}" alt="">` : r.type === 'floor' ? fa(F[r.i].n) : r.type === 'store' ? esc(r.title.slice(0, 1)) : esc((r.short || r.title).slice(0, 1));
        return `<button class="sxi" role="option" data-t="${r.type}" data-i="${r.i}" data-u="${r.u || ''}" data-p="${r.pid || ''}" data-id="${r.id || ''}"><span class="th">${th}</span><span class="tx"><b>${hl(r.title, words[0])}</b><span>${esc(r.sub)}</span></span>${r.price ? `<span class="pr">${r.price}</span>` : ''}</button>`;
      }).join('');
    }
    $('sxRes').innerHTML = html || `<div class="sxempty">چیزی پیدا نشد. یه کلمه‌ی دیگه امتحان کن؛ مثلاً «مبل» یا «کیف».</div>`;
  };
  $('sxIn').addEventListener('input', run);
  $('sxChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; sxFloor = +b.dataset.f; run(); });
  $('sxClose').addEventListener('click', () => $('sx').close());
  $('sx').addEventListener('click', e => { if (e.target === $('sx')) $('sx').close(); });
  $('sx').addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); $('sx').close(); } });
  $('sxIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('sxRes').querySelector('.sxi'); if (b) b.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); const b = $('sxRes').querySelector('.sxi'); if (b) b.focus(); } });
  $('sxRes').addEventListener('keydown', e => { const items = [...$('sxRes').querySelectorAll('.sxi')]; const k = items.indexOf(document.activeElement); if (e.key === 'ArrowDown' && k < items.length - 1) { e.preventDefault(); items[k + 1].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (k > 0 ? items[k - 1] : $('sxIn')).focus(); } });
  $('sxRes').addEventListener('click', e => {
    const b = e.target.closest('.sxi'); if (!b) return;
    const t = b.dataset.t, i = +b.dataset.i, u = +b.dataset.u;
    $('sx').close();
    if (t === 'floor') { RF().showFloor && RF().showFloor(i); $('floors').scrollIntoView(); return; }
    openUnit(i, u, t === 'product' ? b.dataset.p : null, t === 'store' || t === 'mine');
  });
  window.RFsearch = (q = '') => { $('sxIn').value = q; sxFloor = -1; run(); $('sx').showModal(); $('sxIn').focus(); };
}
// open a unit, then (once its showroom has loaded the item) open one product card
function openUnit(i, u, pid, storefront) {
  if (!RF().openRoom) return;
  RF().showFloor && RF().showFloor(i);
  RF().openRoom(i, u);
  if (storefront) setTimeout(() => openStorefront(), 350);
  if (!pid) return;
  let n = 0;
  const tick = () => { if (!$('dlg').open) return; if (window.__rfOpen && window.__rfOpen(pid)) return; if (++n < 120) setTimeout(tick, 200); };
  setTimeout(tick, 300);
}

// ═════════ 2 · trust in the unit view and on every product card ═════════
function myStoreAt(i, u) { const s = db().store; return s && s.i === i && s.u === u ? s : null; }
function fillRoomTrust() {
  const p = RF().pickedUnit && RF().pickedUnit(); if (!p) return;
  let el = $('rTrust'); if (!el) { $('rSub').insertAdjacentHTML('afterend', '<div id="rTrust"></div>'); el = $('rTrust'); }
  const s = myStoreAt(p.i, p.u), inf = unitInfo(p.i, p.u);
  if (s) {
    const n = db().products.filter(x => x.active).length;
    $('rTitle').textContent = s.name;
    el.innerHTML = `${vfBadge}<span>واحد ${fa(FLOORS()[p.i].n + '-' + p.u)}</span><button class="sv-open" id="svOpen">محصولات فروشگاه (${fa(n)})</button>`;
    $('svOpen').onclick = openStorefront;
  } else {
    el.innerHTML = `${inf.verified ? vfBadge : ''}<span><span class="stars">★</span> ${fa(inf.rating.toFixed(1))} <span class="mute">(${fa(inf.count)} نظر)</span></span><span class="mute">پاسخ‌گویی: ${inf.reply}</span>`;
  }
}
function openStorefront() {
  const p = RF().pickedUnit && RF().pickedUnit(); const s = p && myStoreAt(p.i, p.u); if (!s) return;
  const prods = db().products.filter(x => x.active);
  let sv = $('sv'); if (sv) sv.remove();
  $('roomView').insertAdjacentHTML('beforeend', `<div class="sv" id="sv"><header><div class="lg" style="background:${s.color}">${s.logo ? `<img src="${s.logo}" alt="">` : esc(s.name.slice(0, 1))}</div><div><h3 style="font-size:18px">${esc(s.name)} ${vfBadge}</h3><div class="mute" style="font-size:13px">${esc(s.bio || '')}</div></div><button class="x" id="svClose" aria-label="بستن">×</button></header>
  <div class="grid">${prods.length ? prods.map(x => `<div class="pc"><div class="im">${x.img ? `<img src="${x.img}" alt="${esc(x.name)}">` : esc(x.name.slice(0, 1))}</div><div class="bd"><b>${esc(x.name)}</b><span class="pr">${money(x.price)} تومان</span>${x.colors.length ? `<span class="cl">${esc(x.colors.join(' · '))}</span>` : ''}${x.stock === 0 ? '<span class="tag r">ناموجود</span>' : ''}</div><button class="btn red" data-buy="${x.id}" ${x.stock === 0 ? 'disabled style="opacity:.5"' : ''}>درخواست خرید</button></div>`).join('') : '<div class="empty" style="grid-column:1/-1">هنوز محصولی منتشر نشده. از پنل فروشنده محصول اضافه کن.</div>'}</div></div>`);
  $('svClose').onclick = () => $('sv').remove();
  $('sv').addEventListener('pointerdown', e => e.stopPropagation());
  $('sv').querySelector('.grid').addEventListener('click', e => {
    const b = e.target.closest('[data-buy]'); if (!b) return;
    const x = db().products.find(y => y.id === b.dataset.buy); if (!x) return;
    addOrder({ product: x.name, qty: 1, channel: 'ویترین فروشگاه' });
    b.textContent = 'ثبت شد ✓'; b.disabled = true;
    toast('درخواستت برای فروشنده فرستاده شد. (نسخه‌ی نمایشی)');
  });
}
let lastCard = '';
function fillCardTrust() {
  const name = $('pName').textContent; if (!name) return;
  let el = $('pTrust'); if (!el) { $('pDesc').insertAdjacentHTML('afterend', '<div id="pTrust"></div>'); el = $('pTrust'); }
  if (lastCard === name && el.dataset.open) return;
  lastCard = name;
  const h = hash(name), base = SAMPLE_REVIEWS.slice(h % 3, h % 3 + 2).map(([n, r, t]) => ({ n, r, t, s: 1 }));
  const mine = db().reviews[name] || [];
  const all = [...mine, ...base];
  const avg = all.reduce((a, b) => a + b.r, 0) / all.length;
  const count = 12 + (h % 60) + mine.length;
  el.dataset.open = '';
  el.innerHTML = `<div class="rh"><span><span class="stars">${starStr(avg)}</span> ${fa(avg.toFixed(1))} <span class="mute">· ${fa(count)} نظر</span></span><button type="button" id="rvToggle">نظرها و ثبت نظر</button></div><div id="rvBody" hidden></div>`;
  $('rvToggle').onclick = () => {
    const b = $('rvBody'); b.hidden = !b.hidden; el.dataset.open = b.hidden ? '' : '1';
    if (b.hidden) return;
    let pick = 5;
    b.innerHTML = all.map(r => `<div class="rv"><b>${esc(r.n)}</b> <span class="stars">${starStr(r.r)}</span>${r.s ? ' <span class="mute" style="font-size:11px">(نمونه)</span>' : ''}<p>${esc(r.t)}</p></div>`).join('') +
      `<div class="rf"><div class="st" role="radiogroup" aria-label="امتیاز">${[1, 2, 3, 4, 5].map(k => `<button type="button" data-k="${k}" class="on" aria-label="${fa(k)} ستاره">★</button>`).join('')}</div><textarea id="rvText" placeholder="نظرت درباره‌ی این کالا…" maxlength="300"></textarea><button type="button" class="btn red" id="rvSend">ثبت نظر</button></div>`;
    b.querySelector('.st').onclick = e => { const k = e.target.closest('button'); if (!k) return; pick = +k.dataset.k; b.querySelectorAll('.st button').forEach(x => x.classList.toggle('on', +x.dataset.k <= pick)); };
    $('rvSend').onclick = () => {
      const t = $('rvText').value.trim();
      if (t.length < 3) { $('rvText').focus(); toast('یه جمله درباره‌ی کالا بنویس.'); return; }
      const d = db(); (d.reviews[name] ??= []).unshift({ n: 'شما', r: pick, t }); save();
      el.dataset.open = ''; lastCard = ''; fillCardTrust(); $('rvToggle').click();
      toast('نظرت ثبت شد. ممنون!');
    };
  };
}
function watchRoom() {
  const dlg = $('dlg'); if (!dlg) return;
  new MutationObserver(() => { if (dlg.open) { lastCard = ''; setTimeout(fillRoomTrust, 0); } else { const sv = $('sv'); if (sv) sv.remove(); } }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  const card = $('pcard');
  if (card) new MutationObserver(() => { if (card.classList.contains('show')) fillCardTrust(); }).observe(card, { attributes: true, attributeFilter: ['class'] });
  const nm = $('pName');
  if (nm) new MutationObserver(() => { if (card.classList.contains('show')) fillCardTrust(); }).observe(nm, { childList: true, characterData: true, subtree: true });
  // a visitor's «تماس با فروشنده» lands in the seller's inbox
  const ask = $('pAsk');
  if (ask) ask.addEventListener('click', () => { const p = RF().pickedUnit && RF().pickedUnit(); const f = p && FLOORS()[p.i]; addOrder({ product: $('pName').textContent, qty: 1, channel: f ? `واحد ${fa(f.n + '-' + p.u)}` : 'واحد', quiet: true }); });
  // green dots on verified units, gold on the seller's own unit
  const units = $('units');
  if (units) new MutationObserver(markUnits).observe(units, { childList: true });
  markUnits();
}
function markUnits() {
  const cur = RF().curFloor ? RF().curFloor() : -1; if (cur < 0) return;
  const s = db().store;
  document.querySelectorAll('#units .u').forEach(b => { const u = +b.dataset.u; b.classList.toggle('vu', unitInfo(cur, u).verified); b.classList.toggle('mine', !!(s && s.i === cur && s.u === u)); });
}

// ═════════ 3 · seller panel ═════════
const NAMES = ['سارا م.', 'علی ر.', 'نگار ک.', 'محمد ت.', 'مریم ص.', 'رضا ب.', 'الهام ن.', 'حسین ج.'];
function seed(d) {
  if (d.seeded) return;
  d.seeded = 1;
  const now = Date.now(), H = 3600e3;
  d.orders.push(
    { id: uid(), name: NAMES[0], phone: '0912***4471', product: 'نمونه: پالتو بلند', qty: 1, channel: 'جستجوی برج', status: 'new', t: now - 0.4 * H, sample: 1 },
    { id: uid(), name: NAMES[1], phone: '0935***2208', product: 'نمونه: کت جین', qty: 2, channel: 'واحد سه‌بعدی', status: 'new', t: now - 2.2 * H, sample: 1 },
    { id: uid(), name: NAMES[2], phone: '0919***9034', product: 'نمونه: سفارش عمده‌ی بلوز', qty: 120, channel: 'سفارش عمده', status: 'doing', t: now - 26 * H, sample: 1 },
    { id: uid(), name: NAMES[3], phone: '0901***5512', product: 'نمونه: شلوار جین', qty: 1, channel: 'ویترین فروشگاه', status: 'done', t: now - 50 * H, sample: 1 },
  );
}
function addOrder({ product, qty, channel, quiet }) {
  const d = db(); const h = hash(product + Date.now());
  d.orders.unshift({ id: uid(), name: 'بازدیدکننده‌ی سایت', phone: '09' + fa(String(10 + (h % 89))) + '***' + fa(String(1000 + (h % 8999))), product, qty, channel, status: 'new', t: Date.now() });
  save(); if (!quiet) renderSeller(); else if ($('sel') && $('sel').open) renderSeller();
  updateBadge();
}
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); if (m < 1) return 'همین الان'; if (m < 60) return `${fa(m)} دقیقه پیش`; const h = Math.round(m / 60); if (h < 24) return `${fa(h)} ساعت پیش`; return `${fa(Math.round(h / 24))} روز پیش`; };
const ST = { new: ['جدید', 'r'], doing: ['در حال پیگیری', 'y'], done: ['انجام شد', 'g'] };
const COLORS = ['#ff1f3d', '#f5c76b', '#22c55e', '#3b82f6', '#a855f7', '#f97316', '#e5e7eb'];
let tab = 'dash', ordFilter = 'all', prodQ = '';

function buildSeller() {
  document.body.insertAdjacentHTML('beforeend', `<dialog id="sel" class="sel" aria-label="پنل فروشنده رفینو"><div class="sp" id="sp"></div></dialog>`);
  $('sel').addEventListener('click', e => { if (e.target === $('sel')) $('sel').close(); });
  $('sp').addEventListener('click', onSellerClick);
  $('sp').addEventListener('input', onSellerInput);
  $('sp').addEventListener('change', onSellerChange);
  $('sel').addEventListener('cancel', e => { if ($('psh')) { e.preventDefault(); $('psh').remove(); } });
  window.RFseller = (t) => { if (t) tab = t; renderSeller(); $('sel').showModal(); };
}
function head(d) {
  return `<header><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="37" rx="9" fill="#1a0a0e" stroke="#ff1f3d" stroke-width="2"/><path d="M20 6 L20 10 M15 14 L25 14 L25 33 L15 33 Z M15 19 H25 M15 24 H25 M15 29 H25 M20 14 V33" fill="none" stroke="#ff1f3d" stroke-width="1.8" stroke-linejoin="round"/></svg><div><h3>پنل فروشنده</h3><div class="who">${d.phone ? `${esc(d.store ? d.store.name : 'فروشگاه بی‌نام')} · ${fa(d.phone)}` : 'نسخه‌ی نمایشی'}</div></div>${d.phone ? '<button class="btn ghost" data-a="logout" style="min-height:40px;padding:2px 14px;font-size:14px;margin-inline-start:auto">خروج</button>' : ''}<button class="x" data-a="close" aria-label="بستن" ${d.phone ? 'style="margin-inline-start:0"' : ''}>×</button></header>`;
}
function renderSeller() {
  const sp = $('sp'); if (!sp) return;
  const d = db();
  if (!d.phone) { sp.innerHTML = head(d) + loginView(); return; }
  const newN = d.orders.filter(o => o.status === 'new').length;
  const tabs = [['dash', I.dash, 'داشبورد'], ['prod', I.box, 'محصولات'], ['ord', I.inbox, 'درخواست‌ها', newN], ['store', I.store, 'ویترین فروشگاه'], ['rev', I.star, 'نظرها']];
  const body = { dash: dashView, prod: prodView, ord: ordView, store: storeView, rev: revView }[tab](d);
  const scroll = sp.querySelector('.main')?.scrollTop || 0;
  sp.innerHTML = head(d) + `<div class="body"><div class="tabs" role="tablist">${tabs.map(([k, ic, l, n]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-tab="${k}">${ic}${l}${n ? `<span class="cnt">${fa(n)}</span>` : ''}</button>`).join('')}</div><div class="main">${body}</div></div>`;
  if (scroll && sp.querySelector('.main')) sp.querySelector('.main').scrollTop = scroll;
}
let otpStage = 0, otpPhone = '';
function loginView() {
  if (otpStage === 0) return `<div class="lgn"><div><div style="font-size:44px">🔐</div><h4>ورود فروشنده</h4><p class="mute">با شماره موبایلت وارد شو و واحدت رو مدیریت کن.</p><input id="lgPhone" type="tel" inputmode="numeric" dir="ltr" placeholder="09xx xxx xxxx" maxlength="14" value="${esc(otpPhone)}" autocomplete="tel"><div class="err" id="lgErr"></div><button class="btn red" data-a="otp">دریافت کد تأیید</button></div></div>`;
  return `<div class="lgn"><div><div style="font-size:44px">📩</div><h4>کد تأیید</h4><p class="mute">کد ۴ رقمی فرستاده‌شده به ${fa(otpPhone)} رو وارد کن.</p><div class="demo">نسخه‌ی نمایشیه و پیامکی فرستاده نمی‌شه؛ کد: ${fa('1234')}</div><input id="lgCode" inputmode="numeric" dir="ltr" maxlength="4" placeholder="- - - -" autocomplete="one-time-code"><div class="err" id="lgErr"></div><button class="btn red" data-a="login">ورود</button><button class="btn ghost" data-a="back">تغییر شماره</button></div></div>`;
}
function dashView(d) {
  const act = d.products.filter(p => p.active).length, newN = d.orders.filter(o => o.status === 'new').length;
  const h = hash(d.phone), visits = Array.from({ length: 7 }, (_, k) => 40 + ((h >> k) % 60) + k * 6 + act * 4);
  const max = Math.max(...visits), days = ['شنبه', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'جمعه'];
  const s = d.store;
  const steps = [
    [!!s, 'ساخت ویترین فروشگاه (اسم، واحد، رنگ)', 'store'],
    [!!(s && s.logo), 'گذاشتن لوگو', 'store'],
    [d.products.length >= 3, `افزودن حداقل ۳ محصول (${fa(Math.min(3, d.products.length))} از ۳)`, 'prod'],
    [!!(s && s.bio && s.phone), 'معرفی و راه تماس', 'store'],
    [d.orders.length > 0 && d.orders.every(o => o.status !== 'new'), 'پاسخ به همه‌ی درخواست‌های جدید', 'ord'],
  ];
  const done = steps.filter(x => x[0]).length;
  return `<h4>سلام${s ? '، ' + esc(s.name) : ''} 👋</h4><div class="sub">خلاصه‌ی امروز واحدت. عددهای بازدید <b>نمونه‌اند</b> تا نسخه‌ی واقعی وصل بشه.</div>
  <div class="kp"><div><span>بازدید واحد (۷ روز)</span><b>${fa(visits.reduce((a, b) => a + b, 0))}</b><i>نمونه</i></div><div><span>درخواست جدید</span><b style="color:${newN ? 'var(--red)' : 'inherit'}">${fa(newN)}</b></div><div><span>محصول فعال</span><b>${fa(act)}</b></div><div><span>امتیاز فروشگاه</span><b><span class="stars" style="font-size:22px">★</span> ${fa('4.8')}</b><i>نمونه</i></div></div>
  <div class="cols2"><div class="cardx"><h5>بازدید روزانه</h5><div class="chart">${visits.map((v, k) => `<div><i style="height:${Math.round(v / max * 120)}px;animation-delay:${k * 60}ms"></i>${days[k]}</div>`).join('')}</div></div>
  <div class="cardx"><h5>راه‌اندازی واحد</h5><div class="mute" style="font-size:13px">${fa(done)} از ${fa(steps.length)} مرحله</div><div class="bar"><i style="width:${done / steps.length * 100}%"></i></div><div class="todo">${steps.map(([ok, l, t]) => `<button class="${ok ? 'done' : ''}" data-tab="${t}"><span class="ck">${ok ? '✓' : ''}</span><span>${l}</span></button>`).join('')}</div></div></div>
  <div class="cardx"><h5>آخرین درخواست‌ها</h5>${d.orders.slice(0, 3).map(orderRow).join('') || '<div class="empty">هنوز درخواستی نیومده.</div>'}<button class="btn ghost" data-tab="ord" style="margin-top:10px;min-height:42px;font-size:14px">همه‌ی درخواست‌ها</button></div>`;
}
function prodView(d) {
  const q = norm(prodQ);
  const list = d.products.filter(p => !q || norm(p.name + ' ' + p.desc).includes(q));
  return `<h4>محصولات</h4><div class="sub">هر محصولی که فعال باشه، توی ویترین واحدت و جستجوی برج دیده می‌شه.</div>
  <div class="tb"><input id="pq" type="search" placeholder="جستجو بین محصولاتت" value="${esc(prodQ)}"><button class="btn red" data-a="new">+ افزودن محصول</button></div>
  <div class="plist2">${list.length ? list.map(p => `<div class="pr2"><div class="im">${p.img ? `<img src="${p.img}" alt="">` : esc(p.name.slice(0, 1))}</div><div><b>${esc(p.name)}</b><div class="meta"><span class="g">${money(p.price)} تومان</span><span>موجودی: ${fa(p.stock)}</span>${p.stock === 0 ? '<span class="tag r">ناموجود</span>' : p.stock < 5 ? '<span class="tag y">رو به اتمام</span>' : ''}${p.colors.length ? `<span>${fa(p.colors.length)} رنگ</span>` : ''}</div></div><div class="acts2"><button class="sw2" role="switch" aria-checked="${p.active}" aria-label="نمایش در ویترین" data-a="toggle" data-id="${p.id}"></button><button data-a="edit" data-id="${p.id}" aria-label="ویرایش">${I.edit}</button><button data-a="del" data-id="${p.id}" aria-label="حذف">${I.trash}</button></div></div>`).join('') : `<div class="empty">${d.products.length ? 'محصولی با این اسم نیست.' : 'هنوز محصولی اضافه نکردی. با «افزودن محصول» شروع کن.'}</div>`}</div>`;
}
function orderRow(o) {
  return `<div class="or ${o.status === 'new' ? 'new' : ''}" style="margin-top:8px"><div><b>${esc(o.product)}</b>${o.qty > 1 ? ` <span class="tag">${fa(o.qty)} عدد</span>` : ''}<div class="meta"><span>${esc(o.name)}</span><span dir="ltr">${esc(o.phone)}</span><span>${esc(o.channel)}</span><span>${ago(o.t)}</span></div></div><div class="acts2"><select data-a="status" data-id="${o.id}" aria-label="وضعیت">${Object.entries(ST).map(([k, [l]]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select><a href="#" data-a="call" aria-label="تماس">${I.phone}</a></div></div>`;
}
function ordView(d) {
  const list = d.orders.filter(o => ordFilter === 'all' || o.status === ordFilter);
  const c = k => d.orders.filter(o => k === 'all' || o.status === k).length;
  return `<h4>درخواست‌ها</h4><div class="sub">هر کسی تو واحدت «تماس با فروشنده» یا «درخواست خرید» بزنه، اینجا میاد.</div>
  <div class="tb">${[['all', 'همه'], ['new', 'جدید'], ['doing', 'در حال پیگیری'], ['done', 'انجام شد']].map(([k, l]) => `<button class="chip ${ordFilter === k ? 'on' : ''}" data-of="${k}">${l} · ${fa(c(k))}</button>`).join('')}</div>
  <div class="ords">${list.map(orderRow).join('') || '<div class="empty">درخواستی در این بخش نیست.</div>'}</div>`;
}
function storeView(d) {
  const s = d.store || { name: '', i: 3, u: 1, color: COLORS[0], bio: '', phone: '', insta: '', addr: '', logo: '' };
  const F = FLOORS(), f = F[s.i] || F[0] || { c: 20, n: 1 };
  const prods = d.products.filter(p => p.active).slice(0, 6);
  return `<h4>ویترین فروشگاه</h4><div class="sub">هویت فروشگاهت توی برج؛ پیش‌نمایش رو کنارش زنده ببین.</div>
  <div class="store2"><div class="fcol" id="stForm">
    <label>اسم فروشگاه<input id="stName" maxlength="40" value="${esc(s.name)}" placeholder="مثلاً بوتیک آوا"></label>
    <div class="fgrid"><label>طبقه<select id="stFloor">${F.map((x, i) => `<option value="${i}" ${i === s.i ? 'selected' : ''}>${fa(x.n)} · ${x.name}</option>`).join('')}</select></label>
    <label>واحد<select id="stUnit">${Array.from({ length: f.c }, (_, k) => `<option value="${k + 1}" ${k + 1 === s.u ? 'selected' : ''}>${fa(f.n + '-' + (k + 1))}</option>`).join('')}</select></label></div>
    <label>لوگو</label><label class="drop"><span class="im" id="stLogoIm">${s.logo ? `<img src="${s.logo}" alt="">` : I.store}</span><span><b style="font-size:14px">انتخاب عکس لوگو</b><br><span class="mute" style="font-size:12px">مربعی بهتره؛ فقط تو همین دستگاه می‌مونه.</span></span><input type="file" id="stLogo" accept="image/*" hidden></label>
    <label>رنگ برند</label><div class="colors" id="stColors">${COLORS.map(c => `<button type="button" data-c="${c}" class="${c === s.color ? 'on' : ''}" style="background:${c}" aria-label="رنگ ${c}"></button>`).join('')}</div>
    <label>معرفی کوتاه<textarea id="stBio" maxlength="160" placeholder="مثلاً پوشاک زنانه‌ی دست‌دوز، ارسال به سراسر کشور">${esc(s.bio)}</textarea></label>
    <div class="fgrid"><label>شماره‌ی تماس<input id="stPhone" type="tel" dir="ltr" inputmode="tel" value="${esc(s.phone)}" placeholder="021 xxxx xxxx"></label><label>اینستاگرام<input id="stInsta" dir="ltr" value="${esc(s.insta)}" placeholder="@yourshop"></label></div>
    <label>آدرس فروشگاه حضوری (اختیاری)<input id="stAddr" value="${esc(s.addr)}" placeholder="شهر، خیابان، پلاک"></label>
    <div class="err" id="stErr"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn red" data-a="saveStore">ذخیره‌ی ویترین</button>${d.store ? '<button class="btn ghost" data-a="visit">' + 'دیدن واحد سه‌بعدی' + '</button>' : ''}</div>
  </div>
  <div class="pv" id="stPrev" style="--acc:${s.color}"><div class="cov"></div><div class="hd"><div class="lg" id="pvLogo">${s.logo ? `<img src="${s.logo}" alt="">` : esc((s.name || 'ر').slice(0, 1))}</div></div><div class="in2"><h5 id="pvName">${esc(s.name || 'اسم فروشگاه')}</h5><div class="ct">${vfBadge}<span class="tag" id="pvUnit">واحد ${fa(f.n + '-' + s.u)}</span></div><div class="bio" id="pvBio">${esc(s.bio || 'معرفی کوتاه فروشگاه اینجا میاد.')}</div><div class="ct" id="pvCt">${s.phone ? `<span class="tag b">${I.phone.replace('<svg', '<svg width="12" height="12"')} ${esc(s.phone)}</span>` : ''}${s.insta ? `<span class="tag b">${esc(s.insta)}</span>` : ''}</div><div class="mini">${(prods.length ? prods : [0, 0, 0]).map(p => `<div>${p && p.img ? `<img src="${p.img}" alt="">` : p ? esc(p.name.slice(0, 1)) : '+'}</div>`).join('')}</div></div></div></div>`;
}
function revView(d) {
  const mine = Object.entries(d.reviews).flatMap(([p, rs]) => rs.map(r => ({ ...r, p })));
  const sample = SAMPLE_REVIEWS.map(([n, r, t], k) => ({ n, r, t, p: ['پالتو بلند', 'کت جین', 'شلوار جین', 'بلوز یقه‌گرد', 'تی‌شرت'][k], s: 1 }));
  const all = [...mine, ...sample];
  const avg = all.reduce((a, b) => a + b.r, 0) / all.length;
  return `<h4>نظرها</h4><div class="sub">نظر خریدارها اعتماد می‌سازه؛ فروشگاه‌های تأییدشده با امتیاز بالا جلوتر دیده می‌شن.</div>
  <div class="kp" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><span>میانگین امتیاز</span><b><span class="stars">★</span> ${fa(avg.toFixed(1))}</b></div><div><span>تعداد نظر</span><b>${fa(all.length)}</b></div><div><span>نشان اعتماد</span><b style="font-size:18px;margin-top:6px">${vfBadge}</b></div></div>
  <div class="ords" style="margin-top:14px">${all.map(r => `<div class="or"><div><b>${esc(r.n)}</b> <span class="stars">${starStr(r.r)}</span>${r.s ? ' <span class="mute" style="font-size:11px">(نمونه)</span>' : ''}<div class="meta"><span>${esc(r.p)}</span></div><p style="margin-top:6px;font-size:14px;color:#d4d4d8">${esc(r.t)}</p></div></div>`).join('')}</div>`;
}

// product form (sheet over the panel)
let editId = null, draftImg = '';
function productSheet(p) {
  editId = p ? p.id : null; draftImg = p ? p.img : '';
  const v = p || { name: '', price: '', stock: '', colors: [], desc: '' };
  $('sp').insertAdjacentHTML('beforeend', `<div class="sheet" id="psh"><div role="dialog" aria-label="${p ? 'ویرایش محصول' : 'محصول تازه'}"><h4><span>${p ? 'ویرایش محصول' : 'محصول تازه'}</span><button class="x" data-a="shClose" aria-label="بستن" style="margin:0">×</button></h4>
  <div class="fgrid" style="margin-top:12px">
    <label class="w">عکس محصول</label><label class="drop w"><span class="im" id="pfIm">${draftImg ? `<img src="${draftImg}" alt="">` : I.box}</span><span><b style="font-size:14px">انتخاب یا گرفتن عکس</b><br><span class="mute" style="font-size:12px">خودکار کوچیک می‌شه تا سریع باز بشه.</span></span><input type="file" id="pfImg" accept="image/*" hidden></label>
    <label class="w">اسم محصول<input id="pfName" maxlength="60" value="${esc(v.name)}" placeholder="مثلاً مانتو کتان تابستانه"></label>
    <label>قیمت (تومان)<input id="pfPrice" inputmode="numeric" dir="ltr" value="${v.price ? money(v.price) : ''}" placeholder="۱٬۲۰۰٬۰۰۰"></label>
    <label>موجودی<input id="pfStock" inputmode="numeric" dir="ltr" value="${v.stock === '' ? '' : fa(v.stock)}" placeholder="۱۰"></label>
    <label class="w">رنگ‌ها (با ویرگول جدا کن)<input id="pfColors" value="${esc(v.colors.join('، '))}" placeholder="مشکی، کرم، سرمه‌ای"></label>
    <label class="w">توضیح<textarea id="pfDesc" maxlength="300" placeholder="جنس، سایز، نکته‌ی مهم">${esc(v.desc)}</textarea></label>
  </div><div class="err" id="pfErr"></div><div style="display:flex;gap:10px;margin-top:6px"><button class="btn red" data-a="pfSave" style="flex:1">${p ? 'ذخیره' : 'افزودن به ویترین'}</button><button class="btn ghost" data-a="shClose">انصراف</button></div></div></div>`);
  $('pfName').focus();
}
// shrink a photo to a small JPEG data URL so it fits in localStorage
const shrink = (file, max = 560) => new Promise((ok, bad) => {
  if (!file || !/^image\//.test(file.type)) return bad(new Error('type'));
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82)); };
  img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('decode')); };
  img.src = url;
});
const readStore = () => { const d = db(); return { name: $('stName').value.trim(), i: +$('stFloor').value, u: +$('stUnit').value, color: ($('stColors').querySelector('.on') || {}).dataset?.c || COLORS[0], bio: $('stBio').value.trim(), phone: $('stPhone').value.trim(), insta: $('stInsta').value.trim(), addr: $('stAddr').value.trim(), logo: (d._logoDraft ?? d.store?.logo) || '' }; };
function previewStore() {
  const s = readStore(), F = FLOORS(), f = F[s.i];
  $('stPrev').style.setProperty('--acc', s.color);
  $('pvName').textContent = s.name || 'اسم فروشگاه';
  $('pvBio').textContent = s.bio || 'معرفی کوتاه فروشگاه اینجا میاد.';
  $('pvUnit').textContent = `واحد ${fa(f.n + '-' + s.u)}`;
  if (!s.logo) $('pvLogo').textContent = (s.name || 'ر').slice(0, 1);
  $('pvCt').innerHTML = `${s.phone ? `<span class="tag b">${esc(s.phone)}</span>` : ''}${s.insta ? `<span class="tag b">${esc(s.insta)}</span>` : ''}`;
}
function onSellerInput(e) {
  const id = e.target.id;
  if (id === 'pq') { prodQ = e.target.value; const pos = e.target.selectionStart; renderSeller(); const el = $('pq'); el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) {} return; }
  if (id === 'pfPrice') { const n = parsePrice(e.target.value); e.target.value = n ? money(n) : ''; return; }
  if (id === 'pfStock') { e.target.value = fa(en(e.target.value).replace(/[^\d]/g, '').slice(0, 5)); return; }
  if (id === 'lgCode') { e.target.value = fa(en(e.target.value).replace(/[^\d]/g, '').slice(0, 4)); if (en(e.target.value).length === 4) $('sp').querySelector('[data-a=login]').click(); return; }
  if (id === 'lgPhone') { e.target.value = fa(en(e.target.value).replace(/[^\d]/g, '').slice(0, 11)); return; }
  if (id && id.startsWith('st')) previewStore();
}
async function onSellerChange(e) {
  const id = e.target.id, d = db();
  if (id === 'stFloor') { const F = FLOORS(), f = F[+e.target.value]; $('stUnit').innerHTML = Array.from({ length: f.c }, (_, k) => `<option value="${k + 1}">${fa(f.n + '-' + (k + 1))}</option>`).join(''); previewStore(); }
  if (id === 'stUnit') previewStore();
  if (id === 'stLogo' && e.target.files[0]) { try { d._logoDraft = await shrink(e.target.files[0], 256); $('stLogoIm').innerHTML = `<img src="${d._logoDraft}" alt="">`; $('pvLogo').innerHTML = `<img src="${d._logoDraft}" alt="">`; } catch (err) { $('stErr').textContent = 'این فایل عکس نیست یا باز نشد.'; } }
  if (id === 'pfImg' && e.target.files[0]) { try { draftImg = await shrink(e.target.files[0]); $('pfIm').innerHTML = `<img src="${draftImg}" alt="">`; } catch (err) { $('pfErr').textContent = 'این فایل عکس نیست یا باز نشد.'; } }
  if (e.target.dataset.a === 'status') { const o = d.orders.find(x => x.id === e.target.dataset.id); if (o) { o.status = e.target.value; save(); renderSeller(); updateBadge(); toast('وضعیت درخواست به‌روز شد.'); } }
}
function onSellerClick(e) {
  const t = e.target.closest('[data-tab],[data-a],[data-of],[data-c]'); if (!t) return;
  const d = db();
  if (t.dataset.tab) { tab = t.dataset.tab; renderSeller(); $('sp').querySelector('.main').scrollTop = 0; return; }
  if (t.dataset.of) { ordFilter = t.dataset.of; renderSeller(); return; }
  if (t.dataset.c) { $('stColors').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); previewStore(); return; }
  const a = t.dataset.a;
  if (a === 'close') { $('sel').close(); return; }
  if (a === 'otp') {
    const ph = en($('lgPhone').value).replace(/\D/g, '');
    if (!/^09\d{9}$/.test(ph)) { $('lgErr').textContent = 'شماره موبایل باید ۱۱ رقم باشه و با ۰۹ شروع بشه.'; $('lgPhone').focus(); return; }
    otpPhone = ph; otpStage = 1; renderSeller(); $('lgCode').focus(); return;
  }
  if (a === 'back') { otpStage = 0; renderSeller(); return; }
  if (a === 'login') {
    if (en($('lgCode').value) !== '1234') { $('lgErr').textContent = 'کد درست نیست. (کد نمایشی: ۱۲۳۴)'; return; }
    d.phone = otpPhone; otpStage = 0; seed(d); save(); tab = d.store ? 'dash' : 'store'; renderSeller(); updateBadge(); toast('خوش اومدی! 🎉'); return;
  }
  if (a === 'logout') { delete d.phone; save(); otpStage = 0; renderSeller(); updateBadge(); return; }
  if (a === 'new') { productSheet(null); return; }
  if (a === 'edit') { productSheet(d.products.find(p => p.id === t.dataset.id)); return; }
  if (a === 'shClose') { $('psh') && $('psh').remove(); return; }
  if (a === 'del') {
    const p = d.products.find(x => x.id === t.dataset.id); if (!p) return;
    if (!t.dataset.sure) { t.dataset.sure = '1'; t.style.cssText = 'background:#7f1d1d;border-color:#ef4444'; t.setAttribute('aria-label', 'دوباره بزن تا حذف بشه'); toast(`برای حذف «${p.name}» دوباره روی سطل بزن.`); setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.style.cssText = ''; t.setAttribute('aria-label', 'حذف'); } }, 3000); return; }
    d.products = d.products.filter(x => x !== p); save(); renderSeller(); toast('محصول حذف شد.'); return;
  }
  if (a === 'toggle') { const p = d.products.find(x => x.id === t.dataset.id); if (p) { p.active = !p.active; save(); renderSeller(); toast(p.active ? 'محصول تو ویترین نمایش داده می‌شه.' : 'محصول از ویترین برداشته شد.'); } return; }
  if (a === 'pfSave') {
    const name = $('pfName').value.trim(), price = parsePrice($('pfPrice').value), stockS = en($('pfStock').value).replace(/\D/g, '');
    const err = !name ? 'اسم محصول رو بنویس.' : !price ? 'قیمت رو وارد کن.' : stockS === '' ? 'موجودی رو وارد کن (اگه نداری، صفر).' : '';
    if (err) { $('pfErr').textContent = err; return; }
    const colors = $('pfColors').value.split(/[,،]/).map(x => x.trim()).filter(Boolean).slice(0, 8);
    const rec = { name, price, stock: +stockS, colors, desc: $('pfDesc').value.trim(), img: draftImg };
    if (editId) Object.assign(d.products.find(p => p.id === editId), rec); else d.products.unshift({ id: uid(), active: true, ...rec });
    if (!saveSafe()) { $('pfErr').textContent = 'حافظه‌ی مرورگر پر شده؛ عکس کوچیک‌تری انتخاب کن.'; return; }
    $('psh').remove(); renderSeller(); toast(editId ? 'محصول به‌روز شد.' : 'محصول به ویترین اضافه شد. ✓'); return;
  }
  if (a === 'saveStore') {
    const s = readStore();
    if (s.name.length < 2) { $('stErr').textContent = 'اسم فروشگاه رو بنویس.'; $('stName').focus(); return; }
    d.store = s; delete d._logoDraft;
    if (!saveSafe()) { $('stErr').textContent = 'حافظه‌ی مرورگر پر شده؛ لوگوی کوچیک‌تری انتخاب کن.'; return; }
    renderSeller(); markUnits(); toast('ویترین ذخیره شد. حالا واحدت به اسم فروشگاهت دیده می‌شه.'); return;
  }
  if (a === 'visit') { $('sel').close(); const s = d.store; openUnit(s.i, s.u, null, true); return; }
  if (a === 'call') { e.preventDefault(); toast('در نسخه‌ی واقعی، اینجا مستقیم با مشتری تماس گرفته می‌شه.'); return; }
}
const saveSafe = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch (e) { return e && e.name !== 'QuotaExceededError' && !/quota/i.test(e.message || ''); } };
function updateBadge() {
  const d = db(), n = d.phone ? d.orders.filter(o => o.status === 'new').length : 0;
  document.querySelectorAll('.sel-badge').forEach(b => { b.textContent = fa(n); b.hidden = !n; });
}

// ═════════ page wiring: nav buttons, a search bar above the floors, a «for sellers» band ═════════
function wire() {
  const nav = document.querySelector('nav .in'), cta = nav && nav.querySelector('.btn.red');
  if (cta) {
    cta.insertAdjacentHTML('beforebegin', `<button class="ib srch-ic" id="navSearch" aria-label="جستجو در برج">${I.search}</button><button class="btn ghost sel-link" id="navSeller" style="position:relative">پنل فروشنده<span class="sel-badge" hidden></span></button><button class="ib sel-ic" id="navSellerI" aria-label="پنل فروشنده" style="position:relative">${I.store}<span class="sel-badge" hidden></span></button>`);
    $('navSearch').onclick = () => window.RFsearch();
    $('navSeller').onclick = $('navSellerI').onclick = () => window.RFseller();
  }
  const anchor = document.querySelector('#floors h2')?.parentElement;
  if (anchor) {
    const after = anchor.querySelector('p') || document.querySelector('#floors h2');
    after.insertAdjacentHTML('afterend', `<button class="fsearch" id="flSearch">${I.search}<span>دنبال چی می‌گردی؟ کالا، صنف یا فروشگاه…</span></button>`);
    $('flSearch').onclick = () => window.RFsearch();
  }
  const join = $('join');
  if (join) join.insertAdjacentHTML('beforebegin', `<section class="band" id="sellers"><div class="in"><h2>برای فروشنده‌ها: <span style="color:var(--red)">یه پنل، همه‌چی</span></h2><p class="mute" style="margin-top:10px;max-width:40em">واحدت تو برج رفینو فقط یه ویترین نیست؛ یه فروشگاه کامله که از گوشی مدیریتش می‌کنی.</p>
  <div class="feat"><div>${I.cube}<b>ویترین سه‌بعدی</b><p>مشتری وارد واحدت می‌شه و کالا رو از هر زاویه می‌بینه؛ لباس رو هم روی تن مدل.</p></div><div>${I.box}<b>مدیریت محصول</b><p>عکس، قیمت، موجودی و رنگ‌بندی رو خودت اضافه و ویرایش کن.</p></div><div>${I.inbox}<b>درخواست مشتری</b><p>هر «تماس با فروشنده» و «درخواست خرید» مستقیم میاد تو پنلت.</p></div><div>${I.chart}<b>آمار واحد</b><p>ببین چند نفر سر زدن و کدوم کالا بیشتر دیده شده.</p></div><div>${I.shield}<b>نشان اعتماد</b><p>فروشگاه تأییدشده، امتیاز و نظر خریدارها؛ اعتمادی که فروش می‌سازه.</p></div><div>${I.search}<b>جستجو تو کل برج</b><p>خریدار هر چی بنویسه، کالای تو هم کنار بقیه‌ی صنف پیدا می‌شه.</p></div></div>
  <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px"><button class="btn red" id="tryPanel">پنل فروشنده رو امتحان کن</button><a class="btn ghost" href="#join">درخواست واحد</a></div></div></section>`);
  if ($('tryPanel')) $('tryPanel').onclick = () => window.RFseller();
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); window.RFsearch(); } });
}

buildSearch();
buildSeller();
wire();
watchRoom();
updateBadge();
