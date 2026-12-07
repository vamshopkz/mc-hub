'use strict';
// Мод «Фастфуд»: своё кафе в Minecraft. Гриль жарит котлеты (не забудь снять — подгорят!), фритюрница делает картошку фри
// и наггетсы, печь печёт пиццу (целая пицца ставится на стол, от неё отрезают куски), автомат наливает газировку трёх вкусов,
// аппарат делает мороженое и коктейли (иногда ломается — постучи!), касса даёт заказы покупателей и платит изумрудами,
// за столиком с зонтиком бонусы от еды длятся дольше. У каждого блюда свой бонус.
(function () {
  const AD = MC.addons, DECO = MC.deco, R = MC.r3d, FF = MC.fastfood = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';

  // ---------- текстуры для картинки мода ----------
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  const rgb = (r, g, b) => 'rgb(' + cl(r) + ',' + cl(g) + ',' + cl(b) + ')';
  const px16 = (fn, seed) => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng(seed); for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { x.fillStyle = fn(i, y, r); x.fillRect(i, y, 1, 1); } return c; };
  const TEX = {
    // пол кафе: красно-белая плитка в шашечку
    ff_checker: () => px16((i, y, r) => { const n = (r() - 0.5) * 8, red = ((i >> 3) + (y >> 3)) % 2 === 1, edge = i % 8 === 7 || y % 8 === 7; const v = red ? [196, 46, 40] : [238, 236, 228]; return edge ? rgb(v[0] - 30, v[1] - 30, v[2] - 30) : rgb(v[0] + n, v[1] + n, v[2] + n); }, 'ffchk'),
    ff_tile_r: () => px16((i, y, r) => { const n = (r() - 0.5) * 8; if (i === 15 || y === 15) return rgb(150, 30, 28); return rgb(200 + n, 44 + n * 0.5, 38); }, 'fftr'),
    // стена: белая плитка с красной полосой
    ff_wall: () => px16((i, y, r) => { const n = (r() - 0.5) * 6; if (y >= 6 && y <= 9) return rgb(214 + n, 52, 44); if (i % 8 === 7 || y % 5 === 4) return rgb(200, 204, 210); return rgb(240 + n, 242 + n, 244); }, 'ffwall')
  };
  FF.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]());

  // ---------- 3D-модели (перед к +z) ----------
  const FLAV = [['cola', 'Кола', '#5a2a12'], ['orange', 'Апельсиновая газировка', '#ff8a1a'], ['lime', 'Лаймовая газировка', '#7ad83a']];
  // круглая пицца из полосок: четверти (sx, sz = ±1), сырая — бледная
  function pizzaRows(sx, sz, raw, y0) {
    const l = [], r = 0.42, step = 0.084, dough = raw ? 'c:#f0dcae' : 'c:#dc9a3c', sauce = 'c:#d8452a', cheese = raw ? 'c:#fff4cc' : 'c:#f8d65a';
    for (let k = 0; k < 5; k++) {
      const z0 = k * step, w = Math.sqrt(r * r - (z0 + step / 2) * (z0 + step / 2)), zz = sz > 0 ? z0 : -z0 - step;
      const bx = (ww) => sx > 0 ? 0 : -ww;
      l.push(B(bx(w), y0, zz, w, 0.045, step, dough));
      if (w > 0.06) l.push(B(bx(w - 0.035), y0 + 0.045, zz, w - 0.035, 0.012, step, sauce));
      if (w > 0.09) l.push(B(bx(w - 0.065), y0 + 0.057, zz, w - 0.065, raw ? 0.008 : 0.014, step, cheese));
    }
    if (!raw) for (const [a, b, c] of [[0.13, 0.2, 'c:#b8282a'], [0.27, 0.08, 'c:#b8282a'], [0.07, 0.07, 'c:#b8282a'], [0.22, 0.26, 'c:#3a8a2a']]) l.push(B(sx > 0 ? a : -a - 0.07, y0 + 0.07, sz > 0 ? b : -b - 0.07, 0.07, 0.012, 0.07, c));
    else for (const [a, b] of [[0.12, 0.18], [0.25, 0.07]]) l.push(B(sx > 0 ? a : -a - 0.06, y0 + 0.05, sz > 0 ? b : -b - 0.06, 0.06, 0.03, 0.06, 'c:#c8a888'));
    return l;
  }
  const QUART = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; // что остаётся: сначала съедают передние куски
  const MD = FF.models = {
    // ===== блюда (картинки предметов и столы на картинке мода) =====
    burger: () => {
      const l = [B(-0.4, 0, -0.4, 0.8, 0.12, 0.8, 'c:#d9973f'), B(-0.43, 0.12, -0.43, 0.86, 0.1, 0.86, 'c:#5a3218'), B(-0.46, 0.22, -0.46, 0.92, 0.03, 0.92, 'c:#f5c542'),
        B(-0.3, 0.17, 0.44, 0.1, 0.06, 0.03, 'c:#f5c542'), B(0.12, 0.18, 0.44, 0.08, 0.05, 0.03, 'c:#f5c542'), B(0.44, 0.17, -0.1, 0.03, 0.06, 0.1, 'c:#f5c542'),
        B(-0.45, 0.25, -0.45, 0.9, 0.035, 0.9, 'c:#5fbf3a'), B(-0.49, 0.245, -0.2, 0.06, 0.03, 0.14, 'c:#4fae2e'), B(0.43, 0.245, 0.15, 0.06, 0.03, 0.14, 'c:#4fae2e'), B(-0.1, 0.245, 0.43, 0.16, 0.03, 0.06, 'c:#4fae2e'),
        B(-0.37, 0.285, -0.37, 0.74, 0.05, 0.74, 'c:#d63a2a'), B(-0.42, 0.335, -0.42, 0.84, 0.15, 0.84, 'c:#e0a352'), B(-0.36, 0.485, -0.36, 0.72, 0.06, 0.72, 'c:#e6aa58'), B(-0.24, 0.545, -0.24, 0.48, 0.03, 0.48, 'c:#eab462')];
      for (const [a, b] of [[-0.2, -0.1], [0.05, -0.22], [0.15, 0.05], [-0.08, 0.15], [-0.28, 0.12], [0.24, -0.08], [0.02, 0.0]]) l.push(B(a, b < -0.15 || Math.abs(a) > 0.22 ? 0.545 : 0.575, b, 0.05, 0.02, 0.03, 'c:#fff4d6'));
      return l;
    },
    pizzaSlice: () => {
      const l = [B(-0.4, 0, -0.46, 0.8, 0.1, 0.12, 'c:#d38a34')];
      for (let i = 0; i < 6; i++) { const w = 0.76 * (1 - i / 6.3), z = -0.34 + i * 0.13; l.push(B(-w / 2, 0, z, w, 0.05, 0.13, 'c:#e2a548')); l.push(B(-w / 2 + 0.03, 0.05, z, Math.max(0.04, w - 0.06), 0.02, 0.13, 'c:#f8d65a')); }
      for (const [a, b] of [[-0.2, -0.25], [0.08, -0.2], [-0.05, 0.02], [0.02, 0.22]]) l.push(B(a, 0.07, b, 0.1, 0.015, 0.1, 'c:#b8282a'));
      l.push(B(0.16, 0.07, -0.05, 0.06, 0.015, 0.06, 'c:#3a8a2a'));
      return l;
    },
    // рисунок в приложении: все куски берут глубину крошечной точки над пиццей — так доска не перекрывает их (в игре это не важно)
    pizza: (left, raw) => { const l = [B(-0.001, 0.3, -0.001, 0.002, 0.002, 0.002, 'c:#dc9a3c')]; if (!raw) l.push(B(-0.48, 0, -0.48, 0.96, 0.04, 0.96, 'c:#b88a4a')); const y0 = raw ? 0 : 0.04; QUART.slice(0, left == null ? 4 : left).forEach(([sx, sz]) => pizzaRows(sx, sz, raw, y0).forEach(q => l.push(Object.assign(q, { refIdx: 0 })))); return l; },
    fries: () => {
      const l = [B(-0.22, 0, -0.14, 0.44, 0.42, 0.28, 'c:#d62828'), B(-0.225, 0.14, 0.135, 0.45, 0.07, 0.01, 'c:#f5c542'), B(-0.06, 0.24, 0.136, 0.12, 0.1, 0.01, 'c:#ffffff')];
      [[-0.17, -0.09, 0.2], [-0.09, 0.0, 0.3], [0.0, -0.08, 0.24], [0.08, 0.02, 0.33], [0.14, -0.06, 0.22], [-0.13, 0.05, 0.27], [0.04, 0.06, 0.2], [-0.03, -0.02, 0.36], [0.12, 0.06, 0.25], [-0.18, 0.04, 0.18]].forEach(([x, z, h]) => l.push(B(x, 0.3, z, 0.055, h, 0.055, 'c:#f7c948'), B(x, 0.3 + h, z, 0.055, 0.02, 0.055, 'c:#ffe28a')));
      return l;
    },
    nuggets: () => {
      const l = [B(-0.28, 0, -0.2, 0.56, 0.18, 0.4, 'c:#f5c542'), B(-0.285, 0.06, 0.195, 0.57, 0.05, 0.01, 'c:#d62828'), B(-0.28, 0.18, -0.26, 0.56, 0.18, 0.06, 'c:#f5c542')];
      for (const [x, z, s] of [[-0.22, -0.14, 0.15], [-0.05, -0.12, 0.14], [0.1, -0.15, 0.15], [-0.18, 0.02, 0.14], [0.0, 0.03, 0.15], [0.14, 0.0, 0.13]]) l.push(B(x, 0.16, z, s, 0.08, s * 0.8, 'c:#d8963a'), B(x + 0.02, 0.24, z + 0.02, s - 0.04, 0.02, s * 0.8 - 0.04, 'c:#e8b058'));
      l.push(B(0.32, 0, 0.0, 0.18, 0.12, 0.18, 'c:#f4f4f4'), B(0.335, 0.12, 0.015, 0.15, 0.01, 0.15, 'c:#d8452a'));
      return l;
    },
    hotdog: () => {
      const l = [B(-0.45, 0, -0.13, 0.9, 0.1, 0.26, 'c:#e0a352'), B(-0.45, 0.1, -0.15, 0.9, 0.1, 0.07, 'c:#e6aa58'), B(-0.45, 0.1, 0.08, 0.9, 0.1, 0.07, 'c:#e6aa58'), B(-0.54, 0.1, -0.075, 1.08, 0.13, 0.15, 'c:#b0442a'), B(-0.56, 0.12, -0.055, 0.03, 0.09, 0.11, 'c:#9a3a22'), B(0.53, 0.12, -0.055, 0.03, 0.09, 0.11, 'c:#9a3a22')];
      for (let i = 0; i < 8; i++) l.push(B(-0.4 + i * 0.1, 0.23, i % 2 ? -0.05 : 0.0, 0.1, 0.02, 0.05, 'c:#f5d42a'));
      return l;
    },
    // шаурма: лаваш в бумаге, сверху начинка
    shawarma: () => [B(-0.12, 0, -0.12, 0.24, 0.1, 0.24, 'c:#f4f4f4'), B(-0.125, 0.1, -0.125, 0.25, 0.06, 0.25, 'c:#d62828'), B(-0.13, 0.16, -0.13, 0.26, 0.14, 0.26, 'c:#f4f4f4'),
      B(-0.11, 0.3, -0.11, 0.22, 0.08, 0.22, 'c:#ead6a2'), B(-0.115, 0.38, -0.115, 0.23, 0.02, 0.23, 'c:#d2b27a'), B(-0.11, 0.4, -0.11, 0.22, 0.1, 0.22, 'c:#ead6a2'), B(-0.115, 0.5, -0.115, 0.23, 0.02, 0.23, 'c:#d2b27a'),
      B(-0.1, 0.52, -0.1, 0.2, 0.05, 0.2, 'c:#c8763a'), B(-0.1, 0.57, -0.08, 0.07, 0.04, 0.07, 'c:#5fbf3a'), B(0.03, 0.57, -0.03, 0.06, 0.035, 0.06, 'c:#d63a2a'), B(-0.04, 0.57, 0.04, 0.07, 0.03, 0.05, 'c:#f4f0e0'), B(0.02, 0.57, -0.1, 0.06, 0.05, 0.05, 'c:#5fbf3a'), B(-0.08, 0.57, 0.03, 0.04, 0.05, 0.04, 'c:#a8502a')],
    donut: () => {
      const ring = (y, h, mat, k) => [B(-0.35 + k, y, -0.2 + k, 0.24 - k, h, 0.4 - 2 * k, mat), B(0.11, y, -0.2 + k, 0.24 - k, h, 0.4 - 2 * k, mat), B(-0.2 + k, y, 0.11, 0.4 - 2 * k, h, 0.24 - k, mat), B(-0.2 + k, y, -0.35 + k, 0.4 - 2 * k, h, 0.24 - k, mat)];
      const l = ring(0, 0.14, 'c:#d89a4a', 0).concat(ring(0.14, 0.04, 'c:#ff7ab0', 0.025));
      const cols = ['#ffffff', '#4fc3f7', '#ffe14d', '#7ad83a', '#ff5a5a'];
      [[-0.28, -0.05], [-0.22, 0.14], [-0.05, 0.26], [0.14, 0.2], [0.25, 0.02], [0.2, -0.18], [0.0, -0.27], [-0.17, -0.22], [0.27, -0.1], [-0.27, 0.05]].forEach(([a, b], i) => l.push(B(a, 0.18, b, i % 2 ? 0.05 : 0.03, 0.012, i % 2 ? 0.03 : 0.05, 'c:' + cols[i % 5])));
      return l;
    },
    soda: (fl) => { const col = FLAV[fl || 0][2]; return [B(-0.14, 0, -0.14, 0.28, 0.13, 0.28, 'c:#f4f4f4'), B(-0.15, 0.13, -0.15, 0.3, 0.22, 0.3, 'c:' + col), B(-0.06, 0.19, 0.15, 0.12, 0.1, 0.006, 'c:#ffffff'), B(-0.16, 0.35, -0.16, 0.32, 0.15, 0.32, 'c:#f4f4f4'), B(-0.17, 0.5, -0.17, 0.34, 0.04, 0.34, 'c:#e4e4e4'), B(-0.1, 0.54, -0.1, 0.2, 0.02, 0.2, 'c:#d8d8d8'), B(0.03, 0.56, -0.02, 0.04, 0.24, 0.04, 'c:#ff4fa8')]; },
    shake: () => [B(-0.13, 0, -0.13, 0.26, 0.1, 0.26, 'c:#ffb0cc'), B(-0.14, 0.1, -0.14, 0.28, 0.08, 0.28, 'c:#ffffff'), B(-0.15, 0.18, -0.15, 0.3, 0.27, 0.3, 'c:#ffb0cc'), B(-0.16, 0.45, -0.16, 0.32, 0.08, 0.32, 'c:#fffaf0'), B(-0.11, 0.53, -0.11, 0.22, 0.07, 0.22, 'c:#fffaf0'), B(-0.06, 0.6, -0.06, 0.12, 0.05, 0.12, 'c:#fffaf0'), B(-0.035, 0.65, -0.035, 0.07, 0.07, 0.07, 'c:#d62828'), B(-0.005, 0.72, -0.005, 0.01, 0.05, 0.01, 'c:#3a8a2a'), B(0.07, 0.5, 0.0, 0.04, 0.3, 0.04, 'c:#4fc3f7')],
    iceCream: () => [B(-0.03, 0, -0.03, 0.06, 0.08, 0.06, 'c:#c88a40'), B(-0.06, 0.08, -0.06, 0.12, 0.1, 0.12, 'c:#d29848'), B(-0.09, 0.18, -0.09, 0.18, 0.1, 0.18, 'c:#d8a050'), B(-0.12, 0.28, -0.12, 0.24, 0.1, 0.24, 'c:#dca656'), B(-0.14, 0.38, -0.14, 0.28, 0.06, 0.28, 'c:#e2ae5e'),
      B(-0.16, 0.44, -0.16, 0.32, 0.15, 0.32, 'c:#fff4dc'), B(-0.14, 0.59, -0.14, 0.28, 0.13, 0.28, 'c:#ff9ec4'), B(-0.09, 0.72, -0.09, 0.18, 0.06, 0.18, 'c:#ff9ec4'), B(-0.035, 0.78, -0.035, 0.07, 0.07, 0.07, 'c:#d62828'),
      B(-0.125, 0.2, 0.09, 0.01, 0.01, 0.01, 'c:#a06a30'), B(-0.15, 0.44, 0.13, 0.06, 0.05, 0.04, 'c:#fff4dc'), B(0.08, 0.57, 0.12, 0.05, 0.06, 0.04, 'c:#ff9ec4')],
    patty: () => { const l = [B(-0.3, 0, -0.3, 0.6, 0.12, 0.6, 'c:#6a3a1e'), B(-0.34, 0.02, -0.22, 0.04, 0.08, 0.44, 'c:#6a3a1e'), B(0.3, 0.02, -0.22, 0.04, 0.08, 0.44, 'c:#6a3a1e'), B(-0.22, 0.02, -0.34, 0.44, 0.08, 0.04, 'c:#6a3a1e'), B(-0.22, 0.02, 0.3, 0.44, 0.08, 0.04, 'c:#6a3a1e')]; for (let i = 0; i < 4; i++) l.push(B(-0.26, 0.12, -0.24 + i * 0.14, 0.52, 0.01, 0.04, 'c:#2e1a0c')); return l; },
    cup: () => [B(-0.16, 0, -0.16, 0.32, 0.5, 0.32, 'c:#f4f4f4'), B(-0.165, 0.15, -0.165, 0.33, 0.12, 0.33, 'c:#d62828'), B(-0.12, 0.49, -0.12, 0.24, 0.012, 0.24, 'c:#c8c8c8')],
    cone: () => [B(-0.03, 0, -0.03, 0.06, 0.08, 0.06, 'c:#c88a40'), B(-0.06, 0.08, -0.06, 0.12, 0.1, 0.12, 'c:#d29848'), B(-0.09, 0.18, -0.09, 0.18, 0.1, 0.18, 'c:#d8a050'), B(-0.12, 0.28, -0.12, 0.24, 0.1, 0.24, 'c:#dca656'), B(-0.14, 0.38, -0.14, 0.28, 0.06, 0.28, 'c:#e2ae5e'), B(-0.1, 0.44, -0.1, 0.2, 0.01, 0.2, 'c:#7a5428')],

    // ===== кухня (блоки) =====
    grill: (st) => {
      const D = 'c:#2a2a2e', l = [];
      for (const [x, z] of [[-0.38, -0.28], [0.32, -0.28], [-0.38, 0.22], [0.32, 0.22]]) l.push(B(x, 0, z, 0.06, 0.46, 0.06, D));
      l.push(B(-0.36, 0.16, -0.24, 0.72, 0.03, 0.48, 'c:#5a5a62'));
      l.push(B(-0.44, 0.46, -0.32, 0.88, 0.24, 0.64, D), B(-0.45, 0.5, 0.31, 0.9, 0.04, 0.02, 'c:#d62828'));
      l.push(B(-0.4, 0.66, -0.28, 0.8, 0.04, 0.56, 'n:#ff5a1a'), B(-0.3, 0.67, -0.18, 0.12, 0.04, 0.1, 'n:#ffb43a'), B(0.1, 0.67, 0.05, 0.14, 0.04, 0.1, 'n:#ffb43a'));
      for (let i = 0; i < 7; i++) l.push(B(-0.42, 0.72, -0.27 + i * 0.085, 0.84, 0.02, 0.025, 'c:#9a9aa4'));
      l.push(B(-0.44, 0.7, -0.38, 0.88, 0.42, 0.06, D), B(-0.4, 0.74, -0.34, 0.8, 0.34, 0.02, 'c:#3a3a40'), B(-0.12, 1.06, -0.42, 0.24, 0.04, 0.05, 'c:#c8c8d0'));
      l.push(B(0.44, 0.6, -0.2, 0.2, 0.03, 0.4, 'c:#b07a3e'), B(0.48, 0.63, -0.12, 0.03, 0.02, 0.22, 'c:#c8c8d0'), B(0.47, 0.645, 0.08, 0.1, 0.01, 0.06, 'c:#9a9aa4'));
      if (st) { const c = st === 1 ? ['c:#d86a6a', 'c:#e89090'] : st === 2 ? ['c:#6a3a1e', 'c:#2e1a0c'] : ['c:#1a1410', 'c:#3a2a1a']; for (const x of [-0.3, 0.04]) { l.push(B(x, 0.74, -0.12, 0.24, 0.06, 0.24, c[0])); for (let i = 0; i < 3; i++) l.push(B(x + 0.02, 0.8, -0.09 + i * 0.07, 0.2, 0.006, 0.025, c[1])); } }
      return l;
    },
    fryer: (st) => {
      const S = 'c:#c8ccd4', l = [B(-0.4, 0, -0.35, 0.8, 0.68, 0.7, S), B(-0.42, 0.68, -0.37, 0.84, 0.08, 0.06, S), B(-0.42, 0.68, 0.31, 0.84, 0.08, 0.06, S), B(-0.42, 0.68, -0.31, 0.06, 0.08, 0.62, S), B(0.36, 0.68, -0.31, 0.06, 0.08, 0.62, S),
        B(-0.36, 0.7, -0.31, 0.72, 0.02, 0.62, 'c:#e0b030'), B(-0.3, 0.32, 0.35, 0.6, 0.18, 0.02, 'c:#2a2a2e'), B(-0.22, 0.37, 0.37, 0.08, 0.08, 0.03, 'c:#d62828'), B(0.14, 0.38, 0.37, 0.06, 0.06, 0.02, st === 1 ? 'n:#ff8a2a' : 'c:#5a3a2a'),
        B(-0.4, 0.0, 0.35, 0.8, 0.06, 0.01, 'c:#3a3a40'), B(-0.3, 0.1, 0.351, 0.6, 0.12, 0.005, 'c:#b0b4bc')];
      if (st === 1) { l.push(B(-0.04, 0.72, 0.0, 0.08, 0.1, 0.34, 'c:#2a2a2e'), B(-0.06, 0.8, 0.3, 0.12, 0.05, 0.12, 'c:#2a2a2e')); for (const [x, z] of [[-0.25, -0.2], [0.1, -0.15], [-0.15, 0.1], [0.22, 0.12], [0.0, -0.05], [-0.28, 0.02]]) l.push(B(x, 0.72, z, 0.05, 0.02, 0.05, 'c:#fff3c0')); }
      else {
        const W = 'c:#9a9aa4'; l.push(B(-0.24, 0.8, -0.24, 0.48, 0.02, 0.36, W), B(-0.24, 0.8, -0.24, 0.48, 0.18, 0.02, W), B(-0.24, 0.8, 0.1, 0.48, 0.18, 0.02, W), B(-0.24, 0.8, -0.24, 0.02, 0.18, 0.36, W), B(0.22, 0.8, -0.24, 0.02, 0.18, 0.36, W), B(-0.03, 0.94, 0.12, 0.06, 0.04, 0.28, 'c:#2a2a2e'));
        if (st === 2) [[-0.2, -0.2], [-0.12, -0.1], [-0.05, -0.18], [0.04, -0.06], [0.12, -0.18], [0.16, -0.02], [-0.18, 0.0], [0.0, -0.22]].forEach(([x, z], i) => l.push(B(x, 0.82, z, 0.04, 0.12 + (i % 3) * 0.03, 0.04, 'c:#f7c948')));
        if (st === 3) [[-0.18, -0.18], [0.0, -0.16], [0.12, -0.04], [-0.12, -0.02], [0.08, -0.2]].forEach(([x, z]) => l.push(B(x, 0.82, z, 0.1, 0.07, 0.08, 'c:#d8963a')));
      }
      return l;
    },
    oven: (st) => {
      const BR = 'brick', l = [B(-0.46, 0, -0.46, 0.92, 0.34, 0.92, 'c:#8a8a8a'), B(-0.47, 0.3, -0.47, 0.94, 0.05, 0.94, 'c:#a0a0a0'),
        B(-0.42, 0.35, -0.42, 0.84, 0.28, 0.84, BR), B(-0.35, 0.63, -0.35, 0.7, 0.14, 0.7, BR), B(-0.25, 0.77, -0.25, 0.5, 0.1, 0.5, BR), B(-0.08, 0.82, -0.2, 0.16, 0.28, 0.16, 'c:#4a4a50'), B(-0.1, 1.08, -0.22, 0.2, 0.04, 0.2, 'c:#3a3a40'),
        B(-0.22, 0.36, 0.42, 0.44, 0.24, 0.01, 'c:#1a0e08'), B(-0.25, 0.58, 0.42, 0.5, 0.05, 0.03, 'c:#7a3a22'), B(-0.18, 0.36, 0.425, 0.36, 0.05, 0.005, st === 1 ? 'n:#ffd060' : 'n:#ff8a2a'), B(-0.12, 0.41, 0.426, 0.08, 0.05, 0.004, 'n:#ffb43a'), B(0.06, 0.4, 0.426, 0.07, 0.04, 0.004, 'n:#ff6a1a'),
        B(0.46, 0.0, 0.12, 0.04, 0.62, 0.06, 'c:#8a5a2b'), B(0.45, 0.58, 0.02, 0.06, 0.04, 0.26, 'c:#a87a44')];
      if (st) l.push(B(-0.16, 0.46, 0.427, 0.32, 0.04, 0.004, st === 2 ? 'c:#e8b04a' : 'c:#f0dcae'), B(-0.1, 0.5, 0.428, 0.2, 0.02, 0.004, st === 2 ? 'c:#d8452a' : 'c:#e8c8a0'));
      return l;
    },
    sodaMachine: (fl) => {
      const col = FLAV[fl][2], l = [B(-0.4, 0, -0.32, 0.8, 0.92, 0.6, 'c:#d62828'), B(-0.41, 0.0, -0.33, 0.82, 0.08, 0.62, 'c:#2a2a2e'), B(-0.38, 0.66, 0.28, 0.76, 0.22, 0.02, 'n:' + col),
        B(-0.2, 0.72, 0.3, 0.4, 0.1, 0.005, 'n:#ffffff'), B(-0.4, 0.92, -0.32, 0.8, 0.04, 0.6, 'c:#f4f4f4'), B(-0.36, 0.24, 0.28, 0.72, 0.04, 0.16, 'c:#3a3a40'), B(-0.34, 0.28, 0.3, 0.68, 0.01, 0.12, 'c:#9a9aa4')];
      FLAV.forEach((f, i) => { const x = -0.26 + i * 0.22; l.push(B(x, 0.5, 0.28, 0.1, 0.1, 0.1, 'c:#c8ccd4'), B(x + 0.03, 0.44, 0.31, 0.04, 0.06, 0.04, 'c:#9a9aa4'), B(x - 0.01, 0.6, 0.28, 0.12, 0.05, 0.03, i === fl ? 'n:' + f[2] : 'c:' + MC.shade(f[2], -0.45))); });
      l.push(B(-0.29 + fl * 0.22, 0.29, 0.31, 0.16, 0.14, 0.16, 'c:#f4f4f4'));
      return l;
    },
    iceMachine: (broken) => {
      const W = 'c:#e8ecf0', l = [B(-0.38, 0, -0.3, 0.76, 0.96, 0.6, W), B(-0.39, 0, -0.31, 0.78, 0.08, 0.62, 'c:#9a9aa4'), B(-0.3, 0.98, -0.2, 0.6, 0.06, 0.4, 'c:#c8ccd4'),
        B(-0.3, 0.62, 0.3, 0.6, 0.3, 0.02, 'c:#ffd6e6'), B(-0.06, 0.68, 0.32, 0.12, 0.08, 0.01, 'c:#fff4dc'), B(-0.08, 0.76, 0.32, 0.16, 0.07, 0.01, 'c:#ff9ec4'), B(-0.04, 0.83, 0.32, 0.08, 0.04, 0.01, 'c:#ff9ec4'), B(-0.02, 0.62, 0.32, 0.04, 0.06, 0.01, 'c:#d8a050'),
        B(-0.07, 0.48, 0.3, 0.14, 0.1, 0.12, 'c:#c8ccd4'), B(-0.03, 0.42, 0.34, 0.06, 0.06, 0.06, 'c:#9a9aa4'), B(-0.26, 0.5, 0.3, 0.06, 0.18, 0.06, 'c:#d62828'), B(0.2, 0.5, 0.3, 0.06, 0.18, 0.06, 'c:#4fc3f7'),
        B(-0.3, 0.2, 0.3, 0.6, 0.04, 0.14, 'c:#9a9aa4'), B(0.24, 0.88, 0.31, 0.06, 0.06, 0.02, broken ? 'n:#ff3030' : 'n:#3aff7a')];
      if (broken) l.push(B(-0.22, 0.86, 0.31, 0.32, 0.03, 0.01, 'c:#2a2a2e'), B(0.1, 0.81, 0.311, 0.03, 0.08, 0.005, 'c:#2a2a2e'));
      return l;
    },
    counter: () => [B(-0.5, 0, -0.35, 1, 0.84, 0.7, 'c:#d62828'), B(-0.5, 0.36, 0.351, 1, 0.08, 0.005, 'c:#f4f4f4'), B(-0.5, 0, 0.351, 1, 0.06, 0.005, 'c:#2a2a2e'), B(-0.52, 0.84, -0.38, 1.04, 0.05, 0.76, 'c:#e8dcc4'),
      B(-0.24, 0.89, -0.2, 0.42, 0.1, 0.32, 'c:#4a4a54'), B(-0.2, 0.99, -0.18, 0.34, 0.03, 0.18, 'c:#5a5a64'), B(-0.18, 0.99, 0.0, 0.08, 0.02, 0.06, 'c:#c8c8d0'), B(-0.06, 0.99, 0.0, 0.08, 0.02, 0.06, 'c:#c8c8d0'), B(0.06, 0.99, 0.0, 0.08, 0.02, 0.06, 'c:#c8c8d0'),
      B(-0.14, 1.0, -0.2, 0.26, 0.18, 0.04, 'c:#2a2a2e'), B(-0.12, 1.02, -0.16, 0.22, 0.13, 0.005, 'n:#5af0a0'), B(0.3, 0.89, 0.08, 0.12, 0.03, 0.12, 'c:#c8a030'), B(0.33, 0.92, 0.11, 0.06, 0.05, 0.06, 'c:#f5c542'), B(0.35, 0.97, 0.13, 0.02, 0.02, 0.02, 'c:#2a2a2e'),
      B(-0.46, 0.89, 0.05, 0.16, 0.01, 0.22, 'c:#ffffff'), B(-0.44, 0.9, 0.08, 0.12, 0.002, 0.03, 'c:#d62828'), B(-0.44, 0.9, 0.14, 0.1, 0.002, 0.02, 'c:#5a5a64')],
    table: (open) => {
      const l = [B(-0.22, 0, -0.22, 0.44, 0.04, 0.44, 'c:#9a9aa4'), B(-0.03, 0, -0.03, 0.06, open ? 1.55 : 1.3, 0.06, 'c:#c8c8d0'), B(-0.45, 0.7, -0.45, 0.9, 0.05, 0.9, 'c:#f4f4f4'), B(-0.46, 0.66, -0.46, 0.92, 0.04, 0.92, 'c:#d62828')];
      if (open) {
        for (let i = 0; i < 8; i++) l.push(B(-0.8 + i * 0.2, 1.45, -0.8, 0.2, 0.06, 1.6, i % 2 ? 'c:#f4f4f4' : 'c:#d62828'));
        for (let i = 0; i < 6; i++) l.push(B(-0.54 + i * 0.18, 1.51, -0.54, 0.18, 0.07, 1.08, i % 2 ? 'c:#d62828' : 'c:#f4f4f4'));
        l.push(B(-0.26, 1.58, -0.26, 0.52, 0.07, 0.52, 'c:#d62828'), B(-0.05, 1.65, -0.05, 0.1, 0.06, 0.1, 'c:#f4f4f4'));
        for (const [x, z] of [[-0.82, -0.82], [0.76, -0.82], [-0.82, 0.76], [0.76, 0.76]]) l.push(B(x, 1.41, z, 0.06, 0.05, 0.06, 'c:#c8c8d0'));
      } else l.push(B(-0.1, 0.9, -0.1, 0.2, 0.55, 0.2, 'c:#d62828'), B(-0.06, 0.8, -0.06, 0.12, 0.12, 0.12, 'c:#f4f4f4'), B(-0.11, 1.15, -0.11, 0.22, 0.04, 0.22, 'c:#f4f4f4'), B(-0.04, 1.45, -0.04, 0.08, 0.06, 0.08, 'c:#f4f4f4'));
      return l;
    }
  };

  // ---------- картинки предметов: настоящие 3D-рисунки ----------
  function icon3d(list, o) {
    o = o || {};
    const c = MC.canvas(64, 64), sc = R.scene(); sc.model(list);
    sc.render(c.getContext('2d'), 64, 64, { pad: o.pad != null ? o.pad : 3, yaw: o.yaw != null ? o.yaw : Math.PI * 0.22, pitch: o.pitch != null ? o.pitch : 0.5 });
    return c;
  }
  // [ключ, название, модель, вид, еда {n: сытость, s: насыщение, drink}, рецепт [[предмет, шт]], штук из рецепта]
  const ITEMS = [
    ['burger', 'Бургер', () => MD.burger(), {}, { n: 8, s: 0.8 }, [['minecraft:bread', 1], [P + 'ff_patty', 1], ['minecraft:beetroot', 1]], 1],
    ['pizza_slice', 'Кусок пиццы', () => MD.pizzaSlice(), { pitch: 0.75 }, { n: 5, s: 0.6 }, [[P + 'ff_pizza', 1]], 8],
    ['fries', 'Картошка фри', () => MD.fries(), {}, { n: 5, s: 0.6 }, [['minecraft:baked_potato', 2]], 1],
    ['nuggets', 'Наггетсы', () => MD.nuggets(), { pitch: 0.65 }, { n: 4, s: 0.6 }, [['minecraft:cooked_chicken', 1]], 2],
    ['hotdog', 'Хот-дог', () => MD.hotdog(), { pitch: 0.6 }, { n: 6, s: 0.7 }, [['minecraft:bread', 1], ['minecraft:cooked_porkchop', 1]], 2],
    ['shawarma', 'Шаурма', () => MD.shawarma(), {}, { n: 9, s: 0.8 }, [['minecraft:wheat', 2], ['minecraft:cooked_chicken', 1], ['minecraft:carrot', 1], ['minecraft:beetroot', 1]], 1],
    ['donut', 'Пончик', () => MD.donut(), { pitch: 0.75 }, { n: 4, s: 0.4 }, [['minecraft:wheat', 2], ['minecraft:sugar', 1], ['minecraft:egg', 1], ['minecraft:sweet_berries', 1]], 2],
    ['soda_cola', 'Кола', () => MD.soda(0), {}, { n: 2, s: 0.3, drink: true }, [[P + 'ff_cup', 1], ['minecraft:sugar', 1], ['minecraft:cocoa_beans', 1]], 1],
    ['soda_orange', 'Апельсиновая газировка', () => MD.soda(1), {}, { n: 2, s: 0.3, drink: true }, [[P + 'ff_cup', 1], ['minecraft:sugar', 1], ['minecraft:orange_dye', 1]], 1],
    ['soda_lime', 'Лаймовая газировка', () => MD.soda(2), {}, { n: 2, s: 0.3, drink: true }, [[P + 'ff_cup', 1], ['minecraft:sugar', 1], ['minecraft:lime_dye', 1]], 1],
    ['milkshake', 'Клубничный коктейль', () => MD.shake(), {}, { n: 4, s: 0.5, drink: true }, [[P + 'ff_cup', 1], ['minecraft:snowball', 1], ['minecraft:sweet_berries', 1]], 1],
    ['ice_cream', 'Мороженое', () => MD.iceCream(), {}, { n: 3, s: 0.4 }, [[P + 'ff_cone', 1], ['minecraft:snowball', 1], ['minecraft:sugar', 1]], 1],
    ['patty', 'Котлета', () => MD.patty(), { pitch: 0.7 }, { n: 4, s: 0.6 }, [['minecraft:cooked_beef', 1]], 2],
    ['raw_pizza', 'Сырая пицца', () => MD.pizza(4, true), { pitch: 0.8 }, null, [['minecraft:wheat', 3], ['minecraft:beetroot', 2], ['minecraft:brown_mushroom', 1]], 1],
    ['cup', 'Стаканчик', () => MD.cup(), {}, null, [['minecraft:paper', 2]], 4],
    ['cone', 'Вафельный рожок', () => MD.cone(), {}, null, [['minecraft:wheat', 1], ['minecraft:sugar', 1]], 2]
  ];
  FF.ITEMS = ITEMS;
  FF.icon = k => { const it = ITEMS.find(q => q[0] === k); return it ? icon3d(it[2](), it[3]) : null; };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {}, lang = [];
    for (const [k, name, model, view, food, rec, n] of ITEMS) {
      const t = 'mchub_ff_i_' + k; rp['textures/items/' + t + '.png'] = MC.canvasPNG(icon3d(model(), view)); itex[t] = { textures: 'textures/items/' + t };
      const comps = { 'minecraft:icon': t, 'minecraft:display_name': { value: name }, 'minecraft:max_stack_size': food && food.drink ? 16 : 64 };
      if (food) {
        const f = { nutrition: food.n, saturation_modifier: food.s, can_always_eat: true };
        if (food.drink) f.using_converts_to = P + 'ff_cup';
        comps['minecraft:food'] = f;
        comps['minecraft:use_modifiers'] = { use_duration: food.drink ? 1.4 : 1.6, movement_modifier: 0.35 };
        comps['minecraft:use_animation'] = food.drink ? 'drink' : 'eat';
      }
      bp['items/mchub_ff_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + 'ff_' + k, menu_category: { category: 'items' } }, components: comps } });
      bp['recipes/mchub_ff_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'ff_' + k + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: P + 'ff_' + k, count: n || 1 } } });
    }
    // сырая пицца печётся и в обычной печке/коптильне (в печи для пиццы — быстрее)
    bp['recipes/mchub_ff_pizza_bake.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_furnace': { description: { identifier: P + 'ff_pizza_bake' }, tags: ['furnace', 'smoker'], input: P + 'ff_raw_pizza', output: P + 'ff_pizza' } });
    return { id: 'food:items', bp, rp, itex, lang };
  }

  // ---------- блоки ----------
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_ff';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const g3 = (k, model, max) => { descs.push(DECO.geo('mchub_ff_' + k, DECO.fitModel(model, max || 1.8), at)); return 'geometry.mchub_ff_' + k; };
    const FULL = { origin: [-8, 0, -8], size: [16, 16, 16] };
    // одно состояние → своя модель
    const states = (name, vals, geo) => vals.slice(1).map(v => ({ condition: "q.block_state('" + name + "') == " + (typeof v === 'boolean' ? (v ? 'true' : 'false') : typeof v === 'string' ? "'" + v + "'" : v), components: { 'minecraft:geometry': geo(v) } }));
    const block = (k, name, comps, o) => {
      const id = P + 'ff_' + k, desc = { identifier: id, menu_category: { category: o.cat || 'construction' }, traits: TRAIT };
      if (o.states) desc.states = o.states;
      const B0 = { description: desc, components: Object.assign({ 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0, 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1.2 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 4 } }, comps), permutations: ROT.concat(o.perms || []) };
      bp['blocks/mchub_ff_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'metal' }; lang.push('tile.' + id + '.name=' + name);
      if (o.rec) bp['recipes/mchub_ff_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], ingredients: o.rec.map(([it, c]) => ({ item: it, count: c })), result: { item: id, count: 1 } } });
    };
    const ST = 'mchub:ff_st';
    const gG = [0, 1, 2, 3].map(s => g3('grill' + s, MD.grill(s)));
    block('grill', 'Гриль', { 'minecraft:geometry': gG[0], 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 7, 'minecraft:map_color': '#2a2a2e' },
      { states: { [ST]: [0, 1, 2, 3] }, perms: states(ST, [0, 1, 2, 3], s => gG[s]), rec: [['minecraft:iron_ingot', 3], ['minecraft:iron_bars', 1], ['minecraft:coal', 2]] });
    const gF = [0, 1, 2, 3].map(s => g3('fryer' + s, MD.fryer(s)));
    block('fryer', 'Фритюрница', { 'minecraft:geometry': gF[0], 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#c8ccd4' },
      { states: { [ST]: [0, 1, 2, 3] }, perms: states(ST, [0, 1, 2, 3], s => gF[s]), rec: [['minecraft:iron_ingot', 4], ['minecraft:bucket', 1], ['minecraft:redstone', 1]] });
    const gO = [0, 1, 2].map(s => g3('oven' + s, MD.oven(s)));
    block('oven', 'Печь для пиццы', { 'minecraft:geometry': gO[0], 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 10, 'minecraft:map_color': '#a8523a' },
      { states: { [ST]: [0, 1, 2] }, perms: states(ST, [0, 1, 2], s => gO[s]), sound: 'stone', hard: 2, rec: [['minecraft:brick', 6], ['minecraft:furnace', 1]] });
    const FL = 'mchub:ff_flavor', gS = [0, 1, 2].map(s => g3('soda' + s, MD.sodaMachine(s)));
    block('soda', 'Автомат газировки', { 'minecraft:geometry': gS[0], 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 6, 'minecraft:map_color': '#d62828' },
      { states: { [FL]: [0, 1, 2] }, perms: states(FL, [0, 1, 2], s => gS[s]), rec: [['minecraft:iron_ingot', 4], ['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:sugar', 1], ['minecraft:red_dye', 1]] });
    const BK = 'mchub:ff_broken', gI = [g3('ice0', MD.iceMachine(false)), g3('ice1', MD.iceMachine(true))];
    block('ice', 'Аппарат мороженого', { 'minecraft:geometry': gI[0], 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 5, 'minecraft:map_color': '#e8ecf0' },
      { states: { [BK]: [false, true] }, perms: states(BK, [false, true], () => gI[1]), rec: [['minecraft:iron_ingot', 4], ['minecraft:snowball', 2], ['minecraft:redstone', 1]] });
    block('counter', 'Касса кафе', { 'minecraft:geometry': g3('counter', MD.counter()), 'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 4, 'minecraft:map_color': '#d62828' },
      { sound: 'wood', rec: [['minecraft:oak_planks', 3], ['minecraft:iron_ingot', 2], ['minecraft:redstone', 1], ['minecraft:red_dye', 1]] });
    const OP = 'mchub:ff_open', gT = [g3('table1', MD.table(true)), g3('table0', MD.table(false))];
    block('table', 'Столик с зонтиком', { 'minecraft:geometry': gT[0], 'minecraft:collision_box': { origin: [-8, 0, -8], size: [16, 12, 16] }, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#f4f4f4' },
      { states: { [OP]: [true, false] }, perms: states(OP, [true, false], () => gT[1]), sound: 'wood', hard: 0.8, rec: [['minecraft:oak_planks', 2], ['minecraft:stick', 2], ['minecraft:white_wool', 2], ['minecraft:red_dye', 1]] });
    const LF = 'mchub:ff_left', gP = [1, 2, 3, 4].map(n => g3('pizza' + n, MD.pizza(n)));
    block('pizza', 'Пицца', { 'minecraft:geometry': gP[3], 'minecraft:collision_box': { origin: [-8, 0, -8], size: [16, 2, 16] }, 'minecraft:selection_box': { origin: [-8, 0, -8], size: [16, 3, 16] }, 'minecraft:map_color': '#e8b04a' },
      { states: { [LF]: [4, 3, 2, 1] }, perms: states(LF, [4, 3, 2, 1], n => gP[n - 1]), cat: 'items', sound: 'cloth', hard: 0.3 });
    rp['models/blocks/mchub_ff.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'food:blocks', bp, rp, terrain, blocks, lang };
  }

  // ================= скрипт кафе =================
  function FOOD_SCRIPT() {
    const P = 'mchub:', LEAD = sole('ff'), ST = 'mchub:ff_st';
    const creative = p => safe(() => /creative/i.test(String(p.getGameMode())), false);
    const cont = p => safe(() => p.getComponent('minecraft:inventory').container);
    const give = (p, id, n) => { try { const left = cont(p).addItem(new ItemStack(id, n || 1)); if (left) p.dimension.spawnItem(left, p.location); } catch (e) { safe(() => p.dimension.spawnItem(new ItemStack(id, n || 1), p.location)); } };
    const takeHeld = p => { if (creative(p)) return; try { const inv = cont(p), s = p.selectedSlotIndex, it = inv.getItem(s); if (!it) return; if (it.amount > 1) { it.amount--; inv.setItem(s, it); } else inv.setItem(s, undefined); } catch (e) { } };
    const count = (p, id) => { const c = cont(p); if (!c) return 0; let n = 0; for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) n += it.amount; } return n; };
    const take = (p, id, n) => { if (creative(p)) return true; const c = cont(p); if (!c || count(p, id) < n) return false; for (let i = 0; i < c.size && n > 0; i++) { const it = c.getItem(i); if (!it || it.typeId !== id) continue; const k = Math.min(n, it.amount); n -= k; if (it.amount > k) { it.amount -= k; c.setItem(i, it); } else c.setItem(i, undefined); } return true; };
    const setState = (b, k, v) => { try { b.setPermutation(b.permutation.withState(k, v)); return true; } catch (e) { return false; } };
    const stateOf = (b, k, d) => safe(() => b.permutation.getState(k), d);
    const keyOf = b => b.dimension.id + '|' + b.location.x + '|' + b.location.y + '|' + b.location.z;
    const mid = b => ({ x: b.location.x + 0.5, y: b.location.y + 0.9, z: b.location.z + 0.5 });
    const heldId = p => { const it = held(p); return it ? it.typeId : ''; };
    const near = (b, r) => players().filter(p => p.dimension.id === b.dimension.id && Math.hypot(p.location.x - b.location.x - 0.5, p.location.y - b.location.y, p.location.z - b.location.z - 0.5) < r);
    const pct = (t, n) => Math.min(99, Math.floor(t / n * 100));
    const NAMES = { ff_burger: 'Бургер', ff_pizza_slice: 'Кусок пиццы', ff_fries: 'Картошка фри', ff_nuggets: 'Наггетсы', ff_hotdog: 'Хот-дог', ff_shawarma: 'Шаурма', ff_donut: 'Пончик', ff_soda_cola: 'Кола', ff_soda_orange: 'Апельсиновая газировка', ff_soda_lime: 'Лаймовая газировка', ff_milkshake: 'Клубничный коктейль', ff_ice_cream: 'Мороженое' };
    const nm = id => NAMES[id.replace(P, '')] || id;

    // ---------- готовка: гриль, фритюрница, печь (запоминаются в мире) ----------
    const NEED = { grill: 100, fryer: 80, oven: 160 }, BURN = 100 + 600; // котлеты подгорают через 30 секунд после готовности
    let COOK = null, DIRTY = false;
    const cook = () => { if (!COOK) { COOK = new Map(); try { for (const [k, w, t, n] of JSON.parse(safe(() => world.getDynamicProperty('mchub_ff_cook'), '[]') || '[]')) COOK.set(k, { w, t, n }); } catch (e) { } } return COOK; };
    const save = () => { if (!DIRTY) return; DIRTY = false; const a = []; for (const [k, v] of cook()) a.push([k, v.w, v.t, v.n || '']); safe(() => world.setDynamicProperty('mchub_ff_cook', JSON.stringify(a.slice(-200)))); };
    const start = (b, w, n) => { cook().set(keyOf(b), { w, t: 0, n }); DIRTY = true; save(); };
    const stop = b => { if (cook().delete(keyOf(b))) { DIRTY = true; save(); } };
    const entry = b => cook().get(keyOf(b));
    const FRY = { 'minecraft:potato': ['fries', 'картошку'], 'minecraft:chicken': ['nuggets', 'курицу'] };

    function useGrill(p, b) {
      const st = stateOf(b, ST, 0);
      if (st === 0) {
        if (heldId(p) !== 'minecraft:beef') { bar(p, '§eПоложи на гриль сырую говядину — нажми на гриль, держа её в руке.'); return; }
        takeHeld(p); setState(b, ST, 1); start(b, 'grill'); snd(p, 'random.fizz', 0.8); bar(p, '§6Котлеты шипят на гриле… Через 5 секунд будут готовы. Не забудь снять — подгорят!');
        return;
      }
      if (st === 1) { const e = entry(b); if (!e) start(b, 'grill'); bar(p, '§6Котлеты жарятся: ' + pct(e ? e.t : 0, NEED.grill) + '%'); return; }
      if (st === 2) { setState(b, ST, 0); stop(b); give(p, P + 'ff_patty', 2); snd(p, 'random.pop', 1.1); bar(p, '§aКотлеты готовы: 2 штуки! Бургер = хлеб + котлета + свёкла.'); return; }
      setState(b, ST, 0); stop(b); give(p, 'minecraft:charcoal', 1); snd(p, 'random.fizz', 0.5); bar(p, '§8Котлеты подгорели и стали углём… В следующий раз снимай вовремя!');
    }
    function useFryer(p, b) {
      const st = stateOf(b, ST, 0);
      if (st === 0) {
        const f = FRY[heldId(p)]; if (!f) { bar(p, '§eПоложи во фритюрницу картошку (будет картошка фри) или сырую курицу (будут наггетсы).'); return; }
        takeHeld(p); setState(b, ST, 1); start(b, 'fryer', f[0]); snd(p, 'random.fizz', 1.2); bar(p, '§6Жарим ' + f[1] + ' в масле… 4 секунды.');
        return;
      }
      if (st === 1) { const e = entry(b); if (!e) start(b, 'fryer', 'fries'); bar(p, '§6Во фритюрнице булькает: ' + pct(e ? e.t : 0, NEED.fryer) + '%'); return; }
      setState(b, ST, 0); stop(b);
      if (st === 3) { give(p, P + 'ff_nuggets', 3); bar(p, '§aНаггетсы готовы: 3 порции!'); } else { give(p, P + 'ff_fries', 1); bar(p, '§aКартошка фри готова!'); }
      snd(p, 'random.pop', 1.2);
    }
    function useOven(p, b) {
      const st = stateOf(b, ST, 0);
      if (st === 0) {
        if (heldId(p) !== P + 'ff_raw_pizza') { bar(p, '§eПоложи в печь «Сырую пиццу» (3 пшеницы, 2 свёклы и коричневый гриб).'); return; }
        takeHeld(p); setState(b, ST, 1); start(b, 'oven'); snd(p, 'fire.ignite', 0.9); bar(p, '§6Пицца в печи… 8 секунд.');
        return;
      }
      if (st === 1) { const e = entry(b); if (!e) start(b, 'oven'); bar(p, '§6Пицца печётся: ' + pct(e ? e.t : 0, NEED.oven) + '%'); return; }
      setState(b, ST, 0); stop(b); give(p, P + 'ff_pizza', 1); snd(p, 'random.pop', 0.9); bar(p, '§aГорячая пицца готова! Поставь её на стол и нажимай — будешь брать куски.');
    }
    // каждые 10 тиков: время готовки идёт, когда кусок мира загружен
    system.runInterval(() => {
      if (!LEAD()) return;
      for (const [k, e] of cook()) {
        const [dn, xs, ys, zs] = k.split('|'), d = safe(() => world.getDimension(dn)); if (!d) continue;
        const b = blockAt(d, +xs, +ys, +zs); if (b === undefined) continue; // кусок не загружен — ждём
        if (!b || b.typeId !== P + 'ff_' + e.w) { cook().delete(k); DIRTY = true; continue; }
        const st = stateOf(b, ST, 0); if (st === 0) { cook().delete(k); DIRTY = true; continue; }
        e.t += 10; DIRTY = true;
        const c = mid(b);
        if (e.w === 'grill') {
          if (st === 1) { ptc(d, 'minecraft:basic_smoke_particle', c); if (e.t % 40 === 0) for (const p of near(b, 10)) snd(p, 'random.fizz', 1.4); if (e.t >= NEED.grill) { setState(b, ST, 2); for (const p of near(b, 12)) { snd(p, 'random.orb', 1.2); bar(p, '§aКотлеты на гриле готовы — сними их, пока не подгорели!'); } } }
          else if (st === 2) { if (e.t % 30 === 0) ptc(d, 'minecraft:basic_smoke_particle', c); if (e.t === BURN - 200) for (const p of near(b, 12)) bar(p, '§eКотлеты скоро подгорят! Сними их с гриля.'); if (e.t >= BURN) { setState(b, ST, 3); for (let n = 0; n < 6; n++) ptc(d, 'minecraft:large_explosion', { x: c.x, y: c.y + 0.2, z: c.z }); for (const p of near(b, 12)) { snd(p, 'random.fizz', 0.5); bar(p, '§cОй! Котлеты на гриле подгорели.'); } cook().delete(k); } }
        } else if (e.w === 'fryer') {
          if (st === 1) { if (e.t % 20 === 0) ptc(d, 'minecraft:basic_smoke_particle', c); if (e.t >= NEED.fryer) { setState(b, ST, e.n === 'nuggets' ? 3 : 2); for (const p of near(b, 12)) { snd(p, 'random.orb', 1.3); bar(p, '§a' + (e.n === 'nuggets' ? 'Наггетсы готовы' : 'Картошка фри готова') + ' — забери из фритюрницы!'); } } }
        } else if (e.w === 'oven') {
          if (st === 1) { ptc(d, 'minecraft:basic_flame_particle', { x: c.x, y: c.y - 0.4, z: c.z }); if (e.t % 20 === 0) ptc(d, 'minecraft:basic_smoke_particle', { x: c.x, y: c.y + 0.5, z: c.z }); if (e.t >= NEED.oven) { setState(b, ST, 2); for (const p of near(b, 12)) { snd(p, 'random.orb', 1); bar(p, '§aПицца испеклась — забери её из печи!'); } } }
          else if (e.t % 40 === 0) ptc(d, 'minecraft:basic_smoke_particle', { x: c.x, y: c.y + 0.5, z: c.z });
        }
      }
      if (DIRTY && T % 100 < 10) save();
    }, 10);

    // ---------- автомат газировки и аппарат мороженого ----------
    const FLAV = [['soda_cola', 'Кола', 'Кола', 'колу'], ['soda_orange', 'Апельсиновая', 'Апельсиновая газировка', 'апельсиновую газировку'], ['soda_lime', 'Лаймовая', 'Лаймовая газировка', 'лаймовую газировку']];
    const BUSY = new Set();
    function serve(p, b, out, name, ticks, sound) {
      const k = keyOf(b); BUSY.add(k); const c = mid(b);
      for (let n = 0; n < ticks; n += 8) system.runTimeout(() => ptc(b.dimension, 'minecraft:water_splash_particle', { x: c.x, y: c.y - 0.35, z: c.z + 0.3 }), n);
      snd(p, sound, 1.1);
      system.runTimeout(() => { BUSY.delete(k); give(p, out, 1); snd(p, 'random.pop', 1.3); bar(p, '§aГотово: ' + name + '!'); }, ticks);
    }
    function useSoda(p, b) {
      if (BUSY.has(keyOf(b))) { bar(p, '§7Наливается…'); return; }
      const fl = stateOf(b, 'mchub:ff_flavor', 0), id = heldId(p);
      if (id !== P + 'ff_cup') { const n = (fl + 1) % 3; setState(b, 'mchub:ff_flavor', n); snd(p, 'random.click', 1 + n * 0.15); bar(p, '§eВкус: ' + FLAV[n][1] + ' §7— теперь нажми на автомат со стаканчиком в руке'); return; }
      if (!creative(p) && count(p, 'minecraft:sugar') < 1) { bar(p, '§eНужен сахар в кармане — 1 сахар на стаканчик газировки.'); return; }
      takeHeld(p); take(p, 'minecraft:sugar', 1);
      serve(p, b, P + 'ff_' + FLAV[fl][0], FLAV[fl][2], 30, 'bucket.fill_water');
      bar(p, '§bНаливаем ' + FLAV[fl][3] + '…');
    }
    function useIce(p, b) {
      if (BUSY.has(keyOf(b))) { bar(p, '§7Аппарат работает…'); return; }
      const id = heldId(p);
      if (stateOf(b, 'mchub:ff_broken', false)) {
        if (!id) { setState(b, 'mchub:ff_broken', false); snd(p, 'random.anvil_land', 1.6); for (let n = 0; n < 5; n++) ptc(b.dimension, 'minecraft:villager_happy', { x: b.location.x + Math.random(), y: b.location.y + 1, z: b.location.z + Math.random() }); bar(p, '§aПостучал — аппарат мороженого снова работает!'); }
        else bar(p, '§cАппарат мороженого опять сломался! Постучи по нему пустой рукой.');
        return;
      }
      const cone = id === P + 'ff_cone', cup = id === P + 'ff_cup';
      if (!cone && !cup) { bar(p, '§eВозьми вафельный рожок (будет мороженое) или стаканчик (будет коктейль). И снежок в кармане — для холода.'); return; }
      if (!creative(p) && count(p, 'minecraft:snowball') < 1) { bar(p, '§eНужен снежок в кармане — без холода мороженое не получится.'); return; }
      takeHeld(p); take(p, 'minecraft:snowball', 1);
      serve(p, b, P + (cone ? 'ff_ice_cream' : 'ff_milkshake'), cone ? 'Мороженое' : 'Клубничный коктейль', 40, 'random.fizz');
      bar(p, '§bАппарат гудит…');
      if (Math.random() < 0.12) system.runTimeout(() => { const q = blockAt(b.dimension, b.location.x, b.location.y, b.location.z); if (q && q.typeId === P + 'ff_ice') { setState(q, 'mchub:ff_broken', true); snd(p, 'random.break', 0.8); say(p, '§c[Кафе] Ой! Аппарат мороженого сломался… Постучи по нему пустой рукой.'); } }, 44);
    }

    // ---------- пицца на столе ----------
    function usePizza(p, b) {
      const n = stateOf(b, 'mchub:ff_left', 4);
      give(p, P + 'ff_pizza_slice', 2); snd(p, 'random.pop', 1.2);
      if (n <= 1) { safe(() => b.setType('minecraft:air')); bar(p, '§aПоследние куски пиццы — твои!'); }
      else { setState(b, 'mchub:ff_left', n - 1); bar(p, '§aКусок пиццы ×2 §7(осталось ' + (n - 1) * 2 + ' из 8)'); }
    }

    // ---------- касса: заказы покупателей ----------
    const MENU = ['ff_burger', 'ff_pizza_slice', 'ff_fries', 'ff_nuggets', 'ff_hotdog', 'ff_shawarma', 'ff_donut', 'ff_soda_cola', 'ff_soda_orange', 'ff_soda_lime', 'ff_milkshake', 'ff_ice_cream'];
    const PRICE = { ff_burger: 3, ff_pizza_slice: 1, ff_fries: 2, ff_nuggets: 2, ff_hotdog: 2, ff_shawarma: 3, ff_donut: 1, ff_soda_cola: 1, ff_soda_orange: 1, ff_soda_lime: 1, ff_milkshake: 2, ff_ice_cream: 2 };
    const CUST = ['Мальчик', 'Девочка', 'Строитель', 'Шахтёр', 'Фермер', 'Рыцарь', 'Бабушка', 'Космонавт', 'Пират', 'Учитель'];
    const getOrder = p => { try { return JSON.parse(safe(() => p.getDynamicProperty('mchub_ff_order'), '') || 'null'); } catch (e) { return null; } };
    const setOrder = (p, o) => safe(() => p.setDynamicProperty('mchub_ff_order', o ? JSON.stringify(o) : undefined));
    const left = o => o.a.filter((_, i) => !o.d[i]);
    const listOf = ids => ids.map(i => nm(P + i)).join(', ');
    function useCounter(p, b) {
      let o = getOrder(p); const id = heldId(p);
      if (p.isSneaking && o) { setOrder(p, null); snd(p, 'random.click', 0.7); bar(p, '§7Заказ отменён. Нажми на кассу — придёт новый покупатель.'); return; }
      if (!o) {
        const n = 1 + Math.floor(Math.random() * 3), a = []; for (let i = 0; i < n; i++) a.push(MENU[Math.floor(Math.random() * MENU.length)]);
        o = { a, d: a.map(() => false), c: CUST[Math.floor(Math.random() * CUST.length)] }; setOrder(p, o);
        snd(p, 'note.bell', 1.2); say(p, '§6[Кафе] ' + o.c + ' заказывает: §f' + listOf(a) + '§6. Приготовь и нажми на кассу с блюдом в руке.'); return;
      }
      const k = id.replace(P, ''), i = o.a.findIndex((q, j) => q === k && !o.d[j]);
      if (i < 0) { bar(p, '§e' + o.c + ' ждёт: ' + listOf(left(o)) + (id && /^mchub:ff_/.test(id) ? ' §7(этого в заказе нет)' : '')); return; }
      takeHeld(p); o.d[i] = true; snd(p, 'random.orb', 1.4);
      if (left(o).length) { setOrder(p, o); bar(p, '§aОтдал: ' + nm(id) + '. Ещё нужно: ' + listOf(left(o))); return; }
      // заказ выполнен
      setOrder(p, null);
      const pay = o.a.reduce((s, q) => s + (PRICE[q] || 1), 0) + 1, served = (safe(() => p.getDynamicProperty('mchub_ff_served'), 0) || 0) + 1;
      safe(() => p.setDynamicProperty('mchub_ff_served', served));
      give(p, 'minecraft:emerald', pay); safe(() => p.addExperience(3 * o.a.length));
      const c = mid(b); for (let n = 0; n < 6; n++) ptc(b.dimension, 'minecraft:villager_happy', { x: c.x + (Math.random() - 0.5), y: c.y + 0.4, z: c.z + (Math.random() - 0.5) });
      snd(p, 'random.levelup', 1.2); say(p, '§a[Кафе] ' + o.c + ': «Спасибо, очень вкусно!» Оплата: ' + pay + ' изумр. Заказов выполнено: ' + served + '.');
      const vil = safe(() => b.dimension.getEntities({ type: 'minecraft:villager_v2', location: c, maxDistance: 8 }), []) || [];
      if (vil.length) { give(p, 'minecraft:emerald', 1); for (const v of vil.slice(0, 3)) ptc(b.dimension, 'minecraft:heart_particle', { x: v.location.x, y: v.location.y + 2, z: v.location.z }); say(p, '§a[Кафе] Жителям тоже понравилось — на чай ещё 1 изумруд!'); }
      if (served % 5 === 0) { give(p, 'minecraft:emerald', 3); snd(p, 'random.totem', 1); say(p, '§e[Кафе] Твоё кафе — лучшее в округе! ' + served + ' заказов. Подарок: ещё 3 изумруда.'); }
    }

    // ---------- столик с зонтиком ----------
    function useTable(p, b) {
      const id = heldId(p);
      if (id && /^mchub:ff_/.test(id)) { bar(p, '§eЕшь рядом со столиком — бонус от еды будет в полтора раза дольше!'); return; }
      const o = stateOf(b, 'mchub:ff_open', true); setState(b, 'mchub:ff_open', !o); snd(p, 'random.click', o ? 0.8 : 1.2); bar(p, o ? '§7Зонтик сложен' : '§eЗонтик раскрыт');
    }
    const atTable = p => { const L = p.location; for (let x = -3; x <= 3; x++) for (let y = -2; y <= 1; y++) for (let z = -3; z <= 3; z++) { const b = blockAt(p.dimension, L.x + x, L.y + y, L.z + z); if (b && b.typeId === P + 'ff_table') return true; } return false; };

    onUse((p, b) => {
      const id = b.typeId; if (!/^mchub:ff_/.test(id)) return;
      if (id === P + 'ff_grill') return useGrill(p, b);
      if (id === P + 'ff_fryer') return useFryer(p, b);
      if (id === P + 'ff_oven') return useOven(p, b);
      if (id === P + 'ff_soda') return useSoda(p, b);
      if (id === P + 'ff_ice') return useIce(p, b);
      if (id === P + 'ff_counter') return useCounter(p, b);
      if (id === P + 'ff_table') return useTable(p, b);
      if (id === P + 'ff_pizza') return usePizza(p, b);
    });

    // ---------- бонусы блюд ----------
    const BAD = ['poison', 'hunger', 'nausea', 'slowness', 'weakness', 'blindness', 'darkness', 'mining_fatigue'];
    const BONUS = {
      ff_burger: [[['strength', 60, 0]], 'Бургер: ты сильнее'],
      ff_pizza_slice: [[['jump_boost', 45, 1]], 'Пицца: высокие прыжки'],
      ff_fries: [[['speed', 60, 0]], 'Картошка фри: бегаешь быстрее'],
      ff_nuggets: [[['haste', 60, 0]], 'Наггетсы: копаешь быстрее'],
      ff_hotdog: [[['resistance', 45, 0]], 'Хот-дог: удары меньше ранят'],
      ff_shawarma: [[['regeneration', 20, 0]], 'Шаурма: лечит'],
      ff_donut: [[['slow_falling', 20, 0]], 'Пончик: ты лёгкий и падаешь медленно'],
      ff_soda_cola: [[['speed', 20, 1]], 'Кола: пузырьки! Очень быстрый бег'],
      ff_soda_orange: [[['night_vision', 60, 0]], 'Апельсиновая газировка: видно в темноте'],
      ff_soda_lime: [[['water_breathing', 60, 0]], 'Лаймовая газировка: дышишь под водой'],
      ff_milkshake: [[['absorption', 60, 0]], 'Коктейль: плохие эффекты прошли и +2 золотых сердечка'],
      ff_ice_cream: [[['fire_resistance', 45, 0]], 'Мороженое: огонь и лава не жгут'],
      ff_patty: [[], 'Котлета: сытно! А в бургере ещё и сила']
    };
    function ate(p, it) {
      if (!p || !it || !/^mchub:ff_/.test(it.typeId)) return;
      const k = it.typeId.replace(P, ''), bo = BONUS[k]; if (!bo) return;
      const tb = bo[0].length && atTable(p), m = tb ? 1.5 : 1;
      if (k === 'ff_milkshake') for (const e of BAD) unfx(p, e);
      for (const [e, s, a] of bo[0]) fx(p, e, Math.round(s * 20 * m), a);
      if (/soda/.test(k)) snd(p, 'random.burp', 1.3);
      const sec = bo[0].length ? Math.round(bo[0][0][1] * m) : 0;
      bar(p, '§a' + bo[1] + (sec ? ' §7(' + sec + ' сек.' + (tb ? ', за столиком дольше!' : '') + ')' : ''));
    }
    try { world.afterEvents.itemCompleteUse.subscribe(ev => ate(ev.source, ev.itemStack)); } catch (e) { }
  }

  const HELLO = 'Фастфуд: поставь гриль, фритюрницу, печь для пиццы, автомат газировки, аппарат мороженого и кассу — и открывай своё кафе! Каждое блюдо даёт свой бонус.';
  const HOW = 'Всё лежит в творческом (поиск «Гриль», «Касса», «Пицца», «Бургер») и крафтится на верстаке. Гриль (3 железа, железная решётка и 2 угля): нажми на него с сырой говядиной — через 5 секунд будут 2 котлеты. Снимай вовремя: через полминуты котлеты подгорят и станут углём! Бургер = хлеб + котлета + свёкла. Фритюрница (4 железа, ведро и редстоун): картошка → картошка фри, сырая курица → 3 порции наггетсов. Печь для пиццы (6 кирпичей и печка): положи «Сырую пиццу» (3 пшеницы, 2 свёклы, коричневый гриб) — через 8 секунд готова целая пицца. Поставь её на стол и нажимай — будешь брать по 2 куска (всего 8). Автомат газировки: пустой рукой выбираешь вкус (кола, апельсиновая, лаймовая), со стаканчиком в руке — наливает (нужен 1 сахар). Стаканчики — из бумаги. Аппарат мороженого: с вафельным рожком — мороженое, со стаканчиком — клубничный коктейль (нужен снежок). Иногда аппарат ломается — постучи по нему пустой рукой! Касса: нажми — придёт покупатель с заказом. Приготовь блюда и нажимай на кассу с каждым блюдом в руке — получишь изумруды. Каждый 5-й заказ — подарок. Присядь и нажми — отменить заказ. Столик с зонтиком: ешь рядом — бонусы длятся в полтора раза дольше; нажми — зонтик сложится. Бонусы: бургер — сила, пицца — прыжки, картошка фри — скорость, наггетсы — быстрее копать, хот-дог — защита, шаурма — лечение, пончик — медленное падение, кола — очень быстрый бег, апельсиновая — видно в темноте, лаймовая — дышишь под водой, коктейль — снимает плохие эффекты и даёт 2 золотых сердечка, мороженое — огонь не жжёт. Есть можно даже сытым.';
  const INFO = {
    'mchub:ff_grill': 'Гриль: нажми с сырой говядиной — через 5 секунд 2 котлеты. Не забудь снять: через полминуты подгорят!',
    'mchub:ff_fryer': 'Фритюрница: картошка → картошка фри, сырая курица → 3 порции наггетсов.',
    'mchub:ff_oven': 'Печь для пиццы: положи сырую пиццу — через 8 секунд готова целая пицца.',
    'mchub:ff_soda': 'Автомат газировки: пустой рукой — сменить вкус, со стаканчиком — налить (нужен сахар).',
    'mchub:ff_ice': 'Аппарат мороженого: с рожком — мороженое, со стаканчиком — коктейль (нужен снежок). Сломался — постучи!',
    'mchub:ff_counter': 'Касса кафе: нажми — покупатель сделает заказ. Принеси блюда — получишь изумруды.',
    'mchub:ff_table': 'Столик с зонтиком: ешь рядом — бонусы от еды дольше. Нажми — зонтик сложится или раскроется.',
    'mchub:ff_pizza': 'Целая пицца: поставь на стол и нажимай — каждый раз 2 куска, всего 8.',
    'mchub:ff_burger': 'Бургер: очень сытный, даёт силу на 1 минуту.', 'mchub:ff_pizza_slice': 'Кусок пиццы: высокие прыжки 45 секунд.',
    'mchub:ff_fries': 'Картошка фри: быстрый бег 1 минуту.', 'mchub:ff_nuggets': 'Наггетсы: копаешь быстрее 1 минуту.',
    'mchub:ff_hotdog': 'Хот-дог: удары меньше ранят 45 секунд.', 'mchub:ff_shawarma': 'Шаурма: самая сытная, лечит 20 секунд.',
    'mchub:ff_donut': 'Пончик: медленное падение 20 секунд — прыгай с высоты!', 'mchub:ff_soda_cola': 'Кола: очень быстрый бег 20 секунд.',
    'mchub:ff_soda_orange': 'Апельсиновая газировка: видно в темноте 1 минуту.', 'mchub:ff_soda_lime': 'Лаймовая газировка: дышишь под водой 1 минуту.',
    'mchub:ff_milkshake': 'Клубничный коктейль: снимает плохие эффекты и даёт 2 золотых сердечка.', 'mchub:ff_ice_cream': 'Мороженое: огонь и лава не жгут 45 секунд.',
    'mchub:ff_patty': 'Котлета: для бургера (хлеб + котлета + свёкла). Можно съесть и так.', 'mchub:ff_raw_pizza': 'Сырая пицца: испеки в печи для пиццы (или в обычной печке).',
    'mchub:ff_cup': 'Стаканчик: для газировки и коктейля. После питья стаканчик остаётся.', 'mchub:ff_cone': 'Вафельный рожок: для мороженого.'
  };
  FF.HELLO = HELLO;
  AD.ext['m-food'] = {
    parts: () => [{ id: 'food:script', script: body(FOOD_SCRIPT) }, blocksPart(), itemsPart()].map(p => Object.assign(p, { hello: HELLO })),
    how: HOW,
    info: INFO
  };

  // ---------- картинка мода: кафе из тех же моделей, что в паке ----------
  if (MC.art && MC.art.scenes) MC.art.scenes.otherFood = (S) => {
    const put = (list, x, y, z, yaw, s) => S.model(list, R.mul(R.T(x, y, z), R.RY(yaw || 0), R.S(s || 1)));
    for (let x = 0; x < 6; x++) for (let z = 0; z < 4; z++) S.box(x, -0.25, z, 1, 0.25, 1, (x + z) % 2 ? 'ff_tile_r' : 'tile_white');
    for (let x = 0; x < 6; x++) for (let y = 0; y < 2; y++) S.block(x, y, -1, 'ff_wall'); S.box(-1, -0.25, -1, 7, 0.25, 1, 'tile_white');
    for (let z = 0; z < 4; z++) for (let y = 0; y < 2; y++) S.block(-1, y, z, 'ff_wall'); S.box(-1, -0.25, 0, 1, 0.25, 4, 'tile_white');
    // кухня вдоль стены: печь, гриль, фритюрница, касса, газировка, мороженое
    put(MD.oven(1), 0.5, 0, 0.5); put(MD.grill(2), 1.5, 0, 0.5); put(MD.fryer(2), 2.5, 0, 0.5); put(MD.counter(), 3.5, 0, 0.5); put(MD.sodaMachine(0), 4.5, 0, 0.5); put(MD.iceMachine(false), 5.5, 0, 0.5);
    put(MD.shake(), 3.82, 0.89, 0.62, 0, 0.42);
    // столик под зонтиком с пиццей и столик с едой
    put(MD.table(true), 0.9, 0, 2.9); put(MD.pizza(3), 0.85, 0.75, 2.9, 0.4, 0.62); put(MD.soda(1), 1.25, 0.75, 3.2, 0, 0.42);
    put(MD.table(false), 3.4, 0, 2.7); put(MD.burger(), 3.66, 0.75, 2.95, 0.3, 0.42); put(MD.fries(), 3.1, 0.75, 2.98, -0.3, 0.45); put(MD.soda(0), 3.12, 0.75, 2.45, 0, 0.45); put(MD.iceCream(), 3.72, 0.75, 2.42, 0, 0.42); put(MD.donut(), 3.4, 0.75, 3.22, 0.3, 0.3);
    return {
      pitch: 0.5, zoom: 1.6,
      bg: (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#ff8a4a'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
      post: (c, W, H, S2) => {
        const gl = MC.art.glow;
        for (const [x, y, z, col, r] of [[0.5, 0.45, 0.95, 'rgba(255,150,40,.55)', 0.09], [1.5, 0.72, 0.5, 'rgba(255,110,30,.45)', 0.07], [4.5, 0.78, 0.82, 'rgba(255,90,60,.35)', 0.05], [3.48, 1.08, 0.36, 'rgba(90,240,160,.4)', 0.035]]) { const p = S2.project(x, y, z); gl(c, p[0], p[1], W * r, col); }
        const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,20,0,.35)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
      }
    };
  };
})();
