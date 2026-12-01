// ВРЕМЕННЫЙ проверяльщик паков (не публиковать). Запуск: await MC_LINT(['m-home']) или await MC_LINT()
window.MC_LINT = async function (ids, opt) {
  opt = opt || {};
  const AD = MC.addons, out = {};
  const items = MC.catalog.filter(it => (!ids || ids.includes(it.id)) && AD.has(it) && (opt.shaders || it.cat !== 'shaders' || (ids && ids.includes(it.id))));
  const VAN = new Set(Object.keys(window.__INV_VAN || {}));
  for (const it of items) {
    const P = { bp: {}, rp: {}, terrain: {}, itex: {}, blocks: {}, lang: {} }, warn = [], cubes = [], has = { blocks: [], items: [], eggs: [] };
    let parts; try { parts = AD.parts(it); } catch (e) { out[it.id] = { fatal: String(e) }; continue; }
    for (const p of parts) {
      Object.assign(P.bp, p.bp || {}); Object.assign(P.rp, p.rp || {}); Object.assign(P.terrain, p.terrain || {}); Object.assign(P.itex, p.itex || {}); Object.assign(P.blocks, p.blocks || {});
      for (const l of p.lang || []) { const i = l.indexOf('='); P.lang[l.slice(0, i)] = l.slice(i + 1); }
      if (p.script) { try { new Function(p.script.replace(/^\s*import[^\n]*\n/gm, '')); } catch (e) { warn.push('СКРИПТ не разбирается: ' + e.message); } }
    }
    const J = {};
    for (const f in P.bp) if (/\.json$/.test(f)) { try { J['bp/' + f] = JSON.parse(P.bp[f]); } catch (e) { warn.push('JSON ошибка bp/' + f + ': ' + e.message); } }
    for (const f in P.rp) if (/\.json$/.test(f) && typeof P.rp[f] === 'string') { try { J['rp/' + f] = JSON.parse(P.rp[f]); } catch (e) { warn.push('JSON ошибка rp/' + f + ': ' + e.message); } }
    const geos = {};
    for (const f in J) if (/^rp\/models\//.test(f)) for (const d of J[f]['minecraft:geometry'] || []) geos[d.description.identifier] = d;
    const own = new Set(), recOut = new Set(), recIn = [];
    for (const f in J) {
      const j = J[f];
      if (j['minecraft:recipe_shaped']) { const s = j['minecraft:recipe_shaped']; recOut.add(s.result.item || s.result); for (const k in s.key) recIn.push([f, s.key[k].item || s.key[k]]); }
      if (j['minecraft:recipe_shapeless'] && j['minecraft:recipe_shapeless'].ingredients.reduce((a, g) => a + (g.count || 1), 0) > 9) warn.push(f + ': РЕЦЕПТ БОЛЬШЕ 9 КЛЕТОК');
      if (j['minecraft:recipe_shaped'] && (j['minecraft:recipe_shaped'].pattern.length > 3 || j['minecraft:recipe_shaped'].pattern.some(r => r.length > 3))) warn.push(f + ': узор больше 3×3');
      if (j['minecraft:recipe_shapeless']) { const s = j['minecraft:recipe_shapeless']; recOut.add(s.result.item || s.result); for (const g of s.ingredients) recIn.push([f, g.item || g]); }
      if (j['minecraft:recipe_furnace']) { const s = j['minecraft:recipe_furnace']; recOut.add(s.output.item || s.output); recIn.push([f, s.input.item || s.input]); }
    }
    const texOk = (n, atlas) => { const e = (atlas === 'i' ? P.itex : P.terrain)[n]; if (!e) return false; let p = e.textures; if (Array.isArray(p)) p = p[0]; if (p && p.path) p = p.path; return !!P.rp[p + '.png']; };
    for (const f in J) {
      const B = J[f]['minecraft:block']; if (!B) continue;
      const id = B.description.identifier, c = B.components || {}; own.add(id); has.blocks.push(id);
      const cat = (B.description.menu_category || {}).category;
      if (!cat || cat === 'none') warn.push(id + ': НЕТ в творческом инвентаре');
      if (!P.lang['tile.' + id + '.name']) warn.push(id + ': нет названия');
      if (!recOut.has(id)) warn.push(id + ': нет рецепта');
      let g = c['minecraft:geometry']; if (g && g.identifier) g = g.identifier;
      const mi = c['minecraft:material_instances'];
      if (mi && !g) warn.push(id + ': material_instances без minecraft:geometry (с 1.21.80 нужны оба)');
      if (!g || /full_block|full_cube/.test(g)) cubes.push(id);
      if (g && !/^minecraft:/.test(g)) {
        const d = geos[g]; if (!d) warn.push(id + ': нет геометрии ' + g);
        else {
          const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
          for (const b of d.bones || []) for (const cu of b.cubes || []) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], cu.origin[k]); mx[k] = Math.max(mx[k], cu.origin[k] + cu.size[k]); }
          const sz = mx.map((v, k) => +(v - mn[k]).toFixed(2));
          if (sz.some(v => v > 30)) warn.push(id + ': ГЕОМЕТРИЯ БОЛЬШЕ 30 px ' + JSON.stringify(sz) + ' min ' + JSON.stringify(mn) + ' max ' + JSON.stringify(mx));
          if (mn.some(v => v < -30) || mx.some(v => v > 30)) warn.push(id + ': геометрия за пределами ±30');
          const unit = [[-8, 8], [0, 16], [-8, 8]]; for (let k = 0; k < 3; k++) if (mx[k] <= unit[k][0] || mn[k] >= unit[k][1]) warn.push(id + ': геометрия вне блока по оси ' + k);
        }
      }
      if (mi) for (const k in mi) { const t = mi[k].texture; if (t && !texOk(t)) warn.push(id + ': нет текстуры ' + t); }
      for (const bk of ['minecraft:collision_box', 'minecraft:selection_box']) {
        const b = c[bk]; if (!b || b === true || b === false) continue;
        const o = b.origin, s = b.size, top = bk === 'minecraft:collision_box' ? 24 : 16;
        if (o[0] < -8 || o[1] < 0 || o[2] < -8 || o[0] + s[0] > 8 || o[1] + s[1] > top || o[2] + s[2] > 8) warn.push(id + ': ' + bk + ' вне блока ' + JSON.stringify(b));
      }
      for (const perm of B.permutations || []) { const pc = perm.components || {}; let pg = pc['minecraft:geometry']; if (pg && pg.identifier) pg = pg.identifier; if (pg && !/^minecraft:/.test(pg) && !geos[pg]) warn.push(id + ': нет геометрии (состояние) ' + pg); }
    }
    for (const f in J) {
      const I = J[f]['minecraft:item']; if (!I) continue;
      const id = I.description.identifier, c = I.components || {}; own.add(id); has.items.push(id);
      const cat = (I.description.menu_category || {}).category; if (!cat || cat === 'none') warn.push(id + ': предмет НЕ в творческом');
      let ic = c['minecraft:icon']; if (ic && typeof ic === 'object') ic = ic.textures ? ic.textures.default : ic.texture;
      if (!ic || !texOk(ic, 'i')) warn.push(id + ': нет картинки ' + ic);
      if (!recOut.has(id)) warn.push(id + ': нет рецепта (предмет)');
    }
    const cl = {}; for (const f in J) { const C = J[f]['minecraft:client_entity']; if (C) cl[C.description.identifier] = C.description; }
    for (const f in J) {
      const Ent = J[f]['minecraft:entity']; if (!Ent) continue;
      const d = Ent.description, id = d.identifier, C = cl[id];
      if (!C) { warn.push(id + ': нет клиентской части (невидим)'); continue; }
      for (const k in C.geometry || {}) if (!geos[C.geometry[k]] && !/^geometry\.(humanoid|chicken)/.test(C.geometry[k])) warn.push(id + ': нет геометрии ' + C.geometry[k]);
      for (const k in C.textures || {}) if (!P.rp[C.textures[k] + '.png']) warn.push(id + ': нет текстуры ' + C.textures[k]);
      if (d.is_spawnable !== false && C.spawn_egg) { own.add(id + '_spawn_egg'); has.eggs.push(id); if (!recOut.has(id + '_spawn_egg')) warn.push(id + ': нет рецепта яйца'); }
      else if (d.is_spawnable) warn.push(id + ': нет яйца (spawn_egg)');
    }
    for (const [f, ing] of recIn) if (/^mchub:/.test(ing) && !own.has(ing)) warn.push(f + ': ингредиент не существует ' + ing);
    out[it.id] = { name: it.name, cat: it.cat, blocks: has.blocks.length, items: has.items.length, eggs: has.eggs.length, cubes, warn };
  }
  return out;
};
