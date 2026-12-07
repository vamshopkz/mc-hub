'use strict';
// Мод «Новые руды»: рубины, сапфиры и аметисты. Руда сама появляется под землёй рядом с игроком (и в старых мирах),
// в пещерах растут светящиеся кристаллы, из самоцветов — инструменты и броня с силами. Всё есть в творческом инвентаре.
(function () {
  const AD = MC.addons, OR = MC.ores = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };

  // ---------- самоцветы ----------
  // c: [самый тёмный, тёмный, основной, светлый, блик]
  const GEMS = {
    ruby: { name: 'Рубин', adj: 'Рубинов', c: ['#4a0612', '#8f0d2c', '#d81e4c', '#ff5f86', '#ffd3df'], map: '#b01238', power: 'огонь' },
    sapphire: { name: 'Сапфир', adj: 'Сапфиров', c: ['#0a1a5a', '#1640b0', '#2f6bff', '#6fa0ff', '#d6e4ff'], map: '#1e4fd0', power: 'лёд и вода' },
    amethyst: { name: 'Аметист', adj: 'Аметистов', c: ['#2e0f5a', '#5a2a9e', '#9450e0', '#c08cff', '#efe0ff'], map: '#7a3ac8', power: 'магия' }
  };
  // титан — лунная руда для мода «Ракета в космос» (не появляется на Земле, в «Новых рудах» его нет)
  GEMS.titanium = { name: 'Титан', adj: 'Титанов', c: ['#262c34', '#46525e', '#7e8e9e', '#b8c6d4', '#eef4fa'], map: '#9aa8b8', power: 'прочность' };
  const KINDS = ['ruby', 'sapphire', 'amethyst'];
  OR.GEMS = GEMS; OR.KINDS = KINDS;
  const adj = (k, g) => GEMS[k].adj + ({ m: 'ый', f: 'ая', n: 'ое', p: 'ые' })[g];

  // ---------- пиксельные картинки ----------
  const px = (x, X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  // сетка 16×16 → картинка; авто-тени: свет слева сверху, тень справа снизу, контур тёмным цветом
  function raster(fill, cols, o = {}) {
    const N = o.n || 16, g = [...Array(N)].map(() => Array(N).fill(0));
    fill((x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = v; });
    const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? g[y][x] : 0);
    const c = MC.canvas(N, N), x = c.getContext('2d');
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = g[j][i];
      if (!v) {
        const nb = [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)].filter(Boolean);
        if (nb.length && !o.noOutline) px(x, i, j, nb.indexOf(2) >= 0 ? o.hOut || '#2b1a0c' : cols[0]);
        continue;
      }
      if (v === 2) { px(x, i, j, (i + j) % 3 === 0 ? '#5c3a1a' : (i + j) % 3 === 1 ? '#8a5a2b' : '#a5723a'); continue; } // ручка
      if (v === 3) { px(x, i, j, cols[4]); continue; } // блик
      const tl = !at(i - 1, j) || !at(i, j - 1), br = !at(i + 1, j) || !at(i, j + 1);
      px(x, i, j, tl && !br ? cols[3] : br && !tl ? cols[1] : cols[2]);
    }
    return c;
  }
  const line = (set, x0, y0, x1, y1, v, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const x = x0 + (x1 - x0) * t / n, y = y0 + (y1 - y0) * t / n; set(x, y, v); if (w) set(x + 1, y, v); } };
  const poly = (set, pts, v) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const X = i + 0.5, Y = j + 0.5; let ins = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > Y) !== (yb > Y) && X < (xb - xa) * (Y - ya) / (yb - ya) + xa) ins = !ins; }
      if (ins) set(i, j, v);
    }
  };
  const handle = (set, x0, y0, x1, y1) => line(set, x0, y0, x1, y1, 2);
  // повёрнутая система: u — вдоль ручки (вверх-вправо), v — поперёк (вверх-влево); fn(u, v, x, y)
  const frame = (hx, hy, fn) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + 0.5 - hx, dy = y + 0.5 - hy; fn((dx - dy) / Math.SQRT2, (-dx - dy) / Math.SQRT2, x, y); } };
  const ITEM = {
    gem: set => { poly(set, [[3, 5], [5, 3], [11, 3], [13, 5], [8, 13]], 1); set(5, 4, 3); set(6, 4, 3); set(5, 5, 3); set(9, 6, 3); },
    sword: set => { line(set, 5, 10, 13, 2, 1, 1); set(14, 1, 1); set(13, 1, 1); set(14, 2, 1); line(set, 3, 8, 7, 12, 1); handle(set, 4, 11, 2, 13); set(1, 14, 1); set(11, 3, 3); set(10, 4, 3); },
    pickaxe: set => {
      handle(set, 2, 13, 10, 5); handle(set, 3, 13, 11, 5);
      for (let a = -97; a <= 7; a += 1.5) { const t = a * Math.PI / 180, off = Math.abs(a + 45); for (const r of (off < 22 ? [9.2, 9.9, 10.6, 11.3] : off < 42 ? [9.6, 10.3, 11] : [10, 10.7])) set(4 + Math.cos(t) * r, 12 + Math.sin(t) * r, 1); }
    },
    axe: set => { handle(set, 2, 14, 10, 6); handle(set, 3, 14, 11, 6); frame(10.6, 5.4, (u, v, X, Y) => { if (v >= -1.6 && v <= 5.6 - u * u / 10 && Math.abs(u) <= 1.6 + Math.max(0, v) * 0.75) set(X, Y, 1); }); set(6, 3, 3); set(7, 2, 3); },
    shovel: set => { handle(set, 2, 14, 9, 7); handle(set, 3, 14, 10, 7); frame(9.6, 6.4, (u, v, X, Y) => { if (u >= 0.5 && u <= 7 && Math.abs(v) <= 2.6 - (u > 5 ? (u - 5) * 0.9 : 0)) set(X, Y, 1); }); set(11, 3, 3); set(12, 3, 3); },
    helmet: set => { for (let j = 3; j <= 11; j++) for (let i = 2; i <= 13; i++) { if ((j === 3 && (i < 4 || i > 11)) || (j === 4 && (i < 3 || i > 12))) continue; if (j >= 7 && i >= 5 && i <= 10) continue; set(i, j, 1); } set(5, 4, 3); set(6, 4, 3); },
    chest: set => { for (let j = 2; j <= 14; j++) for (let i = 1; i <= 14; i++) { if (j <= 3 && i >= 5 && i <= 10) continue; if (j >= 7 && (i < 3 || i > 12)) continue; set(i, j, 1); } set(7, 7, 3); set(8, 7, 3); set(7, 8, 3); },
    legs: set => { for (let j = 2; j <= 14; j++) for (let i = 3; i <= 12; i++) { if (j >= 5 && i >= 7 && i <= 8) continue; set(i, j, 1); } set(4, 3, 3); set(5, 3, 3); },
    boots: set => { for (const [a, b] of [[1, 6], [9, 14]]) for (let j = 5; j <= 13; j++) for (let i = a; i <= b; i++) { if (j < 11 && i < b - 3) continue; set(i, j, 1); } set(4, 6, 3); set(12, 6, 3); }
  };
  OR.ITEM_KEYS = Object.keys(ITEM);
  OR.pix = { raster, line, poly, frame, handle, ITEM }; // для других модов (подводный мир)
  const iconCache = {};
  OR.icon = (k, it) => iconCache[k + it] || (iconCache[k + it] = raster(set => ITEM[it](set), GEMS[k].c));

  // руда: камень/глубинный сланец + вкрапления самоцветов
  const NUG = { ruby: [[3, 3], [10, 2], [6, 8], [12, 10], [2, 12]], sapphire: [[2, 2], [9, 4], [4, 9], [12, 12], [11, 7]], amethyst: [[4, 2], [11, 3], [7, 7], [2, 11], [11, 11]], titanium: [[3, 2], [11, 4], [6, 9], [2, 12], [12, 11]] };
  function oreTex(k, deep) {
    const c = MC.canvas(16, 16), x = c.getContext('2d'), col = GEMS[k].c;
    x.drawImage(MC.tex.get(deep ? 'deepslate' : 'stone'), 0, 0);
    for (const [a, b] of NUG[k]) {
      const sh = k === 'amethyst' ? [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]] : k === 'sapphire' ? [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] : [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
      for (const [i, j] of sh) px(x, a + i + 1, b + j + 1, 'rgba(0,0,0,.35)');
      for (const [i, j] of sh) px(x, a + i, b + j, col[2]);
      px(x, a + sh[0][0], b + sh[0][1], col[3]); px(x, a + sh[1][0], b + sh[1][1], col[4]); px(x, a + sh[sh.length - 1][0], b + sh[sh.length - 1][1], col[1]);
    }
    return c;
  }
  // блок самоцвета: огранённая «пирамидка»
  function blockTex(k) {
    const c = MC.canvas(16, 16), x = c.getContext('2d'), col = GEMS[k].c;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const dx = i - 7.5, dy = j - 7.5, ax = Math.abs(dx), ay = Math.abs(dy);
      let v;
      if (i === 0 || j === 0) v = col[3]; else if (i === 15 || j === 15) v = col[0];
      else if (ax < 3 && ay < 3) v = col[2];
      else if (ay >= ax) v = dy < 0 ? col[3] : col[1]; else v = dx < 0 ? col[2] : col[1];
      if (i > 0 && j > 0 && i < 15 && j < 15 && (Math.abs(ax - ay) < 0.6) && ax >= 3) v = col[4];
      px(x, i, j, v);
    }
    px(x, 6, 6, col[4]); px(x, 7, 6, col[4]); px(x, 6, 7, col[3]);
    return c;
  }
  // палитра кристалла 4×4 клетки: 0..4 — цвета самоцвета, 5/6 — камень
  function crystalPal(k) {
    const c = MC.canvas(16, 16), x = c.getContext('2d'), cols = GEMS[k].c.concat(['#7d7d7d', '#5a5a5a']);
    for (let n = 0; n < 16; n++) { x.fillStyle = cols[n] || cols[2]; x.fillRect((n % 4) * 4, (n >> 2) * 4, 4, 4); }
    return c;
  }
  // броня 64×32 (как у обычной брони: слой 1 — шлем, нагрудник, ботинки; слой 2 — поножи)
  function armorTex(k, layer) {
    const c = MC.canvas(64, 32), x = c.getContext('2d'), col = GEMS[k].c, rng = MC.rng('arm' + k + layer);
    const face = (u, v, w, h, o = {}) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (o.skip && o.skip(i, j)) continue;
        let cc = col[2]; const r = rng();
        if (r < 0.07) cc = col[3]; else if (r < 0.13) cc = MC.shade(col[2], -0.08);
        if (o.seam && j % o.seam === o.seam - 1) cc = col[1];
        if (j === 0 || i === 0) cc = col[3]; if (j === h - 1 || i === w - 1) cc = col[1];
        px(x, u + i, v + j, cc);
      }
    };
    const box = (u, v, w, h, d, o = {}) => { // развёртка куба: верх, низ, правый, перед, левый, зад
      if (!o.noTop) face(u + d, v, w, d); if (!o.noBottom) face(u + d + w, v, w, d);
      const rows = o.rows || [0, h], sk = (i, j) => j < rows[0] || j >= rows[1];
      const sm = o.seam; face(u, v + d, d, h, { skip: sk, seam: sm }); face(u + d, v + d, w, h, { skip: (i, j) => sk(i, j) || (o.front && o.front(i, j)), seam: sm }); face(u + d + w, v + d, d, h, { skip: sk, seam: sm }); face(u + 2 * d + w, v + d, w, h, { skip: sk, seam: sm });
    };
    if (layer === 1) {
      box(0, 0, 8, 8, 8, { front: (i, j) => (j >= 3 && i >= 1 && i <= 6) || j >= 7, noBottom: true }); // шлем: открытое лицо
      box(16, 16, 8, 12, 4, { seam: 4 }); // нагрудник
      box(40, 16, 4, 12, 4, { rows: [0, 7], noBottom: true }); // наплечники
      box(0, 16, 4, 12, 4, { rows: [7, 12], noTop: true }); // ботинки
      for (const [u, v] of [[11, 8], [12, 8], [27, 23], [28, 23], [27, 24], [28, 24]]) px(x, u, v, col[4]); // камни на шлеме и груди
    } else {
      box(16, 16, 8, 12, 4, { rows: [8, 12], noTop: true, noBottom: true }); // пояс
      box(0, 16, 4, 12, 4, { rows: [0, 10], noBottom: true, seam: 5 }); // штанины
      px(x, 23, 28, col[4]); px(x, 24, 28, col[4]);
    }
    return c;
  }
  const tcache = {};
  const tex = (key, fn) => tcache[key] || (tcache[key] = fn());
  OR.oreTex = (k, deep) => tex('o' + k + deep, () => oreTex(k, deep));
  OR.blockTex = k => tex('b' + k, () => blockTex(k));
  OR.armorTex = (k, l) => tex('a' + k + l, () => armorTex(k, l));
  // для картинок в приложении — те же текстуры, что в игре
  for (const k of KINDS) { MC.tex.put('ore_' + k, OR.oreTex(k, false)); MC.tex.put('ore_' + k + '_deep', OR.oreTex(k, true)); MC.tex.put('gem_block_' + k, OR.blockTex(k)); }

  // ---------- кристалл: настоящая 3D-друза из наклонённых граней ----------
  // [x, z, ширина, высота, поворот X, поворот Z]
  const CRYS = [[0, 0, 4, 10, 0, 0], [-4, 1, 3, 7, 0, 22.5], [3.5, -2, 3, 6, 0, -22.5], [1, 4, 2, 5, 22.5, 0], [-2, -4.5, 2, 5, -22.5, 0], [4, 3.5, 2, 3, 0, -22.5]];
  // кубики в пикселях: { o, s, pivot, rot, f: {грань: клетка палитры} }
  OR.crystalCubes = () => {
    const out = [{ o: [-5, 0, -5], s: [10, 1, 10], f: { north: 6, south: 6, east: 6, west: 6, up: 5, down: 6 } }];
    for (const [cx, cz, w, h, rx, rz] of CRYS) {
      const pv = [cx, 0, cz], rot = [rx, 0, rz], sides = { north: 3, west: 3, south: 2, east: 1, up: 4, down: 0 };
      out.push({ o: [cx - w / 2, 0.5, cz - w / 2], s: [w, h, w], pivot: pv, rot, f: sides });
      const t = Math.max(1, w - 2);
      out.push({ o: [cx - t / 2, 0.5 + h, cz - t / 2], s: [t, w > 2 ? 2 : 1, t], pivot: pv, rot, f: { north: 4, west: 4, south: 3, east: 2, up: 4, down: 0 } });
    }
    return out;
  };
  // для картинок в приложении: те же кубики → боксы сцены (в блоках, центр внизу)
  OR.crystalModel = k => {
    const R = MC.r3d, cols = GEMS[k].c.concat(['#7d7d7d', '#5a5a5a']), FK = { north: 'nz', south: 'pz', east: 'px', west: 'nx', up: 'py', down: 'ny' };
    return OR.crystalCubes().map(q => {
      const mat = {}; for (const f in FK) mat[FK[f]] = cols[q.f[f]];
      const pre = q.rot ? R.about(q.pivot[0] / 16, q.pivot[1] / 16, q.pivot[2] / 16, R.mul(R.RX(-q.rot[0] * Math.PI / 180), R.RZ(q.rot[2] * Math.PI / 180))) : R.I;
      return { x: q.o[0] / 16, y: q.o[1] / 16, z: q.o[2] / 16, w: q.s[0] / 16, h: q.s[1] / 16, d: q.s[2] / 16, mat, pre, emissive: q.s[0] < 10 };
    });
  };
  const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];
  const crystalGeo = () => ({
    format_version: '1.12.0',
    'minecraft:geometry': [{
      description: { identifier: 'geometry.mchub_o_crystal', texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
      bones: [{ name: 'b', pivot: [0, 0, 0], cubes: OR.crystalCubes().map(q => { const uv = {}; for (const f of FACES) { const n = q.f[f]; uv[f] = { uv: [(n % 4) * 4, (n >> 2) * 4], uv_size: [4, 4] }; } const cu = { origin: q.o, size: q.s, uv }; if (q.rot) { cu.pivot = q.pivot; cu.rotation = q.rot; } return cu; }) }]
    }]
  });

  // руда — камень, из которого торчат кристаллы; блок самоцвета — огранённый (скошенные рёбра)
  const FULL = ['north', 'south', 'east', 'west', 'up', 'down'].reduce((o, f) => (o[f] = { uv: [0, 0], uv_size: [16, 16] }, o), {});
  const gemFaces = n => FACES.reduce((o, f) => (o[f] = { uv: [(n % 4) * 4 + 1, (n >> 2) * 4 + 1], uv_size: [2, 2], material_instance: 'gem' }, o), {});
  const SPIKES = [[[-5, 16, -4], [3, 4, 3], 0], [[2, 16, 1], [2, 3, 2], 1], [[-2, 5, -10], [3, 3, 2], 0], [[8, 9, -2], [2, 3, 3], 1], [[3, 3, 8], [2, 3, 2], 2], [[-10, 10, 2], [2, 2, 3], 0], [[4, 11, -10], [2, 2, 2], 2], [[8, 3, 4], [2, 2, 2], 0]];
  const sub = (o, s) => ({ // кусок текстуры 16×16 под грань коробки (чтобы рисунок не растягивался)
    north: { uv: [8 - o[0] - s[0], 16 - o[1] - s[1]], uv_size: [s[0], s[1]] }, south: { uv: [o[0] + 8, 16 - o[1] - s[1]], uv_size: [s[0], s[1]] },
    east: { uv: [8 - o[2] - s[2], 16 - o[1] - s[1]], uv_size: [s[2], s[1]] }, west: { uv: [o[2] + 8, 16 - o[1] - s[1]], uv_size: [s[2], s[1]] },
    up: { uv: [o[0] + 8, o[2] + 8], uv_size: [s[0], s[2]] }, down: { uv: [o[0] + 8, o[2] + 8], uv_size: [s[0], s[2]] }
  });
  const shapeGeo = () => ({
    format_version: '1.12.0',
    'minecraft:geometry': [
      { description: { identifier: 'geometry.mchub_o_ore', texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: 'b', pivot: [0, 0, 0], cubes: [{ origin: [-8, 0, -8], size: [16, 16, 16], uv: FULL }].concat(SPIKES.map(([o, sz, n]) => ({ origin: o, size: sz, uv: gemFaces(n) }))) }] },
      { description: { identifier: 'geometry.mchub_o_gemblock', texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: 'b', pivot: [0, 0, 0], cubes: [[[-8, 1, -7], [16, 14, 14]], [[-7, 0, -7], [14, 16, 14]], [[-7, 1, -8], [14, 14, 16]], [[-3, 16, -3], [6, 1, 6]], [[-2, 17, -2], [4, 1, 4]]].map(([o, sz]) => ({ origin: o, size: sz, uv: sub(o, sz) })) }] }
    ]
  });
  OR.shapeGeo = shapeGeo; OR.crystalGeo = crystalGeo;

  // ---------- предметы и блоки ----------
  const TOOLS = {
    sword: { n: 'меч', g: 'm', dmg: { ruby: 8, sapphire: 8, amethyst: 7, titanium: 8 }, slot: 'sword', tags: ['minecraft:is_sword'], dig: [{ block: 'minecraft:web', speed: 15 }, { block: 'minecraft:bamboo', speed: 10 }], pat: ['#', '#', '/'] },
    pickaxe: { n: 'кирка', g: 'f', dmg: 6, slot: 'pickaxe', tags: ['minecraft:is_tool', 'minecraft:is_pickaxe', 'minecraft:digger'], pat: ['###', ' / ', ' / '],
      dig: [{ block: { tags: "q.any_tag('stone', 'metal', 'rail', 'mob_spawner', 'diamond_pick_diggable', 'iron_pick_diggable', 'stone_pick_diggable')" }, speed: 0 }].concat(['obsidian', 'crying_obsidian', 'ancient_debris', 'deepslate', 'cobbled_deepslate', 'tuff', 'calcite', 'amethyst_block', 'basalt', 'blackstone', 'netherrack', 'end_stone', 'ice', 'packed_ice', 'blue_ice', 'anvil', 'iron_block', 'gold_block', 'diamond_block', 'emerald_block', 'copper_block', 'quartz_block', 'sandstone', 'red_sandstone', 'nether_brick', 'furnace', 'hopper'].map(b => ({ block: 'minecraft:' + b, speed: 0 }))) },
    axe: { n: 'топор', g: 'm', dmg: 7, slot: 'axe', tags: ['minecraft:is_tool', 'minecraft:is_axe', 'minecraft:digger'], pat: ['##', '#/', ' /'],
      dig: [{ block: { tags: "q.any_tag('wood', 'pumpkin', 'plant', 'log')" }, speed: 0 }].concat(['chest', 'crafting_table', 'bookshelf', 'ladder', 'barrel', 'composter', 'melon_block', 'pumpkin', 'jukebox', 'noteblock', 'lectern'].map(b => ({ block: 'minecraft:' + b, speed: 0 }))) },
    shovel: { n: 'лопата', g: 'f', dmg: 5, slot: 'shovel', tags: ['minecraft:is_tool', 'minecraft:is_shovel', 'minecraft:digger'], pat: ['#', '/', '/'],
      dig: [{ block: { tags: "q.any_tag('dirt', 'sand', 'gravel', 'grass', 'snow')" }, speed: 0 }].concat(['clay', 'soul_sand', 'soul_soil', 'mud', 'farmland', 'snow_layer', 'snow', 'mycelium', 'podzol'].map(b => ({ block: 'minecraft:' + b, speed: 0 }))) }
  };
  const SPEED = { ruby: 10, sapphire: 13, amethyst: 9, titanium: 11 }, DUR = { ruby: 1800, sapphire: 2100, amethyst: 1500, titanium: 2600 }, ENCH = { ruby: 10, sapphire: 10, amethyst: 18, titanium: 12 };
  const ARMOR = {
    helmet: { n: 'шлем', g: 'm', slot: 'slot.armor.head', es: 'armor_head', prot: 3, dur: 400, geo: 'helmet', vis: 'helmet', layer: 1, pat: ['###', '# #'] },
    chest: { n: 'нагрудник', g: 'm', slot: 'slot.armor.chest', es: 'armor_torso', prot: 8, dur: 580, geo: 'chestplate', vis: 'chest', layer: 1, pat: ['# #', '###', '###'] },
    legs: { n: 'поножи', g: 'p', slot: 'slot.armor.legs', es: 'armor_legs', prot: 6, dur: 545, geo: 'leggings', vis: 'leg', layer: 2, pat: ['###', '# #', '# #'] },
    boots: { n: 'ботинки', g: 'p', slot: 'slot.armor.feet', es: 'armor_feet', prot: 3, dur: 470, geo: 'boots', vis: 'boot', layer: 1, pat: ['# #', '# #'] }
  };
  const ARMOR_MUL = { ruby: 1, sapphire: 1.2, amethyst: 0.95, titanium: 1.4 };
  OR.TOOLS = TOOLS; OR.ARMOR = ARMOR;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  OR.itemName = (k, it) => it === 'gem' ? GEMS[k].name : cap(adj(k, (TOOLS[it] || ARMOR[it]).g) + ' ' + (TOOLS[it] || ARMOR[it]).n);
  const itemId = (k, it) => 'mchub:' + (it === 'gem' ? k : k + '_' + it);
  OR.itemId = itemId;
  const shaped = (id, pat, key, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id }, tags: ['crafting_table'], pattern: pat, key, result: { item: out, count: n || 1 } } });
  const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
  const itemJSON = (id, name, icon, cat, comps) => J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: id, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': icon, 'minecraft:display_name': { value: name } }, comps) } });

  // деталь одного самоцвета: руда ×2, блок, кристалл, сам камень, 4 инструмента, 4 части брони
  function gemPart(k) {
    const G = GEMS[k], bp = {}, rp = {}, terrain = {}, itex = {}, blocks = {}, lang = [], gem = itemId(k, 'gem');
    const block = (id, name, texName, comps, cat, sound) => {
      bp['blocks/' + id.split(':')[1] + '.json'] = J({ format_version: '1.20.80', 'minecraft:block': { description: { identifier: id, menu_category: { category: cat } }, components: comps } });
      blocks[id] = { sound }; lang.push('tile.' + id + '.name=' + name);
    };
    const tpng = (n, cv) => { rp['textures/blocks/' + n + '.png'] = MC.canvasPNG(cv); terrain[n] = { textures: 'textures/blocks/' + n }; };
    // руда в камне и в глубинном сланце
    for (const deep of [false, true]) {
      const id = 'mchub:' + (deep ? 'deepslate_' : '') + k + '_ore', tn = 'mchub_o_' + (deep ? 'deep_' : '') + k + '_ore';
      tpng(tn, OR.oreTex(k, deep));
      block(id, (deep ? 'Глубинная ' + adj(k, 'f').toLowerCase() : adj(k, 'f')) + ' руда', tn, {
        'minecraft:geometry': 'geometry.mchub_o_ore', 'minecraft:material_instances': { '*': { texture: tn, render_method: 'opaque' }, gem: { texture: 'mchub_o_' + k + '_cr', render_method: 'opaque', ambient_occlusion: false, face_dimming: false } },
        'minecraft:destructible_by_mining': { seconds_to_destroy: deep ? 4.5 : 3 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 3 },
        'minecraft:loot': 'loot_tables/mchub_empty.json', 'minecraft:light_emission': 3, 'minecraft:map_color': G.map,
        'tag:stone': {}, 'tag:minecraft:is_pickaxe_item_destructible': {}
      }, 'nature', deep ? 'deepslate' : 'stone');
      bp['recipes/mchub_o_' + (deep ? 'deep_' : '') + k + '_smelt.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_furnace': { description: { identifier: id + '_smelt' }, tags: ['furnace', 'blast_furnace'], input: id, output: gem } });
    }
    // блок самоцвета — стоишь на нём и получаешь силу
    const bid = 'mchub:' + k + '_block', btn = 'mchub_o_' + k + '_block';
    tpng(btn, OR.blockTex(k));
    block(bid, 'Блок ' + ({ ruby: 'рубина', sapphire: 'сапфира', amethyst: 'аметиста', titanium: 'титана' })[k], btn, {
      'minecraft:geometry': 'geometry.mchub_o_gemblock', 'minecraft:material_instances': { '*': { texture: btn, render_method: 'opaque' } }, 'minecraft:destructible_by_mining': { seconds_to_destroy: 5 },
      'minecraft:destructible_by_explosion': { explosion_resistance: 6 }, 'minecraft:light_emission': 5, 'minecraft:map_color': G.map, 'tag:stone': {}, 'tag:metal': {}, 'tag:minecraft:is_pickaxe_item_destructible': {}
    }, 'construction', 'metal');
    bp['recipes/mchub_o_' + k + '_block.json'] = shaped(bid + '_recipe', ['###', '###', '###'], { '#': { item: gem } }, bid, 1);
    bp['recipes/mchub_o_' + k + '_unblock.json'] = shapeless(gem + '_from_block', [[bid, 1]], gem, 9);
    // светящийся кристалл (3D)
    const cid = 'mchub:' + k + '_crystal', ctn = 'mchub_o_' + k + '_cr';
    tpng(ctn, crystalPal(k));
    block(cid, adj(k, 'm') + ' кристалл', ctn, {
      'minecraft:geometry': 'geometry.mchub_o_crystal', 'minecraft:material_instances': { '*': { texture: ctn, render_method: 'opaque', ambient_occlusion: false, face_dimming: false } },
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-6, 0, -6], size: [12, 13, 12] }, 'minecraft:light_emission': 12, 'minecraft:light_dampening': 0,
      'minecraft:destructible_by_mining': { seconds_to_destroy: 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 1 }, 'minecraft:loot': 'loot_tables/mchub_empty.json', 'minecraft:map_color': G.map
    }, 'nature', 'amethyst_cluster');
    bp['recipes/mchub_o_' + k + '_crystal.json'] = shapeless(cid + '_recipe', [[gem, 2], ['minecraft:glowstone_dust', 1]], cid, 1);
    // предметы
    const icon = (it, name) => { const n = 'mchub_o_i_' + k + '_' + it; rp['textures/items/' + n + '.png'] = MC.canvasPNG(OR.icon(k, it)); itex[n] = { textures: 'textures/items/' + n }; return n; };
    bp['items/mchub_o_' + k + '.json'] = itemJSON(gem, G.name, icon('gem'), 'items', { 'minecraft:max_stack_size': 64 });
    for (const t in TOOLS) {
      const T = TOOLS[t], id = itemId(k, t), dmg = typeof T.dmg === 'number' ? T.dmg : T.dmg[k];
      bp['items/mchub_o_' + k + '_' + t + '.json'] = itemJSON(id, OR.itemName(k, t), icon(t), 'equipment', {
        'minecraft:max_stack_size': 1, 'minecraft:hand_equipped': true, 'minecraft:damage': dmg,
        'minecraft:durability': { max_durability: DUR[k] }, 'minecraft:enchantable': { slot: T.slot, value: ENCH[k] },
        'minecraft:repairable': { repair_items: [{ items: [gem], repair_amount: 'q.max_durability * 0.25' }] },
        'minecraft:digger': { use_efficiency: true, destroy_speeds: T.dig.map(d => Object.assign({}, d, { speed: d.speed || SPEED[k] })) },
        'minecraft:tags': { tags: T.tags.concat(['minecraft:diamond_tier']) }
      });
      bp['recipes/mchub_o_' + k + '_' + t + '.json'] = shaped(id + '_recipe', T.pat, { '#': { item: gem }, '/': { item: 'minecraft:stick' } }, id, 1);
    }
    for (const l of [1, 2]) rp['textures/models/armor/mchub_' + k + '_' + l + '.png'] = MC.canvasPNG(OR.armorTex(k, l));
    for (const a in ARMOR) {
      const A = ARMOR[a], id = itemId(k, a);
      bp['items/mchub_o_' + k + '_' + a + '.json'] = itemJSON(id, OR.itemName(k, a), icon(a), 'equipment', {
        'minecraft:max_stack_size': 1, 'minecraft:wearable': { slot: A.slot, protection: A.prot },
        'minecraft:durability': { max_durability: Math.round(A.dur * ARMOR_MUL[k]), damage_chance: { min: 60, max: 100 } }, 'minecraft:enchantable': { slot: A.es, value: ENCH[k] },
        'minecraft:repairable': { repair_items: [{ items: [gem], repair_amount: 'q.max_durability * 0.25' }] }, 'minecraft:tags': { tags: ['minecraft:is_armor'] }
      });
      rp['attachables/mchub_o_' + k + '_' + a + '.json'] = J({
        format_version: '1.8.0',
        'minecraft:attachable': { description: {
          identifier: id, materials: { default: 'armor', enchanted: 'armor_enchanted' },
          textures: { default: 'textures/models/armor/mchub_' + k + '_' + A.layer, enchanted: 'textures/misc/enchanted_item_glint' },
          geometry: { default: 'geometry.humanoid.armor.' + A.geo }, scripts: { parent_setup: 'variable.' + A.vis + '_layer_visible = 0.0;' }, render_controllers: ['controller.render.armor']
        } }
      });
      bp['recipes/mchub_o_' + k + '_' + a + '.json'] = shaped(id + '_recipe', A.pat, { '#': { item: gem } }, id, 1);
    }
    return { id: 'ores:' + k, bp, rp, terrain, itex, blocks, lang };
  }

  // ---------- скрипт: руда появляется под землёй, инструменты и броня с силами ----------
  function ORES() {
    const P = 'mchub:', KINDS = ['ruby', 'sapphire', 'amethyst'];
    const NAME = { ruby: 'рубин', sapphire: 'сапфир', amethyst: 'аметист' };
    const ORE = {}, CRY = {};
    for (const k of KINDS) { ORE[P + k + '_ore'] = k; ORE[P + 'deepslate_' + k + '_ore'] = k; CRY[P + k + '_crystal'] = k; }
    const creative = p => { const g = safe(() => p.getGameMode()); if (g !== undefined && g !== null) return /creative/i.test(String(g)); return !!safe(() => p.matches({ gameMode: 'creative' }), false); };
    const drop = (d, l, id, n) => { while (n > 0) { const c = Math.min(64, n); safe(() => d.spawnItem(new ItemStack(id, c), l)); n -= c; } };
    const xp = (d, l, n) => { for (let i = 0; i < n; i++) safe(() => d.spawnEntity('minecraft:xp_orb', l)); };
    const ench = (it, n) => safe(() => { const e = it.getComponent('minecraft:enchantable'); const x = e && e.getEnchantment(n); return x ? x.level : 0; }, 0) || safe(() => { const e = it.getComponent('minecraft:enchantments'); const x = e && e.enchantments.getEnchantment(n); return x ? x.level : 0; }, 0) || 0;
    const eqOf = p => safe(() => p.getComponent('minecraft:equippable'));

    // ----- генерация: каждый кусок мира 16×16 рядом с игроком один раз получает жилы руды и кристалл -----
    const STONE = { 'minecraft:stone': 0, 'minecraft:granite': 0, 'minecraft:diorite': 0, 'minecraft:andesite': 0, 'minecraft:deepslate': 1, 'minecraft:tuff': 1 };
    // [самоцвет, жил в куске, от y, до y, размер от, до]
    const VEINS = [['ruby', 2, -48, 24, 3, 6], ['sapphire', 2, -60, 0, 3, 6], ['amethyst', 2, -60, -16, 2, 5]];
    const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let SEED = 0, ready = false, dirty = false;
    const DONE = new Set(), WAIT = new Map(), KEY = 'mchub_ores_';
    system.runTimeout(() => {
      let s = safe(() => world.getDynamicProperty(KEY + 'seed'));
      if (typeof s !== 'number') { s = Math.floor(Math.random() * 2147483647); safe(() => world.setDynamicProperty(KEY + 'seed', s)); }
      SEED = s | 0;
      for (let i = 0; i < 12; i++) { const t = safe(() => world.getDynamicProperty(KEY + i)); if (typeof t !== 'string' || !t) break; for (const c of t.split(';')) if (c) DONE.add(c); }
      ready = true;
    }, 30);
    const save = () => {
      if (!dirty) return; dirty = false;
      const all = [...DONE].slice(-3600).join(';');
      for (let i = 0; i < 12; i++) safe(() => world.setDynamicProperty(KEY + i, all.slice(i * 30000, (i + 1) * 30000)));
    };
    const seedOf = (cx, cz, n) => (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(n + 7, 83492791) ^ SEED) | 0;
    const put = (b, k) => { const t = STONE[b.typeId]; if (t === undefined) return false; try { b.setType(P + (t ? 'deepslate_' : '') + k + '_ore'); return true; } catch (e) { return false; } };
    function chunk(d, cx, cz) {
      const x0 = cx * 16, z0 = cz * 16;
      if (!blockAt(d, x0 + 8, -60, z0 + 8) || !blockAt(d, x0 + 8, 20, z0 + 8)) return false; // кусок ещё не загружен
      VEINS.forEach(([k, n, y0, y1, s0, s1], vi) => {
        for (let i = 0; i < n; i++) {
          const r = rng(seedOf(cx, cz, vi * 10 + i));
          let x = x0 + Math.floor(r() * 16), y = y0 + Math.floor(r() * (y1 - y0 + 1)), z = z0 + Math.floor(r() * 16);
          const size = s0 + Math.floor(r() * (s1 - s0 + 1));
          const c = blockAt(d, x, y, z); if (!c || STONE[c.typeId] === undefined) continue;
          for (let j = 0; j < size; j++) {
            const b = blockAt(d, x, y, z); if (b) put(b, k);
            const a = Math.floor(r() * 3), s = r() < 0.5 ? -1 : 1;
            if (a === 0) x += s; else if (a === 1) y += s; else z += s;
          }
        }
      });
      // светящийся кристалл на полу пещеры, под ним — руда того же цвета
      const r = rng(seedOf(cx, cz, 99)), k = KINDS[Math.floor(r() * 3)];
      if (r() < 0.75) {
        const x = x0 + 2 + Math.floor(r() * 12), z = z0 + 2 + Math.floor(r() * 12);
        let below = blockAt(d, x, -60, z);
        for (let y = -59; y < 16; y++) {
          const b = blockAt(d, x, y, z); if (!b) break;
          if (CRY[b.typeId]) break;
          if (isAir(b) && below && STONE[below.typeId] !== undefined) {
            const up = blockAt(d, x, y + 1, z);
            if (up && isAir(up)) { try { b.setType(P + k + '_crystal'); put(below, k); } catch (e) { } break; }
          }
          below = b;
        }
      }
      return true;
    }
    system.runInterval(() => {
      if (!ready) return;
      let budget = 2;
      for (const p of players()) {
        const d = p.dimension; if (String(d.id).indexOf('overworld') < 0) continue;
        const pcx = Math.floor(p.location.x / 16), pcz = Math.floor(p.location.z / 16);
        for (let rad = 0; rad <= 3 && budget > 0; rad++) for (let a = -rad; a <= rad && budget > 0; a++) for (let b = -rad; b <= rad && budget > 0; b++) {
          if (Math.max(Math.abs(a), Math.abs(b)) !== rad) continue;
          const key = (pcx + a) + ',' + (pcz + b); if (DONE.has(key) || (WAIT.get(key) || 0) > T) continue;
          budget--;
          if (chunk(d, pcx + a, pcz + b)) { DONE.add(key); dirty = true; } else WAIT.set(key, T + 100);
        }
      }
    }, 5);
    system.runInterval(save, 200);

    // ----- износ своих инструментов (прочность) -----
    function wear(p, n) {
      if (creative(p)) return;
      const eq = eqOf(p); if (!eq) return;
      const it = safe(() => eq.getEquipment('Mainhand')); if (!it || it.typeId.indexOf(P) !== 0) return;
      const du = safe(() => it.getComponent('minecraft:durability')); if (!du) return;
      const unb = ench(it, 'unbreaking'); let add = 0;
      for (let i = 0; i < n; i++) if (Math.random() < 1 / (unb + 1)) add++;
      if (!add) return;
      if (du.damage + add >= du.maxDurability) { safe(() => eq.setEquipment('Mainhand', undefined)); snd(p, 'random.break', 1); return; }
      try { du.damage = du.damage + add; eq.setEquipment('Mainhand', it); } catch (e) { }
    }
    // ----- что выпадает -----
    const VDROP = {
      'minecraft:coal_ore': 'minecraft:coal', 'minecraft:deepslate_coal_ore': 'minecraft:coal', 'minecraft:iron_ore': 'minecraft:raw_iron', 'minecraft:deepslate_iron_ore': 'minecraft:raw_iron',
      'minecraft:gold_ore': 'minecraft:raw_gold', 'minecraft:deepslate_gold_ore': 'minecraft:raw_gold', 'minecraft:copper_ore': ['minecraft:raw_copper', 3], 'minecraft:deepslate_copper_ore': ['minecraft:raw_copper', 3],
      'minecraft:diamond_ore': 'minecraft:diamond', 'minecraft:deepslate_diamond_ore': 'minecraft:diamond', 'minecraft:emerald_ore': 'minecraft:emerald', 'minecraft:deepslate_emerald_ore': 'minecraft:emerald',
      'minecraft:lapis_ore': ['minecraft:lapis_lazuli', 5], 'minecraft:deepslate_lapis_ore': ['minecraft:lapis_lazuli', 5], 'minecraft:redstone_ore': ['minecraft:redstone', 4], 'minecraft:lit_redstone_ore': ['minecraft:redstone', 4],
      'minecraft:deepslate_redstone_ore': ['minecraft:redstone', 4], 'minecraft:lit_deepslate_redstone_ore': ['minecraft:redstone', 4], 'minecraft:quartz_ore': 'minecraft:quartz', 'minecraft:nether_gold_ore': ['minecraft:gold_nugget', 4]
    };
    const MELT = { 'minecraft:raw_iron': 'minecraft:iron_ingot', 'minecraft:raw_gold': 'minecraft:gold_ingot', 'minecraft:raw_copper': 'minecraft:copper_ingot', 'minecraft:sand': 'minecraft:glass', 'minecraft:cobblestone': 'minecraft:stone', 'minecraft:cobbled_deepslate': 'minecraft:deepslate', 'minecraft:ancient_debris': 'minecraft:netherite_scrap' };
    const LUCKY = /diamond$|emerald$|coal$|lapis_lazuli$|redstone$|raw_(iron|gold|copper)$|quartz$|gold_nugget$|^mchub:(ruby|sapphire|amethyst)$/;
    const GOODPICK = /^minecraft:(iron|diamond|netherite)_pickaxe$|^mchub:\w+_pickaxe$/;
    const LOG = /(_log|_stem|_wood|_hyphae)$/;
    const SOFT = {
      'minecraft:dirt': 'minecraft:dirt', 'minecraft:grass_block': 'minecraft:dirt', 'minecraft:grass': 'minecraft:dirt', 'minecraft:coarse_dirt': 'minecraft:dirt', 'minecraft:podzol': 'minecraft:dirt', 'minecraft:mycelium': 'minecraft:dirt',
      'minecraft:farmland': 'minecraft:dirt', 'minecraft:grass_path': 'minecraft:dirt', 'minecraft:dirt_path': 'minecraft:dirt', 'minecraft:sand': 'minecraft:sand', 'minecraft:red_sand': 'minecraft:red_sand', 'minecraft:gravel': 'minecraft:gravel',
      'minecraft:clay': ['minecraft:clay_ball', 4], 'minecraft:snow': ['minecraft:snowball', 4], 'minecraft:snow_layer': 'minecraft:snowball', 'minecraft:soul_sand': 'minecraft:soul_sand', 'minecraft:soul_soil': 'minecraft:soul_soil', 'minecraft:mud': 'minecraft:mud', 'minecraft:rooted_dirt': 'minecraft:rooted_dirt'
    };
    const told = new Set();
    const tell = (p, k, t) => { if (told.has(p.id + k)) return; told.add(p.id + k); say(p, '§d[MC HUB]§r ' + t); };
    const itemsAt = (d, l) => safe(() => d.getEntities({ type: 'minecraft:item', location: l, maxDistance: 1.6 }), []);
    const stackOf = e => safe(() => e.getComponent('minecraft:item').itemStack);
    const kill = e => { try { e.remove(); } catch (x) { try { e.kill(); } catch (y) { } } };
    // дерево целиком (топор)
    function fell(p, d, L, id) {
      const q = [[L.x, L.y, L.z]], seen = new Set([L.x + ',' + L.y + ',' + L.z]); let n = 0;
      while (q.length && n < 64) {
        const [x, y, z] = q.shift();
        for (let a = -1; a <= 1; a++) for (let b = 0; b <= 1; b++) for (let c = -1; c <= 1; c++) {
          const X = x + a, Y = y + b, Z = z + c, k = X + ',' + Y + ',' + Z; if (seen.has(k)) continue; seen.add(k);
          const bl = blockAt(d, X, Y, Z); if (!bl || bl.typeId !== id) continue;
          try { bl.setType('minecraft:air'); } catch (e) { continue; }
          n++; q.push([X, Y, Z]); if (n >= 64) break;
        }
      }
      if (n) { drop(d, { x: L.x + 0.5, y: L.y + 0.5, z: L.z + 0.5 }, id, n); snd(p, 'dig.wood', 0.8); wear(p, Math.ceil(n / 2)); }
    }
    // 3×3 мягкой земли (лопата)
    function dig3(p, d, L) {
      const pitch = safe(() => p.getRotation().x, 0), yaw = safe(() => p.getRotation().y, 0) * Math.PI / 180;
      const flat = Math.abs(pitch) > 45, alongX = Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw));
      const out = {}; let n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const X = L.x + (flat ? a : alongX ? 0 : a), Y = L.y + (flat ? 0 : b), Z = L.z + (flat ? b : alongX ? a : 0);
        const bl = blockAt(d, X, Y, Z); if (!bl) continue; const dr = SOFT[bl.typeId]; if (!dr) continue;
        try { bl.setType('minecraft:air'); } catch (e) { continue; }
        const [it, c] = Array.isArray(dr) ? dr : [dr, 1]; out[it] = (out[it] || 0) + c; n++;
      }
      for (const it in out) drop(d, { x: L.x + 0.5, y: L.y + 0.5, z: L.z + 0.5 }, it, out[it]);
      if (n) wear(p, n);
    }
    try {
      world.afterEvents.playerBreakBlock.subscribe(ev => {
        const p = ev.player, b = ev.block, d = b.dimension, L = b.location;
        const id = safe(() => ev.brokenBlockPermutation.type.id, '');
        const tool = ev.itemStackBeforeBreak || held(p), tid = (tool && tool.typeId) || '';
        const c = { x: L.x + 0.5, y: L.y + 0.4, z: L.z + 0.5 }, cre = creative(p);
        if (ORE[id]) {
          const k = ORE[id];
          if (cre) return;
          if (!GOODPICK.test(tid)) { bar(p, '§eСамоцветы копают железной киркой или лучше'); snd(p, 'note.bass', 0.6); return; }
          if (ench(tool, 'silk_touch')) drop(d, c, id, 1);
          else {
            let n = 1 + Math.floor(Math.random() * (ench(tool, 'fortune') + 1));
            if (tid === P + 'amethyst_pickaxe') n *= 2;
            drop(d, c, P + k, n); xp(d, c, 3 + Math.floor(Math.random() * 3)); ptc(d, 'mchub:sparkle', c);
          }
          tell(p, 'ore' + k, 'Ты нашёл ' + NAME[k] + '! Из 3 камней — кирка, из 8 — нагрудник, из 9 — блок. ' + ({ ruby: 'Рубиновые вещи — огонь: меч поджигает, кирка сразу плавит руду, полная броня спасает от огня и лавы.', sapphire: 'Сапфировые вещи — лёд и вода: меч замораживает, кирка копает очень быстро, полная броня — дыхание под водой и скорость.', amethyst: 'Аметистовые вещи — магия: меч лечит тебя, кирка даёт двойную добычу, полная броня — высокий прыжок и ночное зрение.' })[k]);
        } else if (CRY[id] && !cre) { drop(d, c, P + CRY[id], 2 + (tid === P + 'amethyst_pickaxe' ? 2 : 0)); ptc(d, 'mchub:sparkle', c); }
        if (tid.indexOf(P) !== 0 || cre) return;
        const m = tid.match(/^mchub:(ruby|sapphire|amethyst)_(pickaxe|axe|shovel|sword)$/); if (!m) return;
        const sneak = !!p.isSneaking;
        if (m[2] === 'axe' && LOG.test(id) && !sneak) { fell(p, d, L, id); }
        else if (m[2] === 'shovel' && SOFT[id] && !sneak) { dig3(p, d, L); }
        if (m[2] === 'pickaxe' && !ORE[id] && !CRY[id]) {
          const kind = m[1];
          system.runTimeout(() => {
            let items = itemsAt(d, c);
            if (!items.length && VDROP[id]) { const r = VDROP[id], [it, n] = Array.isArray(r) ? r : [r, 1]; drop(d, c, it, n); items = itemsAt(d, c); } // если игра не дала добычу — даём сами
            for (const e of items) {
              const s = stackOf(e); if (!s) continue;
              if (kind === 'ruby' && MELT[s.typeId]) { const n = s.amount; kill(e); drop(d, c, MELT[s.typeId], n); ptc(d, 'mchub:ember', c); }
              else if (kind === 'amethyst' && LUCKY.test(s.typeId)) { drop(d, c, s.typeId, s.amount); ptc(d, 'mchub:sparkle', c); }
            }
          }, 1);
        }
        wear(p, 1);
      });
    } catch (e) { }
    // ----- мечи с силами -----
    try {
      world.afterEvents.entityHitEntity.subscribe(ev => {
        const p = ev.damagingEntity, t = ev.hitEntity; if (!p || p.typeId !== 'minecraft:player' || !t) return;
        const it = held(p), id = (it && it.typeId) || ''; if (id.indexOf(P) !== 0) return;
        const l = safe(() => t.location); if (!l) return;
        const at = { x: l.x, y: l.y + 1, z: l.z };
        if (id === P + 'ruby_sword') { safe(() => t.setOnFire(4, true)); ptc(t.dimension, 'mchub:ember', at); }
        else if (id === P + 'sapphire_sword') { fx(t, 'slowness', 70, 3); fx(t, 'weakness', 70, 0); ptc(t.dimension, 'minecraft:snowflake_particle', at); }
        else if (id === P + 'amethyst_sword') { const h = safe(() => p.getComponent('minecraft:health')); if (h) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + 2))); ptc(p.dimension, 'mchub:sparkle', { x: p.location.x, y: p.location.y + 1.2, z: p.location.z }); }
        if (/_sword$/.test(id)) wear(p, 1); else if (/_(axe|pickaxe|shovel)$/.test(id)) wear(p, 2);
      });
    } catch (e) { }
    // ----- броня, кирка в руке и блоки под ногами -----
    const SETS = {
      ruby: [['fire_resistance', 0]], sapphire: [['water_breathing', 0], ['speed', 0]], amethyst: [['jump_boost', 1], ['night_vision', 0]]
    };
    const SETMSG = { ruby: 'Полная рубиновая броня: огонь и лава не страшны', sapphire: 'Полная сапфировая броня: дышишь под водой и бегаешь быстрее', amethyst: 'Полная аметистовая броня: высокий прыжок и ночное зрение' };
    const worn = new Set();
    system.runInterval(() => {
      for (const p of players()) {
        const eq = eqOf(p); if (!eq) continue;
        const ids = ['Head', 'Chest', 'Legs', 'Feet'].map(s => { const i = safe(() => eq.getEquipment(s)); return (i && i.typeId) || ''; });
        for (const k of KINDS) {
          const full = ids.every(i => i.indexOf(P + k + '_') === 0), key = p.id + k;
          if (full) { for (const [e, a] of SETS[k]) fx(p, e, e === 'night_vision' ? 420 : 60, a); if (!worn.has(key)) { worn.add(key); bar(p, '§d' + SETMSG[k]); } }
          else worn.delete(key);
        }
        const h = held(p); if (h && h.typeId === P + 'sapphire_pickaxe') fx(p, 'haste', 50, 1);
        const u = blockAt(p.dimension, p.location.x, p.location.y - 0.6, p.location.z), uid = u && u.typeId;
        if (uid === P + 'ruby_block') fx(p, 'strength', 50, 1);
        else if (uid === P + 'sapphire_block') fx(p, 'speed', 50, 1);
        else if (uid === P + 'amethyst_block') { fx(p, 'jump_boost', 50, 2); fx(p, 'regeneration', 50, 0); }
      }
    }, 20);
  }
  const engine = () => ({ id: 'ores:engine', script: body(ORES), particles: ['mchub:sparkle', 'mchub:ember'], bp: { 'loot_tables/mchub_empty.json': J({ pools: [] }) }, rp: { 'models/blocks/mchub_o_crystal.geo.json': J(crystalGeo()), 'models/blocks/mchub_o_shapes.geo.json': J(shapeGeo()) } });
  OR.engine = engine;
  OR.gemPart = gemPart;

  const HELLO = 'Новые руды: рубины, сапфиры и аметисты появляются под землёй вокруг тебя. Копай железной киркой или лучше. Светящиеся кристаллы в пещерах показывают, где руда. Всё есть в творческом инвентаре — поиск «Рубин», «Сапфир», «Аметист».';
  const HOW = 'Где найти: руда сама появляется под землёй рядом с тобой — и в новом мире, и в старом. Рубины — ниже высоты 24, сапфиры — ниже 0, аметисты — ниже −16 (в глубинном сланце). В пещерах растут светящиеся кристаллы — под ними всегда руда того же цвета. Копать железной, алмазной или незеритовой киркой. В творческом режиме всё лежит в инвентаре: руда и кристаллы — «Природа», блоки — «Конструкции», броня — «Снаряжение» в группах «Шлемы», «Нагрудники», «Поножи», «Ботинки» (нажми «+» — она сразу после незеритовой), инструменты — там же в группах «Мечи», «Кирки», «Топоры», «Лопаты»; или поиск «Рубин», «Сапфир», «Аметист». Крафт на верстаке как у алмазных вещей: кирка — 3 камня и 2 палки, меч — 2 камня и палка, топор — 3 камня и 2 палки, лопата — камень и 2 палки, шлем — 5, нагрудник — 8, поножи — 7, ботинки — 4 камня; блок — 9 камней; кристалл-лампа — 2 камня и светопыль. Руду, добытую шёлковым касанием, можно переплавить в печи. Силы: рубин — огонь (меч поджигает, кирка сразу плавит железо, золото и медь в слитки, полная броня — огонь и лава не страшны), сапфир — лёд и вода (меч замораживает, кирка копает очень быстро, полная броня — дыхание под водой и скорость), аметист — магия (меч лечит тебя при ударе, кирка — двойная добыча, полная броня — высокий прыжок и ночное зрение). Любой топор из самоцветов рубит дерево целиком, лопата копает 3×3 (присядь — по одному блоку). Встань на блок рубина — сила, сапфира — скорость, аметиста — прыжок и лечение.';
  AD.ext = AD.ext || {};
  // «что делает» — для раздела «Инвентарь» в приложении
  const INFO = {};
  const POW = { ruby: { sword: 'поджигает врагов', pickaxe: 'сразу плавит железо, золото и медь в слитки', armor: 'в полном комплекте огонь и лава не страшны', block: 'сила' }, sapphire: { sword: 'замораживает врагов', pickaxe: 'копает очень быстро', armor: 'в полном комплекте — дыхание под водой и скорость', block: 'скорость' }, amethyst: { sword: 'лечит тебя при каждом ударе', pickaxe: 'двойная добыча', armor: 'в полном комплекте — высокий прыжок и ночное зрение', block: 'прыжок и лечение' } };
  for (const k of KINDS) {
    const g = GEMS[k].name.toLowerCase(), P = POW[k];
    INFO['mchub:' + k + '_ore'] = 'Сама появляется под землёй рядом с тобой. Из неё торчат кристаллы. Копай железной киркой или лучше — выпадет ' + g + '.';
    INFO['mchub:deepslate_' + k + '_ore'] = 'Глубинная руда — глубоко под землёй, в глубинном сланце. Выпадает ' + g + '.';
    INFO['mchub:' + k + '_block'] = 'Огранённый блок из 9 камней. Встань на него — получишь силу: ' + P.block + '.';
    INFO['mchub:' + k + '_crystal'] = 'Светящийся кристалл. Растёт в пещерах — под ним всегда руда того же цвета. Можно поставить как лампу.';
    INFO['mchub:' + k] = 'Самоцвет. Из него делают инструменты, броню и блоки.';
    INFO['mchub:' + k + '_sword'] = 'Меч сильнее алмазного: ' + P.sword + '.';
    INFO['mchub:' + k + '_pickaxe'] = 'Кирка: ' + P.pickaxe + '.';
    INFO['mchub:' + k + '_axe'] = 'Топор рубит дерево целиком (присядь — по одному бревну).';
    INFO['mchub:' + k + '_shovel'] = 'Лопата копает сразу 3×3 (присядь — по одному блоку).';
    for (const a of ['helmet', 'chest', 'legs', 'boots', 'chestplate', 'leggings']) INFO['mchub:' + k + '_' + a] = 'Броня крепче алмазной. Сила ' + ({ ruby: 'рубина', sapphire: 'сапфира', amethyst: 'аметиста' })[k] + ': ' + P.armor + '.';
  }
  AD.ext['m-ores'] = { parts: () => [engine()].concat(KINDS.map(gemPart)).map(p => Object.assign(p, { hello: HELLO })), how: HOW, info: INFO };
  OR.hello = HELLO;
})();
