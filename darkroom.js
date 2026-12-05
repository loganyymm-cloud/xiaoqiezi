/* Darkroom No.7: a letter in an envelope, then a real 3D table — four rolls of film,
   a strip you pull out of the canister, a contact sheet to circle, and a developing tray.
   Photos live with the map's photos, marked city '_film':
     thumbs/<id> {city:'_film', country:'_film', roll, who, at, caption, date, thumb, w, h}
     photos/<id> {city:'_film', roll, data}            (the bigger copy)
   Everything else is in places/_darkroom:
     letter {to, body, sign, by, at}, rolls {<r>: {name, iso}}, count {<r>: n},
     circle {<id>: {by, at}}  heart {<id>: {by, at}}  printed {<id>: {by, at}}  notes {<id>: {text, by, at}} */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const pad = (n) => (n < 10 ? '0' : '') + n;
function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rnd(seed) { let x = seed || 1; return () => { x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return (x % 100000) / 100000; }; }
const portrait = () => innerHeight > innerWidth * 1.05;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = { io: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out: (t) => 1 - Math.pow(1 - t, 3), lin: (t) => t };
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- English (default) or Chinese ---------- */
let lang = 'en';
try { if (localStorage.getItem('qzm-dr-lang') === 'zh') lang = 'zh'; } catch (e) { /* fine */ }
const zh = () => lang === 'zh';
const ZH = {
  'Pick who you are first — top right': '先在右上角选一下你是谁',
  'No connection — not saved': '连不上数据库，没存上',
  'Couldn’t save — try again': '没存上，再试一次',
  'No connection — can’t load photos': '连不上数据库，装不了照片',
  'One photo couldn’t be loaded': '有一张没装进去',
  'Taken off the roll': '从胶卷里拿掉了',
  'Couldn’t remove it — try again': '没删掉，再试一次',
  'This part needs WebGL, which this browser has turned off.': '这部分需要 WebGL，这个浏览器把它关掉了。',
  'This needs WebGL — the table can’t be drawn in this browser.': '这里需要 WebGL，这个浏览器画不出桌子。',
  'Can’t reach the database — looking only.': '连不上数据库，现在只能看看。',
  'Lost the connection — try a refresh.': '同步断开了，刷新一下试试。',
  'Couldn’t read the photos — try a refresh.': '照片读不出来，刷新一下试试。',
  'tap to open': '点一下，拆开它',
  'Letter saved': '信改好了',
  'pick one': '挑一卷',
  'pick one and load your photos': '挑一卷，把照片装进去',
  'this one’s empty — load some photos': '这卷还空着，先装几张照片',
  'drag to pull it out, tap one to develop': '往外拉出来，点一格让它显影',
  'Renamed': '改好了',
  'tap again to put it back': '再点一下，放回去',
  'Saved': '存好了',
  'nothing on this roll yet': '这卷还没有照片',
  'the pencil rubs things out': '铅笔可以擦掉',
  'a heart just means you love it': '画个爱心，只是说你很喜欢',
  'circle the ones to print. a heart just means you love it.': '圈出想洗的。画个爱心，只是说你很喜欢。',
  'wait for it…': '等它慢慢出来……',
  'now the tongs': '现在用夹子',
  'tap the paper for the next one': '点相纸，洗下一张',
  'tap the paper to start': '点一下相纸，开始显影',
  'all dry. tap a print to read the back': '都晾干了，点一张看看背面',
  'circle a few on the contact sheet first': '先去印样上圈几张',
  'Circle a few on the contact sheet first': '先去印样上圈几张',
  'tap again to hang it back': '再点一下，挂回去',
  'Taken down — you can print it again': '取下来了，可以再洗一次',
  '+ load photos': '+ 装照片', 'rename': '改名字', 'contact sheet': '看印样',
  'write a line': '写一句', 'tap again to remove': '再点一次就删掉', 'take it off the roll': '从胶卷里拿掉',
  'a line for this frame': '给这一格写一句', 'A line for this frame': '这一格的一句话', 'Date taken': '拍的日子',
  'cancel': '算了', 'save': '存好', 'no words yet': '还没写一句',
  'Edit the letter': '改一下这封信', 'To': '写给谁', 'The letter (“Dear …,” goes on top by itself)': '信（「亲爱的 …：」会自动加在最前面）', 'Signed': '署名',
  'Name this roll': '给这卷起名字', 'Name on the canister': '罐子上的名字', 'ISO (just for looks)': 'ISO（只是好看）',
  'BACK OF THE PRINT': '照片背面', 'write something on the back': '写在照片背面的话', 'Back of the print': '照片背面',
  'CANCEL': '算了', 'DONE': '写好了', 'nothing on the back yet — tap to write': '背面还空着，点这里写几句', 'TAKE DOWN': '取下来',
  'the red one circles': '红笔：圈出想洗的', 'the pink one draws hearts': '粉笔：画爱心', 'the pencil rubs out': '铅笔：擦掉',
  'handle with love': '小心轻放', 'DEVELOP': '显影', 'PRINTS': '加印', 'MATTE': '哑光', 'GLOSSY': '光面', 'DARKROOM SEVEN': '暗房七号',
  "I'M": '我是', 'nothing here yet': '这卷还空着', 'nothing on this roll yet ': '这卷还没有照片',
};
const tr = (s) => (lang === 'zh' && ZH[s] != null ? ZH[s] : s);
const ZH_ROLL = { r1: '初见', r2: '慢日子', r3: '远方', r4: '还是我们' };
const HAND = '"Reenie Beanie", "Long Cang", cursive';

/* ======================================================================
   who, data, database
   ====================================================================== */
let NAMES = { a: 'Logan', b: 'Zimo' }, me = null;
try { me = localStorage.getItem('qzm-me'); } catch (e) { /* storage off */ }
if (me !== 'a' && me !== 'b') me = null;
function renderWho() {
  const box = $('who'); box.textContent = '';
  box.appendChild(el('b', null, tr("I'M")));
  ['a', 'b'].forEach((w) => {
    const b = el('button', null, NAMES[w]); b.type = 'button'; b.setAttribute('aria-pressed', String(me === w));
    b.onclick = () => { me = w; try { localStorage.setItem('qzm-me', w); } catch (e) { /* fine */ } renderWho(); };
    box.appendChild(b);
  });
}
let toastT = 0;
function toast(t) { const x = $('toast'); x.textContent = tr(t); x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => x.classList.remove('on'), 2600); }
function banner(t) { const b = $('banner'); if (t) { b.textContent = tr(t); b.hidden = false; } else b.hidden = true; }
function needMe() { if (me) return true; toast('Pick who you are first — top right'); return false; }

const ROLLS = [
  { id: 'r1', name: 'first light', iso: 200, lab: '#e6d3ae', ink: '#7c1d1d', sub: '#5c2d23', band: '#1a1311' },
  { id: 'r2', name: 'slow days', iso: 400, lab: '#c2362a', ink: '#2a0a06', sub: '#3d0f0a' },
  { id: 'r3', name: 'far away', iso: 160, lab: '#1c3a2a', ink: '#ead29c', sub: '#c7ad78' },
  { id: 'r4', name: 'still us', iso: 800, lab: '#16110f', ink: '#ead29c', sub: '#b99f70' },
];
const MAX = 24;
let D = { letter: null, rolls: {}, count: {}, circle: {}, heart: {}, printed: {}, notes: {} };
let frames = {};
const full = {}, uploading = {};
function adopt(x) { D = { letter: x.letter || null, rolls: x.rolls || {}, count: x.count || {}, circle: x.circle || {}, heart: x.heart || {}, printed: x.printed || {}, notes: x.notes || {} }; }
try { const cached = JSON.parse(localStorage.getItem('qzm-dr') || 'null'); if (cached) adopt(cached); } catch (e) { /* fresh */ }
function roll(id) {
  const base = ROLLS.find((r) => r.id === id) || ROLLS[0], o = D.rolls[id] || {};
  return Object.assign({}, base, { n: ROLLS.indexOf(base) + 1, name: o.name || (zh() ? ZH_ROLL[base.id] : base.name), iso: o.iso || base.iso, custom: !!o.name });
}
function framesOf(rid) {
  return Object.values(frames).filter((f) => f.roll === rid)
    .sort((a, b) => ((a.date || '') < (b.date || '') ? -1 : (a.date || '') > (b.date || '') ? 1 : 0) || ((a.at || 0) - (b.at || 0)));
}
const numberOf = (f) => framesOf(f.roll).indexOf(f) + 1;
const allCount = () => Object.keys(frames).length;
function md(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[2] + '.' + m[3] : ''; }
function yearSpan(rid) {
  const fs = framesOf(rid); if (!fs.length) return '';
  const a = (fs[0].date || '').slice(0, 4), b = (fs[fs.length - 1].date || '').slice(0, 4);
  return a === b ? a : a + '–' + b;
}
function counts() {
  let c = 0, h = 0, p = 0;
  Object.keys(D.circle).forEach((k) => { if (frames[k]) c++; });
  Object.keys(D.heart).forEach((k) => { if (frames[k]) h++; });
  Object.keys(D.printed).forEach((k) => { if (frames[k]) p++; });
  return { circle: c, heart: h, printed: p };
}

