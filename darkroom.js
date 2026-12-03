(function () {
  'use strict';
  /* 暗房 No.7: a letter, four rolls of film, a contact sheet and a developing tray.
     Photos live with the map's photos, marked city '_film':
       thumbs/<id> {city:'_film', country:'_film', roll, who, at, caption, date, thumb, w, h}
       photos/<id> {city:'_film', roll, data}            (the bigger copy)
     Everything else is in places/_darkroom:
       letter {to, body, sign, by, at}, rolls {<r>: {name, zh, iso, year}}, count {<r>: n},
       dev {<id>: {by, at}}  circle {<id>: {by, at}}  heart {<id>: {by, at}}  printed {<id>: {by, at}}  notes {<id>: {text, by, at}} */
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { var x = seed || 1; return function () { x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return (x % 100000) / 100000; }; }
  var portrait = function () { return window.innerHeight > window.innerWidth; };

  /* ---------- who ---------- */
  var NAMES = { a: 'Logan', b: '茄子萌' }, me = null;
  try { me = localStorage.getItem('qzm-me'); } catch (e) { /* storage off */ }
  if (me !== 'a' && me !== 'b') me = null;
  function renderWho() {
    var box = $('who'); box.textContent = '';
    box.appendChild(el('b', null, '我是'));
    ['a', 'b'].forEach(function (w) {
      var b = el('button', null, NAMES[w]); b.type = 'button'; b.setAttribute('aria-pressed', String(me === w));
      b.onclick = function () { me = w; try { localStorage.setItem('qzm-me', w); } catch (e) { /* fine */ } renderWho(); };
      box.appendChild(b);
    });
  }
  var toastT = 0;
  function toast(t) { var x = $('toast'); x.textContent = t; x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { x.classList.remove('on'); }, 2600); }
  function banner(t) { var b = $('banner'); if (t) { b.textContent = t; b.hidden = false; } else b.hidden = true; }
  function needMe() { if (me) return true; toast('先在右上角选一下你是谁'); return false; }

  /* ---------- the four rolls ---------- */
  var ROLLS = [
    { id: 'r1', name: 'first light', zh: '初见', iso: 200, cls: 'c-cream' },
    { id: 'r2', name: 'slow days', zh: '慢日子', iso: 400, cls: 'c-red' },
    { id: 'r3', name: 'far away', zh: '远方', iso: 160, cls: 'c-green' },
    { id: 'r4', name: 'still us', zh: '还是我们', iso: 800, cls: 'c-black' }
  ];
  var MAX = 24;
  var DEFAULT_BODY = '有些话我当面说不好，\n所以把它们放进了胶卷里。\n\n二十四格，\n有点过曝，有点失焦，\n刚好像我们。';

  /* ---------- shared state ---------- */
  var D = { letter: null, rolls: {}, count: {}, dev: {}, circle: {}, heart: {}, printed: {}, notes: {} };
  var frames = {}, full = {}, uploading = {};
  try { var cached = JSON.parse(localStorage.getItem('qzm-dr') || 'null'); if (cached) adopt(cached); } catch (e) { /* fresh */ }
  function adopt(x) {
    D = { letter: x.letter || null, rolls: x.rolls || {}, count: x.count || {}, dev: x.dev || {}, circle: x.circle || {}, heart: x.heart || {}, printed: x.printed || {}, notes: x.notes || {} };
  }
  function roll(id) {
    var base = ROLLS.filter(function (r) { return r.id === id; })[0] || ROLLS[0], o = D.rolls[id] || {};
    return { id: base.id, cls: base.cls, n: ROLLS.indexOf(base) + 1, name: o.name || base.name, zh: o.zh != null ? o.zh : base.zh, iso: o.iso || base.iso, year: o.year || '' };
  }
  function framesOf(rid) {
    return Object.keys(frames).map(function (k) { return frames[k]; }).filter(function (f) { return f.roll === rid; })
      .sort(function (a, b) { return ((a.date || '') < (b.date || '') ? -1 : (a.date || '') > (b.date || '') ? 1 : 0) || ((a.at || 0) - (b.at || 0)); });
  }
  function numberOf(f) { return framesOf(f.roll).indexOf(f) + 1; }
  function allCount() { return Object.keys(frames).length; }
  function md(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[2] + '.' + m[3] : ''; }
  function yearSpan(rid) {
    var fs = framesOf(rid); if (!fs.length) return '';
    var a = (fs[0].date || '').slice(0, 4), b = (fs[fs.length - 1].date || '').slice(0, 4);
    return a === b ? a : a + '–' + b;
  }

  /* ---------- database ---------- */
  var db = null, FV = null, DOC = null;
  try {
    var cfg = window.QZ_FIREBASE, fb = window.firebase;
    if (cfg && cfg.projectId && fb) { if (!fb.apps.length) fb.initializeApp(cfg); db = fb.firestore(); FV = fb.firestore.FieldValue; DOC = db.collection('places').doc('_darkroom'); }
  } catch (e) { db = null; }
  function put(o) {
    if (!DOC) { toast('连不上数据库，没存上'); return Promise.reject(new Error('nodb')); }
    return DOC.set(o, { merge: true }).catch(function (e) { toast('没存上，再试一次'); throw e; });
  }
  function toggle(kind, id, on) {
    if (!FV) return Promise.reject(new Error('nodb'));
    var o = {}; o[kind] = {}; o[kind][id] = on ? { by: me, at: Date.now() } : FV.delete();
    return put(o);
  }
  function getFull(id) {
    if (full[id]) return Promise.resolve(full[id]);
    if (!db) return Promise.resolve(frames[id] ? frames[id].thumb : '');
    return db.collection('photos').doc(id).get().then(function (s) { var d = s.exists && s.data(); full[id] = (d && d.data) || (frames[id] && frames[id].thumb) || ''; return full[id]; }, function () { return frames[id] ? frames[id].thumb : ''; });
  }
  function imgFor(id, img) {
    var f = frames[id]; img.src = full[id] || (f && f.thumb) || '';
    if (!full[id]) getFull(id).then(function (src) { if (src && img.isConnected !== false) img.src = src; });
  }

  /* ---------- photos in ---------- */
  function loadImage(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); }; i.src = u; });
  }
  function shrink(img, max, qs, limit) {
    var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    var out = ''; qs.some(function (q) { out = c.toDataURL('image/jpeg', q); return out.length < limit; });
    return { data: out, w: c.width, h: c.height };
  }
  function isoDay(ms) { var d = new Date(ms || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addPhotos(rid, files) {
    if (!needMe()) return;
    if (!db) { toast('连不上数据库，装不了'); return; }
    var room = MAX - framesOf(rid).length;
    var list = Array.prototype.slice.call(files || [], 0, Math.max(0, room));
    if (!list.length) { toast('这卷已经满 ' + MAX + ' 格了'); return; }
    if (files.length > list.length) toast('一卷最多 ' + MAX + ' 格，这次装了 ' + list.length + ' 张');
    uploading[rid] = (uploading[rid] || 0) + list.length; renderRoll();
    var ok = 0;
    list.reduce(function (chain, file) {
      return chain.then(function () {
        return loadImage(file).then(function (img) {
          var big = shrink(img, 1400, [.84, .74, .64, .54, .45], 850000);
          var th = shrink(img, 520, [.72, .6, .5], 110000);
          if (img.close) img.close();
          var id = db.collection('thumbs').doc().id;
          full[id] = big.data;
          return db.collection('photos').doc(id).set({ city: '_film', roll: rid, data: big.data }).then(function () {
            return db.collection('thumbs').doc(id).set({ city: '_film', country: '_film', roll: rid, who: me, at: Date.now(), caption: '', date: isoDay(file.lastModified), thumb: th.data, w: big.w, h: big.h });
          }).then(function () { ok++; });
        }).catch(function () { toast('有一张没装进去（格式打不开或网络断了）'); });
      }).then(function () { uploading[rid]--; renderRoll(); });
    }, Promise.resolve()).then(function () {
      if (ok) { var o = { count: {} }; o.count[rid] = FV.increment(ok); put(o).catch(function () {}); toast('装好了 ' + ok + ' 张，拉出来看看'); }
    });
  }
  function removeFrame(id) {
    var f = frames[id]; if (!f || !db) return;
    Promise.all([db.collection('thumbs').doc(id).delete(), db.collection('photos').doc(id).delete()]).then(function () {
      var o = { count: {} }; o.count[f.roll] = FV.increment(-1);
      ['dev', 'circle', 'heart', 'printed', 'notes'].forEach(function (k) { if (D[k][id]) { o[k] = o[k] || {}; o[k][id] = FV.delete(); } });
      put(o).catch(function () {});
      closeLift(); toast('删掉了');
    }, function () { toast('没删掉，再试一次'); });
  }

  /* ======================================================================
     scenes
     ====================================================================== */
  var scene = null, curRoll = 'r1', sheetRoll = null, tool = 'circle';
  var LABELS = { letter: ['SCENE 01 — 信封', 'THE ENVELOPE'], table: ['SCENE 02 — 胶卷', 'THE ROLLS'], roll: ['SCENE 02 — 胶卷', 'THE ROLLS'], sheet: ['SCENE 03 — 印样', 'CONTACT SHEET'], tray: ['SCENE 04 — 显影盘', 'THE TRAY'] };
  function setHint(t) { var h = $('hint'); if (h.textContent === t) { h.classList.toggle('off', !t); return; } h.classList.add('off'); setTimeout(function () { h.textContent = t || ''; h.classList.toggle('off', !t); }, t ? 220 : 0); }
  function counts() {
    var c = 0, h = 0, p = 0;
    Object.keys(D.circle).forEach(function (k) { if (frames[k]) c++; });
    Object.keys(D.heart).forEach(function (k) { if (frames[k]) h++; });
    Object.keys(D.printed).forEach(function (k) { if (frames[k]) p++; });
    return { circle: c, heart: h, printed: p };
  }
  function hud() {
    var lab = $('scene-lab'), L = LABELS[scene] || ['', ''];
    lab.textContent = L[0]; lab.appendChild(el('span', 'en', ' · ' + L[1]));
    var r = $('scene-count'), c = counts();
    if (scene === 'letter') r.textContent = '01 / 04';
    else if (scene === 'table' || scene === 'roll') r.textContent = ROLLS.length + ' ROLLS · ' + allCount() + ' FRAMES';
    else if (scene === 'sheet') r.textContent = '圈了 ' + c.circle + ' 张 · ♥ ' + c.heart;
    else if (scene === 'tray') { var q = trayQueue().length; r.textContent = c.printed + ' OF ' + (c.printed + q) + ' 晾干'; }
  }
  function go(name, opts) {
    opts = opts || {};
    if (name === 'roll' && opts.roll) curRoll = opts.roll;
    if (name === 'sheet' && opts.roll) sheetRoll = opts.roll;
    var prev = scene; scene = name;
    document.body.setAttribute('data-scene', name);
    ['letter', 'table', 'roll', 'sheet', 'tray'].forEach(function (s) { $('s-' + s).classList.toggle('on', s === name); });
    if (prev !== name) { closeLift(true); closePrint(true); }
    render();
    if (!opts.silent) {
      var h = '#' + (name === 'roll' ? 'roll-' + curRoll : name === 'sheet' && sheetRoll ? 'sheet-' + sheetRoll : name);
      if (location.hash !== h) history[opts.replace ? 'replaceState' : 'pushState']({}, '', h);
    }
  }
  function route() {
    var h = (location.hash || '').slice(1), m;
    if ((m = /^roll-(r[1-4])$/.exec(h))) go('roll', { roll: m[1], silent: true });
    else if ((m = /^sheet(?:-(r[1-4]))?$/.exec(h))) go('sheet', { roll: m[1], silent: true });
    else if (h === 'table' || h === 'tray') go(h, { silent: true });
    else go('letter', { silent: true });
  }
  addEventListener('popstate', route);
  function render() {
    hud();
    if (scene === 'letter') renderLetter();
    else if (scene === 'table') renderTable();
    else if (scene === 'roll') renderRoll();
    else if (scene === 'sheet') renderSheet();
    else if (scene === 'tray') renderTray();
  }

  /* ---------- 01 the letter ---------- */
  var typing = null, opened = false;
  try { opened = sessionStorage.getItem('qzm-dr-open') === '1'; } catch (e) { /* fine */ }
  function letter() {
    var L = D.letter || {};
    return { to: L.to || NAMES.b, body: L.body != null ? L.body : DEFAULT_BODY, sign: L.sign || NAMES.a };
  }
  function letterText() { var L = letter(); return '亲爱的 ' + L.to + '：\n\n' + L.body; }
  function renderTicket() {
    var t = $('ticket'), L = letter(), fs = Object.keys(frames).map(function (k) { return frames[k]; }).sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; });
    var first = fs[0] && fs[0].date ? fs[0].date : isoDay(D.letter && D.letter.at);
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(first) || [], c = counts();
    t.innerHTML = '';
    var h = el('h3'); h.appendChild(document.createTextNode('暗房 ')); h.appendChild(el('small', null, 'No.7')); t.appendChild(h);
    var r1 = el('div', 'row'); r1.append('NAME ', el('i', null, L.to), ' DATE IN ', el('i', null, m[0] ? (+m[2]) + '月' + (+m[3]) + '日' : '今天')); t.appendChild(r1);
    t.appendChild(el('div', 'row', ROLLS.length + ' ROLLS · ' + allCount() + ' EXP · COLOUR'));
    var ch = el('div', 'checks');
    [['DEVELOP 显影', true], ['PRINTS 加印', c.printed > 0], ['MATTE 哑光', false], ['GLOSSY 光面', true]].forEach(function (x) { ch.appendChild(el('span', x[1] ? 'x' : '', x[0])); });
    t.appendChild(ch);
    t.appendChild(el('div', 'love', '小心轻放，with love'));
    var st = el('div', 'stamp', 'PROCESSED'); st.appendChild(el('small', null, '已冲洗 · 暗房七号')); t.appendChild(st);
  }
  function renderLetter() {
    var L = letter();
    $('env-to').textContent = '给 ' + L.to;
    $('l-for').textContent = 'FOR ' + L.to;
    $('l-sign').textContent = '— ' + L.sign;
    renderTicket();
    var sc = $('s-letter');
    sc.classList.toggle('open', opened);
    $('to-table').hidden = false;
    if (!opened) { setHint('点一下，拆开它'); return; }
    setHint('');
    if (typing) return;
    var b = $('l-body');
    if (b.getAttribute('data-done') === letterText()) return;
    b.textContent = letterText(); b.setAttribute('data-done', letterText()); $('l-sign').classList.add('on');
  }
  function typeLetter() {
    var b = $('l-body'), text = letterText(), i = 0;
    b.textContent = ''; $('l-sign').classList.remove('on');
    var caret = el('span', 'caret'), node = document.createTextNode('');
    b.append(node, caret);
    function step() {
      if (!typing) return;
      i++; node.data = text.slice(0, i);
      if (i >= text.length) { finish(); return; }
      var ch = text.charAt(i - 1);
      typing = setTimeout(step, ch === '\n' ? 260 : ch === '，' || ch === '。' ? 180 : 55 + Math.random() * 40);
    }
    function finish() { clearTimeout(typing); typing = null; b.textContent = text; b.setAttribute('data-done', text); $('l-sign').classList.add('on'); }
    typing = setTimeout(step, 900);
    $('letter').onclick = function (e) { if (typing && !e.target.closest('.edit')) finish(); };
  }
  function openEnvelope() {
    if (opened) return;
    opened = true; try { sessionStorage.setItem('qzm-dr-open', '1'); } catch (e) { /* fine */ }
    $('s-letter').classList.add('open'); setHint('');
    typeLetter();
  }
  $('envelope').onclick = openEnvelope;
  $('envelope').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } };
  $('to-table').onclick = function () { if (!opened) { openEnvelope(); return; } go('table'); };
  $('l-edit').onclick = function (e) {
    e.stopPropagation(); if (!needMe()) return;
    var L = letter();
    modal('改一下这封信', [
      { k: 'to', lab: '写给谁', v: L.to, max: 20 },
      { k: 'body', lab: '信（「亲爱的 …：」会自动加在最前面）', v: L.body, area: true, max: 800 },
      { k: 'sign', lab: '署名', v: L.sign, max: 20 }
    ], function (v) {
      return put({ letter: { to: v.to.trim() || NAMES.b, body: v.body.replace(/\s+$/, ''), sign: v.sign.trim() || NAMES.a, by: me, at: Date.now() } }).then(function () {
        if (typing) { clearTimeout(typing); typing = null; }
        $('l-body').removeAttribute('data-done'); toast('信改好了');
      });
    });
  };

  /* ---------- 02 the table ---------- */
  var SPOTS = { wide: [[7, 30, -13], [27, 55, 23], [52, 27, -5], [73, 47, 15]], tall: [[4, 26, -10], [50, 34, 14], [6, 56, 12], [52, 66, -12]] };
  function canBody(r, count) {
    var b = el('span', 'body');
    b.appendChild(el('span', 'nm', r.name));
    b.appendChild(el('span', 'mt', 'ROLL ' + pad(r.n) + ' · ' + r.iso + ' · ' + MAX + ' EXP'));
    b.appendChild(el('span', 'yr', yearSpan(r.id) || (count ? '' : 'EMPTY')));
    return b;
  }
  function renderTable() {
    var box = $('cans'); box.textContent = '';
    var spots = SPOTS[portrait() ? 'tall' : 'wide'];
    ROLLS.forEach(function (base, i) {
      var r = roll(base.id), n = framesOf(r.id).length, s = spots[i];
      var b = el('button', 'can can-lie ' + r.cls); b.type = 'button';
      b.style.left = s[0] + '%'; b.style.top = s[1] + '%'; b.style.setProperty('--rot', s[2] + 'deg');
      b.setAttribute('aria-label', r.name + (r.zh ? '（' + r.zh + '）' : '') + '，' + n + ' 格');
      b.append(el('span', 'knob'), el('span', 'cap l'), canBody(r, n), el('span', 'cap r'));
      var tg = el('span', 'tagn', r.zh || r.name); tg.appendChild(el('small', null, 'ROLL ' + pad(r.n) + ' · ' + n + ' / ' + MAX)); b.appendChild(tg);
      b.onclick = function () { go('roll', { roll: r.id }); };
      box.appendChild(b);
    });
    var s4 = spots[3], pens = el('div', 'pens-deco');
    pens.style.left = 'calc(' + s4[0] + '% + ' + (portrait() ? '20vw' : '9vw') + ')'; pens.style.top = 'calc(' + s4[1] + '% + ' + (portrait() ? '10vh' : '13vh') + ')';
    pens.append(el('i', 'pen-d a'), el('i', 'pen-d b'));
    box.appendChild(pens);
    $('to-sheet').hidden = !allCount();
    setHint(allCount() ? '挑一卷' : '挑一卷，把照片装进去');
  }
  $('to-sheet').onclick = function () { go('sheet'); };

  /* ---------- 02b one roll ---------- */
  var pull = {}, isFull = {}, dragMoved = false;
  function renderRoll() {
    if (scene !== 'roll') return;
    var r = roll(curRoll), fs = framesOf(r.id), row = $('roll-row');
    var oldClip = row.querySelector('.strip-clip'), keep = oldClip ? oldClip.scrollLeft : 0;
    row.textContent = '';
    var can = el('div', 'can can-up ' + r.cls); can.setAttribute('role', 'button'); can.tabIndex = 0; can.setAttribute('aria-label', '把 ' + r.name + ' 整卷拉出来');
    var body = el('div', 'body'); body.append(el('span', 'nm', r.name), el('span', 'mt', 'ROLL ' + pad(r.n) + ' · ' + r.iso + ' · ' + MAX + ' EXP'));
    can.append(el('div', 'spindle'), el('div', 'lid'), body, el('div', 'foot'), el('div', 'slot'));
    can.onclick = function () { pullAll(); };
    var clip = el('div', 'strip-clip'), strip = el('div', 'strip');
    strip.appendChild(el('div', 'leader'));
    var tag = (r.name || '').toUpperCase() + ' ' + r.iso;
    for (var i = fs.length - 1; i >= 0; i--) strip.appendChild(frameTile(fs[i], i + 1, tag, r));
    for (var u = 0; u < (uploading[r.id] || 0); u++) { var ld = el('div', 'frame loading'); ld.appendChild(el('div', 'pic')); strip.appendChild(ld); }
    if (!fs.length && !uploading[r.id]) { var em = el('div', 'frame empty'); var ep = el('div', 'pic'); ep.appendChild(el('span', null, '这卷还空着')); em.appendChild(ep); strip.appendChild(em); }
    if (fs.length < MAX) {
      var ad = el('button', 'frame adder'); ad.type = 'button';
      var ap = el('div', 'pic'); ap.appendChild(el('span', null, '+ 装照片\n' + fs.length + ' / ' + MAX)); ap.firstChild.style.whiteSpace = 'pre-line';
      ad.appendChild(ap); ad.onclick = function (e) { if (dragMoved) { e.preventDefault(); return; } pickPhotos(); };
      strip.appendChild(ad);
    }
    clip.appendChild(strip);
    row.append(can, clip);
    if (isFull[r.id]) { clip.classList.add('full'); clip.scrollLeft = keep; }
    else { clip.style.width = Math.max(70, pull[r.id] || 70) + 'px'; }
    wirePull(clip, strip);
    var tools = $('roll-tools'); tools.textContent = '';
    var add = el('button', 'tool' + (fs.length ? '' : ' main'), '+ 装照片'); add.type = 'button'; add.onclick = pickPhotos;
    var nm = el('button', 'tool', '改名字'); nm.type = 'button'; nm.onclick = renameRoll;
    var sh = el('button', 'tool', '看印样'); sh.type = 'button'; sh.onclick = function () { go('sheet', { roll: r.id }); };
    tools.append(add, nm); if (fs.length) tools.appendChild(sh);
    if (!liftId) setHint(!fs.length ? '这卷还空着，先装几张照片进去' : isFull[r.id] ? '点一格，举到灯下显影' : '往右拉出来，点一格让它显影');
  }
  function frameTile(f, n, tag, r) {
    var b = el('button', 'frame' + (D.dev[f.id] ? ' dev' : '')); b.type = 'button';
    b.setAttribute('aria-label', '第 ' + n + ' 格' + (f.caption ? '：' + f.caption : ''));
    b.appendChild(el('span', 'e1', '• ' + pad(n) + '  DARKROOM SEVEN · ' + r.iso));
    var p = el('div', 'pic'), img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = f.thumb || ''; p.appendChild(img); b.appendChild(p);
    b.appendChild(el('span', 'e2', tag + ' · ' + n + ' · ' + n + 'A'));
    b.onclick = function (e) { if (dragMoved) { e.preventDefault(); return; } openLift(f.id); };
    return b;
  }
  function wirePull(clip, strip) {
    var rid = curRoll;
    if (isFull[rid]) return;
    function avail() { return Math.max(120, window.innerWidth - clip.getBoundingClientRect().left); }
    function settle() {
      var need = Math.min(strip.scrollWidth, avail());
      if ((pull[rid] || 0) >= need - 4) { isFull[rid] = true; clip.classList.add('full'); clip.style.width = ''; setHint('点一格，举到灯下显影'); }
    }
    var x0 = 0, p0 = 0, down = false;
    clip.onpointerdown = function (e) { down = true; dragMoved = false; x0 = e.clientX; p0 = pull[rid] || 70; clip.classList.add('dragging'); };
    clip.onpointermove = function (e) {
      if (!down) return;
      var dx = e.clientX - x0; if (Math.abs(dx) > 6) { dragMoved = true; if (clip.setPointerCapture && e.pointerId != null) try { clip.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } }
      pull[rid] = Math.max(70, Math.min(strip.scrollWidth, p0 + dx * 1.15));
      clip.style.width = pull[rid] + 'px';
    };
    function up() { if (!down) return; down = false; clip.classList.remove('dragging'); settle(); setTimeout(function () { dragMoved = false; }, 30); }
    clip.onpointerup = up; clip.onpointercancel = up; clip.onlostpointercapture = up;
    clip.onwheel = function (e) {
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!d) return;
      e.preventDefault(); pull[rid] = Math.max(70, Math.min(strip.scrollWidth, (pull[rid] || 70) + d)); clip.style.width = pull[rid] + 'px'; settle();
    };
  }
  function pullAll() {
    var clip = $('roll-row').querySelector('.strip-clip'), strip = clip && clip.querySelector('.strip'); if (!clip || isFull[curRoll]) return;
    var need = Math.min(strip.scrollWidth, window.innerWidth - clip.getBoundingClientRect().left);
    clip.style.transition = 'width 1.1s cubic-bezier(.3, .7, .2, 1)'; clip.style.width = need + 'px';
    setTimeout(function () { pull[curRoll] = need; isFull[curRoll] = true; clip.style.transition = ''; clip.classList.add('full'); clip.style.width = ''; setHint('点一格，举到灯下显影'); }, 1150);
  }
  function pickPhotos() { if (!needMe()) return; $('up').value = ''; $('up').click(); }
  $('up').onchange = function () { addPhotos(curRoll, $('up').files); };
  $('roll-back').onclick = function () { go('table'); };
  function renameRoll() {
    if (!needMe()) return;
    var r = roll(curRoll);
    modal('给这卷起名字', [
      { k: 'name', lab: '罐子上的名字', v: r.name, max: 24 },
      { k: 'zh', lab: '中文小名（可不填）', v: r.zh, max: 12 },
      { k: 'iso', lab: 'ISO（只是好看）', v: String(r.iso), max: 4 }
    ], function (v) {
      var o = { rolls: {} }; o.rolls[curRoll] = { name: v.name.trim() || roll(curRoll).name, zh: v.zh.trim(), iso: parseInt(v.iso, 10) || r.iso };
      return put(o).then(function () { toast('改好了'); });
    });
  }

  /* a frame held up to the light */
  var liftId = null, capOpen = false, delArm = 0;
  function openLift(id) {
    var f = frames[id]; if (!f) return;
    liftId = id; capOpen = false;
    drawLift(true);
    var L = $('lift'); L.classList.add('on');
    setTimeout(function () { L.classList.add('developed'); }, 90);
    if (!D.dev[id] && me) { var o = { dev: {} }; o.dev[id] = { by: me, at: Date.now() }; put(o).catch(function () {}); }
    setHint('再点一下，放回去');
  }
  function drawLift(fresh) {
    var f = frames[liftId], L = $('lift'); if (!f) { closeLift(); return; }
    var r = roll(f.roll), n = numberOf(f);
    var key = [f.id, n, f.caption, f.date, r.name, r.iso, capOpen, delArm].join('|');
    if (!fresh && L.getAttribute('data-key') === key) return;
    L.setAttribute('data-key', key);
    L.textContent = '';
    var meta = el('div', 'meta');
    meta.appendChild(el('div', 'd', (md(f.date) || '—') + ' · FRAME ' + pad(n)));
    meta.appendChild(el('div', 'c' + (f.caption ? '' : ' none'), f.caption || '还没写一句'));
    var big = el('div', 'big');
    big.appendChild(el('span', 'e1', '• ' + pad(n) + '  DARKROOM SEVEN · ' + r.iso));
    var p = el('div', 'pic'), img = el('img'); img.alt = f.caption || ''; imgFor(f.id, img); p.appendChild(img); big.appendChild(p);
    big.appendChild(el('span', 'e2', (r.name || '').toUpperCase() + ' ' + r.iso + ' · ' + n + ' · ' + n + 'A'));
    L.append(meta, big);
    if (capOpen) L.appendChild(capForm(f));
    else {
      var acts = el('div', 'acts');
      var w = el('button', 'tool', '写一句'); w.type = 'button'; w.onclick = function (e) { e.stopPropagation(); if (!needMe()) return; capOpen = true; drawLift(); };
      var x = el('button', 'tool', delArm && Date.now() - delArm < 4000 ? '再点一次就删掉' : '从胶卷里拿掉'); x.type = 'button';
      x.onclick = function (e) { e.stopPropagation(); if (!needMe()) return; if (!delArm || Date.now() - delArm > 4000) { delArm = Date.now(); drawLift(); return; } delArm = 0; removeFrame(f.id); };
      acts.append(w, x); L.appendChild(acts);
    }
  }
  function capForm(f) {
    var fm = el('form', 'capform'); fm.autocomplete = 'off';
    var c = el('input'); c.maxLength = 40; c.placeholder = '写一句，比如：一眼望不到头'; c.value = f.caption || ''; c.setAttribute('aria-label', '这一格的一句话');
    var d = el('input'); d.type = 'date'; d.value = f.date || ''; d.setAttribute('aria-label', '拍的日子');
    var r1 = el('div', 'r'); r1.append(c);
    var r2 = el('div', 'r'); var no = el('button', 'tool', '算了'); no.type = 'button'; var ok = el('button', 'tool main', '存好'); ok.type = 'submit';
    r2.append(d, no, ok);
    fm.append(r1, r2);
    fm.onclick = function (e) { e.stopPropagation(); };
    no.onclick = function () { capOpen = false; drawLift(); };
    fm.onsubmit = function (e) {
      e.preventDefault(); if (!db) return;
      db.collection('thumbs').doc(f.id).set({ caption: c.value.trim(), date: d.value || f.date || '' }, { merge: true }).then(function () { capOpen = false; toast('存好了'); }, function () { toast('没存上，再试一次'); });
    };
    setTimeout(function () { c.focus(); }, 50);
    return fm;
  }
  function closeLift(quiet) {
    var L = $('lift'); if (!liftId && !L.classList.contains('on')) return;
    liftId = null; capOpen = false; delArm = 0;
    L.classList.remove('on', 'developed'); L.removeAttribute('data-key');
    if (!quiet) renderRoll();
  }
  $('lift').onclick = function (e) { if (e.target.closest('.acts, .capform')) return; closeLift(); };

  /* ---------- 03 the contact sheet ---------- */
  function rollWithFrames() { var r = ROLLS.filter(function (x) { return framesOf(x.id).length; })[0]; return r ? r.id : 'r1'; }
  function roughCircle(seed) {
    var R = rnd(seed), pts = [], turns = 1.12 + R() * .12, n = 46, start = R() * 6.28, cx = 64 + (R() - .5) * 3, cy = 66 + (R() - .5) * 3;
    var a1 = R() * 6.28, a2 = R() * 6.28;
    for (var i = 0; i <= n; i++) {
      var t = start + (i / n) * turns * 6.283, wob = 1 + .045 * Math.sin(t * 2 + a1) + .03 * Math.sin(t * 3 + a2) + (i / n) * .05;
      pts.push([cx + Math.cos(t) * 57 * wob, cy + Math.sin(t) * 59 * wob]);
    }
    return pathOf(pts);
  }
  function roughHeart(seed) {
    var R = rnd(seed + 7), s = .9 + R() * .25, ox = 100 + R() * 6, oy = 14 + R() * 6, pts = [];
    for (var i = 0; i <= 40; i++) {
      var t = (i / 40) * Math.PI * 2;
      var x = 16 * Math.pow(Math.sin(t), 3), y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([ox + x * s * .9 + (R() - .5) * .8, oy + y * s * .9 + (R() - .5) * .8]);
    }
    return pathOf(pts);
  }
  function pathOf(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1), len = 0;
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      d += ' Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
      len += Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
    return { d: d, len: Math.ceil(len) + 4 };
  }
  var fresh = {};
  function markSvg(f) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mk'); svg.setAttribute('viewBox', '0 0 128 132'); svg.setAttribute('aria-hidden', 'true');
    function add(kind, shape) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', shape.d); p.setAttribute('class', kind + (fresh[f.id + kind] ? ' draw' : ''));
      p.style.setProperty('--len', shape.len);
      svg.appendChild(p);
    }
    if (D.circle[f.id]) add('ci', roughCircle(hash(f.id)));
    if (D.heart[f.id]) add('he', roughHeart(hash(f.id)));
    fresh = {};
    return svg;
  }
  function renderSheet() {
    if (!sheetRoll || !framesOf(sheetRoll).length) sheetRoll = framesOf(curRoll).length ? curRoll : rollWithFrames();
    var chips = $('chips'); chips.textContent = '';
    ROLLS.forEach(function (base) {
      var r = roll(base.id), n = framesOf(r.id).length;
      var b = el('button', r.cls); b.type = 'button'; b.setAttribute('aria-pressed', String(r.id === sheetRoll));
      b.appendChild(el('i')); b.appendChild(document.createTextNode(r.name + ' · ' + n));
      b.onclick = function () { sheetRoll = r.id; history.replaceState({}, '', '#sheet-' + r.id); renderSheet(); };
      chips.appendChild(b);
    });
    var r = roll(sheetRoll), fs = framesOf(sheetRoll), paper = $('paper'), keep = paper.scrollTop;
    paper.textContent = '';
    var ph = el('div', 'ph'); ph.append(el('span', null, r.name + ' · ISO ' + r.iso + ' · CONTACT SHEET 印样'), el('span', null, 'ROLL ' + pad(r.n))); paper.appendChild(ph);
    if (!fs.length) {
      var em = el('div', 'empty', '这卷还没有照片');
      var b = el('button', 'tool main', '去装照片'); b.type = 'button'; b.style.marginTop = '14px'; b.onclick = function () { go('roll', { roll: sheetRoll }); };
      em.appendChild(el('br')); em.appendChild(b); paper.appendChild(em);
    } else {
      var per = portrait() ? 3 : 4, strip = null;
      fs.forEach(function (f, i) {
        if (i % per === 0) { strip = el('div', 'cs-strip'); paper.appendChild(strip); }
        var c = el('button', 'csf' + (D.printed[f.id] ? ' printed' : '')); c.type = 'button';
        c.setAttribute('aria-label', '第 ' + (i + 1) + ' 格' + (D.circle[f.id] ? '，圈了' : '') + (D.heart[f.id] ? '，画了爱心' : ''));
        var p = el('div', 'pic'), img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = f.thumb || ''; p.appendChild(img); c.appendChild(p);
        c.appendChild(el('span', 'n', '· ' + (i + 1) + '   ' + md(f.date)));
        c.appendChild(markSvg(f));
        c.onclick = function () { mark(f.id); };
        strip.appendChild(c);
      });
    }
    paper.scrollTop = keep;
    var pens = $('pens'); pens.textContent = '';
    [['circle', 'red', '圈'], ['heart', 'pink', '心'], ['erase', 'pencil', '擦']].forEach(function (p) {
      var b = el('button', 'pen ' + p[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(tool === p[0])); b.setAttribute('aria-label', { circle: '红笔：圈出想洗的', heart: '粉笔：画爱心', erase: '铅笔：擦掉' }[p[0]]);
      b.appendChild(el('span', 'lb', p[2]));
      b.onclick = function () { tool = p[0]; renderSheet(); setHint({ circle: '圈出想洗的', heart: '画个爱心，只是说你很喜欢', erase: '点一下，擦掉圈和爱心' }[tool]); };
      pens.appendChild(b);
    });
    var c = counts();
    $('to-tray').hidden = !(c.circle || c.printed);
    if (!$('hint').textContent || scene === 'sheet') setHint(fs.length ? '圈出想洗的。画个爱心，只是说你很喜欢。' : '');
    hud();
  }
  function mark(id) {
    if (!needMe()) return;
    var p;
    if (tool === 'circle') { var on = !D.circle[id]; if (on) fresh[id + 'ci'] = 1; D.circle[id] = on ? { by: me, at: Date.now() } : undefined; if (!on) delete D.circle[id]; p = toggle('circle', id, on); }
    else if (tool === 'heart') { var h = !D.heart[id]; if (h) fresh[id + 'he'] = 1; if (h) D.heart[id] = { by: me, at: Date.now() }; else delete D.heart[id]; p = toggle('heart', id, h); }
    else {
      if (!D.circle[id] && !D.heart[id]) return;
      delete D.circle[id]; delete D.heart[id];
      var o = { circle: {}, heart: {} }; o.circle[id] = FV.delete(); o.heart[id] = FV.delete(); p = put(o);
    }
    renderSheet();
    if (p) p.catch(function () {});
  }
  $('sheet-back').onclick = function () { go('table'); };
  $('to-tray').onclick = function () { go('tray'); };

  /* ---------- 04 the tray ---------- */
  var trayState = 'idle', trayId = null, trayTimer = 0;
  function trayQueue() {
    var order = {}; ROLLS.forEach(function (r, i) { framesOf(r.id).forEach(function (f, j) { order[f.id] = i * 100 + j; }); });
    return Object.keys(D.circle).filter(function (k) { return frames[k] && !D.printed[k] && k !== trayId; }).sort(function (a, b) { return order[a] - order[b]; });
  }
  function printedList() { return Object.keys(D.printed).filter(function (k) { return frames[k]; }).sort(function (a, b) { return (D.printed[a].at || 0) - (D.printed[b].at || 0); }); }
  function renderHang(freshId) {
    var box = $('hang'), keep = box.scrollLeft; box.textContent = '';
    printedList().forEach(function (id) {
      var h = hash(id), p = el('button', 'print' + (id === freshId ? ' fresh' : '')); p.type = 'button';
      p.style.setProperty('--tilt', ((h % 9) - 4) + 'deg'); p.style.setProperty('--delay', -(h % 6) + 's');
      p.setAttribute('aria-label', '晾着的照片' + (frames[id].caption ? '：' + frames[id].caption : ''));
      var img = el('img'); img.alt = ''; img.src = frames[id].thumb || ''; p.append(el('i', 'pin'), img);
      p.onclick = function () { openPrint(id); };
      box.appendChild(p);
    });
    box.scrollLeft = freshId ? box.scrollWidth : keep;
  }
  function renderTray(freshId) {
    renderHang(freshId);
    var q = trayQueue(), c = counts();
    $('stack-ct').textContent = '还剩: ' + q.length;
    $('stack').classList.toggle('empty', !q.length || trayState !== 'idle');
    $('to-letter').hidden = !(c.printed && !q.length && trayState === 'idle');
    $('tongs').classList.toggle('ready', trayState === 'ready');
    hud();
    if (pviewId) return;
    if (trayState === 'dev') setHint('等它慢慢出来……');
    else if (trayState === 'ready') setHint('现在用夹子，把它夹起来挂好');
    else if (trayState === 'lifting') setHint('');
    else if (q.length) setHint(c.printed ? '点相纸，洗下一张' : '点一下相纸，开始显影');
    else if (c.printed) setHint('都晾好了。点一张看看');
    else setHint('先去印样，圈几张想洗的');
  }
  function startPrint() {
    if (trayState !== 'idle') return;
    var q = trayQueue(); if (!q.length) { if (!counts().printed) toast('先去印样圈几张'); return; }
    if (!needMe()) return;
    trayId = q[0]; trayState = 'dev';
    var liq = $('liquid'), old = liq.querySelector('.inpaper'); if (old) old.remove();
    var pp = el('div', 'inpaper drop'), img = el('img'); img.alt = ''; imgFor(trayId, img); pp.appendChild(img);
    pp.onclick = liftPrint;
    liq.appendChild(pp);
    var tray = $('tray'); tray.classList.remove('wet'); void tray.offsetWidth; tray.classList.add('wet');
    renderTray();
    clearTimeout(trayTimer);
    trayTimer = setTimeout(function () { pp.classList.remove('drop'); pp.classList.add('dev'); trayTimer = setTimeout(function () { trayState = 'ready'; renderTray(); }, 4300); }, 800);
  }
  function liftPrint() {
    if (trayState !== 'ready' || !trayId) return;
    trayState = 'lifting';
    var id = trayId, pp = $('liquid').querySelector('.inpaper');
    if (pp) pp.classList.add('up');
    renderTray();
    var o = { printed: {} }; o.printed[id] = { by: me, at: Date.now() };
    D.printed[id] = o.printed[id];
    put(o).catch(function () { delete D.printed[id]; });
    setTimeout(function () {
      if (pp) pp.remove();
      trayId = null; trayState = 'idle';
      $('tray').classList.remove('wet');
      renderTray(id);
    }, 820);
  }
  $('stack').onclick = startPrint;
  $('stack').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startPrint(); } };
  $('tongs').onclick = liftPrint;
  $('tongs').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); liftPrint(); } };
  $('tray-back').onclick = function () { go('sheet'); };
  $('to-letter').onclick = function () { go('letter'); };

  /* a print taken down to look at */
  var pviewId = null, noteEdit = false;
  function openPrint(id) { pviewId = id; noteEdit = false; drawPrint(); $('pview').classList.add('on'); setHint('再点一下，挂回去'); }
  function drawPrint() {
    var f = frames[pviewId], V = $('pview'); if (!f) { closePrint(); return; }
    V.textContent = '';
    var bp = el('div', 'bigprint'), img = el('img'); img.alt = f.caption || ''; imgFor(f.id, img); bp.append(el('i', 'pin'), img);
    var note = el('div', 'note'), N = D.notes[f.id];
    note.appendChild(el('div', 'nd', 'BACK OF THE PRINT · 背面'));
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f.date || '');
    note.appendChild(el('div', 'ndate', m ? m[2] + '/' + m[3] : '—'));
    if (noteEdit) {
      var ta = el('textarea'); ta.maxLength = 300; ta.value = N ? N.text : ''; ta.placeholder = '写在照片背面的话'; ta.setAttribute('aria-label', '照片背面的话');
      var acts = el('div', 'nacts'), no = el('button', null, '算了'), ok = el('button', 'main', '写好了'); no.type = ok.type = 'button';
      no.onclick = function (e) { e.stopPropagation(); noteEdit = false; drawPrint(); };
      ok.onclick = function (e) {
        e.stopPropagation(); var t = ta.value.trim(), o = { notes: {} };
        o.notes[f.id] = t ? { text: t, by: me, at: Date.now() } : FV.delete();
        put(o).then(function () { noteEdit = false; if (t) D.notes[f.id] = o.notes[f.id]; else delete D.notes[f.id]; drawPrint(); }, function () {});
      };
      acts.append(no, ok); note.append(ta, acts);
      setTimeout(function () { ta.focus(); }, 40);
    } else {
      note.appendChild(el('div', 'nt' + (N ? '' : ' none'), N ? N.text : (f.caption ? f.caption + '\n\n' : '') + '还没写，点这里写几句'));
      if (N && NAMES[N.by]) note.appendChild(el('div', 'nby', '— ' + NAMES[N.by]));
      var down = el('button', null, '取下来'); down.type = 'button';
      down.style.cssText = 'position:absolute;left:14px;bottom:8px;font:500 9px/1 var(--mono);letter-spacing:.12em;color:rgba(40,30,25,.4);padding:4px 0';
      down.onclick = function (e) {
        e.stopPropagation(); if (!needMe()) return;
        var id = f.id, o = { printed: {} }; o.printed[id] = FV.delete(); delete D.printed[id];
        put(o).catch(function () {}); closePrint(); toast('取下来了，可以再洗一次');
      };
      note.appendChild(down);
    }
    note.onclick = function (e) { e.stopPropagation(); if (noteEdit) return; if (!needMe()) return; noteEdit = true; drawPrint(); };
    V.append(bp, note);
  }
  function closePrint(quiet) {
    if (!pviewId && !$('pview').classList.contains('on')) return;
    pviewId = null; noteEdit = false; $('pview').classList.remove('on');
    if (!quiet) renderTray();
  }
  $('pview').onclick = function (e) { if (e.target.closest('.note')) return; closePrint(); };

  /* ---------- a small form in a box ---------- */
  function modal(title, fields, onSave) {
    var M = $('modal'); M.textContent = ''; M.hidden = false;
    var f = el('form'); f.autocomplete = 'off';
    f.appendChild(el('h2', null, title));
    var inputs = {};
    fields.forEach(function (x) {
      var lab = el('label'); lab.appendChild(document.createTextNode(x.lab));
      var i = x.area ? el('textarea') : el('input'); i.value = x.v || ''; if (x.max) i.maxLength = x.max;
      lab.appendChild(i); f.appendChild(lab); inputs[x.k] = i;
    });
    var r = el('div', 'r'), no = el('button', 'tool', '算了'), ok = el('button', 'tool main', '存好'); no.type = 'button'; ok.type = 'submit';
    r.append(no, ok); f.appendChild(r);
    function close() { M.hidden = true; M.textContent = ''; }
    no.onclick = close;
    M.onclick = function (e) { if (e.target === M) close(); };
    f.onsubmit = function (e) {
      e.preventDefault(); var v = {}; Object.keys(inputs).forEach(function (k) { v[k] = inputs[k].value; });
      ok.disabled = true;
      Promise.resolve(onSave(v)).then(close, function () { ok.disabled = false; });
    };
    M.appendChild(f);
    setTimeout(function () { var first = f.querySelector('input, textarea'); if (first) first.focus(); }, 40);
  }
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('modal').hidden) { $('modal').hidden = true; return; }
    if (liftId) closeLift(); else if (pviewId) closePrint();
  });

  /* ---------- start ---------- */
  renderWho();
  route();
  var resizeT = 0;
  addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(function () { if (scene === 'table' || scene === 'sheet') render(); }, 200); });
  if (!db) banner('连不上同步数据库，现在只能看看。');
  else {
    db.collection('places').doc('_people').onSnapshot(function (d) {
      var p = d.exists ? d.data() : null;
      if (p) { NAMES = { a: p.a || 'Logan', b: p.b || '茄子萌' }; renderWho(); if (scene === 'letter' && !typing) renderLetter(); }
    }, function () {});
    DOC.onSnapshot(function (d) {
      adopt((d.exists && d.data()) || {});
      try { localStorage.setItem('qzm-dr', JSON.stringify(D)); } catch (e) { /* fine */ }
      banner(null);
      refresh();
    }, function () { banner('同步断开了，刷新一下试试。'); });
    db.collection('thumbs').where('city', '==', '_film').onSnapshot(function (snap) {
      var next = {};
      snap.forEach(function (doc) { var x = doc.data() || {}; x.id = doc.id; next[doc.id] = x; });
      frames = next;
      refresh();
    }, function () { banner('照片读不出来，刷新一下试试。'); });
  }
  function refresh() {
    if (scene === 'letter') { if (!typing) renderLetter(); else renderTicket(); hud(); }
    else if (scene === 'roll') { renderRoll(); if (liftId && !capOpen) drawLift(); hud(); }
    else if (scene === 'tray') { if (trayState === 'idle' || trayState === 'dev' || trayState === 'ready') renderTray(); if (pviewId && !noteEdit) drawPrint(); }
    else render();
  }
})();
