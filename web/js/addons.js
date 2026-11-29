'use strict';
// Настоящие паки для Minecraft Bedrock: читы и моды на скриптах, новые мобы, мебель-блоки.
// Тексты скриптов пишутся здесь обычными функциями и вставляются в пак как исходный код (в приложении они не выполняются).
(function () {
  const AD = MC.addons = {};
  const SV = '1.11.0', UIV = '1.1.0', ENGINE = [1, 21, 0];
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };

  // ================= общие помощники внутри пака =================
  function HELPERS() {
    const safe = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
    const run = (dim, c) => { try { if (dim.runCommand) return dim.runCommand(c); } catch (e) { } try { return dim.runCommandAsync(c); } catch (e) { } };
    const fx = (p, id, t, a) => { try { p.addEffect(id, t, { amplifier: a, showParticles: false }); } catch (e) { } };
    const unfx = (p, id) => { try { p.removeEffect(id); } catch (e) { } };
    const bar = (p, t) => { try { p.onScreenDisplay.setActionBar(t); } catch (e) { } };
    const say = (p, t) => { try { p.sendMessage(t); } catch (e) { } };
    const snd = (p, s, pitch) => { try { p.playSound(s, { pitch: pitch || 1, volume: 1 }); } catch (e) { } };
    const ptc = (d, id, l) => { try { d.spawnParticle(id, l); } catch (e) { } };
    const pitchOf = p => safe(() => p.getRotation().x, 0);
    const yawOf = p => safe(() => p.getRotation().y, 0);
    const blockAt = (d, x, y, z) => safe(() => d.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }));
    const isAir = b => !!b && (b.isAir === true || b.typeId === 'minecraft:air');
    const players = () => safe(() => world.getAllPlayers(), []);
    const held = p => safe(() => { const inv = p.getComponent('minecraft:inventory'); const slot = p.selectedSlotIndex !== undefined ? p.selectedSlotIndex : p.selectedSlot; return inv.container.getItem(slot); });
    let T = 0;
    system.runInterval(() => { T++; }, 1);
    const GS = new Map();
    // жесты: сколько раз быстро присел (n) и сколько тиков держит присед (hold)
    function gesture(p) {
      let g = GS.get(p.id); if (!g) GS.set(p.id, g = { s: false, e: [], h: 0 });
      const s = !!p.isSneaking, r = { n: 0, hold: 0 };
      if (s && !g.s) { g.e.push(T); g.e = g.e.filter(t => T - t <= 14); r.n = g.e.length; }
      g.h = s ? g.h + 1 : 0; r.hold = g.h; g.s = s; return r;
    }
    try { world.afterEvents.playerSpawn.subscribe(ev => { if (ev.initialSpawn) system.runTimeout(() => say(ev.player, '§d[MC HUB]§r ' + HELLO), 60); }); } catch (e) { }
  }

  // ================= ЧИТЫ =================
  const CH = {};
  CH.xray = function () {
    const SOLID = /(^|:)(stone|deepslate|cobbled_deepslate|granite|diorite|andesite|tuff|calcite|dirt|coarse_dirt|gravel|netherrack|blackstone|basalt|smooth_basalt|end_stone|sandstone|red_sandstone|clay|dripstone_block|terracotta|.+_terracotta|sand|red_sand|mud|soul_sand|soul_soil|cobblestone|mossy_cobblestone)$/;
    const KEY = 'mchub_xray', active = new Map();
    function restore(list, d) { for (const it of list) { const b = blockAt(d, it.x, it.y, it.z); if (b && b.typeId === 'minecraft:glass') { try { if (it.perm) b.setPermutation(it.perm); else b.setType(it.id); } catch (e) { } } } }
    system.runTimeout(() => {
      const s = safe(() => world.getDynamicProperty(KEY));
      if (typeof s === 'string' && s.indexOf('|') > 0) {
        const i = s.indexOf('|'), d = safe(() => world.getDimension(s.slice(0, i)));
        if (d) restore(s.slice(i + 1).split(';').filter(Boolean).map(t => { const a = t.split(','); return { x: +a[0], y: +a[1], z: +a[2], id: a[3] }; }), d);
        safe(() => world.setDynamicProperty(KEY, ''));
      }
    }, 80);
    function start(p) {
      const d = p.dimension, c = p.location, R = 6, list = [];
      const cx = Math.floor(c.x), cy = Math.floor(c.y), cz = Math.floor(c.z);
      for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
        if (x * x + y * y + z * z > R * R) continue;
        const b = blockAt(d, cx + x, cy + y, cz + z); if (!b) continue;
        const id = b.typeId; if (!SOLID.test(id)) continue;
        const perm = b.permutation;
        try { b.setType('minecraft:glass'); list.push({ x: cx + x, y: cy + y, z: cz + z, id, perm }); } catch (e) { }
      }
      active.set(p.id, { list, dim: d, until: T + 240 });
      const s = list.map(i => i.x + ',' + i.y + ',' + i.z + ',' + i.id).join(';');
      if (s.length < 30000) safe(() => world.setDynamicProperty(KEY, d.id + '|' + s));
      snd(p, 'random.orb', 0.6); bar(p, '§bРентген включён на 12 секунд!');
    }
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p), a = active.get(p.id);
        if (a && T >= a.until) { restore(a.list, a.dim); active.delete(p.id); safe(() => world.setDynamicProperty(KEY, '')); bar(p, '§7Рентген выключен'); continue; }
        if (g.n === 2 && pitchOf(p) > 45 && !a) start(p);
        else if (a && T % 20 === 0) bar(p, '§bРентген: ' + Math.ceil((a.until - T) / 20) + ' с');
      }
    }, 1);
  };
  CH.radar = function () {
    const R = 10, Y0 = -14, Y1 = 6, TARGET = /diamond_ore$/, S = new Map();
    const ARR = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    function show(p, s) {
      const b = s.best, L = p.location;
      if (!b) { if (p.isSneaking) bar(p, '§7Алмазов рядом нет'); return; }
      const dx = b.x + 0.5 - L.x, dy = b.y - Math.floor(L.y), dz = b.z + 0.5 - L.z;
      const dist = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz));
      let rel = Math.atan2(-dx, dz) * 180 / Math.PI - yawOf(p); rel = ((rel % 360) + 540) % 360 - 180;
      const k = ((Math.round(rel / 45) % 8) + 8) % 8;
      const v = dy < -1 ? ' §7ниже на ' + (-dy) : dy > 1 ? ' §7выше на ' + dy : '';
      bar(p, '§bАлмазы: §f' + dist + ' бл. §e' + ARR[k] + v);
    }
    system.runInterval(() => {
      for (const p of players()) {
        let s = S.get(p.id); const L = p.location;
        if (!s) S.set(p.id, s = { layer: Y0, best: null, cur: null, o: null });
        if (s.layer === Y0) { s.o = { x: Math.floor(L.x), y: Math.floor(L.y), z: Math.floor(L.z) }; s.cur = null; }
        const o = s.o, d = p.dimension, y = o.y + s.layer;
        for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
          const b = blockAt(d, o.x + x, y, o.z + z);
          if (b && TARGET.test(b.typeId)) { const dist = x * x + s.layer * s.layer + z * z; if (!s.cur || dist < s.cur.dist) s.cur = { x: o.x + x, y, z: o.z + z, dist }; }
        }
        s.layer++;
        if (s.layer > Y1) { s.layer = Y0; s.best = s.cur; }
        if (T % 10 === 0) show(p, s);
      }
    }, 1);
  };
  const flyFn = (amp, flame) => {
    const f = function () {
      system.runInterval(() => {
        for (const p of players()) {
          const up = p.isJumping === true || pitchOf(p) < -65;
          if (up) {
            fx(p, 'levitation', 4, AMP);
            if (FLAME) { const l = p.location; ptc(p.dimension, 'minecraft:basic_flame_particle', { x: l.x, y: l.y + 0.2, z: l.z }); ptc(p.dimension, 'minecraft:basic_smoke_particle', { x: l.x, y: l.y - 0.3, z: l.z }); }
          } else if (!p.isOnGround) fx(p, 'slow_falling', 10, 0);
        }
      }, 2);
    };
    const g = () => 'const AMP = ' + amp + ', FLAME = ' + flame + ';\n' + body(f); g.gen = true; return g;
  };
  CH.fly = flyFn(3, false);
  CH.jetpack = flyFn(7, true);
  const effectsFn = (list, every) => { const g = () => 'const FX = ' + JSON.stringify(list) + ';\nsystem.runInterval(() => { for (const p of players()) for (const e of FX) fx(p, e[0], e[1], e[2]); }, ' + every + ');\n'; g.gen = true; return g; };
  CH.god = effectsFn([['resistance', 100, 4], ['regeneration', 100, 2], ['fire_resistance', 100, 0], ['water_breathing', 100, 0], ['saturation', 2, 1]], 40);
  CH.food = effectsFn([['saturation', 2, 0]], 40);
  CH.night = effectsFn([['night_vision', 600, 0]], 100);
  CH.speed = effectsFn([['speed', 100, 3]], 40);
  CH.jump = effectsFn([['jump_boost', 100, 5]], 40);
  CH.map = function () {
    const ON = () => run(world.getDimension('overworld'), 'gamerule showcoordinates true');
    system.runTimeout(ON, 40); system.runInterval(ON, 1200);
    const DIR = ['Юг', 'Юго-запад', 'Запад', 'Северо-запад', 'Север', 'Северо-восток', 'Восток', 'Юго-восток'];
    system.runInterval(() => {
      for (const p of players()) {
        if (!p.isSneaking) continue;
        const y = ((yawOf(p) % 360) + 360) % 360, L = p.location;
        let t = '§eСмотришь: §f' + DIR[Math.round(y / 45) % 8];
        const sp = safe(() => world.getDefaultSpawnLocation());
        if (sp) t += ' §7· до точки появления §f' + Math.round(Math.hypot(L.x - sp.x, L.z - sp.z)) + ' бл.';
        bar(p, t);
      }
    }, 10);
  };
  CH.timber = function () {
    const N = []; for (let x = -1; x <= 1; x++) for (let y = 0; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) N.push([x, y, z]);
    world.afterEvents.playerBreakBlock.subscribe(ev => {
      const p = ev.player; if (p.isSneaking) return;
      const id = safe(() => ev.brokenBlockPermutation.type.id); if (!id || !/(_log|_stem|:log2?)$/.test(id)) return;
      const d = ev.dimension || p.dimension, o = ev.block.location, seen = new Set(), q = [], out = [];
      for (const n of N) q.push([o.x + n[0], o.y + n[1], o.z + n[2]]);
      while (q.length && out.length < 120) {
        const c = q.shift(), k = c.join(','); if (seen.has(k)) continue; seen.add(k);
        if (c[1] < o.y) continue;
        const b = blockAt(d, c[0], c[1], c[2]); if (!b || b.typeId !== id) continue;
        out.push(c); for (const n of N) q.push([c[0] + n[0], c[1] + n[1], c[2] + n[2]]);
      }
      if (!out.length) return;
      let i = 0; snd(p, 'random.break', 0.7);
      const h = system.runInterval(() => { for (let k = 0; k < 4 && i < out.length; k++, i++) run(d, 'setblock ' + out[i][0] + ' ' + out[i][1] + ' ' + out[i][2] + ' air destroy'); if (i >= out.length) system.clearRun(h); }, 1);
    });
  };
  CH.vein = function () {
    const STONY = /(stone|deepslate|granite|diorite|andesite|tuff|calcite|dirt|gravel|netherrack|blackstone|basalt|end_stone|sandstone|clay|terracotta|sand|cobblestone|_ore)$/;
    world.afterEvents.playerBreakBlock.subscribe(ev => {
      const p = ev.player; if (p.isSneaking) return;
      const it = safe(() => ev.itemStackBeforeBreak) || held(p); if (!it || !/pickaxe$/.test(it.typeId)) return;
      const id = safe(() => ev.brokenBlockPermutation.type.id); if (!id || !STONY.test(id)) return;
      const v = safe(() => p.getViewDirection(), { x: 0, y: 0, z: 1 }), ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
      const o = ev.block.location, d = ev.dimension || p.dimension;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        let x = o.x, y = o.y, z = o.z;
        if (ay >= ax && ay >= az) { x += a; z += b; } else if (ax >= az) { y += a; z += b; } else { x += a; y += b; }
        const bl = blockAt(d, x, y, z); if (bl && STONY.test(bl.typeId)) run(d, 'setblock ' + x + ' ' + y + ' ' + z + ' air destroy');
      }
    });
  };
  CH.home = function () {
    const KEY = 'mchub_home', MEM = new Map();
    const getHome = p => { let s = safe(() => p.getDynamicProperty(KEY)); if (typeof s !== 'string') s = MEM.get(p.id); if (typeof s !== 'string') return null; try { return JSON.parse(s); } catch (e) { return null; } };
    function go(p) {
      let h = getHome(p), dim = null;
      if (h) dim = safe(() => world.getDimension(h.d));
      else { const sp = safe(() => p.getSpawnPoint()); if (sp) { h = sp; dim = sp.dimension; } }
      if (!h) { bar(p, '§eСначала запомни дом: посмотри вверх и посиди 3 секунды'); return; }
      ptc(p.dimension, 'minecraft:totem_particle', p.location);
      try { p.teleport({ x: h.x, y: h.y, z: h.z }, { dimension: dim || p.dimension }); } catch (e) { run(p.dimension, 'tp "' + p.name + '" ' + h.x + ' ' + h.y + ' ' + h.z); }
      system.runTimeout(() => { snd(p, 'mob.endermen.portal'); ptc(p.dimension, 'minecraft:totem_particle', p.location); bar(p, '§dТы дома!'); }, 2);
    }
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p), up = pitchOf(p) < -50;
        if (up && g.hold === 50) { const L = p.location, s = JSON.stringify({ x: L.x, y: L.y, z: L.z, d: p.dimension.id }); MEM.set(p.id, s); safe(() => p.setDynamicProperty(KEY, s)); snd(p, 'random.levelup'); bar(p, '§aДом запомнен!'); }
        else if (up && g.n === 2) go(p);
      }
    }, 1);
  };
  CH.magnet = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const L = p.location;
        for (const type of ['minecraft:item', 'minecraft:xp_orb']) {
          const es = safe(() => p.dimension.getEntities({ type, location: L, maxDistance: 9 }), []);
          for (const e of es) { try { e.teleport({ x: L.x, y: L.y + 0.4, z: L.z }); } catch (x) { } }
        }
      }
    }, 5);
  };
  CH.day = function () {
    const ON = () => { const d = world.getDimension('overworld'); run(d, 'gamerule dodaylightcycle false'); run(d, 'time set noon'); };
    system.runTimeout(ON, 40); system.runInterval(ON, 2400);
  };
  CH.chest = function () {
    const ITEMS = [['minecraft:diamond', 64, 'Алмазы'], ['minecraft:netherite_ingot', 64, 'Незерит'], ['minecraft:iron_ingot', 64, 'Железо'], ['minecraft:gold_ingot', 64, 'Золото'], ['minecraft:emerald', 64, 'Изумруды'], ['minecraft:diamond_sword', 1, 'Алмазный меч'], ['minecraft:diamond_pickaxe', 1, 'Алмазная кирка'], ['minecraft:elytra', 1, 'Элитры'], ['minecraft:totem_of_undying', 1, 'Тотем бессмертия'], ['minecraft:golden_apple', 64, 'Золотые яблоки'], ['minecraft:cooked_beef', 64, 'Стейки'], ['minecraft:ender_pearl', 16, 'Жемчуг Края'], ['minecraft:firework_rocket', 64, 'Фейерверки'], ['minecraft:tnt', 64, 'TNT'], ['minecraft:obsidian', 64, 'Обсидиан'], ['minecraft:torch', 64, 'Факелы'], ['minecraft:glass', 64, 'Стекло'], ['minecraft:oak_log', 64, 'Брёвна']];
    function give(p, id, n) {
      try { const c = p.getComponent('minecraft:inventory').container; const left = c.addItem(new ItemStack(id, n)); if (left) p.dimension.spawnItem(left, p.location); }
      catch (e) { run(p.dimension, 'give "' + p.name + '" ' + id + ' ' + n); }
      snd(p, 'random.pop');
    }
    function open(p) {
      const f = new ActionFormData().title('Сундук всего').body('Выбери, что положить в инвентарь');
      for (const it of ITEMS) f.button(it[2] + ' ×' + it[1]);
      f.show(p).then(r => { if (r.canceled || r.selection === undefined) return; const it = ITEMS[r.selection]; give(p, it[0], it[1]); open(p); }).catch(() => { });
    }
    system.runInterval(() => { for (const p of players()) { const g = gesture(p); if (g.n === 3 && Math.abs(pitchOf(p)) < 40) open(p); } }, 1);
  };

  // ================= МОДЫ НА СКРИПТАХ =================
  const MS = {};
  MS.elevator = function () {
    const EL = 'minecraft:iron_block', S = new Map();
    const free = (d, x, y, z) => isAir(blockAt(d, x, y, z)) && isAir(blockAt(d, x, y + 1, z));
    function move(p, d, x, y, z, dir) {
      for (let k = 2; k <= 48; k++) {
        const yy = y - 1 + dir * k, b = blockAt(d, x, yy, z);
        if (b && b.typeId === EL && free(d, x, yy + 1, z)) {
          try { p.teleport({ x: x + 0.5, y: yy + 1, z: z + 0.5 }, { dimension: d, keepVelocity: false }); } catch (e) { return; }
          S.get(p.id).cd = 8; snd(p, 'note.pling', dir > 0 ? 1.4 : 0.8);
          ptc(d, 'minecraft:villager_happy', { x: x + 0.5, y: yy + 1.5, z: z + 0.5 });
          bar(p, dir > 0 ? '§aЛифт: вверх ▲' : '§aЛифт: вниз ▼'); return;
        }
      }
      bar(p, '§7Лифт: дальше этажей нет');
    }
    system.runInterval(() => {
      for (const p of players()) {
        let s = S.get(p.id); if (!s) S.set(p.id, s = { j: false, k: false, cd: 0 });
        if (s.cd > 0) s.cd--;
        const L = p.location, d = p.dimension, x = Math.floor(L.x), y = Math.floor(L.y), z = Math.floor(L.z);
        const under = blockAt(d, x, y - 1, z), onEl = under && under.typeId === EL;
        const j = p.isJumping === true || safe(() => p.getVelocity().y, 0) > 0.3, k = !!p.isSneaking;
        if (onEl && !s.cd) { if (j && !s.j) move(p, d, x, y, z, 1); else if (k && !s.k) move(p, d, x, y, z, -1); }
        s.j = j; s.k = k;
      }
    }, 1);
  };
  MS.conveyor = function () {
    const BELT = 'minecraft:magenta_glazed_terracotta';
    const DIRS = { 2: [0, -1], 3: [0, 1], 4: [-1, 0], 5: [1, 0], north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
    const dirOf = b => DIRS[safe(() => b.permutation.getState('facing_direction'))] || DIRS[safe(() => b.permutation.getState('minecraft:cardinal_direction'))] || DIRS[safe(() => b.permutation.getState('minecraft:facing_direction'))];
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location;
        const under = blockAt(d, L.x, L.y - 0.5, L.z);
        if (under && under.typeId === BELT && !p.isSneaking) { const v = dirOf(under); if (v) safe(() => p.applyKnockback(v[0], v[1], 0.28, 0)); }
        const items = safe(() => d.getEntities({ type: 'minecraft:item', location: L, maxDistance: 32 }), []);
        for (const e of items) {
          const l = e.location, b = blockAt(d, l.x, l.y - 0.3, l.z);
          if (b && b.typeId === BELT) { const v = dirOf(b); if (v) { try { e.teleport({ x: l.x + v[0] * 0.22, y: l.y, z: l.z + v[1] * 0.22 }); } catch (x) { } } }
        }
      }
    }, 2);
  };
  MS.farm = function () {
    const CROPS = { 'minecraft:wheat': ['minecraft:wheat', 'minecraft:wheat_seeds'], 'minecraft:carrots': ['minecraft:carrot'], 'minecraft:potatoes': ['minecraft:potato'], 'minecraft:beetroot': ['minecraft:beetroot', 'minecraft:beetroot_seeds'] };
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location, cx = Math.floor(L.x), cy = Math.floor(L.y), cz = Math.floor(L.z);
        for (let x = -5; x <= 5; x++) for (let y = -2; y <= 2; y++) for (let z = -5; z <= 5; z++) {
          const b = blockAt(d, cx + x, cy + y, cz + z); if (!b) continue;
          const drop = CROPS[b.typeId]; if (!drop) continue;
          const g = safe(() => b.permutation.getState('growth')); if (typeof g !== 'number') continue;
          if (g >= 7) {
            try { b.setPermutation(b.permutation.withState('growth', 0)); } catch (e) { continue; }
            const loc = { x: b.location.x + 0.5, y: b.location.y + 0.6, z: b.location.z + 0.5 };
            for (const id of drop) safe(() => d.spawnItem(new ItemStack(id, /seeds$/.test(id) ? 1 : 2), loc));
            ptc(d, 'minecraft:villager_happy', loc);
          } else if (Math.random() < 0.5) safe(() => b.setPermutation(b.permutation.withState('growth', Math.min(7, g + 1))));
        }
      }
    }, 40);
  };
  MS.dance = function () {
    const SKIP = /player|item|xp_orb|arrow|fishing|painting|armor_stand|minecart|boat|tnt|falling_block|lightning|ender_crystal|snowball|egg|ender_pearl|fireball|wither_skull|shulker_bullet|area_effect|npc|trident|potion/;
    system.runInterval(() => {
      for (const p of players()) {
        const it = held(p); if (!it || !/music_disc/.test(it.typeId)) continue;
        const es = safe(() => p.dimension.getEntities({ location: p.location, maxDistance: 10 }), []);
        for (const e of es) {
          if (e.id === p.id || SKIP.test(e.typeId)) continue;
          const r = safe(() => e.getRotation(), { x: 0, y: 0 }); safe(() => e.setRotation({ x: r.x, y: r.y + 40 }));
          if (safe(() => e.isOnGround, false) && Math.random() < 0.4) safe(() => e.applyImpulse({ x: 0, y: 0.4, z: 0 }));
          if (Math.random() < 0.3) { const l = e.location; ptc(e.dimension, 'minecraft:note_particle', { x: l.x, y: l.y + 2, z: l.z }); }
        }
        if (T % 8 === 0) snd(p, 'note.harp', 0.6 + Math.random());
        if (T % 40 === 0) bar(p, '§dДискотека! §fМобы танцуют');
      }
    }, 4);
  };
  MS.fakediamond = function () {
    world.afterEvents.playerBreakBlock.subscribe(ev => {
      const id = safe(() => ev.brokenBlockPermutation.type.id); if (!id || !/diamond_ore$/.test(id)) return;
      if (Math.random() > 0.6) return;
      const p = ev.player, d = ev.dimension || p.dimension, o = ev.block.location, c = { x: o.x + 0.5, y: o.y + 0.5, z: o.z + 0.5 };
      system.runTimeout(() => {
        const items = safe(() => d.getEntities({ type: 'minecraft:item', location: c, maxDistance: 2 }), []);
        for (const e of items) { const st = safe(() => e.getComponent('minecraft:item').itemStack); if (st && st.typeId === 'minecraft:diamond') { try { e.remove(); } catch (x) { safe(() => e.kill()); } } }
        const r = Math.floor(Math.random() * 5);
        if (r === 0) safe(() => d.spawnEntity('minecraft:chicken', c));
        else if (r === 1) safe(() => d.spawnItem(new ItemStack('minecraft:dirt', 1), c));
        else if (r === 2) safe(() => d.spawnItem(new ItemStack('minecraft:cookie', 3), c));
        else if (r === 3) safe(() => d.spawnEntity('minecraft:pig', c));
        else safe(() => d.spawnItem(new ItemStack('minecraft:rotten_flesh', 1), c));
        ptc(d, 'minecraft:totem_particle', c); snd(p, 'random.burp'); bar(p, '§eХа-ха! Это был фальшивый алмаз!');
      }, 2);
    });
  };
  MS.confetti = function () {
    const COL = ['red', 'orange', 'yellow', 'lime', 'light_blue', 'purple', 'pink', 'white'];
    function confetti(d, l) {
      for (let i = 0; i < 30; i++) ptc(d, 'minecraft:totem_particle', { x: l.x + (Math.random() - 0.5) * 3, y: l.y + Math.random() * 3, z: l.z + (Math.random() - 0.5) * 3 });
      for (let i = 0; i < 8; i++) ptc(d, 'minecraft:villager_happy', { x: l.x + (Math.random() - 0.5) * 2, y: l.y + 1 + Math.random() * 2, z: l.z + (Math.random() - 0.5) * 2 });
      for (let i = 0; i < 5; i++) safe(() => d.spawnItem(new ItemStack('minecraft:' + COL[Math.floor(Math.random() * COL.length)] + '_wool', 1), { x: l.x, y: l.y + 1, z: l.z }));
      safe(() => world.playSound('firework.twinkle', l));
    }
    const ex = safe(() => world.beforeEvents.explosion);
    if (ex) ex.subscribe(ev => {
      const s = safe(() => ev.source && ev.source.typeId); if (s !== 'minecraft:tnt' && s !== 'minecraft:tnt_minecart') return;
      safe(() => ev.setImpactedBlocks([]));
      const l = safe(() => ev.source.location), d = ev.dimension;
      if (l) system.run(() => confetti(d, l));
    });
  };
  MS.fog = function () {
    let night = null;
    system.runTimeout(() => run(world.getDimension('overworld'), 'fog @a remove mchub_fog'), 40);
    system.runInterval(() => {
      const t = safe(() => world.getTimeOfDay(), 6000), n = t >= 12800 && t <= 23200;
      if (n === night) return; night = n;
      const d = world.getDimension('overworld');
      if (n) { run(d, 'fog @a push mchub:night_fog mchub_fog'); for (const p of players()) bar(p, '§7Опустился туман… Тень где-то рядом'); }
      else run(d, 'fog @a remove mchub_fog');
    }, 100);
    try { world.afterEvents.playerSpawn.subscribe(ev => { if (night) run(ev.player.dimension, 'fog "' + ev.player.name + '" push mchub:night_fog mchub_fog'); }); } catch (e) { }
  };

  // ================= сборка паков =================
  function manifest(item, kind, extra) {
    const u = s => MC.uuid(item.id + ':' + kind + ':' + s);
    const m = { format_version: 2, header: { name: 'MC HUB: ' + item.name + (kind === 'rp' ? ' (ресурсы)' : ''), description: item.desc.slice(0, 120), uuid: u('h'), version: [1, 0, 0], min_engine_version: ENGINE }, modules: [] };
    if (kind === 'bp') {
      m.modules.push({ type: 'data', uuid: u('d'), version: [1, 0, 0] });
      if (extra.script) { m.modules.push({ type: 'script', language: 'javascript', uuid: u('s'), version: [1, 0, 0], entry: 'scripts/main.js' }); m.dependencies = [{ module_name: '@minecraft/server', version: SV }]; if (extra.ui) m.dependencies.push({ module_name: '@minecraft/server-ui', version: UIV }); }
      if (extra.rp) (m.dependencies = m.dependencies || []).push({ uuid: MC.uuid(item.id + ':rp:h'), version: [1, 0, 0] });
    } else m.modules.push({ type: 'resources', uuid: u('r'), version: [1, 0, 0] });
    return m;
  }
  function scriptSource(item, fnOrSrc, hello, ui) {
    const src = typeof fnOrSrc === 'string' ? fnOrSrc : body(fnOrSrc);
    return '// MC HUB — ' + item.name + '\nimport { world, system, ItemStack } from "@minecraft/server";\n' + (ui ? 'import { ActionFormData } from "@minecraft/server-ui";\n' : '') +
      'const HELLO = ' + JSON.stringify(hello) + ';\n' + body(HELPERS) + '\n' + src;
  }
  const iconPNG = item => { const c = MC.canvas(256, 256); MC.app.drawArt(item, c); return MC.canvasPNG(c); };
  const LANG = lines => { const t = lines.join('\n') + '\n'; return [{ n: 'texts/en_US.lang', d: t }, { n: 'texts/ru_RU.lang', d: t }, { n: 'texts/languages.json', d: '["en_US","ru_RU"]' }]; };

  // ---------- мобы ----------
  const HUMANOID_GEO = (() => {
    const box = (o, s, uv, inf) => Object.assign({ origin: o, size: s, uv }, inf ? { inflate: inf } : {});
    return {
      format_version: '1.12.0',
      'minecraft:geometry': [{
        description: { identifier: 'geometry.mchub_humanoid', texture_width: 64, texture_height: 64, visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0, 1.5, 0] },
        bones: [
          { name: 'root', pivot: [0, 0, 0] },
          { name: 'body', parent: 'root', pivot: [0, 24, 0], cubes: [box([-4, 12, -2], [8, 12, 4], [16, 16])] },
          { name: 'jacket', parent: 'body', pivot: [0, 24, 0], cubes: [box([-4, 12, -2], [8, 12, 4], [16, 32], 0.25)] },
          { name: 'head', parent: 'body', pivot: [0, 24, 0], cubes: [box([-4, 24, -4], [8, 8, 8], [0, 0])] },
          { name: 'hat', parent: 'head', pivot: [0, 24, 0], cubes: [box([-4, 24, -4], [8, 8, 8], [32, 0], 0.5)] },
          { name: 'rightArm', parent: 'body', pivot: [-5, 22, 0], cubes: [box([-8, 12, -2], [4, 12, 4], [40, 16])] },
          { name: 'rightSleeve', parent: 'rightArm', pivot: [-5, 22, 0], cubes: [box([-8, 12, -2], [4, 12, 4], [40, 32], 0.25)] },
          { name: 'leftArm', parent: 'body', pivot: [5, 22, 0], cubes: [box([4, 12, -2], [4, 12, 4], [32, 48])] },
          { name: 'leftSleeve', parent: 'leftArm', pivot: [5, 22, 0], cubes: [box([4, 12, -2], [4, 12, 4], [48, 48], 0.25)] },
          { name: 'rightLeg', parent: 'root', pivot: [-1.9, 12, 0], cubes: [box([-3.9, 0, -2], [4, 12, 4], [0, 16])] },
          { name: 'rightPants', parent: 'rightLeg', pivot: [-1.9, 12, 0], cubes: [box([-3.9, 0, -2], [4, 12, 4], [0, 32], 0.25)] },
          { name: 'leftLeg', parent: 'root', pivot: [1.9, 12, 0], cubes: [box([-0.1, 0, -2], [4, 12, 4], [16, 48])] },
          { name: 'leftPants', parent: 'leftLeg', pivot: [1.9, 12, 0], cubes: [box([-0.1, 0, -2], [4, 12, 4], [0, 48], 0.25)] }
        ]
      }]
    };
  })();

  // палитра-атлас 64×64: цвета 4×4 слева сверху, текстуры 16×16 справа и снизу
  function makeAtlas() {
    const cv = MC.canvas(64, 64), x = cv.getContext('2d'), colors = new Map(), slots = new Map();
    const SLOT_POS = [[32, 0], [48, 0], [32, 16], [48, 16], [32, 32], [48, 32], [0, 32], [16, 32], [0, 48], [16, 48], [32, 48], [48, 48]];
    const avg = name => { const t = MC.tex.get(name), d = t.getContext('2d').getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return MC.toHex(r / n, g / n, b / n); };
    return {
      cv,
      uv(mat) {
        if (mat && typeof mat === 'object') mat = mat.color || mat.tex;
        if (!mat) mat = '#888888';
        let col = null;
        if (mat[0] === '#') col = mat; else if (/^[cfn]:/.test(mat)) col = mat.slice(2);
        if (!col && ['planks', 'leaves', 'screen', 'quartz', 'metal', 'dark_planks', 'glass', 'chest', 'iron_block', 'gold_block', 'bookshelf'].indexOf(mat) >= 0) {
          if (!slots.has(mat) && slots.size < SLOT_POS.length) { const p = SLOT_POS[slots.size]; x.drawImage(MC.tex.get(mat), p[0], p[1]); slots.set(mat, p); }
          const p = slots.get(mat); if (p) return { uv: [p[0], p[1]], uv_size: [16, 16] };
        }
        if (!col) col = avg(mat);
        if (!colors.has(col)) { const i = colors.size % 64, cx = (i % 8) * 4, cy = Math.floor(i / 8) * 4; x.fillStyle = col; x.fillRect(cx, cy, 4, 4); colors.set(col, [cx, cy]); }
        const c = colors.get(col); return { uv: [c[0] + 1, c[1] + 1], uv_size: [2, 2] };
      }
    };
  }
  const FACE = { pz: 'south', nz: 'north', px: 'east', nx: 'west', py: 'up', ny: 'down' };
  function geoFromModel(id, list, atlas, scale) {
    const s = 16 * (scale || 1), cubes = [];
    for (const b of list) {
      const faces = MC.r3d.faces(b.mat), uv = {};
      for (const f in FACE) uv[FACE[f]] = atlas.uv(faces[f]);
      cubes.push({ origin: [+(b.x * s).toFixed(2), +(b.y * s).toFixed(2), +(b.z * s).toFixed(2)], size: [+(b.w * s).toFixed(2), +(b.h * s).toFixed(2), +(b.d * s).toFixed(2)], uv });
    }
    return { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.' + id, texture_width: 64, texture_height: 64, visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0], cubes }] }] };
  }
  function chickenGeo(atlas) {
    const W = atlas.uv('#f4f4f4'), R = atlas.uv('#d62828'), O = atlas.uv('#f2a51e'), K = atlas.uv('#111111'), G = atlas.uv('#e2e2e2');
    const all = u => ({ north: u, south: u, east: u, west: u, up: u, down: u });
    return {
      format_version: '1.12.0', 'minecraft:geometry': [{
        description: { identifier: 'geometry.mchub_big_chicken', texture_width: 64, texture_height: 64, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
        bones: [
          { name: 'body', pivot: [0, 6, 0], cubes: [{ origin: [-3, 4, -4], size: [6, 6, 8], uv: all(W) }] },
          { name: 'head', parent: 'body', pivot: [0, 9, -4], cubes: [{ origin: [-2, 9, -6], size: [4, 6, 3], uv: all(W) }, { origin: [-2, 11, -8], size: [4, 2, 2], uv: all(O) }, { origin: [-1, 9, -7], size: [2, 2, 1], uv: all(R) }, { origin: [-1, 15, -5], size: [2, 1, 2], uv: all(R) }, { origin: [-2, 13, -6.2], size: [1, 1, 0.2], uv: all(K) }, { origin: [1, 13, -6.2], size: [1, 1, 0.2], uv: all(K) }] },
          { name: 'wing0', parent: 'body', pivot: [-3, 10, 0], cubes: [{ origin: [-4, 6, -3], size: [1, 4, 6], uv: all(G) }] },
          { name: 'wing1', parent: 'body', pivot: [3, 10, 0], cubes: [{ origin: [3, 6, -3], size: [1, 4, 6], uv: all(G) }] },
          { name: 'leg0', pivot: [-1.5, 4, 0], cubes: [{ origin: [-2, 0, -0.5], size: [1, 4, 1], uv: all(O) }, { origin: [-2.5, 0, -1.5], size: [2, 0.5, 2], uv: all(O) }] },
          { name: 'leg1', pivot: [1.5, 4, 0], cubes: [{ origin: [1, 0, -0.5], size: [1, 4, 1], uv: all(O) }, { origin: [0.5, 0, -1.5], size: [2, 0.5, 2], uv: all(O) }] }
        ]
      }]
    };
  }

  const MOBS = {
    shadow: { id: 'mchub:shadow', name: 'Тень', skin: 'shadow', health: 30, speed: 0.3, damage: 5, scale: 1.25, hostile: true, burns: true, spawn: { surface: true, night: true, weight: 8 }, egg: ['#101014', '#ffffff'], loot: [['minecraft:ender_pearl', 0, 1], ['minecraft:coal', 0, 2]] },
    guest: { id: 'mchub:night_guest', name: 'Ночной гость', skin: 'guest', health: 40, speed: 0.27, damage: 6, scale: 1.1, hostile: true, burns: true, doors: true, spawn: { surface: true, night: true, weight: 6 }, egg: ['#16161c', '#ff2020'], loot: [['minecraft:gold_nugget', 1, 4]] },
    miner: { id: 'mchub:ghost_miner', name: 'Шахтёр-призрак', skin: 'ghost', health: 24, speed: 0.26, damage: 4, scale: 1, hostile: true, ghost: true, spawn: { underground: true, weight: 10 }, egg: ['#dfe6ff', '#d8d06a'], loot: [['minecraft:raw_iron', 0, 2], ['minecraft:raw_gold', 0, 1], ['minecraft:diamond', 0, 1]] },
    robot: { id: 'mchub:robot_helper', name: 'Робот-помощник', skin: 'robot', health: 40, speed: 0.3, damage: 7, scale: 1, tame: 'iron_ingot', spawn: { surface: true, day: true, weight: 4, animal: true }, egg: ['#7d868f', '#38d6ff'], loot: [['minecraft:iron_ingot', 1, 3], ['minecraft:redstone', 0, 4]] },
    chicken: { id: 'mchub:big_chicken', name: 'Гигантская курица', chicken: true, health: 40, speed: 0.28, scale: 5, spawn: { surface: true, day: true, weight: 3, animal: true }, egg: ['#f4f4f4', '#d62828'], loot: [['minecraft:feather', 4, 10], ['minecraft:chicken', 2, 5]] }
  };
  function mobFiles(item, m) {
    const key = m.id.split(':')[1], C = {};
    C['minecraft:type_family'] = { family: ['mchub', key, m.hostile ? 'monster' : 'mob', 'mob'] };
    C['minecraft:health'] = { value: m.health, max: m.health };
    C['minecraft:collision_box'] = m.chicken ? { width: 0.6, height: 0.8 } : { width: 0.6, height: 1.9 };
    C['minecraft:scale'] = { value: m.scale || 1 };
    C['minecraft:movement'] = { value: m.speed };
    C['minecraft:navigation.walk'] = { can_path_over_water: true, avoid_water: true, can_open_doors: !!m.doors, can_pass_doors: true };
    C['minecraft:movement.basic'] = {}; C['minecraft:jump.static'] = {}; C['minecraft:can_climb'] = {};
    C['minecraft:physics'] = {}; C['minecraft:pushable'] = { is_pushable: true, is_pushable_by_piston: true };
    C['minecraft:breathable'] = { total_supply: 15, suffocate_time: 0 };
    C['minecraft:nameable'] = {};
    C['minecraft:loot'] = { table: 'loot_tables/entities/mchub_' + key + '.json' };
    C['minecraft:behavior.float'] = { priority: 0 };
    C['minecraft:behavior.random_stroll'] = { priority: 7, speed_multiplier: 0.9 };
    C['minecraft:behavior.look_at_player'] = { priority: 8, look_distance: 10, probability: 0.03 };
    C['minecraft:behavior.random_look_around'] = { priority: 9 };
    if (m.hostile) {
      C['minecraft:attack'] = { damage: m.damage };
      C['minecraft:behavior.melee_attack'] = { priority: 3, speed_multiplier: 1.2, track_target: false };
      C['minecraft:behavior.nearest_attackable_target'] = { priority: 2, must_see: true, reselect_targets: true, within_radius: 25, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: 25 }] };
      C['minecraft:behavior.hurt_by_target'] = { priority: 1 };
      C['minecraft:despawn'] = { despawn_from_distance: {} };
      C['minecraft:experience_reward'] = { on_death: 'query.last_hit_by_player ? 10 : 0' };
    }
    if (m.burns) C['minecraft:burns_in_daylight'] = {};
    if (m.doors) { C['minecraft:annotation.open_door'] = {}; C['minecraft:behavior.open_door'] = { priority: 6, close_door_after: true }; }
    const groups = {}, events = {};
    if (m.tame) {
      C['minecraft:behavior.tempt'] = { priority: 4, speed_multiplier: 1.1, items: [m.tame] };
      C['minecraft:attack'] = { damage: m.damage };
      C['minecraft:experience_reward'] = { on_death: 'query.last_hit_by_player ? 5 : 0' };
      groups.wild = { 'minecraft:tameable': { probability: 1, tame_items: m.tame, tame_event: { event: 'mchub:tamed', target: 'self' } } };
      groups.tamed = {
        'minecraft:is_tamed': {}, 'minecraft:sittable': {}, 'minecraft:leashable': { soft_distance: 4, hard_distance: 6, max_distance: 10 },
        'minecraft:behavior.stay_while_sitting': { priority: 1 },
        'minecraft:behavior.follow_owner': { priority: 5, speed_multiplier: 1.2, start_distance: 7, stop_distance: 2 },
        'minecraft:behavior.owner_hurt_by_target': { priority: 2 }, 'minecraft:behavior.owner_hurt_target': { priority: 2 },
        'minecraft:behavior.melee_attack': { priority: 3, speed_multiplier: 1.3, track_target: true },
        'minecraft:behavior.nearest_attackable_target': { priority: 4, must_see: true, reselect_targets: true, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'monster' }, max_dist: 16 }] }
      };
      events['minecraft:entity_spawned'] = { add: { component_groups: ['wild'] } };
      events['mchub:tamed'] = { remove: { component_groups: ['wild'] }, add: { component_groups: ['tamed'] } };
    }
    if (m.chicken) {
      C['minecraft:behavior.panic'] = { priority: 1, speed_multiplier: 1.4 };
      C['minecraft:behavior.tempt'] = { priority: 3, speed_multiplier: 1, items: ['wheat_seeds'] };
      C['minecraft:rideable'] = { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.horse', seats: [{ position: [0, 0.62, 0] }] };
      C['minecraft:input_ground_controlled'] = {};
      C['minecraft:spawn_entity'] = { entities: [{ min_wait_time: 240, max_wait_time: 480, spawn_sound: 'plop', spawn_item: 'egg' }] };
      C['minecraft:damage_sensor'] = { triggers: { cause: 'fall', deals_damage: false } };
    }
    const ent = { format_version: '1.16.0', 'minecraft:entity': { description: { identifier: m.id, is_spawnable: true, is_summonable: true, is_experimental: false }, components: C } };
    if (Object.keys(groups).length) { ent['minecraft:entity'].component_groups = groups; ent['minecraft:entity'].events = events; }
    const cond = { 'minecraft:weight': { default: m.spawn.weight }, 'minecraft:herd': { min_size: 1, max_size: 1 } };
    if (m.spawn.underground) { cond['minecraft:spawns_underground'] = {}; cond['minecraft:height_filter'] = { min: -60, max: 40 }; cond['minecraft:brightness_filter'] = { min: 0, max: 7, adjust_for_weather: false }; cond['minecraft:difficulty_filter'] = { min: 'easy', max: 'hard' }; cond['minecraft:biome_filter'] = { test: 'has_biome_tag', value: 'overworld' }; }
    else { cond['minecraft:spawns_on_surface'] = {}; cond['minecraft:biome_filter'] = { test: 'has_biome_tag', value: m.spawn.animal ? 'animal' : 'monster' }; }
    if (m.spawn.night) { cond['minecraft:brightness_filter'] = { min: 0, max: 7, adjust_for_weather: true }; cond['minecraft:difficulty_filter'] = { min: 'easy', max: 'hard' }; }
    if (m.spawn.day) cond['minecraft:brightness_filter'] = { min: 7, max: 15, adjust_for_weather: false };
    const spawn = { format_version: '1.8.0', 'minecraft:spawn_rules': { description: { identifier: m.id, population_control: m.hostile ? 'monster' : 'animal' }, conditions: [cond] } };
    const loot = { pools: [{ rolls: 1, entries: m.loot.map(([it, a, b]) => ({ type: 'item', name: it, weight: 1, functions: [{ function: 'set_count', count: { min: a, max: b } }] })) }] };
    const tex = 'textures/entity/mchub/' + key;
    const client = { format_version: '1.10.0', 'minecraft:client_entity': { description: {
      identifier: m.id, materials: { default: m.ghost ? 'entity_alphablend' : 'entity_alphatest' }, textures: { default: tex },
      geometry: { default: m.chicken ? 'geometry.mchub_big_chicken' : 'geometry.mchub_humanoid' },
      animations: m.chicken ? { move: 'animation.chicken.move', general: 'animation.chicken.general', look_at_target: 'animation.common.look_at_target' } : { move: 'animation.humanoid.move', look_at_target: 'animation.humanoid.look_at_target.default', bob: 'animation.humanoid.bob' },
      scripts: { animate: m.chicken ? ['general', { move: 'query.modified_move_speed' }, 'look_at_target'] : ['look_at_target', 'move', 'bob'] },
      render_controllers: ['controller.render.default'],
      spawn_egg: { base_color: m.egg[0], overlay_color: m.egg[1] }
    } } };
    let png;
    if (m.chicken) { const at = makeAtlas(); const geo = chickenGeo(at); png = MC.canvasPNG(at.cv); return { key, ent, spawn, loot, client, png, geo, lang: ['entity.' + m.id + '.name=' + m.name, 'item.spawn_egg.entity.' + m.id + '.name=Яйцо призыва: ' + m.name] }; }
    const sk = MC.skins.clone(MC.art.skin(m.skin));
    if (m.ghost) { const x = sk.getContext('2d'), im = x.getImageData(0, 0, 64, 64); for (let i = 3; i < im.data.length; i += 4) im.data[i] = Math.round(im.data[i] * 0.62); x.putImageData(im, 0, 0); }
    png = MC.canvasPNG(sk);
    return { key, ent, spawn, loot, client, png, geo: null, lang: ['entity.' + m.id + '.name=' + m.name, 'item.spawn_egg.entity.' + m.id + '.name=Яйцо призыва: ' + m.name] };
  }

  // ---------- мебель ----------
  function furnitureFiles(item) {
    const M = MC.art.MOD, B = (x, y, z, w, h, d, mat) => ({ x, y, z, w, h, d, mat });
    const LIST = [
      ['chair', 'Стул', M.chair('#8a5a2b', '#c0392b'), { box: [[-6, 0, -6], [12, 9, 12]] }, [['minecraft:stick', 3]]],
      ['table', 'Стол', M.table('#8a5a2b', 1, 1, 0.78, 'planks'), { box: [[-8, 0, -8], [16, 12, 16]] }, [['minecraft:stick', 4]]],
      ['lamp', 'Лампа', M.lamp(), { box: [[-4, 0, -4], [8, 16, 8]], light: 15 }, [['minecraft:torch', 1], ['minecraft:stick', 1]]],
      ['tv', 'Телевизор', [B(-0.5, 0, -0.2, 1, 0.4, 0.4, 'dark_planks'), B(-0.62, 0.42, -0.05, 1.24, 0.72, 0.08, { pz: 'screen', side: '#1a1a1a' }), B(-0.08, 0.4, -0.04, 0.16, 0.04, 0.06, '#222222')], { box: [[-8, 0, -4], [16, 16, 8]] }, [['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:iron_ingot', 1]]],
      ['plant', 'Цветок в горшке', M.plant(), { box: [[-5, 0, -5], [10, 16, 10]] }, [['minecraft:flower_pot', 1], ['minecraft:wheat_seeds', 1]]],
      ['armchair', 'Кресло', [B(-0.48, 0, -0.45, 0.96, 0.1, 0.9, '#3a2a1a'), B(-0.48, 0.1, -0.45, 0.96, 0.32, 0.9, '#c0392b'), B(-0.4, 0.42, -0.36, 0.8, 0.12, 0.76, '#d9534f'), B(-0.48, 0.42, -0.48, 0.96, 0.5, 0.18, '#c0392b'), B(-0.5, 0.1, -0.45, 0.12, 0.52, 0.9, '#a5281c'), B(0.38, 0.1, -0.45, 0.12, 0.52, 0.9, '#a5281c')], { box: [[-8, 0, -8], [16, 10, 16]] }, [['minecraft:stick', 2], ['minecraft:leather', 1]]],
      ['fridge', 'Холодильник', [B(-0.42, 0, -0.38, 0.84, 1.45, 0.76, 'c:#e9ebee'), B(-0.42, 0.95, 0.38, 0.84, 0.03, 0.01, '#9aa0a8'), B(0.26, 1.05, 0.38, 0.05, 0.3, 0.05, '#888888'), B(0.26, 0.4, 0.38, 0.05, 0.3, 0.05, '#888888')], { box: [[-7, 0, -7], [14, 16, 14]] }, [['minecraft:iron_ingot', 3]]],
      ['bookshelf', 'Шкаф с книгами', [B(-0.5, 0, -0.3, 1, 1.4, 0.6, { pz: 'bookshelf', side: 'dark_planks' })], { box: [[-8, 0, -5], [16, 16, 10]] }, [['minecraft:book', 2], ['minecraft:stick', 2]]]
    ];
    const at = makeAtlas(), files = [];
    const bp = 'MCHub_Mebel_BP/', rp = 'MCHub_Mebel_RP/', lang = [];
    for (const [k, name, model, o, rec] of LIST) {
      const id = 'mchub:' + k;
      files.push({ n: rp + 'models/blocks/mchub_' + k + '.geo.json', d: J(geoFromModel('mchub_' + k, model, at)) });
      const comps = {
        'minecraft:geometry': 'geometry.mchub_' + k,
        'minecraft:material_instances': { '*': { texture: 'mchub_furniture', render_method: 'alpha_test' } },
        'minecraft:collision_box': { origin: o.box[0], size: o.box[1] },
        'minecraft:selection_box': { origin: o.box[0], size: o.box[1] },
        'minecraft:destructible_by_mining': { seconds_to_destroy: 0.6 },
        'minecraft:destructible_by_explosion': { explosion_resistance: 3 },
        'minecraft:light_dampening': 0
      };
      if (o.light) comps['minecraft:light_emission'] = o.light;
      files.push({ n: bp + 'blocks/mchub_' + k + '.json', d: J({ format_version: '1.20.80', 'minecraft:block': { description: { identifier: id, menu_category: { category: 'construction' } }, components: comps } }) });
      files.push({ n: bp + 'recipes/mchub_' + k + '.json', d: J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: id, count: 1 } } }) });
      lang.push('tile.' + id + '.name=' + name);
    }
    files.push({ n: rp + 'textures/blocks/mchub_furniture.png', d: MC.canvasPNG(at.cv) });
    files.push({ n: rp + 'textures/terrain_texture.json', d: J({ resource_pack_name: 'mchub_furniture', texture_name: 'atlas.terrain', padding: 8, num_mip_levels: 4, texture_data: { mchub_furniture: { textures: 'textures/blocks/mchub_furniture' } } }) });
    const blocks = { format_version: [1, 1, 0] }; for (const [k] of LIST) blocks['mchub:' + k] = { sound: 'wood' };
    files.push({ n: rp + 'blocks.json', d: J(blocks) });
    for (const f of LANG(lang)) files.push({ n: rp + f.n, d: f.d });
    return files;
  }

  // ---------- что настоящее и как этим пользоваться ----------
  const CHEAT_HELLO = {
    xray: 'Рентген: посмотри вниз и быстро присядь 2 раза — камень вокруг станет стеклом на 12 секунд.',
    radar: 'Радар алмазов включён: стрелка внизу экрана показывает, где ближайшие алмазы.',
    fly: 'Полёт: держи прыжок — летишь вверх, отпусти — плавно спускаешься.',
    jetpack: 'Джетпак: держи прыжок — быстро взлетаешь с огнём, отпусти — плавно спускаешься.',
    god: 'Бессмертие включено.', food: 'Вечная еда включена.', night: 'Ночное зрение включено.', speed: 'Супер-скорость включена.', jump: 'Супер-прыжок включён.',
    map: 'Координаты показаны в углу. Присядь — увидишь, куда смотришь.',
    timber: 'Сруби нижнее бревно — упадёт всё дерево. Присядь, чтобы рубить по одному.',
    vein: 'Кирка копает 3×3. Присядь, чтобы копать по одному блоку.',
    home: 'Посмотри вверх и посиди 3 секунды — дом запомнится. Посмотри вверх и присядь 2 раза — ты дома.',
    magnet: 'Магнит включён: вещи сами летят к тебе.',
    day: 'Вечный день включён.',
    chest: 'Сундук всего: смотри прямо и быстро присядь 3 раза.'
  };
  const MOD_REAL = {
    'm-elevator': { fn: MS.elevator, hello: 'Лифты: поставь железные блоки друг над другом. Встань на блок: прыжок — вверх, присесть — вниз.' },
    'm-conveyor': { fn: MS.conveyor, hello: 'Конвейеры: пурпурная глазурованная керамика стала лентой — вещи и ты едете по стрелке.' },
    'm-farm': { fn: MS.farm, hello: 'Автоферма: рядом с тобой пшеница, морковь, картошка и свёкла растут быстрее и сами собираются.' },
    'm-dance': { fn: MS.dance, hello: 'Возьми в руку музыкальную пластинку — мобы вокруг начнут танцевать!' },
    'm-fakediamond': { fn: MS.fakediamond, hello: 'Розыгрыш включён: некоторые алмазы теперь фальшивые!' },
    'm-confetti': { fn: MS.confetti, hello: 'Конфетти-TNT: динамит больше не ломает блоки, а взрывается конфетти.' },
    'm-fog': { mob: 'shadow', fn: MS.fog, hello: 'Ночью опускается туман и приходит Тень. Будь осторожен!' },
    'm-guest': { mob: 'guest', hello: 'Ночной гость бродит в темноте и умеет открывать двери…' },
    'm-miner': { mob: 'miner', hello: 'В тёмных шахтах бродит Шахтёр-призрак.' },
    'm-robot': { mob: 'robot', hello: 'Найди Робота и дай ему железный слиток — он станет твоим помощником.' },
    'm-bigchicken': { mob: 'chicken', hello: 'Гигантские курицы гуляют по миру! На них можно кататься.' },
    'm-home': { furniture: true }
  };
  AD.has = item => item.cat === 'cheats' ? !!CH[item.id.slice(2)] : !!MOD_REAL[item.id];
  AD.kind = item => (item.cat === 'mods' && MOD_REAL[item.id] && (MOD_REAL[item.id].mob || MOD_REAL[item.id].furniture)) ? 'mcaddon' : 'mcpack';
  AD.build = function (item) {
    const files = [];
    const put = (n, d) => files.push({ name: n, data: d });
    if (item.cat === 'cheats') {
      const k = item.id.slice(2), f = CH[k];
      put('manifest.json', J(manifest(item, 'bp', { script: true, ui: k === 'chest' })));
      put('pack_icon.png', iconPNG(item));
      put('scripts/main.js', scriptSource(item, f.gen ? f() : f, CHEAT_HELLO[k] || item.name, k === 'chest'));
      return { ext: 'mcpack', bytes: MC.zip(files) };
    }
    const r = MOD_REAL[item.id];
    if (!r.mob && !r.furniture) {
      put('manifest.json', J(manifest(item, 'bp', { script: true })));
      put('pack_icon.png', iconPNG(item));
      put('scripts/main.js', scriptSource(item, r.fn, r.hello));
      return { ext: 'mcpack', bytes: MC.zip(files) };
    }
    const tag = r.furniture ? 'Mebel' : item.id.slice(2).replace(/[^a-z0-9]/gi, '');
    const bp = 'MCHub_' + tag + '_BP/', rp = 'MCHub_' + tag + '_RP/', icon = iconPNG(item);
    put(bp + 'manifest.json', J(manifest(item, 'bp', { script: !!r.fn, rp: true })));
    put(bp + 'pack_icon.png', icon);
    const rm = manifest(item, 'rp', {}); rm.dependencies = [{ uuid: MC.uuid(item.id + ':bp:h'), version: [1, 0, 0] }];
    put(rp + 'manifest.json', J(rm)); put(rp + 'pack_icon.png', icon);
    if (r.fn) put(bp + 'scripts/main.js', scriptSource(item, r.fn, r.hello));
    if (r.furniture) { for (const f of furnitureFiles(item)) put(f.n, f.d); return { ext: 'mcaddon', bytes: MC.zip(files) }; }
    const m = MOBS[r.mob], mf = mobFiles(item, m);
    put(bp + 'entities/mchub_' + mf.key + '.json', J(mf.ent));
    put(bp + 'spawn_rules/mchub_' + mf.key + '.json', J(mf.spawn));
    put(bp + 'loot_tables/entities/mchub_' + mf.key + '.json', J(mf.loot));
    put(rp + 'entity/mchub_' + mf.key + '.entity.json', J(mf.client));
    put(rp + 'textures/entity/mchub/' + mf.key + '.png', mf.png);
    put(rp + 'models/entity/' + (m.chicken ? 'mchub_big_chicken' : 'mchub_humanoid') + '.geo.json', J(m.chicken ? mf.geo : HUMANOID_GEO));
    if (r.mob === 'shadow') put(rp + 'fogs/mchub_night_fog.json', J({ format_version: '1.16.100', 'minecraft:fog_settings': { description: { identifier: 'mchub:night_fog' }, distance: { air: { fog_start: 3, fog_end: 24, fog_color: '#8e94a8', render_distance_type: 'fixed' } } } }));
    if (!r.fn) { /* приветствие без скрипта не нужно */ }
    for (const f of LANG(mf.lang)) put(rp + f.n, f.d);
    return { ext: 'mcaddon', bytes: MC.zip(files) };
  };
  AD.how = function (item) {
    if (item.cat === 'cheats') return CHEAT_HELLO[item.id.slice(2)] || '';
    const r = MOD_REAL[item.id]; if (!r) return '';
    if (r.furniture) return 'Мебель лежит в творческом инвентаре (раздел «Конструкции»). В выживании скрафти на верстаке: стул — 3 палки, стол — 4 палки, лампа — факел и палка, кресло — 2 палки и кожа, телевизор — стекло, редстоун и железо.';
    if (r.mob) return r.hello + ' В творческом режиме возьми «Яйцо призыва: ' + MOBS[r.mob].name + '».';
    return r.hello;
  };
  AD.scriptOf = function (item) {
    if (item.cat === 'cheats') { const k = item.id.slice(2), f = CH[k]; return f ? scriptSource(item, f.gen ? f() : f, CHEAT_HELLO[k] || item.name, k === 'chest') : null; }
    const r = MOD_REAL[item.id]; return r && r.fn ? scriptSource(item, r.fn, r.hello) : null;
  };
  // для проверки: список файлов пака без упаковки
  AD.files = function (item) { const out = []; const z = MC.zip; MC.zip = f => { out.push(...f); return new Uint8Array(1); }; try { AD.build(item); } finally { MC.zip = z; } return out; };
})();