let db = null, FV = null, DOC = null;
try {
  const cfg = window.QZ_FIREBASE, fb = window.firebase;
  if (cfg && cfg.projectId && fb) { if (!fb.apps.length) fb.initializeApp(cfg); db = fb.firestore(); FV = fb.firestore.FieldValue; DOC = db.collection('places').doc('_darkroom'); }
} catch (e) { db = null; }
function put(o) {
  if (!DOC) { toast('No connection — not saved'); return Promise.reject(new Error('nodb')); }
  return DOC.set(o, { merge: true }).catch((e) => { toast('Couldn’t save — try again'); throw e; });
}
function toggle(kind, id, on) {
  if (!FV) return Promise.reject(new Error('nodb'));
  const o = {}; o[kind] = {}; o[kind][id] = on ? { by: me, at: Date.now() } : FV.delete();
  return put(o);
}
function getFull(id) {
  if (full[id]) return Promise.resolve(full[id]);
  if (!db) return Promise.resolve(frames[id] ? frames[id].thumb : '');
  return db.collection('photos').doc(id).get().then((s) => { const d = s.exists && s.data(); full[id] = (d && d.data) || (frames[id] && frames[id].thumb) || ''; return full[id]; }, () => (frames[id] ? frames[id].thumb : ''));
}
const imgCache = {};
function loadSrc(src) { return new Promise((res) => { if (!src) { res(null); return; } const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function thumbImg(id) { const f = frames[id]; if (!f) return Promise.resolve(null); const k = id + ':' + (f.thumb || '').length; if (!imgCache[k]) imgCache[k] = loadSrc(f.thumb); return imgCache[k]; }
function fullImg(id) { const k = id + ':full'; if (!imgCache[k]) imgCache[k] = getFull(id).then(loadSrc); return imgCache[k]; }

/* ---------- photos in ---------- */
function loadImage(file) {
  if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file)).catch(() => viaImg(file));
  return viaImg(file);
}
function viaImg(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => res(i); i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; i.src = u; }); }
function shrink(img, max, qs, limit) {
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
  const c = mk(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  let out = ''; qs.some((q) => { out = c.toDataURL('image/jpeg', q); return out.length < limit; });
  return { data: out, w: c.width, h: c.height };
}
function isoDay(ms) { const d = new Date(ms || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
async function addPhotos(rid, files) {
  if (!needMe()) return;
  if (!db) { toast('No connection — can’t load photos'); return; }
  const room = MAX - framesOf(rid).length;
  const list = Array.from(files || []).slice(0, Math.max(0, room));
  if (!list.length) { toast(zh() ? '这卷已经满 ' + MAX + ' 格了' : 'This roll is full — ' + MAX + ' frames'); return; }
  if (files.length > list.length) toast(zh() ? '一卷最多 ' + MAX + ' 格，这次装了 ' + list.length + ' 张' : 'A roll holds ' + MAX + ' — loaded ' + list.length);
  uploading[rid] = (uploading[rid] || 0) + list.length; document.body.classList.add('wait');
  let ok = 0;
  for (const file of list) {
    try {
      const img = await loadImage(file);
      const big = shrink(img, 1400, [.84, .74, .64, .54, .45], 850000);
      const th = shrink(img, 520, [.72, .6, .5], 110000);
      if (img.close) img.close();
      const id = db.collection('thumbs').doc().id;
      full[id] = big.data;
      await db.collection('photos').doc(id).set({ city: '_film', roll: rid, data: big.data });
      await db.collection('thumbs').doc(id).set({ city: '_film', country: '_film', roll: rid, who: me, at: Date.now(), caption: '', date: isoDay(file.lastModified), thumb: th.data, w: big.w, h: big.h });
      ok++;
    } catch (e) { toast('One photo couldn’t be loaded'); }
    uploading[rid]--;
  }
  document.body.classList.remove('wait');
  if (ok) { const o = { count: {} }; o.count[rid] = FV.increment(ok); put(o).catch(() => {}); toast(zh() ? '装好了 ' + ok + ' 张，拉出来看看' : 'Loaded ' + ok + (ok > 1 ? ' photos' : ' photo') + ' — pull it out'); }
}
function removeFrame(id) {
  const f = frames[id]; if (!f || !db) return;
  Promise.all([db.collection('thumbs').doc(id).delete(), db.collection('photos').doc(id).delete()]).then(() => {
    const o = { count: {} }; o.count[f.roll] = FV.increment(-1);
    ['circle', 'heart', 'printed', 'notes'].forEach((k) => { if (D[k][id]) { o[k] = o[k] || {}; o[k][id] = FV.delete(); } });
    put(o).catch(() => {});
    closeLift(true); toast('Taken off the roll');
  }, () => toast('Couldn’t remove it — try again'));
}

/* ======================================================================
   3D: renderer, light, the table
   ====================================================================== */
const canvas = $('gl');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
const GL = !!renderer;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 120);
const camLook = new THREE.Vector3();
const SX = 30, TX = -30;
const R = 0.6, L = 1.7, CAPH = 0.12, STAND_Y = L / 2 + CAPH, LIE_Y = R * 1.06;
const FW = 1.2, FH = 1.6, LW = 0.95, CY = STAND_Y;
const KEY = 300;
let key = null, glowMesh = null, maxAniso = 4;

if (GL) {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene.background = new THREE.Color(0x070000);
  scene.fog = new THREE.Fog(0x070000, 14, 30);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  scene.add(new THREE.HemisphereLight(0x7a1e16, 0x0a0000, 0.32));
  key = new THREE.SpotLight(0xffd2bc, KEY, 48, 0.56, 0.95, 1.45);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  key.shadow.camera.near = 3; key.shadow.camera.far = 40;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xff6a50, 0.35); rim.position.set(-6, 5, -8); scene.add(rim);

  // the felt table
  const c = mk(512, 512), g = c.getContext('2d');
  g.fillStyle = '#560a0a'; g.fillRect(0, 0, 512, 512);
  const im = g.getImageData(0, 0, 512, 512), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 22; d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n * .3, 0, 255); d[i + 2] = clamp(d[i + 2] + n * .32, 0, 255); }
  g.putImageData(im, 0, 0);
  g.lineWidth = 1;
  for (let k = 0; k < 2600; k++) {
    const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6.28, l = 3 + Math.random() * 9;
    g.strokeStyle = Math.random() < .5 ? 'rgba(255,150,130,.07)' : 'rgba(20,0,0,.12)';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const felt = new THREE.CanvasTexture(c); felt.wrapS = felt.wrapT = THREE.RepeatWrapping; felt.repeat.set(26, 18); felt.colorSpace = THREE.SRGBColorSpace; felt.anisotropy = maxAniso;
  const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.copy(felt.repeat);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(130, 90), new THREE.MeshStandardMaterial({ map: felt, bumpMap: bump, bumpScale: 0.5, roughness: 0.93, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

  // the soft light a frame catches when it is held up
  const gc = mk(256, 256), gg = gc.getContext('2d'), gr = gg.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,236,214,1)'); gr.addColorStop(.35, 'rgba(255,190,150,.45)'); gr.addColorStop(1, 'rgba(255,120,80,0)');
  gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
  glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glowMesh.visible = false; scene.add(glowMesh);
}

/* ---------- tweens ---------- */
const tweens = [];
function stopTag(tag) { for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].tag === tag) { const t = tweens.splice(i, 1)[0]; t.res(false); } }
function tween(ms, fn, ez, tag) {
  if (tag) stopTag(tag);
  startLoop();
  return new Promise((res) => { tweens.push({ t0: performance.now(), ms: Math.max(1, ms), fn, ez: ez || ease.io, tag, res }); });
}
function runTweens(now) {
  tweens.slice().forEach((t) => {
    if (!tweens.includes(t)) return;
    const p = Math.min(1, (now - t.t0) / t.ms); t.fn(t.ez(p));
    if (p >= 1) { const k = tweens.indexOf(t); if (k >= 0) tweens.splice(k, 1); t.res(true); }
  });
}

/* ---------- canisters ---------- */
const GEO = GL ? {
  body: new THREE.CylinderGeometry(R, R, L, 96, 1, true, Math.PI),
  cap: new THREE.CylinderGeometry(R * 1.06, R * 1.06, CAPH, 96),
  rim: new THREE.TorusGeometry(R * 1.035, 0.035, 14, 96),
  knob: new THREE.CylinderGeometry(R * 0.3, R * 0.33, 0.22, 40),
  nub: new THREE.CylinderGeometry(R * 0.14, R * 0.14, 0.1, 24),
  slot: new THREE.BoxGeometry(0.07, L * 0.92, 0.24),
} : null;
const MAT = GL ? {
  brass: new THREE.MeshStandardMaterial({ color: 0x6e4c31, metalness: 0.95, roughness: 0.33 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1c1613, metalness: 0.8, roughness: 0.4 }),
  velvet: new THREE.MeshStandardMaterial({ color: 0x0a0605, roughness: 1 }),
} : null;
function labelDraw(c, r, meta) {
  const W = c.width, H = c.height, g = c.getContext('2d');
  g.globalAlpha = 1; g.fillStyle = r.lab; g.fillRect(0, 0, W, H);
  const R2 = rnd(hash(r.id));
  for (let k = 0; k < 3500; k++) { g.fillStyle = R2() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(R2() * W, R2() * H, 2, 2); }
  if (r.band) { g.fillStyle = r.band; g.fillRect(0, H * .86, W, H * .07); }
  g.strokeStyle = r.sub; g.globalAlpha = .45; g.lineWidth = 3;
  [H * .045, H * .955].forEach((y) => { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); });
  g.globalAlpha = 1;
  // printed along the canister, centred on the front
  g.save(); g.translate(W * .5, H * .47); g.rotate(Math.PI / 2);
  const cjk = /[\u3000-\u9fff]/.test(r.name), face = (n) => (cjk ? '600 ' + n + 'px "Noto Serif SC", "Songti SC", serif' : 'italic 400 ' + n + 'px "Instrument Serif", Georgia, serif');
  let fs = cjk ? 170 : 230; g.font = face(fs);
  const w = g.measureText(r.name).width; if (w > H * .82) fs = Math.floor(fs * H * .82 / w);
  g.font = face(fs);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = r.ink; g.fillText(r.name, 0, 0);
  g.font = '500 30px "IBM Plex Mono", monospace'; g.fillStyle = r.sub;
  g.fillText('ROLL ' + pad(r.n) + ' · ' + r.iso + ' · ' + MAX + ' EXP', 0, fs * .5 + 34);
  g.globalAlpha = .75; g.font = '500 24px "IBM Plex Mono", monospace';
  if (meta) g.fillText(meta, 0, -fs * .45 - 26);
  g.restore();
  // the name again, small, round the back
  [[W * .02, -4], [W * .98, 4]].forEach((p) => {
    g.save(); g.translate(p[0], H * .47); g.rotate(Math.PI / 2); g.globalAlpha = .55;
    g.font = /[\u3000-\u9fff]/.test(r.name) ? '600 52px "Noto Serif SC", serif' : 'italic 400 70px "Instrument Serif", Georgia, serif'; g.fillStyle = r.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r.name, 0, p[1]);
    g.restore();
  });
}
function canMeta(rid) { const n = framesOf(rid).length; return n ? (yearSpan(rid) + ' · ' + n + ' / ' + MAX) : 'EMPTY'; }
function makeCan(rid) {
  const r = roll(rid), outer = new THREE.Group(), inner = new THREE.Group(); outer.add(inner);
  const c = mk(1280, 576); labelDraw(c, r, canMeta(rid));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.18 });
  const body = new THREE.Mesh(GEO.body, mat);
  const top = new THREE.Mesh(GEO.cap, MAT.brass); top.position.y = L / 2 + CAPH / 2;
  const bot = top.clone(); bot.position.y = -top.position.y;
  const r1 = new THREE.Mesh(GEO.rim, MAT.brass); r1.rotation.x = Math.PI / 2; r1.position.y = L / 2 + 0.005;
  const r2 = r1.clone(); r2.position.y = -r1.position.y;
  const knob = new THREE.Mesh(GEO.knob, MAT.dark); knob.position.y = L / 2 + CAPH + 0.11;
  const nub = new THREE.Mesh(GEO.nub, MAT.brass); nub.position.y = L / 2 + CAPH + 0.27;
  const slot = new THREE.Mesh(GEO.slot, MAT.velvet); slot.position.x = R + 0.01;
  inner.add(body, top, bot, r1, r2, knob, nub, slot);
  outer.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  outer.userData = { kind: 'can', roll: rid, canvas: c, tex, mat, inner, key: r.name + '|' + r.iso + '|' + canMeta(rid), st: { x: 0, z: 0, rotY: 0, lie: 1, spin: 0.9, lift: 0, y: 0 } };
  return outer;
}
function relabel(can) {
  const r = roll(can.userData.roll), k = r.name + '|' + r.iso + '|' + canMeta(r.id);
  if (can.userData.key === k) return;
  can.userData.key = k; labelDraw(can.userData.canvas, r, canMeta(r.id)); can.userData.tex.needsUpdate = true;
}
function placeCan(c) {
  const s = c.userData.st;
  c.position.set(s.x, lerp(STAND_Y, LIE_Y, s.lie) + s.lift + s.y, s.z);
  c.rotation.set(0, s.rotY, s.lie * Math.PI / 2);
  c.userData.inner.rotation.y = s.spin;
}
function moveCan(c, to, ms, delay) {
  const s = c.userData.st, hop = to.hop || 0, keys = Object.keys(to).filter((k) => k !== 'hop');
  const go = () => {
    const from = Object.assign({}, s);
    return tween(ms, (t) => {
      keys.forEach((k) => { s[k] = lerp(from[k], to[k], t); });
      s.y = Math.sin(t * Math.PI) * hop;
      placeCan(c);
    }, ease.io, 'can' + c.id);
  };
  return delay ? wait(delay).then(go) : go();
}

/* ---------- pens ---------- */
function makePen(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, color, y, opt) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .45, metalness: .05 }, opt || {}))); m.position.y = y; m.castShadow = true; m.receiveShadow = true; body.add(m); return m; };
  if (kind === 'pencil') {
    add(new THREE.CylinderGeometry(.075, .075, 2.0, 6), 0xd9a33a, 0, { roughness: .55 });
    add(new THREE.ConeGeometry(.075, .26, 6), 0xe8cba3, -1.13, { roughness: .8 }).rotation.x = Math.PI;
    add(new THREE.ConeGeometry(.026, .09, 12), 0x2a2a2a, -1.3, { roughness: .5 }).rotation.x = Math.PI;
    add(new THREE.CylinderGeometry(.079, .079, .16, 20), 0xbdbdbd, 1.08, { metalness: .9, roughness: .3 });
    add(new THREE.CylinderGeometry(.074, .074, .12, 20), 0xe58a8a, 1.22, { roughness: .8 });
  } else {
    const red = kind === 'circle';
    add(new THREE.CylinderGeometry(.085, .085, 1.5, 28), red ? 0x161616 : 0xefe9e1, .25, { roughness: .3 });
    add(new THREE.CylinderGeometry(.092, .092, .62, 28), red ? 0xd0222a : 0xe8466d, -.72, { roughness: .35 });
    add(new THREE.CylinderGeometry(.05, .05, .1, 20), red ? 0xd0222a : 0xe8466d, 1.05, { roughness: .4 });
    add(new THREE.SphereGeometry(.088, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), red ? 0x161616 : 0xefe9e1, 1.0, { roughness: .3 });
  }
  const grab = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, 2.6, 8), new THREE.MeshBasicMaterial({ visible: false })); g.add(grab);
  g.userData = { kind: 'pen', tool: kind, body };
  return g;
}

