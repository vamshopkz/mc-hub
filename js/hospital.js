'use strict';
// Мод «Заброшенная больница»: «Дверь больницы» переносит в огромную заброшенную больницу — своё место в измерении Края
// (далеко от Луны и Жёлтых коридоров). Больница строится скриптом кусками 16×16, пока игрок рядом: коридоры с мигающим светом,
// палаты с кроватями, кладовые, операционные, рентген, регистратура и запертый кабинет главврача.
// Квест «Финальный побег»: ключ-карта в одном из шкафов → 4 записки с загадками (цифры кода) → пульт в кабинете главврача →
// двери открываются на 2 минуты, просыпается Главврач (босс) — беги к главному выходу!
// Хоррор-монстры: Медсестра-призрак (приходит, когда гаснет свет, замирает под взглядом), Санитар (медленный и сильный,
// не видит тех, кто спрятался в шкафчике), Пациент из-под кровати (боится света), Главврач (босс финала).
(function () {
  const AD = MC.addons, DECO = MC.deco, R = MC.r3d, SK = MC.skins, HS = MC.hospital = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';

  // ---------- текстуры 16×16 ----------
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  const rgb = (r, g, b) => 'rgb(' + cl(r) + ',' + cl(g) + ',' + cl(b) + ')';
  const px16 = (fn, seed) => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng(seed); for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { x.fillStyle = fn(i, y, r); x.fillRect(i, y, 1, 1); } return c; };
  const draw = (c, rows, pal, ox, oy) => { const x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i + (ox || 0), y + (oy || 0), 1, 1); } }); return c; };
  // белый кафель с серыми швами, грязью внизу и трещиной
  const tile = () => {
    const c = px16((i, y, r) => { if (i % 4 === 0 || y % 4 === 0) return rgb(140 + (r() - 0.5) * 10, 144 + (r() - 0.5) * 10, 134); const n = (r() - 0.5) * 8, g = y > 9 && r() < 0.3 ? -22 : 0; return rgb(220 + n + g, 224 + n + g, 212 + n + g * 1.3); }, 'hptile');
    const x = c.getContext('2d'); x.fillStyle = '#5a5a50'; for (const [a, b] of [[9, 5], [10, 6], [10, 7], [11, 7], [12, 8]]) x.fillRect(a, b, 1, 1);
    x.fillStyle = 'rgba(120,100,60,.35)'; x.fillRect(1, 13, 3, 2); x.fillRect(13, 9, 2, 3); return c;
  };
  const TEX = {
    hosp_tile: tile,
    // крашеная стена: облезлая зелёная краска, потёки и куски штукатурки
    hosp_paint: () => px16((i, y, r) => { const n = (r() - 0.5) * 10; if (r() < 0.06) return rgb(196 + n, 190 + n, 170); if ((i === 4 || i === 11) && y > 4 && r() < 0.7) return rgb(62 + n, 96 + n, 80 + n); return rgb(78 + n, 122 + n, 104 + n); }, 'hppaint'),
    // линолеум «шашечкой», грязный
    hosp_floor: () => px16((i, y, r) => { const sq = ((i >> 3) + (y >> 3)) % 2 === 0, n = (r() - 0.5) * 12, dirt = r() < 0.1 ? -26 : 0, b = sq ? [176, 180, 168] : [102, 118, 106]; return rgb(b[0] + n + dirt, b[1] + n + dirt, b[2] + n + dirt); }, 'hpfloor'),
    // потолочные панели с рыжими пятнами от воды
    hosp_ceiling: () => px16((i, y, r) => { if (i === 0 || y === 0) return rgb(128, 128, 120); const n = (r() - 0.5) * 8, st = Math.hypot(i - 10, y - 9) < 3.2 + r() * 0.8; return st ? rgb(168 + n, 146 + n, 104 + n) : rgb(194 + n, 194 + n, 184 + n); }, 'hpceil'),
    // кафель с красным отпечатком ладони и потёками
    hosp_scrawl: () => draw(tile(), ['....x.x.x.......', '....x.x.x.x.....', '..x.x.x.x.x.....', '..x.xxxxxxx.....', '..xxxxxxxxx.....', '...xxxxxxxx.....', '...xxxxxxx......', '....xxxxx.......', '....xxdxx.......', '.....d.d........', '.....d..........', '.....d....d.....', '..........d.....'], { x: '#7e0e0e', d: '#9a1a14' }, 3, 1),
    hosp_note_paper: () => { const c = px16((i, y, r) => i === 2 ? rgb(214, 120, 120) : rgb(232 + (r() - 0.5) * 8, 226 + (r() - 0.5) * 8, 200), 'hpnote'), x = c.getContext('2d'), r = MC.rng('hpnote2'); x.fillStyle = '#2a2a4a'; for (let y = 2; y < 14; y += 2) { const w = 5 + Math.floor(r() * 8); x.fillRect(4, y, w, 1); } x.fillStyle = 'rgba(120,20,20,.45)'; x.fillRect(11, 11, 3, 3); return c; },
    // рентгеновский снимок грудной клетки
    hosp_xray: () => {
      const c = px16((i, y, r) => rgb(18 + r() * 10, 30 + r() * 12, 52 + r() * 14), 'hpxray'), x = c.getContext('2d');
      x.fillStyle = '#c8e4ff'; x.fillRect(7, 1, 2, 14); // позвоночник
      for (const y of [3, 5, 7, 9, 11]) { x.fillRect(3, y, 4, 1); x.fillRect(9, y, 4, 1); x.fillRect(2, y + 1, 1, 1); x.fillRect(13, y + 1, 1, 1); }
      x.fillStyle = '#7aa8d8'; x.fillRect(4, 13, 8, 1); x.fillStyle = 'rgba(200,230,255,.45)'; x.fillRect(5, 0, 6, 1); return c;
    },
    hosp_cross: () => { const c = px16(() => '#eeeeea', 'hpcross'), x = c.getContext('2d'); x.fillStyle = '#c81e1e'; x.fillRect(6, 2, 4, 12); x.fillRect(2, 6, 12, 4); return c; },
    // табличка над главным выходом: красная с замком (заперто) и зелёная с человечком (открыто)
    hosp_exit_red: () => draw(px16(() => '#b81818', 'hpexr'), ['......wwww......', '.....w....w.....', '.....w....w.....', '....wwwwwwww....', '....wwwwwwww....', '....www..www....', '....wwww.www....', '....wwww.www....', '....wwwwwwww....'], { w: '#ffffff' }, 0, 3),
    hosp_exit_green: () => {
      const c = px16(() => '#1f9a4a', 'hpexg'), x = c.getContext('2d'); x.fillStyle = '#ffffff';
      for (const [a, b, w, h] of [[4, 3, 2, 2], [3, 5, 4, 1], [2, 6, 1, 1], [7, 6, 1, 1], [4, 6, 2, 3], [3, 9, 4, 1], [3, 10, 1, 1], [6, 10, 1, 1], [2, 11, 1, 2], [7, 11, 1, 2]]) x.fillRect(a, b, w, h);
      for (let r = 4; r <= 12; r++) { const w = 4 - Math.abs(r - 8); if (w > 0) x.fillRect(10, r, w, 1); } x.fillRect(8, 7, 2, 3); return c;
    }
  };
  HS.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]());

  // ---------- модели (перед к +z) ----------
  const MET = 'c:#a7afb0', MDK = 'c:#4a4e50';
  // табло 7 сегментов: сетка 5×7 клеток (каждый сегмент — своя клетка, чтобы в картинке ничего не перекрывалось)
  const GX = [-0.3, -0.2, -0.14, 0.14, 0.2, 0.3], GY = [0.05, 0.15, 0.21, 0.46, 0.52, 0.76, 0.82, 0.93];
  const SEG = { a: [2, 5], b: [3, 4], c: [3, 2], d: [2, 1], e: [1, 2], f: [1, 4], g: [2, 3] };
  const DIG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  const MD = HS.models = {
    // лампа дневного света под потолком: 0 — выключена, 1 — горит, 2 — аварийная красная
    lamp: mode => { const t = mode === 2 ? 'n:#ff3a2a' : mode === 1 ? 'n:#f2fff6' : 'c:#6a6e68'; return [B(-0.46, 0.9, -0.18, 0.92, 0.1, 0.36, 'c:#c4c8c0'), B(-0.44, 0.84, -0.14, 0.88, 0.06, 0.1, t), B(-0.44, 0.84, 0.04, 0.88, 0.06, 0.1, t), B(-0.46, 0.83, -0.18, 0.04, 0.07, 0.36, 'c:#a8aca4'), B(0.42, 0.83, -0.18, 0.04, 0.07, 0.36, 'c:#a8aca4'), B(-0.3, 0.83, -0.02, 0.6, 0.02, 0.04, 'c:#8a8e88')]; },
    // больничная кровать: железная рама на колёсиках, матрас, подушка, одеяло, табличка пациента
    bed: () => [
      B(-0.4, 0.06, -0.52, 0.06, 0.34, 0.06, MET), B(0.34, 0.06, -0.52, 0.06, 0.34, 0.06, MET), B(-0.4, 0.06, 0.82, 0.06, 0.34, 0.06, MET), B(0.34, 0.06, 0.82, 0.06, 0.34, 0.06, MET),
      B(-0.41, 0, -0.53, 0.08, 0.07, 0.08, MDK), B(0.33, 0, -0.53, 0.08, 0.07, 0.08, MDK), B(-0.41, 0, 0.81, 0.08, 0.07, 0.08, MDK), B(0.33, 0, 0.81, 0.08, 0.07, 0.08, MDK),
      B(-0.42, 0.38, -0.55, 0.84, 0.05, 1.43, MET), B(-0.4, 0.43, -0.53, 0.8, 0.12, 1.39, 'c:#d6d0bc'), B(-0.28, 0.55, -0.5, 0.56, 0.09, 0.3, 'c:#ebe6d8'),
      B(-0.41, 0.5, -0.16, 0.82, 0.11, 1.02, 'c:#7e9c9a'), B(-0.42, 0.36, -0.16, 0.02, 0.22, 1.0, 'c:#6e8a88'), B(0.4, 0.36, -0.16, 0.02, 0.22, 1.0, 'c:#6e8a88'), B(-0.05, 0.611, 0.22, 0.24, 0.005, 0.18, 'c:#6a3a2a'),
      B(-0.42, 0.38, -0.6, 0.06, 0.6, 0.05, MET), B(0.36, 0.38, -0.6, 0.06, 0.6, 0.05, MET), B(-0.42, 0.92, -0.6, 0.84, 0.06, 0.05, MET), B(-0.36, 0.62, -0.59, 0.72, 0.04, 0.03, MET),
      B(-0.42, 0.38, 0.86, 0.06, 0.36, 0.05, MET), B(0.36, 0.38, 0.86, 0.06, 0.36, 0.05, MET), B(-0.42, 0.7, 0.86, 0.84, 0.05, 0.05, MET), B(-0.12, 0.5, 0.905, 0.24, 0.16, 0.01, 'c:#e8e4d0')
    ],
    // каталка: высокая рама на колёсах, под простынёй кто-то лежит
    gurney: () => {
      const l = [B(-0.28, 0.68, -0.72, 0.56, 0.05, 1.44, MET), B(-0.26, 0.73, -0.7, 0.52, 0.06, 1.4, 'c:#dcd8cc'), B(-0.27, 0.79, -0.68, 0.54, 0.03, 1.36, 'c:#f0eee6'),
        B(-0.14, 0.82, -0.56, 0.28, 0.14, 0.3, 'c:#eceae2'), B(-0.19, 0.82, -0.2, 0.38, 0.12, 0.62, 'c:#eceae2'), B(-0.16, 0.82, 0.44, 0.12, 0.08, 0.2, 'c:#eceae2'), B(0.04, 0.82, 0.44, 0.12, 0.08, 0.2, 'c:#eceae2'),
        B(-0.27, 0.6, -0.7, 0.54, 0.03, 1.4, MET), B(0.26, 0.72, -0.4, 0.03, 0.22, 0.03, MET), B(0.26, 0.72, 0.4, 0.03, 0.22, 0.03, MET), B(0.26, 0.92, -0.4, 0.03, 0.03, 0.83, MET), B(-0.06, 0.82, 0.05, 0.14, 0.005, 0.12, 'c:#8a2a20')];
      for (const x of [-0.26, 0.21]) for (const z of [-0.66, 0.61]) { l.push(B(x, 0.08, z, 0.05, 0.6, 0.05, MET)); l.push(B(x - 0.02, 0, z - 0.02, 0.09, 0.09, 0.09, MDK)); }
      return l;
    },
    // шкаф с лекарствами: полный (стеклянные дверцы, пузырьки на полках) и пустой (дверцы нараспашку)
    cabinet: full => {
      const W = 'c:#dfe2dc', l = [B(-0.42, 0, -0.48, 0.84, 0.06, 0.46, W), B(-0.42, 1.64, -0.48, 0.84, 0.06, 0.46, W), B(-0.42, 0.06, -0.48, 0.04, 1.58, 0.46, W), B(0.38, 0.06, -0.48, 0.04, 1.58, 0.46, W),
        B(-0.38, 0.06, -0.48, 0.76, 1.58, 0.03, 'c:#c4c8c2'), B(-0.38, 0.5, -0.45, 0.76, 0.03, 0.4, W), B(-0.38, 0.95, -0.45, 0.76, 0.03, 0.4, W), B(-0.38, 1.3, -0.45, 0.76, 0.03, 0.4, W),
        B(-0.42, 0.06, -0.06, 0.84, 0.4, 0.04, W), B(-0.04, 0.2, -0.025, 0.08, 0.08, 0.02, 'c:#9a9a94'),
        B(-0.42, 1.46, -0.07, 0.84, 0.18, 0.05, W), B(-0.03, 1.48, -0.025, 0.06, 0.14, 0.01, 'c:#c81e1e'), B(-0.07, 1.52, -0.025, 0.14, 0.06, 0.01, 'c:#c81e1e')];
      if (full) {
        const C = ['c:#c43a2a', 'c:#e8e0c8', 'c:#3a7ac4', 'c:#7a4a2a', 'c:#e8c83a', 'c:#5aa05a'];
        let n = 0; for (const y of [0.53, 0.98, 1.33]) for (const x of [-0.32, -0.18, -0.02, 0.14, 0.26]) { if ((n * 7) % 5 === 3) { n++; continue; } const h = 0.1 + ((n * 3) % 4) * 0.025; l.push(B(x, y, -0.36, 0.08, h, 0.08, C[n % C.length])); l.push(B(x + 0.02, y + h, -0.34, 0.04, 0.03, 0.04, 'c:#f4f4f0')); n++; }
        for (const x of [-0.42, -0.02, 0.02, 0.38]) l.push(B(x, 0.46, -0.07, 0.04, 1.0, 0.04, W));
        l.push(B(-0.42, 0.94, -0.07, 0.4, 0.03, 0.04, W), B(0.02, 0.94, -0.07, 0.4, 0.03, 0.04, W), B(-0.1, 0.8, -0.03, 0.06, 0.1, 0.03, 'c:#9a9a94'), B(0.04, 0.8, -0.03, 0.06, 0.1, 0.03, 'c:#9a9a94'));
      } else {
        l.push(B(-0.5, 0.46, -0.06, 0.04, 1.0, 0.42, W), B(0.46, 0.46, -0.06, 0.04, 1.0, 0.42, W), B(-0.2, 0.53, -0.3, 0.16, 0.05, 0.06, 'c:#c43a2a'), B(0.1, 0.98, -0.36, 0.06, 0.12, 0.06, 'c:#e8e0c8'), B(-0.3, 0.06, -0.1, 0.1, 0.01, 0.06, 'c:#7a4a2a'));
      }
      return l;
    },
    // железный шкафчик с решёткой-щелями на дверце (внутри можно спрятаться)
    locker: () => {
      const G = 'c:#5e7a70', Gd = 'c:#4a6058', I = 'c:#1a1e1c', l = [B(-0.42, 0, -0.45, 0.84, 0.05, 0.85, Gd), B(-0.42, 1.8, -0.45, 0.84, 0.05, 0.85, G), B(-0.42, 0.05, -0.45, 0.04, 1.75, 0.85, G), B(0.38, 0.05, -0.45, 0.04, 1.75, 0.85, G), B(-0.38, 0.05, -0.45, 0.76, 1.75, 0.04, G),
        B(-0.379, 0.05, -0.41, 0.01, 1.75, 0.76, I), B(0.369, 0.05, -0.41, 0.01, 1.75, 0.76, I), B(-0.37, 0.05, -0.41, 0.74, 1.75, 0.01, I), B(-0.37, 0.051, -0.41, 0.74, 0.01, 0.76, I),
        B(-0.38, 0.05, 0.36, 0.76, 1.28, 0.04, G), B(-0.38, 1.75, 0.36, 0.76, 0.05, 0.04, G), B(0.24, 0.82, 0.4, 0.06, 0.18, 0.03, 'c:#c8ccc4'), B(-0.16, 1.18, 0.401, 0.32, 0.09, 0.005, 'c:#d8d0a0'), B(-0.3, 0.3, 0.401, 0.12, 0.08, 0.005, 'c:#6a3a2a')];
      for (const y of [1.37, 1.47, 1.57, 1.67]) l.push(B(-0.38, y, 0.36, 0.76, 0.05, 0.04, G));
      return l;
    },
    note: () => [B(-0.2, 0.25, -0.5, 0.4, 0.5, 0.015, { pz: 'hosp_note_paper', side: 'c:#e0d8c0' }), B(-0.07, 0.71, -0.49, 0.14, 0.05, 0.012, 'c:#c8c4b0')],
    // старая дверь больницы: две створки, доски крест-накрест, табличка с красным крестом
    door: () => [B(-0.5, 0, -0.5, 0.08, 1.85, 0.22, 'c:#6a5640'), B(0.42, 0, -0.5, 0.08, 1.85, 0.22, 'c:#6a5640'), B(-0.42, 1.62, -0.5, 0.84, 0.23, 0.22, 'c:#6a5640'),
      B(-0.42, 0, -0.44, 0.42, 1.62, 0.08, 'c:#5f7d6e'), B(0, 0, -0.44, 0.42, 1.62, 0.08, 'c:#4f6a5c'), B(-0.34, 0.92, -0.36, 0.26, 0.5, 0.01, 'c:#1c2422'), B(0.08, 0.92, -0.36, 0.26, 0.5, 0.01, 'c:#1c2422'),
      B(-0.07, 0.7, -0.36, 0.04, 0.14, 0.03, 'c:#b0a890'), B(0.03, 0.7, -0.36, 0.04, 0.14, 0.03, 'c:#b0a890'), B(-0.48, 0.55, -0.36, 0.96, 0.12, 0.04, 'c:#7a5a36'), B(-0.46, 1.12, -0.36, 0.92, 0.12, 0.04, 'c:#6e5030'),
      B(-0.42, 0.59, -0.32, 0.03, 0.03, 0.01, 'c:#8a8a8a'), B(0.39, 0.59, -0.32, 0.03, 0.03, 0.01, 'c:#8a8a8a'), B(-0.4, 1.16, -0.32, 0.03, 0.03, 0.01, 'c:#8a8a8a'), B(0.37, 1.16, -0.32, 0.03, 0.03, 0.01, 'c:#8a8a8a'),
      B(-0.17, 1.65, -0.29, 0.34, 0.18, 0.02, { pz: 'hosp_cross', side: 'c:#e8e8e8' })],
    // главный выход: широкие двойные двери со штангами; запертый — на цепи с замком и красной табличкой
    exit: locked => {
      const F = 'c:#5a6066', D = 'c:#8a949a', l = [B(-0.92, 0, -0.5, 0.08, 1.86, 0.2, F), B(0.84, 0, -0.5, 0.08, 1.86, 0.2, F), B(-0.84, 1.6, -0.5, 1.68, 0.26, 0.2, F),
        B(-0.84, 0, -0.46, 0.83, 1.6, 0.07, D), B(0.01, 0, -0.46, 0.83, 1.6, 0.07, D), B(-0.7, 0.8, -0.39, 0.55, 0.62, 0.01, 'c:#24343a'), B(0.15, 0.8, -0.39, 0.55, 0.62, 0.01, 'c:#24343a'),
        B(-0.78, 0.66, -0.41, 0.72, 0.05, 0.06, 'c:#c8ccce'), B(0.06, 0.66, -0.41, 0.72, 0.05, 0.06, 'c:#c8ccce'), B(-0.3, 1.63, -0.31, 0.6, 0.2, 0.02, { pz: locked ? 'hosp_exit_red' : 'hosp_exit_green', side: 'c:#e8e8e8' })];
      if (locked) { for (let k = 0; k < 11; k++) l.push(B(-0.62 + k * 0.115, k % 2 ? 0.72 : 0.71, -0.37, 0.1, k % 2 ? 0.03 : 0.05, k % 2 ? 0.05 : 0.03, 'c:#9a9aa0')); l.push(B(-0.08, 0.5, -0.37, 0.16, 0.17, 0.06, 'c:#c8a030'), B(-0.05, 0.67, -0.355, 0.1, 0.06, 0.03, 'c:#c0c0c4'), B(-0.015, 0.55, -0.305, 0.03, 0.05, 0.005, 'c:#2a2a2a')); }
      return l;
    },
    // дверь кабинета главврача: замок по ключ-карте; открытая — створка распахнута внутрь
    keydoor: open => {
      const F = 'c:#6a5a48', Dw = 'c:#8a6a4a', l = [B(-0.5, 0, -0.5, 0.1, 1.86, 1, F), B(0.4, 0, -0.5, 0.1, 1.86, 1, F), B(-0.4, 1.76, -0.5, 0.8, 0.1, 1, F),
        B(0.41, 0.82, 0.5, 0.08, 0.22, 0.04, 'c:#1a1a1a'), B(0.43, 1.0, 0.54, 0.04, 0.03, 0.01, open ? 'n:#3aff5a' : 'n:#ff3030'), B(0.425, 0.86, 0.54, 0.05, 0.08, 0.005, 'c:#3a3a3a')];
      if (open) l.push(B(-0.4, 0, -0.86, 0.07, 1.76, 0.82, Dw), B(-0.33, 0.85, -0.5, 0.03, 0.06, 0.08, 'c:#c8a040'));
      else l.push(B(-0.4, 0, -0.04, 0.8, 1.76, 0.08, Dw), B(-0.3, 0.2, 0.04, 0.6, 0.6, 0.01, 'c:#7a5a3a'), B(-0.3, 0.95, 0.04, 0.6, 0.6, 0.01, 'c:#7a5a3a'), B(-0.2, 1.62, 0.045, 0.4, 0.1, 0.01, 'c:#c8a040'), B(0.26, 0.82, 0.04, 0.08, 0.04, 0.06, 'c:#c8a040'));
      return l;
    },
    // табло кодового замка: красные светящиеся сегменты
    digit: d => {
      const on = DIG[d % 10], l = [B(-0.34, 0.01, -0.5, 0.04, 0.96, 0.05, 'c:#7a8084'), B(0.3, 0.01, -0.5, 0.04, 0.96, 0.05, 'c:#7a8084'), B(-0.3, 0.93, -0.5, 0.6, 0.04, 0.05, 'c:#7a8084'), B(-0.3, 0.01, -0.5, 0.6, 0.04, 0.05, 'c:#7a8084')];
      for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 7; cy++) {
        const sg = Object.keys(SEG).find(k => SEG[k][0] === cx && SEG[k][1] === cy), lit = sg && on.indexOf(sg) >= 0;
        l.push(B(GX[cx], GY[cy], -0.5, GX[cx + 1] - GX[cx], GY[cy + 1] - GY[cy], lit ? 0.08 : sg ? 0.035 : 0.03, lit ? 'n:#ff2a1a' : sg ? 'c:#3a1412' : 'c:#140a0a'));
      }
      return l;
    },
    // рентген-экран: светящийся снимок на стене
    xray: () => [B(-0.46, 0.22, -0.5, 0.92, 0.74, 0.06, 'c:#d6dad6'), B(-0.42, 0.26, -0.44, 0.84, 0.66, 0.01, { pz: 'hosp_xray', side: 'c:#cfe6ff' }), B(-0.08, 0.9, -0.44, 0.16, 0.05, 0.03, 'c:#2a2a2a'), B(0.3, 0.16, -0.47, 0.1, 0.06, 0.04, 'c:#3a3a3a')],
    // стойка регистратуры со старым монитором, бумагами и звонком
    desk: () => [B(-0.5, 0, -0.28, 1, 0.92, 0.56, 'c:#8c6c4e'), B(-0.5, 0.92, -0.34, 1, 0.05, 0.7, 'c:#c8bca4'), B(-0.5, 0.06, 0.28, 1, 0.8, 0.02, 'c:#7a5c40'),
      B(-0.34, 0.97, -0.26, 0.34, 0.28, 0.26, 'c:#c4bca0'), B(-0.3, 1.01, 0.0, 0.26, 0.2, 0.01, 'n:#4ae08a'), B(-0.24, 0.97, -0.3, 0.14, 0.12, 0.06, 'c:#c4bca0'),
      B(0.1, 0.97, -0.12, 0.26, 0.01, 0.32, 'c:#efe8d4'), B(0.14, 0.98, -0.08, 0.2, 0.01, 0.24, 'c:#e0d8c0'), B(0.32, 0.97, 0.2, 0.08, 0.06, 0.08, 'c:#c8a040'), B(0.345, 1.03, 0.225, 0.03, 0.02, 0.03, 'c:#2a2a2a')]
  };

  // ---------- скины монстров 64×64 ----------
  const paint = (c, part, face, lx, ly, col) => { const [u, v, w, h] = SK.rect(part, face); if (lx < 0 || ly < 0 || lx >= w || ly >= h) return; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(u + lx, v + ly, 1, 1); };
  const grime = (c, seed, col, n) => { const r = MC.rng(seed); for (let k = 0; k < n; k++) { const part = ['body', 'rleg', 'lleg', 'rarm', 'larm', 'head'][Math.floor(r() * 6)], face = ['front', 'left', 'right', 'back'][Math.floor(r() * 4)], [, , w, h] = SK.rect(part, face); paint(c, part, face, Math.floor(r() * w), Math.floor(r() * h), col); } return c; };
  HS.skins = {
    // медсестра-призрак: белый халат и чепчик с крестом, тёмные волосы, пустые глаза
    nurse: () => {
      const c = SK.clone(SK.make({ seed: 'hp-nurse', skin: '#d6dce6', hair: '#22222a', hairStyle: 'long', eyes: '#060608', eyeStyle: 'dark', brows: false, mouth: 'open', top: { style: 'dress', color: '#e8ecf0', color2: '#d4dae0' }, pants: '#d6dce6', shoes: '#e8ecf0' }));
      for (let x = 1; x < 7; x++) for (let y = 0; y < 2; y++) paint(c, 'hat', 'front', x, y, '#f4f6f8');
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (y < 5) paint(c, 'hat', 'top', x, y, '#f4f6f8');
      paint(c, 'hat', 'front', 3, 0, '#c81e1e'); paint(c, 'hat', 'front', 4, 0, '#c81e1e'); paint(c, 'hat', 'front', 3, 1, '#c81e1e'); paint(c, 'hat', 'front', 4, 1, '#c81e1e');
      for (const [x, y] of [[1, 5], [2, 5], [5, 5], [6, 5], [1, 6], [6, 6]]) paint(c, 'head', 'front', x, y, '#9aa0b0');
      for (let y = 2; y < 6; y++) paint(c, 'body', 'front', 3, y, '#c81e1e'); paint(c, 'body', 'front', 2, 3, '#c81e1e'); paint(c, 'body', 'front', 4, 3, '#c81e1e');
      return grime(c, 'hp-ng', '#8e96a4', 40);
    },
    // санитар: серо-зелёная кожа, мятая форма, маска на лице, жёлтые глаза, пятна
    orderly: () => {
      const c = SK.clone(SK.make({ seed: 'hp-ord', skin: '#7a8a72', hairStyle: 'bald', eyes: '#ffd23a', eyeStyle: 'glow', brows: false, mouth: 'none', top: { style: 'tshirt', color: '#8eb0a0' }, pants: '#7a9e8e', shoes: '#2a2a2a', gloves: '#c8d0b8' }));
      for (let x = 0; x < 8; x++) for (const y of [5, 6, 7]) paint(c, 'head', 'front', x, y, y === 5 ? '#a8c4d8' : '#b8d2e4');
      paint(c, 'head', 'left', 0, 6, '#e8e8e8'); paint(c, 'head', 'right', 7, 6, '#e8e8e8');
      for (let y = 0; y < 12; y++) { paint(c, 'body', 'front', 0, y, '#7a9e8e'); paint(c, 'body', 'front', 7, y, '#7a9e8e'); }
      return grime(c, 'hp-og', '#5a3424', 70);
    },
    // пациент из-под кровати: бледный, голубая больничная рубашка в горошек, всклокоченные волосы
    crawler: () => {
      const c = SK.clone(SK.make({ seed: 'hp-cr', skin: '#cfcdb8', hair: '#3a3428', hairStyle: 'curly', eyes: '#f0f0e8', eyeStyle: 'glow', brows: false, mouth: 'teeth', top: { style: 'dress', color: '#9cc0d4', color2: '#86aac0' }, pants: '#cfcdb8', shoes: '#cfcdb8' }));
      const r = MC.rng('hp-dots'); for (let k = 0; k < 26; k++) { const f = ['front', 'back', 'left', 'right'][k % 4], [, , w, h] = SK.rect('body', f); paint(c, 'body', f, Math.floor(r() * w), Math.floor(r() * h), '#e8f2f6'); }
      for (const p of ['rarm', 'larm']) for (let y = 4; y < 12; y++) if (y % 3 === 0) paint(c, p, 'front', 1, y, '#e8e4d8');
      return grime(c, 'hp-cg', '#6a5a44', 50);
    },
    // главврач: белый халат, стетоскоп, налобное зеркало, красные глаза, синие перчатки
    doctor: () => {
      const c = SK.clone(SK.make({ seed: 'hp-doc', skin: '#a8a89a', hairStyle: 'bald', eyes: '#ff2a1a', eyeStyle: 'glow', brows: false, mouth: 'teeth', top: { style: 'suit', color: '#ececea', color2: '#3a3a44' }, pants: '#3a3a44', shoes: '#1a1a1a', gloves: '#4a7ac0', necklace: '#2a2a2a' }));
      for (const [x, y] of [[3, 0], [4, 0], [2, 1], [3, 1], [4, 1], [5, 1], [3, 2], [4, 2]]) paint(c, 'hat', 'front', x, y, '#d8dde4'); paint(c, 'hat', 'front', 3, 1, '#ffffff');
      for (let x = 0; x < 8; x++) paint(c, 'hat', 'front', x, 3, '#6a6a6a');
      for (let y = 4; y < 10; y++) paint(c, 'body', 'front', 1, y, '#2a2a2a'); paint(c, 'body', 'front', 1, 10, '#b8b8c0'); paint(c, 'body', 'front', 6, 2, '#3a6ad8'); paint(c, 'body', 'front', 6, 3, '#3a6ad8');
      return grime(c, 'hp-dg', '#7a1a14', 34);
    }
  };

  // ---------- блоки ----------
  const NAMES = { tile: 'Кафельная стена', paint: 'Крашеная стена', floor: 'Больничный пол', ceiling: 'Больничный потолок', scrawl: 'Стена с надписью' };
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_hospital';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
    const block = (k, name, comps, o) => {
      o = o || {}; const id = P + 'hosp_' + k, desc = Object.assign({ identifier: id, menu_category: { category: o.cat || 'construction' } }, o.desc || {});
      const B0 = { description: desc, components: Object.assign({ 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 4 } }, comps) };
      if (o.perms) B0.permutations = o.perms;
      bp['blocks/mchub_hp_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'stone' }; lang.push('tile.' + id + '.name=' + name);
      bp['recipes/mchub_hp_' + k + '.json'] = shapeless(id + '_recipe', o.rec, id, o.n);
    };
    // стены, пол, потолок — целые кубики (их в больнице тысячи)
    const cube = (k, map, sound, rec, n) => {
      const t = 'mchub_hp_' + k; rp['textures/blocks/' + t + '.png'] = MC.canvasPNG(TEX['hosp_' + k]()); terrain[t] = { textures: 'textures/blocks/' + t };
      block(k, NAMES[k], { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: t, render_method: 'opaque' } }, 'minecraft:map_color': map }, { sound, rec, n, hard: 1.5 });
    };
    cube('tile', '#dcdfd8', 'stone', [['minecraft:stone', 2], ['minecraft:white_dye', 1], ['minecraft:clay_ball', 1]], 4);
    cube('paint', '#4e7a68', 'stone', [['minecraft:stone', 2], ['minecraft:green_dye', 1]], 4);
    cube('floor', '#9aa294', 'stone', [['minecraft:stone', 2], ['minecraft:gray_dye', 1], ['minecraft:white_dye', 1]], 4);
    cube('ceiling', '#bcbcb2', 'stone', [['minecraft:stone', 2], ['minecraft:bone_meal', 1], ['minecraft:gravel', 1]], 4);
    cube('scrawl', '#dcdfd8', 'stone', [[P + 'hosp_tile', 1], ['minecraft:red_dye', 1]], 1);
    // 3D-блоки
    const g3 = (k, model, max) => { descs.push(DECO.geo('mchub_hp_' + k, DECO.fitModel(model, max || 1.8), at)); return 'geometry.mchub_hp_' + k; };
    const FULL = { origin: [-8, 0, -8], size: [16, 16, 16] }, MID = { origin: [-7, 0, -7], size: [14, 16, 14] };
    const st = (k, v) => "q.block_state('" + k + "') == " + (typeof v === 'string' ? "'" + v + "'" : v);
    const gl1 = g3('lamp', MD.lamp(1)), gl0 = g3('lamp_off', MD.lamp(0)), gl2 = g3('lamp_red', MD.lamp(2));
    block('lamp', 'Мигающая лампа', {
      'minecraft:geometry': gl1, 'minecraft:material_instances': mat, 'minecraft:light_emission': 14, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-8, 13, -8], size: [16, 3, 16] }, 'minecraft:map_color': '#f2fff6'
    }, { desc: { traits: TRAIT, states: { 'mchub:on': [1, 0, 2] } }, perms: ROT.concat([{ condition: st('mchub:on', 0), components: { 'minecraft:geometry': gl0, 'minecraft:light_emission': 0 } }, { condition: st('mchub:on', 2), components: { 'minecraft:geometry': gl2, 'minecraft:light_emission': 9 } }]), hard: 0.4, sound: 'glass', rec: [['minecraft:glass_pane', 2], ['minecraft:glowstone_dust', 1], ['minecraft:redstone', 1]], n: 2 });
    block('bed', 'Больничная кровать', { 'minecraft:geometry': g3('bed', MD.bed()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': { origin: [-7, 0, -8], size: [14, 10, 16] }, 'minecraft:selection_box': { origin: [-7, 0, -8], size: [14, 10, 16] }, 'minecraft:map_color': '#7e9c9a' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 0.8, sound: 'metal', rec: [['minecraft:iron_ingot', 2], ['minecraft:white_wool', 2], ['minecraft:light_blue_wool', 1]] });
    block('gurney', 'Каталка', { 'minecraft:geometry': g3('gurney', MD.gurney()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': { origin: [-5, 0, -8], size: [10, 15, 16] }, 'minecraft:selection_box': { origin: [-5, 0, -8], size: [10, 15, 16] }, 'minecraft:map_color': '#dcd8cc' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 0.8, sound: 'metal', rec: [['minecraft:iron_ingot', 3], ['minecraft:white_wool', 1], ['minecraft:iron_nugget', 2]] });
    const gcf = g3('cabinet', MD.cabinet(true)), gce = g3('cabinet_open', MD.cabinet(false));
    block('cabinet', 'Шкаф с лекарствами', { 'minecraft:geometry': gcf, 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': MID, 'minecraft:selection_box': MID, 'minecraft:map_color': '#dfe2dc' },
      { desc: { traits: TRAIT, states: { 'mchub:full': [false, true] } }, perms: ROT.concat([{ condition: "!q.block_state('mchub:full')", components: { 'minecraft:geometry': gce } }]), hard: 1, sound: 'metal', rec: [['minecraft:iron_ingot', 3], ['minecraft:glass_pane', 2], ['minecraft:red_dye', 1]] });
    block('locker', 'Шкафчик', { 'minecraft:geometry': g3('locker', MD.locker(), 1.86), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': false, 'minecraft:selection_box': MID, 'minecraft:map_color': '#5e7a70' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 1.2, sound: 'metal', rec: [['minecraft:iron_ingot', 4], ['minecraft:green_dye', 1], ['minecraft:iron_bars', 1]] });
    block('note', 'Записка из больницы', { 'minecraft:geometry': g3('note', MD.note()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-6, 3, -6], size: [12, 10, 12] }, 'minecraft:map_color': '#e8e2cc' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 0.2, sound: 'wood', rec: [['minecraft:paper', 2], ['minecraft:red_dye', 1]], n: 2 });
    block('door', 'Дверь больницы', { 'minecraft:geometry': g3('door', MD.door(), 1.86), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#5f7d6e' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 1.5, sound: 'wood', rec: [['minecraft:oak_planks', 4], ['minecraft:red_dye', 1], ['minecraft:ender_pearl', 1]] });
    const gxl = g3('exit', MD.exit(true), 1.86), gxo = g3('exit_open', MD.exit(false), 1.86);
    block('exit', 'Главный выход', { 'minecraft:geometry': gxl, 'minecraft:material_instances': mat, 'minecraft:light_emission': 6, 'minecraft:light_dampening': 0, 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#8a949a' },
      { desc: { traits: TRAIT, states: { 'mchub:locked': [true, false] } }, perms: ROT.concat([{ condition: "!q.block_state('mchub:locked')", components: { 'minecraft:geometry': gxo, 'minecraft:collision_box': false } }]), hard: 2, sound: 'metal', rec: [['minecraft:iron_ingot', 3], ['minecraft:iron_door', 1], ['minecraft:ender_pearl', 1]] });
    const gkc = g3('keydoor', MD.keydoor(false), 1.86), gko = g3('keydoor_open', MD.keydoor(true), 1.86);
    block('keydoor', 'Дверь с ключ-картой', { 'minecraft:geometry': gkc, 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#8a6a4a' },
      { desc: { traits: TRAIT, states: { 'mchub:open': [false, true] } }, perms: ROT.concat([{ condition: "q.block_state('mchub:open')", components: { 'minecraft:geometry': gko, 'minecraft:collision_box': false } }]), hard: 2, sound: 'wood', rec: [['minecraft:oak_door', 1], ['minecraft:iron_ingot', 1], ['minecraft:redstone', 1]] });
    const gd = []; for (let k = 0; k < 10; k++) gd.push(g3('digit_' + k, MD.digit(k)));
    block('digit', 'Кодовый замок', { 'minecraft:geometry': gd[0], 'minecraft:material_instances': mat, 'minecraft:light_emission': 4, 'minecraft:light_dampening': 0, 'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-6, 0, -6], size: [12, 16, 12] }, 'minecraft:map_color': '#1e2224' },
      { desc: { traits: TRAIT, states: { 'mchub:d': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] } }, perms: ROT.concat(gd.slice(1).map((g, k) => ({ condition: st('mchub:d', k + 1), components: { 'minecraft:geometry': g } }))), hard: 0.6, sound: 'metal', rec: [['minecraft:redstone', 2], ['minecraft:stone_button', 1], ['minecraft:glass_pane', 1]] });
    block('xray', 'Рентген-экран', { 'minecraft:geometry': g3('xray', MD.xray()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 8, 'minecraft:light_dampening': 0, 'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-7, 3, -7], size: [14, 12, 14] }, 'minecraft:map_color': '#cfe6ff' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 0.6, sound: 'glass', rec: [['minecraft:glass_pane', 1], ['minecraft:bone', 2], ['minecraft:glowstone_dust', 1]] });
    block('desk', 'Стойка регистратуры', { 'minecraft:geometry': g3('desk', MD.desk()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 3, 'minecraft:light_dampening': 0, 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#8c6c4e' },
      { desc: { traits: TRAIT }, perms: ROT, hard: 1, sound: 'wood', rec: [['minecraft:oak_planks', 3], ['minecraft:paper', 2], ['minecraft:redstone', 1]] });
    rp['models/blocks/mchub_hospital.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'hospital:blocks', bp, rp, terrain, blocks, lang };
  }

  // ---------- предметы: ключ-карта, бинт, успокоительное ----------
  const pix = (rows, pal, dy) => draw(MC.canvas(16, 16), rows, pal, 0, dy || 0);
  HS.icons = {
    hosp_keycard: () => pix(['.oooooooooooooo.', '.owwwwwwwwwwwwo.', '.obbbbbbbbbbbbo.', '.owwwwwwwwwwwwo.', '.owyywwkkkkkkwo.', '.owyywwwwwwwwwo.', '.owwwwwkkkkkwwo.', '.owwwwwwwwwwwwo.', '.oooooooooooooo.'], { o: '#2a2a3a', w: '#eef0f2', b: '#2a6ad8', y: '#e8c040', k: '#8a8a9a' }, 4),
    hosp_bandage: () => pix(['....oooooo......', '...owwwwwwo.....', '..owwggggwwo....', '..owgwwwwgwo....', '..owgwggwgwo....', '..owgwwwwgwo....', '..owwggggwwo....', '...owwwwwwo.....', '....owwwwwwwwwo.', '.....oooowwwwwo.', '.........ooooo..'], { o: '#6a6a60', w: '#f6f4ee', g: '#d8d4c8' }, 3),
    hosp_pills: () => pix(['.....oooooo.....', '.....owwwwo.....', '.....oooooo.....', '....orrrrrro....', '....orRrrrro....', '....owwwwwwo....', '....owwkwwwo....', '....owkkkwwo....', '....owwkwwwo....', '....owwwwwwo....', '....orrrrrro....', '....orrrrrro....', '....oooooooo....'], { o: '#3a2a1a', w: '#f4f0e8', r: '#e8902a', R: '#ffc070', k: '#c02a2a' }, 1)
  };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {};
    const item = (k, name, cat, comps, rec, n) => {
      const t = 'mchub_hp_i_' + k; rp['textures/items/' + t + '.png'] = MC.canvasPNG(HS.icons[k]()); itex[t] = { textures: 'textures/items/' + t };
      bp['items/mchub_hp_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': t, 'minecraft:display_name': { value: name } }, comps) } });
      bp['recipes/mchub_hp_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + k + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: P + k, count: n || 1 } } });
    };
    item('hosp_keycard', 'Ключ-карта', 'equipment', { 'minecraft:max_stack_size': 1 }, [['minecraft:gold_ingot', 1], ['minecraft:redstone', 1], ['minecraft:paper', 1]]);
    item('hosp_bandage', 'Бинт', 'items', { 'minecraft:max_stack_size': 16, 'minecraft:food': { nutrition: 0, saturation_modifier: 0, can_always_eat: true }, 'minecraft:use_modifiers': { use_duration: 1, movement_modifier: 0.5 }, 'minecraft:use_animation': 'eat' }, [['minecraft:string', 2], ['minecraft:paper', 1]], 2);
    item('hosp_pills', 'Успокоительное', 'items', { 'minecraft:max_stack_size': 16, 'minecraft:food': { nutrition: 1, saturation_modifier: 0.2, can_always_eat: true, using_converts_to: 'minecraft:glass_bottle' }, 'minecraft:use_modifiers': { use_duration: 0.8, movement_modifier: 0.6 }, 'minecraft:use_animation': 'drink' }, [['minecraft:glass_bottle', 1], ['minecraft:sugar', 1], ['minecraft:bone_meal', 1]]);
    return { id: 'hospital:items', bp, rp, itex };
  }
  // зеленоватый туман внутри больницы
  function worldPart() { return { id: 'hospital:world', rp: { 'fogs/mchub_hosp_fog.json': J(MC.fx.fog('mchub:hosp_fog', '#1c2a24', 5, 30, true)) } }; }

  // ---------- монстры ----------
  const MOBS = {
    nurse: { id: P + 'hosp_nurse', name: 'Медсестра-призрак', geo: 'humanoid', health: 20, speed: 0.3, hostile: true, damage: 3, ghost: true, egg: ['#e8ecf0', '#c81e1e'], loot: [[P + 'hosp_bandage', 0, 2]], recipe: [['minecraft:egg', 1], ['minecraft:white_dye', 1], ['minecraft:ender_pearl', 1]] },
    orderly: { id: P + 'hosp_orderly', name: 'Санитар', geo: 'humanoid', health: 40, speed: 0.21, hostile: true, damage: 6, scale: 1.25, egg: ['#8eb0a0', '#5a3424'], loot: [[P + 'hosp_pills', 0, 1], ['minecraft:rotten_flesh', 0, 2]], recipe: [['minecraft:egg', 1], ['minecraft:rotten_flesh', 2], ['minecraft:iron_ingot', 1]] },
    crawler: { id: P + 'hosp_crawler', name: 'Пациент из-под кровати', geo: 'humanoid', health: 14, speed: 0.34, hostile: true, damage: 2, scale: 0.8, egg: ['#9cc0d4', '#cfcdb8'], loot: [[P + 'hosp_bandage', 0, 1], ['minecraft:string', 0, 2]], recipe: [['minecraft:egg', 1], ['minecraft:rotten_flesh', 1], ['minecraft:string', 2]] },
    doctor: { id: P + 'hosp_doctor', name: 'Главврач', geo: 'humanoid', health: 120, speed: 0.29, hostile: true, damage: 7, scale: 1.3, egg: ['#ececea', '#ff2a1a'], loot: [['minecraft:diamond', 1, 3], ['minecraft:emerald', 2, 5], [P + 'hosp_keycard', 1, 1]], recipe: [['minecraft:egg', 1], ['minecraft:diamond', 1], ['minecraft:bone', 2]] }
  };
  function mobParts() {
    return Object.keys(MOBS).map(k => {
      const p = AD.mobPart(MOBS[k], HS.skins[k]());
      if (k === 'doctor') { // босс: полоска здоровья сверху, не отлетает
        const f = 'entities/mchub_hosp_doctor.json', j = JSON.parse(p.bp[f]), C = j['minecraft:entity'].components;
        C['minecraft:boss'] = { should_darken_sky: false, hud_range: 48, name: 'Главврач' }; C['minecraft:knockback_resistance'] = { value: 0.6 }; delete C['minecraft:despawn'];
        p.bp[f] = J(j);
      }
      return p;
    });
  }

  // ================= скрипт больницы =================
  function HOSP_SCRIPT() {
    const X0 = -560, Z0 = 720, Y = 70, S = 6, NI = 14, NJ = 10, END = 'minecraft:the_end', P = 'mchub:';
    const BW = S * NI + 1, BD = S * NJ + 1, NCX = Math.ceil(BW / 16), NCZ = Math.ceil(BD / 16); // 85×61 блок, пол на 69, потолок на 74
    const LEAD = sole('hosp');
    const endDim = () => safe(() => world.getDimension('the_end'));
    const inHosp = e => !!e && e.dimension.id === END && e.location.x >= X0 - 20 && e.location.x < X0 + BW + 20 && e.location.z >= Z0 - 20 && e.location.z < Z0 + BD + 20;
    let SEED = null;
    const seed = () => { if (SEED === null) { let s = safe(() => world.getDynamicProperty('mchub_hosp_seed')); if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('mchub_hosp_seed', s)); } SEED = s; } return SEED; };
    const hash = (x, z, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((k | 0) + 1, 2246822519) ^ seed(); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const putT = (d, x, y, z, id, st) => { const b = blockAt(d, x, y, z); if (!b) return false; try { if (st) b.setPermutation(BlockPermutation.resolve(id, st)); else b.setType(id); return true; } catch (e) { return false; } };
    const setState = (b, k, v) => { try { b.setPermutation(b.permutation.withState(k, v)); return true; } catch (e) { return false; } };
    const stateOf = (b, k, d) => safe(() => b.permutation.getState(k), d);
    const give = (p, id, n) => { try { const inv = p.getComponent('minecraft:inventory').container; const left = inv.addItem(new ItemStack(id, n || 1)); if (left) p.dimension.spawnItem(left, p.location); } catch (e) { } };
    const hasItem = (p, id) => safe(() => { const c = p.getComponent('minecraft:inventory').container; for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) return true; } return false; }, false);
    const peaceful = () => /peaceful/i.test(String(safe(() => world.getDifficulty(), '')));
    const creative = p => safe(() => /creative/i.test(String(p.getGameMode())), false);
    const DV = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, YAW = { south: 0, west: 90, north: 180, east: -90 };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const sndAt = (p, s, v, pi) => safe(() => p.playSound(s, { volume: v, pitch: pi || 1 }));

    // ---------- план: клетки 6×6 (5 блоков комнаты + стена). C — коридор, L — холл, O — кабинет главврача, R — комнаты ----------
    const kind = (i, j) => (((j === 2 || j === 7) && i >= 1 && i <= 12) || ((i === 1 || i === 7 || i === 12) && j >= 2 && j <= 7)) ? 'C' : (i === 6 || i === 7) && j >= 8 ? 'L' : (i === 6 || i === 7) && j <= 1 ? 'O' : 'R';
    const TYPES = ['ward', 'ward', 'ward', 'store', 'store', 'surgery', 'xray', 'ward'];
    let LAY = null;
    function layout() {
      if (LAY) return LAY;
      const K = [], EV = [], EH = [];
      for (let i = 0; i < NI; i++) { K.push([]); for (let j = 0; j < NJ; j++) K[i].push(kind(i, j)); }
      for (let i = 0; i < NI - 1; i++) EV.push(new Array(NJ).fill(0));
      for (let i = 0; i < NI; i++) EH.push(new Array(NJ - 1).fill(0));
      const E = (i, j, i2, j2) => i2 !== i ? [EV, Math.min(i, i2), j] : [EH, i, Math.min(j, j2)];
      const setE = (i, j, i2, j2, v) => { const [A, a, b] = E(i, j, i2, j2); A[a][b] = v; };
      const getE = (i, j, i2, j2) => { const [A, a, b] = E(i, j, i2, j2); return A[a][b]; };
      const walk = a => a === 'C' || a === 'L';
      for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) for (const [i2, j2] of [[i + 1, j], [i, j + 1]]) {
        if (i2 >= NI || j2 >= NJ) continue; const a = K[i][j], b = K[i2][j2];
        if ((walk(a) && walk(b)) || (a === 'O' && b === 'O')) setE(i, j, i2, j2, 1);
      }
      setE(7, 1, 7, 2, 3); // дверь кабинета главврача — по ключ-карте
      // комнаты: от коридоров вглубь, у каждой дверь к соседу, который ближе к коридору
      const DST = K.map(r => r.map(() => -1)), Q = [];
      for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) if (walk(K[i][j])) { DST[i][j] = 0; Q.push([i, j]); }
      for (let q = 0; q < Q.length; q++) {
        const [i, j] = Q[q];
        const nb = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < NI && b < NJ && K[a][b] === 'R' && DST[a][b] < 0);
        nb.sort((u, w) => hash(u[0], u[1], 31) - hash(w[0], w[1], 31));
        for (const [a, b] of nb) { DST[a][b] = DST[i][j] + 1; setE(i, j, a, b, 2); Q.push([a, b]); }
      }
      // лишние двери между комнатами — чтобы было куда убегать
      for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) for (const [i2, j2] of [[i + 1, j], [i, j + 1]]) {
        if (i2 >= NI || j2 >= NJ) continue; const a = K[i][j], b = K[i2][j2];
        if (getE(i, j, i2, j2) === 0 && a !== 'O' && b !== 'O' && (a === 'R' || b === 'R') && hash(i * 3 + i2, j * 3 + j2, 33) < 0.14) setE(i, j, i2, j2, 2);
      }
      const RT = K.map((r, i) => r.map((k, j) => k === 'R' ? TYPES[Math.floor(hash(i, j, 40) * TYPES.length)] : k));
      const edgeT = e => e === 1 ? 'O' : e === 0 ? 'W' : 'D';
      const sides = (i, j) => ({ w: i === 0 ? 'W' : edgeT(EV[i - 1][j]), e: i === NI - 1 ? 'W' : edgeT(EV[i][j]), n: j === 0 ? 'W' : edgeT(EH[i][j - 1]), s: j === NJ - 1 ? 'W' : edgeT(EH[i][j]) });
      const spot = (i, j, s, t) => { const x0 = X0 + S * i, z0 = Z0 + S * j; return s === 'w' ? { x: x0 + 1, z: z0 + t, f: 'east', a: 1, b: t } : s === 'e' ? { x: x0 + 5, z: z0 + t, f: 'west', a: 5, b: t } : s === 'n' ? { x: x0 + t, z: z0 + 1, f: 'south', a: t, b: 1 } : { x: x0 + t, z: z0 + 5, f: 'north', a: t, b: 5 }; };
      const wallSpot = (i, j, t, k) => { const sd = sides(i, j), o = ['w', 'n', 'e', 's'].sort((a, b) => hash(i, j, k + a.charCodeAt(0)) - hash(i, j, k + b.charCodeAt(0))); for (const s of o) if (sd[s] === 'W') return Object.assign(spot(i, j, s, t), { s }); for (const s of o) if (sd[s] === 'D') return Object.assign(spot(i, j, s, 5), { s }); return Object.assign(spot(i, j, 'n', 1), { s: 'n' }); };
      const rooms = []; for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) if (K[i][j] === 'R') rooms.push([i, j]);
      // ключ-карта — в дальней комнате, в шкафу с лекарствами
      let key = null, kb = 9;
      for (const [i, j] of rooms) if (Math.abs(i - 7) + Math.abs(j - 9) >= 8) { const h = hash(i, j, 60); if (h < kb) { kb = h; key = [i, j]; } }
      const KEYCAB = Object.assign(wallSpot(key[0], key[1], 1, 61), { i: key[0], j: key[1] });
      // 4 записки с загадками — по одной в каждой четверти больницы
      const NOTES = [];
      for (let q = 0; q < 4; q++) {
        let best = null, bh = 9;
        for (const [i, j] of rooms) { if ((i < 7) !== (q % 2 === 0) || (j < 5) !== (q < 2) || (i === key[0] && j === key[1])) continue; const h = hash(i, j, 70 + q); if (h < bh) { bh = h; best = [i, j]; } }
        NOTES.push(Object.assign(wallSpot(best[0], best[1], 3, 80 + q), { i: best[0], j: best[1] }));
      }
      LAY = { K, EV, EH, RT, sides, spot, KEYCAB, NOTES };
      return LAY;
    }
    const edgeVal = (e, t) => e === 1 ? 0 : e === 2 ? (t === 2 || t === 3 ? 2 : 1) : e === 3 ? (t === 3 ? 3 : 1) : 1;
    // что стоит в точке (u, v) плана: -1 снаружи, 0 пусто, 1 стена, 2 дверной проём (стена только сверху), 3 место двери с ключ-картой
    function wallUV(u, v) {
      if (u < 0 || v < 0 || u >= BW || v >= BD) return -1;
      const L = layout(), ou = u % S === 0, ov = v % S === 0;
      if (ou && ov) { if (u === 0 || v === 0 || u === BW - 1 || v === BD - 1) return 1; const i = u / S, j = v / S; return L.EV[i - 1][j - 1] === 1 && L.EV[i - 1][j] === 1 && L.EH[i - 1][j - 1] === 1 && L.EH[i][j - 1] === 1 ? 0 : 1; }
      if (ou) { if (u === 0 || u === BW - 1) return 1; const j = Math.floor(v / S); return edgeVal(L.EV[u / S - 1][j], v - S * j); }
      if (ov) { if (v === 0 || v === BD - 1) return 1; const i = Math.floor(u / S); return edgeVal(L.EH[i][v / S - 1], u - S * i); }
      return 0;
    }
    // ---------- стройка: кусок 16×16 (пол, потолок, стены с проёмами) ----------
    function genChunk(d, ci, cj) {
      const x0 = X0 + ci * 16, z0 = Z0 + cj * 16, x1 = Math.min(x0 + 15, X0 + BW - 1), z1 = Math.min(z0 + 15, Z0 + BD - 1);
      if (!blockAt(d, x0, Y, z0) || !blockAt(d, x1, Y, z1) || !blockAt(d, x1, Y, z0) || !blockAt(d, x0, Y, z1)) return false;
      const F = (a, b, c, e, f, g, id) => run(d, 'fill ' + a + ' ' + b + ' ' + c + ' ' + e + ' ' + f + ' ' + g + ' ' + id), TL = P + 'hosp_tile';
      F(x0, Y - 2, z0, x1, Y - 1, z1, P + 'hosp_floor'); F(x0, Y, z0, x1, Y + 3, z1, 'air'); F(x0, Y + 4, z0, x1, Y + 5, z1, P + 'hosp_ceiling');
      const W = (x, z) => wallUV(x - X0, z - Z0);
      const runs = (n, get, put) => { let s = -1; for (let k = 0; k <= n; k++) { const v = k < n && get(k); if (v && s < 0) s = k; if (!v && s >= 0) { put(s, k - 1); s = -1; } } };
      const nx = x1 - x0 + 1, nz = z1 - z0 + 1, H = [[1, Y, Y + 3], [2, Y + 3, Y + 3], [3, Y + 2, Y + 3]];
      for (let x = x0; x <= x1; x++) if ((x - X0) % S === 0) for (const [t, ya, yb] of H) runs(nz, k => W(x, z0 + k) === t, (s, e) => F(x, ya, z0 + s, x, yb, z0 + e, TL));
      for (let z = z0; z <= z1; z++) if ((z - Z0) % S === 0) for (const [t, ya, yb] of H) runs(nx, k => W(x0 + k, z) === t, (s, e) => F(x0 + s, ya, z, x0 + e, yb, z, TL));
      F(x0, Y, z0, x1, Y + 1, z1, P + 'hosp_paint replace ' + TL); // низ стен — крашеный
      return true;
    }
    // ---------- обстановка клетки ----------
    const SPAWN = { x: X0 + 42, z: Z0 + 53 }, EXIT = { x: X0 + 42, z: Z0 + 59 }, INTRO = { x: X0 + 40, z: Z0 + 59 }, JOURNAL = { x: X0 + 37, z: Z0 + 5 }, BOSS = { x: X0 + 42, z: Z0 + 8 };
    const PANEL = [0, 1, 2, 3].map(k => ({ x: X0 + 40 + k, z: Z0 + 1 }));
    const KEYDOOR = { x: X0 + 45, z: Z0 + 12 };
    function furnish(d, i, j) {
      const L = layout(), k = L.K[i][j], x0 = X0 + S * i, z0 = Z0 + S * j, A = cellArea(i, j);
      if (!blockAt(d, A[0], Y, A[1]) || !blockAt(d, A[2], Y, A[3]) || !blockAt(d, A[0], Y, A[3]) || !blockAt(d, A[2], Y, A[1])) return false;
      let rk = 0; const rn = () => hash(i * 11 + 7, j * 17 + 3, 2000 + (rk++));
      const sd = L.sides(i, j), used = new Set();
      const front = (a, b) => (sd.w === 'D' && a === 1 && (b === 2 || b === 3)) || (sd.e === 'D' && a === 5 && (b === 2 || b === 3)) || (sd.n === 'D' && b === 1 && (a === 2 || a === 3)) || (sd.s === 'D' && b === 5 && (a === 2 || a === 3));
      const put = (q, id, st, y, f) => { const kk = q.a + ',' + q.b; if (used.has(kk) || front(q.a, q.b)) return false; used.add(kk); return putT(d, q.x, y || Y, q.z, P + 'hosp_' + id, Object.assign({ 'minecraft:cardinal_direction': f || q.f }, st || {})); };
      const at = (a, b, f) => ({ x: x0 + a, z: z0 + b, a, b, f: f || 'south' });
      const walls = ['w', 'e', 'n', 's'].filter(s => sd[s] === 'W'), wallsD = ['w', 'e', 'n', 's'].filter(s => sd[s] !== 'O');
      const side = () => { const l = walls.length ? walls : wallsD; return l.length ? l[Math.floor(rn() * l.length)] : null; };
      const lamp = on => putT(d, x0 + 3, Y + 3, z0 + 3, P + 'hosp_lamp', { 'mchub:on': on, 'minecraft:cardinal_direction': rn() < 0.5 ? 'north' : 'east' });
      const along = (s, f) => s === 'n' || s === 's' ? (f ? 'east' : 'west') : (f ? 'north' : 'south');
      const scrawl = () => { const s = walls.length ? walls[Math.floor(rn() * walls.length)] : null; if (!s) return; const t = 1 + Math.floor(rn() * 5), y = Y + 1 + Math.floor(rn() * 2); const x = s === 'w' ? x0 : s === 'e' ? x0 + S : x0 + t, z = s === 'n' ? z0 : s === 's' ? z0 + S : z0 + t; const b = blockAt(d, x, y, z); if (b && /hosp_(tile|paint)$/.test(b.typeId)) putT(d, x, y, z, P + 'hosp_scrawl'); };
      const note = L.NOTES.find(n => n.i === i && n.j === j);
      if (note) { used.add(note.a + ',' + note.b); putT(d, note.x, Y + 1, note.z, P + 'hosp_note', { 'minecraft:cardinal_direction': note.f }); }
      if (L.KEYCAB.i === i && L.KEYCAB.j === j) put(L.KEYCAB, 'cabinet', { 'mchub:full': true });
      if (k === 'L') {
        lamp(1); if (i !== 6 || j !== 8) return true;
        // холл с регистратурой и главным выходом
        putT(d, EXIT.x, Y, EXIT.z, P + 'hosp_exit', { 'mchub:locked': true, 'minecraft:cardinal_direction': 'north' });
        for (const v of [50, 51, 52]) putT(d, X0 + 46, Y, Z0 + v, P + 'hosp_desk', { 'minecraft:cardinal_direction': 'west' });
        putT(d, INTRO.x, Y + 1, INTRO.z, P + 'hosp_note', { 'minecraft:cardinal_direction': 'north' });
        putT(d, X0 + 37, Y, Z0 + 59, P + 'hosp_locker', { 'minecraft:cardinal_direction': 'north' });
        putT(d, X0 + 47, Y, Z0 + 59, P + 'hosp_locker', { 'minecraft:cardinal_direction': 'north' });
        putT(d, X0 + 38, Y, Z0 + 50, P + 'hosp_gurney', { 'minecraft:cardinal_direction': 'south' });
        putT(d, X0 + 37, Y, Z0 + 55, P + 'hosp_cabinet', { 'mchub:full': true, 'minecraft:cardinal_direction': 'east' });
        const w = blockAt(d, X0 + 45, Y + 2, Z0 + 60); if (w && /hosp_tile$/.test(w.typeId)) putT(d, X0 + 45, Y + 2, Z0 + 60, P + 'hosp_scrawl');
        return true;
      }
      if (k === 'O') {
        lamp(1); if (i !== 6 || j !== 0) return true;
        // кабинет главврача: пульт с кодовым замком, стол, шкафы, журнал
        for (const q of PANEL) putT(d, q.x, Y + 1, q.z, P + 'hosp_digit', { 'mchub:d': 0, 'minecraft:cardinal_direction': 'south' });
        putT(d, KEYDOOR.x, Y, KEYDOOR.z, P + 'hosp_keydoor', { 'mchub:open': false, 'minecraft:cardinal_direction': 'south' });
        putT(d, X0 + 38, Y, Z0 + 6, P + 'hosp_desk', { 'minecraft:cardinal_direction': 'east' }); putT(d, X0 + 38, Y, Z0 + 7, P + 'hosp_desk', { 'minecraft:cardinal_direction': 'east' });
        putT(d, X0 + 47, Y, Z0 + 1, P + 'hosp_cabinet', { 'mchub:full': true, 'minecraft:cardinal_direction': 'south' });
        putT(d, X0 + 37, Y, Z0 + 1, P + 'hosp_locker', { 'minecraft:cardinal_direction': 'south' });
        putT(d, X0 + 47, Y + 1, Z0 + 7, P + 'hosp_xray', { 'minecraft:cardinal_direction': 'west' });
        putT(d, JOURNAL.x, Y + 1, JOURNAL.z, P + 'hosp_note', { 'minecraft:cardinal_direction': 'east' });
        putT(d, X0 + 46, Y, Z0 + 9, P + 'hosp_gurney', { 'minecraft:cardinal_direction': 'north' });
        return true;
      }
      if (k === 'C') {
        const q = rn(); if (q > 0.06) lamp(q < 0.72 ? 1 : 0);
        if (rn() < 0.2) { const s = side(); if (s) put(L.spot(i, j, s, 1 + Math.floor(rn() * 5)), 'gurney', null, Y, along(s, rn() < 0.5)); }
        if (rn() < 0.16) { const s = side(); if (s) put(L.spot(i, j, s, 1 + Math.floor(rn() * 5)), 'locker'); }
        if (rn() < 0.1) { const s = side(); if (s) { const q2 = L.spot(i, j, s, 3); if (!used.has(q2.a + ',' + q2.b) && !front(q2.a, q2.b)) putT(d, q2.x, Y + 1, q2.z, P + 'hosp_note', { 'minecraft:cardinal_direction': q2.f }); } }
        if (rn() < 0.14) scrawl();
        return true;
      }
      // комнаты
      const ty = L.RT[i][j], q = rn(); if (q > 0.08) lamp(ty === 'surgery' ? (q < 0.8 ? 1 : 0) : q < 0.46 ? 1 : 0);
      const s = side();
      if (ty === 'ward' && s) { for (const t of [1, 3, 5]) put(L.spot(i, j, s, t), 'bed'); const s2 = side(); if (s2) put(L.spot(i, j, s2, rn() < 0.5 ? 1 : 5), 'cabinet', { 'mchub:full': rn() < 0.6 }); }
      if (ty === 'store' && s) { for (const t of [1, 3, 5]) put(L.spot(i, j, s, t), 'cabinet', { 'mchub:full': rn() < 0.7 }); const s2 = side(); if (s2) for (const t of [1, 5]) put(L.spot(i, j, s2, t), 'locker'); }
      if (ty === 'surgery') { put(at(3, 2), 'gurney', null, Y, rn() < 0.5 ? 'south' : 'east'); if (s) { put(L.spot(i, j, s, 1), 'cabinet', { 'mchub:full': rn() < 0.6 }); const q2 = L.spot(i, j, s, 4); if (!front(q2.a, q2.b)) putT(d, q2.x, Y + 1, q2.z, P + 'hosp_xray', { 'minecraft:cardinal_direction': q2.f }); } }
      if (ty === 'xray' && s) { const q2 = L.spot(i, j, s, 3); if (!front(q2.a, q2.b) && !(note && note.a === q2.a && note.b === q2.b)) putT(d, q2.x, Y + 1, q2.z, P + 'hosp_xray', { 'minecraft:cardinal_direction': q2.f }); put(L.spot(i, j, s, 3), 'bed'); const s2 = side(); if (s2) put(L.spot(i, j, s2, 5), 'cabinet', { 'mchub:full': rn() < 0.5 }); }
      if (rn() < 0.35) { const s3 = side(); if (s3) put(L.spot(i, j, s3, rn() < 0.5 ? 1 : 5), 'locker'); }
      if (!note && rn() < 0.22) { const s3 = side(); if (s3) { const q2 = L.spot(i, j, s3, 2); if (!front(q2.a, q2.b)) putT(d, q2.x, Y + 1, q2.z, P + 'hosp_note', { 'minecraft:cardinal_direction': q2.f }); } }
      if (rn() < 0.12) scrawl();
      return true;
    }
    // ---------- стройка вокруг игрока: сначала стены кусками, потом обстановка клеток ----------
    let DONE = null, FURN = null, DIRTY = false;
    const done = () => { if (DONE === null) { const s = safe(() => world.getDynamicProperty('mchub_hosp_done')); DONE = typeof s === 'string' && s.length === NCX * NCZ ? s.split('') : new Array(NCX * NCZ).fill('0'); } return DONE; };
    const furn = () => { if (FURN === null) { const s = safe(() => world.getDynamicProperty('mchub_hosp_furn')); FURN = typeof s === 'string' && s.length === NI * NJ ? s.split('') : new Array(NI * NJ).fill('0'); } return FURN; };
    const chunkDone = (x, z) => { const ci = Math.floor((x - X0) / 16), cj = Math.floor((z - Z0) / 16); return ci < 0 || cj < 0 || ci >= NCX || cj >= NCZ || done()[ci * NCZ + cj] === '1'; };
    const areaDone = (xa, za, xb, zb) => { for (let x = xa; x <= xb + 15; x += 16) for (let z = za; z <= zb + 15; z += 16) if (!chunkDone(Math.min(x, xb), Math.min(z, zb))) return false; return true; };
    const cellArea = (i, j) => { const L = layout(), k = L.K[i][j]; if (k === 'L') return [X0 + 36, Z0 + 48, X0 + 48, Z0 + 60]; if (k === 'O') return [X0 + 36, Z0, X0 + 48, Z0 + 12]; return [X0 + S * i, Z0 + S * j, X0 + S * i + S, Z0 + S * j + S]; };
    const FAIL = new Map();
    system.runInterval(() => { if (!LEAD()) return;
      const ps = players().filter(inHosp); if (!ps.length) return;
      const d = endDim(); if (!d) return;
      const D = done();
      for (const p of ps) {
        const ci0 = Math.floor((p.location.x - X0) / 16), cj0 = Math.floor((p.location.z - Z0) / 16);
        let best = null, bd = 1e9;
        for (let ci = 0; ci < NCX; ci++) for (let cj = 0; cj < NCZ; cj++) {
          const k = ci * NCZ + cj; if (D[k] === '1') continue; const f = FAIL.get('c' + k); if (f !== undefined && T - f < 40) continue;
          const dd = (ci - ci0) * (ci - ci0) + (cj - cj0) * (cj - cj0); if (dd < bd && dd <= 20) { bd = dd; best = [ci, cj, k]; }
        }
        if (best) { if (genChunk(d, best[0], best[1])) { D[best[2]] = '1'; DIRTY = true; } else FAIL.set('c' + best[2], T); return; }
      }
    }, 3);
    system.runInterval(() => { if (!LEAD()) return;
      const ps = players().filter(inHosp); if (!ps.length) return;
      const d = endDim(); if (!d) return;
      const F = furn();
      for (const p of ps) {
        let best = null, bd = 1e9;
        for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
          const k = i * NJ + j; if (F[k] === '1') continue; const f = FAIL.get('f' + k); if (f !== undefined && T - f < 40) continue;
          const dd = Math.hypot(X0 + S * i + 3 - p.location.x, Z0 + S * j + 3 - p.location.z); if (dd > 56 || dd >= bd) continue;
          const A = cellArea(i, j); if (!areaDone(A[0], A[1], A[2], A[3])) continue;
          bd = dd; best = [i, j, k];
        }
        if (best) { if (furnish(d, best[0], best[1])) { F[best[2]] = '1'; DIRTY = true; } else FAIL.set('f' + best[2], T); return; }
      }
    }, 2);
    system.runInterval(() => { if (!LEAD()) return; if (DIRTY) { DIRTY = false; safe(() => world.setDynamicProperty('mchub_hosp_done', done().join(''))); safe(() => world.setDynamicProperty('mchub_hosp_furn', furn().join(''))); } }, 100);

    // ---------- квест: ключ-карта, код из 4 цифр (новый после каждого побега), пульт, побег ----------
    const round = () => safe(() => world.getDynamicProperty('mchub_hosp_round'), 0) || 0;
    const CODE = () => { const r = round(); return [0, 1, 2, 3].map(k => 1 + Math.floor(hash(k, r, 800) * 9)); };
    const RID = { 1: ['Сколько носов у человека?', 'Сколько солнц на небе?', 'Сколько хвостов у кошки?'], 2: ['Сколько глаз у совы?', 'Сколько рук у человека?', 'Сколько крыльев у птицы?'], 3: ['Сколько огней у светофора?', 'Сколько колёс у трёхколёсного велосипеда?', 'Сколько поросят в сказке про волка?'], 4: ['Сколько лап у собаки?', 'Сколько колёс у машины?', 'Сколько времён года?'], 5: ['Сколько пальцев на одной руке?', 'Сколько лучей у морской звезды?'], 6: ['Сколько ног у жука?', 'Сколько граней у кубика?', 'Сколько ног у муравья?'], 7: ['Сколько дней в неделе?', 'Сколько цветов у радуги?', 'Сколько нот: до, ре, ми, фа, соль, ля, си?'], 8: ['Сколько ног у паука?', 'Сколько щупалец у осьминога?'], 9: ['Сколько будет 3 + 3 + 3?', 'Сколько будет 10 минус 1?'] };
    const ORD = ['Первая', 'Вторая', 'Третья', 'Четвёртая'];
    const riddle = k => { const c = CODE()[k], l = RID[c]; return l[(Math.floor(hash(c, round(), 810) * l.length) + k) % l.length]; }; // одинаковые цифры — разные загадки
    const nstate = p => { let s = null; try { s = JSON.parse(p.getDynamicProperty('mchub_hosp_nr') || 'null'); } catch (e) { } if (!s || s.r !== round()) s = { r: round(), n: [0, 0, 0, 0] }; return s; };
    let ESC = null; // { end } — двери открыты, идёт побег
    const escOn = () => !!ESC && T < ESC.end;
    const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'шаг' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'шага' : 'шагов';
    function where(p, tx, tz) {
      const L = p.location, dx = tx - L.x, dz = tz - L.z, need = Math.atan2(-dx, dz) * 180 / Math.PI;
      let dl = need - yawOf(p); while (dl > 180) dl -= 360; while (dl < -180) dl += 360;
      const side = dl > 0 ? 'справа' : 'слева', a = Math.abs(dl);
      return a < 25 ? 'прямо впереди' : a < 70 ? 'впереди ' + side : a < 115 ? side : a < 155 ? 'сзади ' + side : 'позади тебя';
    }
    // куда сейчас идти: к ключ-карте, к записке с цифрой, к пульту или к выходу
    function goal(p) {
      const L = layout();
      if (escOn()) return { x: EXIT.x + 0.5, z: EXIT.z + 0.5, name: 'главному выходу' };
      if (!hasItem(p, P + 'hosp_keycard')) return { x: L.KEYCAB.x + 0.5, z: L.KEYCAB.z + 0.5, name: 'шкафу с ключ-картой' };
      const st = nstate(p); let best = null, bd = 1e9;
      L.NOTES.forEach((n, k) => { if (st.n[k]) return; const dd = Math.hypot(n.x - p.location.x, n.z - p.location.z); if (dd < bd) { bd = dd; best = { x: n.x + 0.5, z: n.z + 0.5, name: 'записке с цифрой кода' }; } });
      return best || { x: PANEL[1].x + 0.5, z: PANEL[1].z + 0.5, name: 'кодовому замку в кабинете главврача' };
    }
    const hintOf = (p, g) => { const n = Math.max(1, Math.round(Math.hypot(g.x - p.location.x, g.z - p.location.z))); return where(p, g.x, g.z) + ', примерно ' + n + ' ' + plural(n); };
    const LORE = ['Медсестра приходит, когда гаснет свет. Смотри на неё — и она замрёт.', 'Санитар не видит тех, кто спрятался в шкафчике.', 'Каталку можно толкнуть — загороди ею проход.', 'Рентген-экран показывает, кто бродит за стенами.', 'Под кроватями кто-то живёт. Он боится света.', 'Бинт лечит. Таблетки прогоняют страх — с ними бегаешь быстрее.', 'На полу остались следы. Нажми на пол — они подскажут дорогу.', 'Включи лампу — в коридоре станет безопаснее.', 'Главврач никогда не спит.', 'Стойка регистратуры помнит, что ты уже нашёл.'];
    function readNote(p, b) {
      snd(p, 'item.book.page_turn');
      if (!inHosp(b)) { say(p, '§f[Записка из больницы] «' + pick(LORE) + '»'); return; }
      const L = layout(), x = b.location.x, z = b.location.z;
      if (x === INTRO.x && z === INTRO.z) { say(p, '§f[Записка у выхода] «Если ты это читаешь — ты тоже здесь заперт. Главный выход открывается с пульта в кабинете главврача — в самом конце центрального коридора. Кабинет заперт, нужна ключ-карта: её спрятали в одном из шкафов с лекарствами. Код из 4 цифр — в записках с загадками. Нажми на пол — следы подскажут дорогу.»'); return; }
      if (x === JOURNAL.x && z === JOURNAL.z) { say(p, '§f[Журнал главврача] «Пациенты больше не спят. Медсестра приходит, когда гаснет свет, но замирает, если смотреть ей в глаза. Санитар не видит тех, кто прячется в шкафчиках. Пациенты под кроватями боятся света. А я… я никого не выпущу.»'); return; }
      const k = L.NOTES.findIndex(n => n.x === x && n.z === z);
      if (k >= 0) {
        const st = nstate(p), lvl = st.n[k]; st.n[k] = Math.min(2, lvl + 1); safe(() => p.setDynamicProperty('mchub_hosp_nr', JSON.stringify(st)));
        say(p, '§f[Записка ' + (k + 1) + ' из 4] «' + ORD[k] + ' цифра кода от главного выхода: ' + riddle(k) + '»' + (lvl >= 1 ? ' §a(Ответ: ' + CODE()[k] + ')' : ' §7(Не знаешь ответ? Нажми на записку ещё раз.)'));
        return;
      }
      const g = goal(p); say(p, '§f[Записка] «' + pick(LORE) + '» §7Следы ведут к ' + g.name + ': ' + hintOf(p, g) + '.');
    }
    function deskInfo(p) {
      const wins = safe(() => p.getDynamicProperty('mchub_hosp_wins'), 0) || 0;
      if (!inHosp(p)) { say(p, '§fРегистратура: «Побегов из заброшенной больницы: ' + wins + '.»'); snd(p, 'random.orb', 1.4); return; }
      const st = nstate(p), c = CODE(), digs = st.n.map((v, k) => v >= 2 ? String(c[k]) : v ? '?' : '_').join(' ');
      say(p, '§fРегистратура: ключ-карта — ' + (hasItem(p, P + 'hosp_keycard') ? '§aесть' : '§cнет') + '§f. Записки с цифрами: ' + st.n.filter(Boolean).length + ' из 4 (код: ' + digs + '). ' + (escOn() ? '§cДвери открыты — беги к выходу!' : 'Код вводится на пульте в кабинете главврача.') + ' §7Побегов: ' + wins);
      snd(p, 'random.orb', 1.4);
    }
    const panelBlocks = d => PANEL.map(q => blockAt(d, q.x, Y + 1, q.z));
    function checkCode(p, d) {
      const bs = panelBlocks(d); if (bs.some(b => !b || b.typeId !== P + 'hosp_digit')) return;
      const vals = bs.map(b => stateOf(b, 'mchub:d', 0)), c = CODE(), ok = vals.filter((v, k) => v === c[k]).length;
      if (ok === 4) { startEscape(p, d); return; }
      bar(p, '§eНа табло: ' + vals.join(' ') + ' §7— верных цифр на своём месте: ' + ok + ' из 4');
    }
    function startEscape(p, d) {
      if (escOn()) { bar(p, '§cДвери уже открыты — беги к главному выходу!'); return; }
      ESC = { end: T + 2400 };
      for (const q of players()) if (inHosp(q)) {
        safe(() => q.onScreenDisplay.setTitle('§cБЕГИ!', { fadeInDuration: 5, stayDuration: 40, fadeOutDuration: 10, subtitle: '§fГлавный выход открыт на 2 минуты' }));
        say(q, '§aКод верный! Цепь на главном выходе упала. §cНо Главврач проснулся… Беги в холл к главному выходу! Следы на полу подскажут путь.');
        snd(q, 'random.levelup', 0.6); sndAt(q, 'mob.ravager.roar', 1, 0.7);
      }
      if (!peaceful() && !safe(() => d.getEntities({ type: P + 'hosp_doctor', location: { x: BOSS.x, y: Y, z: BOSS.z }, maxDistance: 120 }), []).length) safe(() => d.spawnEntity(P + 'hosp_doctor', { x: BOSS.x + 0.5, y: Y, z: BOSS.z + 0.5 }));
    }

    // ---------- вход и выход ----------
    const GO = new Set(), PEND = new Map();
    function enterHosp(p) {
      if (GO.has(p.id) || PEND.has(p.id)) return; GO.add(p.id);
      const L = p.location; safe(() => p.setDynamicProperty('mchub_hosp_ret', JSON.stringify({ d: p.dimension.id, x: L.x, y: L.y, z: L.z })));
      run(p.dimension, 'camera "' + p.name + '" fade time 0.6 1.8 1.2 color 8 14 10');
      snd(p, 'random.door_open', 0.5); bar(p, '§7Дверь со скрипом открывается… внутри темно и пахнет лекарствами…');
      system.runTimeout(() => {
        const d = endDim(); GO.delete(p.id); if (!d) return;
        fx(p, 'resistance', 300, 4); fx(p, 'slow_falling', 300, 0);
        try { p.teleport({ x: SPAWN.x + 0.5, y: Y + 0.1, z: SPAWN.z + 0.5 }, { dimension: d, rotation: { x: 0, y: 0 } }); PEND.set(p.id, { t: 0 }); } catch (e) { say(p, '§cНе получилось. Попробуй ещё раз.'); }
      }, 30);
    }
    function leaveHosp(p, how) {
      if (GO.has(p.id)) return; GO.add(p.id); PEND.delete(p.id); unhide(p, true);
      run(p.dimension, 'camera "' + p.name + '" fade time 0.4 1.0 0.8 color 255 255 255');
      if (how !== 'fail') { snd(p, 'random.door_open', 1.1); bar(p, '§aТы толкаешь тяжёлые двери… свежий воздух!'); }
      system.runTimeout(() => {
        let q = null; try { q = JSON.parse(p.getDynamicProperty('mchub_hosp_ret') || 'null'); } catch (e) { }
        if (!q) { const s = safe(() => world.getDefaultSpawnLocation(), { x: 0, y: 100, z: 0 }); q = { d: 'minecraft:overworld', x: s.x + 0.5, y: s.y > 300 ? 100 : s.y + 1, z: s.z + 0.5 }; fx(p, 'slow_falling', 300, 0); }
        fx(p, 'resistance', 100, 4); unfx(p, 'darkness');
        try { p.teleport({ x: q.x, y: q.y + 0.2, z: q.z }, { dimension: world.getDimension(q.d) }); } catch (e) { }
        GO.delete(p.id);
        if (how === 'fail') return;
        const n = (safe(() => p.getDynamicProperty('mchub_hosp_wins'), 0) || 0) + 1; safe(() => p.setDynamicProperty('mchub_hosp_wins', n));
        safe(() => world.setDynamicProperty('mchub_hosp_round', round() + 1)); ESC = null; // в следующий раз — новый код
        system.runTimeout(() => { snd(p, 'random.levelup', 1); say(p, '§aТы сбежал из заброшенной больницы! Побегов: ' + n + '. §7В следующий раз код будет другим.'); give(p, 'minecraft:emerald', 3 + Math.min(5, n)); give(p, 'minecraft:diamond', 1); give(p, P + 'hosp_bandage', 2); }, 20);
      }, 25);
    }
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        const q = PEND.get(p.id); if (!q) continue; q.t += 5;
        if (furn()[6 * NJ + 8] === '1' && q.t >= 10) {
          safe(() => p.teleport({ x: SPAWN.x + 0.5, y: Y + 0.05, z: SPAWN.z + 0.5 }, { dimension: endDim(), rotation: { x: 0, y: 0 } })); unfx(p, 'slow_falling'); PEND.delete(p.id);
          snd(p, 'ambient.cave', 0.6);
          say(p, '§2Ты в заброшенной больнице. §fГлавный выход заперт на цепь. Найди ключ-карту в шкафах с лекарствами, собери 4 цифры кода из записок с загадками и набери код на пульте в кабинете главврача. Потом — беги! §7Прячься от монстров в шкафчиках. Нажми на пол — следы подскажут дорогу.');
          if (!safe(() => p.getDynamicProperty('mchub_hosp_seen'), false)) { safe(() => p.setDynamicProperty('mchub_hosp_seen', true)); give(p, P + 'hosp_bandage', 2); give(p, P + 'hosp_pills', 1); give(p, 'minecraft:torch', 4); say(p, '§7В кармане нашлись бинты, таблетки и пара факелов.'); }
          continue;
        }
        if (q.t > 600) { PEND.delete(p.id); say(p, '§cБольница не успела построиться. Возвращаю домой.'); leaveHosp(p, 'fail'); continue; }
        if (inHosp(p) && p.location.y < Y - 0.5) { safe(() => p.teleport({ x: SPAWN.x + 0.5, y: Y + 0.1, z: SPAWN.z + 0.5 })); fx(p, 'slow_falling', 100, 0); }
      }
    }, 5);

    // ---------- шкафчик: спрятаться ----------
    const HID = new Map();
    function hide(p, b) {
      if (HID.has(p.id)) { unhide(p); return; }
      const L = b.location, f = stateOf(b, 'minecraft:cardinal_direction', 'south');
      HID.set(p.id, { x: L.x, y: L.y, z: L.z, f, t: 0 });
      safe(() => p.teleport({ x: L.x + 0.5, y: L.y + 0.02, z: L.z + 0.5 }, { rotation: { x: 0, y: YAW[f] || 0 } }));
      fx(p, 'invisibility', 60, 0); fx(p, 'slowness', 30, 9);
      snd(p, 'random.door_close', 0.9); bar(p, '§7Ты спрятался в шкафчике. Монстры тебя не видят. §fПрисядь — выйти.');
    }
    function unhide(p, quiet) {
      const h = HID.get(p.id); if (!h) return; HID.delete(p.id);
      unfx(p, 'invisibility'); unfx(p, 'slowness');
      if (quiet) return;
      const v = DV[h.f] || [0, 1]; safe(() => p.teleport({ x: h.x + 0.5 + v[0] * 0.9, y: h.y + 0.02, z: h.z + 0.5 + v[1] * 0.9 }));
      snd(p, 'random.door_open', 1.1); bar(p, '§7Ты вылез из шкафчика.');
    }
    function hideTick(p) {
      const h = HID.get(p.id); h.t++;
      const b = blockAt(p.dimension, h.x, h.y, h.z);
      if (p.isSneaking || (b && b.typeId !== P + 'hosp_locker')) { unhide(p); return; }
      const L = p.location; if (Math.hypot(L.x - h.x - 0.5, L.z - h.z - 0.5) > 0.7) safe(() => p.teleport({ x: h.x + 0.5, y: h.y + 0.02, z: h.z + 0.5 }));
      fx(p, 'invisibility', 60, 0); fx(p, 'slowness', 30, 9);
      for (const m of near(p.dimension, p.location, 6)) {
        const dx = m.location.x - L.x, dz = m.location.z - L.z, n = Math.hypot(dx, dz) || 1;
        safe(() => m.applyKnockback(dx / n, dz / n, 0.9, 0.15)); fx(m, 'slowness', 40, 2);
        if (h.t % 4 === 1) bar(p, '§8…шаги за дверцей… мимо… §7(не вылезай!)');
      }
    }

    // ---------- нажатия на блоки ----------
    const RESTED = new Map(), XR = new Map(), AID = new Map();
    const NAME = { 'mchub:hosp_nurse': 'Медсестра', 'mchub:hosp_orderly': 'Санитар', 'mchub:hosp_crawler': 'Пациент', 'mchub:hosp_doctor': 'Главврач', 'mchub:halls_hunter': 'Охотник', 'minecraft:zombie': 'Зомби', 'minecraft:skeleton': 'Скелет', 'minecraft:creeper': 'Крипер', 'minecraft:spider': 'Паук', 'minecraft:enderman': 'Эндермен', 'minecraft:witch': 'Ведьма' };
    const MONSTER = /^mchub:hosp_|halls_hunter|^mchub:(shadow|night_guest|ghost_miner)$|zombie|skeleton|creeper|spider|witch|enderman|husk|stray|drowned|phantom|pillager|vindicator|warden/;
    const near = (d, L, r) => safe(() => d.getEntities({ location: L, maxDistance: r }), []).filter(e => MONSTER.test(e.typeId));
    function xray(p, b) {
      const t = XR.get(p.id); if (t !== undefined && T - t < 40) return; XR.set(p.id, T);
      const list = near(p.dimension, p.location, 48).sort((a, c) => Math.hypot(a.location.x - p.location.x, a.location.z - p.location.z) - Math.hypot(c.location.x - p.location.x, c.location.z - p.location.z)).slice(0, 4);
      snd(p, 'random.click', 0.6); for (let k = 0; k < 6; k++) ptc(b.dimension, 'minecraft:basic_crit_particle', { x: b.location.x + 0.5, y: b.location.y + 0.6, z: b.location.z + 0.5 });
      if (!list.length) { bar(p, '§bРентген: рядом никого нет… пока.'); return; }
      say(p, '§bРентген видит: ' + list.map(e => { const n = Math.round(Math.hypot(e.location.x - p.location.x, e.location.z - p.location.z)); return (NAME[e.typeId] || 'кто-то') + ' — ' + where(p, e.location.x, e.location.z) + ', ' + n + ' ' + plural(n).replace('шаг', 'блок'); }).join('; '));
    }
    const LOOT = [[P + 'hosp_bandage', 1, 2, 0.7, 'Бинт'], [P + 'hosp_pills', 1, 1, 0.4, 'Успокоительное'], ['minecraft:bread', 1, 2, 0.35, 'Хлеб'], ['minecraft:torch', 2, 4, 0.35, 'Факелы'], ['minecraft:golden_apple', 1, 1, 0.05, 'Золотое яблоко']];
    function openCabinet(p, b) {
      const L = layout(), isKey = inHosp(b) && b.location.x === L.KEYCAB.x && b.location.z === L.KEYCAB.z;
      if (isKey && !hasItem(p, P + 'hosp_keycard')) { setState(b, 'mchub:full', false); give(p, P + 'hosp_keycard', 1); snd(p, 'random.chestopen'); snd(p, 'random.orb', 1.6); say(p, '§aЗа пузырьками лежит ключ-карта главврача! §fКабинет главврача — в конце центрального коридора, за дверью с замком.'); return; }
      if (!stateOf(b, 'mchub:full', false)) {
        if (!inHosp(b)) { // дома пустой шкаф — аптечка: подлечит (раз в минуту)
          const t = AID.get(p.id); if (t !== undefined && T - t < 1200) { bar(p, '§7Аптечка пустеет… загляни через минуту.'); return; }
          AID.set(p.id, T); for (const e of ['poison', 'wither', 'nausea']) unfx(p, e); fx(p, 'regeneration', 100, 1); snd(p, 'random.chestopen', 1.2); bar(p, '§aТы взял лекарства из аптечки — тебе лучше.'); return;
        }
        bar(p, '§7Шкаф пустой — кто-то уже всё забрал.'); snd(p, 'random.chestclosed', 1.3); return;
      }
      setState(b, 'mchub:full', false); const got = [];
      for (const [id, a, c, ch, nm] of LOOT) if (Math.random() < ch) { const n = a + Math.floor(Math.random() * (c - a + 1)); give(p, id, n); got.push(nm + (n > 1 ? ' ×' + n : '')); }
      if (!got.length) { give(p, P + 'hosp_bandage', 1); got.push('Бинт'); }
      snd(p, 'random.chestopen'); bar(p, '§aВ шкафу: ' + got.join(', '));
    }
    function rest(p, b) {
      const t = RESTED.get(p.id); if (t !== undefined && T - t < 600) { bar(p, '§7Ты только что отдыхал. Не время спать!'); return; }
      if (near(p.dimension, p.location, 10).length) { bar(p, '§cРядом кто-то ходит — тут не уснуть!'); return; }
      RESTED.set(p.id, T);
      if (inHosp(b) && !peaceful() && Math.random() < 0.15) { const e = safe(() => b.dimension.spawnEntity(P + 'hosp_crawler', { x: b.location.x + 0.5, y: b.location.y, z: b.location.z + 0.5 })); if (e) { sndAt(p, 'mob.spider.say', 1, 0.6); bar(p, '§cИз-под кровати что-то выползает!'); return; } }
      run(p.dimension, 'camera "' + p.name + '" fade time 0.4 1.0 0.6 color 0 0 0');
      fx(p, 'regeneration', 100, 1); snd(p, 'random.orb', 0.5); bar(p, '§aТы немного полежал на кровати. Стало лучше.');
    }
    function pushGurney(p, b) {
      const y = yawOf(p), dir = Math.abs(y) <= 45 ? 'south' : y > 45 && y < 135 ? 'west' : y < -45 && y > -135 ? 'east' : 'north', v = DV[dir];
      const L = b.location, t = blockAt(b.dimension, L.x + v[0], L.y, L.z + v[1]), u = blockAt(b.dimension, L.x + v[0], L.y - 1, L.z + v[1]);
      if (!t || !isAir(t) || !u || isAir(u)) { bar(p, '§7Каталка упёрлась.'); snd(p, 'random.anvil_land', 1.8); return; }
      try { t.setPermutation(b.permutation); b.setType('minecraft:air'); } catch (e) { return; }
      snd(p, 'minecart.base', 1.3); bar(p, '§7Каталка со скрипом откатилась. §8Загороди ею проход!');
    }
    function footprints(p, b) {
      if (!inHosp(b)) { bar(p, '§7Старый больничный линолеум.'); snd(p, 'dig.stone', 1.2); return; }
      const g = goal(p), L = p.location, dx = g.x - L.x, dz = g.z - L.z, n = Math.hypot(dx, dz) || 1;
      for (let k = 1; k <= 7; k++) ptc(p.dimension, 'minecraft:villager_happy', { x: L.x + dx / n * k * 1.3, y: Y + 0.15, z: L.z + dz / n * k * 1.3 });
      snd(p, 'dig.gravel', 0.8); bar(p, '§eСледы на полу ведут к ' + g.name + ': ' + hintOf(p, g));
    }
    const SCRAWL = ['«НЕ ВЫКЛЮЧАЙ СВЕТ»', '«ОНА ЗА ТВОЕЙ СПИНОЙ»', '«ПРЯЧЬСЯ В ШКАФЧИК»', '«ГЛАВВРАЧ ВИДИТ ВСЁ»', '«КОД — В ЗАПИСКАХ»', '«ВЫХОД ЕСТЬ!»', '«СМОТРИ ЕЙ В ГЛАЗА»', '«НЕ ЛОЖИСЬ НА КРОВАТИ»'];
    let TAKEN = null;
    const taken = () => { if (!TAKEN) { try { TAKEN = JSON.parse(safe(() => world.getDynamicProperty('mchub_hosp_taken'), '[]') || '[]'); } catch (e) { TAKEN = []; } } return TAKEN; };
    onUse((p, b) => {
      const id = b.typeId; if (!/^mchub:hosp_/.test(id)) return;
      const k = id.slice(11);
      if (k === 'door') { if (p.isSneaking) return; if (inHosp(p)) { bar(p, '§7Эта дверь заколочена изнутри. Ищи главный выход.'); return; } enterHosp(p); return; }
      if (k === 'exit') {
        if (p.isSneaking) return;
        if (inHosp(b)) { if (!stateOf(b, 'mchub:locked', true)) leaveHosp(p, 'exit'); else { snd(p, 'random.door_close', 0.6); bar(p, '§cГлавный выход закрыт на цепь. §fОткрыть можно с пульта в кабинете главврача (конец центрального коридора). Кабинет открывается ключ-картой.'); } return; }
        const lk = stateOf(b, 'mchub:locked', true); setState(b, 'mchub:locked', !lk); snd(p, lk ? 'random.door_open' : 'random.door_close'); bar(p, lk ? '§aДвери открыты' : '§7Двери заперты на цепь'); return;
      }
      if (k === 'keydoor') {
        if (stateOf(b, 'mchub:open', false)) { setState(b, 'mchub:open', false); snd(p, 'random.door_close'); return; }
        if (hasItem(p, P + 'hosp_keycard') || creative(p)) { setState(b, 'mchub:open', true); snd(p, 'random.orb', 2); snd(p, 'random.door_open'); bar(p, '§aПиип! Ключ-карта подошла.'); }
        else { snd(p, 'note.bass', 0.5); bar(p, inHosp(b) ? '§cЗаперто. Нужна ключ-карта — её спрятали в одном из шкафов с лекарствами.' : '§cЗаперто. Нужна ключ-карта.'); }
        return;
      }
      if (k === 'digit') { const v = (stateOf(b, 'mchub:d', 0) + 1) % 10; setState(b, 'mchub:d', v); snd(p, 'random.click', 1.2 + v * 0.05); if (inHosp(b)) checkCode(p, b.dimension); else bar(p, '§eКодовый замок: ' + v); return; }
      if (k === 'lamp') { const on = stateOf(b, 'mchub:on', 1); setState(b, 'mchub:on', on ? 0 : 1); snd(p, 'random.click', on ? 0.8 : 1.2); bar(p, on ? '§7Лампа выключена' : '§fЛампа зажужжала и загорелась'); return; }
      if (k === 'note') { readNote(p, b); return; }
      if (k === 'cabinet') { openCabinet(p, b); return; }
      if (k === 'locker') { if (!p.isSneaking) hide(p, b); return; }
      if (k === 'bed') { rest(p, b); return; }
      if (k === 'gurney') { pushGurney(p, b); return; }
      if (k === 'xray') { xray(p, b); return; }
      if (k === 'desk') { deskInfo(p); return; }
      if (k === 'scrawl') { bar(p, '§4На стене красной краской: ' + SCRAWL[Math.abs(b.location.x * 7 + b.location.y * 3 + b.location.z * 13) % SCRAWL.length]); snd(p, 'dig.stone', 0.6); return; }
      const h = held(p); if (h && !/^mchub:hosp_(bandage|pills|keycard)$/.test(h.typeId)) return; // дальше — пустой рукой (или с бинтом, таблетками, картой)
      if (k === 'floor') { footprints(p, b); return; }
      if (k === 'tile' || k === 'paint') { snd(p, 'dig.stone', 0.8); bar(p, '§7Тук-тук…'); if (inHosp(b) && Math.random() < 0.22) system.runTimeout(() => { snd(p, 'dig.gravel', 0.5); bar(p, '§8…кто-то скребётся с той стороны.'); }, 30); return; }
      if (k === 'ceiling') {
        const L = b.location, kk = L.x + ',' + L.z;
        if (inHosp(b) && hash(L.x, L.z, 700) < 0.05 && taken().indexOf(kk) < 0) { const t = taken(); t.push(kk); if (t.length > 300) t.shift(); safe(() => world.setDynamicProperty('mchub_hosp_taken', JSON.stringify(t))); give(p, P + 'hosp_bandage', 1); snd(p, 'random.pop', 0.8); bar(p, '§aЗа панелью потолка спрятан бинт!'); return; }
        for (let n = 0; n < 5; n++) ptc(b.dimension, 'minecraft:basic_smoke_particle', { x: L.x + Math.random(), y: L.y - 0.1, z: L.z + Math.random() });
        snd(p, 'dig.gravel', 1.3); bar(p, '§7С потолка сыплется штукатурка…');
      }
    });

    // ---------- бинт и таблетки ----------
    try {
      world.afterEvents.itemCompleteUse.subscribe(ev => {
        const p = ev.source, it = ev.itemStack; if (!p || !it) return;
        if (it.typeId === P + 'hosp_bandage') { for (const e of ['poison', 'wither', 'weakness']) unfx(p, e); fx(p, 'instant_health', 1, 0); fx(p, 'regeneration', 60, 0); snd(p, 'random.pop', 0.7); bar(p, '§aТы перевязал раны.'); }
        if (it.typeId === P + 'hosp_pills') { for (const e of ['darkness', 'blindness', 'nausea', 'slowness', 'weakness']) unfx(p, e); fx(p, 'speed', 600, 0); snd(p, 'random.burp', 1.3); bar(p, '§aСтрах прошёл. Ноги сами бегут быстрее!'); }
      });
    } catch (e) { }
    // ---------- монстр ударил ----------
    const HURT = { 'mchub:hosp_nurse': '§bМедсестра коснулась тебя ледяной рукой! Смотри на неё — она замрёт.', 'mchub:hosp_orderly': '§cСанитар ударил тебя! Спрячься в шкафчик или загороди путь каталкой.', 'mchub:hosp_crawler': '§cПациент вцепился тебе в ногу! Он боится света.', 'mchub:hosp_doctor': '§4Главврач догнал тебя! Беги к выходу!' };
    try {
      world.afterEvents.entityHurt.subscribe(ev => {
        const v = ev.hurtEntity, s = ev.damageSource && ev.damageSource.damagingEntity;
        if (!v || v.typeId !== 'minecraft:player' || !s || !HURT[s.typeId]) return;
        run(v.dimension, 'camerashake add "' + v.name + '" 0.4 0.4 positional'); bar(v, HURT[s.typeId]);
        if (s.typeId === P + 'hosp_nurse') fx(v, 'slowness', 40, 1);
      });
    } catch (e) { }
    try {
      world.afterEvents.entityDie.subscribe(ev => {
        const e = ev.deadEntity; if (!e || e.typeId !== P + 'hosp_doctor') return;
        const k = ev.damageSource && ev.damageSource.damagingEntity;
        if (k && k.typeId === 'minecraft:player') { say(k, '§6Ты победил Главврача! Теперь беги к выходу — больница больше не держит.'); snd(k, 'random.totem', 1); }
      });
    } catch (e) { }
    try { world.afterEvents.playerSpawn.subscribe(ev => { const p = ev.player; if (IN.has(p.id)) { IN.delete(p.id); run(p.dimension, 'fog "' + p.name + '" remove mchub_hosp'); } HID.delete(p.id); PEND.delete(p.id); }); } catch (e) { }

    // ---------- жизнь больницы ----------
    const IN = new Set(), NLOOK = new Map(), BORN = new Map(), SAID = new Map();
    const cellOf = v => S * Math.floor(v / S) + 3; // центр клетки (в координатах плана)
    const lampOf = (d, x, z) => { const u = x - X0, v = z - Z0; if (u < 0 || v < 0 || u >= BW || v >= BD) return null; const b = blockAt(d, X0 + cellOf(u), Y + 3, Z0 + cellOf(v)); return b && b.typeId === P + 'hosp_lamp' ? b : null; };
    const lit = (d, x, z) => { const b = lampOf(d, x, z); return !!b && stateOf(b, 'mchub:on', 0) > 0; };
    function openSpot(d, x, z) {
      const u = Math.floor(x - X0), v = Math.floor(z - Z0); if (u < 1 || v < 1 || u >= BW - 1 || v >= BD - 1) return null;
      const cu = cellOf(u), cv = cellOf(v);
      for (const [a, b] of [[0, 0], [-1, 1], [1, -1], [1, 1], [-1, -1]]) { const X = X0 + cu + a, Z = Z0 + cv + b, f = blockAt(d, X, Y - 1, Z), a1 = blockAt(d, X, Y, Z), a2 = blockAt(d, X, Y + 1, Z); if (f && f.typeId === P + 'hosp_floor' && isAir(a1) && isAir(a2)) return { x: X, z: Z }; }
      return null;
    }
    const count = (d, L, t, r) => safe(() => d.getEntities({ type: t, location: L, maxDistance: r }), []).length;
    function spawnNear(p, type, rmin, rmax, behind, dark) {
      const d = p.dimension, L = p.location, yw = yawOf(p) * Math.PI / 180;
      for (let t = 0; t < 8; t++) {
        const ang = behind ? Math.atan2(-Math.cos(yw), Math.sin(yw)) + (Math.random() - 0.5) * 1.2 : Math.random() * Math.PI * 2, dist = rmin + Math.random() * (rmax - rmin);
        const q = openSpot(d, L.x + Math.cos(ang) * dist, L.z + Math.sin(ang) * dist); if (!q) continue;
        if (dark && lit(d, q.x, q.z)) continue;
        const e = safe(() => d.spawnEntity(type, { x: q.x + 0.5, y: Y, z: q.z + 0.5 })); if (e) { BORN.set(e.id, T); return e; }
      }
      return null;
    }
    function flicker(p) {
      const d = p.dimension, L = p.location, x = Math.floor(L.x) + Math.floor((Math.random() - 0.5) * 16), z = Math.floor(L.z) + Math.floor((Math.random() - 0.5) * 16);
      const b = lampOf(d, x, z); if (!b) return; const m = stateOf(b, 'mchub:on', 0); if (!m) return;
      const bl = b.location; setState(b, 'mchub:on', 0); sndAt(p, 'random.click', 0.5, 1.8);
      const long = Math.random() < 0.25;
      system.runTimeout(() => { const q = blockAt(d, bl.x, bl.y, bl.z); if (q && q.typeId === P + 'hosp_lamp' && stateOf(q, 'mchub:on', 0) === 0) setState(q, 'mchub:on', escOn() ? 2 : m); }, long ? 50 + Math.floor(Math.random() * 60) : 3 + Math.floor(Math.random() * 6));
      if (long && !peaceful() && !HID.has(p.id) && count(d, L, P + 'hosp_nurse', 48) === 0 && Math.random() < 0.4) {
        // медсестра появляется там, где погас свет (или за спиной)
        const q = openSpot(d, bl.x, bl.z), far = q && Math.hypot(q.x - L.x, q.z - L.z);
        const e = q && far > 3 && far < 20 ? safe(() => d.spawnEntity(P + 'hosp_nurse', { x: q.x + 0.5, y: Y, z: q.z + 0.5 })) : spawnNear(p, P + 'hosp_nurse', 5, 9, true, true);
        if (e) { BORN.set(e.id, T); sndAt(p, 'mob.ghast.moan', 0.35, 1.7); bar(p, '§8Свет погас… в темноте кто-то тихо дышит.'); }
      }
    }
    function lampsAround(d, L, alarm) {
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
        const b = lampOf(d, L.x + a * S, L.z + c * S); if (!b) continue; const m = stateOf(b, 'mchub:on', 0);
        if (alarm && m === 1) setState(b, 'mchub:on', 2); else if (!alarm && m === 2) setState(b, 'mchub:on', 1);
      }
    }
    function vanish(e, why) {
      const L = e.location; for (let k = 0; k < 8; k++) ptc(e.dimension, 'minecraft:basic_smoke_particle', { x: L.x + (Math.random() - 0.5), y: L.y + Math.random() * 2, z: L.z + (Math.random() - 0.5) });
      for (const p of players()) if (p.dimension === e.dimension && Math.hypot(p.location.x - L.x, p.location.z - L.z) < 24) { sndAt(p, 'mob.endermen.portal', 0.6, 0.6); if (why) bar(p, why); }
      NLOOK.delete(e.id); BORN.delete(e.id); safe(() => e.remove());
    }
    let K = 0;
    system.runInterval(() => { if (!LEAD()) return;
      K++; const ps = players(), d = endDim();
      if (ESC && T >= ESC.end) { ESC = null; for (const p of ps) if (inHosp(p)) { say(p, '§cДвери снова заперлись! Вернись к пульту в кабинете главврача и набери код ещё раз.'); snd(p, 'random.door_close', 0.6); } }
      for (const p of ps) {
        if (HID.has(p.id)) hideTick(p);
        if (!inHosp(p)) { if (IN.has(p.id)) { IN.delete(p.id); run(p.dimension, 'fog "' + p.name + '" remove mchub_hosp'); } continue; }
        if (!IN.has(p.id)) { IN.add(p.id); run(p.dimension, 'fog "' + p.name + '" push mchub:hosp_fog mchub_hosp'); }
        if (PEND.has(p.id) || GO.has(p.id)) continue;
        const L = p.location;
        // провалился или вылез за стены — обратно в холл
        if (L.y < Y - 4 || L.y > Y + 8 || L.x < X0 - 2 || L.z < Z0 - 2 || L.x > X0 + BW + 1 || L.z > Z0 + BD + 1) { safe(() => p.teleport({ x: SPAWN.x + 0.5, y: Y + 0.1, z: SPAWN.z + 0.5 })); fx(p, 'slow_falling', 60, 0); bar(p, '§7Больница не отпускает… Ищи главный выход.'); continue; }
        if (escOn()) { if (K % 2 === 0) bar(p, '§c§lБЕГИ К ГЛАВНОМУ ВЫХОДУ! §r§cОсталось ' + Math.ceil((ESC.end - T) / 20) + ' с'); if (K % 3 === 0) sndAt(p, 'note.pling', 0.6, K % 6 === 0 ? 0.6 : 0.5); }
        lampsAround(p.dimension, L, escOn());
        if (Math.random() < 0.08) flicker(p);
        if (K % 9 === 0 && Math.random() < 0.5) sndAt(p, pick(['ambient.cave', 'random.door_close', 'mob.zombie.say', 'dig.gravel']), 0.25, 0.5 + Math.random() * 0.3);
        if (peaceful() || HID.has(p.id)) continue;
        const all = near(p.dimension, L, 40).filter(e => /^mchub:hosp_(nurse|orderly|crawler)$/.test(e.typeId)).length;
        if (all < 4) {
          if (K % 3 === 0 && Math.random() < 0.08 && count(p.dimension, L, P + 'hosp_orderly', 48) < 2 && spawnNear(p, P + 'hosp_orderly', 12, 18, false, true)) bar(p, '§8Тяжёлые шаги… Санитар вышел на обход.');
          else if (K % 4 === 0 && Math.random() < 0.06 && count(p.dimension, L, P + 'hosp_crawler', 48) < 2 && spawnNear(p, P + 'hosp_crawler', 8, 14, false, true)) bar(p, '§8Где-то под кроватью что-то шуршит…');
        }
        if (!lit(p.dimension, L.x, L.z)) { const s = SAID.get(p.id); if (!s || T - s > 1600) { SAID.set(p.id, T); bar(p, '§8Здесь темно… Включи лампу — нажми на неё. Монстры не любят свет.'); } }
      }
      // монстры рядом с игроками (и в больнице, и дома — если их вызвали яйцом)
      const seen = new Set();
      for (const p of ps) for (const e of near(p.dimension, p.location, 72)) {
        if (seen.has(e.id) || !/^mchub:hosp_/.test(e.typeId)) continue; seen.add(e.id);
        const L = e.location, inH = inHosp(e);
        if (e.typeId === P + 'hosp_nurse') {
          const looked = ps.some(q => q.dimension === e.dimension && Math.hypot(q.location.x - L.x, q.location.z - L.z) < 32 && safe(() => q.getEntitiesFromViewDirection({ maxDistance: 32 }), []).some(h => (h.entity || h).id === e.id));
          if (looked) { fx(e, 'slowness', 15, 20); const n = (NLOOK.get(e.id) || 0) + 1; NLOOK.set(e.id, n); if (n >= 4) { vanish(e, '§bМедсестра растаяла под твоим взглядом.'); continue; } }
          else { NLOOK.delete(e.id); fx(e, 'speed', 15, 1); }
          if (inH && lit(e.dimension, L.x, L.z) && Math.random() < 0.3) { vanish(e, '§bСвет прогнал медсестру.'); continue; }
          if (!BORN.has(e.id)) BORN.set(e.id, T); if (T - BORN.get(e.id) > 1800) { vanish(e, null); continue; }
        }
        if (e.typeId === P + 'hosp_crawler' && inH && lit(e.dimension, L.x, L.z)) { fx(e, 'slowness', 15, 3); fx(e, 'weakness', 15, 2); }
        if (e.typeId === P + 'hosp_orderly' || e.typeId === P + 'hosp_doctor') for (const q of ps) {
          if (q.dimension !== e.dimension) continue; const dd = Math.hypot(q.location.x - L.x, q.location.z - L.z);
          if (dd < 14 && K % 2 === 0) sndAt(q, 'mob.zombie.step', 0.7, 0.5); if (dd < 8 && !HID.has(q.id)) fx(q, 'darkness', 60, 0);
        }
        // Главврач не отстаёт: если ты убежал далеко — появляется ближе
        if (e.typeId === P + 'hosp_doctor' && inH && K % 4 === 0) {
          const hs = ps.filter(q => inHosp(q) && !HID.has(q.id)); if (!hs.length) continue;
          const t = hs.reduce((a, q) => Math.hypot(q.location.x - L.x, q.location.z - L.z) < Math.hypot(a.location.x - L.x, a.location.z - L.z) ? q : a);
          if (Math.hypot(t.location.x - L.x, t.location.z - L.z) > 28) { const yw = yawOf(t) * Math.PI / 180; for (let k = 0; k < 6; k++) { const ang = Math.atan2(-Math.cos(yw), Math.sin(yw)) + (Math.random() - 0.5), q = openSpot(e.dimension, t.location.x + Math.cos(ang) * 14, t.location.z + Math.sin(ang) * 14); if (q) { safe(() => e.teleport({ x: q.x + 0.5, y: Y, z: q.z + 0.5 })); sndAt(t, 'mob.ravager.roar', 0.5, 0.8); bar(t, '§4Главврач идёт за тобой!'); break; } } }
        }
      }
      // главный выход: открыт только во время побега; монстры без игроков рядом — исчезают
      if (d && ps.some(inHosp)) {
        const ex = blockAt(d, EXIT.x, Y, EXIT.z); if (ex && ex.typeId === P + 'hosp_exit' && stateOf(ex, 'mchub:locked', true) === escOn()) setState(ex, 'mchub:locked', !escOn());
        const hs = ps.filter(inHosp), C = { x: X0 + BW / 2, y: Y, z: Z0 + BD / 2 };
        for (const e of safe(() => d.getEntities({ location: C, maxDistance: 90 }), [])) {
          if (!/^mchub:hosp_/.test(e.typeId) && e.typeId !== 'minecraft:enderman') continue; if (!inHosp(e)) continue;
          if (e.typeId === 'minecraft:enderman' || !hs.some(p => Math.hypot(p.location.x - e.location.x, p.location.z - e.location.z) < 64)) safe(() => e.remove());
        }
      }
    }, 10);
  }

  // ---------- картинка мода (приложение) ----------
  const put = (S, list, x, y, z, yaw, s) => S.model(list, R.mul(R.T(x, y, z), R.RY(yaw || 0), R.S(s || 1)));
  const glow = (c, x, y, r, col, a) => MC.art.glow(c, x, y, r, col, a == null ? 1 : a);
  MC.art.scenes.horrorHospital = (S) => {
    // те же блоки, что в паке: палата и коридор (кафель и зелёная краска), мигающие лампы, кровати, каталка, шкафчик, выход на цепи и монстры
    const PI = Math.PI, fig = (skin, pose, x, z, yaw, size) => S.model(SK.figure(skin, pose), R.mul(R.T(x, 0, z), R.RY(yaw), R.S(size / 16)));
    for (let x = 0; x < 8; x++) for (let z = 0; z < 9; z++) S.block(x, -1, z, 'hosp_floor');
    const wall = (x, z, top, mid) => { S.block(x, 0, z, 'hosp_paint'); S.block(x, 1, z, mid || 'hosp_paint'); S.block(x, 2, z, top || 'hosp_tile'); };
    for (let i = 0; i < 8; i++) wall(i, 0, i === 3 ? 'hosp_scrawl' : null);
    for (let i = 1; i < 9; i++) wall(0, i, i === 5 ? 'hosp_scrawl' : null);
    for (const z of [1, 2, 6, 7, 8]) wall(4, z); S.block(4, 2, 3, 'hosp_tile'); S.block(4, 2, 4, 'hosp_tile'); S.block(4, 2, 5, 'hosp_tile');
    // палата слева
    put(S, MD.bed(), 1.5, 0, 1.6, PI / 2); put(S, MD.bed(), 1.5, 0, 6.2, PI / 2); put(S, MD.cabinet(true), 3.0, 0, 1.5, 0);
    put(S, MD.lamp(0), 2.5, 2, 4.5, 0); put(S, MD.note(), 1, 1, 4.0, PI / 2);
    // коридор справа: выход на цепи, аварийная лампа, каталка, шкафчик
    put(S, MD.exit(true), 6.2, 0, 1.5, 0); put(S, MD.lamp(2), 6.2, 2, 2.5, 0); put(S, MD.lamp(1), 6.2, 2, 6.5, 0);
    put(S, MD.gurney(), 7.1, 0, 4.6, 0.12); put(S, MD.locker(), 5.5, 0, 7.4, PI / 2);
    // монстры
    fig(HS.skins.orderly(), { ra: -1.45, la: -1.25, rl: 0.4, ll: -0.4 }, 5.9, 4.4, PI * 0.2, 1.25);
    fig(HS.skins.nurse(), { ra: -0.2, la: -0.15 }, 2.3, 3.9, PI * 0.3, 1);
    S.groups[S.groups.length - 1].boxes.forEach(b => b.alpha = 0.55);
    fig(HS.skins.crawler(), { ra: -1.7, la: -1.6, rl: 0.25, ll: -0.25, hp: 0.3 }, 2.6, 7.7, PI * 0.25, 0.8);
    const EYES = [[5.9, 4.4, PI * 0.2, 1.25, 'rgba(255,215,60,.95)'], [2.6, 7.7, PI * 0.25, 0.8, 'rgba(245,245,235,.9)'], [2.3, 3.9, PI * 0.3, 1, 'rgba(160,190,255,.55)']];
    return {
      pitch: 0.78, zoom: 1.45, bg: (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b120e'); g.addColorStop(1, '#040605'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
      post: (c, W, H, S2) => {
        c.fillStyle = 'rgba(8,24,16,.34)'; c.fillRect(0, 0, W, H);
        const w = S2.project(6.2, 2.85, 6.5); glow(c, w[0], w[1], W * 0.16, 'rgba(225,255,235,.30)');
        const r = S2.project(6.2, 2.85, 2.5); glow(c, r[0], r[1], W * 0.2, 'rgba(255,35,25,.42)');
        const e = S2.project(6.2, 1.75, 1.2); glow(c, e[0], e[1], W * 0.07, 'rgba(255,40,40,.55)');
        for (const [x, z, yw, sz, col] of EYES) { const k = sz / 16; for (const lx of [-2, 2]) { const q = S2.project(x + (Math.cos(yw) * lx + Math.sin(yw) * 4.6) * k, 27.5 * k, z + (-Math.sin(yw) * lx + Math.cos(yw) * 4.6) * k); glow(c, q[0], q[1], W * 0.014, col); } }
        const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
    };
  };
  function PI2(k) { return Math.PI * k; }

  const HELLO = 'Заброшенная больница: поставь «Дверь больницы» и нажми на неё. Найди ключ-карту, разгадай записки, набери код — и беги, пока Главврач не догнал!';
  const HOW = 'Всё лежит в творческом (поиск «больниц», «Каталка», «Шкафчик», «Ключ-карта») и крафтится на верстаке. Поставь «Дверь больницы» (4 доски, красный краситель и жемчуг Края) и нажми на неё — окажешься в огромной заброшенной больнице: длинные коридоры с мигающим светом, палаты, кладовые, операционные и кабинет рентгена. Она строится вокруг тебя, пока ты ходишь. Главный выход в холле закрыт на цепь. Как сбежать: 1) найди ключ-карту — она в одном из шкафов с лекарствами; 2) прочитай 4 записки с загадками — каждая даёт одну цифру кода (нажми на записку ещё раз — увидишь ответ); 3) открой ключ-картой кабинет главврача в конце центрального коридора и набери код на 4 табло (нажимай — цифра меняется); 4) цепь упадёт на 2 минуты, но проснётся Главврач — беги в холл к главному выходу! Нажми на пол пустой рукой — следы подскажут, куда идти; нажми на стойку регистратуры — увидишь, что уже найдено. Монстры: Медсестра-призрак приходит, когда гаснет свет, и замирает, если на неё смотреть; Санитар медленный, но сильный — спрячься от него в шкафчик (нажми на шкафчик, присядь — выйти) или загороди путь каталкой (нажми на каталку — она откатится); Пациент выползает из-под кроватей и боится света. Рентген-экран показывает монстров за стенами, лампу можно включить нажатием, на кровати можно отдохнуть. Бинт лечит, таблетки снимают страх и ускоряют. После каждого побега код новый. На мирной сложности монстров нет.';
  const INFO = {
    'mchub:hosp_door': 'Дверь больницы: нажми — окажешься в заброшенной больнице. Выход — через главный выход в холле.',
    'mchub:hosp_exit': 'Главный выход: в больнице открывается, только когда набран код на пульте главврача. Дома — двери: нажми, чтобы открыть или запереть.',
    'mchub:hosp_keydoor': 'Дверь с ключ-картой: открывается, только если у тебя есть ключ-карта. Нажми ещё раз — закроется.',
    'mchub:hosp_digit': 'Кодовый замок: нажми — цифра сменится. В кабинете главврача 4 таких табло — набери код из записок.',
    'mchub:hosp_lamp': 'Мигающая лампа: светит и иногда гаснет. Нажми — включится или выключится. Во время побега горит красным.',
    'mchub:hosp_bed': 'Больничная кровать: нажми — отдохнёшь и подлечишься. Но под кроватью кто-то может прятаться…',
    'mchub:hosp_gurney': 'Каталка: нажми — она откатится от тебя на блок. Загороди ею проход от монстров.',
    'mchub:hosp_cabinet': 'Шкаф с лекарствами: в больнице внутри бинты, таблетки, хлеб, факелы, а в одном — ключ-карта. Дома это аптечка: нажми — подлечит (раз в минуту).',
    'mchub:hosp_locker': 'Шкафчик: нажми — спрячешься внутри, монстры тебя не увидят. Присядь — вылезешь.',
    'mchub:hosp_note': 'Записка: нажми — прочитаешь. В больнице 4 записки с загадками — в них цифры кода.',
    'mchub:hosp_xray': 'Рентген-экран: нажми — покажет, какие монстры бродят рядом и где.',
    'mchub:hosp_desk': 'Стойка регистратуры: нажми — узнаешь, что уже нашёл (ключ-карта, цифры кода) и сколько раз сбежал.',
    'mchub:hosp_tile': 'Кафельная стена. Постучи пустой рукой… иногда кто-то скребётся в ответ.',
    'mchub:hosp_paint': 'Крашеная стена — нижняя часть стен больницы. Постучи пустой рукой.',
    'mchub:hosp_floor': 'Больничный пол. В больнице нажми пустой рукой — следы подскажут, куда идти.',
    'mchub:hosp_ceiling': 'Больничный потолок. За некоторыми панелями спрятаны бинты — нажми пустой рукой.',
    'mchub:hosp_scrawl': 'Стена с надписью: нажми — прочитаешь, что написано красной краской (там подсказки про монстров).',
    'mchub:hosp_keycard': 'Ключ-карта: открывает двери с замком, в больнице — кабинет главврача. Достаточно, чтобы она была в кармане.',
    'mchub:hosp_bandage': 'Бинт: используй — лечит раны и снимает отравление.',
    'mchub:hosp_pills': 'Успокоительное: выпей — пройдут темнота, тошнота и слабость, а бегать будешь быстрее 30 секунд.',
    'mchub:hosp_nurse': 'Медсестра-призрак приходит, когда гаснет свет. Смотри на неё — замрёт и растает. Свет её прогоняет.',
    'mchub:hosp_orderly': 'Санитар — медленный, но очень сильный. Не видит тех, кто спрятался в шкафчике. Каталка загородит ему путь.',
    'mchub:hosp_crawler': 'Пациент из-под кровати: быстрый, но слабый. Боится света — под лампой еле двигается.',
    'mchub:hosp_doctor': 'Главврач — босс больницы. Просыпается, когда набран код, и гонится за тобой. Победишь — выпадут алмазы.'
  };
  const LOOK = { nurse: { base: '#e8ecf0', spot: '#d4dae0', eyes: '#111111', smile: '#111111', alpha: 0.8 }, orderly: { base: '#8eb0a0', spot: '#5a3424', eyes: '#ffd23a', glow: true }, crawler: { base: '#9cc0d4', spot: '#e8f2f6', eyes: '#f0f0e8', glow: true, teeth: true }, doctor: { base: '#ececea', spot: '#3a3a44', eyes: '#ff2a1a', glow: true, teeth: true } };
  for (const k in LOOK) { MC.eggs.LOOK[P + 'hosp_' + k] = LOOK[k]; MC.eggs.INFO[P + 'hosp_' + k] = INFO[P + 'hosp_' + k]; }
  AD.ext['m-hospital'] = {
    parts: () => [{ id: 'hospital:script', script: body(HOSP_SCRIPT) }, blocksPart(), itemsPart(), worldPart()].concat(mobParts()).map(p => Object.assign(p, { hello: HELLO })),
    how: HOW,
    info: INFO
  };
  HS.HELLO = HELLO;
})();
