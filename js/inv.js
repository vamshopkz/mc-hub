'use strict';
// «Инвентарь» в карточке мода: все новые блоки, предметы и яйца берутся прямо из настоящего пака
// (то же, что окажется в Minecraft), рисуются в 3D по геометрии пака, с названием, «что делает» и рецептом.
(function () {
  const INV = MC.inv = {};
  const R = MC.r3d;
  const E = MC.esc;

  // ---------- обычные предметы Minecraft: русское название, вид картинки, цвет ----------
  const V = {
    iron_ingot: ['Железный слиток', 'ingot', '#dcdcdc'], gold_ingot: ['Золотой слиток', 'ingot', '#f6cf3a'], copper_ingot: ['Медный слиток', 'ingot', '#e07a45'], netherite_ingot: ['Незеритовый слиток', 'ingot', '#4a3f45'],
    gold_nugget: ['Золотой самородок', 'nugget', '#f6cf3a'], iron_nugget: ['Железный самородок', 'nugget', '#dcdcdc'],
    diamond: ['Алмаз', 'gem', '#5de8e0'], emerald: ['Изумруд', 'gem', '#2ad05a'], lapis_lazuli: ['Лазурит', 'gem', '#2a52d8'], quartz: ['Кварц', 'gem', '#eeeae0'], amethyst_shard: ['Осколок аметиста', 'gem', '#a77ae8'], prismarine_crystals: ['Кристаллы призмарина', 'gem', '#a8e0d0'],
    redstone: ['Редстоун', 'dust', '#d81818'], glowstone_dust: ['Светокаменная пыль', 'dust', '#ffd24a'], sugar: ['Сахар', 'dust', '#f4f4f4'], gunpowder: ['Порох', 'dust', '#6a6a6a'], blaze_powder: ['Огненный порошок', 'dust', '#ffa020'], bone_meal: ['Костная мука', 'dust', '#f0f0e6'],
    stick: ['Палка', 'stick', '#8a5a2a'], blaze_rod: ['Огненный стержень', 'stick', '#ffb020'], bone: ['Кость', 'stick', '#ecead8'], feather: ['Перо', 'stick', '#fafafa'], trident: ['Трезубец', 'stick', '#4ab0a0'], end_rod: ['Стержень Края', 'stick', '#f4f0f8'],
    string: ['Нить', 'string', '#f0f0f0'],
    coal: ['Уголь', 'lump', '#2e2e2e'], charcoal: ['Древесный уголь', 'lump', '#3e3428'], flint: ['Кремень', 'lump', '#4a4a4a'], raw_iron: ['Сырое железо', 'lump', '#d8b090'], raw_gold: ['Сырое золото', 'lump', '#f0c040'], raw_copper: ['Сырая медь', 'lump', '#d07040'], netherite_scrap: ['Незеритовый лом', 'lump', '#5a4038'],
    clay_ball: ['Комок глины', 'ball', '#a4abb8'], slime_ball: ['Слизь', 'ball', '#7ad060'], snowball: ['Снежок', 'ball', '#fafafa'], ender_pearl: ['Жемчуг Края', 'ball', '#1f8a7a'], ender_eye: ['Око Края', 'ball', '#3aa070'], heart_of_the_sea: ['Сердце моря', 'ball', '#2a6ad8'], nautilus_shell: ['Раковина наутилуса', 'ball', '#e8d8c0'], glow_ink_sac: ['Светящийся мешок чернил', 'ball', '#3ae0c0'], ink_sac: ['Мешок чернил', 'ball', '#2a2a3a'], magma_cream: ['Магмовый крем', 'ball', '#e07020'], honeycomb: ['Пчелиные соты', 'ball', '#f0a020'], fire_charge: ['Огненный шар', 'ball', '#d04010'], firework_rocket: ['Фейерверк', 'ball', '#d04040'],
    egg: ['Яйцо', 'egg', '#f0e2c4'],
    leather: ['Кожа', 'sheet', '#a05a2a'], paper: ['Бумага', 'sheet', '#f2f2f2'], book: ['Книга', 'sheet', '#8a4a2a'], map: ['Карта', 'sheet', '#e8dcb0'], compass: ['Компас', 'ball', '#c8c8c8'], clock: ['Часы', 'ball', '#f0c040'], name_tag: ['Бирка', 'sheet', '#e8dcb0'], music_disc_cat: ['Пластинка', 'ball', '#2a2a2a'],
    kelp: ['Ламинария', 'plant', '#3a8a2a'], dried_kelp: ['Сушёная ламинария', 'plant', '#3a4a2a'], wheat: ['Пшеница', 'plant', '#d8c050'], wheat_seeds: ['Семена', 'dust', '#5aa040'], sugar_cane: ['Сахарный тростник', 'plant', '#8ad050'], vine: ['Лианы', 'plant', '#2a7a20'], bamboo: ['Бамбук', 'stick', '#7ac040'], cactus: ['Кактус', 'plant', '#2a8a3a'], seagrass: ['Морская трава', 'plant', '#2a9a4a'],
    cod: ['Сырая треска', 'fish', '#b8a888'], salmon: ['Сырой лосось', 'fish', '#c25a48'], cooked_cod: ['Жареная треска', 'fish', '#c89a5a'], cooked_salmon: ['Жареный лосось', 'fish', '#d0784a'], tropical_fish: ['Тропическая рыба', 'fish', '#f08020'],
    beef: ['Сырая говядина', 'sheet', '#d04a3a'], cooked_beef: ['Стейк', 'sheet', '#8a4a2a'], porkchop: ['Сырая свинина', 'sheet', '#f08a8a'], chicken: ['Сырая курица', 'sheet', '#f0c0a0'], bread: ['Хлеб', 'sheet', '#c8902a'], apple: ['Яблоко', 'ball', '#e02a2a'], carrot: ['Морковь', 'stick', '#f08a1a'], potato: ['Картофель', 'ball', '#d8b060'], melon_slice: ['Ломтик арбуза', 'ball', '#e0402a'],
    torch: ['Факел', 'torch', '#8a5a2a'], redstone_torch: ['Редстоун-факел', 'torch', '#d81818'], soul_torch: ['Факел душ', 'torch', '#3ab0d0'], lantern: ['Фонарь', 'ball', '#f0b040'], water_bucket: ['Ведро воды', 'ball', '#3a6ae0'], glass_bottle: ['Стеклянная бутылка', 'ball', '#c8e0f0'], bucket: ['Ведро', 'ball', '#c8c8c8'], iron_axe: ['Железный топор', 'stick', '#dcdcdc'], iron_pickaxe: ['Железная кирка', 'stick', '#dcdcdc']
  };
  const DYE = { white: 'Белый', orange: 'Оранжевый', magenta: 'Пурпурный', light_blue: 'Голубой', yellow: 'Жёлтый', lime: 'Лаймовый', pink: 'Розовый', gray: 'Серый', light_gray: 'Светло-серый', cyan: 'Бирюзовый', purple: 'Фиолетовый', blue: 'Синий', brown: 'Коричневый', green: 'Зелёный', red: 'Красный', black: 'Чёрный' };
  const DYEC = { white: '#f0f0f0', orange: '#f07a1a', magenta: '#c04ac0', light_blue: '#4ab0f0', yellow: '#f8d030', lime: '#80d020', pink: '#f08ab0', gray: '#4a4a4a', light_gray: '#9a9a9a', cyan: '#18a0a8', purple: '#8a30c0', blue: '#2a3ac0', brown: '#7a4a2a', green: '#4a7a1a', red: '#c02a2a', black: '#1a1a1a' };
  for (const k in DYE) V[k + '_dye'] = [DYE[k] + ' краситель', 'dye', DYEC[k]];
  // блоки — картинка из своих текстур (tex.js), если она есть
  const VB = {
    glass: 'Стекло', red_wool: 'Красная шерсть', flower_pot: 'Цветочный горшок', glass_bottle: 'Стеклянная бутылка', oak_log: 'Дубовое бревно', quartz_block: 'Кварцевый блок', spruce_planks: 'Еловые доски', birch_planks: 'Берёзовые доски', stone: 'Камень', cobblestone: 'Булыжник', chest: 'Сундук', sand: 'Песок', red_sand: 'Красный песок', gravel: 'Гравий', dirt: 'Земля', planks: 'Доски', oak_planks: 'Дубовые доски', obsidian: 'Обсидиан', iron_block: 'Железный блок', gold_block: 'Золотой блок', diamond_block: 'Алмазный блок',
    glowstone: 'Светокамень', furnace: 'Печь', tnt: 'ТНТ', wool: 'Шерсть', white_wool: 'Белая шерсть', log: 'Бревно', oak_log: 'Дубовое бревно', leaves: 'Листва', clay: 'Глина', ice: 'Лёд', snow: 'Снег', hopper: 'Воронка', piston: 'Поршень', observer: 'Наблюдатель', lever: 'Рычаг', redstone_lamp: 'Редстоун-лампа',
    deepslate: 'Глубинный сланец', cobbled_deepslate: 'Глубинный булыжник', netherrack: 'Незерак', end_stone: 'Камень Края', sandstone: 'Песчаник', bricks: 'Кирпичи', brick: 'Кирпич', slime: 'Блок слизи', honey_block: 'Блок мёда', sponge: 'Губка', magenta_glazed_terracotta: 'Пурпурная глазурованная керамика', iron_bars: 'Железная решётка', glass_pane: 'Стеклянная панель', crafting_table: 'Верстак', bookshelf: 'Книжная полка', pumpkin: 'Тыква', hay_block: 'Сноп сена', smooth_stone: 'Гладкий камень', amethyst_block: 'Аметистовый блок', copper_block: 'Медный блок', prismarine: 'Призмарин', sea_lantern: 'Морской фонарь', coral_block: 'Коралловый блок'
  };
  const VBTEX = { red_wool: 'c:#b02e26', flower_pot: 'c:#8a4a2a', quartz_block: 'c:#ece6dc', spruce_planks: 'c:#7a5a3a', birch_planks: 'c:#d8c890', oak_planks: 'planks', oak_log: 'log', white_wool: 'wool', hay_block: 'hay', honey_block: 'honey', crafting_table: 'planks', magenta_glazed_terracotta: 'c:#c04ac0', iron_block: 'c:#dcdcdc', gold_block: 'c:#f6cf3a', diamond_block: 'c:#5de8e0', copper_block: 'c:#e07a45', amethyst_block: 'c:#a77ae8', prismarine: 'c:#5aa898', sea_lantern: 'c:#d8f0e8', coral_block: 'c:#e04a8a', redstone_lamp: 'c:#a05a2a', iron_bars: 'c:#9a9a9a', glass_pane: 'glass', bricks: 'c:#a04a3a', brick: 'c:#a04a3a', end_stone: 'c:#e8e8b0', netherrack: 'c:#8a2a2a', deepslate: 'c:#4a4a50', cobbled_deepslate: 'c:#3a3a40', smooth_stone: 'stone', observer: 'c:#5a5a5a', piston: 'c:#9a8a6a', hopper: 'c:#4a4a4a', sponge: 'c:#d8d050', lever: 'c:#8a5a2a', snow: 'snow', sandstone: 'c:#e0d090' };
  const vanName = id => { const k = id.replace(/^minecraft:/, ''); return (V[k] && V[k][0]) || VB[k] || k.replace(/_/g, ' '); };

  // маски 16×16 для картинок обычных предметов: o — контур, c — тень, b — цвет, a — свет, w — блик
  const MASK = {
    ingot: ['', '', '', '', '........oooo', '......ooaaaao', '....ooaaaaabbo', '..ooaaaaabbbbco', '.oabbaabbbbbcco', '.obbbbbbbbbccco', '.ocbbbbbbbccoo', '..occcbbbccoo', '...ooocccoo', '......ooo'],
    nugget: ['', '', '', '', '', '......oooo', '.....oaaabo', '....oawabbbo', '....oaaabbco', '.....obbbcco', '......occco', '.......ooo'],
    gem: ['', '', '', '....oooooooo', '...oaawabaabo', '..oaawaabaabbo', '..oooooooooooo', '...oabbbbbbco', '....obbbbbco', '.....obbbco', '......obco', '.......oo'],
    dust: ['', '', '', '', '........a', '....b.......a', '..a....ab', '......bbab...b', '...b.babbbb', '.....bbbbbbc..a', '..a.bbbabbbcc', '...bbbbbbbbbcb', '..cbbcbbbcbbccc'],
    stick: ['', '...........oo', '..........oaco', '.........oaco', '........oaco', '.......oaco', '......oaco', '.....oaco', '....oaco', '...oaco', '..oaco', '..oco', '...o'],
    string: ['', '..........ab', '.........b..a', '........a....b', '.......b', '......a', '.....b', '....ab', '...b..a', '..a....b', '........ab', '..........bab'],
    lump: ['', '', '', '.....oooo', '....oaabboo', '...oaabbbbbo', '..oaabbcbbbco', '..obbbbbbbcco', '..obbcbbbbcco', '...obbbbbccco', '....occcccco', '.....oooooo'],
    ball: ['', '', '', '......oooo', '....ooaaabboo', '...oaawabbbbo', '...oaaabbbbbco', '..oaabbbbbbbco', '..obbbbbbbbcco', '...obbbbbbccco', '...obbbbbccco', '....oocccccoo', '......oooo'],
    egg: ['', '.......oo', '......oaao', '.....oaaabo', '....oawaabbo', '....oaaabbbo', '...oaabbbbbbo', '...oabbbbbbco', '...obbbbbbbco', '...obbbbbbcco', '....obbbbcco', '.....occcco', '......oooo'],
    fish: ['', '', '', '', '.......ooo', '.....ooaaaoo', '.o..oaaaaaabo', '.oooaawabbbbbo', '.obbbabbbbbobo', '.oooobbbbbbbbo', '.o..occcccccco', '.....oocccoo', '.......ooo'],
    plant: ['', '........o', '.......oao', '......oabo..o', '......oabo.oao', '..o...obco.obo', '.oao..oabooabo', '.oabo..obboaco', '..obo..oabocbo', '..oaboobbcoco', '...oaboabbcbo', '....obbabbco', '.....obbbco', '......obco', '......occo', '.......oo'],
    sheet: ['', '', '..oooooooooo', '..oaaaaaaaabo', '..oabbbbbbbbo', '..oabbbbbbbbo', '..oabbbbbbbbo', '..oabbbbbbbbo', '..oabbbbbbbbo', '..oabbbbbbbco', '..obbbbbbbcco', '..occcccccco', '..oooooooooo'],
    torch: ['', '', '.......oo', '......oyyo', '......oyyo', '.......oo', '.......ab', '.......ab', '.......ab', '.......ab', '.......ac', '.......ac', '.......ac', '.......cc'],
    dye: ['', '', '', '.......oo', '......owao', '.....oaabbo', '....oaabbbbo', '....obbbbbbo', '...obbbbbbbco', '...obbbbbbcco', '....obbbbcco', '.....oocccoo', '.......ooo']
  };
  const iconCache = new Map();
  function maskIcon(kind, col) {
    const key = kind + col; if (iconCache.has(key)) return iconCache.get(key);
    const c = MC.canvas(16, 16), x = c.getContext('2d'), m = MASK[kind] || MASK.lump;
    const pal = { o: MC.shade(col, -0.62), c: MC.shade(col, -0.32), b: col, a: MC.shade(col, 0.35), w: '#ffffff', y: '#ffd040' };
    m.forEach((row, y) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y + 1, 1, 1); } } });
    iconCache.set(key, c); return c;
  }
  // яйцо призыва: основной цвет и пятнышки
  function eggIcon(base, spots) {
    const key = 'egg' + base + spots; if (iconCache.has(key)) return iconCache.get(key);
    const c = MC.canvas(16, 16), x = c.getContext('2d'); x.drawImage(maskIcon('egg', base), 0, 0);
    x.fillStyle = spots; for (const [a, b, w] of [[6, 4, 2], [9, 7, 2], [5, 9, 2], [9, 11, 1], [7, 12, 1], [5, 6, 1]]) x.fillRect(a, b, w, w);
    iconCache.set(key, c); return c;
  }
  // кубик из текстуры (для блоков-ингредиентов)
  function cubeIcon(tex, px) {
    const key = 'cube' + tex + px; if (iconCache.has(key)) return iconCache.get(key);
    const c = MC.canvas(px, px), sc = R.scene(); sc.box(0, 0, 0, 1, 1, 1, tex.startsWith('c:') ? { tex } : tex);
    sc.render(c.getContext('2d'), px, px, { pad: px * 0.1 }); iconCache.set(key, c); return c;
  }
  function vanIcon(id, px) {
    const k = id.replace(/^minecraft:/, '');
    if (V[k]) return maskIcon(V[k][1], V[k][2]);
    const t = VBTEX[k] || (MC.tex.has(k) ? k : null);
    if (t || VB[k]) return cubeIcon(t || 'c:#9a9a9a', px);
    return maskIcon('lump', '#9a9a9a');
  }

  // ---------- разбор пака ----------
  const parseJ = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };
  const imgCache = new WeakMap();
  async function pngCanvas(bytes) {
    if (!bytes) return null;
    if (bytes.getContext) return bytes;
    if (imgCache.has(bytes)) return imgCache.get(bytes);
    const p = (async () => {
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const c = MC.canvas(bmp.width, bmp.height); c.getContext('2d').drawImage(bmp, 0, 0); return c;
    })();
    imgCache.set(bytes, p); return p;
  }
  const subCache = new Map();
  function sub(tex, u, v, w, h) {
    // кусок текстуры (с отражением, если размер отрицательный)
    const fx = w < 0, fy = h < 0; if (fx) { u += w; w = -w; } if (fy) { v += h; h = -h; }
    if (!fx && !fy) return { img: tex, sx: u, sy: v, sw: Math.max(0.01, w), sh: Math.max(0.01, h) };
    const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h)), c = MC.canvas(W, H), x = c.getContext('2d');
    x.translate(fx ? W : 0, fy ? H : 0); x.scale(fx ? -1 : 1, fy ? -1 : 1); x.drawImage(tex, u, v, w, h, 0, 0, W, H);
    return { img: c, sx: 0, sy: 0, sw: W, sh: H };
  }
  const FACE_OF = { pz: 'south', nz: 'north', px: 'east', nx: 'west', py: 'up', ny: 'down' };
  const D2R = Math.PI / 180;
  const rotAbout = (p, r) => R.about(p[0], p[1], p[2], R.mul(R.RZ((r[2] || 0) * D2R), R.RY((r[1] || 0) * D2R), R.RX((r[0] || 0) * D2R)));
  // геометрия Bedrock → список коробок для render3d (единицы — пиксели, потом ×1/16)
  function geoBoxes(desc, texFor) {
    const bones = {}, out = []; for (const b of desc.bones || []) bones[b.name] = b;
    const memoM = {};
    const boneM = n => {
      if (memoM[n]) return memoM[n];
      const b = bones[n]; if (!b) return R.I;
      let m = b.rotation ? rotAbout(b.pivot || [0, 0, 0], b.rotation) : R.I;
      if (b.parent && bones[b.parent] && b.parent !== n) m = R.mul(boneM(b.parent), m);
      return (memoM[n] = m);
    };
    for (const b of desc.bones || []) {
      const M = boneM(b.name);
      for (const cu of b.cubes || []) {
        const inf = cu.inflate || 0, o = cu.origin || [0, 0, 0], s = cu.size || [0, 0, 0];
        const w = s[0] + 2 * inf, h = s[1] + 2 * inf, d = s[2] + 2 * inf;
        const pre = R.mul(M, cu.rotation ? rotAbout(cu.pivot || [o[0] + s[0] / 2, o[1] + s[1] / 2, o[2] + s[2] / 2], cu.rotation) : R.I, R.T(o[0] - inf, o[1] - inf, o[2] - inf));
        const mat = {};
        if (Array.isArray(cu.uv)) {
          const [u, v] = cu.uv, [W, H, Dd] = s.map(x => Math.max(0, Math.floor(x))), mir = !!(cu.mirror || b.mirror);
          const F = { up: [u + Dd, v, W, Dd], down: [u + Dd + W, v, W, Dd], north: [u + Dd, v + Dd, W, H], south: [u + 2 * Dd + W, v + Dd, W, H], east: [u, v + Dd, Dd, H], west: [u + Dd + W, v + Dd, Dd, H] };
          for (const f in FACE_OF) { const q = F[FACE_OF[f]], t = texFor(); if (t && q[2] && q[3]) mat[f] = sub(t, q[0], q[1], mir ? -q[2] : q[2], q[3]); }
        } else if (cu.uv) {
          for (const f in FACE_OF) {
            const q = cu.uv[FACE_OF[f]]; if (!q) continue;
            const t = texFor(q.material_instance); if (!t) continue;
            const us = q.uv_size || [w, h];
            mat[f] = sub(t, q.uv[0], q.uv[1], us[0], us[1]);
          }
        }
        out.push({ x: 0, y: 0, z: 0, w, h, d, mat, pre });
      }
    }
    return out;
  }
  // текстура: имя из terrain/item_texture → картинка из пака (или своя из tex.js)
  async function texByName(P, name, atlas) {
    if (!name) return null;
    const ent = (atlas === 'items' ? P.itex : P.terrain)[name];
    let path = ent && ent.textures; if (Array.isArray(path)) path = path[0]; if (path && typeof path === 'object') path = path.path;
    if (path && P.rp[path + '.png']) return pngCanvas(P.rp[path + '.png']);
    if (MC.tex.has(name)) return MC.tex.get(name);
    return null;
  }

  function collectParts(item) {
    const parts = MC.addons.parts(item) || [];
    const P = { bp: {}, rp: {}, terrain: {}, itex: {}, blocks: {}, lang: {}, ext: MC.addons.ext[item.id] };
    for (const p of parts) {
      Object.assign(P.bp, p.bp || {}); Object.assign(P.rp, p.rp || {}); Object.assign(P.terrain, p.terrain || {}); Object.assign(P.itex, p.itex || {}); Object.assign(P.blocks, p.blocks || {});
      for (const l of p.lang || []) { const i = l.indexOf('='); if (i > 0) P.lang[l.slice(0, i)] = l.slice(i + 1); }
    }
    return P;
  }

  const CAT = { construction: 'Конструкции', equipment: 'Снаряжение', items: 'Предметы', nature: 'Природа' };
  // группы в творческом инвентаре (раскрываются «+»): наши вещи идут после незеритовых
  const GROUPS = { helmet: ['Шлемы', 'незеритового шлема'], chestplate: ['Нагрудники', 'незеритового нагрудника'], leggings: ['Поножи', 'незеритовых поножей'], boots: ['Ботинки', 'незеритовых ботинок'], sword: ['Мечи', 'незеритового меча'], axe: ['Топоры', 'незеритового топора'], pickaxe: ['Кирки', 'незеритовой кирки'], shovel: ['Лопаты', 'незеритовой лопаты'], hoe: ['Мотыги', 'незеритовой мотыги'] };
  const GORDER = Object.keys(GROUPS);
  const CAT_ORDER = ['construction', 'equipment', 'items', 'nature'];

  // список всего, что мод добавляет в инвентарь
  const memo = new Map();
  INV.collect = async function (item) {
    const key = item.id + '|' + (item.ver || '');
    if (memo.has(key)) return memo.get(key);
    const pr = (async () => {
      const P = collectParts(item), list = [], byId = {};
      const geos = {};
      for (const f in P.rp) if (/^models\/(blocks|entity)\/.+\.geo\.json$/.test(f)) { const g = parseJ(P.rp[f]); for (const d of (g && g['minecraft:geometry']) || []) geos[d.description.identifier] = d; }
      const info = (P.ext && P.ext.info) || {};
      // блоки
      for (const f in P.bp) {
        if (!/^blocks\//.test(f)) continue;
        const j = parseJ(P.bp[f]); const B = j && j['minecraft:block']; if (!B) continue;
        const id = B.description.identifier, cat = (B.description.menu_category || {}).category || 'none';
        if (cat === 'none') continue;
        const c = B.components || {};
        const e = { id, kind: 'block', cat, name: P.lang['tile.' + id + '.name'] || id, info: info[id] || '', comps: c };
        e.draw = async (cv, big) => drawBlock(P, e, geos, cv, big);
        list.push(e); byId[id] = e;
      }
      // предметы
      for (const f in P.bp) {
        if (!/^items\//.test(f)) continue;
        const j = parseJ(P.bp[f]); const I = j && j['minecraft:item']; if (!I) continue;
        const id = I.description.identifier, cat = (I.description.menu_category || {}).category || 'items';
        if (cat === 'none') continue;
        const c = I.components || {}, dn = c['minecraft:display_name'];
        let icon = c['minecraft:icon']; if (icon && typeof icon === 'object') icon = icon.textures ? icon.textures.default : icon.texture;
        const grp = String((I.description.menu_category || {}).group || '').replace(/^minecraft:/, '').replace('itemGroup.name.', '');
        const e = { id, kind: 'item', cat, group: GROUPS[grp] ? grp : '', name: (dn && dn.value && !/^item\./.test(dn.value) ? dn.value : P.lang['item.' + id + '.name'] || P.lang[dn && dn.value] || id), info: info[id] || '', icon };
        e.draw = async (cv) => { const t = await texByName(P, icon, 'items'); drawFlat(cv, t); };
        list.push(e); byId[id] = e;
      }
      // яйца призыва
      for (const f in P.rp) {
        if (!/^entity\/.+\.json$/.test(f)) continue;
        const j = parseJ(P.rp[f]); const C = j && j['minecraft:client_entity']; if (!C) continue;
        const d = C.description, egg = d.spawn_egg; if (!egg) continue;
        const bpE = Object.keys(P.bp).map(k => /^entities\//.test(k) ? parseJ(P.bp[k]) : null).find(x => x && x['minecraft:entity'] && x['minecraft:entity'].description.identifier === d.identifier);
        if (bpE && bpE['minecraft:entity'].description.is_spawnable === false) continue;
        const id = d.identifier + '_spawn_egg';
        const e = { id, kind: 'egg', cat: 'nature', name: P.lang['item.spawn_egg.entity.' + d.identifier + '.name'] || ('Яйцо призыва: ' + (P.lang['entity.' + d.identifier + '.name'] || d.identifier)), mob: P.lang['entity.' + d.identifier + '.name'] || '', info: info[id] || info[d.identifier] || (MC.eggs && MC.eggs.INFO[d.identifier]) || '' };
        e.draw = async (cv) => {
          if (egg.texture) { const t = await texByName(P, egg.texture, 'items'); if (t) return drawFlat(cv, t); }
          drawFlat(cv, eggIcon(egg.base_color || '#888888', egg.overlay_color || '#444444'));
        };
        list.push(e); byId[id] = e;
      }
      // рецепты
      const recipes = {};
      const ingId = v => typeof v === 'string' ? v : v && (v.item || v.tag || '');
      for (const f in P.bp) {
        if (!/^recipes\//.test(f)) continue;
        const j = parseJ(P.bp[f]); if (!j) continue;
        let r = null;
        if (j['minecraft:recipe_shaped']) {
          const s = j['minecraft:recipe_shaped'], res = s.result, grid = [];
          (s.pattern || []).forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== ' ' && s.key[ch]) grid[y * 3 + x] = ingId(s.key[ch]); } });
          r = { type: 'craft', grid, out: ingId(res), n: (res && res.count) || 1 };
        } else if (j['minecraft:recipe_shapeless']) {
          const s = j['minecraft:recipe_shapeless'], res = s.result, grid = [];
          for (const g of s.ingredients || []) for (let k = 0; k < (g.count || 1); k++) grid.push(ingId(g));
          r = { type: 'craft', grid: grid.slice(0, 9), out: ingId(res), n: (res && res.count) || 1 };
        } else if (j['minecraft:recipe_furnace']) {
          const s = j['minecraft:recipe_furnace']; r = { type: 'furnace', grid: [ingId(s.input)], out: ingId(s.output), n: 1 };
        }
        if (r && r.out) (recipes[r.out] = recipes[r.out] || []).push(r);
      }
      for (const e of list) e.recipes = (recipes[e.id] || []).sort((a, b) => (a.type === 'craft' ? 0 : 1) - (b.type === 'craft' ? 0 : 1));
      // «что из этого делают»: где предмет — ингредиент
      for (const out in recipes) for (const r of recipes[out]) for (const g of r.grid) if (g && byId[g] && byId[out] && g !== out) { const u = byId[g].uses = byId[g].uses || []; if (u.indexOf(out) < 0) u.push(out); }
      list.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat));
      return { list, byId };
    })();
    memo.set(key, pr); return pr;
  };

  function drawFlat(cv, t) {
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); if (!t) return;
    x.imageSmoothingEnabled = false;
    const k = Math.min(cv.width, cv.height) * 0.84 / Math.max(t.width, t.height), s = k >= 2.5 ? Math.floor(k) : k;
    const w = t.width * s, h = t.height * s; x.drawImage(t, Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), w, h);
  }
  async function drawBlock(P, e, geos, cv, big) {
    const c = e.comps, mi = c['minecraft:material_instances'] || {};
    const texOfInst = async n => { let m = mi[n] || mi['*']; let guard = 0; while (typeof m === 'string' && guard++ < 4) m = mi[m]; return texByName(P, m && m.texture, 'terrain'); };
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    const sc = R.scene();
    let gid = c['minecraft:geometry']; if (gid && typeof gid === 'object') gid = gid.identifier;
    const g = gid && geos[gid];
    if (g) {
      const texs = {}; for (const n of new Set(['*'].concat(Object.keys(mi)))) texs[n] = await texOfInst(n);
      const boxes = geoBoxes(g, inst => texs[inst] || texs['*']);
      sc.model(boxes, R.S(1 / 16));
    } else {
      // целый кубик: текстуры из material_instances или из blocks.json
      const bj = P.blocks[e.id] || {}; let tx = bj.textures;
      const pick = async (f, alt) => {
        if (mi[f] || mi[alt]) return texOfInst(mi[f] ? f : alt);
        if (tx) { const n = typeof tx === 'string' ? tx : (tx[f] || tx[alt] || tx.side); return texByName(P, n, 'terrain'); }
        return texOfInst('*');
      };
      const up = await pick('up'), down = await pick('down'), side = await pick('north', 'side');
      const full = t => t ? { img: t, sx: 0, sy: 0, sw: t.width, sh: t.width } : { color: '#9a9a9a' };
      sc.box(-0.5, 0, -0.5, 1, 1, 1, { py: full(up), ny: full(down || up), side: full(side || up) });
    }
    sc.render(ctx, cv.width, cv.height, { pad: cv.width * (big ? 0.1 : 0.08), yaw: Math.PI / 4 + Math.PI, pitch: 0.55 });
  }

  // ---------- интерфейс ----------
  const slotHTML = (e, i) => '<button class="islot" data-i="' + i + '" aria-label="' + E(e.name) + '"><canvas></canvas></button>';
  function fit(cv, px) { const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = cv.height = Math.round(px * dpr); cv.style.width = cv.style.height = px + 'px'; }
  async function paint(cv, e, px, big) { fit(cv, px); try { await e.draw(cv, big); } catch (err) { console.warn('inv', e.id, err); } }
  async function paintIng(cv, id, data, px) {
    fit(cv, px); const own = data.byId[id];
    if (own) return paint(cv, own, px);
    const ic = vanIcon(id, 32); const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    if (ic.width === 16) drawFlat(cv, ic); else { x.imageSmoothingEnabled = true; x.drawImage(ic, cv.width * 0.08, cv.height * 0.08, cv.width * 0.84, cv.height * 0.84); }
  }
  const nameOf = (id, data) => data.byId[id] ? data.byId[id].name : vanName(id);

  INV.mount = function (box, item) {
    if (!box) return;
    box.innerHTML = '<div class="inv-h"><b>Инвентарь</b><span class="inv-n">ищу блоки…</span></div>';
    setTimeout(async () => {
      let data; try { data = await INV.collect(item); } catch (e) { console.error(e); box.remove(); return; }
      if (!data.list.length) { box.remove(); return; }
      const groups = CAT_ORDER.map(c => [c, data.list.filter(e => e.cat === c)]).filter(g => g[1].length);
      const n = data.list.length, word = n % 10 === 1 && n % 100 !== 11 ? 'новый предмет' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'новых предмета' : 'новых предметов';
      box.innerHTML = '<div class="inv-h"><b>Инвентарь</b><span class="inv-n">' + n + ' ' + word + '</span></div>' +
        '<p class="inv-sub">Всё это лежит в творческом инвентаре Minecraft (вкладки как здесь) и крафтится на верстаке. Нажми на клеточку — покажу, что это и как сделать.</p>' +
        '<div class="inv-panel">' + groups.map(([c, es]) => {
          // внутри вкладки: сначала группы брони и оружия (как в игре), потом остальное
          const sub = GORDER.map(g => [g, es.filter(e => e.group === g)]).filter(q => q[1].length), rest = es.filter(e => !e.group);
          return '<div class="inv-tab">' + CAT[c] + '</div>' + sub.map(([g, list]) => '<div class="inv-grp"><b>' + GROUPS[g][0] + '</b><i>+</i><span>после ' + GROUPS[g][1] + '</span></div><div class="inv-grid">' + list.map(e => slotHTML(e, data.list.indexOf(e))).join('') + '</div>').join('') +
            (rest.length ? (sub.length ? '<div class="inv-grp"><b>Другое</b></div>' : '') + '<div class="inv-grid">' + rest.map(e => slotHTML(e, data.list.indexOf(e))).join('') + '</div>' : '');
        }).join('') + '</div>' +
        '<div class="inv-info" hidden></div>';
      const slots = [...box.querySelectorAll('.islot')];
      // рисуем по одной, чтобы не тормозить
      (async () => { for (const s of slots) { await paint(s.firstChild, data.list[+s.dataset.i], 40); await new Promise(r => setTimeout(r, 0)); } })();
      const infoBox = box.querySelector('.inv-info');
      const show = async (e) => {
        slots.forEach(s => s.classList.toggle('on', data.list[+s.dataset.i] === e));
        const kind = e.kind === 'block' ? 'Блок' : e.kind === 'egg' ? 'Яйцо призыва' : 'Предмет';
        const where = e.group ? ' · «' + CAT[e.cat] + '» → «' + GROUPS[e.group][0] + '» (нажми +, после ' + GROUPS[e.group][1] + ')' : ' · вкладка «' + CAT[e.cat] + '»';
        let h = '<div class="ii-top"><div class="ii-big"><canvas></canvas></div><div><div class="ii-kind">' + kind + where + '</div><h3>' + E(e.name) + '</h3>' + (e.info ? '<p>' + E(e.info) + '</p>' : '') + '</div></div>';
        const recs = (e.recipes || []).slice(0, 2);
        if (recs.length) {
          h += recs.map((r, ri) => {
            const cnt = {}; r.grid.forEach(g => { if (g) cnt[g] = (cnt[g] || 0) + 1; });
            const legend = Object.keys(cnt).map(g => E(nameOf(g, data)) + (cnt[g] > 1 ? ' ×' + cnt[g] : '')).join(', ');
            if (r.type === 'furnace') return '<div class="ii-rec"><b>Переплавь в печи</b><div class="ii-craft furn"><span class="rs" data-g="' + E(r.grid[0]) + '"><canvas></canvas></span><span class="ii-fire"></span><span class="rs out"><canvas></canvas></span></div><div class="ii-leg">' + legend + '</div></div>';
            return '<div class="ii-rec"><b>' + (ri ? 'Или так' : 'Крафт на верстаке') + '</b><div class="ii-craft"><div class="ii-g3">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => '<span class="rs"' + (r.grid[k] ? ' data-g="' + E(r.grid[k]) + '"' : '') + '><canvas></canvas></span>').join('') + '</div><span class="ii-arrow"></span><span class="rs out"><canvas></canvas>' + (r.n > 1 ? '<i>' + r.n + '</i>' : '') + '</span></div><div class="ii-leg">' + legend + '</div></div>';
          }).join('');
        } else h += '<div class="ii-rec"><b>Где взять</b><div class="ii-leg">' + (e.kind === 'egg' ? 'Яйцо есть в творческом инвентаре.' : 'Находится в мире или выпадает — смотри описание мода. В творческом — бери из инвентаря.') + '</div></div>';
        if (e.uses && e.uses.length) h += '<div class="ii-uses"><b>Из этого делают:</b> ' + e.uses.map(u => '<button class="ii-link" data-id="' + E(u) + '">' + E(nameOf(u, data)) + '</button>').join(' ') + '</div>';
        infoBox.innerHTML = h; infoBox.hidden = false;
        paint(infoBox.querySelector('.ii-big canvas'), e, 72, true);
        infoBox.querySelectorAll('.ii-rec').forEach((rb, ri) => {
          const r = recs[ri];
          rb.querySelectorAll('.rs').forEach(s => { const cv = s.querySelector('canvas'); if (s.classList.contains('out')) paint(cv, e, 30); else if (s.dataset.g) paintIng(cv, s.dataset.g, data, 30); else fit(cv, 30); });
          rb.querySelectorAll('.rs[data-g]').forEach(s => { const g = s.dataset.g; if (data.byId[g]) { s.classList.add('own'); s.onclick = () => show(data.byId[g]); } });
          void r;
        });
        infoBox.querySelectorAll('.ii-link').forEach(b => { b.onclick = () => show(data.byId[b.dataset.id]); });
        if (infoBox.getBoundingClientRect().top > window.innerHeight - 120) infoBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      box.querySelector('.inv-panel').onclick = ev => { const s = ev.target.closest('.islot'); if (s) show(data.list[+s.dataset.i]); };
    }, 60);
  };
})();