/* ---------- film and paper helpers ---------- */
function cover(img, w, h) {
  const c = mk(w, h), g = c.getContext('2d');
  if (!img) return c;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(w / iw, h / ih);
  g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
  return c;
}
function tone(c, mode) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
    if (mode === 'neg') { const t = Math.pow(l, .9); d[i] = 52 + 200 * t; d[i + 1] = 12 + 148 * t; d[i + 2] = 6 + 88 * t * t; }
    else { const t = clamp((l - .03) * 1.08, 0, 1); d[i] = 34 + 216 * t; d[i + 1] = 24 + 204 * t; d[i + 2] = 18 + 166 * t; }
  }
  g.putImageData(im, 0, 0);
  return c;
}
function texOf(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; }

/* ======================================================================
   the table set: four canisters lying on the felt
   ====================================================================== */
const cans = GL ? ROLLS.map((r) => { const c = makeCan(r.id); scene.add(c); return c; }) : [];
const penDeco = GL ? (() => {
  const g = new THREE.Group();
  const a = makePen('circle'); a.rotation.set(0, .5, Math.PI / 2); a.position.set(0, .09, 0);
  const b = makePen('pencil'); b.rotation.set(0, -.35, Math.PI / 2); b.position.set(.2, .08, .25);
  g.add(a, b); scene.add(g); return g;
})() : null;
function tableSpots() {
  return portrait()
    ? [[-1.25, -2.3, .45], [1.35, -0.7, -.55], [-1.3, 1.0, -.25], [1.3, 2.6, .4]]
    : [[-3.7, -1.3, .38], [2.4, -1.9, -.22], [-0.7, 1.15, -.55], [3.9, 1.05, .45]];
}
function penSpot() { return portrait() ? [-.6, 3.6, .1] : [5.2, 2.6, .2]; }

/* ======================================================================
   the strip of film
   ====================================================================== */
const clip = GL ? new THREE.Plane(new THREE.Vector3(1, 0, 0), 0) : null;
const strip = { group: GL ? new THREE.Group() : null, meshes: [], off: 0, vel: 0, roll: null, key: '', baseX: 0, total: LW, drag: false };
if (GL) { strip.group.visible = false; scene.add(strip.group); }
const FRAME_GEO = GL ? new THREE.PlaneGeometry(FW, FH) : null;
function filmBase(g, W, H) {
  const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, '#b7421d'); base.addColorStop(.5, '#d0602e'); base.addColorStop(1, '#b4401c');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a0703';
  for (let x = 8; x < W; x += 36) { rr(g, x, 16, 20, 24, 4); rr(g, x, H - 40, 20, 24, 4); }
}
function frameDraw(c, f, n, r, img) {
  const W = c.width, H = c.height, g = c.getContext('2d');
  filmBase(g, W, H);
  g.font = '500 15px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(255,214,186,.85)'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillText('• ' + pad(n) + '  DARKROOM SEVEN · ' + r.iso, 22, 64);
  g.fillText((r.name.toUpperCase() + ' ' + r.iso + ' · ' + n + ' · ' + n + 'A').slice(0, 30), 22, H - 50);
  g.fillStyle = '#3a0d07'; g.fillRect(24, 74, 312, 332);
  if (img) g.drawImage(tone(cover(img, 304, 324), 'neg'), 28, 78);
  else {
    g.fillStyle = 'rgba(80,16,8,.55)'; g.fillRect(28, 78, 304, 324);
    if (!f && n === 1) { g.font = (zh() ? '400 40px ' : '400 44px ') + HAND; g.fillStyle = 'rgba(255,214,186,.6)'; g.textAlign = 'center'; g.fillText(tr('nothing here yet'), 180, 250); }
  }
  const sh = g.createLinearGradient(0, 0, W, H); sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
}
function leaderDraw(c) {
  const W = c.width, H = c.height, g = c.getContext('2d');
  filmBase(g, W, H);
  g.font = '500 15px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(255,214,186,.7)'; g.fillText('DARKROOM SEVEN', 16, 64);
  g.globalCompositeOperation = 'destination-in';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .32, 0); g.quadraticCurveTo(W * .42, H * .44, W * .62, H * .45);
  g.lineTo(W - 26, H * .45); g.quadraticCurveTo(W, H * .45, W, H * .45 + 26); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  g.globalCompositeOperation = 'source-over';
}
function stripMat(map, alpha) {
  return new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: 0, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .07, clippingPlanes: [clip], alphaTest: alpha ? .5 : 0 });
}
function depthMat(map) { return new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, clippingPlanes: [clip], map: map || null, alphaTest: map ? .5 : 0 }); }
function buildStrip() {
  const r = roll(curRoll), fs = framesOf(curRoll);
  const k = [r.id, r.name, r.iso, lang].concat(fs.map((f) => f.id + ':' + (f.thumb || '').length)).join('|');
  if (strip.key === k && strip.roll === curRoll) return;
  const sameRoll = strip.roll === curRoll;
  strip.key = k; strip.roll = curRoll;
  strip.meshes.forEach((m) => { strip.group.remove(m); m.material.map.dispose(); m.material.dispose(); });
  strip.meshes = [];
  const lc = mk(285, 480); leaderDraw(lc);
  const lt = texOf(lc), lm = new THREE.Mesh(new THREE.PlaneGeometry(LW, FH), stripMat(lt, true));
  lm.customDepthMaterial = depthMat(lt); lm.castShadow = true; lm.userData = { w: LW, kind: 'leader' };
  strip.meshes.push(lm);
  const list = fs.length ? fs : [null, null, null];
  list.forEach((f, i) => {
    const c = mk(360, 480); frameDraw(c, f, i + 1, r, null);
    const t = texOf(c), m = new THREE.Mesh(FRAME_GEO, stripMat(t, false));
    m.customDepthMaterial = depthMat(null); m.castShadow = true;
    m.userData = { w: FW, kind: 'frame', id: f ? f.id : null, n: i + 1, canvas: c, tex: t };
    strip.meshes.push(m);
    if (f) thumbImg(f.id).then((img) => { if (!img || !m.parent) return; frameDraw(c, f, i + 1, r, img); t.needsUpdate = true; });
  });
  strip.meshes.forEach((m) => strip.group.add(m));
  strip.total = LW + list.length * FW;
  if (!sameRoll) { strip.off = 0; strip.vel = 0; }
  strip.off = Math.min(strip.off, strip.total - .25);
  layoutStrip();
}
function layoutStrip() {
  const bx = strip.baseX, tip = bx + strip.off;
  clip.constant = -bx;
  let right = tip;
  strip.meshes.forEach((m) => {
    const w = m.userData.w, cx = right - w / 2; right -= w;
    const dx = cx - bx;
    m.visible = !m.userData.lifted && right + w > bx - .02;
    m.position.set(cx, CY, -0.014 * dx * dx + .05);
    m.rotation.set(0, Math.atan(0.028 * dx), 0);
  });
}
function stripLimits() { return { lo: LW * .55, hi: Math.max(LW * .55, strip.total - .25) }; }
function visibleRight() {
  const d = camera.position.distanceTo(new THREE.Vector3(strip.baseX + 3, CY, 0));
  const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  return camLook.x + h * camera.aspect / 2;
}
function pullTo(off, ms) {
  const from = strip.off, lim = stripLimits(), to = clamp(off, 0, lim.hi);
  strip.vel = 0;
  return tween(ms || 900, (t) => { strip.off = lerp(from, to, t); layoutStrip(); }, ease.out, 'strip');
}

/* ======================================================================
   the contact sheet (lives at x = SX)
   ====================================================================== */
const sheet = { mesh: null, shadow: null, canvas: null, tex: null, L: null, rects: [], key: '', anim: null, imgs: {}, pens: [] };
if (GL) {
  sheet.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0 }));
  sheet.mesh.rotation.set(-Math.PI / 2, 0, .025); sheet.mesh.position.set(SX, .012, 0); sheet.mesh.receiveShadow = true; sheet.mesh.userData = { kind: 'paper' };
  const sc = mk(128, 128), sg = sc.getContext('2d'), gr = sg.createRadialGradient(64, 64, 20, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  sheet.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  sheet.shadow.rotation.set(-Math.PI / 2, 0, .025); sheet.shadow.position.set(SX, .006, 0);
  scene.add(sheet.shadow, sheet.mesh);
  sheet.pens = ['circle', 'heart', 'pencil'].map((k, i) => { const p = makePen(k); p.position.set(SX + 5 + i * .4, .09, 0); p.rotation.set(0, Math.PI / 2, Math.PI / 2); scene.add(p); return p; });
}
function sheetLayout(n) {
  const per = portrait() ? 3 : 6, rows = Math.max(1, Math.ceil(n / per)), W = 2048, m = 96, head = 84, pd = 26, gap = 18, perf = 30;
  const fw = (W - 2 * m - 2 * pd - (per - 1) * gap) / per, fh = fw / 1.18, stripH = fh + 2 * perf + 34;
  const H = Math.round(m + head + rows * (stripH + 30) + m * .5);
  const Pw = portrait() ? 4.5 : 7.6;
  return { per, rows, W, H, m, head, pd, gap, perf, fw, fh, stripH, Pw, Ph: Pw * H / W };
}
function heartPts(x, y, s, seed) {
  const R2 = rnd(seed + 7), pts = [];
  for (let i = 0; i <= 44; i++) {
    const t = (i / 44) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([x + hx * s + (R2() - .5) * s * 1.2, y + hy * s + (R2() - .5) * s * 1.2]);
  }
  return pts;
}
function circlePts(cx, cy, rx, ry, seed) {
  const R2 = rnd(seed), pts = [], turns = 1.12 + R2() * .14, n = 60, start = R2() * 6.28, a1 = R2() * 6.28, a2 = R2() * 6.28;
  for (let i = 0; i <= n; i++) {
    const t = start + (i / n) * turns * 6.283, wob = 1 + .05 * Math.sin(t * 2 + a1) + .03 * Math.sin(t * 3 + a2) + (i / n) * .06;
    pts.push([cx + Math.cos(t) * rx * wob, cy + Math.sin(t) * ry * wob]);
  }
  return pts;
}
function stroke(g, pts, p, color, w) {
  if (p <= 0) return;
  const n = Math.max(2, Math.floor(pts.length * p));
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  g.stroke();
}
const sheetCrops = {};
function drawSheet(now) {
  const S = sheet, Lo = S.L, g = S.canvas.getContext('2d'), W = Lo.W, H = Lo.H, r = roll(sheetRoll), fs = framesOf(sheetRoll);
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#f4efe5'); bg.addColorStop(1, '#e7e0d2'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const R2 = rnd(7); for (let k = 0; k < 1600; k++) { g.fillStyle = R2() < .5 ? 'rgba(120,100,80,.05)' : 'rgba(255,255,255,.12)'; g.fillRect(R2() * W, R2() * H, 3, 1.5); }
  g.font = '500 30px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(30,25,20,.72)'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText((r.name + ' · ISO ' + r.iso + (zh() ? ' · 印样' : ' · CONTACT SHEET')).toUpperCase(), Lo.m, Lo.m + 20);
  g.textAlign = 'right'; g.fillText('ROLL ' + pad(r.n), W - Lo.m, Lo.m + 20);
  S.rects = [];
  if (!fs.length) {
    g.textAlign = 'center'; g.font = (zh() ? '400 76px ' : '400 90px ') + HAND; g.fillStyle = '#a3302b';
    g.fillText(tr('nothing on this roll yet'), W / 2, H / 2 + 20);
  }
  for (let row = 0; row < Lo.rows && fs.length; row++) {
    const y = Lo.m + Lo.head + row * (Lo.stripH + 30);
    g.fillStyle = '#141110'; rr(g, Lo.m, y, W - 2 * Lo.m, Lo.stripH, 6);
    g.fillStyle = 'rgba(240,232,220,.78)';
    for (let x = Lo.m + 14; x < W - Lo.m - 20; x += 26) { rr(g, x, y + 9, 12, 13, 2); rr(g, x, y + Lo.stripH - 22, 12, 13, 2); }
    for (let i = 0; i < Lo.per; i++) {
      const idx = row * Lo.per + i, f = fs[idx]; if (!f) continue;
      const x = Lo.m + Lo.pd + i * (Lo.fw + Lo.gap), fy = y + Lo.perf;
      const img = S.imgs[f.id], ck = f.id + ':' + Math.round(Lo.fw);
      if (img) { if (!sheetCrops[ck]) sheetCrops[ck] = cover(img, Math.round(Lo.fw), Math.round(Lo.fh)); g.drawImage(sheetCrops[ck], x, fy, Lo.fw, Lo.fh); }
      else { g.fillStyle = '#2b2522'; g.fillRect(x, fy, Lo.fw, Lo.fh); }
      g.font = '500 20px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(240,230,220,.75)'; g.textAlign = 'left';
      g.fillText('· ' + (idx + 1) + '   ' + md(f.date) + (D.printed[f.id] ? '   PRINTED' : ''), x + 2, fy + Lo.fh + 17);
      S.rects.push({ id: f.id, x, y: fy, w: Lo.fw, h: Lo.fh });
    }
  }
  // the marks, drawn by hand
  S.rects.forEach((q) => {
    const a = S.anim && S.anim.id === q.id ? S.anim : null;
    const p = (kind) => (a && a.kind === kind ? clamp((now - a.t0) / 520, 0, 1) : 1);
    if (D.circle[q.id]) stroke(g, circlePts(q.x + q.w / 2, q.y + q.h / 2, q.w * .6, q.h * .62, hash(q.id)), p('circle'), 'rgba(204,26,34,.92)', 9);
    if (D.heart[q.id]) stroke(g, heartPts(q.x + q.w - 10, q.y - 6, q.w / 150, hash(q.id)), p('heart'), 'rgba(228,64,104,.95)', 7);
  });
  S.tex.needsUpdate = true;
  if (S.anim && now - S.anim.t0 > 560) S.anim = null;
}
function buildSheet() {
  const fs = framesOf(sheetRoll), Lo = sheetLayout(fs.length);
  const k = [sheetRoll, Lo.W, Lo.H, Lo.per, lang].join('|');
  if (sheet.key !== k) {
    sheet.key = k;
    if (sheet.tex) sheet.tex.dispose();
    sheet.canvas = mk(Lo.W, Lo.H); sheet.tex = texOf(sheet.canvas);
    sheet.mesh.material.map = sheet.tex; sheet.mesh.material.needsUpdate = true;
  }
  sheet.L = Lo;
  sheet.mesh.scale.set(Lo.Pw, Lo.Ph, 1); sheet.mesh.position.set(SX, .012, portrait() ? -.35 : .1);
  sheet.shadow.scale.set(Lo.Pw * 1.12, Lo.Ph * 1.16, 1); sheet.shadow.position.set(SX + .12, .006, sheet.mesh.position.z + .14);
  fs.forEach((f) => { if (!sheet.imgs[f.id]) thumbImg(f.id).then((img) => { if (img && !sheet.imgs[f.id]) { sheet.imgs[f.id] = img; if (view === 'sheet') drawSheet(performance.now()); } }); });
  placePens();
  drawSheet(performance.now());
}
function placePens() {
  const Lo = sheet.L || sheetLayout(0), P = portrait();
  sheet.pens.forEach((p, i) => {
    const on = (tool === 'erase' ? 'pencil' : tool) === p.userData.tool;
    const tgt = P
      ? { x: SX + (i - 1) * .25, z: sheet.mesh.position.z + Lo.Ph / 2 + .55 + i * .34, ry: 0 }
      : { x: SX + Lo.Pw / 2 + .8 + i * .36, z: .2 + (i - 1) * .12, ry: Math.PI / 2 };
    const s = p.userData.st || (p.userData.st = { x: tgt.x, z: tgt.z, y: .09, a: 0 });
    const from = Object.assign({}, s), to = { x: tgt.x, z: tgt.z, y: on ? .5 : .09, a: on ? 1 : 0 };
    tween(380, (t) => {
      s.x = lerp(from.x, to.x, t); s.z = lerp(from.z, to.z, t); s.y = lerp(from.y, to.y, t); s.a = lerp(from.a, to.a, t);
      p.position.set(s.x, s.y, s.z); p.rotation.set(-s.a * .35, tgt.ry, Math.PI / 2);
    }, ease.out, 'pen' + i);
  });
}

