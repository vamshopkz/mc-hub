'use strict';
// Мод «Жёлтые коридоры»: «Жёлтая дверь» (или трещина в стене) роняет тебя в огромный лабиринт жёлтых комнат —
// своё место в измерении Края (как Луна, только с другой стороны). Лабиринт строится скриптом кусками 16×16 вокруг игрока:
// мокрый ковёр, обои с плинтусом, потолочная плитка, гудящие и мигающие лампы, тёмные зоны с Охотником (боится света),
// ящики с припасами, записки-подсказки (куда идти к выходу), двери «ВЫХОД» с зелёной табличкой и тайные трещины.
(function () {
  const AD = MC.addons, DECO = MC.deco, HL = MC.halls = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';

  // ---------- текстуры 16×16 ----------
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  const rgb = (r, g, b) => 'rgb(' + cl(r) + ',' + cl(g) + ',' + cl(b) + ')';
  const px16 = (fn, seed) => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng(seed); for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { x.fillStyle = fn(i, y, r); x.fillRect(i, y, 1, 1); } return c; };
  // обои: жёлтые, тонкие полосы и мелкий узор
  const paper = (i, y, r) => { const n = (r() - 0.5) * 9; let v = [204, 184, 94]; if (i % 4 === 0) v = [186, 166, 80]; else if (i % 4 === 2 && y % 4 === 1) v = [218, 200, 114]; return rgb(v[0] + n, v[1] + n, v[2] + n * 0.6); };
  const TEX = {
    halls_wallpaper: () => px16(paper, 'hwall'),
    halls_baseboard: () => px16((i, y, r) => y === 11 ? rgb(92, 76, 40) : y >= 12 ? (y === 15 ? rgb(150, 138, 104) : rgb(214 + (r() - 0.5) * 8, 204 + (r() - 0.5) * 8, 170)) : paper(i, y, r), 'hbase'),
    halls_carpet: () => px16((i, y, r) => { const n = (r() - 0.5) * 18, wet = Math.hypot(i - 4.3, (y - 11) * 1.4) < 2.6 + r() * 0.8 || Math.hypot((i - 12) * 1.3, y - 4.5) < 2 + r() * 0.8, b = wet ? [154, 136, 68] : [172, 152, 78]; return rgb(b[0] + n, b[1] + n, b[2] + n * 0.5); }, 'hcarp'),
    halls_ceiling: () => px16((i, y, r) => { if (i === 0 || y === 0) return rgb(176, 168, 136); const q = r(); return q > 0.9 ? rgb(170, 164, 140) : rgb(218 + (q - 0.5) * 8, 210 + (q - 0.5) * 8, 180); }, 'hceil'),
    halls_crack: () => { const c = px16(paper, 'hwall'), x = c.getContext('2d'); let cx = 8; for (let y = 0; y < 16; y++) { cx += [0, 1, -1, 0, 1, -1, -1, 1][y % 8]; x.fillStyle = '#1a1408'; x.fillRect(cx, y, y > 3 && y < 12 ? 2 : 1, 1); x.fillStyle = '#5a4a22'; x.fillRect(cx - 1, y, 1, 1); } return c; },
    // зелёная табличка «выход»: бегущий человечек и стрелка
    halls_exit_sign: () => {
      const c = MC.canvas(16, 16), x = c.getContext('2d'); x.fillStyle = '#1f9a4a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#0e5a28'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 15, 16, 1); x.fillRect(0, 0, 1, 16); x.fillRect(15, 0, 1, 16);
      x.fillStyle = '#ffffff';
      for (const [a, b, w, h] of [[4, 3, 2, 2], [3, 5, 4, 1], [2, 6, 1, 1], [7, 6, 1, 1], [4, 6, 2, 3], [3, 9, 4, 1], [3, 10, 1, 1], [6, 10, 1, 1], [2, 11, 1, 2], [7, 11, 1, 2]]) x.fillRect(a, b, w, h);
      for (let r = 4; r <= 12; r++) { const w = 4 - Math.abs(r - 8); if (w > 0) x.fillRect(10, r, w, 1); }
      x.fillRect(8, 7, 2, 3);
      return c;
    },
    halls_note_paper: () => { const c = px16((i, y, r) => rgb(238 + (r() - 0.5) * 8, 230 + (r() - 0.5) * 8, 204), 'hnote'), x = c.getContext('2d'), r = MC.rng('hnote2'); x.fillStyle = '#3a3a6a'; for (let y = 3; y < 14; y += 2) { const w = 6 + Math.floor(r() * 8); x.fillRect(1 + Math.floor(r() * 2), y, w, 1); } x.fillStyle = 'rgba(150,120,60,.35)'; x.fillRect(9, 10, 5, 4); return c; }
  };
  HL.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]()); // для картинок в приложении

  // ---------- модели (перед к +z) ----------
  const MD = HL.models = {
    // лампа висит под потолком: корпус и светящийся рассеиватель снизу
    lamp: on => [B(-0.45, 0.88, -0.22, 0.9, 0.12, 0.44, 'c:#d8d4c8'), B(-0.42, 0.86, -0.19, 0.84, 0.02, 0.38, on ? 'n:#fffbe6' : 'c:#7a786c'), B(-0.45, 0.85, -0.22, 0.9, 0.03, 0.03, 'c:#b0aca0'), B(-0.45, 0.85, 0.19, 0.9, 0.03, 0.03, 'c:#b0aca0'), B(-0.03, 0.86, -0.18, 0.06, 0.01, 0.36, on ? 'n:#fff4c0' : 'c:#6a685c')],
    // «Жёлтая дверь» — вход в коридоры
    door: () => [B(-0.5, 0, -0.5, 0.1, 1.85, 0.22, 'c:#8a7440'), B(0.4, 0, -0.5, 0.1, 1.85, 0.22, 'c:#8a7440'), B(-0.4, 1.75, -0.5, 0.8, 0.1, 0.22, 'c:#8a7440'), B(-0.4, 0, -0.46, 0.8, 1.75, 0.08, 'c:#d8c26a'), B(-0.32, 0.98, -0.38, 0.64, 0.66, 0.02, 'c:#c4ae56'), B(-0.32, 0.14, -0.38, 0.64, 0.7, 0.02, 'c:#c4ae56'), B(0.24, 0.86, -0.38, 0.08, 0.08, 0.08, 'c:#f0c83a'), B(-0.5, 0, -0.5, 1, 0.03, 0.26, 'c:#5a4a26')],
    // дверь «ВЫХОД»: металлическая, с ручкой-штангой и светящейся табличкой
    exit: () => [B(-0.5, 0, -0.5, 0.1, 1.5, 0.2, 'c:#4a4e50'), B(0.4, 0, -0.5, 0.1, 1.5, 0.2, 'c:#4a4e50'), B(-0.4, 1.42, -0.5, 0.8, 0.1, 0.2, 'c:#4a4e50'), B(-0.4, 0, -0.46, 0.8, 1.42, 0.07, 'c:#6f8278'), B(-0.3, 0.68, -0.38, 0.6, 0.05, 0.06, 'c:#d0d0d0'), B(-0.14, 1.0, -0.39, 0.28, 0.3, 0.01, 'c:#9ad0e0'), B(-0.36, 1.55, -0.47, 0.72, 0.3, 0.12, { pz: 'halls_exit_sign', side: 'c:#e8e8e8' })],
    // записка на стене (спина к стене)
    note: () => [B(-0.22, 0.2, -0.5, 0.44, 0.56, 0.015, { pz: 'halls_note_paper', side: 'c:#e8e0c8' }), B(-0.03, 0.7, -0.49, 0.06, 0.06, 0.04, 'c:#d62828')],
    // картонный ящик: закрытый (с припасами) и открытый (пустой)
    box: full => full
      ? [B(-0.36, 0, -0.3, 0.72, 0.56, 0.6, 'c:#b88a4a'), B(-0.37, 0.545, -0.05, 0.74, 0.03, 0.1, 'c:#d8c8a0'), B(-0.37, 0.25, 0.295, 0.74, 0.3, 0.012, 'c:#a87a3a'), B(-0.18, 0.28, 0.3, 0.26, 0.16, 0.012, 'c:#f0ead8'), B(-0.3, 0.1, 0.3, 0.1, 0.06, 0.012, 'c:#c02a2a')]
      : [B(-0.36, 0, -0.3, 0.72, 0.5, 0.6, 'c:#b88a4a'), B(-0.33, 0.49, -0.27, 0.66, 0.02, 0.54, 'c:#4a3418'), B(-0.36, 0.5, 0.28, 0.72, 0.24, 0.02, 'c:#a87a3a'), B(-0.36, 0.5, -0.3, 0.72, 0.24, 0.02, 'c:#a87a3a'), B(-0.38, 0.5, -0.3, 0.02, 0.18, 0.6, 'c:#c09050'), B(0.36, 0.5, -0.3, 0.02, 0.18, 0.6, 'c:#c09050')]
  };

  // кожа Охотника: будто из старых грязных обоев, тёмные пустые глаза
  HL.hunterSkin = function () {
    const c = MC.canvas(64, 64), x = c.getContext('2d'), r = MC.rng('hunter');
    const paint = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let i = x0; i < x0 + w; i++) { const n = (r() - 0.5) * 14; let v = [126, 108, 54]; if (i % 4 === 0) v = [100, 86, 42]; if (r() < 0.07) v = [40, 32, 16]; x.fillStyle = rgb(v[0] + n, v[1] + n, v[2] + n * 0.5); x.fillRect(i, y, 1, 1); } };
    paint(0, 0, 32, 16); paint(0, 16, 56, 16); paint(16, 48, 32, 16);
    // лицо (голова спереди 8..15 × 8..15): тёмные глаза с белой точкой, маленький рот
    x.fillStyle = '#0e0b06'; x.fillRect(9, 11, 2, 2); x.fillRect(13, 11, 2, 2); x.fillRect(11, 14, 2, 1);
    x.fillStyle = '#ffffff'; x.fillRect(9, 11, 1, 1); x.fillRect(13, 11, 1, 1);
    x.fillStyle = 'rgba(60,40,20,.5)'; x.fillRect(9, 13, 1, 2); x.fillRect(14, 13, 1, 2); // подтёки под глазами
    return c;
  };

  // ---------- блоки ----------
  const PART_IDS = { wallpaper: 'Жёлтые обои', baseboard: 'Обои с плинтусом', carpet: 'Мокрый ковёр', ceiling: 'Потолочная плитка', crack: 'Трещина в стене' };
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_halls';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
    const block = (k, name, comps, o) => {
      o = o || {}; const id = P + 'halls_' + k, desc = Object.assign({ identifier: id, menu_category: { category: o.cat || 'construction' } }, o.desc || {});
      const B0 = { description: desc, components: Object.assign({ 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 4 } }, comps) };
      if (o.perms) B0.permutations = o.perms;
      bp['blocks/mchub_hl_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'stone' }; lang.push('tile.' + id + '.name=' + name);
      bp['recipes/mchub_hl_' + k + '.json'] = shapeless(id + '_recipe', o.rec, id, o.n);
    };
    // стены, пол и потолок — целые кубики (их в лабиринте десятки тысяч: так телефон не тормозит)
    const cube = (k, map, sound, rec, n) => {
      const t = 'mchub_hl_' + k; rp['textures/blocks/' + t + '.png'] = MC.canvasPNG(TEX['halls_' + k]()); terrain[t] = { textures: 'textures/blocks/' + t };
      block(k, PART_IDS[k], { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: t, render_method: 'opaque' } }, 'minecraft:map_color': map }, { sound, rec, n, hard: k === 'carpet' ? 0.8 : 1.2 });
    };
    cube('wallpaper', '#ccb85e', 'wood', [['minecraft:paper', 2], ['minecraft:yellow_dye', 1], ['minecraft:stone', 1]], 4);
    cube('baseboard', '#ccb85e', 'wood', [[P + 'halls_wallpaper', 2], ['minecraft:stick', 1]], 2);
    cube('carpet', '#aa964c', 'cloth', [['minecraft:white_wool', 2], ['minecraft:yellow_dye', 1], ['minecraft:kelp', 1]], 4);
    cube('ceiling', '#dad2b4', 'stone', [['minecraft:stone', 2], ['minecraft:bone_meal', 1], ['minecraft:paper', 1]], 4);
    cube('crack', '#ccb85e', 'stone', [[P + 'halls_wallpaper', 1], ['minecraft:flint', 1], ['minecraft:ender_pearl', 1]], 1);
    // 3D-блоки
    const g3 = (k, model, max) => { descs.push(DECO.geo('mchub_hl_' + k, DECO.fitModel(model, max || 1.8), at)); return 'geometry.mchub_hl_' + k; };
    const FULL = { origin: [-8, 0, -8], size: [16, 16, 16] };
    const gl = g3('lamp', MD.lamp(true)), glo = g3('lamp_off', MD.lamp(false));
    block('lamp', 'Гудящая лампа', {
      'minecraft:geometry': gl, 'minecraft:material_instances': mat, 'minecraft:light_emission': 15, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-8, 13, -8], size: [16, 3, 16] }, 'minecraft:map_color': '#fffbe6'
    }, { desc: { traits: TRAIT, states: { 'mchub:on': [true, false] } }, perms: ROT.concat([{ condition: "!q.block_state('mchub:on')", components: { 'minecraft:geometry': glo, 'minecraft:light_emission': 0 } }]), hard: 0.4, sound: 'glass', rec: [['minecraft:glass_pane', 1], ['minecraft:glowstone_dust', 2], ['minecraft:iron_nugget', 2]], n: 2 });
    block('door', 'Жёлтая дверь', {
      'minecraft:geometry': g3('door', MD.door(), 1.86), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#d8c26a'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 1.5, sound: 'wood', rec: [['minecraft:stick', 4], ['minecraft:yellow_dye', 1], ['minecraft:ender_pearl', 1]] });
    block('exit', 'Дверь «ВЫХОД»', {
      'minecraft:geometry': g3('exit', MD.exit(), 1.86), 'minecraft:material_instances': mat, 'minecraft:light_emission': 9, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#1f9a4a'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 2, sound: 'metal', rec: [['minecraft:iron_ingot', 4], ['minecraft:green_dye', 1], ['minecraft:glowstone_dust', 1], ['minecraft:ender_pearl', 1]] });
    block('note', 'Записка', {
      'minecraft:geometry': g3('note', MD.note()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-6, 3, -6], size: [12, 10, 12] }, 'minecraft:map_color': '#efe8d0'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 0.2, sound: 'wood', rec: [['minecraft:paper', 1], ['minecraft:ink_sac', 1]], n: 2 });
    const gb = g3('box', MD.box(true)), gbo = g3('box_open', MD.box(false));
    block('box', 'Ящик с припасами', {
      'minecraft:geometry': gbo, 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-6, 0, -6], size: [12, 9, 12] }, 'minecraft:selection_box': { origin: [-6, 0, -6], size: [12, 9, 12] }, 'minecraft:map_color': '#b88a4a'
    }, { desc: { traits: TRAIT, states: { 'mchub:full': [false, true] } }, perms: ROT.concat([{ condition: "q.block_state('mchub:full')", components: { 'minecraft:geometry': gb } }]), hard: 0.5, sound: 'wood', rec: [['minecraft:paper', 3], ['minecraft:string', 1]] });
    rp['models/blocks/mchub_halls.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'halls:blocks', bp, rp, terrain, blocks, lang };
  }

  // ---------- предметы: миндальная вода и фонарик ----------
  const pix = (rows, pal, dy) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y + (dy || 0), 1, 1); } }); return c; };
  HL.icons = {
    almond_water: () => pix(['.......oo.......', '.......cc.......', '......owwo......', '......owwo......', '.....owwwwo.....', '....owwwwwwo....', '...owllllllwo...', '...olllllllllo..', '...olyyyyyyylo..', '...olybbbbbylo..', '...olyyyyyyylo..', '...ollllllllo...', '....ollllllo....', '.....oooooo.....'].map(s => s.slice(0, 16)), { o: '#3a3a4a', c: '#8a5a2a', w: '#e8f4fa', l: '#f0e2b8', y: '#f8f0d8', b: '#c89a5a' }, 1),
    flashlight: () => pix(['...........oo...', '..ooooooooogyo..', '.obbbbbbbbbgyyo.', '.obrbbbbbbbgyyo.', '.obbbbbbbbbgyyo.', '..ooooooooogyo..', '...........oo...'], { o: '#101014', b: '#2a2a30', r: '#d62828', g: '#8a8a94', y: '#fff3a0' }, 5)
  };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {};
    const item = (k, name, cat, comps, rec) => {
      const n = 'mchub_hl_i_' + k; rp['textures/items/' + n + '.png'] = MC.canvasPNG(HL.icons[k]()); itex[n] = { textures: 'textures/items/' + n };
      bp['items/mchub_hl_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': n, 'minecraft:display_name': { value: name } }, comps) } });
      bp['recipes/mchub_hl_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + k + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: P + k, count: 1 } } });
    };
    item('almond_water', 'Миндальная вода', 'items', { 'minecraft:max_stack_size': 16, 'minecraft:food': { nutrition: 2, saturation_modifier: 0.6, can_always_eat: true, using_converts_to: 'minecraft:glass_bottle' }, 'minecraft:use_modifiers': { use_duration: 1.4, movement_modifier: 0.35 }, 'minecraft:use_animation': 'drink' }, [['minecraft:glass_bottle', 1], ['minecraft:sugar', 1], ['minecraft:wheat_seeds', 1]]);
    item('flashlight', 'Фонарик', 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:use_modifiers': { use_duration: 0.1 } }, [['minecraft:iron_ingot', 2], ['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:glowstone_dust', 1]]);
    return { id: 'halls:items', bp, rp, itex };
  }
  // жёлтый туман внутри коридоров
  function worldPart() { return { id: 'halls:world', rp: { 'fogs/mchub_halls_fog.json': J(MC.fx.fog('mchub:halls_fog', '#5a5028', 6, 34, true)) } }; }
  const HUNTER = { id: P + 'halls_hunter', name: 'Охотник', geo: 'humanoid', health: 30, speed: 0.27, hostile: true, damage: 4, egg: ['#9a8440', '#6a5a2a'], loot: [[P + 'almond_water', 0, 1]], recipe: [['minecraft:egg', 1], [P + 'halls_wallpaper', 2], ['minecraft:ink_sac', 1]] };

  // ================= скрипт коридоров =================
  function HALLS_SCRIPT() {
    const X0 = -784, Z0 = -176, N = 22, Y = 70, END = 'minecraft:the_end', P = 'mchub:'; // 352×352 блока, пол на 69, потолок на 73
    const LEAD = sole('halls');
    const endDim = () => safe(() => world.getDimension('the_end'));
    const inHalls = e => !!e && e.dimension.id === END && e.location.x >= X0 - 24 && e.location.x < X0 + N * 16 + 24 && e.location.z >= Z0 - 24 && e.location.z < Z0 + N * 16 + 24;
    let SEED = null;
    const seed = () => { if (SEED === null) { let s = safe(() => world.getDynamicProperty('mchub_halls_seed')); if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('mchub_halls_seed', s)); } SEED = s; } return SEED; };
    const hash = (x, z, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((k | 0) + 1, 2246822519) ^ seed(); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const dark = (ci, cj) => hash(ci >> 1, cj >> 1, 300) < 0.24; // тёмные зоны 32×32: лампы почти не горят
    const open = (ci, cj) => hash(ci >> 1, cj >> 1, 301) < 0.18; // большие залы с колоннами
    const chunkOf = (x, z) => [Math.floor((x - X0) / 16), Math.floor((z - Z0) / 16)];
    const cellC = v => Math.floor(v / 4) * 4 + 2; // центр ячейки 4×4 (в координатах от X0/Z0)
    const putT = (d, x, y, z, id, st) => { const b = blockAt(d, x, y, z); if (!b) return false; try { if (st) b.setPermutation(BlockPermutation.resolve(id, st)); else b.setType(id); return true; } catch (e) { return false; } };
    const setState = (b, k, v) => { try { b.setPermutation(b.permutation.withState(k, v)); return true; } catch (e) { return false; } };
    const stateOf = (b, k, d) => safe(() => b.permutation.getState(k), d);
    const give = (p, id, n) => { try { const inv = p.getComponent('minecraft:inventory').container; const left = inv.addItem(new ItemStack(id, n || 1)); if (left) p.dimension.spawnItem(left, p.location); } catch (e) { } };
    const peaceful = () => /peaceful/i.test(String(safe(() => world.getDifficulty(), '')));
    const DIRS = ['north', 'south', 'east', 'west'];

    // выходы: в каждом квадрате 4×4 куска — дверь «ВЫХОД» с вероятностью 1/2
    let EXITS = null;
    function exits() {
      if (EXITS) return EXITS; EXITS = [];
      const NR = Math.ceil(N / 4);
      for (let rx = 0; rx < NR; rx++) for (let rz = 0; rz < NR; rz++) {
        if (hash(rx, rz, 500) > 0.5) continue;
        const ci = Math.min(N - 1, rx * 4 + Math.floor(hash(rx, rz, 501) * 4)), cj = Math.min(N - 1, rz * 4 + Math.floor(hash(rx, rz, 502) * 4));
        const a = 1 + Math.floor(hash(rx, rz, 503) * 3), b = Math.floor(hash(rx, rz, 504) * 4);
        EXITS.push({ ci, cj, a, b, x: X0 + ci * 16 + 4 * a + 1, z: Z0 + cj * 16 + 4 * b + 2 });
      }
      if (EXITS.length < 3) for (const [ci, cj] of [[4, 4], [17, 6], [9, 17]]) EXITS.push({ ci, cj, a: 2, b: 2, x: X0 + ci * 16 + 9, z: Z0 + cj * 16 + 10 });
      return EXITS;
    }
    const exitIn = (ci, cj) => exits().find(e => e.ci === ci && e.cj === cj);
    const nearestExit = (x, z) => { let best = null, bd = 1e9; for (const e of exits()) { const d = Math.hypot(e.x + 0.5 - x, e.z + 0.5 - z); if (d < bd) { bd = d; best = e; } } return best; };

    // ---------- один кусок 16×16: ячейки 4×4 (3 блока прохода + стена) ----------
    function genChunk(d, ci, cj) {
      const x0 = X0 + ci * 16, z0 = Z0 + cj * 16;
      if (!blockAt(d, x0, Y, z0) || !blockAt(d, x0 + 15, Y, z0 + 15) || !blockAt(d, x0 + 15, Y, z0) || !blockAt(d, x0, Y, z0 + 15)) return false;
      let rk = 0; const rn = () => hash(ci * 7 + 3, cj * 13 + 5, 1000 + (rk++));
      const r = k => hash(ci, cj, k);
      run(d, 'fill ' + x0 + ' ' + (Y - 2) + ' ' + z0 + ' ' + (x0 + 15) + ' ' + (Y - 1) + ' ' + (z0 + 15) + ' ' + P + 'halls_carpet');
      run(d, 'fill ' + x0 + ' ' + Y + ' ' + z0 + ' ' + (x0 + 15) + ' ' + (Y + 2) + ' ' + (z0 + 15) + ' air');
      run(d, 'fill ' + x0 + ' ' + (Y + 3) + ' ' + z0 + ' ' + (x0 + 15) + ' ' + (Y + 4) + ' ' + (z0 + 15) + ' ' + P + 'halls_ceiling');
      const dk = dark(ci, cj), op = open(ci, cj), ex = exitIn(ci, cj);
      // V[a][b] — стена по линии i=4a рядом с ячейкой (a,b) (a=0 — граница с соседом слева); H[a][b] — по линии j=4b. 0 стена, 1 проход, 2 дверной проём
      const V = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), H = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
      const blocked = (a, b) => !!ex && a === ex.a && b === ex.b; // у двери «ВЫХОД» стена за спиной
      // все ячейки куска связаны (случайное дерево), потом лишние проходы — чтобы были комнаты и петли
      const seen = new Set([0]), stack = [[0, 0]];
      while (stack.length) {
        const [a, b] = stack[stack.length - 1], nb = [];
        if (a > 0 && !seen.has((a - 1) * 4 + b) && !blocked(a, b)) nb.push([a - 1, b, V, a, b]);
        if (a < 3 && !seen.has((a + 1) * 4 + b) && !blocked(a + 1, b)) nb.push([a + 1, b, V, a + 1, b]);
        if (b > 0 && !seen.has(a * 4 + b - 1)) nb.push([a, b - 1, H, a, b]);
        if (b < 3 && !seen.has(a * 4 + b + 1)) nb.push([a, b + 1, H, a, b + 1]);
        if (!nb.length) { stack.pop(); continue; }
        const [na, nbb, E, ea, eb] = nb[Math.floor(rn() * nb.length)];
        E[ea][eb] = rn() < 0.3 ? 2 : 1; seen.add(na * 4 + nbb); stack.push([na, nbb]);
      }
      const pO = op ? 0.8 : 0.28, pD = op ? 0.1 : 0.2;
      for (let a = 1; a < 4; a++) for (let b = 0; b < 4; b++) if (!V[a][b] && !blocked(a, b)) { const q = rn(); V[a][b] = q < pO ? 1 : q < pO + pD ? 2 : 0; }
      for (let a = 0; a < 4; a++) for (let b = 1; b < 4; b++) if (!H[a][b]) { const q = rn(); H[a][b] = q < pO ? 1 : q < pO + pD ? 2 : 0; }
      // границы с соседями: хотя бы один проход на каждой стороне (край коридоров — сплошная стена)
      const gv = Math.floor(r(610) * 4), gh = Math.floor(r(630) * 4);
      for (let b = 0; b < 4; b++) { const q = r(600 + b); V[0][b] = ci === 0 ? 0 : b === gv || q < 0.35 ? 1 : q < 0.55 ? 2 : 0; }
      for (let a = 0; a < 4; a++) { const q = r(620 + a); H[a][0] = cj === 0 ? 0 : a === gh || q < 0.35 ? 1 : q < 0.55 ? 2 : 0; }
      const W = new Array(256).fill(0), at = (i, j) => i * 16 + j;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        W[at(4 * a, 4 * b)] = 1;
        for (let k = 1; k <= 3; k++) { const v = V[a][b], h = H[a][b]; W[at(4 * a, 4 * b + k)] = v === 1 ? 0 : v === 2 && k === 2 ? 2 : 1; W[at(4 * a + k, 4 * b)] = h === 1 ? 0 : h === 2 && k === 2 ? 2 : 1; }
      }
      // в больших залах часть колонн убираем
      if (op) for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) if (V[a][b - 1] === 1 && V[a][b] === 1 && H[a - 1][b] === 1 && H[a][b] === 1 && rn() < 0.55) W[at(4 * a, 4 * b)] = 0;
      if (ci === N - 1) for (let j = 0; j < 16; j++) W[at(15, j)] = 1;
      if (cj === N - 1) for (let i = 0; i < 16; i++) W[at(i, 15)] = 1;
      const LI = [0, 4, 8, 12].concat(ci === N - 1 ? [15] : []), LJ = [0, 4, 8, 12].concat(cj === N - 1 ? [15] : []), WP = P + 'halls_wallpaper';
      const runs = (get, put) => { let s = -1; for (let k = 0; k <= 16; k++) { const v = k < 16 && get(k); if (v && s < 0) s = k; if (!v && s >= 0) { put(s, k - 1); s = -1; } } };
      // одиночную колонну, которую и так зальёт поперечная стена, второй раз не заливаем (меньше команд)
      const wallAt = (i, j) => i >= 0 && j >= 0 && i < 16 && j < 16 && W[at(i, j)] === 1;
      for (const i of LI) {
        runs(k => W[at(i, k)] === 1 && !(LJ.indexOf(k) >= 0 && !wallAt(i, k - 1) && !wallAt(i, k + 1) && (wallAt(i - 1, k) || wallAt(i + 1, k))), (s, e) => run(d, 'fill ' + (x0 + i) + ' ' + Y + ' ' + (z0 + s) + ' ' + (x0 + i) + ' ' + (Y + 2) + ' ' + (z0 + e) + ' ' + WP));
        runs(k => W[at(i, k)] === 2, (s, e) => run(d, 'fill ' + (x0 + i) + ' ' + (Y + 2) + ' ' + (z0 + s) + ' ' + (x0 + i) + ' ' + (Y + 2) + ' ' + (z0 + e) + ' ' + WP));
      }
      for (const j of LJ) {
        runs(k => W[at(k, j)] === 1 && !(LI.indexOf(k) >= 0 && !wallAt(k - 1, j) && !wallAt(k + 1, j)), (s, e) => run(d, 'fill ' + (x0 + s) + ' ' + Y + ' ' + (z0 + j) + ' ' + (x0 + e) + ' ' + (Y + 2) + ' ' + (z0 + j) + ' ' + WP));
        runs(k => W[at(k, j)] === 2, (s, e) => run(d, 'fill ' + (x0 + s) + ' ' + (Y + 2) + ' ' + (z0 + j) + ' ' + (x0 + e) + ' ' + (Y + 2) + ' ' + (z0 + j) + ' ' + WP));
      }
      run(d, 'fill ' + x0 + ' ' + Y + ' ' + z0 + ' ' + (x0 + 15) + ' ' + Y + ' ' + (z0 + 15) + ' ' + P + 'halls_baseboard replace ' + WP);
      // лампы в центре ячеек
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const q = rn(), on = dk ? q < 0.16 : q < 0.84, none = dk ? q > 0.72 : q > 0.93; if (none) continue;
        putT(d, x0 + 4 * a + 2, Y + 2, z0 + 4 * b + 2, P + 'halls_lamp', { 'mchub:on': on, 'minecraft:cardinal_direction': rn() < 0.5 ? 'north' : 'east' });
      }
      // дверь «ВЫХОД» (у стены, лицом в комнату) и светлая лампа над ней
      if (ex) { putT(d, x0 + 4 * ex.a + 1, Y, z0 + 4 * ex.b + 2, P + 'halls_exit', { 'minecraft:cardinal_direction': 'east' }); putT(d, x0 + 4 * ex.a + 2, Y + 2, z0 + 4 * ex.b + 2, P + 'halls_lamp', { 'mchub:on': true, 'minecraft:cardinal_direction': 'north' }); }
      // ящик с припасами в углу комнаты
      if (r(40) < 0.26) { const i = 4 * Math.floor(r(41) * 4) + (r(43) < 0.5 ? 1 : 3), j = 4 * Math.floor(r(42) * 4) + (r(44) < 0.5 ? 1 : 3); if (i < 15 && j < 15) putT(d, x0 + i, Y, z0 + j, P + 'halls_box', { 'mchub:full': true, 'minecraft:cardinal_direction': DIRS[Math.floor(r(45) * 4)] }); }
      // записка на стене (на уровне глаз)
      if (r(50) < 0.32) for (let t = 0; t < 6; t++) { const a = Math.floor(r(51 + t) * 4), b = Math.floor(r(57 + t) * 4); if (V[a][b] !== 0 || (ex && ex.a === a && ex.b === b)) continue; putT(d, x0 + 4 * a + 1, Y + 1, z0 + 4 * b + 2, P + 'halls_note', { 'minecraft:cardinal_direction': 'east' }); break; }
      // тайная трещина в стене — выход домой
      if (r(70) < 0.07) for (let t = 0; t < 6; t++) { const a = 1 + Math.floor(r(71 + t) * 3), b = Math.floor(r(77 + t) * 4); if (V[a][b] !== 0 || (ex && ex.a === a && ex.b === b)) continue; putT(d, x0 + 4 * a, Y + 1, z0 + 4 * b + 2, P + 'halls_crack'); break; }
      return true;
    }
    let DONE = null, DIRTY = false;
    const done = () => { if (DONE === null) { const s = safe(() => world.getDynamicProperty('mchub_halls_done')); DONE = typeof s === 'string' && s.length === N * N ? s.split('') : new Array(N * N).fill('0'); } return DONE; };
    const FAIL = new Map();
    system.runInterval(() => { if (!LEAD()) return;
      const ps = players().filter(inHalls); if (!ps.length) return;
      const d = endDim(); if (!d) return;
      const D = done();
      for (const p of ps) {
        const [ci0, cj0] = chunkOf(p.location.x, p.location.z);
        let best = null, bd = 1e9;
        for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
          const ci = ci0 + a, cj = cj0 + b; if (ci < 0 || cj < 0 || ci >= N || cj >= N) continue;
          const k = ci * N + cj; if (D[k] === '1') continue; const f = FAIL.get(k); if (f !== undefined && T - f < 40) continue;
          const dd = a * a + b * b; if (dd < bd) { bd = dd; best = [ci, cj, k]; }
        }
        if (best) { if (genChunk(d, best[0], best[1])) { D[best[2]] = '1'; DIRTY = true; } else FAIL.set(best[2], T); return; }
      }
    }, 3);
    system.runInterval(() => { if (!LEAD()) return; if (DIRTY) { DIRTY = false; safe(() => world.setDynamicProperty('mchub_halls_done', done().join(''))); } }, 100);

    // ---------- вход и выход ----------
    const GO = new Set(), PEND = new Map();
    function spawnPoint() {
      let best = null, bd = -1;
      for (let t = 0; t < 30; t++) {
        const ci = 2 + Math.floor(Math.random() * (N - 4)), cj = 2 + Math.floor(Math.random() * (N - 4));
        const x = X0 + ci * 16 + 4 * Math.floor(Math.random() * 4) + 2, z = Z0 + cj * 16 + 4 * Math.floor(Math.random() * 4) + 2;
        const e = nearestExit(x, z), dd = e ? Math.hypot(e.x - x, e.z - z) : 99;
        if (dd > 56 && !dark(ci, cj)) return { x, z };
        if (dd > bd && !dark(ci, cj)) { bd = dd; best = { x, z }; }
      }
      return best || { x: X0 + 8 * 16 + 6, z: Z0 + 8 * 16 + 6 };
    }
    function enterHalls(p, how) {
      if (GO.has(p.id) || PEND.has(p.id)) return; GO.add(p.id);
      if (!inHalls(p)) { const L = p.location; safe(() => p.setDynamicProperty('mchub_halls_ret', JSON.stringify({ d: p.dimension.id, x: L.x, y: L.y, z: L.z }))); }
      run(p.dimension, 'camera "' + p.name + '" fade time 0.6 1.6 1.2 color 30 26 8');
      snd(p, how === 'crack' ? 'dig.stone' : 'random.door_open', 0.6);
      bar(p, how === 'crack' ? '§eТы протискиваешься сквозь трещину…' : how === 'inside' ? '§eПол уходит из-под ног…' : '§eДверь скрипит… пол уходит из-под ног…');
      system.runTimeout(() => {
        const q = spawnPoint(), d = endDim(); GO.delete(p.id); if (!d) return;
        fx(p, 'resistance', 300, 4); fx(p, 'slow_falling', 300, 0);
        try { p.teleport({ x: q.x + 0.5, y: Y + 0.1, z: q.z + 0.5 }, { dimension: d }); PEND.set(p.id, { x: q.x, z: q.z, t: 0, first: how }); } catch (e) { say(p, '§cНе получилось. Попробуй ещё раз.'); }
      }, 30);
    }
    function leaveHalls(p, how) {
      if (GO.has(p.id)) return; GO.add(p.id); PEND.delete(p.id);
      run(p.dimension, 'camera "' + p.name + '" fade time 0.5 1.0 0.8 color 255 255 255');
      snd(p, how === 'crack' ? 'dig.stone' : 'random.door_open', 1.2);
      bar(p, how === 'crack' ? '§eТы протискиваешься в трещину…' : '§aДверь «ВЫХОД» открывается…');
      system.runTimeout(() => {
        let q = null; try { q = JSON.parse(p.getDynamicProperty('mchub_halls_ret') || 'null'); } catch (e) { }
        if (!q) { const s = safe(() => world.getDefaultSpawnLocation(), { x: 0, y: 100, z: 0 }); q = { d: 'minecraft:overworld', x: s.x + 0.5, y: s.y > 300 ? 100 : s.y + 1, z: s.z + 0.5 }; fx(p, 'slow_falling', 300, 0); }
        fx(p, 'resistance', 100, 4);
        try { p.teleport({ x: q.x, y: q.y + 0.2, z: q.z }, { dimension: world.getDimension(q.d) }); } catch (e) { }
        GO.delete(p.id); FL.delete(p.id); unfx(p, 'night_vision');
        const n = (safe(() => p.getDynamicProperty('mchub_halls_wins'), 0) || 0) + (how === 'fail' ? 0 : 1); if (how !== 'fail') safe(() => p.setDynamicProperty('mchub_halls_wins', n));
        if (how !== 'fail') system.runTimeout(() => { snd(p, 'random.levelup', 1); say(p, '§aТы выбрался из Жёлтых коридоров! Побегов: ' + n + (how === 'crack' ? ' §7(через тайную трещину!)' : '')); give(p, P + 'almond_water', 1); give(p, 'minecraft:emerald', 2 + Math.min(4, n)); }, 20);
      }, 25);
    }
    // пока кусок под игроком строится — держим на месте; потом приветствие
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        const q = PEND.get(p.id); if (!q) continue; q.t += 5;
        const [ci, cj] = chunkOf(q.x, q.z);
        if (done()[ci * N + cj] === '1' && q.t >= 10) {
          safe(() => p.teleport({ x: q.x + 0.5, y: Y + 0.05, z: q.z + 0.5 }, { dimension: endDim() })); unfx(p, 'slow_falling'); PEND.delete(p.id);
          snd(p, 'ambient.cave', 0.7);
          const first = !safe(() => p.getDynamicProperty('mchub_halls_seen'), false);
          say(p, '§e Ты в Жёлтых коридорах. Гудят лампы, под ногами мокрый ковёр… Найди дверь «ВЫХОД» с зелёной табличкой. Записки на стенах подскажут, куда идти. В тёмных местах бродит Охотник — он боится света.');
          if (first) { safe(() => p.setDynamicProperty('mchub_halls_seen', true)); give(p, P + 'flashlight', 1); give(p, P + 'almond_water', 2); say(p, '§7В кармане нашлись фонарик и миндальная вода. Фонарик: возьми в руку и нажми «использовать».'); }
          continue;
        }
        if (q.t > 600) { PEND.delete(p.id); say(p, '§cКоридоры не успели построиться. Возвращаю домой.'); leaveHalls(p, 'fail'); continue; }
        if (inHalls(p) && p.location.y < Y - 0.5) { safe(() => p.teleport({ x: q.x + 0.5, y: Y + 0.1, z: q.z + 0.5 })); fx(p, 'slow_falling', 100, 0); }
      }
    }, 5);

    // ---------- нажатия на блоки ----------
    const LORE = ['Не стой долго в темноте.', 'Охотник боится света. Фонарик его слепит, а под лампами он еле ходит.', 'Миндальная вода лечит. Её прячут в ящиках и за плитками потолка.', 'Иногда в стене бывает трещина. Протиснись — и окажешься дома.', 'Слушай лампы: там, где они гудят, безопаснее.', 'Если лампы погасли — включи их, нажми на лампу.', 'Ковёр всегда мокрый. Никто не знает почему.', 'Я здесь уже 3 дня. Двери «ВЫХОД» правда есть!'];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    function where(p, tx, tz) {
      const L = p.location, dx = tx - L.x, dz = tz - L.z, need = Math.atan2(-dx, dz) * 180 / Math.PI;
      let dl = need - yawOf(p); while (dl > 180) dl -= 360; while (dl < -180) dl += 360;
      const side = dl > 0 ? 'справа' : 'слева', a = Math.abs(dl);
      return a < 25 ? 'прямо впереди' : a < 70 ? 'впереди ' + side : a < 115 ? side : a < 155 ? 'сзади ' + side : 'позади тебя';
    }
    function readNote(p, b) {
      if (!inHalls(b)) { say(p, '§f[Записка из Жёлтых коридоров] «' + pick(LORE) + '»'); snd(p, 'item.book.page_turn'); return; }
      const e = nearestExit(b.location.x + 0.5, b.location.z + 0.5); snd(p, 'item.book.page_turn');
      if (!e) { say(p, '§f[Записка] «' + pick(LORE) + '»'); return; }
      const n = Math.max(1, Math.round(Math.hypot(e.x + 0.5 - p.location.x, e.z + 0.5 - p.location.z)));
      const w = n % 10 === 1 && n % 100 !== 11 ? 'шаг' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'шага' : 'шагов';
      say(p, '§f[Записка] «Дверь «ВЫХОД» — ' + where(p, e.x + 0.5, e.z + 0.5) + ', примерно ' + n + ' ' + w + '. ' + pick(LORE) + '»');
    }
    const LOOT = [[P + 'almond_water', 1, 2, 0.75, 'Миндальная вода'], ['minecraft:bread', 1, 3, 0.5, 'Хлеб'], ['minecraft:torch', 2, 6, 0.35, 'Факелы'], [P + 'flashlight', 1, 1, 0.1, 'Фонарик'], [P + 'halls_note', 1, 2, 0.2, 'Записки'], ['minecraft:emerald', 1, 2, 0.15, 'Изумруды']];
    function openBox(p, b) {
      if (!stateOf(b, 'mchub:full', false)) { bar(p, '§7Ящик пустой.'); snd(p, 'dig.wood', 1.4); return; }
      setState(b, 'mchub:full', false); const got = [];
      for (const [id, a, c, ch, nm] of LOOT) if (Math.random() < ch) { const n = a + Math.floor(Math.random() * (c - a + 1)); give(p, id, n); got.push(nm + (n > 1 ? ' ×' + n : '')); }
      if (!got.length) { give(p, P + 'almond_water', 1); got.push('Миндальная вода'); }
      snd(p, 'random.chestopen'); bar(p, '§aВ ящике: ' + got.join(', '));
    }
    let TAKEN = null;
    const taken = () => { if (!TAKEN) { try { TAKEN = JSON.parse(safe(() => world.getDynamicProperty('mchub_halls_taken'), '[]') || '[]'); } catch (e) { TAKEN = []; } } return TAKEN; };
    function ceilingTap(p, b) {
      const L = b.location, k = L.x + ',' + L.z;
      if (inHalls(b) && hash(L.x, L.z, 700) < 0.06 && taken().indexOf(k) < 0) { const t = taken(); t.push(k); if (t.length > 300) t.shift(); safe(() => world.setDynamicProperty('mchub_halls_taken', JSON.stringify(t))); give(p, P + 'almond_water', 1); snd(p, 'random.pop', 0.8); bar(p, '§aЗа плиткой потолка что-то лежало: миндальная вода!'); return; }
      for (let n = 0; n < 5; n++) ptc(b.dimension, 'minecraft:basic_smoke_particle', { x: L.x + Math.random(), y: L.y - 0.1, z: L.z + Math.random() });
      snd(p, 'dig.gravel', 1.3); bar(p, '§7С потолка сыплется пыль…');
    }
    function knock(p, b) {
      snd(p, 'dig.wood', 0.7); bar(p, '§7Тук-тук…');
      if (inHalls(b) && Math.random() < 0.25) system.runTimeout(() => { snd(p, 'dig.wood', 0.5); bar(p, '§8…тук-тук. Кто-то постучал в ответ.'); }, 30);
    }
    onUse((p, b) => {
      const id = b.typeId; if (!/^mchub:halls_/.test(id)) return;
      if (id === P + 'halls_door') { if (p.isSneaking) return; if (inHalls(p)) { bar(p, '§eОтсюда так не выйти — ищи дверь «ВЫХОД» с зелёной табличкой.'); return; } enterHalls(p, 'door'); return; }
      if (id === P + 'halls_crack') { if (p.isSneaking) return; if (inHalls(p)) leaveHalls(p, 'crack'); else enterHalls(p, 'crack'); return; }
      if (id === P + 'halls_exit') { if (p.isSneaking) return; if (inHalls(p)) leaveHalls(p, 'exit'); else bar(p, '§aЭто выход из Жёлтых коридоров. Ты и так снаружи!'); return; }
      if (id === P + 'halls_lamp') { const on = stateOf(b, 'mchub:on', true); setState(b, 'mchub:on', !on); snd(p, 'random.click', on ? 0.8 : 1.2); bar(p, on ? '§7Лампа выключена' : '§eЛампа гудит и светит'); return; }
      if (id === P + 'halls_note') { readNote(p, b); return; }
      if (id === P + 'halls_box') { openBox(p, b); return; }
      if (held(p)) return; // дальше — только пустой рукой
      if (id === P + 'halls_wallpaper' || id === P + 'halls_baseboard') { knock(p, b); return; }
      if (id === P + 'halls_ceiling') { ceilingTap(p, b); return; }
      if (id === P + 'halls_carpet') { snd(p, 'mob.slime.small', 0.8); bar(p, '§7Ковёр мокрый и хлюпает.'); }
    });

    // ---------- фонарик ----------
    const FL = new Map(), BAT = new Map();
    const batOf = p => { let v = BAT.get(p.id); if (v === undefined) { v = safe(() => p.getDynamicProperty('mchub_fl_bat'), 100); if (typeof v !== 'number') v = 100; BAT.set(p.id, v); } return v; };
    const isFl = it => !!it && it.typeId === P + 'flashlight';
    function flOff(p, why) { FL.delete(p.id); unfx(p, 'night_vision'); if (why) bar(p, why); safe(() => p.setDynamicProperty('mchub_fl_bat', batOf(p))); }
    try {
      world.afterEvents.itemUse.subscribe(ev => {
        const p = ev.source, it = ev.itemStack; if (!p || !isFl(it)) return;
        if (FL.has(p.id)) { flOff(p, '§7Фонарик выключен'); snd(p, 'random.click', 0.9); return; }
        if (batOf(p) < 5) { bar(p, '§cБатарейка села. Подожди — фонарик сам подзарядится.'); return; }
        FL.set(p.id, true); snd(p, 'random.click', 1.5); bar(p, '§eФонарик включён §7(' + Math.round(batOf(p)) + '%)');
      });
    } catch (e) { }
    // миндальная вода
    const drank = (p, it) => { if (!it || it.typeId !== P + 'almond_water') return; for (const e of ['darkness', 'blindness', 'nausea', 'slowness', 'weakness', 'poison']) unfx(p, e); fx(p, 'regeneration', 140, 1); snd(p, 'random.burp', 1.2); bar(p, '§aМиндальная вода: тебе сразу стало лучше.'); };
    try { world.afterEvents.itemCompleteUse.subscribe(ev => drank(ev.source, ev.itemStack)); } catch (e) { }
    // Охотник схватил
    try {
      world.afterEvents.entityHurt.subscribe(ev => {
        const v = ev.hurtEntity, s = ev.damageSource && ev.damageSource.damagingEntity;
        if (!v || v.typeId !== 'minecraft:player' || !s || s.typeId !== P + 'halls_hunter') return;
        run(v.dimension, 'camerashake add "' + v.name + '" 0.35 0.5 positional'); bar(v, '§cОхотник тебя схватил! Беги к свету или включи фонарик!');
      });
    } catch (e) { }

    // ---------- жизнь в коридорах ----------
    const IN = new Set(), SAID = new Map();
    const hunters = (d, L, r) => safe(() => d.getEntities({ type: P + 'halls_hunter', location: L, maxDistance: r }), []);
    const litAt = (d, x, z) => { const b = blockAt(d, X0 + cellC(x - X0), Y + 2, Z0 + cellC(z - Z0)); return !!b && b.typeId === P + 'halls_lamp' && stateOf(b, 'mchub:on', false) === true; };
    function trySpawnHunter(p) {
      const d = p.dimension, L = p.location;
      if (hunters(d, L, 40).length) return false;
      for (let t = 0; t < 8; t++) {
        const ang = Math.random() * Math.PI * 2, dist = 12 + Math.random() * 6;
        const cx = X0 + cellC(Math.floor(L.x + Math.cos(ang) * dist) - X0), cz = Z0 + cellC(Math.floor(L.z + Math.sin(ang) * dist) - Z0);
        const f = blockAt(d, cx, Y - 1, cz), a1 = blockAt(d, cx, Y, cz), a2 = blockAt(d, cx, Y + 1, cz);
        if (!f || f.typeId !== P + 'halls_carpet' || !isAir(a1) || !isAir(a2) || litAt(d, cx, cz)) continue;
        const e = safe(() => d.spawnEntity(P + 'halls_hunter', { x: cx + 0.5, y: Y, z: cz + 0.5 }));
        if (e) { snd(p, 'ambient.cave', 0.6); bar(p, '§8…где-то рядом шаги. Охотник вышел на охоту!'); return true; }
      }
      return false;
    }
    function flicker(p) {
      const d = p.dimension, L = p.location, x = X0 + cellC(Math.floor(L.x - X0) + Math.floor((Math.random() - 0.5) * 20)), z = Z0 + cellC(Math.floor(L.z - Z0) + Math.floor((Math.random() - 0.5) * 20));
      const b = blockAt(d, x, Y + 2, z); if (!b || b.typeId !== P + 'halls_lamp' || stateOf(b, 'mchub:on', false) !== true) return;
      setState(b, 'mchub:on', false); snd(p, 'random.click', 1.8);
      const [ci, cj] = chunkOf(x, z), long = dark(ci, cj) && Math.random() < 0.4;
      system.runTimeout(() => { const q = blockAt(d, x, Y + 2, z); if (q && q.typeId === P + 'halls_lamp') setState(q, 'mchub:on', true); }, long ? 60 + Math.floor(Math.random() * 60) : 3 + Math.floor(Math.random() * 6));
    }
    try { world.afterEvents.playerSpawn.subscribe(ev => { const p = ev.player; if (IN.has(p.id)) { IN.delete(p.id); run(p.dimension, 'fog "' + p.name + '" remove mchub_halls'); } FL.delete(p.id); PEND.delete(p.id); }); } catch (e) { }
    let K = 0; // счётчик прогонов (раз в 10 тиков)
    system.runInterval(() => { if (!LEAD()) return;
      K++; const ps = players();
      for (const p of ps) {
        // фонарик: светит, пока в руке и есть заряд
        if (FL.has(p.id)) {
          let bat = batOf(p) - 0.5; BAT.set(p.id, Math.max(0, bat));
          if (!isFl(held(p))) flOff(p, '§7Фонарик выключен (убран из руки)');
          else if (bat <= 0) flOff(p, '§cБатарейка села. Подожди — фонарик сам подзарядится.');
          else {
            fx(p, 'night_vision', 240, 0);
            if (K % 4 === 0) bar(p, '§eФонарик §7' + Math.round(bat) + '%');
            const hits = safe(() => p.getEntitiesFromViewDirection({ maxDistance: 16 }), []);
            for (const h of hits || []) { const e = h.entity || h; if (e && e.typeId === P + 'halls_hunter') { fx(e, 'slowness', 60, 6); fx(e, 'weakness', 60, 3); if (K % 2 === 0) { bar(p, '§bОхотник ослеплён фонариком!'); snd(p, 'mob.endermen.portal', 0.5); } } }
          }
        } else { const v = batOf(p); if (v < 100 && K % 2 === 0) BAT.set(p.id, Math.min(100, v + 1)); }
        if (!inHalls(p)) { if (IN.has(p.id)) { IN.delete(p.id); run(p.dimension, 'fog "' + p.name + '" remove mchub_halls'); } continue; }
        if (!IN.has(p.id)) { IN.add(p.id); run(p.dimension, 'fog "' + p.name + '" push mchub:halls_fog mchub_halls'); }
        if (PEND.has(p.id) || GO.has(p.id)) continue;
        const L = p.location, [ci, cj] = chunkOf(L.x, L.z);
        // за пределами: под полом, над потолком или за краем — возвращаем в ближайшую комнату
        if (L.y < Y - 4 || L.y > Y + 6 || ci < 0 || cj < 0 || ci >= N || cj >= N) {
          const nx = X0 + cellC(Math.max(0, Math.min(N * 16 - 4, Math.floor(L.x - X0)))), nz = Z0 + cellC(Math.max(0, Math.min(N * 16 - 4, Math.floor(L.z - Z0))));
          if (nx - X0 > N * 16 - 3) continue;
          safe(() => p.teleport({ x: nx + 0.5, y: Y + 0.1, z: nz + 0.5 })); fx(p, 'slow_falling', 60, 0); bar(p, '§eКоридоры не отпускают… Ищи дверь «ВЫХОД».'); continue;
        }
        // гул ламп
        if (K % 6 === 0 && litAt(p.dimension, L.x, L.z)) safe(() => p.playSound('beacon.ambient', { volume: 0.35, pitch: 0.55 }));
        // мигание
        if (Math.random() < 0.06) flicker(p);
        // мокрый ковёр хлюпает под ногами
        const v = safe(() => p.getVelocity(), { x: 0, y: 0, z: 0 });
        if (Math.hypot(v.x, v.z) > 0.08) { const f = blockAt(p.dimension, L.x, L.y - 0.5, L.z); if (f && f.typeId === P + 'halls_carpet') safe(() => p.playSound('mob.slime.small', { volume: 0.25, pitch: 1.5 })); }
        // темнота и Охотник
        if (dark(ci, cj) && !litAt(p.dimension, L.x, L.z)) {
          const s = SAID.get(p.id); if (!s || T - s > 1200) { SAID.set(p.id, T); bar(p, '§8Здесь лампы не горят… Включи фонарик или лампы — Охотник боится света.'); }
          if (K % 2 === 0 && !peaceful() && Math.random() < 0.14) trySpawnHunter(p);
        }
      }
      // Охотники: под лампой еле ходят, без игроков рядом исчезают; эндермены коридорам не нужны
      {
        const d = endDim(), hs = players().filter(inHalls); if (!d || !hs.length) return;
        const C = { x: X0 + N * 8, y: Y, z: Z0 + N * 8 };
        for (const h of hunters(d, C, N * 16)) {
          const L = h.location, near = hs.some(p => Math.hypot(p.location.x - L.x, p.location.z - L.z) < 56);
          if (!near) { safe(() => h.remove()); continue; }
          if (litAt(d, L.x, L.z)) fx(h, 'slowness', 15, 3);
        }
        if (K % 10 === 0) for (const e of safe(() => d.getEntities({ type: 'minecraft:enderman', location: C, maxDistance: N * 16 }), [])) safe(() => e.remove());
      }
    }, 10);
  }

  const HELLO = 'Жёлтые коридоры: поставь «Жёлтую дверь» и нажми на неё — провалишься в бесконечные жёлтые комнаты. Ищи дверь «ВЫХОД»!';
  const HOW = 'Всё лежит в творческом (поиск «Жёлт», «ВЫХОД», «Фонарик») и крафтится на верстаке. Поставь «Жёлтую дверь» (4 палки, жёлтый краситель и жемчуг Края) и нажми на неё — ты провалишься в Жёлтые коридоры: огромный лабиринт 350×350 блоков с мокрым ковром, обоями и гудящими лампами. Он строится вокруг тебя, пока ты ходишь. В первый раз в кармане окажутся фонарик и миндальная вода. Чтобы выбраться, найди дверь «ВЫХОД» с зелёной табличкой и нажми на неё — вернёшься туда, откуда пришёл, с наградой. Записки на стенах подсказывают, где ближайший выход. Есть и тайный путь: трещина в стене. В тёмных зонах бродит Охотник: он боится света — под лампами еле ходит, а фонарик его слепит. Нажми на лампу — она включится или выключится. В ящиках и за плитками потолка прячется миндальная вода: она лечит. На мирной сложности Охотник не появляется.';
  const INFO = {
    'mchub:halls_door': 'Жёлтая дверь: нажми — провалишься в Жёлтые коридоры. Выход — дверь «ВЫХОД».',
    'mchub:halls_exit': 'Дверь «ВЫХОД» с зелёной табличкой: нажми в коридорах — вернёшься домой с наградой.',
    'mchub:halls_crack': 'Трещина в стене — тайный проход: снаружи ведёт в коридоры, из коридоров — домой.',
    'mchub:halls_lamp': 'Гудящая лампа: светит, гудит и иногда мигает. Нажми — включится или выключится.',
    'mchub:halls_note': 'Записка: нажми — прочитаешь подсказку. В коридорах подскажет, где ближайший выход.',
    'mchub:halls_box': 'Ящик с припасами: нажми — внутри миндальная вода, хлеб, факелы, а иногда фонарик.',
    'mchub:halls_wallpaper': 'Жёлтые обои — стены коридоров. Постучи пустой рукой… вдруг кто-то ответит.',
    'mchub:halls_baseboard': 'Обои с плинтусом — нижний ряд стены.',
    'mchub:halls_carpet': 'Мокрый ковёр: хлюпает под ногами.',
    'mchub:halls_ceiling': 'Потолочная плитка. В коридорах за некоторыми плитками спрятана миндальная вода — нажми.',
    'mchub:almond_water': 'Миндальная вода: выпей — лечит и снимает темноту, тошноту и слабость.',
    'mchub:flashlight': 'Фонарик: возьми в руку и нажми «использовать». В темноте всё видно, Охотник слепнет. Заряд копится сам.',
    'mchub:halls_hunter': 'Охотник бродит в тёмных Жёлтых коридорах. Боится света: лампы и фонарик его замедляют.'
  };
  MC.eggs.LOOK[P + 'halls_hunter'] = { base: '#9a8440', spot: '#6a5a2a', stripes: '#7a6a32', eyes: '#111111', smile: '#111111' };
  MC.eggs.INFO[P + 'halls_hunter'] = INFO['mchub:halls_hunter'];
  AD.ext['m-halls'] = {
    parts: () => [{ id: 'halls:script', script: body(HALLS_SCRIPT) }, blocksPart(), itemsPart(), worldPart(), AD.mobPart(HUNTER, HL.hunterSkin())].map(p => Object.assign(p, { hello: HELLO })),
    how: HOW,
    info: INFO
  };
  HL.HELLO = HELLO;
})();
