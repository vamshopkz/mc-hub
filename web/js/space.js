'use strict';
// Мод «Космос и Луна»: космический портал уносит на Луну (своё место в измерении Края, далеко от дракона).
// Луна строится скриптом: лунная пыль, камень, тёмные «моря», кратеры, горы по краю, светящиеся кристаллы, лунный сыр.
// Низкая гравитация, кислород и скафандр, лунная база под стеклянным куполом, луноход, флаг и Земля в чёрном небе.
(function () {
  const AD = MC.addons, M = MC.art.MOD, DECO = MC.deco, SP = MC.space = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';

  // ---------- текстуры 16×16 ----------
  const px16 = (fn, seed) => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng(seed); for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { x.fillStyle = fn(i, y, r); x.fillRect(i, y, 1, 1); } return c; };
  const grey = v => { v = Math.max(0, Math.min(255, Math.round(v))); return 'rgb(' + v + ',' + v + ',' + Math.min(255, v + 3) + ')'; };
  const TEX = {
    moon_dust: () => px16((i, y, r) => { const n = r(); return grey(196 + (n - 0.5) * 22 - (n > 0.93 ? 40 : 0)); }, 'mdust'),
    moon_rock: () => { const c = px16((i, y, r) => grey(142 + (r() - 0.5) * 26), 'mrock'), x = c.getContext('2d'); for (const [cx, cy, rr] of [[4, 5, 2.4], [11, 10, 3], [12, 3, 1.5], [3, 12, 1.6]]) for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { const d = Math.hypot(i - cx, y - cy); if (d < rr) { x.fillStyle = grey(112 + (i - cx + y - cy) * 6); x.fillRect(i, y, 1, 1); } else if (d < rr + 1) { x.fillStyle = grey(168); x.fillRect(i, y, 1, 1); } } return c; },
    moon_basalt: () => px16((i, y, r) => grey(70 + (r() - 0.5) * 22), 'mbas'),
    base_floor: () => px16((i, y, r) => { const e = i === 0 || y === 0, f = i === 15 || y === 15, riv = (i === 2 || i === 13) && (y === 2 || y === 13); return riv ? '#e8ecf2' : e ? '#d4d8e0' : f ? '#7a7e88' : (i + y) % 8 === 0 ? '#a8acb6' : '#b8bcc6'; }, 'mfloor')
  };
  SP.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]()); // для картинок в приложении (сцена мода)

  // ---------- Земля в небе (128×128, края прозрачные) ----------
  SP.earth = function () {
    const S = 128, c = MC.canvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data, N = MC.noise('earth'), fb = (a, b, o) => MC.fbm(N, a, b, o || 4);
    const L = [-0.55, 0.35, 0.76], R = 54;
    for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) {
      const nx = (i + 0.5 - S / 2) / R, ny = -(y + 0.5 - S / 2) / R, r2 = nx * nx + ny * ny, k = (y * S + i) * 4;
      const rr = Math.sqrt(r2);
      if (rr > 1) { // атмосфера вокруг
        const g = Math.max(0, 1 - (rr - 1) / 0.13); if (g <= 0) continue;
        d[k] = 120; d[k + 1] = 180; d[k + 2] = 255; d[k + 3] = Math.round(200 * g * g); continue;
      }
      const nz = Math.sqrt(1 - r2), lon = Math.atan2(nx, nz) + 0.9, lat = Math.asin(ny);
      const u = lon * 1.7, v = lat * 1.9;
      const land = fb(u + 10, v + 3, 5), cloud = fb(u * 1.6 + 40, v * 2.6, 4);
      let col;
      if (Math.abs(lat) > 1.18) col = [238, 244, 250];
      else if (land > 0.56) { const dry = fb(u * 2 + 5, v * 2 + 9, 3); col = Math.abs(lat) < 0.45 && dry > 0.55 ? [214, 186, 120] : land > 0.68 ? [96, 132, 70] : [70, 140, 70]; }
      else { const deep = Math.max(0, 0.56 - land) * 2.2; col = [24, 82 - deep * 30, 178 - deep * 40]; }
      if (cloud > 0.62) { const t = Math.min(1, (cloud - 0.62) * 5); col = col.map(v0 => v0 + (250 - v0) * t); }
      const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), sh = 0.16 + 0.84 * Math.pow(lit, 0.8), rim = Math.pow(1 - nz, 3) * 0.6;
      d[k] = Math.min(255, col[0] * sh + 60 * rim); d[k + 1] = Math.min(255, col[1] * sh + 110 * rim); d[k + 2] = Math.min(255, col[2] * sh + 200 * rim); d[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  };
  // звёздное небо Края (Луна находится в Крае)
  SP.stars = function () {
    const S = 128, c = MC.canvas(S, S), x = c.getContext('2d'), r = MC.rng('stars-end');
    x.fillStyle = '#04050c'; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 90; k++) { const a = Math.floor(r() * S), b = Math.floor(r() * S), t = r(); x.fillStyle = t > 0.9 ? '#fff6d8' : t > 0.75 ? '#cfe0ff' : 'rgba(255,255,255,' + (0.35 + t * 0.5) + ')'; x.fillRect(a, b, 1, 1); if (t > 0.95) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); } }
    return c;
  };

  // ---------- 3D-модели блоков (перед к +z) ----------
  const MD = SP.models = {
    portal: () => [B(-.5, 0, -.5, 1, .12, 1, 'c:#3a3a48'), B(-.42, .12, -.42, .84, .02, .84, 'n:#3ad1ff'), B(-.5, .12, -.08, .12, 1.12, .16, 'c:#c8ccd6'), B(.38, .12, -.08, .12, 1.12, .16, 'c:#c8ccd6'), B(-.5, 1.24, -.08, 1, .12, .16, 'c:#c8ccd6'), B(-.38, .14, -.02, .76, 1.08, .04, 'portal'), B(-.47, .5, .08, .06, .06, .02, 'n:#3aff7a'), B(.41, .5, .08, .06, .06, .02, 'n:#3aff7a'), B(-.06, 1.28, .08, .12, .06, .02, 'n:#ff4040')],
    station: () => [B(-.42, 0, -.32, .84, .1, .64, 'c:#5a5a64'), B(-.38, .1, -.24, .32, .86, .32, 'c:#3a6ad8'), B(.06, .1, -.24, .32, .86, .32, 'c:#3a6ad8'), B(-.36, .96, -.22, .28, .06, .28, 'c:#c8c8d0'), B(.08, .96, -.22, .28, .06, .28, 'c:#c8c8d0'), B(-.3, .22, .08, .6, .42, .1, 'c:#2a2a30'), B(-.2, .5, .18, .12, .08, .01, 'n:#3aff7a'), B(.02, .5, .18, .18, .08, .01, 'n:#3ad1ff'), B(-.2, .3, .18, .4, .1, .01, 'c:#f5c542'), B(-.22, 1.0, -.1, .44, .06, .06, '#aaaaaa')],
    crystal: () => [B(-.3, 0, -.3, .6, .08, .6, 'c:#8e8e8c'), B(-.1, .05, -.1, .2, .85, .2, 'n:#9ae8ff'), B(.12, .05, .02, .14, .52, .14, 'n:#c8f4ff'), B(-.3, .05, .06, .12, .4, .12, 'n:#7ad0ff'), B(-.06, .05, -.32, .12, .46, .12, 'n:#b0ecff'), B(.14, .05, -.24, .1, .3, .1, 'n:#e0faff')],
    cheese: (bite) => { const W = 'c:#ffd23a', l = [B(-.42, 0, -.38, .84, .52, .2, W), B(-.42, 0, -.18, .84, .4, .2, W), B(-.42, 0, .02, .84, .28, .2, W), B(-.42, 0, .22, .84, .16, .16, W)]; if (bite) l.splice(0, 2, B(-.42, 0, -.38, .5, .52, .2, W), B(-.42, 0, -.18, .5, .4, .2, W)); for (const [y, z] of [[.3, -.32], [.12, -.1], [.08, .1], [.32, -.2]]) { l.push(B(-.43, y, z, .02, .08, .08, 'c:#d89a10')); l.push(B(.41 - (bite ? .34 : 0), y - .05, z + .02, .02, .07, .07, 'c:#d89a10')); } l.push(B(-.2, .52, -.34, .1, .01, .1, 'c:#d89a10')); return l; },
    flag: () => [B(-.04, 0, -.04, .08, 1.6, .08, 'c:#dcdcdc'), B(-.07, 1.6, -.07, .14, .1, .14, 'c:#f5c542'), B(.04, 1.0, -.01, .7, .46, .02, 'c:#2a5ad8'), B(.28, 1.15, .01, .16, .16, .02, 'n:#ffe14d'), B(.33, 1.1, .01, .06, .26, .02, 'n:#ffe14d'), B(.23, 1.2, .01, .26, .06, .02, 'n:#ffe14d'), B(-.2, 0, -.2, .4, .06, .4, 'c:#9a9a9a')],
    rover: () => {
      const l = [B(-.6, .38, -.9, 1.2, .22, 1.8, 'c:#dcdcdc'), B(-.55, .6, -.6, 1.1, .05, .9, 'c:#b8bcc6'), B(-.28, .65, -.05, .56, .12, .5, 'c:#3a3a3a'), B(-.28, .77, .38, .56, .4, .08, 'c:#3a3a3a'), B(-.62, .95, -.95, 1.24, .04, .75, 'c:#2a3ad8'), B(-.06, .65, -.7, .08, .3, .08, '#888888'), B(.3, .6, .55, .06, .55, .06, '#888888'), B(.12, 1.12, .4, .42, .05, .42, 'c:#eeeeee'), B(.3, 1.17, .58, .06, .12, .06, 'n:#ff4040'), B(-.5, .45, .9, .2, .1, .04, 'n:#fff3a0'), B(.3, .45, .9, .2, .1, .04, 'n:#fff3a0')];
      for (const z of [-.72, -.02, .68]) for (const xx of [-.76, .61]) { l.push(B(xx, .07, z - .17, .15, .34, .34, 'c:#2a2a2a')); l.push(B(xx + (xx < 0 ? -.01 : .14), .17, z - .07, .02, .14, .14, 'c:#9a9aa4')); }
      return l;
    }
  };

  // ---------- блоки ----------
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_space';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
    const shaped = (id, pat, key, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id }, tags: ['crafting_table'], pattern: pat, key, result: { item: out, count: n || 1 } } });
    const block = (k, name, comps, o) => {
      o = o || {}; const id = P + k, desc = Object.assign({ identifier: id, menu_category: { category: o.cat || 'construction' } }, o.desc || {});
      const B0 = { description: desc, components: Object.assign({ 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1.2 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 4 } }, comps) };
      if (o.perms) B0.permutations = o.perms;
      bp['blocks/mchub_sp_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'stone' }; lang.push('tile.' + id + '.name=' + name);
    };
    // земля Луны — целые кубики (это грунт), с текстурами
    const cube = (k, name, map, recipe) => {
      const t = 'mchub_sp_' + k; rp['textures/blocks/' + t + '.png'] = MC.canvasPNG(TEX[k]()); terrain[t] = { textures: 'textures/blocks/' + t };
      block(k, name, { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: t, render_method: 'opaque' } }, 'minecraft:map_color': map }, { cat: k === 'base_floor' ? 'construction' : 'nature', hard: k === 'moon_dust' ? 0.6 : 1.5, sound: k === 'moon_dust' ? 'sand' : k === 'base_floor' ? 'metal' : 'stone' });
      bp['recipes/mchub_sp_' + k + '.json'] = recipe;
    };
    cube('moon_dust', 'Лунная пыль', '#c4c4c0', shapeless(P + 'moon_dust_recipe', [['minecraft:gravel', 1], ['minecraft:bone_meal', 1]], P + 'moon_dust', 2));
    cube('moon_rock', 'Лунный камень', '#8e8e8c', shapeless(P + 'moon_rock_recipe', [['minecraft:stone', 1], ['minecraft:bone_meal', 1]], P + 'moon_rock', 2));
    cube('moon_basalt', 'Лунный базальт', '#4a4a50', shapeless(P + 'moon_basalt_recipe', [['mchub:moon_rock', 2], ['minecraft:coal', 1]], P + 'moon_basalt', 2));
    cube('base_floor', 'Пол лунной базы', '#b8bcc6', shapeless(P + 'base_floor_recipe', [['minecraft:iron_ingot', 1], ['mchub:moon_rock', 2]], P + 'base_floor', 4));
    // 3D-блоки
    const g3 = (k, model) => { descs.push(DECO.geo('mchub_sp_' + k, DECO.fitModel(model, 1.8), at)); return 'geometry.mchub_sp_' + k; };
    block('space_portal', 'Космический портал', {
      'minecraft:geometry': g3('space_portal', MD.portal()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 12, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-8, 0, -8], size: [16, 2, 16] }, 'minecraft:selection_box': { origin: [-8, 0, -8], size: [16, 16, 16] }, 'minecraft:map_color': '#3ad1ff'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 3, sound: 'metal' });
    bp['recipes/mchub_sp_portal.json'] = shaped(P + 'space_portal_recipe', ['GEG', 'ODO', 'OOO'], { G: { item: 'minecraft:glowstone_dust' }, E: { item: 'minecraft:ender_pearl' }, D: { item: 'minecraft:diamond' }, O: { item: 'minecraft:obsidian' } }, P + 'space_portal', 1);
    block('oxygen_station', 'Кислородная станция', {
      'minecraft:geometry': g3('oxygen_station', MD.station()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 7, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-7, 0, -6], size: [14, 16, 12] }, 'minecraft:selection_box': { origin: [-7, 0, -6], size: [14, 16, 12] }, 'minecraft:map_color': '#3a6ad8'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 2, sound: 'metal' });
    bp['recipes/mchub_sp_station.json'] = shaped(P + 'oxygen_station_recipe', ['IGI', 'IKI', 'III'], { I: { item: 'minecraft:iron_ingot' }, G: { item: 'minecraft:glass' }, K: { item: 'minecraft:kelp' } }, P + 'oxygen_station', 1);
    block('moon_crystal', 'Лунный кристалл', {
      'minecraft:geometry': g3('moon_crystal', MD.crystal()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 12, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-5, 0, -5], size: [10, 14, 10] }, 'minecraft:loot': 'loot_tables/blocks/mchub_moon_crystal.json', 'minecraft:map_color': '#9ae8ff'
    }, { cat: 'nature', hard: 0.8, sound: 'amethyst_cluster' });
    bp['loot_tables/blocks/mchub_moon_crystal.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: P + 'moon_crystal_shard', weight: 1, functions: [{ function: 'set_count', count: { min: 1, max: 3 } }] }] }] });
    bp['recipes/mchub_sp_crystal.json'] = shapeless(P + 'moon_crystal_recipe', [[P + 'moon_crystal_shard', 3], ['minecraft:glowstone_dust', 1]], P + 'moon_crystal', 1);
    g3('moon_cheese_bite', MD.cheese(true));
    block('moon_cheese', 'Лунный сыр', {
      'minecraft:geometry': g3('moon_cheese', MD.cheese(false)), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-7, 0, -6], size: [14, 9, 12] }, 'minecraft:selection_box': { origin: [-7, 0, -6], size: [14, 9, 12] }, 'minecraft:map_color': '#ffd23a'
    }, { desc: { traits: TRAIT, states: { 'mchub:bite': [0, 1] } }, perms: ROT.concat([{ condition: "q.block_state('mchub:bite') == 1", components: { 'minecraft:geometry': 'geometry.mchub_sp_moon_cheese_bite' } }]), cat: 'nature', hard: 0.4, sound: 'wood' });
    bp['recipes/mchub_sp_cheese.json'] = shapeless(P + 'moon_cheese_recipe', [['minecraft:wheat', 2], ['minecraft:sugar', 1], ['minecraft:yellow_dye', 1]], P + 'moon_cheese', 1);
    block('moon_flag', 'Флаг на Луне', {
      'minecraft:geometry': g3('moon_flag', MD.flag()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-2, 0, -2], size: [4, 16, 4] }, 'minecraft:selection_box': { origin: [-4, 0, -4], size: [8, 16, 8] }, 'minecraft:map_color': '#2a5ad8'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 0.6, sound: 'wood' });
    bp['recipes/mchub_sp_flag.json'] = shapeless(P + 'moon_flag_recipe', [['minecraft:stick', 1], ['minecraft:white_wool', 1], ['minecraft:blue_dye', 1]], P + 'moon_flag', 1);
    rp['models/blocks/mchub_space.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'space:blocks', bp, rp, terrain, blocks, lang };
  }

  // ---------- предметы: скафандр, баллон, осколок кристалла ----------
  const ICON = {
    helmet: ['................', '................', '....oooooooo....', '...owwwwwwwwo...', '..owwyyyyyywwo..', '..owyyyyyyyywo..', '..owyyaayyyywo..', '..owyyyyyyyywo..', '..owwyyyyyywwo..', '..owwwwwwwwwwo..', '...owwrrrrwwo...', '....oooooooo....'],
    suit: ['................', '...oooo..oooo...', '..owwwwooowwwo..', '.owwwwwwwwwwwwo.', '.owwwwrrrrwwwwo.', '.owwwwwbbwwwwwo.', '.owo.owwwwo.owo.', '.owo.owwwwo.owo.', '.ooo.owwwwo.ooo.', '.....owwwwo.....', '.....owwwwo.....', '.....oooooo.....'],
    pants: ['................', '...oooooooooo...', '...owwwwwwwwo...', '...owwrrrrwwo...', '...owwwwwwwwo...', '...owwwoowwwo...', '...owwwoowwwo...', '...owwwoowwwo...', '...owwwoowwwo...', '...owwwoowwwo...', '...ooooooooo....'],
    boots: ['................', '................', '................', '................', '..oooo....oooo..', '..owwo....owwo..', '..owwo....owwo..', '..owwo....owwo..', '..owwwo...owwwo.', '..owwwwo..owwwwo', '..orrrro..orrrro', '..oooooo..oooooo'],
    tank: ['................', '......oooo......', '.....oggggo.....', '......oooo......', '.....obbbbo.....', '....obaabbbo....', '....obabbbbo....', '....obabbbbo....', '....obbbbbbo....', '....obbwwbbo....', '....obbwwbbo....', '....obbbbbbo....', '....obbbbbbo....', '.....oooooo.....'],
    shard: ['................', '................', '........o.......', '.......oco......', '......occco.....', '......ocwco.....', '.....occwcco....', '.....occcbco....', '.....ocbcbco....', '......occco.....', '.......oco......', '........o.......']
  };
  const ICOL = { o: '#3a3a44', w: '#f2f4f8', y: '#f5c542', a: '#fff6c8', r: '#ff7a1a', b: '#3a6ad8', g: '#c8c8d0', c: '#9ae8ff' };
  const ICOL2 = { shard: { o: '#2a6a8a', c: '#9ae8ff', w: '#ffffff', b: '#5ac0e8' }, tank: { b: '#3a6ad8', a: '#8ab0ff', w: '#ffffff', g: '#c8c8d0', o: '#1a2a5a' } };
  const icon = k => { const c = MC.canvas(16, 16), x = c.getContext('2d'), pal = Object.assign({}, ICOL, ICOL2[k] || {}); ICON[k].forEach((row, y) => { for (let i = 0; i < row.length; i++) if (pal[row[i]] && row[i] !== '.') { x.fillStyle = pal[row[i]]; x.fillRect(i, y + 2, 1, 1); } }); return c; };
  SP.icon = icon;
  // броня 64×32: белый скафандр, оранжевые полоски, золотое стекло шлема, синий баллон за спиной
  function suitTex(layer) {
    const c = MC.canvas(64, 32), x = c.getContext('2d'), r = MC.rng('suit' + layer);
    const face = (u, v, w, h, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let col = f ? f(i, j, w, h) : null; if (!col) { const k = r(); col = k < 0.08 ? '#dfe3ea' : '#f2f4f8'; if (i === 0 || j === 0) col = '#ffffff'; if (i === w - 1 || j === h - 1) col = '#c4c8d0'; } x.fillStyle = col; x.fillRect(u + i, v + j, 1, 1); } };
    const box = (u, v, w, h, d, front, back) => { face(u + d, v, w, d); face(u + d + w, v, w, d); face(u, v + d, d, h); face(u + d, v + d, w, h, front); face(u + d + w, v + d, d, h); face(u + 2 * d + w, v + d, w, h, back); };
    if (layer === 1) {
      box(0, 0, 8, 8, 8, (i, j) => (j >= 2 && j <= 5 && i >= 1 && i <= 6) ? (i === 2 && j === 3 ? '#fff6c8' : '#e0a820') : null); // шлем со стеклом
      box(16, 16, 8, 12, 4, (i, j) => j === 3 ? '#ff7a1a' : (j >= 5 && j <= 7 && i >= 2 && i <= 5) ? (j === 6 && i === 3 ? '#3aff7a' : '#3a3a44') : null, (i, j) => (i >= 1 && i <= 6 && j >= 1 && j <= 9) ? (i === 1 || i === 6 ? '#2a4aa8' : '#3a6ad8') : null); // грудь с пультом, баллон на спине
      box(40, 16, 4, 12, 4, (i, j) => j === 8 ? '#ff7a1a' : null); // рукава
      box(0, 16, 4, 12, 4, (i, j) => j >= 9 ? (j === 9 ? '#ff7a1a' : '#9aa0aa') : null); // ботинки
    } else {
      box(16, 16, 8, 12, 4, (i, j) => j === 10 ? '#ff7a1a' : null);
      box(0, 16, 4, 12, 4, (i, j) => j === 5 ? '#ff7a1a' : null);
    }
    return c;
  }
  SP.suitTex = suitTex;
  const SUIT = {
    space_helmet: { n: 'Шлем скафандра', slot: 'slot.armor.head', geo: 'helmet', vis: 'helmet', layer: 1, prot: 2, ic: 'helmet', pat: ['WWW', 'WGW'], key: { W: 'minecraft:white_wool', G: 'minecraft:glass' } },
    space_suit: { n: 'Скафандр', slot: 'slot.armor.chest', geo: 'chestplate', vis: 'chest', layer: 1, prot: 5, ic: 'suit', pat: ['W W', 'WTW', 'WWW'], key: { W: 'minecraft:white_wool', T: 'mchub:oxygen_tank' } },
    space_pants: { n: 'Штаны скафандра', slot: 'slot.armor.legs', geo: 'leggings', vis: 'leg', layer: 2, prot: 4, ic: 'pants', pat: ['WWW', 'W W', 'W W'], key: { W: 'minecraft:white_wool' } },
    space_boots: { n: 'Лунные ботинки', slot: 'slot.armor.feet', geo: 'boots', vis: 'boot', layer: 1, prot: 2, ic: 'boots', pat: ['W W', 'I I'], key: { W: 'minecraft:white_wool', I: 'minecraft:iron_ingot' } }
  };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {}, lang = [];
    const item = (k, name, ic, cat, comps) => { const n = 'mchub_sp_i_' + k; rp['textures/items/' + n + '.png'] = MC.canvasPNG(icon(ic)); itex[n] = { textures: 'textures/items/' + n }; bp['items/mchub_sp_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': n, 'minecraft:display_name': { value: name } }, comps) } }); };
    const recipe = (k, j) => { bp['recipes/mchub_sp_i_' + k + '.json'] = J(j); };
    for (const l of [1, 2]) rp['textures/models/armor/mchub_space_' + l + '.png'] = MC.canvasPNG(suitTex(l));
    for (const k in SUIT) {
      const A = SUIT[k], id = P + k;
      item(k, A.n, A.ic, 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:wearable': { slot: A.slot, protection: A.prot }, 'minecraft:durability': { max_durability: 400 }, 'minecraft:tags': { tags: ['minecraft:is_armor'] } });
      rp['attachables/mchub_sp_' + k + '.json'] = J({ format_version: '1.8.0', 'minecraft:attachable': { description: { identifier: id, materials: { default: 'armor', enchanted: 'armor_enchanted' }, textures: { default: 'textures/models/armor/mchub_space_' + A.layer, enchanted: 'textures/misc/enchanted_item_glint' }, geometry: { default: 'geometry.humanoid.armor.' + A.geo }, scripts: { parent_setup: 'variable.' + A.vis + '_layer_visible = 0.0;' }, render_controllers: ['controller.render.armor'] } } });
      const key = {}; for (const c in A.key) key[c] = { item: A.key[c] };
      recipe(k, { format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], pattern: A.pat, key, result: { item: id, count: 1 } } });
    }
    item('oxygen_tank', 'Баллон кислорода', 'tank', 'equipment', { 'minecraft:max_stack_size': 16, 'minecraft:use_modifiers': { use_duration: 0.2 } });
    recipe('oxygen_tank', { format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'oxygen_tank_recipe' }, tags: ['crafting_table'], ingredients: [{ item: 'minecraft:iron_ingot', count: 2 }, { item: 'minecraft:glass', count: 1 }, { item: 'minecraft:kelp', count: 1 }], result: { item: P + 'oxygen_tank', count: 2 } } });
    item('moon_crystal_shard', 'Осколок лунного кристалла', 'shard', 'items', { 'minecraft:max_stack_size': 64 });
    recipe('moon_crystal_shard', { format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'moon_crystal_shard_recipe' }, tags: ['crafting_table'], ingredients: [{ item: 'minecraft:amethyst_shard', count: 1 }, { item: 'minecraft:glowstone_dust', count: 1 }], result: { item: P + 'moon_crystal_shard', count: 1 } } });
    return { id: 'space:items', bp, rp, itex, lang };
  }

  // ---------- Земля (большая картинка в небе), луноход, туман и звёзды ----------
  function worldPart() {
    const bp = {}, rp = {}, lang = [];
    bp['entities/mchub_earth_view.json'] = J({ format_version: '1.16.0', 'minecraft:entity': { description: { identifier: P + 'earth_view', is_spawnable: false, is_summonable: true, is_experimental: false }, component_groups: { despawn: { 'minecraft:instant_despawn': {} } }, components: { 'minecraft:type_family': { family: ['mchub_fx', 'inanimate'] }, 'minecraft:collision_box': { width: 0.01, height: 0.01 }, 'minecraft:physics': { has_gravity: false, has_collision: false }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false }, 'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 1, max: 1 }, 'minecraft:knockback_resistance': { value: 1 }, 'minecraft:fire_immune': {}, 'minecraft:scale': { value: 7 } }, events: { 'mchub:despawn': { add: { component_groups: ['despawn'] } } } } });
    rp['entity/mchub_earth_view.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: P + 'earth_view', materials: { default: 'entity_alphablend' }, textures: { default: 'textures/entity/mchub/earth' }, geometry: { default: 'geometry.mchub_earth' }, render_controllers: ['controller.render.mchub_earth'] } } });
    rp['render_controllers/mchub_earth.render_controllers.json'] = J({ format_version: '1.8.0', render_controllers: { 'controller.render.mchub_earth': { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'], ignore_lighting: true } } });
    rp['models/entity/mchub_earth.geo.json'] = J({ format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.mchub_earth', texture_width: 128, texture_height: 128, visible_bounds_width: 8, visible_bounds_height: 8, visible_bounds_offset: [0, 2, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [{ origin: [-32, 0, 0], size: [64, 64, 0], uv: { north: { uv: [0, 0], uv_size: [128, 128] }, south: { uv: [128, 0], uv_size: [-128, 128] } } }] }] }] });
    rp['textures/entity/mchub/earth.png'] = MC.canvasPNG(SP.earth());
    rp['textures/environment/end_sky.png'] = MC.canvasPNG(SP.stars());
    rp['fogs/mchub_moon_fog.json'] = J(MC.fx.fog('mchub:moon_fog', '#04050c', 0.8, 1.0));
    lang.push('entity.mchub:earth_view.name=Земля');
    return { id: 'space:world', bp, rp, lang };
  }
  const ROVER = { id: P + 'moon_rover', name: 'Луноход', geo: 'model', model: () => MD.rover(), size: [1.6, 1.2], health: 40, speed: 0.42, ride: true, vehicle: true, egg: ['#e8e8e8', '#2a3ad8'], loot: [['minecraft:iron_ingot', 2, 4]], recipe: [['minecraft:iron_ingot', 5], ['minecraft:redstone', 2], [P + 'moon_crystal_shard', 1], ['minecraft:glass', 1]] };

  // ================= скрипт Луны =================
  function SPACE_SCRIPT() {
    const MX = 600, MZ = 0, R = 208, BY = 66, END = 'minecraft:the_end', P = 'mchub:';
    const LEAD = sole('moon'); // если Луна есть и в «Космосе», и в «Ракете» — работает одна
    const endDim = () => safe(() => world.getDimension('the_end'));
    const inMoon = p => !!p && p.dimension.id === END && Math.abs(p.location.x - MX) < R + 48 && Math.abs(p.location.z - MZ) < R + 48;
    let SEED = null;
    const seed = () => { if (SEED === null) { let s = safe(() => world.getDynamicProperty('mchub_moon_seed')); if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('mchub_moon_seed', s)); } SEED = s; } return SEED; };
    const hash = (x, z, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((k | 0) + 1, 2246822519) ^ seed(); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const vn = (x, z, s, k) => { const fx = x / s, fz = z / s, ix = Math.floor(fx), iz = Math.floor(fz), tx = sm(fx - ix), tz = sm(fz - iz), a = hash(ix, iz, k), b = hash(ix + 1, iz, k), c = hash(ix, iz + 1, k), d = hash(ix + 1, iz + 1, k); return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz; };
    const CELL = 28;
    const crater = (cx, cz) => { if (hash(cx, cz, 7) > 0.55) return null; const big = hash(cx, cz, 9) < 0.1; return { x: cx * CELL + 4 + hash(cx, cz, 12) * (CELL - 8), z: cz * CELL + 4 + hash(cx, cz, 13) * (CELL - 8), r: big ? 14 + hash(cx, cz, 10) * 8 : 4 + hash(cx, cz, 11) * 8 }; };
    function height(x, z) {
      let h = BY - 2 + (vn(x, z, 26, 1) - 0.5) * 7 + (vn(x, z, 9, 2) - 0.5) * 2.4;
      const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = crater(cx + a, cz + b); if (!c) continue; const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) h -= c.r * 0.38 * (1 - (d / c.r) * (d / c.r)); else if (d < c.r * 1.4) h += c.r * 0.14 * (1 - (d - c.r) / (c.r * 0.4)); }
      const e = Math.max(Math.abs(x - MX), Math.abs(z - MZ)); if (e > R - 24) h += (e - (R - 24)) * 1.3; // горы по краю Луны
      if (e < 10) h = BY - 1; else if (e < 15) h += (BY - 1 - h) * (1 - (e - 10) / 5); // ровная площадка для базы
      return Math.max(46, Math.min(118, Math.round(h)));
    }
    const sea = (x, z) => vn(x, z, 70, 3) > 0.62;
    const X0 = MX - R, Z0 = MZ - R, N = Math.ceil(2 * R / 16);
    let DONE = null, DIRTY = false;
    const done = () => { if (DONE === null) { const s = safe(() => world.getDynamicProperty('mchub_moon_done')); DONE = typeof s === 'string' && s.length === N * N ? s.split('') : new Array(N * N).fill('0'); } return DONE; };
    const putT = (d, x, y, z, id, st) => { const b = blockAt(d, x, y, z); if (!b) return false; try { if (st) b.setPermutation(BlockPermutation.resolve(id, st)); else b.setType(id); return true; } catch (e) { return false; } };
    const DIRS = ['north', 'south', 'east', 'west'];
    function genChunk(d, ci, cj) {
      const x0 = X0 + ci * 16, z0 = Z0 + cj * 16;
      if (!blockAt(d, x0, 64, z0) || !blockAt(d, x0 + 15, 64, z0 + 15)) return false;
      const H = []; let mn = 999;
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const h = height(x0 + i, z0 + j); H.push(h); if (h < mn) mn = h; }
      if (mn - 3 >= 40) run(d, 'fill ' + x0 + ' 40 ' + z0 + ' ' + (x0 + 15) + ' ' + (mn - 3) + ' ' + (z0 + 15) + ' ' + P + 'moon_rock');
      const lo = Math.max(40, mn - 2);
      for (let j = 0; j < 16; j++) {
        let i = 0;
        while (i < 16) {
          const h = H[i * 16 + j], top = sea(x0 + i, z0 + j) ? 'moon_basalt' : 'moon_dust'; let k = i + 1;
          while (k < 16 && H[k * 16 + j] === h && (sea(x0 + k, z0 + j) ? 'moon_basalt' : 'moon_dust') === top) k++;
          run(d, 'fill ' + (x0 + i) + ' ' + lo + ' ' + (z0 + j) + ' ' + (x0 + k - 1) + ' ' + h + ' ' + (z0 + j) + ' ' + P + top);
          i = k;
        }
      }
      const r = k => hash(x0, z0, 100 + k), far = Math.max(Math.abs(x0 + 8 - MX), Math.abs(z0 + 8 - MZ)) > 16;
      if (far) {
        for (let n = 0; n < 3; n++) { if (r(n) < 0.45) continue; const i = 1 + Math.floor(r(n + 10) * 14), j = 1 + Math.floor(r(n + 20) * 14), h = H[i * 16 + j]; putT(d, x0 + i, h + 1, z0 + j, P + 'moon_rock'); if (r(n + 30) < 0.5) putT(d, x0 + i + 1, h + 1, z0 + j, P + 'moon_rock'); if (r(n + 40) < 0.35) putT(d, x0 + i, h + 2, z0 + j, P + 'moon_rock'); }
        for (let n = 0; n < 6; n++) { const i = Math.floor(r(50 + n) * 16), j = Math.floor(r(60 + n) * 16), h = H[i * 16 + j]; if (h < BY - 4 && r(70 + n) < 0.6) putT(d, x0 + i, h + 1, z0 + j, P + 'moon_crystal'); }
        // лунные руды (есть, если включена «Ракета в космос»): титан в камне, гелий-3 светится на дне кратеров
        if (mn - 3 >= 42) for (let n = 0; n < 4; n++) { const i = Math.floor(r(90 + n) * 16), j = Math.floor(r(95 + n) * 16); putT(d, x0 + i, 41 + Math.floor(r(85 + n) * (mn - 44)), z0 + j, P + 'titanium_ore'); }
        for (let n = 0; n < 3; n++) { const i = Math.floor(r(110 + n) * 16), j = Math.floor(r(115 + n) * 16), h = H[i * 16 + j]; if (h < BY - 3 || r(120 + n) < 0.15) putT(d, x0 + i, h, z0 + j, P + 'helium_ore'); }
        if (r(80) < 0.16) { const i = Math.floor(r(81) * 16), j = Math.floor(r(82) * 16); putT(d, x0 + i, H[i * 16 + j] + 1, z0 + j, P + 'moon_cheese', { 'minecraft:cardinal_direction': DIRS[Math.floor(r(83) * 4)], 'mchub:bite': 0 }); }
      }
      return true;
    }
    // лунная база под стеклянным куполом
    const baseBuilt = () => safe(() => world.getDynamicProperty('mchub_moon_base'), false) === true;
    function buildBase(d) {
      const Y = BY;
      if (!blockAt(d, MX - 7, Y, MZ - 7) || !blockAt(d, MX + 7, Y, MZ + 10)) return false;
      run(d, 'fill ' + (MX - 7) + ' ' + (Y - 5) + ' ' + (MZ - 7) + ' ' + (MX + 7) + ' ' + (Y - 1) + ' ' + (MZ + 7) + ' ' + P + 'moon_rock');
      run(d, 'fill ' + (MX - 6) + ' ' + Y + ' ' + (MZ - 6) + ' ' + (MX + 6) + ' ' + Y + ' ' + (MZ + 6) + ' ' + P + 'base_floor');
      run(d, 'fill ' + (MX - 6) + ' ' + (Y + 1) + ' ' + (MZ - 6) + ' ' + (MX + 6) + ' ' + (Y + 7) + ' ' + (MZ + 6) + ' air');
      for (let x = -6; x <= 6; x++) for (let y = 0; y <= 6; y++) for (let z = -6; z <= 6; z++) { const r = Math.hypot(x, y, z); if (Math.abs(r - 5.6) < 0.55) putT(d, MX + x, Y + 1 + y, MZ + z, 'minecraft:glass'); }
      for (const y of [1, 2]) for (const z of [4, 5, 6]) putT(d, MX, Y + y, MZ + z, 'minecraft:air');
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) putT(d, MX + x, Y, MZ + z, 'minecraft:sea_lantern');
      putT(d, MX - 2, Y + 1, MZ - 3, P + 'oxygen_station', { 'minecraft:cardinal_direction': 'south' });
      putT(d, MX, Y + 1, MZ - 3, P + 'space_portal', { 'minecraft:cardinal_direction': 'south' });
      putT(d, MX + 2, Y + 1, MZ - 3, 'minecraft:chest');
      const ch = blockAt(d, MX + 2, Y + 1, MZ - 3), inv = ch && safe(() => ch.getComponent('minecraft:inventory').container);
      if (inv) for (const [id, n] of [[P + 'oxygen_tank', 6], [P + 'space_helmet', 1], ['minecraft:bread', 8], [P + 'moon_flag', 2], ['minecraft:torch', 16]]) safe(() => inv.addItem(new ItemStack(id, n)));
      putT(d, MX + 3, Y + 1, MZ + 9, P + 'moon_flag', { 'minecraft:cardinal_direction': 'south' });
      putT(d, MX + 12, height(MX + 12, MZ) + 1, MZ, P + 'launch_pad'); // космодром для ракеты (если включена «Ракета в космос»)
      safe(() => d.spawnEntity(P + 'moon_rover', { x: MX - 4.5, y: Y + 1, z: MZ + 10.5 }));
      safe(() => world.setDynamicProperty('mchub_moon_base', true));
      return true;
    }
    const FAIL = new Map();
    system.runInterval(() => { if (!LEAD()) return;
      const ps = players().filter(inMoon); if (!ps.length) return;
      const d = endDim(); if (!d) return;
      const D = done();
      // база — как только готовы 9 кусков в центре (раньше остальной Луны)
      if (!baseBuilt()) { const c = Math.floor((MX - X0) / 16), e = Math.floor((MZ - Z0) / 16); let ok = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (D[(c + a) * N + e + b] !== '1') ok = false; if (ok && buildBase(d)) { for (const p of ps) { if (Math.hypot(p.location.x - MX, p.location.z - MZ) < 12) safe(() => p.teleport({ x: MX + 0.5, y: BY + 1, z: MZ + 0.5 }, { dimension: d })); bar(p, '§bЛунная база готова!'); } return; } }
      for (const p of ps) {
        const ci0 = Math.floor((p.location.x - X0) / 16), cj0 = Math.floor((p.location.z - Z0) / 16);
        let best = null, bd = 1e9;
        for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
          const ci = ci0 + a, cj = cj0 + b; if (ci < 0 || cj < 0 || ci >= N || cj >= N) continue;
          const k = ci * N + cj; if (D[k] === '1') continue; const f = FAIL.get(k); if (f !== undefined && T - f < 40) continue;
          const dd = a * a + b * b; if (dd < bd) { bd = dd; best = [ci, cj, k]; }
        }
        if (best) { if (genChunk(d, best[0], best[1])) { D[best[2]] = '1'; DIRTY = true; } else FAIL.set(best[2], T); return; }
      }
    }, 2);
    system.runInterval(() => { if (!LEAD()) return; if (DIRTY) { DIRTY = false; safe(() => world.setDynamicProperty('mchub_moon_done', done().join(''))); } }, 100);

    // полёт на Луну и обратно
    const LAUNCH = new Set();
    const landing = p => { const f = safe(() => p.getDynamicProperty('mchub_moon_flag')); if (typeof f === 'string') { try { const q = JSON.parse(f); const b = blockAt(endDim(), q.x, q.y, q.z); if (!b || b.typeId === P + 'moon_flag') return { x: q.x + 0.5, y: q.y, z: q.z + 1.5, flag: true }; } catch (e) { } } return baseBuilt() ? { x: MX + 0.5, y: BY + 1, z: MZ + 0.5 } : { x: MX + 0.5, y: BY + 14, z: MZ + 0.5 }; };
    function toMoon(p) {
      if (LAUNCH.has(p.id)) return; LAUNCH.add(p.id);
      const L = p.location; safe(() => p.setDynamicProperty('mchub_moon_ret', JSON.stringify({ d: p.dimension.id, x: L.x, y: L.y, z: L.z })));
      [3, 2, 1].forEach((n, i) => system.runTimeout(() => { bar(p, '§eСтарт через ' + n + '…'); snd(p, 'note.pling', 0.8 + i * 0.2); ptc(p.dimension, 'minecraft:basic_flame_particle', { x: p.location.x, y: p.location.y, z: p.location.z }); }, i * 20));
      system.runTimeout(() => { bar(p, '§b§lПУСК! 🚀'); snd(p, 'firework.launch'); fx(p, 'levitation', 30, 6); for (let k = 0; k < 6; k++) ptc(p.dimension, 'minecraft:large_explosion', { x: p.location.x, y: p.location.y - 0.5, z: p.location.z }); run(p.dimension, 'camera "' + p.name + '" fade time 0.4 0.8 0.6 color 0 0 0'); }, 60);
      system.runTimeout(() => {
        const d = endDim(), q = landing(p);
        fx(p, 'slow_falling', 400, 0); fx(p, 'resistance', 200, 4);
        try { p.teleport({ x: q.x, y: q.y, z: q.z }, { dimension: d }); } catch (e) { say(p, '§cНе получилось улететь. Попробуй ещё раз.'); }
        LAUNCH.delete(p.id);
        system.runTimeout(() => { say(p, '§b🌙 Ты на Луне! ' + (q.flag ? 'Ты прилетел к своему флагу.' : 'Здесь низкая гравитация и нет воздуха — следи за кислородом (внизу экрана). На базе под куполом можно дышать.')); snd(p, 'random.levelup', 0.8); }, 30);
      }, 75);
    }
    function toEarth(p) {
      if (LAUNCH.has(p.id)) return; LAUNCH.add(p.id);
      bar(p, '§eЛетим домой…'); snd(p, 'firework.launch'); fx(p, 'levitation', 20, 4); run(p.dimension, 'camera "' + p.name + '" fade time 0.4 0.8 0.6 color 0 0 0');
      system.runTimeout(() => {
        let q = null; try { q = JSON.parse(p.getDynamicProperty('mchub_moon_ret') || 'null'); } catch (e) { }
        if (!q) { const s = safe(() => world.getDefaultSpawnLocation(), { x: 0, y: 100, z: 0 }); q = { d: 'minecraft:overworld', x: s.x + 0.5, y: s.y > 300 ? 100 : s.y + 1, z: s.z + 0.5 }; fx(p, 'slow_falling', 300, 0); }
        fx(p, 'resistance', 100, 4);
        try { p.teleport({ x: q.x, y: q.y + 0.2, z: q.z }, { dimension: world.getDimension(q.d) }); } catch (e) { }
        LAUNCH.delete(p.id);
      }, 25);
    }

    // кислород и скафандр
    const O2 = new Map(), STATIONS = new Map();
    const eqId = (p, s) => safe(() => p.getComponent('minecraft:equippable').getEquipment(s).typeId, '');
    const nearStation = p => { const L = p.location; const ride = safe(() => p.getComponent('minecraft:riding').entityRidingOn.typeId, ''); if (ride === P + 'rocket') return true; /* в кабине ракеты есть воздух */ if (Math.hypot(L.x - MX - 0.5, L.y - BY - 1, L.z - MZ - 0.5) < 6 && baseBuilt()) return true; for (const s of STATIONS.values()) if (s.d === p.dimension.id && Math.hypot(L.x - s.x - 0.5, L.y - s.y, L.z - s.z - 0.5) < 7) return true; return false; };
    const MOON = new Set();
    function enter(p) { MOON.add(p.id); O2.set(p.id, Math.max(O2.get(p.id) || 0, 100)); run(p.dimension, 'fog "' + p.name + '" push mchub:moon_fog mchub_moon'); }
    function leave(p) { MOON.delete(p.id); run(p.dimension, 'fog "' + p.name + '" remove mchub_moon'); const e = EARTH.get(p.id); if (e) { safe(() => e.remove()); EARTH.delete(p.id); } }
    try { world.afterEvents.playerSpawn.subscribe(ev => { if (MOON.has(ev.player.id)) MOON.delete(ev.player.id); }); } catch (e) { }
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        if (!inMoon(p)) { if (MOON.has(p.id)) leave(p); continue; }
        if (!MOON.has(p.id)) enter(p);
        const L = p.location;
        // низкая гравитация: прыгаешь высоко и падаешь медленно, без урона
        fx(p, 'jump_boost', 30, 3); if (!p.isSneaking) fx(p, 'slow_falling', 30, 0);
        // край Луны и пустота под ней
        if (Math.abs(L.x - MX) > R || Math.abs(L.z - MZ) > R) { const nx = MX + Math.max(-R + 6, Math.min(R - 6, L.x - MX)), nz = MZ + Math.max(-R + 6, Math.min(R - 6, L.z - MZ)); safe(() => p.teleport({ x: nx, y: Math.max(L.y, 100), z: nz })); bar(p, '§cДальше — открытый космос! Возвращайся.'); continue; }
        if (L.y < 30) { const q = landing(p); safe(() => p.teleport({ x: q.x, y: q.y + 2, z: q.z })); fx(p, 'slow_falling', 200, 0); bar(p, '§eТебя спас спасательный трос!'); continue; }
        const head = eqId(p, 'Head') === P + 'space_helmet', suit = eqId(p, 'Chest') === P + 'space_suit', full = head && suit && eqId(p, 'Legs') === P + 'space_pants' && eqId(p, 'Feet') === P + 'space_boots';
        let o = O2.has(p.id) ? O2.get(p.id) : 100;
        const air = nearStation(p);
        if (air) o = Math.min(100, o + 6);
        else o = Math.max(0, o - (head ? (suit ? 0.125 : 0.25) : 2.5));
        O2.set(p.id, o);
        if (full) { fx(p, 'night_vision', 300, 0); fx(p, 'resistance', 30, 0); }
        if (o <= 0) { safe(() => p.applyDamage(1, { cause: 'drowning' })); if (T % 20 === 0) snd(p, 'random.hurt'); }
        if (o > 0 && o < 25 && T % 40 === 0) snd(p, 'note.bass', 0.6);
        const n = Math.ceil(o / 10), col = o > 50 ? '§b' : o > 20 ? '§e' : '§c';
        bar(p, (air ? '§aМожно дышать §7| ' : '') + col + 'Кислород ' + '▮'.repeat(n) + '§8' + '▯'.repeat(10 - n) + ' ' + col + Math.round(o) + '%' + (!head && !air ? ' §7— надень шлем скафандра!' : ''));
      }
    }, 10);
    // Земля в небе — следует за игроком, всегда в одной стороне неба
    const EARTH = new Map();
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        if (!MOON.has(p.id)) continue;
        const L = p.location, pos = { x: L.x - 30, y: Math.max(L.y, BY) + 26, z: L.z - 40 };
        let e = EARTH.get(p.id); const ok = e && safe(() => (typeof e.isValid === 'function' ? e.isValid() : e.isValid), false);
        if (!ok) { e = safe(() => p.dimension.spawnEntity(P + 'earth_view', pos)); if (e) EARTH.set(p.id, e); continue; }
        safe(() => e.teleport(pos, { facingLocation: { x: L.x, y: L.y + 1.6, z: L.z } }));
      }
    }, 2);
    // лишние Земли и эндермены на Луне — убираем
    system.runInterval(() => { if (!LEAD()) return;
      const d = endDim(); if (!d) return; const mine = new Set([...EARTH.values()].map(e => e.id));
      for (const p of players()) if (MOON.has(p.id)) {
        for (const e of safe(() => d.getEntities({ type: P + 'earth_view', location: p.location, maxDistance: 120 }), [])) if (!mine.has(e.id)) safe(() => e.remove());
        for (const e of safe(() => d.getEntities({ type: 'minecraft:enderman', location: p.location, maxDistance: 64 }), [])) safe(() => e.remove());
      }
    }, 60);
    // кислородные станции рядом (свои базы игроков)
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        if (!MOON.has(p.id)) continue; const d = p.dimension, L = p.location;
        for (let k = 0; k < 160; k++) { const x = Math.floor(L.x) + Math.floor(Math.random() * 17) - 8, y = Math.floor(L.y) + Math.floor(Math.random() * 7) - 3, z = Math.floor(L.z) + Math.floor(Math.random() * 17) - 8, b = blockAt(d, x, y, z); if (b && b.typeId === P + 'oxygen_station') STATIONS.set(d.id + x + ',' + y + ',' + z, { d: d.id, x, y, z }); }
        for (const [k, s] of STATIONS) { const b = blockAt(d, s.x, s.y, s.z); if (b && b.typeId !== P + 'oxygen_station' && s.d === d.id) STATIONS.delete(k); }
      }
    }, 40);
    try { world.afterEvents.playerPlaceBlock.subscribe(ev => { if (!LEAD()) return; const b = ev.block; if (!b) return; if (b.typeId === P + 'oxygen_station') STATIONS.set(b.dimension.id + b.location.x + ',' + b.location.y + ',' + b.location.z, { d: b.dimension.id, x: b.location.x, y: b.location.y, z: b.location.z }); if (b.typeId === P + 'moon_flag') setFlag(ev.player, b); if (b.typeId === P + 'space_portal' && !inMoon(ev.player)) bar(ev.player, '§bНажми на портал — полетишь на Луну!'); }); } catch (e) { }
    function setFlag(p, b) { if (!inMoon(p)) { bar(p, '§7Флаг можно поставить на Луне — тогда портал будет приносить тебя к нему'); return; } safe(() => p.setDynamicProperty('mchub_moon_flag', JSON.stringify({ x: b.location.x, y: b.location.y, z: b.location.z }))); snd(p, 'random.levelup', 1.2); say(p, '§b🚩 Флаг поставлен! Космический портал теперь будет приносить тебя сюда.'); }
    // баллон кислорода
    try { world.afterEvents.itemUse.subscribe(ev => { if (!LEAD()) return; const p = ev.source, it = ev.itemStack; if (!p || !it || it.typeId !== P + 'oxygen_tank') return; O2.set(p.id, 100); snd(p, 'random.fizz', 1.6); bar(p, '§bКислород: 100%'); if (!safe(() => /creative/i.test(String(p.getGameMode())), false)) { try { const inv = p.getComponent('minecraft:inventory').container, s = p.selectedSlotIndex, h = inv.getItem(s); if (h && h.typeId === it.typeId) { if (h.amount > 1) { h.amount--; inv.setItem(s, h); } else inv.setItem(s, undefined); } } catch (e) { } } }); } catch (e) { }
    // нажатия на блоки
    onUse((p, b) => {
      if (!LEAD()) return;
      const id = b.typeId;
      if (id === P + 'space_portal') { if (inMoon(p)) toEarth(p); else toMoon(p); return; }
      if (id === P + 'oxygen_station') { O2.set(p.id, 100); snd(p, 'random.fizz', 1.2); ptc(b.dimension, 'minecraft:basic_bubble_particle', { x: b.location.x + 0.5, y: b.location.y + 1.1, z: b.location.z + 0.5 }); bar(p, '§bКислород заправлен: 100%'); return; }
      if (id === P + 'moon_flag') { setFlag(p, b); return; }
      if (id === P + 'moon_cheese') {
        if (p.isSneaking) return;
        fx(p, 'saturation', 4, 1); fx(p, 'jump_boost', 600, 5); snd(p, 'random.eat');
        bar(p, '§eЛунный сыр! Теперь прыгаешь ещё выше');
        const bite = safe(() => b.permutation.getState('mchub:bite'), 0);
        if (bite >= 1) safe(() => b.setType('minecraft:air')); else safe(() => b.setPermutation(b.permutation.withState('mchub:bite', 1)));
      }
    });
  }

  const HELLO = 'Космос и Луна: поставь «Космический портал» и нажми на него — полетишь на Луну! Там низкая гравитация, кратеры, лунная база и Земля в небе. Не забывай про кислород и скафандр.';
  const HOW = 'Как полететь: скрафти «Космический портал» (5 обсидиана, 2 светокаменной пыли, жемчуг Края и алмаз) или возьми его в творческом (вкладка «Конструкции», поиск «Портал»). Поставь и нажми — обратный отсчёт и полёт! На Луне ты появишься на лунной базе под стеклянным куполом: там можно дышать, стоит кислородная станция, портал домой и сундук с баллонами кислорода и шлемом. Снаружи — лунная пыль, кратеры, тёмные «моря», светящиеся кристаллы и лунный сыр (нажми — съешь и будешь прыгать ещё выше). Без шлема кислород кончается за 20 секунд, в шлеме — за 3 минуты, в шлеме со скафандром — за 7 минут; заправка — у станции или баллоном (нажми с баллоном в руке). Полный скафандр (шлем, скафандр, штаны, лунные ботинки) даёт ещё ночное зрение и защиту; в творческом он во вкладке «Снаряжение» в группах «Шлемы», «Нагрудники», «Поножи», «Ботинки» (нажми «+» — сразу после незеритовой брони). Рядом с базой стоит луноход — садись и катайся. Поставь свой флаг на Луне — портал будет приносить тебя к нему. Луна находится в измерении Края, далеко от дракона.';
  const INFO = {
    'mchub:space_portal': 'Нажми — обратный отсчёт и полёт на Луну. На Луне такой же портал возвращает домой.',
    'mchub:oxygen_station': 'Рядом с ней можно дышать на Луне. Нажми — заправишь кислород до 100%. Так можно построить свою базу.',
    'mchub:moon_dust': 'Лунная пыль — верхний слой Луны.', 'mchub:moon_rock': 'Лунный камень с маленькими кратерами.', 'mchub:moon_basalt': 'Тёмный камень лунных «морей».',
    'mchub:base_floor': 'Металлический пол для лунной базы.',
    'mchub:moon_crystal': 'Светящийся лунный кристалл растёт в кратерах. Сломай — получишь осколки.',
    'mchub:moon_cheese': 'Лунный сыр! Нажми — откусишь кусочек: сытость и супер-прыжок. Хватает на 2 укуса.',
    'mchub:moon_flag': 'Поставь на Луне — портал будет приносить тебя к флагу.',
    'mchub:space_helmet': 'Шлем скафандра: на Луне кислород тратится в 10 раз медленнее.', 'mchub:space_suit': 'Скафандр с баллоном на спине: с ним кислорода хватает вдвое дольше.',
    'mchub:space_pants': 'Штаны скафандра. Полный скафандр даёт ночное зрение и защиту.', 'mchub:space_boots': 'Лунные ботинки. Полный скафандр даёт ночное зрение и защиту.',
    'mchub:oxygen_tank': 'Нажми с баллоном в руке — кислород снова 100%.', 'mchub:moon_crystal_shard': 'Осколок лунного кристалла — для лунохода и лунной лампы.',
    'mchub:moon_rover_spawn_egg': 'Луноход: садись и катайся по Луне. На шести колёсах, с антенной и солнечной батареей.'
  };
  AD.ext['m-space'] = {
    parts: () => [{ id: 'space:script', script: body(SPACE_SCRIPT) }, blocksPart(), itemsPart(), worldPart(), AD.mobPart(ROVER)].map(p => Object.assign(p, { hello: HELLO })),
    how: HOW, info: INFO
  };
  if (MC.eggs) MC.eggs.INFO['mchub:moon_rover'] = INFO['mchub:moon_rover_spawn_egg'];
  SP.HELLO = HELLO;
})();
