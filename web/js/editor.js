'use strict';
// Редактор скинов: виды тела, кисть 1–4 пикселя, ластик, заливка, пипетка, палитра всех цветов, 3D-просмотр.
(function () {
  const ED = MC.editor = {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const I = MC.icon, E = MC.esc, SK = MC.skins;
  const SWATCH = ['#000000', '#ffffff', '#7f7f7f', '#3b2414', '#8a5a2b', '#e8b892', '#f4cfb2', '#c99872', '#d62828', '#ff7a1a', '#ffd21f', '#7cff5a', '#2a9d4a', '#2ad1ff', '#2f5fd8', '#7a3fe4', '#ff4fa8', '#f2a3a8'];
  const VIEWS = [['front', 'Спереди'], ['back', 'Сзади'], ['left', 'Слева'], ['right', 'Справа'], ['top', 'Сверху']];
  const ZOOMS = [['all', 'Всё'], ['head', 'Голова'], ['body', 'Тело'], ['legs', 'Ноги']];

  ED.open = function (o) {
    const skin = o.canvas, cx = skin.getContext('2d');
    let view = 'front', zoom = 'all', over = false, tool = 'brush', size = 1, color = MC.store.get('edColor', '#7a3fe4');
    let recent = MC.store.get('edRecent', []);
    const undo = [], redo = [];
    let raf = 0, yaw = -0.5, dragYaw = null;
    const el = MC.app.page(
      '<div class="ed-top"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><div class="ed-title">РЕДАКТОР СКИНА</div><button class="ibtn ok" aria-label="Сохранить">' + I('save', 24) + '</button></div>' +
      '<div class="ed-chips views">' + VIEWS.map(([k, n]) => '<button class="tchip' + (k === view ? ' on' : '') + '" data-v="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<div class="ed-chips zooms">' + ZOOMS.map(([k, n]) => '<button class="tchip sm' + (k === zoom ? ' on' : '') + '" data-z="' + k + '">' + n + '</button>').join('') + '<span class="ed-sp"></span><button class="tchip sm layer">' + I('layers', 16) + '<span>Тело</span></button></div>' +
      '<div class="ed-stage"><canvas class="ed-cv"></canvas><canvas class="ed-3d"></canvas></div>' +
      '<div class="ed-tools">' + [['brush', 'brush', 'Кисть'], ['eraser', 'eraser', 'Ластик'], ['fill', 'fill', 'Заливка'], ['picker', 'picker', 'Пипетка']].map(([k, ic, n]) => '<button class="etool' + (k === tool ? ' on' : '') + '" data-t="' + k + '">' + I(ic, 22) + '<span>' + n + '</span></button>').join('') + '<button class="etool" data-t="undo">' + I('undo', 22) + '<span>Назад</span></button><button class="etool" data-t="redo">' + I('redo', 22) + '<span>Вперёд</span></button></div>' +
      '<div class="ed-sizes"><span class="lbl">Кисть</span>' + [1, 2, 3, 4].map(n => '<button class="esz' + (n === size ? ' on' : '') + '" data-s="' + n + '"><i style="width:' + (4 + n * 4) + 'px;height:' + (4 + n * 4) + 'px"></i><b>' + n + ' px</b></button>').join('') + '</div>' +
      '<div class="ed-colors"><button class="ecur" aria-label="Цвет"></button><div class="eswatches">' + SWATCH.map(c => '<button class="esw" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div><button class="epal">' + I('palette', 22) + '<span>Палитра</span></button></div>' +
      '<div class="ed-save"><input class="ename" maxlength="30" value="' + E(o.name || 'Мой скин') + '" placeholder="Название скина"><button class="btn grad esave">' + I('save', 20) + ' СОХРАНИТЬ</button></div>',
      'editor', () => { cancelAnimationFrame(raf); window.removeEventListener('resize', layout); });
    const cv = $('.ed-cv', el), c = cv.getContext('2d'), p3 = $('.ed-3d', el);
    let cell = 10, crop = { x: 0, y: 0, w: 16, h: 32 };

    function rects(v, ov) { return SK.viewRects(v, ov); }
    function cropFor() {
      const V = SK.VIEWS[view];
      if (view === 'top') return { x: 0, y: 0, w: 8, h: 8 };
      const side = V.w === 8;
      if (zoom === 'head') return side ? { x: 0, y: 0, w: 8, h: 8 } : { x: 4, y: 0, w: 8, h: 8 };
      if (zoom === 'body') return { x: 0, y: 8, w: V.w, h: 12 };
      if (zoom === 'legs') return side ? { x: 2, y: 20, w: 4, h: 12 } : { x: 4, y: 20, w: 8, h: 12 };
      return { x: 0, y: 0, w: V.w, h: V.h };
    }
    function layout() {
      crop = cropFor();
      const stage = $('.ed-stage', el), availW = Math.min(window.innerWidth, 560) - 32 - 8;
      const availH = Math.max(200, window.innerHeight * 0.42);
      cell = Math.max(4, Math.floor(Math.min(availW / crop.w, availH / crop.h)));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.style.width = crop.w * cell + 'px'; cv.style.height = crop.h * cell + 'px';
      cv.width = Math.round(crop.w * cell * dpr); cv.height = Math.round(crop.h * cell * dpr); cv._dpr = dpr;
      stage.style.height = Math.max(crop.h * cell, 160) + 'px';
      const pw = 86, ph = 140; p3.style.width = pw + 'px'; p3.style.height = ph + 'px'; p3.width = pw * dpr; p3.height = ph * dpr;
      draw();
    }
    function draw() {
      const d = cv._dpr || 1, k = cell * d; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
      const R = rects(view, false), RO = rects(view, true);
      for (const r of R) {
        const x = (r.x - crop.x) * k, y = (r.y - crop.y) * k;
        for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) { c.fillStyle = (i + j) % 2 ? '#3a3446' : '#2e2938'; c.fillRect(x + i * k, y + j * k, k, k); }
      }
      c.globalAlpha = over ? 0.35 : 1;
      for (const r of R) c.drawImage(skin, r.u, r.v, r.w, r.h, (r.x - crop.x) * k, (r.y - crop.y) * k, r.w * k, r.h * k);
      c.globalAlpha = 1;
      for (const r of RO) c.drawImage(skin, r.u, r.v, r.w, r.h, (r.x - crop.x) * k, (r.y - crop.y) * k, r.w * k, r.h * k);
      if (!over) { c.globalAlpha = 0; }
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1;
      c.beginPath(); for (let i = 0; i <= crop.w; i++) { c.moveTo(i * k + 0.5, 0); c.lineTo(i * k + 0.5, crop.h * k); } for (let j = 0; j <= crop.h; j++) { c.moveTo(0, j * k + 0.5); c.lineTo(crop.w * k, j * k + 0.5); } c.stroke();
      c.strokeStyle = 'rgba(190,140,255,.75)'; c.lineWidth = Math.max(1.5, d * 1.5);
      for (const r of R) c.strokeRect((r.x - crop.x) * k, (r.y - crop.y) * k, r.w * k, r.h * k);
    }
    function loop3d(t) {
      if (dragYaw == null) yaw += 0.012;
      SK.render3d(p3, skin, yaw, { pad: p3.width * 0.06 });
      raf = requestAnimationFrame(loop3d);
    }
    // пиксель холста → пиксель скина
    function texel(vx, vy) {
      for (const r of rects(view, over)) if (vx >= r.x && vy >= r.y && vx < r.x + r.w && vy < r.y + r.h) return [r.u + vx - r.x, r.v + vy - r.y];
      return null;
    }
    function viewPos(e) { const b = cv.getBoundingClientRect(); return [Math.floor((e.clientX - b.left) / cell) + crop.x, Math.floor((e.clientY - b.top) / cell) + crop.y]; }
    const img = () => cx.getImageData(0, 0, 64, 64);
    function snapshot() { undo.push(img()); if (undo.length > 40) undo.shift(); redo.length = 0; }
    function changed() { skin._ver = (skin._ver || 0) + 1; draw(); }
    function paint(vx, vy) {
      const off = -Math.floor((size - 1) / 2), rgb = MC.hex(color);
      const id = img(), dd = id.data; let any = false;
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        const t = texel(vx + off + i, vy + off + j); if (!t) continue; const q = (t[1] * 64 + t[0]) * 4;
        if (tool === 'eraser') dd[q + 3] = 0; else { dd[q] = rgb[0]; dd[q + 1] = rgb[1]; dd[q + 2] = rgb[2]; dd[q + 3] = 255; }
        any = true;
      }
      if (any) { cx.putImageData(id, 0, 0); changed(); }
    }
    function flood(vx, vy) {
      const s = texel(vx, vy); if (!s) return;
      const id = img(), dd = id.data, q0 = (s[1] * 64 + s[0]) * 4, from = [dd[q0], dd[q0 + 1], dd[q0 + 2], dd[q0 + 3]], rgb = MC.hex(color);
      if (from[3] === 255 && from[0] === rgb[0] && from[1] === rgb[1] && from[2] === rgb[2]) return;
      const seen = new Set(), st = [[vx, vy]];
      while (st.length) {
        const [x, y] = st.pop(), key = x + ',' + y; if (seen.has(key)) continue; seen.add(key);
        const t = texel(x, y); if (!t) continue; const q = (t[1] * 64 + t[0]) * 4;
        if (dd[q] !== from[0] || dd[q + 1] !== from[1] || dd[q + 2] !== from[2] || dd[q + 3] !== from[3]) continue;
        dd[q] = rgb[0]; dd[q + 1] = rgb[1]; dd[q + 2] = rgb[2]; dd[q + 3] = 255;
        st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      cx.putImageData(id, 0, 0); changed();
    }
    function pick(vx, vy) {
      let t = texel(vx, vy); if (!t) return; let d = cx.getImageData(t[0], t[1], 1, 1).data;
      if (over && d[3] === 0) { const tb = (() => { for (const r of rects(view, false)) if (vx >= r.x && vy >= r.y && vx < r.x + r.w && vy < r.y + r.h) return [r.u + vx - r.x, r.v + vy - r.y]; })(); if (tb) d = cx.getImageData(tb[0], tb[1], 1, 1).data; }
      setColor(MC.toHex(d[0], d[1], d[2])); setTool('brush');
    }
    let painting = false, lastP = null;
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      const [vx, vy] = viewPos(e);
      if (tool === 'picker') { pick(vx, vy); return; }
      snapshot();
      if (tool === 'fill') { flood(vx, vy); return; }
      painting = true; lastP = [vx, vy]; paint(vx, vy);
    });
    cv.addEventListener('pointermove', e => {
      if (!painting) return; const [vx, vy] = viewPos(e);
      if (lastP && (lastP[0] !== vx || lastP[1] !== vy)) {
        const n = Math.max(Math.abs(vx - lastP[0]), Math.abs(vy - lastP[1]));
        for (let i = 1; i <= n; i++) paint(Math.round(lastP[0] + (vx - lastP[0]) * i / n), Math.round(lastP[1] + (vy - lastP[1]) * i / n));
        lastP = [vx, vy];
      }
    });
    const end = () => { painting = false; lastP = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    p3.addEventListener('pointerdown', e => { dragYaw = e.clientX; try { p3.setPointerCapture(e.pointerId); } catch (x) { } });
    p3.addEventListener('pointermove', e => { if (dragYaw == null) return; yaw += (e.clientX - dragYaw) * 0.03; dragYaw = e.clientX; });
    p3.addEventListener('pointerup', () => { dragYaw = null; });

    function setTool(t) { tool = t; $$('.etool', el).forEach(b => b.classList.toggle('on', b.dataset.t === t)); }
    function setColor(c2) {
      color = c2; MC.store.set('edColor', color); $('.ecur', el).style.background = color;
      $$('.esw', el).forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === color.toLowerCase()));
      if (tool === 'eraser') setTool('brush');
    }
    $('.views', el).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; view = b.dataset.v; $$('[data-v]', el).forEach(x => x.classList.toggle('on', x === b)); layout(); };
    $('.zooms', el).onclick = e => {
      const lb = e.target.closest('.layer');
      if (lb) { over = !over; lb.classList.toggle('on', over); $('span', lb).textContent = over ? 'Одежда' : 'Тело'; MC.app.toast(over ? 'Рисуешь второй слой — одежду поверх тела' : 'Рисуешь само тело'); draw(); return; }
      const b = e.target.closest('[data-z]'); if (!b) return; zoom = b.dataset.z; $$('[data-z]', el).forEach(x => x.classList.toggle('on', x === b)); layout();
    };
    $('.ed-tools', el).onclick = e => {
      const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
      if (t === 'undo') { if (undo.length) { redo.push(img()); cx.putImageData(undo.pop(), 0, 0); changed(); } return; }
      if (t === 'redo') { if (redo.length) { undo.push(img()); cx.putImageData(redo.pop(), 0, 0); changed(); } return; }
      setTool(t);
    };
    $('.ed-sizes', el).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; size = +b.dataset.s; $$('.esz', el).forEach(x => x.classList.toggle('on', x === b)); };
    $('.eswatches', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) setColor(b.dataset.c); };
    const openPal = () => ED.pickColor(color, recent, c2 => { setColor(c2); recent = [c2].concat(recent.filter(x => x !== c2)).slice(0, 12); MC.store.set('edRecent', recent); });
    $('.epal', el).onclick = openPal; $('.ecur', el).onclick = openPal;
    const save = () => {
      const name = $('.ename', el).value.trim() || 'Мой скин';
      const id = MC.app.saveMySkin({ id: o.id, canvas: skin, name });
      o.id = id.slice(3);
      MC.app.toast('Скин «' + name + '» сохранён', { label: 'Открыть', fn: () => MC.app.close().then(() => { MC.app.refreshGrid(); MC.app.openItem(id); }) });
    };
    $('.esave', el).onclick = save; $('.ok', el).onclick = save;
    $('.back', el).onclick = () => {
      if (undo.length) MC.app.dialog({ title: 'Выйти из редактора?', text: 'Несохранённые изменения пропадут.', yes: 'ВЫЙТИ', no: 'ОСТАТЬСЯ', onYes: () => MC.app.close() });
      else MC.app.close();
    };
    setColor(color); layout(); raf = requestAnimationFrame(loop3d);
    window.addEventListener('resize', layout);
  };

  // ---------- палитра: все цвета (оттенок + яркость/насыщенность) ----------
  ED.pickColor = function (start, recent, cb) {
    let [h, s, v] = MC.rgb2hsv(...MC.hex(start));
    const w = MC.app.sheet('<div class="pal"><h3>Палитра</h3><div class="pal-sv"><canvas class="sv"></canvas><i class="svk"></i></div><div class="pal-h"><canvas class="hu"></canvas><i class="hk"></i></div>' +
      '<div class="pal-row"><span class="pal-prev"></span><input class="pal-hex" maxlength="7" spellcheck="false"><button class="btn grad pal-ok">ГОТОВО</button></div>' +
      (recent.length ? '<div class="pal-lbl">Недавние</div><div class="pal-rec">' + recent.map(c => '<button data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div>' : '') +
      '<div class="pal-lbl">Готовые цвета</div><div class="pal-grid"></div></div>', 'palsh');
    const sv = $('.sv', w), hu = $('.hu', w), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.min(window.innerWidth, 560) - 40;
    sv.style.width = W + 'px'; sv.style.height = Math.round(W * 0.56) + 'px'; sv.width = W * dpr; sv.height = Math.round(W * 0.56) * dpr;
    hu.style.width = W + 'px'; hu.style.height = '30px'; hu.width = W * dpr; hu.height = 30 * dpr;
    const grid = $('.pal-grid', w); let gh = '';
    for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) { const rgb = row === 3 ? [i * 23, i * 23, i * 23] : MC.hsv2rgb(i / 12, row === 0 ? 0.45 : 1, row === 2 ? 0.55 : 1); const c = MC.toHex(...rgb); gh += '<button data-c="' + c + '" style="background:' + c + '"></button>'; }
    grid.innerHTML = gh;
    const hex = () => MC.toHex(...MC.hsv2rgb(h, s, v));
    function drawSV() {
      const x = sv.getContext('2d'), Wd = sv.width, Hd = sv.height;
      x.fillStyle = MC.toHex(...MC.hsv2rgb(h, 1, 1)); x.fillRect(0, 0, Wd, Hd);
      let g = x.createLinearGradient(0, 0, Wd, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
      g = x.createLinearGradient(0, 0, 0, Hd); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
    }
    (function drawH() { const x = hu.getContext('2d'), g = x.createLinearGradient(0, 0, hu.width, 0); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, MC.toHex(...MC.hsv2rgb((i % 12) / 12, 1, 1))); x.fillStyle = g; x.fillRect(0, 0, hu.width, hu.height); })();
    function sync(fromHex) {
      const c = hex(); $('.pal-prev', w).style.background = c; if (!fromHex) $('.pal-hex', w).value = c;
      const k = $('.svk', w); k.style.left = (s * 100) + '%'; k.style.top = ((1 - v) * 100) + '%'; k.style.background = c;
      const hk = $('.hk', w); hk.style.left = (h * 100) + '%';
    }
    const drag = (elc, fn) => {
      let on = false; const go = e => { const b = elc.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))); };
      elc.addEventListener('pointerdown', e => { on = true; try { elc.setPointerCapture(e.pointerId); } catch (x) { } go(e); e.preventDefault(); });
      elc.addEventListener('pointermove', e => { if (on) go(e); }); elc.addEventListener('pointerup', () => { on = false; });
    };
    drag(sv, (x, y) => { s = x; v = 1 - y; sync(); });
    drag(hu, x => { h = Math.min(0.999, x); drawSV(); sync(); });
    $('.pal-hex', w).oninput = e => { const t = e.target.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(t)) { [h, s, v] = MC.rgb2hsv(...MC.hex(t)); drawSV(); sync(true); } };
    w.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; [h, s, v] = MC.rgb2hsv(...MC.hex(b.dataset.c)); drawSV(); sync(); });
    $('.pal-ok', w).onclick = () => { const c = hex(); MC.app.close().then(() => cb(c)); };
    drawSV(); sync();
  };
})();
