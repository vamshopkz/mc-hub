'use strict';
// Мебель и декор (дом, ванная, кухня, игровая, сад с беседкой, королевская мебель) + блоки «Лифт» и «Конвейер».
// Всё — 3D-блоки в творческом инвентаре и на верстаке; ставятся лицом к тебе; у каждого блока есть действие.
(function () {
  const AD = MC.addons, M = MC.art.MOD, R = MC.r3d, DECO = MC.deco = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const r2 = v => Math.round(v * 100) / 100;
  const sh = (c, f) => MC.shade(c, f);

  // ---------- атлас: цвета 4×4 (левая верхняя четверть), картинки блоков 16×16 (остальное) ----------
  function atlas() {
    const n = 128, cv = MC.canvas(n, n), x = cv.getContext('2d'), cols = new Map(), slots = new Map(), SL = [];
    for (let yy = 0; yy < n; yy += 16) for (let xx = 0; xx < n; xx += 16) if (xx >= 64 || yy >= 64) SL.push([xx, yy]);
    return {
      n, cv,
      uv(m) {
        if (!m) return null;
        let col = m.color || null; const tex = m.tex || null;
        if (tex && /^[cfn]:/.test(tex)) col = tex.slice(2);
        if (!col && tex) {
          if (!slots.has(tex) && slots.size < SL.length) { const p = SL[slots.size]; x.drawImage(MC.tex.get(tex), p[0], p[1], 16, 16); slots.set(tex, p); }
          const p = slots.get(tex); if (p) return { uv: [p[0], p[1]], uv_size: [16, 16] };
          col = '#888888';
        }
        col = col || '#888888';
        if (!cols.has(col)) { const i = cols.size; if (i >= 256) return { uv: [1, 1], uv_size: [2, 2] }; const cx = (i % 16) * 4, cy = Math.floor(i / 16) * 4; x.fillStyle = col; x.fillRect(cx, cy, 4, 4); cols.set(col, [cx, cy]); }
        const c = cols.get(col); return { uv: [c[0] + 1, c[1] + 1], uv_size: [2, 2] };
      }
    };
  }
  // модель (бруски в блоках, перед к +z) → геометрия Bedrock (перед к −z, «north»)
  const FACE = { pz: 'north', nz: 'south', px: 'east', nx: 'west', py: 'up', ny: 'down' };
  function bounds(list) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const q of list) { a[0] = Math.min(a[0], q.x); a[1] = Math.min(a[1], q.y); a[2] = Math.min(a[2], q.z); b[0] = Math.max(b[0], q.x + q.w); b[1] = Math.max(b[1], q.y + q.h); b[2] = Math.max(b[2], q.z + q.d); } return { a, b }; }
  // модель больше 30 пикселей (почти 2 блока) Minecraft не примет — уменьшаем
  function fitModel(list, max) {
    const bb = bounds(list), size = Math.max(bb.b[0] - bb.a[0], bb.b[1] - bb.a[1], bb.b[2] - bb.a[2]), s = Math.min(1, (max || 1.8) / size);
    if (s >= 1) return list;
    return list.map(q => Object.assign({}, q, { x: q.x * s, y: q.y * s, z: q.z * s, w: q.w * s, h: q.h * s, d: q.d * s }));
  }
  function geo(id, list, at, extra) {
    const cubes = [];
    for (const b of list) {
      if (b.pre) continue; // повёрнутые бруски в блоках не нужны
      const f = R.faces(b.mat), uv = {};
      for (const k in FACE) { const u = b.inst && b.inst[k] ? { uv: [0, 0], uv_size: [16, 16], material_instance: b.inst[k] } : at.uv(f[k]); if (u) uv[FACE[k]] = u; }
      cubes.push({ origin: [r2(b.x * 16), r2(b.y * 16), r2(-(b.z + b.d) * 16)], size: [r2(Math.max(0.05, b.w * 16)), r2(Math.max(0.05, b.h * 16)), r2(Math.max(0.05, b.d * 16))], uv });
    }
    return Object.assign({ description: { identifier: 'geometry.' + id, texture_width: at.n, texture_height: at.n, visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0], cubes }] }, extra || {});
  }
  const geoFile = descs => JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
  const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
  const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
  const clampBox = (bb, top) => {
    const px = v => Math.round(v * 16), o = [Math.max(-8, px(bb.a[0])), 0, Math.max(-8, px(-bb.b[2]))], e = [Math.min(8, px(bb.b[0])), Math.min(top, Math.max(1, px(bb.b[1]))), Math.min(8, px(-bb.a[2]))];
    return { origin: o, size: [Math.max(1, e[0] - o[0]), Math.max(1, e[1] - o[1]), Math.max(1, e[2] - o[2])] };
  };

  // ---------- новые модели ----------
  const MD = DECO.models = {
    toilet: () => [B(-.22, 0, -.1, .44, .38, .5, 'c:#f4f4f4'), B(-.26, .38, -.12, .52, .06, .56, 'c:#ffffff'), B(-.2, .44, -.12, .4, .03, .5, 'c:#e8e8e8'), B(-.28, .38, -.45, .56, .55, .2, 'c:#f4f4f4'), B(.12, .9, -.4, .1, .04, .06, '#aaaaaa')],
    shower: () => [B(-.45, 0, -.45, .9, .08, .9, 'c:#dfe6ee'), B(-.45, .08, -.45, .9, .02, .9, 'c:#bcd7ea'), B(.32, .08, -.4, .06, 1.6, .06, '#aaaaaa'), B(.05, 1.62, -.4, .33, .05, .06, '#aaaaaa'), B(-.05, 1.5, -.43, .2, .1, .2, '#cccccc'), B(-.45, .08, .42, .9, 1.4, .02, 'glass', { alpha: .5 })],
    stove: () => [B(-.45, 0, -.38, .9, .86, .76, 'c:#cfd3d8'), B(-.3, .86, -.25, .22, .03, .22, '#222222'), B(.08, .86, -.25, .22, .03, .22, '#222222'), B(-.3, .86, .05, .22, .03, .22, 'n:#ff5a2a'), B(.08, .86, .05, .22, .03, .22, '#222222'), B(-.35, .18, .38, .7, .45, .02, '#333333'), B(-.25, .68, .38, .5, .06, .03, '#777777')],
    knight: () => [B(-.3, 0, -.3, .6, .1, .6, 'stone'), B(-.12, .1, -.08, .1, .7, .16, 'c:#b8bec6'), B(.02, .1, -.08, .1, .7, .16, 'c:#b8bec6'), B(-.2, .8, -.12, .4, .55, .24, 'c:#c8ced6'), B(-.32, .8, -.08, .12, .5, .16, 'c:#aab0b8'), B(.2, .8, -.08, .12, .5, .16, 'c:#aab0b8'), B(-.15, 1.35, -.14, .3, .32, .28, 'c:#d0d6de'), B(-.1, 1.48, .14, .2, .04, .01, '#222222'), B(-.02, 1.67, -.04, .04, .18, .08, 'c:#b3242b'), B(.32, .3, .02, .05, 1.2, .05, '#888888'), B(.27, 1.5, -.01, .15, .04, .11, 'c:#f5c542')],
    fountain: () => [B(-.5, 0, -.5, 1, .32, 1, 'stone'), B(-.4, .2, -.4, .8, .1, .8, 'water', { alpha: .85 }), B(-.08, .3, -.08, .16, .55, .16, 'stone'), B(-.24, .85, -.24, .48, .1, .48, 'stone'), B(-.18, .93, -.18, .36, .03, .36, 'water', { alpha: .85 }), B(-.04, .95, -.04, .08, .18, .08, 'n:#bfe8ff')],
    gazebo: () => fitModel(M.gazebo().concat([B(-.9, 0, -1.3, 1.8, .45, .3, 'planks')]), 1.75),
    neon: (col) => [B(-.12, 0, -.12, .24, .06, .24, '#18181c'), B(-.04, .06, -.04, .08, .5, .08, '#222222'), B(-.16, .56, -.16, .32, .42, .32, 'n:' + col), B(-.2, .98, -.2, .4, .04, .4, '#18181c')],
    elevator: () => [B(-.5, 0, -.5, 1, 1, 1, 'iron_block'), B(-.44, 1, -.44, .88, .03, .88, '#2a2a2e'), B(-.1, 1.03, -.36, .2, .02, .3, 'n:#3aff7a'), B(-.22, 1.03, -.16, .44, .02, .1, 'n:#3aff7a'), B(-.12, 1.03, -.06, .24, .02, .08, 'n:#3aff7a'), B(-.1, 1.03, .1, .2, .02, .26, 'n:#ffb020'), B(-.22, 1.03, .06, .44, .02, .1, 'n:#ffb020'), B(-.5, .45, .5, 1, .1, .01, 'c:#f5c542'), B(-.5, .45, -.51, 1, .1, .01, 'c:#f5c542'), B(.5, .45, -.5, .01, .1, 1, 'c:#f5c542'), B(-.51, .45, -.5, .01, .1, 1, 'c:#f5c542')],
    conveyor: () => [B(-.5, 0, -.5, 1, .25, 1, 'c:#3a3a40'), B(-.5, .25, -.5, .08, .12, 1, 'c:#5a5a64'), B(.42, .25, -.5, .08, .12, 1, 'c:#5a5a64'), B(-.42, .25, -.5, .84, .1, 1, 'c:#202024', { inst: { py: 'belt' } }), ...[-.38, -.13, .12, .37].map(z => B(-.5, .08, z, 1, .1, .1, 'c:#9a9aa4'))]
  };
  const NEON = ['#ff3be0', '#3ad1ff', '#3aff7a', '#ffd21f'];

  // ---------- что входит в каждый мод ----------
  // [ключ, название, модель, { сидеть, свет, состояния… }, рецепт, что делает]
  function LIST(T) {
    return {
      chair: ['Стул', M.chair('#8a5a2b', T), { seat: 0.5 }, [['minecraft:stick', 3]], 'Нажми — сядешь на стул. Присядь, чтобы встать.'],
      table: ['Стол', M.table('#8a5a2b', 1, 1, 0.78, 'planks'), {}, [['minecraft:stick', 4]], 'Положи на стол еду (нажми с едой в руке) — съешь её и наешься досыта.'],
      lamp: ['Лампа', M.lamp(), { light: 15, toggle: true }, [['minecraft:torch', 1], ['minecraft:stick', 1]], 'Светит по-настоящему. Нажми — выключится, ещё раз — включится.'],
      tv: ['Телевизор', [B(-0.5, 0, -0.2, 1, 0.4, 0.4, 'dark_planks'), B(-0.62, 0.42, -0.05, 1.24, 0.72, 0.08, { pz: 'screen', side: '#1a1a1a' }), B(-0.08, 0.4, -0.04, 0.16, 0.04, 0.06, '#222222')], { tv: true }, [['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:iron_ingot', 1]], 'Нажми — включится: экран светится и играет музыка. Ещё раз — выключится.'],
      plant: ['Цветок в горшке', M.plant(), { flower: true }, [['minecraft:flower_pot', 1], ['minecraft:wheat_seeds', 1]], 'Полей цветок (нажми) — раз в день он дарит тебе цветок.'],
      armchair: ['Кресло', [B(-0.48, 0, -0.45, 0.96, 0.1, 0.9, '#3a2a1a'), B(-0.48, 0.1, -0.45, 0.96, 0.32, 0.9, T), B(-0.4, 0.42, -0.36, 0.8, 0.12, 0.76, sh(T, 0.15)), B(-0.48, 0.42, -0.48, 0.96, 0.5, 0.18, T), B(-0.5, 0.1, -0.45, 0.12, 0.52, 0.9, sh(T, -0.15)), B(0.38, 0.1, -0.45, 0.12, 0.52, 0.9, sh(T, -0.15))], { seat: 0.5 }, [['minecraft:stick', 2], ['minecraft:leather', 1]], 'Нажми — сядешь в кресло. Пока сидишь, понемногу лечишься.'],
      gchair: ['Кресло геймера', M.gchair(), { seat: 0.55 }, [['minecraft:stick', 2], ['minecraft:leather', 1], ['minecraft:redstone', 1]], 'Нажми — сядешь в игровое кресло.'],
      fridge: ['Холодильник', [B(-0.42, 0, -0.38, 0.84, 1.45, 0.76, 'c:#e9ebee'), B(-0.42, 0.95, 0.38, 0.84, 0.03, 0.01, '#9aa0a8'), B(0.26, 1.05, 0.38, 0.05, 0.3, 0.05, '#888888'), B(0.26, 0.4, 0.38, 0.05, 0.3, 0.05, '#888888')], { fridge: true }, [['minecraft:iron_ingot', 3]], 'Открой (нажми) — достанешь еду. Еда появляется снова каждый новый день.'],
      bookshelf: ['Шкаф с книгами', [B(-0.5, 0, -0.3, 1, 1.4, 0.6, { pz: 'bookshelf', side: 'dark_planks' })], { book: true }, [['minecraft:book', 2], ['minecraft:stick', 2]], 'Нажми — прочитаешь интересный факт о Minecraft.'],
      bed: ['Кровать-диван', [B(-0.5, 0, -0.5, 1, 0.3, 1, 'planks'), B(-0.46, 0.3, -0.46, 0.92, 0.2, 0.92, '#f2f2f2'), B(-0.47, 0.3, -0.1, 0.94, 0.24, 0.56, T), B(-0.5, 0.3, -0.5, 1, 0.6, 0.12, 'planks')], { seat: 0.5, rest: true }, [['minecraft:stick', 2], ['minecraft:feather', 2]], 'Нажми — приляжешь отдохнуть: здоровье восстанавливается, а ночью ты запомнишь это место как дом.'],
      bath: ['Ванна', M.bath(), { bath: true }, [['minecraft:iron_ingot', 4]], 'Нажми — примешь ванну: пузыри и лечение.'],
      sink: ['Раковина', M.sink(), { sink: true }, [['minecraft:iron_ingot', 2]], 'Нажми с ведром — наберёшь воды, со стеклянной бутылкой — бутылку воды. Без всего — помоешь руки.'],
      toilet: ['Унитаз', MD.toilet(), { seat: 0.45, toilet: true }, [['minecraft:iron_ingot', 2], ['minecraft:bucket', 1]], 'Можно сесть. Когда встанешь — смоется с журчанием.'],
      shower: ['Душ', MD.shower(), { shower: true }, [['minecraft:iron_ingot', 3], ['minecraft:glass', 1]], 'Нажми — польётся вода: смоет огонь и яд.'],
      stove: ['Плита', MD.stove(), { stove: true, light: 6 }, [['minecraft:iron_ingot', 3], ['minecraft:coal', 1]], 'Нажми с сырой едой в руке — сразу приготовишь её (мясо, рыбу, картошку).'],
      pc: ['Компьютер', M.pc().filter(b => !b.pre), { pc: true, light: 5 }, [['minecraft:redstone', 2], ['minecraft:glass', 1], ['minecraft:iron_ingot', 1]], 'Нажми — откроется компьютер: музыка, время, твои координаты и прогноз погоды.'],
      neon: ['Неоновая лампа', MD.neon(NEON[0]), { light: 15, neon: true }, [['minecraft:glowstone_dust', 2], ['minecraft:glass', 1]], 'Светит. Нажми — меняет цвет: розовый, голубой, зелёный, жёлтый.'],
      bench: ['Скамейка', M.bench(), { seat: 0.45 }, [['minecraft:stick', 5]], 'Нажми — сядешь на скамейку.'],
      lantern: ['Фонарь', M.lantern(), { light: 15, toggle: true }, [['minecraft:torch', 1], ['minecraft:iron_nugget', 2]], 'Садовый фонарь светит. Нажми — выключится и включится.'],
      gazebo: ['Беседка', MD.gazebo(), { gazebo: true }, [['minecraft:oak_planks', 4], ['minecraft:red_wool', 3], ['minecraft:stick', 2]], 'Поставь на ровное место и нажми — вокруг сама построится беседка 5×5 с крышей, скамейками, столом и фонариком.'],
      fountain: ['Фонтан', MD.fountain(), { fountain: true }, [['minecraft:stone', 6], ['minecraft:water_bucket', 1]], 'Бьёт водой. Брось монетку: нажми с золотым самородком — загадай желание и получи удачу.'],
      throne: ['Трон', fitModel(M.throne(), 1.6), { seat: 0.5, throne: true }, [['minecraft:gold_ingot', 4]], 'Нажми — сядешь на трон и станешь королём: сила, пока сидишь.'],
      banner: ['Флаг замка', fitModel(M.banner(), 1.6), { banner: true }, [['minecraft:string', 2], ['minecraft:stick', 1]], 'Нажми — затрубят трубы и взлетит салют.'],
      knight: ['Рыцарские доспехи', MD.knight(), { knight: true }, [['minecraft:iron_ingot', 5], ['minecraft:stone', 1]], 'Нажми — рыцарь даст тебе защиту на минуту.']
    };
  }
  const MODS = {
    'm-home': { keys: ['chair', 'table', 'lamp', 'tv', 'plant', 'armchair', 'fridge', 'bookshelf', 'bed', 'pc'], hello: 'Мебель для дома: всё в творческом (вкладка «Конструкции») и на верстаке. Нажми на мебель — она что-то делает!' },
    'm-bath': { keys: ['bath', 'sink', 'toilet', 'shower', 'plant', 'lamp'], hello: 'Ванная комната: ванна, раковина, унитаз, душ, цветок и лампа. Нажми на них!' },
    'm-kitchen': { keys: ['fridge', 'stove', 'sink', 'table', 'chair', 'lamp'], hello: 'Кухня: холодильник с едой, плита готовит, раковина, стол и стулья.' },
    'm-gaming': { keys: ['pc', 'gchair', 'tv', 'neon', 'lamp'], tint: '#7a2cf0', hello: 'Игровая комната: компьютер, кресло геймера, телевизор и неоновая лампа.' },
    'm-garden': { keys: ['gazebo', 'fountain', 'bench', 'lantern', 'plant', 'table'], hello: 'Сад и беседка: поставь беседку и нажми на неё — она построится сама! Фонтан, скамейка, фонарь, цветы и столик.' },
    'm-castle': { keys: ['throne', 'banner', 'knight', 'chair', 'lamp'], tint: '#b3242b', hello: 'Королевская мебель: трон, флаги, рыцарские доспехи, красные стулья и лампы.' }
  };
  DECO.MODS = MODS;

  // ---------- блоки мебели ----------
  function furniturePart(keys, tint) {
    const T = tint || '#c0392b', sfx = tint ? '_' + tint.slice(1) : '', L = LIST(T);
    for (const k in L) L[k][1] = fitModel(L[k][1], 1.8); // Minecraft принимает модели блоков не больше 30 пикселей
    const at = atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], TEX = 'mchub_deco' + sfx, info = {};
    const mat = { '*': { texture: TEX, render_method: 'alpha_test', ambient_occlusion: false } };
    // атлас и все модели строим из полного списка, чтобы разные моды мебели в «сборке» давали одинаковую картинку
    const all = Object.keys(L), geos = {};
    for (const k of all) {
      const [, model, o] = L[k];
      geos[k] = [geo('mchub_' + k + sfx, model, at)];
      if (o.toggle || o.tv) geos[k].push(geo('mchub_' + k + sfx + '_off', model.map(b => Object.assign({}, b, { mat: offMat(b.mat) })), at));
      if (o.neon) NEON.slice(1).forEach((c, i) => geos[k].push(geo('mchub_' + k + sfx + '_c' + (i + 1), MD.neon(c), at)));
    }
    for (const k of keys) {
      const [name, model, o, rec, what] = L[k], id = 'mchub:' + k + sfx, bb = bounds(model);
      const box = clampBox(bb, 16), comps = {
        'minecraft:geometry': 'geometry.mchub_' + k + sfx, 'minecraft:material_instances': mat,
        'minecraft:collision_box': o.seat ? clampBox({ a: bb.a, b: [bb.b[0], Math.min(bb.b[1], o.seat), bb.b[2]] }, 16) : box, 'minecraft:selection_box': box,
        'minecraft:destructible_by_mining': { seconds_to_destroy: 0.6 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 3 }, 'minecraft:light_dampening': 0, 'minecraft:map_color': '#8a5a2b'
      };
      if (o.light) comps['minecraft:light_emission'] = o.light;
      const desc = { traits: { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } } };
      let perms = ROT.slice();
      if (o.toggle || o.tv) { desc.states = { 'mchub:on': o.tv ? [false, true] : [true, false] }; perms.push({ condition: o.tv ? "!q.block_state('mchub:on')" : "!q.block_state('mchub:on')", components: { 'minecraft:geometry': 'geometry.mchub_' + k + sfx + '_off', 'minecraft:light_emission': 0 } }); if (o.tv) perms.push({ condition: "q.block_state('mchub:on')", components: { 'minecraft:light_emission': 8 } }); }
      if (o.neon) { desc.states = { 'mchub:c': [0, 1, 2, 3] }; for (let i = 1; i < 4; i++) perms.push({ condition: "q.block_state('mchub:c') == " + i, components: { 'minecraft:geometry': 'geometry.mchub_' + k + sfx + '_c' + i } }); }
      const B0 = { description: Object.assign({ identifier: id, menu_category: { category: 'construction' } }, desc), components: comps, permutations: perms };
      bp['blocks/mchub_' + k + sfx + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 });
      bp['recipes/mchub_' + k + sfx + '.json'] = shapeless(id + '_recipe', rec, id, 1);
      blocks[id] = { sound: /fountain|knight|shower|bath|sink|toilet|stove|fridge|pc|tv/.test(k) ? 'stone' : 'wood' }; lang.push('tile.' + id + '.name=' + name);
      info[id] = what;
    }
    for (const k of all) descs.push(...geos[k]); // все модели в одном файле: в «сборке» из нескольких модов мебели файл одинаковый
    rp['models/blocks/mchub_deco' + sfx + '.geo.json'] = geoFile(descs);
    rp['textures/blocks/' + TEX + '.png'] = MC.canvasPNG(at.cv); terrain[TEX] = { textures: 'textures/blocks/' + TEX };
    return { id: 'deco:' + (sfx || 'base') + ':' + keys.join(','), bp, rp, terrain, blocks, lang, info };
  }
  // выключенный вариант: светящиеся детали темнеют, экран гаснет
  function offMat(m) {
    if (typeof m === 'string') { if (/^n:/.test(m)) return 'c:' + sh(m.slice(2), -0.6); if (m === 'screen') return '#111418'; return m; }
    if (m && typeof m === 'object' && !m.color && !m.tex) { const o = {}; for (const k in m) o[k] = offMat(m[k]); return o; }
    return m;
  }

  // ---------- сиденье (невидимое) ----------
  function seatPart() {
    const ent = { format_version: '1.16.0', 'minecraft:entity': { description: { identifier: 'mchub:seat', is_spawnable: false, is_summonable: true, is_experimental: false }, component_groups: { despawn: { 'minecraft:instant_despawn': {} } }, components: { 'minecraft:type_family': { family: ['mchub_seat', 'inanimate'] }, 'minecraft:collision_box': { width: 0.2, height: 0.2 }, 'minecraft:physics': { has_gravity: false, has_collision: false }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false }, 'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 1, max: 1 }, 'minecraft:knockback_resistance': { value: 1 }, 'minecraft:rideable': { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.horse', pull_in_entities: false, seats: [{ position: [0, 0.12, 0] }] } }, events: { 'mchub:despawn': { add: { component_groups: ['despawn'] } } } } };
    const cl = { format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: 'mchub:seat', materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/seat' }, geometry: { default: 'geometry.mchub_seat' }, render_controllers: ['controller.render.default'] } } };
    const g = { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.mchub_seat', texture_width: 16, texture_height: 16, visible_bounds_width: 1, visible_bounds_height: 1, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0] }] }] };
    const t = MC.canvas(16, 16);
    return { id: 'deco:seat', bp: { 'entities/mchub_seat.json': J(ent) }, rp: { 'entity/mchub_seat.entity.json': J(cl), 'models/entity/mchub_seat.geo.json': J(g), 'textures/entity/mchub/seat.png': MC.canvasPNG(t) }, lang: ['entity.mchub:seat.name=Сиденье'] };
  }

  // ---------- скрипт мебели ----------
  function DECO_SCRIPT() {
    const SEAT = { chair: 0.5, armchair: 0.5, gchair: 0.55, bed: 0.5, toilet: 0.45, bench: 0.45, throne: 0.5 };
    const kindOf = id => { const m = /^mchub:([a-z]+)(_[0-9a-f]{6})?$/.exec(id || ''); return m ? m[1] : null; };
    const FACTS = ['Крипер появился по ошибке: разработчик перепутал высоту и длину свиньи.', 'Эндермены боятся воды и не любят, когда на них смотрят.', 'Один блок в Minecraft — это 1 метр.', 'День в Minecraft длится 20 минут.', 'Если назвать овцу jeb_, она станет радужной.', 'Лава в Незере течёт быстрее, чем в обычном мире.', 'Аксолотли помогают тебе в бою под водой.', 'Кошки отпугивают криперов.', 'Пчёлы возвращаются в улей ночью и в дождь.', 'Самый редкий биом — грибные поля.', 'Алмазы чаще всего лежат на высоте −58.', 'Снежный голем оставляет за собой снег.', 'Если ударить курицу, она не обидится, а вот волк — да!', 'В Minecraft больше 800 разных блоков.'];
    const FOOD = ['minecraft:apple', 'minecraft:bread', 'minecraft:cooked_chicken', 'minecraft:cookie', 'minecraft:baked_potato', 'minecraft:pumpkin_pie', 'minecraft:melon_slice', 'minecraft:cooked_beef', 'minecraft:carrot', 'minecraft:golden_carrot'];
    const COOK = { 'minecraft:beef': 'minecraft:cooked_beef', 'minecraft:porkchop': 'minecraft:cooked_porkchop', 'minecraft:chicken': 'minecraft:cooked_chicken', 'minecraft:mutton': 'minecraft:cooked_mutton', 'minecraft:rabbit': 'minecraft:cooked_rabbit', 'minecraft:cod': 'minecraft:cooked_cod', 'minecraft:salmon': 'minecraft:cooked_salmon', 'minecraft:potato': 'minecraft:baked_potato', 'minecraft:kelp': 'minecraft:dried_kelp' };
    const FLOWERS = ['minecraft:poppy', 'minecraft:dandelion', 'minecraft:blue_orchid', 'minecraft:allium', 'minecraft:azure_bluet', 'minecraft:oxeye_daisy', 'minecraft:cornflower', 'minecraft:lily_of_the_valley'];
    const day = () => safe(() => Math.floor(world.getAbsoluteTime() / 24000), 0);
    const posKey = b => b.dimension.id + ',' + b.location.x + ',' + b.location.y + ',' + b.location.z;
    const dayMark = (key, prop) => { let m = {}; try { m = JSON.parse(world.getDynamicProperty(prop) || '{}'); } catch (e) { } const d = day(); if (m[key] === d) return false; m[key] = d; const ks = Object.keys(m); if (ks.length > 300) delete m[ks[0]]; safe(() => world.setDynamicProperty(prop, JSON.stringify(m))); return true; };
    const give = (p, id, n) => { try { const inv = p.getComponent('minecraft:inventory').container; const left = inv.addItem(new ItemStack(id, n || 1)); if (left) p.dimension.spawnItem(left, p.location); } catch (e) { } };
    const takeHeld = (p, n) => { try { const inv = p.getComponent('minecraft:inventory').container, slot = p.selectedSlotIndex, it = inv.getItem(slot); if (!it) return false; if (it.amount > (n || 1)) { it.amount -= (n || 1); inv.setItem(slot, it); } else inv.setItem(slot, undefined); return true; } catch (e) { return false; } };
    const creative = p => safe(() => p.getGameMode && /creative/i.test(String(p.getGameMode())), false);
    const center = b => ({ x: b.location.x + 0.5, y: b.location.y, z: b.location.z + 0.5 });
    const setState = (b, k, v) => { try { b.setPermutation(b.permutation.withState(k, v)); return true; } catch (e) { return false; } };
    const yawOfBlock = b => ({ north: 180, south: 0, west: 90, east: -90 })[safe(() => b.permutation.getState('minecraft:cardinal_direction'), 'south')] || 0;
    // сесть
    const SEATS = new Map();
    function sit(p, b, kind) {
      if (safe(() => p.getComponent('minecraft:riding'))) return;
      const c = center(b), h = SEAT[kind] || 0.5;
      const e = safe(() => b.dimension.spawnEntity('mchub:seat', { x: c.x, y: c.y + h - 0.55, z: c.z })); if (!e) return;
      safe(() => e.setRotation({ x: 0, y: yawOfBlock(b) }));
      let ok = safe(() => e.getComponent('minecraft:rideable').addRider(p), false);
      if (!ok) { run(b.dimension, 'ride "' + p.name + '" start_riding @e[type=mchub:seat,c=1,x=' + c.x + ',y=' + (c.y + h - 0.55) + ',z=' + c.z + ',r=1]'); ok = true; }
      SEATS.set(e.id, { e, kind, p: p.id, age: 0, b: { d: b.dimension, x: b.location.x, y: b.location.y, z: b.location.z } });
      bar(p, kind === 'throne' ? '§6Ваше Величество! §7(присядь, чтобы встать)' : '§7Присядь, чтобы встать');
    }
    system.runInterval(() => {
      for (const [k, s] of SEATS) {
        s.age++;
        const riders = safe(() => s.e.getComponent('minecraft:rideable').getRiders(), []);
        const b = blockAt(s.b.d, s.b.x, s.b.y, s.b.z), gone = !b || kindOf(b.typeId) !== s.kind;
        if ((!riders.length && s.age > 2) || gone) {
          if (s.kind === 'toilet') { const p = players().find(q => q.id === s.p); if (p) { snd(p, 'bucket.empty_water', 1.2); ptc(s.b.d, 'minecraft:water_splash_particle', { x: s.b.x + 0.5, y: s.b.y + 0.6, z: s.b.z + 0.5 }); } }
          safe(() => s.e.triggerEvent('mchub:despawn')); safe(() => s.e.remove()); SEATS.delete(k); continue;
        }
        for (const r of riders) {
          if (s.kind === 'armchair' || s.kind === 'bed') fx(r, 'regeneration', 60, 0);
          if (s.kind === 'throne') fx(r, 'strength', 60, 0);
        }
      }
    }, 10);
    // строим беседку вокруг блока
    function buildGazebo(p, b) {
      const d = b.dimension, X = b.location.x, Y = b.location.y, Z = b.location.z;
      const air = (x, y, z) => { const q = blockAt(d, x, y, z); return q && (isAir(q) || /tallgrass|short_grass|fern|flower|snow_layer|deadbush/.test(q.typeId)); };
      let free = 0; for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 0; y < 3; y++) if (air(X + x, Y + y, Z + z) || (x === 0 && z === 0 && y === 0)) free++;
      if (free < 70) { bar(p, '§cМало места: беседке нужно ровное место 5×5 и 4 блока в высоту'); snd(p, 'note.bass', 0.6); return; }
      const put = (x, y, z, id, st) => { const q = blockAt(d, X + x, Y + y, Z + z); if (!q || !(air(X + x, Y + y, Z + z) || (x === 0 && z === 0 && y === 0))) return; try { if (st) q.setPermutation(BlockPermutation.resolve(id, st)); else q.setType(id); } catch (e) { safe(() => q.setType(id)); } };
      const sfx = b.typeId.replace('mchub:gazebo', '');
      safe(() => b.setType('minecraft:air'));
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const g = blockAt(d, X + x, Y - 1, Z + z); if (g && !isAir(g) && !/water|lava/.test(g.typeId)) safe(() => g.setType('minecraft:spruce_planks')); }
      for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = 0; y < 3; y++) put(x, y, z, 'minecraft:birch_fence');
      for (let i = -1; i <= 1; i++) { put(i, 0, -2, 'minecraft:birch_fence'); put(-2, 0, i, 'minecraft:birch_fence'); put(2, 0, i, 'minecraft:birch_fence'); }
      for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) put(x, 3, z, 'minecraft:red_terracotta');
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) put(x, 4, z, 'minecraft:red_terracotta');
      for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(x, 5, z, 'minecraft:red_terracotta');
      put(0, 6, 0, 'minecraft:gold_block');
      put(0, 2, 0, 'minecraft:lantern', { hanging: true });
      put(0, 0, 0, 'mchub:table' + sfx);
      for (let i = -1; i <= 1; i++) put(i, 0, -1, 'mchub:bench' + sfx, { 'minecraft:cardinal_direction': 'south' });
      snd(p, 'random.levelup', 1.2); bar(p, '§aБеседка построена!');
      for (let k = 0; k < 8; k++) ptc(d, 'minecraft:villager_happy', { x: X + 0.5 + Math.random() * 4 - 2, y: Y + 1 + Math.random() * 2, z: Z + 0.5 + Math.random() * 4 - 2 });
    }
    // компьютер
    function computer(p) {
      try {
        const f = new ActionFormData().title('§lКомпьютер').body('Что откроем?').button('🎵 Музыка').button('🕒 Который час').button('📍 Мои координаты').button('☁ Погода');
        f.show(p).then(r => {
          if (!r || r.canceled) return;
          if (r.selection === 0) { const d = ['record.cat', 'record.blocks', 'record.chirp', 'record.mall', 'record.stal', 'record.pigstep'][Math.floor(Math.random() * 6)]; snd(p, d); bar(p, '§dИграет музыка ♪'); }
          if (r.selection === 1) { const t = safe(() => world.getTimeOfDay(), 0), h = Math.floor((t / 1000 + 6) % 24), m = Math.floor((t % 1000) * 0.06); say(p, '§bСейчас в мире ' + h + ':' + String(m).padStart(2, '0') + (t > 12500 && t < 23500 ? ' — ночь, осторожно с монстрами!' : ' — день.')); }
          if (r.selection === 2) { const L = p.location; say(p, '§bТы здесь: X ' + Math.floor(L.x) + ', Y ' + Math.floor(L.y) + ', Z ' + Math.floor(L.z)); }
          if (r.selection === 3) say(p, raining() ? '§9Идёт дождь. Возьми зонтик… шучу, в Minecraft зонтиков нет!' : '§eЯсно. Отличный день для приключений!');
        });
      } catch (e) { say(p, '§bКомпьютер: X ' + Math.floor(p.location.x) + ' Y ' + Math.floor(p.location.y) + ' Z ' + Math.floor(p.location.z)); }
    }
    // фонтаны рядом с игроком — брызги
    const FOUNT = new Map();
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location, cx = Math.floor(L.x), cy = Math.floor(L.y), cz = Math.floor(L.z);
        for (let k = 0; k < 120; k++) { const x = cx + Math.floor(Math.random() * 17) - 8, y = cy + Math.floor(Math.random() * 7) - 3, z = cz + Math.floor(Math.random() * 17) - 8, b = blockAt(d, x, y, z); if (b && kindOf(b.typeId) === 'fountain') FOUNT.set(d.id + ',' + x + ',' + y + ',' + z, { d, x, y, z }); }
      }
    }, 40);
    system.runInterval(() => {
      for (const [k, f] of FOUNT) {
        const b = blockAt(f.d, f.x, f.y, f.z); if (!b) continue;
        if (kindOf(b.typeId) !== 'fountain') { FOUNT.delete(k); continue; }
        ptc(f.d, 'minecraft:water_splash_particle', { x: f.x + 0.5, y: f.y + 1.15, z: f.z + 0.5 });
        if (T % 12 === 0) ptc(f.d, 'minecraft:water_splash_particle', { x: f.x + 0.5 + Math.random() * 0.6 - 0.3, y: f.y + 0.4, z: f.z + 0.5 + Math.random() * 0.6 - 0.3 });
      }
    }, 3);
    // нажатие на мебель
    onUse((p, b) => {
      const kind = kindOf(b.typeId); if (!kind || p.isSneaking) return;
      const it = held(p), iid = it ? it.typeId : '';
      if (SEAT[kind]) return sit(p, b, kind);
      if (kind === 'lamp' || kind === 'lantern') { const on = safe(() => b.permutation.getState('mchub:on'), true); setState(b, 'mchub:on', !on); snd(p, 'random.click', on ? 0.7 : 1.1); return; }
      if (kind === 'tv') { const on = safe(() => b.permutation.getState('mchub:on'), false); setState(b, 'mchub:on', !on); snd(p, 'random.click'); if (!on) { snd(p, ['record.mall', 'record.blocks', 'record.chirp'][Math.floor(Math.random() * 3)]); bar(p, '§bТелевизор включён — идут мультики!'); } else bar(p, '§7Телевизор выключен'); return; }
      if (kind === 'neon') { const c = safe(() => b.permutation.getState('mchub:c'), 0); setState(b, 'mchub:c', (c + 1) % 4); snd(p, 'random.click', 1.4); return; }
      if (kind === 'fridge') { snd(p, 'random.chestopen', 1.3); if (dayMark(posKey(b), 'mchub_fridge') || creative(p)) { const f = FOOD[Math.floor(Math.random() * FOOD.length)]; give(p, f, 1 + Math.floor(Math.random() * 2)); bar(p, '§aТы достал еду из холодильника!'); } else bar(p, '§7Холодильник пуст. Завтра там снова будет еда.'); return; }
      if (kind === 'stove') { const out = COOK[iid]; if (out && takeHeld(p, 1)) { give(p, out, 1); snd(p, 'random.fizz', 1.2); for (let k = 0; k < 4; k++) ptc(b.dimension, 'minecraft:basic_smoke_particle', { x: b.location.x + 0.5, y: b.location.y + 1.1, z: b.location.z + 0.5 }); bar(p, '§6Готово! Приятного аппетита'); } else bar(p, '§7Возьми в руку сырую еду и нажми на плиту'); return; }
      if (kind === 'sink') { if (iid === 'minecraft:bucket' && takeHeld(p, 1)) { give(p, 'minecraft:water_bucket', 1); snd(p, 'bucket.fill_water'); } else if (iid === 'minecraft:glass_bottle' && takeHeld(p, 1)) { give(p, 'minecraft:potion', 1); snd(p, 'bottle.fill'); } else { snd(p, 'bucket.empty_water', 1.3); bar(p, '§bТы помыл руки!'); } for (let k = 0; k < 4; k++) ptc(b.dimension, 'minecraft:water_splash_particle', { x: b.location.x + 0.5, y: b.location.y + 1, z: b.location.z + 0.5 }); return; }
      if (kind === 'bath') { fx(p, 'regeneration', 300, 1); snd(p, 'bucket.empty_water'); for (let k = 0; k < 10; k++) ptc(b.dimension, 'minecraft:basic_bubble_particle', { x: b.location.x + Math.random(), y: b.location.y + 0.7, z: b.location.z + Math.random() }); bar(p, '§bТы принял ванну — здоровье восстанавливается'); return; }
      if (kind === 'shower') { unfx(p, 'poison'); unfx(p, 'wither'); safe(() => p.extinguishFire()); snd(p, 'bucket.empty_water', 0.9); for (let k = 0; k < 14; k++) system.runTimeout(() => ptc(b.dimension, 'minecraft:water_splash_particle', { x: b.location.x + 0.5 + Math.random() * 0.4 - 0.2, y: b.location.y + 1.4, z: b.location.z + 0.5 + Math.random() * 0.4 - 0.2 }), k * 3); bar(p, '§bОсвежающий душ!'); return; }
      if (kind === 'pc') return computer(p);
      if (kind === 'bookshelf') { snd(p, 'item.book.page_turn'); say(p, '§e📖 ' + FACTS[Math.floor(Math.random() * FACTS.length)]); return; }
      if (kind === 'plant') { ptc(b.dimension, 'minecraft:villager_happy', { x: b.location.x + 0.5, y: b.location.y + 1, z: b.location.z + 0.5 }); if (dayMark(posKey(b), 'mchub_plant') || creative(p)) { give(p, FLOWERS[Math.floor(Math.random() * FLOWERS.length)], 1); bar(p, '§aЦветок полит и подарил тебе цветок!'); } else bar(p, '§aЦветок полит! Новый цветок будет завтра'); return; }
      if (kind === 'table') { if (it && (/cooked|bread|apple|cookie|pie|stew|potato|carrot|melon|cake|steak/.test(iid)) && takeHeld(p, 1)) { fx(p, 'saturation', 10, 1); snd(p, 'random.burp'); bar(p, '§aЗа столом вкуснее! Ты наелся досыта'); } else bar(p, '§7Нажми на стол с едой в руке'); return; }
      if (kind === 'banner') { snd(p, 'raid.horn', 1.3); for (let k = 0; k < 6; k++) ptc(b.dimension, 'minecraft:totem_particle', { x: b.location.x + 0.5, y: b.location.y + 1.5 + k * 0.2, z: b.location.z + 0.5 }); return; }
      if (kind === 'knight') { fx(p, 'resistance', 1200, 0); snd(p, 'armor.equip_iron'); bar(p, '§7Рыцарь даёт тебе защиту на минуту'); return; }
      if (kind === 'fountain') { if (iid === 'minecraft:gold_nugget' && takeHeld(p, 1)) { fx(p, 'luck', 6000, 0); fx(p, 'speed', 600, 0); snd(p, 'random.orb', 1.4); ptc(b.dimension, 'minecraft:totem_particle', { x: b.location.x + 0.5, y: b.location.y + 1.2, z: b.location.z + 0.5 }); bar(p, '§eЖелание загадано! Тебе повезёт'); } else bar(p, '§7Брось монетку: нажми на фонтан с золотым самородком'); return; }
      if (kind === 'gazebo') return buildGazebo(p, b);
    });
  }
  const hello = 'Мебель и декор: всё в творческом (вкладка «Конструкции») и на верстаке. Нажми на мебель — она что-то делает!';
  function scriptPart() { return { id: 'deco:script', script: body(DECO_SCRIPT), ui: true, hello }; }

  // ---------- лифт и конвейер ----------
  function machinePart(kind) {
    const at = atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], TEX = 'mchub_deco_m_' + kind, id = 'mchub:' + kind, info = {}, flip = [];
    const model = MD[kind](), g = geo('mchub_' + kind, model, at);
    const mat = { '*': { texture: TEX, render_method: 'alpha_test' } };
    const comps = { 'minecraft:geometry': 'geometry.mchub_' + kind, 'minecraft:material_instances': mat, 'minecraft:destructible_by_mining': { seconds_to_destroy: 1.5 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 6 }, 'minecraft:map_color': kind === 'elevator' ? '#c8c8c8' : '#3a3a40' };
    let desc = {}, perms;
    if (kind === 'conveyor') {
      mat.belt = { texture: 'mchub_belt', render_method: 'opaque' };
      comps['minecraft:collision_box'] = { origin: [-8, 0, -8], size: [16, 6, 16] }; comps['minecraft:selection_box'] = { origin: [-8, 0, -8], size: [16, 6, 16] };
      desc = { traits: { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 0 } } }; perms = ROT;
      const fr = 8, c = MC.canvas(16, 16 * fr), x = c.getContext('2d');
      for (let f = 0; f < fr; f++) { x.fillStyle = '#202024'; x.fillRect(0, f * 16, 16, 16); for (let k = -1; k < 3; k++) { const y0 = ((k * 8 - f * 2) % 16 + 16) % 16; x.fillStyle = '#f5c542'; for (let i = 0; i < 4; i++) { x.fillRect(4 + i, f * 16 + (y0 + i) % 16, 1, 2); x.fillRect(11 - i, f * 16 + (y0 + i) % 16, 1, 2); } } x.fillStyle = '#34343a'; for (let yy = 0; yy < 16; yy += 4) x.fillRect(0, f * 16 + (yy + 16 - f * 2 % 4) % 16, 16, 1); }
      rp['textures/blocks/mchub_belt.png'] = MC.canvasPNG(c); terrain.mchub_belt = { textures: 'textures/blocks/mchub_belt' };
      flip.push({ flipbook_texture: 'textures/blocks/mchub_belt', atlas_tile: 'mchub_belt', ticks_per_frame: 2 });
      bp['recipes/mchub_conveyor.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], pattern: ['LLL', 'IRI'], key: { L: { item: 'minecraft:leather' }, I: { item: 'minecraft:iron_ingot' }, R: { item: 'minecraft:redstone' } }, result: { item: id, count: 6 } } });
      lang.push('tile.' + id + '.name=Конвейер'); info[id] = 'Лента едет туда, куда ты смотрел, когда ставил блок. Везёт вещи и тебя (присядь, чтобы стоять на месте).';
    } else {
      comps['minecraft:light_emission'] = 4;
      bp['recipes/mchub_elevator.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], pattern: ['III', 'IEI', 'III'], key: { I: { item: 'minecraft:iron_ingot' }, E: { item: 'minecraft:ender_pearl' } }, result: { item: id, count: 2 } } });
      lang.push('tile.' + id + '.name=Лифт'); info[id] = 'Поставь лифты друг над другом на разных этажах. Встань на лифт: прыжок — вверх, присесть — вниз.';
    }
    const B0 = { description: Object.assign({ identifier: id, menu_category: { category: 'construction' } }, desc), components: comps }; if (perms) B0.permutations = perms;
    bp['blocks/mchub_' + kind + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 });
    blocks[id] = { sound: 'metal' };
    rp['models/blocks/mchub_' + kind + '.geo.json'] = geoFile([g]);
    rp['textures/blocks/' + TEX + '.png'] = MC.canvasPNG(at.cv); terrain[TEX] = { textures: 'textures/blocks/' + TEX };
    return { id: 'deco:' + kind, bp, rp, terrain, blocks, lang, info, flip };
  }

  // ---------- регистрация ----------
  const infoOf = parts => Object.assign({}, ...parts.map(p => p.info || {}));
  for (const mid in MODS) {
    const m = MODS[mid];
    const parts = () => [scriptPart(), seatPart(), furniturePart(m.keys, m.tint)].map(p => Object.assign(p, { hello: m.hello }));
    AD.ext[mid] = { parts, how: m.hello + ' Как сесть: нажми на стул, кресло, скамейку или трон; встать — присядь.', get info() { return infoOf(parts()); } };
  }
  const MECH = {
    'm-elevator': { kind: 'elevator', src: 'elevator', hello: 'Лифты: поставь блоки «Лифт» друг над другом на разных этажах (или железные блоки, как раньше). Встань на лифт: прыжок — вверх, присесть — вниз.' },
    'm-conveyor': { kind: 'conveyor', src: 'conveyor', hello: 'Конвейеры: блок «Конвейер» (или пурпурная глазурованная керамика, как раньше) везёт вещи и тебя по стрелке.' }
  };
  for (const mid in MECH) {
    const m = MECH[mid];
    const parts = () => [{ id: 'mod:' + mid, script: AD.modSrc(m.src) }, machinePart(m.kind)].map(p => Object.assign(p, { hello: m.hello }));
    AD.ext[mid] = { parts, how: m.hello + ' Блок лежит в творческом (вкладка «Конструкции») и крафтится на верстаке.', get info() { return infoOf(parts()); } };
  }
  DECO.atlas = atlas; DECO.geo = geo; DECO.fitModel = fitModel;
})();
