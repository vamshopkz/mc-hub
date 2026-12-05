'use strict';
// Мод «Ракета в космос»: ракета из 5 частей (площадка, двигатель, бак, кабина, нос) собирается сама, когда ставишь части друг на друга.
// Заправка топливом или гелием-3, посадка в кабину, обратный отсчёт, взлёт с огнём и дымом, полёт на Луну (из мода «Космос и Луна» —
// Луна уже внутри этого мода) и обратно домой. На Луне — лунные руды: титан (инструменты и броня) и гелий-3 (топливо).
(function () {
  const AD = MC.addons, DECO = MC.deco, OR = MC.ores, SP = MC.space, RK = MC.rocket = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';
  const W = 'c:#f2f4f8', RED = 'c:#d62828', DARK = 'c:#4a4a54';

  // ---------- модели (перед к +z) ----------
  const MD = RK.models = {
    pad: () => [B(-.5, 0, -.5, 1, .2, 1, 'c:#5a5a64'), ...[0, 1, 2, 3, 4].map(i => B(-.5 + i * .2, .2, -.5, .1, .02, 1, 'c:#f5c542')), B(-.5, .2, -.5, 1, .02, .08, 'c:#2a2a2e'), B(-.5, .2, .42, 1, .02, .08, 'c:#2a2a2e'), B(-.12, .2, -.12, .24, .03, .24, 'n:#ff4040')],
    engine: () => [B(-.36, .3, -.36, .72, .7, .72, W), B(-.28, 0, -.28, .56, .3, .56, DARK), B(-.2, -.02, -.2, .4, .05, .4, 'n:#ff8a2a'), B(-.86, .1, -.07, .5, .7, .14, RED), B(.36, .1, -.07, .5, .7, .14, RED), B(-.07, .1, -.86, .14, .7, .5, RED), B(-.07, .1, .36, .14, .7, .5, RED), B(-.37, .82, -.37, .74, .08, .74, RED)],
    tank: () => [B(-.42, 0, -.42, .84, 1, .84, W), B(-.43, .2, -.43, .86, .12, .86, RED), B(-.43, .68, -.43, .86, .12, .86, RED), B(-.1, .4, .42, .2, .2, .02, 'c:#2a2a2e')],
    cabin: () => [B(-.42, 0, -.42, .84, 1, .84, W), B(-.24, .32, .42, .48, .42, .03, 'c:#7ad0ff'), B(-.3, .26, .42, .6, .54, .02, 'c:#8a8a94'), B(-.43, .9, -.43, .86, .1, .86, RED)],
    nose: () => [B(-.38, 0, -.38, .76, .3, .76, RED), B(-.28, .3, -.28, .56, .28, .56, RED), B(-.18, .58, -.18, .36, .24, .36, RED), B(-.08, .82, -.08, .16, .2, .16, 'c:#f5c542')],
    // целая ракета (сущность): части стопкой, низ на земле
    rocket: () => {
      const L = [], add = (list, dy) => list.forEach(q => L.push(Object.assign({}, q, { y: q.y + dy })));
      add(MD.engine(), 0.05); add(MD.tank(), 1); add(MD.tank(), 2); add(MD.cabin(), 3); add(MD.nose(), 4);
      return L.map(q => Object.assign({}, q, { x: q.x * 1.15, z: q.z * 1.15, w: q.w * 1.15, d: q.d * 1.15 }));
    },
    flame: () => [B(-.22, -.5, -.22, .44, .5, .44, 'n:#ffb43a'), B(-.12, -.9, -.12, .24, .4, .24, 'n:#fff0a0')]
  };
  const PARTS = [['launch_pad', 'Стартовая площадка', 'pad'], ['rocket_engine', 'Двигатель ракеты', 'engine'], ['rocket_tank', 'Топливный бак ракеты', 'tank'], ['rocket_cabin', 'Кабина ракеты', 'cabin'], ['rocket_nose', 'Нос ракеты', 'nose']];
  const RECIPE = {
    launch_pad: [['minecraft:iron_ingot', 2], ['minecraft:stone', 4], ['minecraft:yellow_dye', 1]],
    rocket_engine: [['minecraft:iron_ingot', 4], ['minecraft:furnace', 1], ['minecraft:flint_and_steel', 1]],
    rocket_tank: [['minecraft:iron_ingot', 6], ['minecraft:bucket', 1]],
    rocket_cabin: [['minecraft:iron_ingot', 4], ['minecraft:glass', 2], ['minecraft:redstone', 1]],
    rocket_nose: [['minecraft:iron_ingot', 3], ['minecraft:red_dye', 1]]
  };

  // ---------- блоки-части ----------
  function partsPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_rocket';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const shapeless = (id, ing, out) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: 1 } } });
    for (const [k, name, m] of PARTS) {
      const id = P + k, list = DECO.fitModel(MD[m](), 1.8);
      descs.push(DECO.geo('mchub_rk_' + k, list, at));
      const pad = k === 'launch_pad', box = pad ? { origin: [-8, 0, -8], size: [16, 4, 16] } : { origin: [-7, 0, -7], size: [14, 16, 14] };
      const comps = { 'minecraft:geometry': 'geometry.mchub_rk_' + k, 'minecraft:material_instances': mat, 'minecraft:collision_box': box, 'minecraft:selection_box': box, 'minecraft:light_dampening': 0, 'minecraft:destructible_by_mining': { seconds_to_destroy: 1.5 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 8 }, 'minecraft:map_color': pad ? '#5a5a64' : '#f2f4f8' };
      if (k === 'rocket_engine') comps['minecraft:light_emission'] = 6;
      bp['blocks/mchub_rk_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': { description: { identifier: id, menu_category: { category: 'construction' } }, components: comps } });
      bp['recipes/mchub_rk_' + k + '.json'] = shapeless(id + '_recipe', RECIPE[k], id);
      blocks[id] = { sound: 'metal' }; lang.push('tile.' + id + '.name=' + name);
    }
    rp['models/blocks/mchub_rocket.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'rocket:parts', bp, rp, terrain, blocks, lang };
  }

  // ---------- ракета-сущность (на ней летят) ----------
  function rocketEntityPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, lang = [];
    const list = MD.rocket(), g = DECO.geo('mchub_rocket', list, at, null);
    g.description.visible_bounds_width = 4; g.description.visible_bounds_height = 7; g.description.visible_bounds_offset = [0, 2.5, 0];
    const fl = DECO.geo('mchub_rocket_fire', MD.rocket().concat(MD.flame()), at, null); fl.description.visible_bounds_width = 4; fl.description.visible_bounds_height = 8; fl.description.visible_bounds_offset = [0, 2, 0];
    bp['entities/mchub_rocket.json'] = J({ format_version: '1.20.0', 'minecraft:entity': {
      description: { identifier: P + 'rocket', is_spawnable: false, is_summonable: true, is_experimental: false, properties: { 'mchub:fire': { type: 'bool', default: false, client_sync: true } } },
      component_groups: { despawn: { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:type_family': { family: ['mchub_rocket', 'inanimate'] }, 'minecraft:collision_box': { width: 1.2, height: 5.2 },
        'minecraft:physics': { has_gravity: true, has_collision: true }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 100, max: 100 }, 'minecraft:knockback_resistance': { value: 1 }, 'minecraft:fire_immune': {},
        'minecraft:persistent': {}, 'minecraft:nameable': {},
        'minecraft:rideable': { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.boat', pull_in_entities: false, seats: [{ position: [0, 2.7, 0] }] }
      },
      events: { 'mchub:despawn': { add: { component_groups: ['despawn'] } }, 'mchub:fire_on': { set_property: { 'mchub:fire': true } }, 'mchub:fire_off': { set_property: { 'mchub:fire': false } } }
    } });
    rp['entity/mchub_rocket.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: P + 'rocket', materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/rocket' }, geometry: { default: 'geometry.mchub_rocket', fire: 'geometry.mchub_rocket_fire' }, render_controllers: ['controller.render.mchub_rocket'] } } });
    rp['render_controllers/mchub_rocket.render_controllers.json'] = J({ format_version: '1.8.0', render_controllers: { 'controller.render.mchub_rocket': { geometry: "q.property('mchub:fire') ? Geometry.fire : Geometry.default", materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] } } });
    rp['models/entity/mchub_rocket.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': [g, fl] });
    rp['textures/entity/mchub/rocket.png'] = MC.canvasPNG(at.cv);
    lang.push('entity.mchub:rocket.name=Ракета');
    return { id: 'rocket:entity', bp, rp, lang };
  }

  // ---------- топливо и лунные руды ----------
  function fuelPart() {
    const bp = {}, rp = {}, itex = {}, terrain = {}, blocks = {}, lang = [];
    const pix = (rows, pal) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y + 2, 1, 1); } }); return c; };
    const can = pix(['......oo........', '.....oggo.......', '...oooooooo.....', '..orrrrrrrro....', '..orwwrrrrro....', '..orwrrrrrro....', '..orrryyrrro....', '..orrryyrrro....', '..orrrrrrrro....', '..orrrrrrrro....', '..orrrrrrrro....', '...oooooooo.....'], { o: '#3a1a1a', g: '#8a8a94', r: '#d62828', w: '#ff8a8a', y: '#f5c542' });
    const he = pix(['................', '.......o........', '......oco.......', '.....occco......', '....occwcco.....', '....ocwccco.....', '...occccbcco....', '...ocbccccco....', '....occcbco.....', '.....occco......', '......oco.......', '.......o........'], { o: '#0a4a5a', c: '#5af0ff', w: '#ffffff', b: '#2ac0d8' });
    const item = (k, name, cv, comps) => { const n = 'mchub_rk_i_' + k; rp['textures/items/' + n + '.png'] = MC.canvasPNG(cv); itex[n] = { textures: 'textures/items/' + n }; bp['items/mchub_rk_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: 'items' } }, components: Object.assign({ 'minecraft:icon': n, 'minecraft:display_name': { value: name } }, comps || {}) } }); };
    item('rocket_fuel', 'Ракетное топливо', can, { 'minecraft:max_stack_size': 16 });
    bp['recipes/mchub_rk_fuel.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'rocket_fuel_recipe' }, tags: ['crafting_table'], ingredients: [{ item: 'minecraft:coal', count: 3 }, { item: 'minecraft:gunpowder', count: 1 }, { item: 'minecraft:bucket', count: 1 }], result: { item: P + 'rocket_fuel', count: 1 } } });
    item('helium_3', 'Гелий-3', he, { 'minecraft:max_stack_size': 64 });
    bp['recipes/mchub_rk_helium.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'helium_3_recipe' }, tags: ['crafting_table'], ingredients: [{ item: P + 'moon_crystal_shard', count: 2 }, { item: 'minecraft:glowstone_dust', count: 1 }], result: { item: P + 'helium_3', count: 1 } } });
    // руда гелия-3: лунный камень со светящимися голубыми кристаллами (форма как у руд: кристаллы торчат)
    const ore = MC.canvas(16, 16), ox = ore.getContext('2d'); ox.drawImage(SP.TEX.moon_rock(), 0, 0); for (const [a, b2] of [[3, 4], [10, 3], [6, 9], [12, 11], [4, 13]]) { ox.fillStyle = '#2ac0d8'; ox.fillRect(a, b2, 2, 2); ox.fillStyle = '#c8fbff'; ox.fillRect(a, b2, 1, 1); }
    const cr = MC.canvas(16, 16), cx = cr.getContext('2d'); ['#5af0ff', '#2ac0d8', '#0a8aa8', '#c8fbff'].forEach((c, n) => { cx.fillStyle = c; cx.fillRect((n % 4) * 4, 0, 4, 4); });
    rp['textures/blocks/mchub_rk_helium_ore.png'] = MC.canvasPNG(ore); terrain.mchub_rk_helium_ore = { textures: 'textures/blocks/mchub_rk_helium_ore' };
    rp['textures/blocks/mchub_rk_helium_cr.png'] = MC.canvasPNG(cr); terrain.mchub_rk_helium_cr = { textures: 'textures/blocks/mchub_rk_helium_cr' };
    bp['blocks/mchub_rk_helium_ore.json'] = J({ format_version: '1.20.80', 'minecraft:block': { description: { identifier: P + 'helium_ore', menu_category: { category: 'nature' } }, components: {
      'minecraft:geometry': 'geometry.mchub_o_ore', 'minecraft:material_instances': { '*': { texture: 'mchub_rk_helium_ore', render_method: 'opaque' }, gem: { texture: 'mchub_rk_helium_cr', render_method: 'opaque', ambient_occlusion: false, face_dimming: false } },
      'minecraft:destructible_by_mining': { seconds_to_destroy: 2.5 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 3 }, 'minecraft:light_emission': 9, 'minecraft:map_color': '#2ac0d8',
      'minecraft:loot': 'loot_tables/blocks/mchub_helium_ore.json'
    } } });
    bp['loot_tables/blocks/mchub_helium_ore.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: P + 'helium_3', weight: 1, functions: [{ function: 'set_count', count: { min: 1, max: 2 } }] }] }] });
    bp['recipes/mchub_rk_helium_ore.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + 'helium_ore_recipe' }, tags: ['crafting_table'], ingredients: [{ item: P + 'helium_3', count: 1 }, { item: P + 'moon_rock', count: 1 }], result: { item: P + 'helium_ore', count: 1 } } });
    blocks[P + 'helium_ore'] = { sound: 'stone' }; lang.push('tile.' + P + 'helium_ore.name=Руда гелия-3');
    // геометрия руд (те же файлы, что у «Новых руд» — одинаковые, поэтому в сборке не мешают)
    rp['models/blocks/mchub_o_shapes.geo.json'] = J(OR.shapeGeo()); rp['models/blocks/mchub_o_crystal.geo.json'] = J(OR.crystalGeo());
    return { id: 'rocket:fuel', bp, rp, itex, terrain, blocks, lang };
  }
  // титан: инструменты и броня (как у «Новых руд»), руда только на Луне
  function titaniumPart() {
    const p = OR.gemPart('titanium');
    for (const f in p.bp) {
      if (!/^blocks\//.test(f)) continue;
      const j = JSON.parse(p.bp[f]), B0 = j['minecraft:block'], id = B0.description.identifier, c = B0.components;
      if (c['minecraft:loot'] === 'loot_tables/mchub_empty.json') c['minecraft:loot'] = /ore$/.test(id) ? 'loot_tables/blocks/mchub_titanium_ore.json' : 'loot_tables/blocks/mchub_titanium_cr.json';
      p.bp[f] = J(j);
    }
    p.bp['loot_tables/blocks/mchub_titanium_ore.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: P + 'titanium', weight: 1, functions: [{ function: 'set_count', count: { min: 1, max: 2 } }] }] }] });
    p.bp['loot_tables/blocks/mchub_titanium_cr.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: P + 'titanium_crystal', weight: 1 }] }] });
    p.id = 'rocket:titanium';
    return p;
  }

  // ================= скрипт ракеты =================
  function ROCKET_SCRIPT() {
    const MX = 600, MZ = 0, END = 'minecraft:the_end', P = 'mchub:';
    const PARTS = ['rocket_engine', 'rocket_tank', 'rocket_cabin', 'rocket_nose'], NAMES = { rocket_engine: 'двигатель', rocket_tank: 'бак', rocket_cabin: 'кабина', rocket_nose: 'нос' };
    const onMoon = e => !!e && e.dimension.id === END && Math.abs(e.location.x - MX) < 300 && Math.abs(e.location.z - MZ) < 300;
    const takeHeld = p => { try { const inv = p.getComponent('minecraft:inventory').container, s = p.selectedSlotIndex, it = inv.getItem(s); if (!it) return; if (it.amount > 1) { it.amount--; inv.setItem(s, it); } else inv.setItem(s, undefined); } catch (e) { } };
    const creative = p => safe(() => /creative/i.test(String(p.getGameMode())), false);
    const fuelOf = e => safe(() => e.getDynamicProperty('fuel'), 0) || 0;
    // сборка: площадка + двигатель + бак + кабина + нос снизу вверх
    function padUnder(b) { const d = b.dimension; for (let k = 0; k < 6; k++) { const q = blockAt(d, b.location.x, b.location.y - k, b.location.z); if (!q) return null; if (q.typeId === P + 'launch_pad') return q; if (!/^mchub:rocket_/.test(q.typeId)) return null; } return null; }
    function assemble(p, b, quiet) {
      const pad = b.typeId === P + 'launch_pad' ? b : padUnder(b); if (!pad) return false;
      const d = pad.dimension, x = pad.location.x, y = pad.location.y, z = pad.location.z;
      const have = PARTS.map((id, i) => { const q = blockAt(d, x, y + 1 + i, z); return !!q && q.typeId === P + id; });
      if (!have.every(Boolean)) { if (!quiet) bar(p, '§eРакете не хватает: ' + PARTS.filter((_, i) => !have[i]).map(k => NAMES[k]).join(', ') + ' §7(ставь на площадку снизу вверх: двигатель, бак, кабина, нос)'); return true; }
      for (let i = 0; i < 4; i++) safe(() => blockAt(d, x, y + 1 + i, z).setType('minecraft:air'));
      const r = safe(() => d.spawnEntity(P + 'rocket', { x: x + 0.5, y: y + 0.3, z: z + 0.5 }));
      if (r) { safe(() => r.setDynamicProperty('fuel', 0)); safe(() => r.setDynamicProperty('pad', JSON.stringify({ d: d.id, x, y, z }))); }
      snd(p, 'random.anvil_use', 1.2); for (let k = 0; k < 8; k++) ptc(d, 'minecraft:villager_happy', { x: x + 0.5, y: y + 1 + k * 0.6, z: z + 0.5 });
      say(p, '§b🚀 Ракета собрана! Заправь её: нажми на ракету с «Ракетным топливом» (2 канистры) или с «Гелием-3» (1 штука). Потом садись в кабину — нажми на ракету.');
      return true;
    }
    onUse((p, b) => { if (p.isSneaking) return; if (b.typeId === P + 'launch_pad' || /^mchub:rocket_/.test(b.typeId)) assemble(p, b); });
    try { world.afterEvents.playerPlaceBlock.subscribe(ev => { const b = ev.block; if (b && /^mchub:rocket_nose$/.test(b.typeId)) system.runTimeout(() => assemble(ev.player, b, false), 2); }); } catch (e) { }
    // заправка
    try {
      world.afterEvents.playerInteractWithEntity.subscribe(ev => {
        const p = ev.player, e = ev.target; if (!p || !e || e.typeId !== P + 'rocket') return;
        const it = held(p), id = it && it.typeId; if (id !== P + 'rocket_fuel' && id !== P + 'helium_3') return;
        let f = fuelOf(e); if (f >= 100) { bar(p, '§aБак уже полный — садись и лети!'); return; }
        f = Math.min(100, f + (id === P + 'helium_3' ? 100 : 50)); safe(() => e.setDynamicProperty('fuel', f));
        if (!creative(p)) takeHeld(p);
        snd(p, 'bucket.fill_lava', 1.3); bar(p, '§6Топливо: ' + f + '%' + (f >= 100 ? ' §a— можно лететь!' : ' §7— ещё канистру'));
      });
    } catch (e) { }
    // разобрать: 3 удара подряд
    const HITS = new Map();
    try {
      world.afterEvents.entityHitEntity.subscribe(ev => {
        const p = ev.damagingEntity, e = ev.hitEntity; if (!p || p.typeId !== 'minecraft:player' || !e || e.typeId !== P + 'rocket') return;
        if (FLY.has(e.id)) return;
        const h = HITS.get(e.id) || { n: 0, t: 0 }; h.n = T - h.t < 40 ? h.n + 1 : 1; h.t = T; HITS.set(e.id, h);
        if (h.n < 3) { bar(p, '§7Ударь ещё ' + (3 - h.n) + ' раз — ракета разберётся на части'); return; }
        HITS.delete(e.id); const L = e.location;
        if (!creative(p)) for (const k of PARTS) safe(() => e.dimension.spawnItem(new ItemStack(P + k, 1), L));
        safe(() => e.remove()); snd(p, 'random.anvil_land', 1.4);
      });
    } catch (e) { }

    // полёт
    const FLY = new Map(); // id ракеты → { e, ph, t, v, y0, dest }
    const riderOf = e => safe(() => e.getComponent('minecraft:rideable').getRiders()[0]);
    const fire = (e, on) => safe(() => e.triggerEvent(on ? 'mchub:fire_on' : 'mchub:fire_off'));
    function destFor(e, p) {
      if (onMoon(e)) { // домой: на свою площадку или туда, откуда улетал
        let q = null; try { q = JSON.parse(e.getDynamicProperty('home') || 'null'); } catch (x) { }
        if (!q) { try { q = JSON.parse(p.getDynamicProperty('mchub_moon_ret') || 'null'); } catch (x) { } }
        if (!q) { const s = safe(() => world.getDefaultSpawnLocation(), { x: 0, y: 80, z: 0 }); q = { d: 'minecraft:overworld', x: s.x, y: 80, z: s.z }; }
        return { d: q.d || 'minecraft:overworld', x: q.x + 0.5, z: q.z + 0.5, moon: false };
      }
      return { d: END, x: MX + 12.5, z: MZ + 0.5, moon: true }; // к лунной базе, на космодром
    }
    system.runInterval(() => {
      // сидит в ракете — готовим старт
      for (const p of players()) {
        const e = safe(() => p.getComponent('minecraft:riding').entityRidingOn);
        if (!e || e.typeId !== P + 'rocket' || FLY.has(e.id)) continue;
        const f = fuelOf(e);
        if (f < 100) { if (T % 20 === 0) bar(p, '§eТопливо ' + f + '% — нужно 100%. Выйди (присядь) и нажми на ракету с топливом'); continue; }
        FLY.set(e.id, { e, ph: 'count', t: 0, v: 0, p: p.id });
      }
      for (const [id, s] of FLY) {
        const e = s.e; if (!safe(() => (typeof e.isValid === 'function' ? e.isValid() : e.isValid), false)) { FLY.delete(id); continue; }
        const p = riderOf(e); s.t++;
        if (s.ph === 'count') {
          if (!p) { FLY.delete(id); continue; }
          if (s.t % 20 === 1) { const n = 5 - Math.floor(s.t / 20); bar(p, '§e§l' + n + '…'); snd(p, 'note.pling', 0.7 + (5 - n) * 0.15); }
          ptc(e.dimension, 'minecraft:basic_smoke_particle', { x: e.location.x, y: e.location.y + 0.2, z: e.location.z });
          if (s.t >= 100) {
            s.ph = 'up'; s.t = 0; s.y0 = e.location.y; safe(() => e.setDynamicProperty('fuel', 0)); fire(e, true);
            if (!onMoon(e)) { const pd = safe(() => e.getDynamicProperty('pad')); safe(() => e.setDynamicProperty('home', pd || JSON.stringify({ d: e.dimension.id, x: Math.floor(e.location.x), y: Math.floor(e.location.y), z: Math.floor(e.location.z) }))); const L = p.location; safe(() => p.setDynamicProperty('mchub_moon_ret', JSON.stringify({ d: p.dimension.id, x: L.x, y: L.y, z: L.z }))); }
            bar(p, '§b§lПУСК! 🚀'); snd(p, 'random.explode', 0.6); snd(p, 'firework.launch');
          }
          continue;
        }
        if (s.ph === 'up') {
          s.v = Math.min(1.4, 0.06 + s.t * 0.018);
          safe(() => e.clearVelocity()); safe(() => e.applyImpulse({ x: 0, y: s.v, z: 0 }));
          const L = e.location;
          ptc(e.dimension, 'minecraft:basic_flame_particle', { x: L.x, y: L.y - 0.2, z: L.z }); if (s.t % 2 === 0) ptc(e.dimension, 'minecraft:large_explosion', { x: L.x, y: L.y - 1.5, z: L.z });
          if (p && s.t % 12 === 0) snd(p, 'mob.blaze.shoot', 0.5);
          if (s.t === 40 && L.y - s.y0 < 4) { fire(e, false); FLY.delete(id); if (p) bar(p, '§cРакета упёрлась! Над ней должно быть открытое небо'); continue; }
          if (p && s.t % 10 === 0) bar(p, '§bВысота ' + Math.round(L.y) + ' — летим в космос!');
          if (L.y > 300 || s.t > 220 || (e.dimension.id === END && s.t > 120)) {
            if (!p) { fire(e, false); FLY.delete(id); continue; }
            s.dest = destFor(e, p); s.ph = 'jump'; s.t = 0;
            run(p.dimension, 'camera "' + p.name + '" fade time 0.5 1.2 0.8 color 0 0 0');
          }
          continue;
        }
        if (s.ph === 'jump') {
          // перелёт: сначала игрок (чтобы мир вокруг загрузился), потом ракета, потом снова в кабину
          if (s.t === 8) { safe(() => e.getComponent('minecraft:rideable').ejectRiders()); const dim = safe(() => world.getDimension(s.dest.d)); const pl = players().find(q => q.id === s.p); if (pl && dim) { fx(pl, 'slow_falling', 400, 0); fx(pl, 'resistance', 400, 4); safe(() => pl.teleport({ x: s.dest.x, y: 180, z: s.dest.z }, { dimension: dim })); } }
          if (s.t === 12) { const dim = safe(() => world.getDimension(s.dest.d)); safe(() => e.teleport({ x: s.dest.x, y: 178, z: s.dest.z }, { dimension: dim })); }
          if (s.t === 16) { const pl = players().find(q => q.id === s.p); if (pl) { safe(() => e.getComponent('minecraft:rideable').addRider(pl)); say(pl, s.dest.moon ? '§b🌙 Подлетаем к Луне! Сейчас сядем у лунной базы.' : '§a🌍 Летим домой! Сейчас сядем.'); } s.ph = 'down'; s.t = 0; }
          continue;
        }
        if (s.ph === 'down') {
          const L = e.location, d = e.dimension; let gy = null;
          for (let k = 1; k <= 150; k++) { const q = blockAt(d, L.x, L.y - k, L.z); if (q === undefined) break; if (q && !isAir(q)) { gy = Math.floor(L.y - k) + 1; break; } }
          const left = gy === null ? null : L.y - gy;
          const v = left === null ? (L.y > 120 ? -0.6 : 0) : left > 12 ? -0.7 : left > 3 ? -0.25 : -0.08;
          safe(() => e.clearVelocity()); safe(() => e.applyImpulse({ x: 0, y: v, z: 0 }));
          ptc(d, 'minecraft:basic_flame_particle', { x: L.x, y: L.y - 0.2, z: L.z });
          if (left !== null && left < 0.4) { fire(e, false); FLY.delete(id); const pl = players().find(q => q.id === s.p); if (pl) { snd(pl, 'random.levelup', 0.9); bar(pl, '§a✔ Посадка! ' + (onMoon(e) ? 'Ты на Луне. Присядь, чтобы выйти.' : 'Ты дома. Присядь, чтобы выйти.')); } }
          if (s.t > 1200) { fire(e, false); FLY.delete(id); }
        }
      }
    }, 1);
  }

  const HELLO = 'Ракета в космос: поставь стартовую площадку, а на неё снизу вверх — двигатель, бак, кабину и нос. Ракета соберётся! Заправь её, садись — и на Луну.';
  const HOW = 'Части ракеты лежат в творческом (вкладка «Конструкции», поиск «Ракета») и крафтятся на верстаке: площадка — 2 железа, 4 камня и жёлтый краситель; двигатель — 4 железа, печь и огниво; бак — 6 железа и ведро; кабина — 4 железа, 2 стекла и редстоун; нос — 3 железа и красный краситель. Поставь площадку на открытом месте, а на неё по очереди двигатель, бак, кабину и нос — ракета соберётся сама. Заправь: нажми на ракету с «Ракетным топливом» (3 угля, порох и ведро — 2 канистры на полный бак) или с «Гелием-3» (одного хватает). Нажми на ракету — сядешь в кабину, начнётся отсчёт 5…1, взлёт с огнём и дымом, полёт на Луну и посадка у лунной базы. На Луне есть всё из мода «Космос и Луна»: кислород, скафандр, луноход. Там же лунные руды: титан (инструменты и броня, в группах после незеритовых) и светящийся гелий-3 на дне кратеров — это топливо, чтобы улететь домой. Ударь ракету 3 раза — она разберётся на части.';
  const INFO = {
    'mchub:launch_pad': 'Стартовая площадка. Ставь на неё снизу вверх: двигатель, бак, кабину, нос — ракета соберётся.',
    'mchub:rocket_engine': 'Двигатель ракеты — ставь первым на площадку.', 'mchub:rocket_tank': 'Топливный бак — ставь на двигатель.',
    'mchub:rocket_cabin': 'Кабина с иллюминатором — сюда садишься ты. Ставь на бак.', 'mchub:rocket_nose': 'Нос ракеты — последняя часть. Поставишь — ракета соберётся.',
    'mchub:rocket_fuel': 'Канистра топлива: 2 канистры — полный бак ракеты.', 'mchub:helium_3': 'Гелий-3 — лунное топливо: одного хватает на полный бак.',
    'mchub:helium_ore': 'Руда гелия-3 светится на дне лунных кратеров. Выпадает гелий-3.',
    'mchub:titanium_ore': 'Титановая руда — только на Луне, в камне под пылью. Выпадает титан.', 'mchub:titanium': 'Титан — самый прочный металл: из него инструменты и броня.',
    'mchub:titanium_block': 'Блок из 9 титанов.', 'mchub:titanium_crystal': 'Титановый кристалл-лампа.'
  };
  for (const t of ['sword', 'pickaxe', 'axe', 'shovel']) INFO['mchub:titanium_' + t] = 'Титановый инструмент: очень прочный (дольше всех служит).';
  for (const a of ['helmet', 'chest', 'legs', 'boots']) INFO['mchub:titanium_' + a] = 'Титановая броня — крепче всех. В творческом: группа брони после незеритовой.';
  AD.ext['m-rocket'] = {
    parts: () => {
      const space = AD.ext['m-space'].parts(); // Луна, скафандр, кислород, база, луноход — всё из «Космоса и Луны»
      return space.concat([{ id: 'rocket:script', script: body(ROCKET_SCRIPT) }, partsPart(), rocketEntityPart(), fuelPart(), titaniumPart()]).map(p => Object.assign(p, { hello: HELLO }));
    },
    how: HOW,
    get info() { return Object.assign({}, AD.ext['m-space'].info, INFO); }
  };
  RK.HELLO = HELLO;
})();