/* ======================================================================
   the tray (lives at x = TX)
   ====================================================================== */
const tray = { group: null, L: null, liquid: null, stack: null, stackTex: null, stackCanvas: null, tongs: null, cans: [], prints: null, paper: null, orient: '', printKey: '' };
function trayLayout() {
  return portrait()
    ? { cx: TX, cz: 1.35, w: 4.1, d: 2.7, stack: [TX - 1.25, -1.15], cans: [[TX + 1.1, -1.5], [TX + 1.75, -1.0], [TX + 1.95, -1.85], [TX + 1.4, -2.3]], tongs: [TX + 1.6, 2.25, -.62], lineY: 3.55, lineZ: -2.6, x0: TX - 2.25, step: 1.12, per: 5 }
    : { cx: TX + .2, cz: .75, w: 4.8, d: 3.1, stack: [TX - 4.0, 1.05], cans: [[TX + 3.6, -.45], [TX + 4.35, .15], [TX + 4.25, -1.05], [TX + 3.55, .75]], tongs: [TX + 2.1, 1.85, -.55], lineY: 3.3, lineZ: -2.5, x0: TX - 5.0, step: 1.3, per: 8 };
}
function stackDraw() {
  if (!tray.stackCanvas) return;
  const c = tray.stackCanvas, g = c.getContext('2d'), q = trayQueue().length;
  g.fillStyle = '#efe4cd'; g.fillRect(0, 0, c.width, c.height);
  g.font = '500 20px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(70,50,35,.55)'; g.textAlign = 'left'; g.fillText('DARKROOM SEVEN · RC PAPER', 30, 52);
  g.font = (zh() ? '400 76px ' : '400 92px ') + HAND; g.fillStyle = '#b4262b'; g.save(); g.translate(46, 170); g.rotate(-.06); g.fillText((zh() ? '还剩：' : 'yours: ') + q, 0, 0); g.restore();
  tray.stackTex.needsUpdate = true;
}
function buildTray() {
  const o = portrait() ? 'p' : 'l';
  if (tray.orient === o && tray.group) return;
  tray.orient = o;
  if (tray.group) scene.remove(tray.group);
  const T = trayLayout(), G2 = new THREE.Group(); tray.L = T; tray.group = G2;
  const metal = new THREE.MeshStandardMaterial({ color: 0x9b7556, metalness: .95, roughness: .3 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(T.w, .1, T.d, 4, .05), metal); base.position.set(T.cx, .05, T.cz);
  const wf = new RoundedBoxGeometry(T.w, .42, .13, 4, .055), ws = new RoundedBoxGeometry(.13, .42, T.d, 4, .055);
  const w1 = new THREE.Mesh(wf, metal); w1.position.set(T.cx, .21, T.cz - T.d / 2 + .065);
  const w2 = new THREE.Mesh(wf, metal); w2.position.set(T.cx, .21, T.cz + T.d / 2 - .065);
  const w3 = new THREE.Mesh(ws, metal); w3.position.set(T.cx - T.w / 2 + .065, .21, T.cz);
  const w4 = new THREE.Mesh(ws, metal); w4.position.set(T.cx + T.w / 2 - .065, .21, T.cz);
  [base, w1, w2, w3, w4].forEach((m) => { m.castShadow = true; m.receiveShadow = true; G2.add(m); });
  const nc = mk(256, 256), ng = nc.getContext('2d');
  for (let k = 0; k < 900; k++) { const x = Math.random() * 256, y = Math.random() * 256, r2 = 6 + Math.random() * 22, gr = ng.createRadialGradient(x, y, 0, x, y, r2); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ng.fillStyle = gr; ng.fillRect(x - r2, y - r2, r2 * 2, r2 * 2); }
  const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(2, 2);
  tray.liquid = new THREE.Mesh(new THREE.PlaneGeometry(T.w - .26, T.d - .26), new THREE.MeshStandardMaterial({ color: 0x55210f, roughness: .08, metalness: .05, bumpMap: nt, bumpScale: .6, envMapIntensity: 1.6 }));
  tray.liquid.rotation.x = -Math.PI / 2; tray.liquid.position.set(T.cx, .3, T.cz); tray.liquid.receiveShadow = true; G2.add(tray.liquid);
  // the paper stack
  tray.stackCanvas = mk(512, 640); tray.stackTex = texOf(tray.stackCanvas);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xe9dcc1, roughness: .9 });
  const topMat = new THREE.MeshStandardMaterial({ map: tray.stackTex, roughness: .9 });
  const st = new THREE.Group(); st.position.set(T.stack[0], 0, T.stack[1]); st.rotation.y = .12;
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.35, .045, 1.7), i === 3 ? [paperMat, paperMat, topMat, paperMat, paperMat, paperMat] : paperMat);
    m.position.set((i % 2) * .03 - .015, .025 + i * .048, (i % 3) * .02 - .02); m.rotation.y = (i - 1.5) * .03; m.castShadow = true; m.receiveShadow = true; st.add(m);
  }
  st.userData = { kind: 'stack' }; tray.stack = st; G2.add(st);
  // the canisters, standing about
  tray.cans = ROLLS.map((r, i) => {
    const c = makeCan(r.id); c.userData.kind = 'deco'; const s = c.userData.st;
    Object.assign(s, { x: T.cans[i][0], z: T.cans[i][1], rotY: -.3 + i * .35, lie: 0, spin: 0 }); placeCan(c); c.scale.setScalar(.74); c.position.y *= .74; G2.add(c); return c;
  });
  // the tongs
  const tg = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xd8ad73, roughness: .65 }), rub = new THREE.MeshStandardMaterial({ color: 0xb3262a, roughness: .7 });
  [-1, 1].forEach((s) => {
    const arm = new THREE.Group(); arm.rotation.y = s * .045;
    const st2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, .05, .075), wood); st2.position.x = -1.15; st2.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(.42, .058, .085), rub); tip.position.x = -2.1; tip.castShadow = true;
    arm.add(st2, tip); arm.position.y = s * .03; tg.add(arm);
  });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .14, 16), new THREE.MeshStandardMaterial({ color: 0xc9b18a, metalness: .8, roughness: .3 })); hinge.castShadow = true; tg.add(hinge);
  tg.userData = { kind: 'tongs', home: { x: T.tongs[0], y: .5, z: T.tongs[1], ry: T.tongs[2] } };
  tg.position.set(T.tongs[0], .5, T.tongs[1]); tg.rotation.set(0, T.tongs[2], -.08); tray.tongs = tg; G2.add(tg);
  // the drying line
  const line = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 40, 6), new THREE.MeshStandardMaterial({ color: 0xd8b9a8, roughness: .6 }));
  line.rotation.z = Math.PI / 2; line.position.set(TX, T.lineY, T.lineZ); line.castShadow = true; G2.add(line);
  tray.prints = new THREE.Group(); G2.add(tray.prints);
  scene.add(G2);
  tray.printKey = '';
  stackDraw();
}
function printCanvas(img) {
  const c = mk(400, 512), g = c.getContext('2d');
  g.fillStyle = '#f1ebdf'; g.fillRect(0, 0, 400, 512);
  if (img) g.drawImage(tone(cover(img, 360, 440), 'sepia'), 20, 20);
  return c;
}
const PRINT_W = .92, PRINT_H = PRINT_W * 512 / 400;
const PRINT_GEO = GL ? new THREE.PlaneGeometry(PRINT_W, PRINT_H).translate(0, -PRINT_H / 2, 0) : null;
function makePrint(id) {
  const g = new THREE.Group(), c = printCanvas(null), t = texOf(c);
  const m = new THREE.Mesh(PRINT_GEO, new THREE.MeshStandardMaterial({ map: t, roughness: .75, side: THREE.DoubleSide }));
  m.castShadow = true; m.position.y = -.08; g.add(m);
  const pin = new THREE.Mesh(new THREE.BoxGeometry(.11, .34, .07), new THREE.MeshStandardMaterial({ color: 0xc8582c, roughness: .6 })); pin.position.set(0, -.02, .03); pin.castShadow = true; g.add(pin);
  g.userData = { kind: 'print', id, phase: (hash(id) % 628) / 100 };
  thumbImg(id).then((img) => { if (img) { c.getContext('2d').drawImage(printCanvas(img), 0, 0); t.needsUpdate = true; } });
  return g;
}
function hangSpot(i) {
  const T = tray.L, row = Math.floor(i / T.per), col = i % T.per;
  return new THREE.Vector3(T.x0 + col * T.step + (row % 2) * T.step * .5, T.lineY - row * 1.45, T.lineZ + row * .02);
}
function buildPrints() {
  if (!tray.prints) return;
  const list = printedList(), k = list.join('|') + '|' + tray.orient;
  if (tray.printKey === k) return;
  tray.printKey = k;
  tray.prints.clear();
  list.forEach((id, i) => { const p = makePrint(id); p.position.copy(hangSpot(i)); tray.prints.add(p); });
}

/* ======================================================================
   cameras for each view
   ====================================================================== */
