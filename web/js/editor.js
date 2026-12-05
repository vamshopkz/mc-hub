'use strict';
// Редактор скинов в 3D: рисуешь пальцем прямо на персонаже — на любой грани (макушка, верх плеч, подошвы, бока, подбородок).
// Персонажа крутишь шаром сбоку (или пальцем мимо персонажа), приближаешь двумя пальцами или кнопками, можно спрятать части тела.
// Кисть 1–4 пикселя, ластик, заливка (по части тела), пипетка, палитра всех цветов, недавние цвета, отмена/повтор, второй слой.
(function () {
  const ED = MC.editor = {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const I = MC.icon, E = MC.esc, SK = MC.skins, R = MC.r3d;
  const PI = Math.PI, HALF = PI / 2;
  const SWATCH = ['#000000', '#ffffff', '#7f7f7f', '#3b2414', '#8a5a2b', '#e8b892', '#f4cfb2', '#c99872', '#d62828', '#ff7a1a', '#ffd21f', '#7cff5a', '#2a9d4a', '#2ad1ff', '#2f5fd8', '#7a3fe4', '#ff4fa8', '#f2a3a8'];
  // быстрые виды: [ключ, подпись, поворот, наклон]
  const VIEWS = [['front', 'Спереди', 0, 0], ['back', 'Сзади', PI, 0], ['left', 'Слева', HALF, 0], ['right', 'Справа', -HALF, 0], ['top', 'Сверху', 0, HALF], ['bottom', 'Снизу', 0, -HALF], ['diag', 'Наискосок', -0.62, 0.42], ['diag2', 'Наискосок снизу', 0.62, -0.5]];
  const PNAME = { head: 'голова', body: 'тело', rarm: 'правая рука', larm: 'левая рука', rleg: 'правая нога', lleg: 'левая нога' };
  // свои значки (общие лежат в util.js)
  const ICX = {
    minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    eye: '<path d="M2.5 12s3.5-6.3 9.5-6.3 9.5 6.3 9.5 6.3-3.5 6.3-9.5 6.3S2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.1" fill="currentColor"/>',
    eyeoff: '<path d="M2.5 12s3.5-6.3 9.5-6.3 9.5 6.3 9.5 6.3-3.5 6.3-9.5 6.3S2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" opacity=".55"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    home: '<path d="M12 3.5a8.5 8.5 0 108.5 8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 7.2v4.8l3.2 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.5 4.5v4.5H16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const ic = (n, s) => '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true">' + ICX[n] + '</svg>';

  // ---------- геометрия фигурки (как SK.figure): угол коробки каждой части, 1 = 1 пиксель скина ----------
  const POS = { head: [-4, 24, -4], body: [-4, 12, -2], rarm: [-8, 12, -2], larm: [4, 12, -2], rleg: [-4, 0, -2], lleg: [0, 0, -2] };
  const CEN = [0, 16, 0];
  const F2 = { pz: 'front', nz: 'back', nx: 'right', px: 'left', py: 'top', ny: 'bottom' };
  const FK = Object.keys(F2);
  // грань: [левый-верх, правый-верх, левый-низ] текстуры → точки коробки w×h×d (как в render3d.js)
  const FACES = {
    pz: (w, h, d) => [[0, h, d], [w, h, d], [0, 0, d]],
    nz: (w, h, d) => [[w, h, 0], [0, h, 0], [w, 0, 0]],
    nx: (w, h, d) => [[0, h, 0], [0, h, d], [0, 0, 0]],
    px: (w, h, d) => [[w, h, d], [w, h, 0], [w, 0, d]],
    py: (w, h, d) => [[0, h, 0], [w, h, 0], [0, h, d]],
    ny: (w, h, d) => [[0, 0, d], [w, 0, d], [0, 0, 0]]
  };
  const NB = { pz: [0, 0, 1], nz: [0, 0, -1], nx: [-1, 0, 0], px: [1, 0, 0], py: [0, 1, 0], ny: [0, -1, 0] };
  const BOXES = [];
  for (const p of SK.BASE) {
    const P = SK.PARTS[p], [x, y, z] = POS[p], inf = p === 'head' ? 0.5 : 0.25;
    BOXES.push({ base: p, part: p, layer: 0, x, y, z, w: P.w, h: P.h, d: P.d, tw: P.w, th: P.h, td: P.d });
    BOXES.push({ base: p, part: SK.OVER[p], layer: 1, x: x - inf, y: y - inf, z: z - inf, w: P.w + 2 * inf, h: P.h + 2 * inf, d: P.d + 2 * inf, tw: P.w, th: P.h, td: P.d });
  }
  // все пиксели поверхности части: где лежат в 3D (в пикселях) — для кисти через рёбра и заливки по части
  const TABLES = {};
  function table(part) {
    if (TABLES[part]) return TABLES[part];
    const P = SK.PARTS[part], list = [], idx = new Map();
    for (const f of FK) {
      const [ru, rv, fw, fh] = SK.rect(part, F2[f]), c = FACES[f](P.w, P.h, P.d);
      for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
        const a = (i + 0.5) / fw, b = (j + 0.5) / fh, p = [0, 1, 2].map(k => c[0][k] + (c[1][k] - c[0][k]) * a + (c[2][k] - c[0][k]) * b);
        idx.set((rv + j) * 64 + ru + i, list.length);
        list.push({ u: ru + i, v: rv + j, f, i, j, fw, fh, p });
      }
    }
    return (TABLES[part] = { list, idx, nb: null });
  }
  function neighbors(T) {
    if (T.nb) return T.nb;
    const L = T.list, nb = L.map(() => []);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i].p, b = L[j].p, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
      if (dx * dx + dy * dy + dz * dz < 1.0001) { nb[i].push(j); nb[j].push(i); }
    }
    return (T.nb = nb);
  }

  // ячейки граней для затенённых копий (12 частей × 6 граней, у каждой рамка в 1 пиксель)
  const SLOTS = [], SLOT = {};
  let ATW = 0, ATH = 0;
  (function () { let x = 1, y = 1, rowH = 0; for (const part in SK.PARTS) for (const f of FK) { const [ru, rv, fw, fh] = SK.rect(part, F2[f]); if (x + fw + 1 > 162) { x = 1; y += rowH; rowH = 0; } const sl = { part, f, ru, rv, fw, fh, ax: x, ay: y }; SLOTS.push(sl); SLOT[part + '|' + f] = sl; x += fw + 2; rowH = Math.max(rowH, fh + 2); ATW = Math.max(ATW, x); } ATH = y + rowH; })();

  ED.open = function (o) {
    const skin = o.canvas, sx = skin.getContext('2d');
    let tool = 'brush', size = 1, color = MC.store.get('edColor', '#7a3fe4');
    let recent = MC.store.get('edRecent', []);
    let layer = 0, showOver = true;
    const hidden = new Set();
    let yaw = -0.5, pitch = 0.2, zoom = 1, panX = 0, panY = 0;
    const undo = [], redo = [];
    let raf = 0, tween = null, hover = null, dpr = 1, base = 10, warnT = 0;
    const hintN = MC.store.get('edHint3d', 0);
    const bodySvg = '<svg viewBox="0 0 60 100" width="52" height="87" aria-label="Спрятать части тела">' +
      '<rect data-p="head" x="18" y="1" width="24" height="24" rx="2.5"/><rect data-p="body" x="18" y="27" width="24" height="35" rx="2"/>' +
      '<rect data-p="rarm" x="5" y="27" width="11.5" height="35" rx="2"/><rect data-p="larm" x="43.5" y="27" width="11.5" height="35" rx="2"/>' +
      '<rect data-p="rleg" x="18" y="64" width="11.5" height="35" rx="2"/><rect data-p="lleg" x="30.5" y="64" width="11.5" height="35" rx="2"/></svg>';
    const el = MC.app.page(
      '<div class="ed-top"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><div class="ed-title">РЕДАКТОР СКИНА</div><button class="ibtn ok" aria-label="Сохранить">' + I('save', 24) + '</button></div>' +
      '<div class="ed-stage3"><div class="ed-view"><canvas class="ed-cv"></canvas>' +
      (hintN < 6 ? '<div class="ed-hint">Рисуй пальцем прямо на персонаже. Крутить — шаром сбоку или пальцем мимо персонажа. Двумя пальцами — приблизить.</div>' : '') + '</div>' +
      '<div class="ed-side"><div class="ed-lbl">' + I('rotate', 13) + ' Крути</div><canvas class="ed-ball" aria-label="Повернуть персонажа"></canvas>' +
      '<div class="ed-zoom"><button class="zout" aria-label="Отдалить">' + ic('minus', 18) + '</button><button class="zin" aria-label="Приблизить">' + I('plus', 18) + '</button><button class="zreset" aria-label="Как было">' + ic('home', 18) + '<span>Как было</span></button></div>' +
      '<div class="ed-lbl">Спрятать</div><div class="ed-body">' + bodySvg + '</div></div></div>' +
      '<div class="ed-chips views">' + VIEWS.map(([k, n]) => '<button class="tchip sm" data-v="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<div class="ed-chips layers"><span class="ed-lbl2">Рисую:</span><button class="tchip sm on" data-l="0">Тело</button><button class="tchip sm" data-l="1">' + I('layers', 15) + 'Одежда</button><span class="ed-sp"></span><button class="tchip sm eyeb on" aria-label="Показать второй слой">' + ic('eye', 16) + '<span>2-й слой</span></button></div>' +
      '<div class="ed-tools">' + [['brush', 'brush', 'Кисть'], ['eraser', 'eraser', 'Ластик'], ['fill', 'fill', 'Заливка'], ['picker', 'picker', 'Пипетка']].map(([k, icn, n]) => '<button class="etool' + (k === tool ? ' on' : '') + '" data-t="' + k + '">' + I(icn, 22) + '<span>' + n + '</span></button>').join('') + '<button class="etool" data-t="undo">' + I('undo', 22) + '<span>Назад</span></button><button class="etool" data-t="redo">' + I('redo', 22) + '<span>Вперёд</span></button></div>' +
      '<div class="ed-sizes"><span class="lbl">Кисть</span>' + [1, 2, 3, 4].map(n => '<button class="esz' + (n === size ? ' on' : '') + '" data-s="' + n + '"><i style="width:' + (4 + n * 4) + 'px;height:' + (4 + n * 4) + 'px"></i><b>' + n + ' px</b></button>').join('') + '</div>' +
      '<div class="ed-colors"><button class="ecur" aria-label="Цвет"></button><div class="eswatches">' + SWATCH.map(c => '<button class="esw" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div><button class="epal">' + I('palette', 22) + '<span>Палитра</span></button></div>' +
      '<div class="ed-save"><input class="ename" maxlength="30" value="' + E(o.name || 'Мой скин') + '" placeholder="Название скина"><button class="btn grad esave">' + I('save', 20) + ' СОХРАНИТЬ</button></div>',
      'editor', () => { cancelAnimationFrame(raf); raf = 0; window.removeEventListener('resize', layout); });
    const cv = $('.ed-cv', el), c = cv.getContext('2d'), ball = $('.ed-ball', el), bc = ball.getContext('2d');
    if (hintN < 6) MC.store.set('edHint3d', hintN + 1);

    // ---------- камера ----------
    const rot = () => R.mul(R.RX(pitch), R.RY(-yaw));
    let V = rot();
    const scale = () => base * zoom * dpr;
    const ctr = () => [cv.width / 2 + panX * dpr, cv.height / 2 + panY * dpr];
    function proj(p) {
      const q0 = p[0] - CEN[0], q1 = p[1] - CEN[1], q2 = p[2] - CEN[2], s = scale(), [cx0, cy0] = ctr();
      return [cx0 + (V[0] * q0 + V[1] * q1 + V[2] * q2) * s, cy0 - (V[4] * q0 + V[5] * q1 + V[6] * q2) * s, V[8] * q0 + V[9] * q1 + V[10] * q2];
    }
    const faceCorners = (b, f) => FACES[f](b.w, b.h, b.d).map(q => proj([b.x + q[0], b.y + q[1], b.z + q[2]]));
    const visibleBox = b => !hidden.has(b.base) && (b.layer === 0 || layer === 1 || showOver);

    // ---------- затенённые копии граней: каждая грань в своей ячейке с полоской-повтором края по кругу,
    // чтобы при повороте браузер не подхватывал соседние пиксели скина (иначе видны тонкие линии) ----------
    let shadeVer = -1, shadeImg = null; const shades = [];
    function shaded(level) {
      if (shadeVer !== skin._ver) { shadeVer = skin._ver; shadeImg = sx.getImageData(0, 0, 64, 64); shades.length = 0; }
      if (shades[level]) return shades[level];
      const k = 0.6 + Math.min(8, level) * 0.05, cnv = MC.canvas(ATW, ATH), x = cnv.getContext('2d'), im = x.createImageData(ATW, ATH), s = shadeImg.data, d = im.data;
      for (const sl of SLOTS) for (let yy = -1; yy <= sl.fh; yy++) for (let xx = -1; xx <= sl.fw; xx++) {
        const cx1 = Math.max(0, Math.min(sl.fw - 1, xx)), cy1 = Math.max(0, Math.min(sl.fh - 1, yy)), q = ((sl.rv + cy1) * 64 + sl.ru + cx1) * 4, o2 = ((sl.ay + yy) * ATW + sl.ax + xx) * 4;
        d[o2] = s[q] * k; d[o2 + 1] = s[q + 1] * k; d[o2 + 2] = s[q + 2] * k; d[o2 + 3] = s[q + 3];
      }
      x.putImageData(im, 0, 0); return (shades[level] = cnv);
    }

    // ---------- рисование сцены ----------
    function drawFace(img, rect, P, alpha) {
      const [sx0, sy0, sw, sh] = rect;
      let ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1];
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1, ea = 0.55 / la, eb = 0.55 / lb; // чуть шире — без щелей между гранями
      const ox = P[0][0] - ax * ea - bx * eb, oy = P[0][1] - ay * ea - by * eb;
      ax *= 1 + 2 * ea; ay *= 1 + 2 * ea; bx *= 1 + 2 * eb; by *= 1 + 2 * eb;
      c.globalAlpha = alpha; c.setTransform(ax / sw, ay / sw, bx / sh, by / sh, ox, oy);
      c.drawImage(img, sx0, sy0, sw, sh, 0, 0, sw, sh);
    }
    const quadAt = (P, fw, fh, i0, j0, i1, j1) => {
      const at = (i, j) => [P[0][0] + (P[1][0] - P[0][0]) * i / fw + (P[2][0] - P[0][0]) * j / fh, P[0][1] + (P[1][1] - P[0][1]) * i / fw + (P[2][1] - P[0][1]) * j / fh];
      return [at(i0, j0), at(i1, j0), at(i1, j1), at(i0, j1)];
    };
    function draw() {
      const W = cv.width, H = cv.height;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
      const [cx0, cy0] = ctr(), s = scale();
      const g = c.createRadialGradient(cx0, cy0, 0, cx0, cy0, Math.max(W, H) * 0.6); g.addColorStop(0, 'rgba(150,80,255,.20)'); g.addColorStop(1, 'rgba(150,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const cam = [V[8], V[9], V[10]], up = [V[4], V[5], V[6]], rt = [V[0], V[1], V[2]];
      const L = [cam[0] + up[0] * 0.5 - rt[0] * 0.25, cam[1] + up[1] * 0.5 - rt[1] * 0.25, cam[2] + up[2] * 0.5 - rt[2] * 0.25], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
      // части по глубине: дальние первыми, у каждой — тело, потом одежда
      const parts = SK.BASE.filter(p => !hidden.has(p)).map(p => { const b = BOXES.find(q => q.part === p); return { p, z: proj([b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2])[2] }; }).sort((a, b) => a.z - b.z);
      const grid = s >= 7 * dpr;
      for (const { p } of parts) for (const b of BOXES) {
        if (b.base !== p || !visibleBox(b)) continue;
        const target = b.layer === layer;
        for (const f of FK) {
          const n = NB[f], dot = n[0] * cam[0] + n[1] * cam[1] + n[2] * cam[2];
          if (dot < 0.02) continue;
          const P = faceCorners(b, f), sl = SLOT[b.part + '|' + f], rect = [sl.ax, sl.ay, sl.fw, sl.fh];
          if (b.layer === 1 && layer === 1) { // контур второго слоя — видно, где можно рисовать одежду
            c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.beginPath(); c.moveTo(P[0][0], P[0][1]); c.lineTo(P[1][0], P[1][1]); c.lineTo(P[1][0] + P[2][0] - P[0][0], P[1][1] + P[2][1] - P[0][1]); c.lineTo(P[2][0], P[2][1]); c.closePath();
            c.fillStyle = 'rgba(255,255,255,.05)'; c.fill();
          }
          const lv = Math.max(0, Math.min(8, Math.round((0.62 + 0.38 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) - 0.6) / 0.05)));
          drawFace(shaded(lv), rect, P, b.layer === 0 && layer === 1 ? 0.55 : 1);
          if (grid && target) {
            c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.beginPath();
            const fw = rect[2], fh = rect[3];
            for (let i = 1; i < fw; i++) { const q = quadAt(P, fw, fh, i, 0, i, fh); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[2][0], q[2][1]); }
            for (let j = 1; j < fh; j++) { const q = quadAt(P, fw, fh, 0, j, fw, j); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[2][0], q[2][1]); }
            c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = Math.max(1, dpr * 0.75); c.stroke();
          }
        }
      }
      c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
      // где ляжет кисть (мышкой на компьютере)
      if (hover && hover.length) {
        c.beginPath();
        for (const t of hover) { const q = quadAt(faceCorners(t.box, t.f), t.fw, t.fh, t.i, t.j, t.i + 1, t.j + 1); c.moveTo(q[0][0], q[0][1]); for (let k = 1; k < 4; k++) c.lineTo(q[k][0], q[k][1]); c.closePath(); }
        c.lineWidth = 3 * dpr; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
        c.lineWidth = 1.4 * dpr; c.strokeStyle = tool === 'eraser' ? '#ff8080' : '#ffffff'; c.stroke();
      }
    }
    function drawBall() {
      const W = ball.width, r = W / 2 - 3 * dpr, m = W / 2;
      bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, W, W);
      const g = bc.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r); g.addColorStop(0, '#8a64d8'); g.addColorStop(0.6, '#4a2c8a'); g.addColorStop(1, '#1d1236');
      bc.fillStyle = g; bc.beginPath(); bc.arc(m, m, r, 0, PI * 2); bc.fill();
      const P = p => [m + (V[0] * p[0] + V[1] * p[1] + V[2] * p[2]) * r, m - (V[4] * p[0] + V[5] * p[1] + V[6] * p[2]) * r, V[8] * p[0] + V[9] * p[1] + V[10] * p[2]];
      const line = (pts, w, col) => { bc.beginPath(); let on = false; for (const p of pts) { const q = P(p); if (q[2] < 0) { on = false; continue; } if (on) bc.lineTo(q[0], q[1]); else bc.moveTo(q[0], q[1]); on = true; } bc.lineWidth = w; bc.strokeStyle = col; bc.stroke(); };
      for (let lon = 0; lon < 180; lon += 30) { const pts = []; for (let a = 0; a <= 360; a += 10) { const t = a * PI / 180, l = lon * PI / 180; pts.push([Math.cos(t) * Math.sin(l), Math.sin(t), Math.cos(t) * Math.cos(l)]); } line(pts, 1.2 * dpr, 'rgba(220,200,255,.45)'); }
      for (const lat of [-60, -30, 0, 30, 60]) { const pts = [], t = lat * PI / 180; for (let a = 0; a <= 360; a += 10) { const l = a * PI / 180; pts.push([Math.cos(t) * Math.sin(l), Math.sin(t), Math.cos(t) * Math.cos(l)]); } line(pts, (lat ? 1.2 : 2) * dpr, lat ? 'rgba(220,200,255,.45)' : 'rgba(255,230,120,.8)'); }
      const dot = (p, col, rr) => { const q = P(p); if (q[2] < -0.05) return; bc.globalAlpha = 0.35 + 0.65 * Math.max(0, q[2]); bc.fillStyle = col; bc.beginPath(); bc.arc(q[0], q[1], rr * dpr, 0, PI * 2); bc.fill(); bc.lineWidth = 1.5 * dpr; bc.strokeStyle = '#fff'; bc.stroke(); bc.globalAlpha = 1; };
      dot([0, 1, 0], '#ffd21f', 4); dot([0, 0, 1], '#ff4fa8', 5.5);
      bc.lineWidth = 2 * dpr; bc.strokeStyle = 'rgba(200,170,255,.9)'; bc.beginPath(); bc.arc(m, m, r, 0, PI * 2); bc.stroke();
    }
    function frame(now) {
      raf = 0;
      if (tween) {
        const k = Math.min(1, (now - tween.t0) / 280), e = 1 - Math.pow(1 - k, 3);
        yaw = tween.y0 + tween.dy * e; pitch = tween.p0 + tween.dp * e;
        if (k >= 1) tween = null; else need();
      }
      V = rot(); draw(); drawBall();
    }
    function need() { if (!raf) raf = requestAnimationFrame(frame); }
    function goView(y, p) { const dy = (((y - yaw) % (2 * PI)) + 3 * PI) % (2 * PI) - PI; tween = { y0: yaw, p0: pitch, dy, dp: p - pitch, t0: performance.now() }; need(); }
    function turn(dx, dy) { tween = null; yaw -= dx; pitch = Math.max(-HALF, Math.min(HALF, pitch + dy)); need(); }
    function setZoom(z, fx, fy) { // fx, fy — точка (в пикселях экрана), которая остаётся на месте
      z = Math.max(0.6, Math.min(7, z)); if (fx == null) { fx = cv.width / 2 / dpr; fy = cv.height / 2 / dpr; }
      const W2 = cv.width / 2 / dpr, H2 = cv.height / 2 / dpr, k = z / zoom;
      panX = fx - W2 - (fx - W2 - panX) * k; panY = fy - H2 - (fy - H2 - panY) * k; zoom = z; clampPan(); need();
    }
    function clampPan() { const lim = (cv.width / dpr) * 0.5 * Math.max(1, zoom); panX = Math.max(-lim, Math.min(lim, panX)); panY = Math.max(-lim * 1.6, Math.min(lim * 1.6, panY)); }

    function layout() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const side = 76, vw = Math.max(180, Math.min(window.innerWidth, 560) - 32 - side - 8 - 3);
      const vh = Math.round(Math.max(330, Math.min(620, window.innerHeight - 400)));
      cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
      ball.style.width = '72px'; ball.style.height = '72px'; ball.width = Math.round(72 * dpr); ball.height = Math.round(72 * dpr);
      base = Math.min(vw / 20, vh / 37);
      need();
    }

    // ---------- луч из пальца → пиксель скина ----------
    function cast(px, py, which) { // px, py — в пикселях экрана (css) от угла холста; which: 0 тело, 1 одежда, 'all'
      const s = scale(), [cx0, cy0] = ctr(), vx = (px * dpr - cx0) / s, vy = -(py * dpr - cy0) / s;
      const o0 = [CEN[0] + V[0] * vx + V[4] * vy + V[8] * 1000, CEN[1] + V[1] * vx + V[5] * vy + V[9] * 1000, CEN[2] + V[2] * vx + V[6] * vy + V[10] * 1000];
      const d = [-V[8], -V[9], -V[10]], hits = [];
      for (const b of BOXES) {
        if (!visibleBox(b) || (which !== 'all' && b.layer !== which)) continue;
        const mn = [b.x, b.y, b.z], mx = [b.x + b.w, b.y + b.h, b.z + b.d];
        let tn = -1e9, tf = 1e9, ax = -1, sg = 0, miss = false;
        for (let k = 0; k < 3; k++) {
          if (Math.abs(d[k]) < 1e-9) { if (o0[k] < mn[k] || o0[k] > mx[k]) { miss = true; break; } continue; }
          let t1 = (mn[k] - o0[k]) / d[k], t2 = (mx[k] - o0[k]) / d[k], sgn = -1;
          if (t1 > t2) { const t = t1; t1 = t2; t2 = t; sgn = 1; }
          if (t1 > tn) { tn = t1; ax = k; sg = sgn; }
          if (t2 < tf) tf = t2;
        }
        if (miss || ax < 0 || tn > tf || tf < 0) continue;
        const f = ax === 0 ? (sg > 0 ? 'px' : 'nx') : ax === 1 ? (sg > 0 ? 'py' : 'ny') : (sg > 0 ? 'pz' : 'nz');
        const q = [o0[0] + d[0] * tn - b.x, o0[1] + d[1] * tn - b.y, o0[2] + d[2] * tn - b.z];
        const C = FACES[f](b.w, b.h, b.d), A = [0, 1, 2].map(k => C[1][k] - C[0][k]), B = [0, 1, 2].map(k => C[2][k] - C[0][k]);
        const rel = [0, 1, 2].map(k => q[k] - C[0][k]);
        const cl = v => Math.max(0, Math.min(0.999999, v));
        const a = cl((rel[0] * A[0] + rel[1] * A[1] + rel[2] * A[2]) / (A[0] * A[0] + A[1] * A[1] + A[2] * A[2]));
        const bb = cl((rel[0] * B[0] + rel[1] * B[1] + rel[2] * B[2]) / (B[0] * B[0] + B[1] * B[1] + B[2] * B[2]));
        const [ru, rv, fw, fh] = SK.rect(b.part, F2[f]), i = Math.floor(a * fw), j = Math.floor(bb * fh);
        const Ct = FACES[f](b.tw, b.th, b.td), hp = [0, 1, 2].map(k => Ct[0][k] + (Ct[1][k] - Ct[0][k]) * a + (Ct[2][k] - Ct[0][k]) * bb);
        hits.push({ box: b, f, i, j, fw, fh, u: ru + i, v: rv + j, hp, t: tn });
      }
      hits.sort((p, q) => p.t - q.t);
      return which === 'all' ? hits : hits[0] || null;
    }
    // какие пиксели закрасит кисть: квадрат size×size вокруг пальца, может заходить за ребро на соседнюю грань
    function foot(hit) {
      if (size === 1) return [hit];
      const T = table(hit.box.part), r = size / 2, out = [];
      for (const t of T.list) if (Math.abs(t.p[0] - hit.hp[0]) < r && Math.abs(t.p[1] - hit.hp[1]) < r && Math.abs(t.p[2] - hit.hp[2]) < r) out.push(Object.assign({ box: hit.box }, t));
      if (!out.some(t => t.u === hit.u && t.v === hit.v)) out.push(hit);
      return out;
    }

    // ---------- правки скина ----------
    const img = () => sx.getImageData(0, 0, 64, 64);
    function snapshot() { undo.push(img()); if (undo.length > 40) undo.shift(); redo.length = 0; }
    function changed() { skin._ver = (skin._ver || 0) + 1; need(); }
    function paintHits(list) {
      if (!list.length) return;
      const rgb = MC.hex(color), id = img(), dd = id.data; let any = false;
      for (const h of list) for (const t of foot(h)) {
        const q = (t.v * 64 + t.u) * 4;
        if (tool === 'eraser') { if (dd[q + 3]) { dd[q + 3] = 0; any = true; } }
        else if (dd[q] !== rgb[0] || dd[q + 1] !== rgb[1] || dd[q + 2] !== rgb[2] || dd[q + 3] !== 255) { dd[q] = rgb[0]; dd[q + 1] = rgb[1]; dd[q + 2] = rgb[2]; dd[q + 3] = 255; any = true; }
      }
      if (any) { sx.putImageData(id, 0, 0); changed(); }
      return any;
    }
    function flood(hit) {
      const T = table(hit.box.part), nb = neighbors(T), start = T.idx.get(hit.v * 64 + hit.u); if (start == null) return false;
      const id = img(), dd = id.data, rgb = MC.hex(color), at = k => (T.list[k].v * 64 + T.list[k].u) * 4, q0 = at(start);
      const from = [dd[q0], dd[q0 + 1], dd[q0 + 2], dd[q0 + 3]];
      if (from[3] === 255 && from[0] === rgb[0] && from[1] === rgb[1] && from[2] === rgb[2]) return false;
      const TOL = 18, same = q => from[3] === 0 ? dd[q + 3] === 0 : dd[q + 3] > 0 && Math.abs(dd[q] - from[0]) <= TOL && Math.abs(dd[q + 1] - from[1]) <= TOL && Math.abs(dd[q + 2] - from[2]) <= TOL; // похожие оттенки — тоже заливаем
      const seen = new Uint8Array(T.list.length), st = [start]; seen[start] = 1; const todo = [];
      while (st.length) { const k = st.pop(); todo.push(k); for (const n of nb[k]) if (!seen[n]) { seen[n] = 1; if (same(at(n))) st.push(n); } }
      for (const k of todo) { const q = at(k); dd[q] = rgb[0]; dd[q + 1] = rgb[1]; dd[q + 2] = rgb[2]; dd[q + 3] = 255; }
      sx.putImageData(id, 0, 0); changed(); return true;
    }
    function pickAt(px, py) {
      for (const h of cast(px, py, 'all')) {
        const d = sx.getImageData(h.u, h.v, 1, 1).data;
        if (d[3] > 0 || h.box.layer === 0) { setColor(MC.toHex(d[0], d[1], d[2])); setTool('brush'); MC.app.toast('Взял цвет ' + MC.toHex(d[0], d[1], d[2])); return; }
      }
    }
    // рисуешь тело, а сверху его закрывает одежда — подскажем
    function warnCover(px, py) {
      if (layer !== 0 || !showOver || performance.now() - warnT < 8000) return;
      const top = cast(px, py, 'all')[0]; if (!top || top.box.layer !== 1) return;
      if (sx.getImageData(top.u, top.v, 1, 1).data[3] > 0) { warnT = performance.now(); MC.app.toast('Тут сверху одежда (второй слой). Нажми «Одежда» или спрячь «2-й слой»'); }
    }

    // ---------- пальцы и мышь на персонаже ----------
    const ptrs = new Map(); let mode = null, last = null, strokeT = 0, strokeSnap = false, pinch = null, hint = $('.ed-hint', el);
    const loc = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const hideHint = () => { if (hint) { hint.classList.add('off'); hint = null; } };
    const turnK = () => PI / Math.max(160, cv.width / dpr);
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); hideHint(); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      const pt = loc(e); ptrs.set(e.pointerId, pt); hover = null;
      if (ptrs.size === 2) {
        if (mode === 'paint' && strokeSnap && performance.now() - strokeT < 350) { const s0 = undo.pop(); if (s0) { sx.putImageData(s0, 0, 0); changed(); } }
        const [a, b] = [...ptrs.values()];
        mode = 'pinch'; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z: zoom, px: panX, py: panY }; return;
      }
      if (ptrs.size > 2) return;
      if (e.button === 1 || e.button === 2 || (e.pointerType === 'mouse' && e.shiftKey)) { mode = 'pan'; last = pt; return; }
      const hit = tool === 'picker' ? null : cast(pt[0], pt[1], layer);
      if (tool === 'picker') { const any = cast(pt[0], pt[1], 'all'); if (any.length) { pickAt(pt[0], pt[1]); mode = 'done'; } else { mode = 'rotate'; last = pt; } return; }
      if (!hit) { mode = 'rotate'; last = pt; return; }
      snapshot(); strokeT = performance.now(); strokeSnap = true;
      if (tool === 'fill') { if (!flood(hit)) undo.pop(); mode = 'done'; return; }
      warnCover(pt[0], pt[1]);
      mode = 'paint'; last = pt; if (!paintHits([hit])) { /* пиксель уже такого цвета */ }
    });
    cv.addEventListener('pointermove', e => {
      const pt = loc(e);
      if (!ptrs.has(e.pointerId)) { // мышь без нажатия: показать, где ляжет кисть
        if (e.pointerType === 'mouse' && (tool === 'brush' || tool === 'eraser')) { const h = cast(pt[0], pt[1], layer); hover = h ? foot(h) : null; need(); }
        return;
      }
      ptrs.set(e.pointerId, pt);
      if (mode === 'pinch' && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const z = Math.max(0.6, Math.min(7, pinch.z * dd / pinch.d)), k = z / pinch.z, W2 = cv.width / 2 / dpr, H2 = cv.height / 2 / dpr;
        panX = m[0] - W2 - (pinch.m[0] - W2 - pinch.px) * k; panY = m[1] - H2 - (pinch.m[1] - H2 - pinch.py) * k; zoom = z; clampPan(); need(); return;
      }
      if (mode === 'rotate') { const k = turnK(); turn((pt[0] - last[0]) * k, (pt[1] - last[1]) * k); last = pt; return; }
      if (mode === 'pan') { panX += pt[0] - last[0]; panY += pt[1] - last[1]; clampPan(); last = pt; need(); return; }
      if (mode === 'paint') {
        const dist = Math.hypot(pt[0] - last[0], pt[1] - last[1]), stepPx = Math.max(1.5, scale() / dpr * 0.45), n = Math.max(1, Math.ceil(dist / stepPx)), list = [];
        for (let i = 1; i <= n; i++) { const h = cast(last[0] + (pt[0] - last[0]) * i / n, last[1] + (pt[1] - last[1]) * i / n, layer); if (h) list.push(h); }
        paintHits(list); last = pt;
      }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) {
        if (mode === 'paint' && strokeSnap) { const t = undo[undo.length - 1]; if (t) { const a = t.data, b = img().data; let same = true; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) { same = false; break; } if (same) undo.pop(); } }
        mode = null; strokeSnap = false; pinch = null;
      } else if (mode === 'pinch') mode = 'wait'; // один палец остался — ничего не красим, пока не отпустит
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hover) { hover = null; need(); } });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); const pt = loc(e); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), pt[0], pt[1]); }, { passive: false });

    // ---------- шар сбоку: крутит персонажа, ничего не красит ----------
    let bl = null, bTap = 0;
    ball.addEventListener('pointerdown', e => { e.preventDefault(); hideHint(); bl = [e.clientX, e.clientY]; try { ball.setPointerCapture(e.pointerId); } catch (x) { } const now = performance.now(); if (now - bTap < 320) goView(-0.5, 0.2); bTap = now; });
    ball.addEventListener('pointermove', e => { if (!bl) return; const k = PI / 80; turn((e.clientX - bl[0]) * k, (e.clientY - bl[1]) * k); bl = [e.clientX, e.clientY]; });
    const bup = () => { bl = null; }; ball.addEventListener('pointerup', bup); ball.addEventListener('pointercancel', bup);
    $('.zin', el).onclick = () => setZoom(zoom * 1.3);
    $('.zout', el).onclick = () => setZoom(zoom / 1.3);
    $('.zreset', el).onclick = () => { zoom = 1; panX = 0; panY = 0; goView(-0.5, 0.2); };
    $('.ed-body', el).onclick = e => {
      const r = e.target.closest('[data-p]'); if (!r) return; const p = r.dataset.p;
      if (hidden.has(p)) hidden.delete(p); else hidden.add(p);
      r.classList.toggle('off', hidden.has(p)); hover = null; need();
      MC.app.toast(hidden.has(p) ? 'Спрятана ' + PNAME[p] + ' — теперь видно, что за ней' : 'Снова видна ' + PNAME[p]);
    };

    // ---------- кнопки ----------
    function setTool(t) { tool = t; hover = null; $$('.etool', el).forEach(b => b.classList.toggle('on', b.dataset.t === t)); need(); }
    function setColor(c2) {
      color = c2; MC.store.set('edColor', color); $('.ecur', el).style.background = color;
      $$('.esw', el).forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === color.toLowerCase()));
      if (tool === 'eraser') setTool('brush');
    }
    $('.views', el).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = VIEWS.find(q => q[0] === b.dataset.v); goView(v[2], v[3]); };
    const eye = $('.eyeb', el);
    function setLayer(l) {
      layer = l; $$('[data-l]', el).forEach(x => x.classList.toggle('on', +x.dataset.l === l));
      eye.style.visibility = l === 1 ? 'hidden' : ''; hover = null; need();
      MC.app.toast(l ? 'Рисуешь одежду — второй слой поверх тела (шапка, куртка, рукава, штанины)' : 'Рисуешь само тело');
    }
    $('.layers', el).onclick = e => {
      if (e.target.closest('.eyeb')) { showOver = !showOver; eye.classList.toggle('on', showOver); eye.querySelector('svg').outerHTML = ic(showOver ? 'eye' : 'eyeoff', 16); need(); MC.app.toast(showOver ? 'Второй слой виден' : 'Второй слой спрятан'); return; }
      const b = e.target.closest('[data-l]'); if (b) setLayer(+b.dataset.l);
    };
    $('.ed-tools', el).onclick = e => {
      const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
      if (t === 'undo') { if (undo.length) { redo.push(img()); sx.putImageData(undo.pop(), 0, 0); changed(); } else MC.app.toast('Отменять нечего'); return; }
      if (t === 'redo') { if (redo.length) { undo.push(img()); sx.putImageData(redo.pop(), 0, 0); changed(); } return; }
      setTool(t);
      if (t === 'fill') MC.app.toast('Нажми на персонажа — зальётся вся область похожего цвета на этой части тела');
    };
    $('.ed-sizes', el).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; size = +b.dataset.s; $$('.esz', el).forEach(x => x.classList.toggle('on', x === b)); };
    $('.eswatches', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) setColor(b.dataset.c); };
    const openPal = () => ED.pickColor(color, recent, c2 => { setColor(c2); recent = [c2].concat(recent.filter(x => x !== c2)).slice(0, 12); MC.store.set('edRecent', recent); });
    $('.epal', el).onclick = openPal; $('.ecur', el).onclick = openPal;
    const save = () => {
      const name = $('.ename', el).value.trim() || 'Мой скин';
      const id = MC.app.saveMySkin({ id: o.id, canvas: skin, name });
      o.id = id.slice(3); undo.length = 0;
      MC.app.toast('Скин «' + name + '» сохранён', { label: 'Открыть', fn: () => MC.app.close().then(() => { MC.app.refreshGrid(); MC.app.openItem(id); }) });
    };
    $('.esave', el).onclick = save; $('.ok', el).onclick = save;
    $('.back', el).onclick = () => {
      if (undo.length) MC.app.dialog({ title: 'Выйти из редактора?', text: 'Несохранённые изменения пропадут.', yes: 'ВЫЙТИ', no: 'ОСТАТЬСЯ', onYes: () => MC.app.close() });
      else MC.app.close();
    };
    setColor(color); layout();
    window.addEventListener('resize', layout);
    // для проверки: состояние редактора
    ED._dbg = { cast: (x, y, w) => cast(x, y, w == null ? layer : w), state: () => ({ yaw, pitch, zoom, panX, panY, layer, showOver, hidden: [...hidden], tool, size, undo: undo.length }), set: (o2) => { if (o2.yaw != null) yaw = o2.yaw; if (o2.pitch != null) pitch = o2.pitch; if (o2.zoom != null) zoom = o2.zoom; if (o2.panX != null) panX = o2.panX; if (o2.panY != null) panY = o2.panY; tween = null; V = rot(); need(); }, proj: p => { V = rot(); const q = proj(p); return [q[0] / dpr, q[1] / dpr, q[2]]; }, drawNow: () => { V = rot(); draw(); drawBall(); }, cv, ball };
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