function viewOf(name) {
  const P = portrait();
  if (name === 'roll') return { look: [P ? .15 : 0, 1.0, 0], dir: [0, .22, 1], w: P ? 5.5 : 12.4, h: 3.5 };
  if (name === 'sheet') {
    const Lo = sheet.L || sheetLayout(framesOf(sheetRoll || 'r1').length);
    return { look: [SX + (P ? 0 : .5), 0, P ? .35 : .1], dir: [0, 2.7, 1], w: P ? Lo.Pw + .9 : Lo.Pw + 3.4, h: P ? Lo.Ph + 3.4 : Lo.Ph + 1.6 };
  }
  if (name === 'tray') return { look: [TX + (P ? .25 : 0), P ? 1.2 : 1.45, P ? .2 : -.2], dir: [0, .62, 1], w: P ? 5.8 : 12.4, h: P ? 7.0 : 7.4 };
  return { look: [0, 0, P ? .2 : .05], dir: [0, 1.4, 1], w: P ? 6.6 : 12.8, h: P ? 9.6 : 7.0 };
}
function camFor(name) {
  const v = viewOf(name), look = new THREE.Vector3(...v.look), dir = new THREE.Vector3(...v.dir).normalize();
  const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const d = Math.max(v.w / 2 / Math.tan(hf / 2), v.h / 2 / Math.tan(vf / 2));
  return { pos: look.clone().addScaledVector(dir, d), look, d };
}
function aimLight(look, d) {
  key.position.set(look.x - 2.6, look.y + 10.5, look.z + 4.2); key.target.position.copy(look);
  scene.fog.near = d * .85 + 3; scene.fog.far = d * .85 + 17;
}
function moveCam(name, ms) {
  const c = camFor(name), p0 = camera.position.clone(), l0 = camLook.clone(), d0 = p0.distanceTo(l0);
  if (!ms) { stopTag('cam'); camera.position.copy(c.pos); camLook.copy(c.look); camera.lookAt(camLook); aimLight(camLook, c.d); return Promise.resolve(); }
  const far = p0.distanceTo(c.pos) > 20;
  return tween(ms, (t) => {
    camera.position.lerpVectors(p0, c.pos, t);
    if (far) camera.position.y += Math.sin(t * Math.PI) * 3;
    camLook.lerpVectors(l0, c.look, t); camera.lookAt(camLook);
    aimLight(camLook, lerp(d0, c.d, t) + (far ? Math.sin(t * Math.PI) * 3 : 0));
  }, ease.io, 'cam');
}

/* ======================================================================
   scenes and flow
   ====================================================================== */
let view = null, curRoll = 'r1', sheetRoll = null, tool = 'circle', busy = false;
const LABELS = { letter: 'SCENE 01 — THE ENVELOPE', table: 'SCENE 02 — THE ROLLS', roll: 'SCENE 02 — THE ROLLS', sheet: 'SCENE 03 — THE CONTACT SHEET', tray: 'SCENE 04 — THE TRAY' };
const LABELS_ZH = { letter: 'SCENE 01 — 信封', table: 'SCENE 02 — 胶卷', roll: 'SCENE 02 — 胶卷', sheet: 'SCENE 03 — 印样', tray: 'SCENE 04 — 显影盘' };
let hintKey = '';
function setHint(k) { hintKey = k || ''; const t = tr(hintKey), h = $('hint'); if (h.textContent === t) { h.classList.toggle('off', !t); return; } h.classList.add('off'); setTimeout(() => { h.textContent = t || ''; h.classList.toggle('off', !t); }, t ? 220 : 0); }
function hud() {
  $('scene-lab').textContent = (zh() ? LABELS_ZH : LABELS)[view] || '';
  const r = $('scene-count'), c = counts();
  if (view === 'letter') r.textContent = '01 / 04';
  else if (view === 'table' || view === 'roll') r.textContent = zh() ? ROLLS.length + ' 卷胶卷 · ' + allCount() + ' 格' : ROLLS.length + ' ROLLS · ' + allCount() + ' FRAMES';
  else if (view === 'sheet') r.textContent = zh() ? '圈了 ' + c.circle + ' 张 · ♥ ' + c.heart : c.circle + ' CIRCLED · ' + c.heart + ' ♥';
  else if (view === 'tray') { const q = trayQueue().length + (trayId ? 1 : 0); r.textContent = zh() ? '晾干 ' + c.printed + ' / ' + (c.printed + q) : c.printed + ' OF ' + (c.printed + q) + ' DRY'; }
}
function go(name, opts) {
  opts = opts || {};
  if (!GL && name !== 'letter') { banner('This part needs WebGL, which this browser has turned off.'); name = 'letter'; }
  if (name === 'roll' && opts.roll) curRoll = opts.roll;
  if (name === 'sheet' && opts.roll) sheetRoll = opts.roll;
  const prev = view; view = name;
  document.body.setAttribute('data-scene', name);
  ['letter', 'table', 'roll', 'sheet', 'tray'].forEach((s) => $('s-' + s).classList.toggle('on', s === name));
  if (prev !== name) { closeLift(true); closePrint(true); }
  if (name !== 'table') setHover(null);
  if (name !== 'sheet') $('penlabs').textContent = '';
  const fast = !prev || prev === 'letter';
  if (name === 'table') enterTable(prev, fast);
  else if (name === 'roll') enterRoll(prev, fast);
  else if (name === 'sheet') enterSheet(fast);
  else if (name === 'tray') enterTray(fast);
  else renderLetter();
  if (name !== 'letter') startLoop();
  hud();
  if (!opts.silent) {
    const h = '#' + (name === 'roll' ? 'roll-' + curRoll : name === 'sheet' && sheetRoll ? 'sheet-' + sheetRoll : name);
    if (location.hash !== h) history[opts.replace ? 'replaceState' : 'pushState']({}, '', h);
  }
}
function route() {
  const h = (location.hash || '').slice(1); let m;
  if ((m = /^roll-(r[1-4])$/.exec(h))) go('roll', { roll: m[1], silent: true });
  else if ((m = /^sheet(?:-(r[1-4]))?$/.exec(h))) go('sheet', { roll: m[1], silent: true });
  else if (h === 'table' || h === 'tray') go(h, { silent: true });
  else go('letter', { silent: true });
}
addEventListener('popstate', route);

/* ---------- 01 the letter ---------- */
const DEFAULT_BODY = "I'm not good at saying these things out loud,\nso I kept them on film instead.\n\nTwenty-four frames.\nA little grainy, a little too warm,\nnever quite in focus.\n\nThat's us, I think.";
const DEFAULT_BODY_ZH = '有些话我当面说不好，\n所以把它们放进了胶卷里。\n\n二十四格，\n有点颗粒，有点太暖，\n总是对不太准焦。\n\n我想，这就是我们。';
let typing = null, opened = false;
try { opened = sessionStorage.getItem('qzm-dr-open') === '1'; } catch (e) { /* fine */ }
function letter() { const L2 = D.letter || {}; return { to: L2.to || NAMES.b, body: L2.body != null ? L2.body : (zh() ? DEFAULT_BODY_ZH : DEFAULT_BODY), sign: L2.sign || NAMES.a }; }
function letterText() { const L2 = letter(); return (zh() ? '亲爱的 ' + L2.to + '：' : 'Dear ' + L2.to + ',') + '\n\n' + L2.body; }
function renderTicket() {
  const t = $('ticket'), L2 = letter(), fs = Object.values(frames).sort((a, b) => ((a.date || '') < (b.date || '') ? -1 : 1));
  const first = fs[0] && fs[0].date ? new Date(fs[0].date + 'T12:00:00') : new Date((D.letter && D.letter.at) || Date.now());
  const c = counts();
  t.textContent = '';
  const h = el('h3'); h.append('Darkroom ', el('small', null, 'No.7')); t.appendChild(h);
  const r1 = el('div', 'row'); r1.append(zh() ? '名字 ' : 'NAME ', el('i', null, L2.to), zh() ? ' 送洗 ' : ' DATE IN ', el('i', null, zh() ? (first.getMonth() + 1) + '月' + first.getDate() + '日' : first.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }))); t.appendChild(r1);
  t.appendChild(el('div', 'row', zh() ? ROLLS.length + ' 卷 · ' + allCount() + ' 张 · 彩色' : ROLLS.length + ' ROLLS · ' + allCount() + ' EXP · COLOUR'));
  const ch = el('div', 'checks');
  [['DEVELOP', true], ['PRINTS', c.printed > 0], ['MATTE', false], ['GLOSSY', true]].forEach((x) => ch.appendChild(el('span', x[1] ? 'x' : '', tr(x[0]))));
  t.appendChild(ch);
  t.appendChild(el('div', 'love', tr('handle with love')));
  const st = el('div', 'stamp', 'PROCESSED'); st.appendChild(el('small', null, tr('DARKROOM SEVEN'))); t.appendChild(st);
}
function renderLetter() {
  const L2 = letter();
  $('env-to').textContent = (zh() ? '给 ' : 'for ') + L2.to;
  $('l-for').textContent = (zh() ? '给 ' : 'FOR ') + L2.to;
  $('l-sign').textContent = '— ' + L2.sign;
  document.querySelector('.envelope .wax').textContent = (L2.sign || 'L').trim().charAt(0).toUpperCase();
  renderTicket();
  $('s-letter').classList.toggle('open', opened);
  if (!opened) { setHint('tap to open'); return; }
  setHint('');
  if (typing) return;
  const b = $('l-body');
  if (b.getAttribute('data-done') === letterText()) return;
  b.textContent = letterText(); b.setAttribute('data-done', letterText()); $('l-sign').classList.add('on');
}
function typeLetter() {
  const b = $('l-body'), text = letterText(); let i = 0;
  b.textContent = ''; $('l-sign').classList.remove('on');
  const caret = el('span', 'caret'), node = document.createTextNode('');
  b.append(node, caret);
  function finish() { clearTimeout(typing); typing = null; b.textContent = text; b.setAttribute('data-done', text); $('l-sign').classList.add('on'); }
  function step() {
    if (!typing) return;
    i++; node.data = text.slice(0, i);
    if (i >= text.length) { finish(); return; }
    const ch = text.charAt(i - 1);
    typing = setTimeout(step, ch === '\n' ? 280 : ',.，。：'.includes(ch) ? 200 : (zh() ? 90 : 42) + Math.random() * 40);
  }
  typing = setTimeout(step, 900);
  $('letter').onclick = (e) => { if (typing && !e.target.closest('.edit')) finish(); };
}
function openEnvelope() {
  if (opened) return;
  opened = true; try { sessionStorage.setItem('qzm-dr-open', '1'); } catch (e) { /* fine */ }
  $('s-letter').classList.add('open'); setHint('');
  typeLetter();
}
$('envelope').onclick = openEnvelope;
$('envelope').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } };
$('to-table').onclick = () => { if (!opened) { openEnvelope(); return; } go('table'); };
$('l-edit').onclick = (e) => {
  e.stopPropagation(); if (!needMe()) return;
  const L2 = letter();
  modal(tr('Edit the letter'), [
    { k: 'to', lab: tr('To'), v: L2.to, max: 24 },
    { k: 'body', lab: tr('The letter (“Dear …,” goes on top by itself)'), v: L2.body, area: true, max: 900 },
    { k: 'sign', lab: tr('Signed'), v: L2.sign, max: 24 },
  ], (v) => put({ letter: { to: v.to.trim() || NAMES.b, body: v.body.replace(/\s+$/, ''), sign: v.sign.trim() || NAMES.a, by: me, at: Date.now() } }).then(() => {
    if (typing) { clearTimeout(typing); typing = null; }
    $('l-body').removeAttribute('data-done'); toast('Letter saved');
  }));
};

/* ---------- 02 the table ---------- */
function enterTable(prev, fast) {
  const spots = tableSpots();
  if (prev === 'roll') pullTo(0, 450).then(() => { if (view !== 'roll') strip.group.visible = false; });
  else strip.group.visible = false;
  cans.forEach((c, i) => {
    relabel(c);
    const s = spots[i], to = { x: s[0], z: s[1], rotY: s[2], lie: 1, spin: .9, lift: 0 };
    if (fast) { stopTag('can' + c.id); Object.assign(c.userData.st, to, { y: 0 }); placeCan(c); }
    else moveCan(c, Object.assign(to, { hop: prev === 'roll' && c.userData.roll === curRoll ? .35 : 0 }), 1100, prev === 'roll' ? 380 : i * 60);
  });
  const ps = penSpot(); penDeco.position.set(ps[0], 0, ps[1]); penDeco.rotation.y = ps[2];
  moveCam('table', fast ? 0 : 1400);
  $('to-sheet').hidden = !allCount();
  enterTableText();
}
function enterTableText() {
  const box = $('canbtns'); box.textContent = '';
  ROLLS.forEach((r) => { const n = framesOf(r.id).length, b = el('button', null, zh() ? '打开「' + roll(r.id).name + '」（' + n + ' 格）' : 'Open ' + roll(r.id).name + ' (' + n + ' frames)'); b.type = 'button'; b.onclick = () => pickRoll(r.id); box.appendChild(b); });
  setHint(allCount() ? 'pick one' : 'pick one and load your photos');
}
function pickRoll(rid) { if (busy) return; go('roll', { roll: rid }); }
$('to-sheet').onclick = () => go('sheet');
let hoverCan = null;
function setHover(c) {
  if (hoverCan === c) return;
  if (hoverCan) { const h = hoverCan, s = h.userData.st, f = s.lift; tween(220, (t) => { s.lift = lerp(f, 0, t); placeCan(h); }, ease.out, 'hov' + h.id); }
  hoverCan = c;
  if (c) { const s = c.userData.st, f = s.lift; tween(260, (t) => { s.lift = lerp(f, .22, t); placeCan(c); }, ease.out, 'hov' + c.id); }
  canvas.style.cursor = c ? 'pointer' : '';
  const tip = $('tip');
  if (c) { const r = roll(c.userData.roll); tip.textContent = ''; tip.append(el('b', null, r.name), el('small', null, 'ROLL ' + pad(r.n) + ' · ' + framesOf(r.id).length + ' / ' + MAX)); }
  tip.classList.toggle('on', !!c);
}

/* ---------- 02b one roll ---------- */
function backRow() { return portrait() ? [[-1.6, -6.4, .4], [1.4, -7.6, -.3], [3.8, -6.2, .2]] : [[-1.2, -6.6, .4], [2.6, -8.0, -.3], [6.2, -6.4, .25]]; }
function canX() { return portrait() ? -1.55 : -4.75; }
async function enterRoll(prev, fast) {
  busy = true;
  const mine = cans.find((c) => c.userData.roll === curRoll), back = backRow();
  let bi = 0;
  cans.forEach((c, i) => {
    relabel(c);
    if (c === mine) return;
    const b = back[bi++], to = { x: b[0], z: b[1], rotY: b[2], lie: 1, spin: .9, lift: 0 };
    if (fast) { stopTag('can' + c.id); Object.assign(c.userData.st, to, { y: 0 }); placeCan(c); } else moveCan(c, to, 1200, i * 50);
  });
  const stand = { x: canX(), z: 0, rotY: 0, lie: 0, spin: 0, lift: 0 };
  strip.baseX = stand.x + R + .03;
  if (strip.roll !== curRoll) strip.group.visible = false;
  if (fast) { stopTag('can' + mine.id); Object.assign(mine.userData.st, stand, { y: 0 }); placeCan(mine); }
  else moveCan(mine, Object.assign(stand, { hop: 1.2 }), 1250);
  penDeco.position.set(portrait() ? 3.2 : 7.4, 0, -4.8);
  moveCam('roll', fast ? 0 : 1400);
  buildStrip(); renderRollTools();
  if (!fast) await wait(1150);
  if (view !== 'roll') { busy = false; return; }
  strip.group.visible = true; layoutStrip();
  const fs = framesOf(curRoll);
  if (strip.off < LW * .5) { strip.off = 0; await pullTo(LW + FW * (fs.length ? .55 : 1.4), 1000); }
  busy = false;
  if (!liftM && view === 'roll') setHint(!fs.length ? 'this one’s empty — load some photos' : 'drag to pull it out, tap one to develop');
}
function renderRollTools() {
  const r = roll(curRoll), fs = framesOf(r.id), tools = $('roll-tools'); tools.textContent = '';
  const add = el('button', 'tool' + (fs.length ? '' : ' main'), uploading[r.id] ? (zh() ? '装片中 ' : 'loading ') + uploading[r.id] + '…' : tr('+ load photos')); add.type = 'button'; add.onclick = pickPhotos;
  const nm = el('button', 'tool', tr('rename')); nm.type = 'button'; nm.onclick = renameRoll;
  tools.append(add, nm);
  if (fs.length) { const sh = el('button', 'tool', tr('contact sheet')); sh.type = 'button'; sh.onclick = () => go('sheet', { roll: r.id }); tools.appendChild(sh); }
}
function pickPhotos() { if (!needMe()) return; $('up').value = ''; $('up').click(); }
$('up').onchange = () => { addPhotos(curRoll, $('up').files).then(renderRollTools); renderRollTools(); };
$('roll-back').onclick = () => go('table');
function renameRoll() {
  if (!needMe()) return;
  const r = roll(curRoll);
  modal(tr('Name this roll'), [
    { k: 'name', lab: tr('Name on the canister'), v: r.name, max: 22 },
    { k: 'iso', lab: tr('ISO (just for looks)'), v: String(r.iso), max: 4 },
  ], (v) => { const o = { rolls: {} }; const nm = v.name.trim(); o.rolls[curRoll] = { name: nm && nm !== r.name ? nm : (r.custom ? r.name : FV.delete()), iso: parseInt(v.iso, 10) || r.iso }; return put(o).then(() => toast('Renamed')); });
}

/* a frame held up to the light */
let liftM = null, liftG = null, capOpen = false, delArm = 0;
async function openLift(m) {
  const f = frames[m.userData.id]; if (!f || liftM) return;
  liftM = m; m.userData.lifted = true; capOpen = false; delArm = 0;
  document.body.classList.add('lifted');
  const g = new THREE.Group();
  const neg = new THREE.Mesh(FRAME_GEO, new THREE.MeshBasicMaterial({ map: m.userData.tex, toneMapped: false, side: THREE.DoubleSide }));
  const posMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const pos = new THREE.Mesh(new THREE.PlaneGeometry(FW * 304 / 360, FH * 324 / 480), posMat); pos.position.z = .004;
  g.add(neg, pos); liftG = g;
  m.updateWorldMatrix(true, false);
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(); m.matrixWorld.decompose(p0, q0, s0);
  g.position.copy(p0); g.quaternion.copy(q0); scene.add(g);
  m.visible = false;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const dd = 3.6, vh = 2 * dd * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), vw = vh * camera.aspect;
  const sc = Math.min(vh * .48 / FH, vw * .7 / FW);
  const p1 = camera.position.clone().addScaledVector(dir, dd).addScaledVector(up, -vh * .02);
  const q1 = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -.03)));
  glowMesh.visible = true; glowMesh.position.copy(camera.position).addScaledVector(dir, dd + 1.4).addScaledVector(up, vh * .1); glowMesh.quaternion.copy(camera.quaternion);
  glowMesh.scale.set(vh * 1.4, vh * 1.4, 1);
  const k0 = key.intensity;
  tween(850, (t) => {
    g.position.lerpVectors(p0, p1, t); g.position.y += Math.sin(t * Math.PI) * .5;
    g.quaternion.slerpQuaternions(q0, q1, t); g.scale.setScalar(lerp(1, sc, t));
    glowMesh.material.opacity = t * .85; key.intensity = lerp(k0, 170, t);
  }, ease.out, 'lift');
  showLiftMeta();
  setHint('tap again to put it back');
  const img = await fullImg(f.id);
  if (liftM !== m) return;
  posMat.map = texOf(cover(img, 608, 648)); posMat.needsUpdate = true;
  await wait(500);
  if (liftM !== m) return;
  tween(2600, (t) => { posMat.opacity = t; }, ease.io, 'dev');
}
function showLiftMeta() {
  const f = liftM && frames[liftM.userData.id], box = $('liftmeta'), acts = $('lift-acts');
  if (!f) { box.classList.remove('on'); acts.classList.remove('on'); return; }
  box.textContent = '';
  box.append(el('div', 'd', (md(f.date) || '—') + (zh() ? ' · 第 ' + pad(numberOf(f)) + ' 格' : ' · FRAME ' + pad(numberOf(f)))), el('div', 'c' + (f.caption ? '' : ' none'), f.caption || tr('no words yet')));
  box.classList.add('on');
  acts.textContent = ''; acts.classList.add('on');
  const old = $('s-roll').querySelector('.capform'); if (old) old.remove();
  if (capOpen) { acts.classList.remove('on'); $('s-roll').appendChild(capForm(f)); return; }
  const w = el('button', 'tool', tr('write a line')); w.type = 'button'; w.onclick = (e) => { e.stopPropagation(); if (!needMe()) return; capOpen = true; showLiftMeta(); };
  const armed = delArm && Date.now() - delArm < 4000;
  const x = el('button', 'tool', tr(armed ? 'tap again to remove' : 'take it off the roll')); x.type = 'button';
  x.onclick = (e) => { e.stopPropagation(); if (!needMe()) return; if (!armed) { delArm = Date.now(); showLiftMeta(); return; } delArm = 0; removeFrame(f.id); };
  acts.append(w, x);
}
function capForm(f) {
  const fm = el('form', 'capform'); fm.autocomplete = 'off';
  const c = el('input'); c.maxLength = 48; c.placeholder = tr('a line for this frame'); c.value = f.caption || ''; c.setAttribute('aria-label', tr('A line for this frame'));
  const d = el('input'); d.type = 'date'; d.value = f.date || ''; d.setAttribute('aria-label', tr('Date taken'));
  const r1 = el('div', 'r'); r1.append(c);
  const r2 = el('div', 'r'), no = el('button', 'tool', tr('cancel')), ok = el('button', 'tool main', tr('save')); no.type = 'button'; ok.type = 'submit';
  r2.append(d, no, ok); fm.append(r1, r2);
  no.onclick = () => { capOpen = false; showLiftMeta(); };
  fm.onsubmit = (e) => {
    e.preventDefault(); if (!db) return;
    db.collection('thumbs').doc(f.id).set({ caption: c.value.trim(), date: d.value || f.date || '' }, { merge: true }).then(() => { capOpen = false; toast('Saved'); showLiftMeta(); }, () => toast('Couldn’t save — try again'));
  };
  setTimeout(() => c.focus(), 50);
  return fm;
}
function closeLift(quick) {
  if (!liftM) return Promise.resolve();
  const m = liftM, g = liftG; liftM = null; liftG = null; capOpen = false; delArm = 0;
  document.body.classList.remove('lifted');
  $('liftmeta').classList.remove('on'); $('lift-acts').classList.remove('on');
  const old = $('s-roll').querySelector('.capform'); if (old) old.remove();
  stopTag('dev');
  const done = () => {
    scene.remove(g); const pm = g.children[1].material; if (pm.map) pm.map.dispose(); pm.dispose();
    m.userData.lifted = false; layoutStrip(); glowMesh.visible = false; key.intensity = KEY;
  };
  if (quick || !m.parent) { stopTag('lift'); done(); return Promise.resolve(); }
  m.updateWorldMatrix(true, false);
  const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3(); m.matrixWorld.decompose(p1, q1, s1);
  const p0 = g.position.clone(), q0 = g.quaternion.clone(), sc = g.scale.x, k0 = key.intensity, o0 = glowMesh.material.opacity;
  if (view === 'roll') setHint('drag to pull it out, tap one to develop');
  return tween(650, (t) => {
    g.position.lerpVectors(p0, p1, t); g.quaternion.slerpQuaternions(q0, q1, t); g.scale.setScalar(lerp(sc, 1, t));
    glowMesh.material.opacity = o0 * (1 - t); key.intensity = lerp(k0, KEY, t);
  }, ease.io, 'lift').then(done);
}

/* ---------- 03 the contact sheet ---------- */
function rollWithFrames() { const r = ROLLS.find((x) => framesOf(x.id).length); return r ? r.id : 'r1'; }
function enterSheet(fast) {
  if (!sheetRoll || !framesOf(sheetRoll).length) sheetRoll = framesOf(curRoll).length ? curRoll : rollWithFrames();
  buildSheet(); renderChips();
  moveCam('sheet', fast ? 0 : 1700);
  sheetHint();
}
function renderChips() {
  const chips = $('chips'); chips.textContent = '';
  ROLLS.forEach((base) => {
    const r = roll(base.id), n = framesOf(r.id).length;
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(r.id === sheetRoll));
    const i = el('i'); i.style.background = r.lab; b.append(i, r.name, el('small', null, String(n)));
    b.onclick = () => { sheetRoll = r.id; history.replaceState({}, '', '#sheet-' + r.id); buildSheet(); renderChips(); moveCam('sheet', 600); sheetHint(); };
    chips.appendChild(b);
  });
  const c = counts();
  $('to-tray').hidden = !(c.circle || c.printed);
}
function sheetHint() {
  if (!framesOf(sheetRoll).length) { setHint('nothing on this roll yet'); return; }
  setHint(tool === 'erase' ? 'the pencil rubs things out' : tool === 'heart' ? 'a heart just means you love it' : 'circle the ones to print. a heart just means you love it.');
}
function mark(id) {
  if (!needMe()) return;
  let p;
  if (tool === 'circle') { const on = !D.circle[id]; if (on) { D.circle[id] = { by: me, at: Date.now() }; sheet.anim = { id, kind: 'circle', t0: performance.now() }; } else delete D.circle[id]; p = toggle('circle', id, on); }
  else if (tool === 'heart') { const on = !D.heart[id]; if (on) { D.heart[id] = { by: me, at: Date.now() }; sheet.anim = { id, kind: 'heart', t0: performance.now() }; } else delete D.heart[id]; p = toggle('heart', id, on); }
  else {
    if (!D.circle[id] && !D.heart[id]) return;
    delete D.circle[id]; delete D.heart[id];
    const o = { circle: {}, heart: {} }; o.circle[id] = FV.delete(); o.heart[id] = FV.delete(); p = put(o);
  }
  drawSheet(performance.now()); renderChips(); hud(); startLoop();
  if (p) p.catch(() => {});
}
function pickTool(t) { tool = t === 'pencil' ? 'erase' : t; placePens(); sheetHint(); }
$('sheet-back').onclick = () => go('table');
$('to-tray').onclick = () => go('tray');

/* ---------- 04 the tray ---------- */
let trayState = 'idle', trayId = null;
function trayQueue() {
  const order = {}; ROLLS.forEach((r, i) => framesOf(r.id).forEach((f, j) => { order[f.id] = i * 100 + j; }));
  return Object.keys(D.circle).filter((k) => frames[k] && !D.printed[k] && k !== trayId).sort((a, b) => order[a] - order[b]);
}
function printedList() { return Object.keys(D.printed).filter((k) => frames[k]).sort((a, b) => (D.printed[a].at || 0) - (D.printed[b].at || 0)); }
function enterTray(fast) {
  buildTray(); tray.cans.forEach(relabel); buildPrints(); stackDraw();
  moveCam('tray', fast ? 0 : 1700);
  trayUI();
}
function trayUI() {
  const q = trayQueue(), c = counts();
  $('to-letter').hidden = !(c.printed && !q.length && trayState === 'idle');
  hud();
  if (pviewId) return;
  if (trayState === 'dev') setHint('wait for it…');
  else if (trayState === 'ready') setHint('now the tongs');
  else if (trayState === 'lifting') setHint('');
  else if (q.length) setHint(c.printed ? 'tap the paper for the next one' : 'tap the paper to start');
  else if (c.printed) setHint('all dry. tap a print to read the back');
  else setHint('circle a few on the contact sheet first');
}
function ripple(x, z) {
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.12, .16, 48), new THREE.MeshBasicMaterial({ color: 0xffd2b8, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .306, z); tray.group.add(m);
    wait(i * 260).then(() => tween(1700, (t) => { m.scale.setScalar(1 + t * 11); m.material.opacity = .4 * (1 - t); }, ease.out)).then(() => { tray.group.remove(m); m.geometry.dispose(); m.material.dispose(); });
  }
}
async function startPrint() {
  if (trayState !== 'idle') return;
  const q = trayQueue(); if (!q.length) { if (!counts().printed) toast('Circle a few on the contact sheet first'); return; }
  if (!needMe()) return;
  trayId = q[0]; trayState = 'dev'; stackDraw(); trayUI();
  const T = tray.L, id = trayId;
  const g = new THREE.Group(), pw = 1.42, ph = pw * 512 / 400;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ color: 0xdcc4b0, roughness: .6 }));
  const imgMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, roughness: .55, color: 0xf0dccf, depthWrite: false });
  const im = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), imgMat); im.position.z = .003;
  g.add(paper, im); g.userData = { kind: 'trayPaper' };
  paper.castShadow = true; paper.receiveShadow = true;
  tray.group.add(g); tray.paper = g;
  const from = new THREE.Vector3(T.stack[0], .25, T.stack[1]), to = new THREE.Vector3(T.cx - .15, .312, T.cz + .05);
  g.position.copy(from); g.rotation.set(-Math.PI / 2, 0, .1);
  fullImg(id).then((img) => { if (tray.paper !== g) return; imgMat.map = texOf(printCanvas(img)); imgMat.needsUpdate = true; });
  await tween(900, (t) => { g.position.lerpVectors(from, to, t); g.position.y += Math.sin(t * Math.PI) * 1.1; g.rotation.z = lerp(.1, -.06, t); }, ease.io, 'paper');
  ripple(to.x, to.z);
  await tween(4300, (t) => { imgMat.opacity = Math.pow(t, 1.6); }, ease.lin, 'devp');
  if (tray.paper !== g) return;
  trayState = 'ready'; trayUI();
}
async function liftPrint() {
  if (trayState !== 'ready' || !trayId || !tray.paper) return;
  trayState = 'lifting'; trayUI();
  const id = trayId, g = tray.paper, tg = tray.tongs, H0 = tg.userData.home;
  const tp0 = tg.position.clone(), tr0 = tg.rotation.y;
  const grab = new THREE.Vector3(g.position.x + 2.1, .55, g.position.z + .1);
  await tween(450, (t) => { tg.position.lerpVectors(tp0, grab, t); tg.rotation.y = lerp(tr0, .2, t); }, ease.io, 'tongs');
  const p0 = g.position.clone(), up = p0.clone().setY(1.9), tUp = grab.clone().setY(2.1);
  await tween(550, (t) => { g.position.lerpVectors(p0, up, t); g.rotation.x = lerp(-Math.PI / 2, -Math.PI / 2 + .9, t); tg.position.lerpVectors(grab, tUp, t); }, ease.io, 'paper');
  const o = { printed: {} }; o.printed[id] = { by: me, at: Date.now() };
  D.printed[id] = o.printed[id];
  const slot = hangSpot(printedList().indexOf(id)), sc = PRINT_W / 1.42;
  const target = slot.clone().add(new THREE.Vector3(0, -.08 - PRINT_H / 2, 0));
  const r0 = g.rotation.x;
  tween(700, (t) => { tg.position.lerpVectors(tUp, new THREE.Vector3(H0.x, H0.y, H0.z), t); tg.rotation.y = lerp(.2, H0.ry, t); }, ease.io, 'tongs');
  await tween(950, (t) => { g.position.lerpVectors(up, target, t); g.position.y += Math.sin(t * Math.PI) * .6; g.rotation.x = lerp(r0, 0, t); g.rotation.z = lerp(-.06, 0, t); g.scale.setScalar(lerp(1, sc, t)); }, ease.io, 'paper');
  put(o).catch(() => { delete D.printed[id]; });
  tray.group.remove(g); tray.paper = null; trayId = null; trayState = 'idle';
  tray.printKey = ''; buildPrints(); stackDraw();
  trayUI();
}
$('tray-back').onclick = () => go('sheet');
$('to-letter').onclick = () => go('letter');

/* a print taken down to look at */
let pviewId = null, noteEdit = false;
function openPrint(id) { pviewId = id; noteEdit = false; drawPrint(); $('pview').classList.add('on'); setHint('tap again to hang it back'); }
function drawPrint() {
  const f = frames[pviewId], V = $('pview'); if (!f) { closePrint(); return; }
  V.textContent = '';
  const bp = el('div', 'bigprint'), img = el('img'); img.alt = f.caption || ''; img.src = full[f.id] || f.thumb || '';
  if (!full[f.id]) getFull(f.id).then((s) => { if (s) img.src = s; });
  bp.append(el('i', 'pin'), img);
  const note = el('div', 'note'), N = D.notes[f.id];
  note.appendChild(el('div', 'nd', tr('BACK OF THE PRINT')));
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f.date || '');
  note.appendChild(el('div', 'ndate', m ? m[2] + '/' + m[3] : '—'));
  if (noteEdit) {
    const ta = el('textarea'); ta.maxLength = 300; ta.value = N ? N.text : ''; ta.placeholder = tr('write something on the back'); ta.setAttribute('aria-label', tr('Back of the print'));
    const acts = el('div', 'nacts'), no = el('button', null, tr('CANCEL')), ok = el('button', 'main', tr('DONE')); no.type = ok.type = 'button';
    no.onclick = (e) => { e.stopPropagation(); noteEdit = false; drawPrint(); };
    ok.onclick = (e) => {
      e.stopPropagation(); const t = ta.value.trim(), o = { notes: {} };
      o.notes[f.id] = t ? { text: t, by: me, at: Date.now() } : FV.delete();
      put(o).then(() => { noteEdit = false; if (t) D.notes[f.id] = o.notes[f.id]; else delete D.notes[f.id]; drawPrint(); }, () => {});
    };
    acts.append(no, ok); note.append(ta, acts);
    setTimeout(() => ta.focus(), 40);
  } else {
    note.appendChild(el('div', 'nt' + (N ? '' : ' none'), N ? N.text : (f.caption ? f.caption + '\n\n' : '') + tr('nothing on the back yet — tap to write')));
    if (N && NAMES[N.by]) note.appendChild(el('div', 'nby', '— ' + NAMES[N.by]));
    const dn = el('button', 'down', tr('TAKE DOWN')); dn.type = 'button';
    dn.onclick = (e) => {
      e.stopPropagation(); if (!needMe()) return;
      const id = f.id, o = { printed: {} }; o.printed[id] = FV.delete(); delete D.printed[id];
      put(o).catch(() => {}); closePrint(); tray.printKey = ''; buildPrints(); stackDraw(); toast('Taken down — you can print it again');
    };
    note.appendChild(dn);
  }
  note.onclick = (e) => { e.stopPropagation(); if (noteEdit) return; if (!needMe()) return; noteEdit = true; drawPrint(); };
  V.append(bp, note);
}
function closePrint(quiet) {
  if (!pviewId && !$('pview').classList.contains('on')) return;
  pviewId = null; noteEdit = false; $('pview').classList.remove('on');
  if (!quiet) trayUI();
}
$('pview').onclick = (e) => { if (e.target.closest('.note')) return; closePrint(); };

/* ---------- a small form in a box ---------- */
function modal(title, fields, onSave) {
  const M = $('modal'); M.textContent = ''; M.hidden = false;
  const f = el('form'); f.autocomplete = 'off';
  f.appendChild(el('h2', null, title));
  const inputs = {};
  fields.forEach((x) => {
    const lab = el('label'); lab.appendChild(document.createTextNode(x.lab));
    const i = x.area ? el('textarea') : el('input'); i.value = x.v || ''; if (x.max) i.maxLength = x.max;
    lab.appendChild(i); f.appendChild(lab); inputs[x.k] = i;
  });
  const r = el('div', 'r'), no = el('button', 'tool', tr('cancel')), ok = el('button', 'tool main', tr('save')); no.type = 'button'; ok.type = 'submit';
  r.append(no, ok); f.appendChild(r);
  const close = () => { M.hidden = true; M.textContent = ''; };
  no.onclick = close;
  M.onclick = (e) => { if (e.target === M) close(); };
  f.onsubmit = (e) => {
    e.preventDefault(); const v = {}; Object.keys(inputs).forEach((k) => { v[k] = inputs[k].value; });
    ok.disabled = true;
    Promise.resolve(onSave(v)).then(close, () => { ok.disabled = false; });
  };
  M.appendChild(f);
  setTimeout(() => { const first = f.querySelector('input, textarea'); if (first) first.focus(); }, 40);
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('modal').hidden) { $('modal').hidden = true; return; }
  if (liftM) closeLift(); else if (pviewId) closePrint();
});

/* ======================================================================
   pointing and dragging on the table
   ====================================================================== */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hit(e, list) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(list.filter(Boolean), true);
  for (const h of hits) {
    if (!h.object.visible) continue;
    let o = h.object; while (o && !(o.userData && o.userData.kind)) o = o.parent;
    if (o) return { obj: o, hit: h };
  }
  return null;
}
let down = null;
function worldPerPixel() {
  const d = camera.position.distanceTo(new THREE.Vector3(strip.baseX + 2, CY, 0));
  return 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / innerHeight;
}
canvas.addEventListener('pointerdown', (e) => {
  if (!GL || view === 'letter') return;
  down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
  if (view === 'roll' && !liftM && strip.group.visible && !busy) { strip.drag = true; strip.vel = 0; stopTag('strip'); }
  try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (!GL || view === 'letter') return;
  if (down) {
    const dx = e.clientX - down.lastX;
    if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 7) down.moved = true;
    if (strip.drag && down.moved) {
      const lim = stripLimits(), now = performance.now(), wpp = worldPerPixel();
      strip.off = clamp(strip.off + dx * wpp * 1.05, lim.lo, lim.hi); layoutStrip();
      down.v = dx * wpp / Math.max(8, now - down.lastT) * 16; down.lastT = now;
      startLoop();
    }
    down.lastX = e.clientX;
    return;
  }
  if (view === 'table' && e.pointerType !== 'touch') { const h = hit(e, cans); setHover(h ? h.obj : null); }
  else if (view === 'roll' || view === 'sheet' || view === 'tray') {
    const list = view === 'roll' ? strip.meshes.concat(cans) : view === 'sheet' ? [sheet.mesh].concat(sheet.pens) : tray.group ? [tray.stack, tray.tongs, tray.prints] : [];
    const h = hit(e, list); canvas.style.cursor = h && h.obj.userData.kind !== 'leader' ? 'pointer' : (view === 'roll' && !liftM ? 'grab' : '');
  }
});
function endPointer(e) {
  if (!down) return;
  const d = down; down = null;
  if (strip.drag) { strip.drag = false; if (d.moved) strip.vel = d.v; startLoop(); }
  if (d.moved || performance.now() - d.t > 600) return;
  tap(e);
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', () => { down = null; strip.drag = false; });
canvas.addEventListener('pointerleave', () => { if (view === 'table') setHover(null); });
function tap(e) {
  if (view === 'table') { const h = hit(e, cans); if (h) { setHover(null); pickRoll(h.obj.userData.roll); } return; }
  if (view === 'roll') {
    if (liftM) { if (!capOpen) closeLift(); return; }
    if (busy) return;
    const h = hit(e, strip.meshes.concat(cans.filter((c) => c.userData.roll === curRoll)));
    if (!h) return;
    if (h.obj.userData.kind === 'frame' && h.obj.userData.id) openLift(h.obj);
    else if (h.obj.userData.kind === 'can' || h.obj.userData.kind === 'leader') pullTo(Math.max(strip.off + FW * 2, visibleRight() - strip.baseX - .4), 1200);
    else if (h.obj.userData.kind === 'frame') pickPhotos();
    return;
  }
  if (view === 'sheet') {
    const h = hit(e, [sheet.mesh].concat(sheet.pens)); if (!h) return;
    if (h.obj.userData.kind === 'pen') { pickTool(h.obj.userData.tool); return; }
    const uv = h.hit.uv; if (!uv) return;
    const x = uv.x * sheet.L.W, y = (1 - uv.y) * sheet.L.H;
    const q = sheet.rects.find((r) => x >= r.x - 8 && x <= r.x + r.w + 8 && y >= r.y - 8 && y <= r.y + r.h + 8);
    if (q) mark(q.id);
    return;
  }
  if (view === 'tray' && tray.group) {
    const h = hit(e, [tray.stack, tray.tongs, tray.prints, tray.paper]); if (!h) return;
    const k = h.obj.userData.kind;
    if (k === 'stack') startPrint();
    else if (k === 'tongs' || k === 'trayPaper') liftPrint();
    else if (k === 'print') openPrint(h.obj.userData.id);
  }
}

/* ======================================================================
   the loop
   ====================================================================== */
let raf = 0, last = performance.now();
function startLoop() { if (!GL || raf || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); }
function loop(now) {
  raf = 0;
  runTweens(now);
  const dt = Math.min(50, now - last); last = now;
  if (view === 'roll' && !strip.drag && Math.abs(strip.vel) > .0005) {
    const lim = stripLimits(); strip.off = clamp(strip.off + strip.vel, lim.lo, lim.hi); strip.vel *= Math.pow(.9, dt / 16); layoutStrip();
  }
  if (view === 'sheet' && sheet.anim) drawSheet(now);
  if (tray.group && view === 'tray') {
    tray.prints.children.forEach((p) => { p.rotation.z = Math.sin(now / 1300 + p.userData.phase) * .045; p.rotation.x = Math.sin(now / 1700 + p.userData.phase) * .03; });
    if (tray.liquid) { const m = tray.liquid.material; m.bumpMap.offset.x = now / 90000; m.bumpMap.offset.y = now / 120000; }
    if (trayState === 'ready') tray.tongs.position.y = tray.tongs.userData.home.y + Math.abs(Math.sin(now / 300)) * .12;
  }
  renderer.render(scene, camera);
  labels();
  if (view === 'letter' && !tweens.length) return;
  if (!document.hidden) raf = requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && view !== 'letter') startLoop(); });
const v3 = GL ? new THREE.Vector3() : null;
function screenOf(obj, dy) { obj.getWorldPosition(v3); v3.y += dy || 0; v3.project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }
function labels() {
  if (view === 'table' && hoverCan) { const p = screenOf(hoverCan, .9); const tip = $('tip'); tip.style.left = p[0] + 'px'; tip.style.top = p[1] + 'px'; }
  const box = $('penlabs');
  if (view === 'sheet') {
    if (box.children.length !== 1) { box.textContent = ''; box.appendChild(el('span', 'on')); }
    const t = tool === 'erase' ? 'pencil' : tool, p = sheet.pens.find((x) => x.userData.tool === t), s = box.firstChild;
    if (portrait()) { sheet.pens[2].getWorldPosition(v3); v3.x = SX; v3.z += .3; } else { p.getWorldPosition(v3); v3.z += 1.15; } v3.project(camera); const q = [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight];
    s.textContent = tr({ circle: 'the red one circles', heart: 'the pink one draws hearts', pencil: 'the pencil rubs out' }[t]);
    s.style.left = q[0] + 'px'; s.style.top = (q[1] + 16) + 'px';
  }
}
let resizeT = 0, orient = portrait();
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    if (!GL) return;
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    const o = portrait(), flipped = o !== orient; orient = o;
    if (view === 'table') enterTable(null, true);
    else if (view === 'roll') { if (flipped) { closeLift(true); enterRoll(null, true); } else moveCam('roll', 0); }
    else if (view === 'sheet') { sheet.key = ''; buildSheet(); moveCam('sheet', 0); }
    else if (view === 'tray') { buildTray(); tray.printKey = ''; buildPrints(); moveCam('tray', 0); }
    startLoop();
  }, 150);
});

/* ======================================================================
   start
   ====================================================================== */
function refresh() {
  hud();
  if (view === 'letter') { if (!typing) renderLetter(); else renderTicket(); return; }
  if (!GL) return;
  cans.forEach(relabel);
  if (view === 'table') { $('to-sheet').hidden = !allCount(); setHint(allCount() ? 'pick one' : 'pick one and load your photos'); }
  else if (view === 'roll') {
    const lifted = liftM && liftM.userData.id;
    if (lifted && !frames[lifted]) closeLift(true);
    if (!liftM) { buildStrip(); if (strip.group.visible) layoutStrip(); }
    else if (!capOpen) showLiftMeta();
    renderRollTools();
    if (!liftM && !busy) setHint(!framesOf(curRoll).length ? 'this one’s empty — load some photos' : 'drag to pull it out, tap one to develop');
  } else if (view === 'sheet') { if (!framesOf(sheetRoll).length) sheetRoll = rollWithFrames(); buildSheet(); renderChips(); }
  else if (view === 'tray') {
    tray.cans.forEach(relabel);
    if (trayState === 'idle') { buildPrints(); stackDraw(); }
    if (pviewId && !noteEdit) drawPrint();
    trayUI();
  }
  startLoop();
}
if (/[?&]debug\b/.test(location.search)) window.__dr = { camera, tray, strip, sheet, scr: (o, dz) => { o.getWorldPosition(v3); v3.z += dz || 0; v3.project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; } };
/* ---------- switching language ---------- */
const STATIC = {
  'i-home': ['← our little world', '← 我们的小世界'],
  'i-tag': ['some things<br>take time<br>to develop', '有些东西<br>需要时间<br>慢慢显影'],
  'i-page': ['INSIDE · PAGE 1 OF 1', '信纸 · 第 1 页'],
  'l-edit': ['EDIT', '改信'],
  'to-table': ['to the darkroom', '进暗房'],
  'i-h1': ['Four rolls, <i>one us</i>', '四卷胶卷，<i>一个我们</i>'],
  'i-sub': ['four seasons of us, wound tight and waiting', '每个季节的我们，都卷好了在这里等着'],
  'to-sheet': ['to the contact sheet', '去看印样'],
  'roll-back': ['← back<span class="full"> to the table</span>', '← 回到桌上'],
  'sheet-back': ['← back<span class="full"> to the table</span>', '← 回到桌上'],
  'tray-back': ['← back<span class="full"> to the sheet</span>', '← 回到印样'],
  'to-tray': ['now, let’s print them', '现在，去洗照片'],
  'to-letter': ['back to the letter', '回到那封信'],
  'loading': ['developing…', '显影中…'],
};
function zhFonts() {
  if (!document.fonts) return Promise.resolve();
  return Promise.race([Promise.all([
    document.fonts.load('600 100px "Noto Serif SC"', '初见慢日子远方还是我们印样'),
    document.fonts.load('40px "Long Cang"', '这卷还空着还剩：'),
  ]), wait(3000)]).catch(() => {});
}
function applyLang() {
  const z = zh();
  document.documentElement.lang = z ? 'zh-CN' : 'en-CA';
  document.title = z ? '暗房 No.7' : 'Darkroom No.7';
  Object.keys(STATIC).forEach((id) => { const n = $(id); if (n) n.innerHTML = STATIC[id][z ? 1 : 0]; });
  $('lang').textContent = z ? 'EN' : '中文';
  renderWho();
}
function setLang(l) {
  lang = l; try { localStorage.setItem('qzm-dr-lang', l); } catch (e) { /* fine */ }
  applyLang();
  const redo = () => {
    if (GL) { cans.concat(tray.cans || []).forEach((c) => { c.userData.key = ''; relabel(c); }); strip.key = ''; sheet.key = ''; tray.printKey = ''; stackDraw(); }
    if (view === 'letter') { if (typing) { clearTimeout(typing); typing = null; } $('l-body').removeAttribute('data-done'); renderLetter(); }
    else if (view === 'table') { setHover(null); enterTableText(); }
    else if (view === 'roll' && !liftM) buildStrip();
    else if (view === 'sheet') { buildSheet(); renderChips(); sheetHint(); }
    refresh();
    if (liftM) showLiftMeta();
    if (pviewId && !noteEdit) drawPrint();
    setHint(hintKey);
  };
  redo();
  if (zh()) zhFonts().then(redo);
}
$('lang').onclick = () => setLang(zh() ? 'en' : 'zh');
applyLang();
renderWho();
async function boot() {
  if (GL) {
    try { await Promise.race([Promise.all(['italic 100px "Instrument Serif"', '30px "IBM Plex Mono"', '40px "Reenie Beanie"'].map((f) => document.fonts.load(f))), wait(2500)]); } catch (e) { /* fine */ }
    if (zh()) await zhFonts();
    cans.forEach((c) => { c.userData.key = ''; relabel(c); });
    document.fonts.ready.then(() => { cans.forEach((c) => { c.userData.key = ''; relabel(c); }); strip.key = ''; if (view === 'roll' && !liftM) buildStrip(); });
  } else banner('This needs WebGL — the table can’t be drawn in this browser.');
  route();
}
boot();
if (!db) banner('Can’t reach the database — looking only.');
else {
  db.collection('places').doc('_people').onSnapshot((d) => {
    const p = d.exists ? d.data() : null;
    if (p) { NAMES = { a: p.a || 'Logan', b: p.b || 'Zimo' }; renderWho(); if (view === 'letter' && !typing) renderLetter(); }
  }, () => {});
  DOC.onSnapshot((d) => {
    adopt((d.exists && d.data()) || {});
    try { localStorage.setItem('qzm-dr', JSON.stringify(D)); } catch (e) { /* fine */ }
    banner(null);
    refresh();
  }, () => banner('Lost the connection — try a refresh.'));
  db.collection('thumbs').where('city', '==', '_film').onSnapshot((snap) => {
    const next = {};
    snap.forEach((doc) => { const x = doc.data() || {}; x.id = doc.id; next[doc.id] = x; });
    frames = next;
    refresh();
  }, () => banner('Couldn’t read the photos — try a refresh.'));
}
