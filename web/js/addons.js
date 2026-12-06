'use strict';
// Настоящие паки для Minecraft Bedrock: читы и моды на скриптах, новые мобы, мебель-блоки.
// Тексты скриптов пишутся здесь обычными функциями и вставляются в пак как исходный код (в приложении они не выполняются).
(function () {
  const AD = MC.addons = {};
  const SV = '1.19.0', UIV = '1.3.0', ENGINE = [1, 21, 80]; // 1.19.0: нажатие на блоки, вода в блоках, сложность игры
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
    // жесты: сколько раз быстро присел (n) и сколько тиков держит присед (hold); один расчёт на тик для всех читов сборки
    function gesture(p) {
      let g = GS.get(p.id); if (!g) GS.set(p.id, g = { s: false, e: [], h: 0, t: -1, r: { n: 0, hold: 0 } });
      if (g.t === T) return g.r;
      const s = !!p.isSneaking, r = { n: 0, hold: 0 };
      if (s && !g.s) { g.e.push(T); g.e = g.e.filter(t => T - t <= 14); r.n = g.e.length; }
      g.h = s ? g.h + 1 : 0; r.hold = g.h; g.s = s; g.t = T; g.r = r; return r;
    }
    // погода: в скриптах Minecraft нельзя спросить «идёт ли дождь», поэтому запоминаем каждую смену погоды в мире
    let RAIN = null;
    try { world.afterEvents.weatherChange.subscribe(ev => { if (ev.dimension && !/overworld/.test(String(ev.dimension))) return; RAIN = !/clear/i.test(String(ev.newWeather)); safe(() => world.setDynamicProperty('mchub_rain', RAIN)); }); } catch (e) { }
    const raining = () => { const w = safe(() => world.getDimension('overworld').getWeather()); if (w !== undefined && w !== null) return !/clear/i.test(String(w)); if (RAIN === null) { const v = safe(() => world.getDynamicProperty('mchub_rain')); RAIN = v === true; } return RAIN; };
    // одна и та же часть из двух паков (например Луна в «Космосе» и в «Ракете»): работает только одна копия
    const sole = key => {
      const me = 1 + Math.floor(Math.random() * 2000000000); let ok = false;
      system.runInterval(() => {
        try {
          const sb = world.scoreboard, o = sb.getObjective('mchub_lock') || sb.addObjective('mchub_lock', 'MC HUB');
          const now = system.currentTick, own = safe(() => o.getScore(key + ':o')), beat = safe(() => o.getScore(key + ':t'));
          if (own === undefined || own === me || beat === undefined || now - beat > 100 || now < beat) { o.setScore(key + ':o', me); o.setScore(key + ':t', now); ok = true; } else ok = false;
        } catch (e) { ok = true; }
      }, 20);
      return () => ok;
    };
    // нажатие на блок (пустой рукой или с предметом); защита от повтора, пока держишь палец
    const USE_T = new Map();
    const onUse = fn => { try { world.afterEvents.playerInteractWithBlock.subscribe(ev => { const p = ev.player, b = ev.block; if (!p || !b) return; const k = p.id + b.location.x + ',' + b.location.y + ',' + b.location.z; const t = USE_T.get(k); if (t !== undefined && T - t < 6) return; USE_T.set(k, T); if (USE_T.size > 200) USE_T.clear(); try { fn(p, b, ev); } catch (e) { } }); } catch (e) { } };
    const isNight = () => { const t = safe(() => world.getTimeOfDay(), 6000); return t >= 12800 && t <= 23200; };
    const topAt = (d, x, z, y0) => { for (let y = y0 + 6; y >= y0 - 8; y--) { const b = blockAt(d, x, y, z); if (b && !isAir(b)) return y; } return null; };
    const skyAbove = (d, x, y, z) => { for (let k = 1; k <= 14; k++) { const b = blockAt(d, x, y + k, z); if (b && !isAir(b) && !/leaves|glass/.test(b.typeId)) return false; } return true; };
    const FOGS = {};
    const fogSet = (slot, id, on) => { if (FOGS[slot] && FOGS[slot].on === on) return; FOGS[slot] = { id, on }; run(world.getDimension('overworld'), on ? 'fog @a push ' + id + ' ' + slot : 'fog @a remove ' + slot); };
    // при запуске убираем старый туман прошлой игры, а потом снова ставим, если он нужен сейчас
    const fogClear = slot => system.runTimeout(() => { run(world.getDimension('overworld'), 'fog @a remove ' + slot); const f = FOGS[slot]; delete FOGS[slot]; if (f && f.on) fogSet(slot, f.id, true); }, 30);
    try { world.afterEvents.playerSpawn.subscribe(ev => { for (const k in FOGS) if (FOGS[k].on) run(ev.player.dimension, 'fog "' + ev.player.name + '" push ' + FOGS[k].id + ' ' + k); }); } catch (e) { }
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
  CH.night = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const L = p.location, d = p.dimension;
        const dark = isNight() || d.id !== 'minecraft:overworld' || safe(() => p.isInWater, false) || (L.y < 62 && !skyAbove(d, Math.floor(L.x), Math.floor(L.y) + 1, Math.floor(L.z)));
        if (dark) fx(p, 'night_vision', 400, 0); else unfx(p, 'night_vision');
      }
    }, 40);
  };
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
    const isEl = b => !!b && (b.typeId === 'minecraft:iron_block' || b.typeId === 'mchub:elevator'), S = new Map();
    const free = (d, x, y, z) => isAir(blockAt(d, x, y, z)) && isAir(blockAt(d, x, y + 1, z));
    function move(p, d, x, y, z, dir) {
      for (let k = 2; k <= 48; k++) {
        const yy = y - 1 + dir * k, b = blockAt(d, x, yy, z);
        if (isEl(b) && free(d, x, yy + 1, z)) {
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
        const under = blockAt(d, x, y - 1, z), onEl = isEl(under);
        const j = p.isJumping === true || safe(() => p.getVelocity().y, 0) > 0.3, k = !!p.isSneaking;
        if (onEl && !s.cd) { if (j && !s.j) move(p, d, x, y, z, 1); else if (k && !s.k) move(p, d, x, y, z, -1); }
        s.j = j; s.k = k;
      }
    }, 1);
  };
  MS.conveyor = function () {
    const isBelt = b => !!b && (b.typeId === 'minecraft:magenta_glazed_terracotta' || b.typeId === 'mchub:conveyor');
    const DIRS = { 2: [0, -1], 3: [0, 1], 4: [-1, 0], 5: [1, 0], north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
    const dirOf = b => DIRS[safe(() => b.permutation.getState('facing_direction'))] || DIRS[safe(() => b.permutation.getState('minecraft:cardinal_direction'))] || DIRS[safe(() => b.permutation.getState('minecraft:facing_direction'))];
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location;
        let under = blockAt(d, L.x, L.y - 0.1, L.z); if (!isBelt(under)) under = blockAt(d, L.x, L.y - 0.5, L.z);
        if (isBelt(under) && !p.isSneaking) { const v = dirOf(under); if (v) safe(() => p.applyKnockback(v[0], v[1], 0.28, 0)); }
        const items = safe(() => d.getEntities({ type: 'minecraft:item', location: L, maxDistance: 32 }), []);
        for (const e of items) {
          const l = e.location, b = blockAt(d, l.x, l.y - 0.3, l.z);
          if (isBelt(b)) { const v = dirOf(b); if (v) { try { e.teleport({ x: l.x + v[0] * 0.22, y: l.y, z: l.z + v[1] * 0.22 }); } catch (x) { } } }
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

  // ================= НОВЫЕ ЧИТЫ =================
  CH.lightning = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p); if (g.n !== 2 || Math.abs(pitchOf(p)) > 35) continue;
        const it = held(p); if (it && /tnt|blaze_rod/.test(it.typeId)) continue;
        const hit = safe(() => p.getBlockFromViewDirection({ maxDistance: 80 })); if (!hit || !hit.block) { bar(p, '§7Слишком далеко'); continue; }
        const l = hit.block.location; safe(() => p.dimension.spawnEntity('minecraft:lightning_bolt', { x: l.x + 0.5, y: l.y + 1, z: l.z + 0.5 }));
      }
    }, 1);
  };
  CH.blink = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p); if (g.hold !== 30 || Math.abs(pitchOf(p)) > 40) continue;
        const hit = safe(() => p.getBlockFromViewDirection({ maxDistance: 64 })); if (!hit || !hit.block) continue;
        const l = hit.block.location; ptc(p.dimension, 'minecraft:totem_particle', p.location);
        try { p.teleport({ x: l.x + 0.5, y: l.y + 1, z: l.z + 0.5 }, { dimension: p.dimension }); } catch (e) { }
        snd(p, 'mob.endermen.portal'); bar(p, '§dТелепорт!');
      }
    }, 1);
  };
  CH.waterwalk = function () {
    system.runInterval(() => {
      for (const p of players()) {
        if (p.isSneaking) continue; const L = p.location, d = p.dimension;
        for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const b = blockAt(d, L.x + dx, L.y - 1, L.z + dz);
          if (b && b.typeId === 'minecraft:water' && isAir(blockAt(d, L.x + dx, L.y, L.z + dz))) safe(() => b.setType('minecraft:frosted_ice'));
        }
      }
    }, 2);
  };
  CH.lavawalk = function () {
    const back = [];
    system.runInterval(() => {
      for (const p of players()) {
        const L = p.location, d = p.dimension; let near = false;
        for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const b = blockAt(d, L.x + dx, L.y - 1, L.z + dz);
          if (b && /lava/.test(b.typeId)) { near = true; if (!p.isSneaking) { try { b.setType('minecraft:magma'); back.push({ d, x: Math.floor(L.x + dx), y: Math.floor(L.y - 1), z: Math.floor(L.z + dz), t: T + 80 }); } catch (e) { } } }
        }
        if (near) fx(p, 'fire_resistance', 60, 0);
      }
      for (let i = back.length - 1; i >= 0; i--) {
        const q = back[i]; if (T < q.t) continue;
        const close = players().some(p => p.dimension === q.d && Math.abs(p.location.x - q.x - 0.5) < 1.6 && Math.abs(p.location.z - q.z - 0.5) < 1.6 && Math.abs(p.location.y - q.y - 1) < 2);
        if (close) { q.t = T + 20; continue; }
        const b = blockAt(q.d, q.x, q.y, q.z); if (b && b.typeId === 'minecraft:magma') safe(() => b.setType('minecraft:lava'));
        back.splice(i, 1);
      }
    }, 2);
  };
  CH.invis = effectsFn([['invisibility', 400, 0]], 200);
  CH.strength = effectsFn([['strength', 100, 2]], 40);
  CH.haste = effectsFn([['haste', 100, 2]], 40);
  CH.waterpower = function () {
    system.runInterval(() => { for (const p of players()) if (safe(() => p.isInWater, false)) { fx(p, 'conduit_power', 100, 0); fx(p, 'speed', 40, 2); fx(p, 'night_vision', 400, 0); } }, 20);
  };
  CH.nofall = function () {
    system.runInterval(() => { for (const p of players()) { const v = safe(() => p.getVelocity().y, 0); if (v < -0.65 && !safe(() => p.isInWater, false)) fx(p, 'slow_falling', 10, 0); } }, 2);
  };
  CH.keepinv = function () {
    const ON = () => run(world.getDimension('overworld'), 'gamerule keepinventory true');
    system.runTimeout(ON, 40); system.runInterval(ON, 1200);
  };
  CH.bridge = function () {
    system.runInterval(() => {
      for (const p of players()) {
        if (!p.isSneaking) continue; const L = p.location, d = p.dimension, v = safe(() => p.getViewDirection(), { x: 0, z: 0 });
        for (const k of [0, 1]) { const b = blockAt(d, L.x + v.x * k * 0.8, L.y - 1, L.z + v.z * k * 0.8); if (b && (isAir(b) || /water|lava/.test(b.typeId))) safe(() => b.setType('minecraft:cobblestone')); }
      }
    }, 2);
  };
  CH.itemrain = function () {
    const LOOT = ['minecraft:diamond', 'minecraft:gold_ingot', 'minecraft:emerald', 'minecraft:iron_ingot', 'minecraft:apple', 'minecraft:golden_apple', 'minecraft:cookie'];
    const RAIN = new Map();
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p);
        if (g.n === 3 && pitchOf(p) < -45) { RAIN.set(p.id, T + 200); bar(p, '§bДождь из вещей на 10 секунд!'); snd(p, 'random.levelup'); }
        const until = RAIN.get(p.id); if (!until || T > until) continue;
        if (T % 3) continue; const L = p.location;
        safe(() => p.dimension.spawnItem(new ItemStack(LOOT[Math.floor(Math.random() * LOOT.length)], 1), { x: L.x + (Math.random() - 0.5) * 10, y: L.y + 8, z: L.z + (Math.random() - 0.5) * 10 }));
      }
    }, 1);
  };
  CH.autosmelt = function () {
    const MAP = { 'minecraft:raw_iron': 'minecraft:iron_ingot', 'minecraft:raw_gold': 'minecraft:gold_ingot', 'minecraft:raw_copper': 'minecraft:copper_ingot' };
    world.afterEvents.playerBreakBlock.subscribe(ev => {
      const id = safe(() => ev.brokenBlockPermutation.type.id); if (!id || !/(iron|gold|copper)_ore$/.test(id)) return;
      const d = ev.dimension || ev.player.dimension, o = ev.block.location, c = { x: o.x + 0.5, y: o.y + 0.5, z: o.z + 0.5 };
      system.runTimeout(() => {
        for (const e of safe(() => d.getEntities({ type: 'minecraft:item', location: c, maxDistance: 2 }), [])) {
          const st = safe(() => e.getComponent('minecraft:item').itemStack); const to = st && MAP[st.typeId]; if (!to) continue;
          const n = st.amount; try { e.remove(); } catch (x) { safe(() => e.kill()); }
          safe(() => d.spawnItem(new ItemStack(to, n), c)); ptc(d, 'mchub:ember', c);
        }
      }, 2);
    });
  };
  CH.tntcannon = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const g = gesture(p); if (g.n !== 2 || Math.abs(pitchOf(p)) > 50) continue;
        const it = held(p); if (!it || it.typeId !== 'minecraft:tnt') continue;
        const L = p.location, v = safe(() => p.getViewDirection(), { x: 0, y: 0, z: 1 });
        const t = safe(() => p.dimension.spawnEntity('minecraft:tnt', { x: L.x + v.x * 1.5, y: L.y + 1.5 + v.y, z: L.z + v.z * 1.5 }));
        if (t) safe(() => t.applyImpulse({ x: v.x * 1.6, y: v.y * 1.6 + 0.35, z: v.z * 1.6 }));
        snd(p, 'random.bow', 0.6);
      }
    }, 1);
  };

  // ================= НОВЫЕ МОДЫ НА СКРИПТАХ =================
  MS.magic = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const it = held(p); if (!it || it.typeId !== 'minecraft:blaze_rod') continue;
        const g = gesture(p), L = p.location, d = p.dimension;
        if (T % 4 === 0) ptc(d, 'mchub:sparkle', { x: L.x, y: L.y + 1.2, z: L.z });
        if (g.n === 2) { const hit = safe(() => p.getBlockFromViewDirection({ maxDistance: 60 })); if (hit && hit.block) { const l = hit.block.location; safe(() => d.spawnEntity('minecraft:lightning_bolt', { x: l.x + 0.5, y: l.y + 1, z: l.z + 0.5 })); bar(p, '§eЗаклинание: молния!'); } }
        if (g.n === 3) { const hit = safe(() => p.getBlockFromViewDirection({ maxDistance: 60 })); if (hit && hit.block) { const l = hit.block.location; try { p.teleport({ x: l.x + 0.5, y: l.y + 1, z: l.z + 0.5 }, { dimension: d }); } catch (e) { } snd(p, 'mob.endermen.portal'); bar(p, '§dЗаклинание: телепорт!'); } }
        if (g.hold === 40) { fx(p, 'regeneration', 100, 2); fx(p, 'absorption', 600, 1); for (let i = 0; i < 6; i++) ptc(d, 'minecraft:heart_particle', { x: L.x + (Math.random() - 0.5) * 2, y: L.y + 1 + Math.random(), z: L.z + (Math.random() - 0.5) * 2 }); bar(p, '§aЗаклинание: лечение!'); }
      }
    }, 1);
  };
  MS.swords = function () {
    world.afterEvents.entityHitEntity.subscribe(ev => {
      const p = ev.damagingEntity, t = ev.hitEntity; if (!p || !t || p.typeId !== 'minecraft:player') return;
      const it = held(p); if (!it) return; const id = it.typeId, l = t.location, d = t.dimension;
      if (/netherite_sword/.test(id)) { safe(() => t.setOnFire(5, true)); ptc(d, 'mchub:ember', l); }
      else if (/diamond_sword/.test(id)) { fx(t, 'slowness', 80, 3); ptc(d, 'mchub:snowflake', { x: l.x, y: l.y + 3, z: l.z }); }
      else if (/golden_sword/.test(id)) { if (Math.random() < 0.35) safe(() => d.spawnEntity('minecraft:lightning_bolt', l)); }
      else if (/iron_sword/.test(id)) { const v = safe(() => p.getViewDirection(), { x: 0, z: 1 }); safe(() => t.applyKnockback(v.x, v.z, 2.5, 0.5)); }
    });
    system.runInterval(() => { for (const p of players()) { const it = held(p); if (it && /_sword$/.test(it.typeId)) { fx(p, 'strength', 60, 0); if (T % 10 === 0) { const L = p.location; ptc(p.dimension, /netherite/.test(it.typeId) ? 'mchub:ember' : 'mchub:sparkle', { x: L.x, y: L.y + 1.1, z: L.z }); } } } }, 10);
  };
  MS.armor = function () {
    const SETS = { diamond: [['speed', 60, 1], ['jump_boost', 60, 1]], golden: [['fire_resistance', 60, 0], ['regeneration', 60, 0]], iron: [['resistance', 60, 1]], netherite: [['strength', 60, 1], ['fire_resistance', 60, 0]], chainmail: [['haste', 60, 1]], leather: [['speed', 60, 0]] };
    system.runInterval(() => {
      for (const p of players()) {
        const eq = safe(() => p.getComponent('minecraft:equippable')); if (!eq) continue;
        const ids = ['Head', 'Chest', 'Legs', 'Feet'].map(s => safe(() => eq.getEquipment(s).typeId, ''));
        const m = ids[0].match(/:(\w+?)_helmet$/); if (!m) continue; const kind = m[1];
        if (!ids.every((x, i) => x.indexOf(':' + kind + '_' + ['helmet', 'chestplate', 'leggings', 'boots'][i]) > 0)) continue;
        for (const e of (SETS[kind] || [])) fx(p, e[0], e[1], e[2]);
        const L = p.location; ptc(p.dimension, kind === 'golden' ? 'mchub:mote' : 'mchub:sparkle', { x: L.x, y: L.y + 1, z: L.z });
        if (T % 200 === 0) bar(p, '§bСила брони: ' + kind);
      }
    }, 20);
  };
  MS.bloodmoon = function () {
    let active = false, decided = -1;
    fogClear('mchub_blood');
    system.runInterval(() => {
      const t = safe(() => world.getTimeOfDay(), 6000), night = t >= 13000 && t <= 23000;
      const day = Math.floor(safe(() => world.getAbsoluteTime(), T * 20) / 24000);
      if (night && decided !== day) { decided = day; active = Math.random() < 0.35; if (active) for (const p of players()) { say(p, '§4Восходит КРОВАВАЯ ЛУНА! Мобов будет больше до утра…'); snd(p, 'mob.wither.spawn', 0.6); } }
      if (!night) active = false;
      fogSet('mchub_blood', 'mchub:blood_fog', active);
      if (!active) return;
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld' || Math.random() > 0.5) continue;
        const L = p.location, a = Math.random() * Math.PI * 2, r = 14 + Math.random() * 8, x = Math.floor(L.x + Math.cos(a) * r), z = Math.floor(L.z + Math.sin(a) * r);
        const y = topAt(p.dimension, x, z, Math.floor(L.y)); if (y === null) continue;
        safe(() => p.dimension.spawnEntity(Math.random() < 0.7 ? 'minecraft:zombie' : 'minecraft:skeleton', { x: x + 0.5, y: y + 1, z: z + 0.5 }));
      }
    }, 100);
  };
  MS.eyes = function () {
    system.runInterval(() => {
      if (!isNight()) return;
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue; const L = p.location, d = p.dimension;
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 10, x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
          const y = topAt(d, Math.floor(x), Math.floor(z), Math.floor(L.y)); if (y === null) continue;
          ptc(d, Math.random() < 0.6 ? 'mchub:eyes' : 'mchub:eyes_yellow', { x, y: y + 1.4 + Math.random() * 1.5, z });
        }
        if (Math.random() < 0.08) snd(p, 'ambient.cave', 0.8);
      }
    }, 20);
  };

  // ================= НАСТОЯЩИЕ ШЕЙДЕРЫ (скрипты) =================
  const SHS = {};
  SHS.water = mode => { const f = function () {
    const waterTop = (d, x, y, z) => { const b = blockAt(d, x, y, z); return !!b && /water/.test(b.typeId) && isAir(blockAt(d, x, y + 1, z)); };
    system.runInterval(() => {
      const rain = raining();
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue;
        const d = p.dimension, L = p.location, cx = Math.floor(L.x), cy = Math.floor(L.y), cz = Math.floor(L.z);
        const n = rain ? (MODE === 'storm' ? 16 : 7) : 4;
        for (let k = 0; k < n; k++) {
          const x = cx + Math.floor(Math.random() * 25) - 12, z = cz + Math.floor(Math.random() * 25) - 12;
          for (let y = cy + 3; y >= cy - 6; y--) {
            if (!waterTop(d, x, y, z)) continue;
            const l = { x: x + Math.random(), y: y + 0.92, z: z + Math.random() };
            if (rain) { ptc(d, 'mchub:ripple', l); if (MODE === 'storm') ptc(d, 'mchub:wave', l); }
            else if (!isNight() && k % 2 === 0) ptc(d, 'mchub:sparkle', l);
            break;
          }
        }
        if (rain && MODE === 'storm') { const ride = safe(() => p.getComponent('minecraft:riding').entityRidingOn); if (ride && /boat|raft/.test(ride.typeId)) { const l = ride.location; ptc(d, 'mchub:spray', { x: l.x, y: l.y + 0.3, z: l.z }); ptc(d, 'mchub:wave', { x: l.x, y: l.y + 0.15, z: l.z }); } }
      }
    }, 5);
  }; const g = () => 'const MODE = ' + JSON.stringify(mode) + ';\n' + body(f); g.gen = true; return g; };
  SHS.rain = function () {
    fogClear('mchub_rain');
    system.runInterval(() => {
      const rain = raining(); fogSet('mchub_rain', 'mchub:rain_fog', rain);
      if (!rain) return;
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue; const d = p.dimension, L = p.location;
        for (let k = 0; k < 5; k++) {
          const x = Math.floor(L.x) + Math.floor(Math.random() * 21) - 10, z = Math.floor(L.z) + Math.floor(Math.random() * 21) - 10;
          const y = topAt(d, x, z, Math.floor(L.y)); if (y === null) continue;
          const b = blockAt(d, x, y, z); if (!b || /leaves|lava/.test(b.typeId) || !skyAbove(d, x, y, z)) continue;
          const wet = /water/.test(b.typeId), l = { x: x + 0.5, y: y + (wet ? 0.92 : 1.02), z: z + 0.5 };
          if (!wet && Math.random() < 0.35) ptc(d, 'mchub:puddle', l);
          ptc(d, 'mchub:ripple', { x: l.x + Math.random() - 0.5, y: l.y + 0.01, z: l.z + Math.random() - 0.5 });
          ptc(d, 'mchub:splash', l);
        }
      }
    }, 4);
  };
  SHS.wind = kind => { const f = function () {
    if (KIND === 'storm') fogClear('mchub_storm');
    system.runInterval(() => {
      if (KIND === 'storm') fogSet('mchub_storm', 'mchub:storm_fog', raining());
      for (const p of players()) {
        const d = p.dimension, L = p.location;
        for (let k = 0; k < (KIND === 'storm' ? 90 : 60); k++) {
          const x = Math.floor(L.x) + Math.floor(Math.random() * 25) - 12, y = Math.floor(L.y) + Math.floor(Math.random() * 12) - 2, z = Math.floor(L.z) + Math.floor(Math.random() * 25) - 12;
          const b = blockAt(d, x, y, z); if (!b || !/leaves/.test(b.typeId) || !isAir(blockAt(d, x, y - 1, z))) continue;
          ptc(d, LEAF, { x: x + Math.random(), y: y - 0.05, z: z + Math.random() });
        }
        if (KIND === 'storm' && T % 10 === 0 && skyAbove(d, Math.floor(L.x), Math.floor(L.y) + 1, Math.floor(L.z)) && !p.isSneaking) safe(() => p.applyKnockback(1, 0.35, raining() ? 0.22 : 0.12, 0));
      }
    }, 5);
  }; const g = () => 'const KIND = ' + JSON.stringify(kind) + ', LEAF = ' + JSON.stringify({ calm: 'mchub:leaf', storm: 'mchub:leaf_storm', autumn: 'mchub:leaf_autumn', petal: 'mchub:petal' }[kind]) + ';\n' + body(f); g.gen = true; return g; };
  SHS.aurora = function () {
    system.runInterval(() => {
      if (!isNight()) return; const t = T / 20;
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue; const d = p.dimension, L = p.location, top = Math.max(L.y, 70);
        for (let band = 0; band < 3; band++) for (let i = 0; i < 12; i++) {
          const a = -1.25 + i * 0.21 + band * 0.07, R = 46 + band * 6;
          ptc(d, band === 1 ? 'mchub:aurora_purple' : 'mchub:aurora_green', { x: L.x + Math.sin(a) * R, y: top + 40 + band * 5 + Math.sin(i * 0.7 + t * 0.6 + band) * 4, z: L.z - Math.cos(a) * R * 0.7 - 20 });
        }
        if (Math.random() < 0.6) ptc(d, 'mchub:twinkle', { x: L.x, y: top + 55, z: L.z });
      }
    }, 20);
  };
  SHS.sunset = function () {
    fogClear('mchub_sunset');
    system.runInterval(() => {
      const t = safe(() => world.getTimeOfDay(), 6000), on = (t >= 11500 && t <= 13300) || (t >= 22500 && t <= 23900);
      fogSet('mchub_sunset', 'mchub:golden_fog', on);
      if (on) for (const p of players()) { const L = p.location; ptc(p.dimension, 'mchub:mote', { x: L.x, y: L.y + 1.5, z: L.z }); }
    }, 20);
  };
  SHS.torch = function () {
    const LIGHT = /torch|lantern|glowstone|sea_lantern|lava_bucket|shroomlight|jack_o_lantern|lit_pumpkin|end_rod|campfire|glow_berries|candle|froglight|beacon|blaze_rod|magma/;
    const S = new Map(), KEY = 'mchub_lights';
    function setLight(d, x, y, z, lvl) {
      const b = blockAt(d, x, y, z); if (!b || (!isAir(b) && !/light_block/.test(b.typeId))) return false;
      try { b.setType('minecraft:light_block_' + lvl); return true; } catch (e) { }
      try { b.setPermutation(BlockPermutation.resolve('minecraft:light_block', { block_light_level: lvl })); return true; } catch (e) { return false; }
    }
    const clear = (d, q) => { const b = blockAt(d, q.x, q.y, q.z); if (b && /light_block/.test(b.typeId)) safe(() => b.setType('minecraft:air')); };
    const saveAll = () => { const a = []; for (const v of S.values()) if (v.pos) a.push([v.dim.id, v.pos.x, v.pos.y, v.pos.z].join(',')); safe(() => world.setDynamicProperty(KEY, a.join(';'))); };
    system.runTimeout(() => { const s = safe(() => world.getDynamicProperty(KEY)); if (typeof s === 'string' && s) { for (const t of s.split(';')) { const a = t.split(','); const d = safe(() => world.getDimension(a[0])); if (d) clear(d, { x: +a[1], y: +a[2], z: +a[3] }); } safe(() => world.setDynamicProperty(KEY, '')); } }, 60);
    system.runInterval(() => {
      for (const p of players()) {
        let s = S.get(p.id); if (!s) S.set(p.id, s = { pos: null, dim: p.dimension });
        const it = held(p), lit = !!it && LIGHT.test(it.typeId), L = p.location;
        if (!lit) { if (s.pos) { clear(s.dim, s.pos); s.pos = null; saveAll(); } continue; }
        const q = { x: Math.floor(L.x), y: Math.floor(L.y + 1), z: Math.floor(L.z) }, lvl = 13 + Math.floor(Math.random() * 3);
        const same = s.pos && s.dim === p.dimension && s.pos.x === q.x && s.pos.y === q.y && s.pos.z === q.z;
        if (same) { if (T % 6 === 0) setLight(p.dimension, q.x, q.y, q.z, lvl); }
        else {
          if (s.pos) clear(s.dim, s.pos);
          s.pos = setLight(p.dimension, q.x, q.y, q.z, lvl) ? q : (setLight(p.dimension, q.x, q.y - 1, q.z, lvl) ? { x: q.x, y: q.y - 1, z: q.z } : null);
          s.dim = p.dimension; saveAll();
        }
        if (T % 4 === 0) { const v = safe(() => p.getViewDirection(), { x: 0, z: 0 }); ptc(p.dimension, 'mchub:ember', { x: L.x + v.x * 0.6, y: L.y + 1.4, z: L.z + v.z * 0.6 }); }
      }
    }, 2);
  };
  SHS.snow = function () {
    system.runInterval(() => {
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue; const d = p.dimension, L = p.location;
        if (!skyAbove(d, Math.floor(L.x), Math.floor(L.y) + 1, Math.floor(L.z))) continue;
        ptc(d, 'mchub:snowflake', { x: L.x, y: L.y + 12, z: L.z });
        if (T % 20) continue;
        for (let k = 0; k < 2; k++) {
          const x = Math.floor(L.x) + Math.floor(Math.random() * 17) - 8, z = Math.floor(L.z) + Math.floor(Math.random() * 17) - 8;
          const y = topAt(d, x, z, Math.floor(L.y)); if (y === null) continue;
          const b = blockAt(d, x, y, z); if (!b) continue;
          if (b.typeId === 'minecraft:snow_layer') { const h = safe(() => b.permutation.getState('height'), 0); if (h < 3) safe(() => b.setPermutation(b.permutation.withState('height', h + 1))); continue; }
          if (/water|lava|glass|torch|flower|tallgrass|short_grass|fern|slab|stairs|fence|door|carpet|rail|sign|snow|bush|sapling|button|lever/.test(b.typeId)) continue;
          if (!skyAbove(d, x, y, z)) continue;
          const a = blockAt(d, x, y + 1, z); if (isAir(a)) safe(() => a.setType('minecraft:snow_layer'));
        }
      }
    }, 10);
  };
  SHS.slime = function () {
    const BUSY = new Map(), SVY = new Map(), KEY = 'mchub_slime';
    const persist = () => { const a = []; for (const [k, v] of BUSY) a.push(v.d.id + ',' + k); safe(() => world.setDynamicProperty(KEY, a.join(';'))); };
    system.runTimeout(() => { const s = safe(() => world.getDynamicProperty(KEY)); if (typeof s === 'string' && s) { for (const t of s.split(';')) { const a = t.split(','); const d = safe(() => world.getDimension(a[0])); const b = d && blockAt(d, +a[1], +a[2], +a[3]); if (b && b.typeId === 'minecraft:barrier') safe(() => b.setType('minecraft:slime')); } safe(() => world.setDynamicProperty(KEY, '')); } }, 60);
    function squish(d, x, y, z) {
      const key = x + ',' + y + ',' + z; if (BUSY.has(key)) return;
      const b = blockAt(d, x, y, z); if (!b || b.typeId !== 'minecraft:slime') return;
      const e = safe(() => d.spawnEntity('mchub:squish_slime', { x: x + 0.5, y, z: z + 0.5 })); if (!e) return;
      try { b.setType('minecraft:barrier'); } catch (er) { safe(() => e.triggerEvent('mchub:despawn')); return; }
      BUSY.set(key, { d, e }); persist();
      // блок слизи прячем совсем ненадолго (0,45 с), чтобы следующий прыжок снова попал на настоящую слизь
      system.runTimeout(() => { BUSY.delete(key); persist(); const bb = blockAt(d, x, y, z); if (bb && bb.typeId === 'minecraft:barrier') safe(() => bb.setType('minecraft:slime')); safe(() => e.triggerEvent('mchub:despawn')); }, 9);
    }
    system.runInterval(() => {
      for (const p of players()) {
        const v = safe(() => p.getVelocity()); if (!v) continue;
        const prev = SVY.get(p.id) || 0; SVY.set(p.id, v.y);
        if (prev < -0.25 && v.y > 0.08) { const L = p.location; for (const dy of [1, 2]) { const yy = Math.floor(L.y - dy), b = blockAt(p.dimension, L.x, yy, L.z); if (b && b.typeId === 'minecraft:slime') { squish(p.dimension, Math.floor(L.x), yy, Math.floor(L.z)); snd(p, 'mob.slime.big'); break; } } }
      }
    }, 1);
  };
  SHS.honey = function () {
    const PRESS = new Map(), KEY = 'mchub_honey';
    const persist = () => { const a = []; for (const [k, v] of PRESS) a.push(v.d.id + ',' + k); safe(() => world.setDynamicProperty(KEY, a.join(';'))); };
    system.runTimeout(() => { const s = safe(() => world.getDynamicProperty(KEY)); if (typeof s === 'string' && s) { for (const t of s.split(';')) { const a = t.split(','); const d = safe(() => world.getDimension(a[0])); const b = d && blockAt(d, +a[1], +a[2], +a[3]); if (b && b.typeId === 'minecraft:barrier') safe(() => b.setType('minecraft:honey_block')); } safe(() => world.setDynamicProperty(KEY, '')); } }, 60);
    system.runInterval(() => {
      const want = new Set();
      for (const p of players()) {
        const L = p.location, d = p.dimension, x = Math.floor(L.x), y = Math.floor(L.y - 0.2), z = Math.floor(L.z), key = x + ',' + y + ',' + z;
        const b = blockAt(d, x, y, z);
        if (!PRESS.has(key) && !(b && b.typeId === 'minecraft:honey_block' && safe(() => p.isOnGround, false))) continue;
        want.add(key);
        if (!PRESS.has(key)) {
          const e = safe(() => d.spawnEntity('mchub:squish_honey', { x: x + 0.5, y, z: z + 0.5 })); if (!e) continue;
          try { b.setType('minecraft:barrier'); } catch (er) { safe(() => e.triggerEvent('mchub:despawn')); continue; }
          PRESS.set(key, { d, e, x, y, z }); persist(); snd(p, 'mob.slime.small', 0.5);
        }
        fx(p, 'slowness', 10, 2);
        if (Math.random() < 0.2) ptc(d, 'mchub:honey_drip', { x: x + Math.random(), y: y + 0.15, z: z + Math.random() });
      }
      for (const [key, v] of PRESS) if (!want.has(key)) { PRESS.delete(key); const bb = blockAt(v.d, v.x, v.y, v.z); if (bb && bb.typeId === 'minecraft:barrier') safe(() => bb.setType('minecraft:honey_block')); safe(() => v.e.triggerEvent('mchub:despawn')); persist(); }
    }, 2);
  };
  SHS.sand = function () {
    const SAND = /^minecraft:(sand|red_sand|gravel|suspicious_sand|suspicious_gravel)$/;
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location, cx = Math.floor(L.x), cy = Math.floor(L.y), cz = Math.floor(L.z); let moved = 0;
        for (let k = 0; k < 140 && moved < 4; k++) {
          const x = cx + Math.floor(Math.random() * 17) - 8, y = cy + Math.floor(Math.random() * 9) - 4, z = cz + Math.floor(Math.random() * 17) - 8;
          const b = blockAt(d, x, y, z); if (!b || !SAND.test(b.typeId)) continue;
          if (!isAir(blockAt(d, x, y + 1, z))) continue;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => Math.random() - 0.5);
          for (const [dx, dz] of dirs) {
            const side = blockAt(d, x + dx, y, z + dz), down = blockAt(d, x + dx, y - 1, z + dz);
            if (isAir(side) && isAir(down)) { const perm = b.permutation; try { b.setType('minecraft:air'); down.setPermutation(perm); } catch (e) { break; } ptc(d, 'mchub:sand_grain', { x: x + 0.5 + dx * 0.5, y, z: z + 0.5 + dz * 0.5 }); moved++; break; }
          }
        }
        for (const e of safe(() => d.getEntities({ type: 'minecraft:falling_block', location: L, maxDistance: 24 }), [])) ptc(d, 'mchub:sand_grain', e.location);
      }
    }, 6);
  };
  SHS.mix = function () {
    const MADE = new Set();
    const nearWater = (d, x, y, z) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => { const q = blockAt(d, x + a, y + b, z + c); return !!q && /water/.test(q.typeId); });
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location;
        for (let k = 0; k < 120; k++) {
          const x = Math.floor(L.x) + Math.floor(Math.random() * 13) - 6, y = Math.floor(L.y) + Math.floor(Math.random() * 7) - 3, z = Math.floor(L.z) + Math.floor(Math.random() * 13) - 6;
          const b = blockAt(d, x, y, z); if (!b) continue; const key = d.id + x + ',' + y + ',' + z;
          if (b.typeId === 'minecraft:sand' && nearWater(d, x, y, z) && Math.random() < 0.25) { if (safe(() => { b.setType('minecraft:mud'); return true; }, false)) { MADE.add(key); ptc(d, 'mchub:splash', { x: x + 0.5, y: y + 1, z: z + 0.5 }); } }
          else if (b.typeId === 'minecraft:mud' && MADE.has(key) && !nearWater(d, x, y, z) && !isNight() && !raining() && skyAbove(d, x, y, z) && Math.random() < 0.06) { safe(() => b.setType('minecraft:sand')); MADE.delete(key); ptc(d, 'mchub:steam', { x: x + 0.5, y: y + 1, z: z + 0.5 }); }
        }
      }
    }, 20);
  };
  SHS.lava = function () {
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location;
        for (let k = 0; k < 120; k++) {
          const x = Math.floor(L.x) + Math.floor(Math.random() * 15) - 7, y = Math.floor(L.y) + Math.floor(Math.random() * 7) - 3, z = Math.floor(L.z) + Math.floor(Math.random() * 15) - 7;
          const b = blockAt(d, x, y, z); if (!b || !/lava/.test(b.typeId)) continue;
          if (Math.random() < 0.3) ptc(d, 'mchub:ember', { x: x + 0.5, y: y + 1, z: z + 0.5 });
          for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const q = blockAt(d, x + a, y, z + c); if (!q) continue;
            if (/^minecraft:(sand|red_sand)$/.test(q.typeId) && Math.random() < 0.2) { safe(() => q.setType('minecraft:glass')); ptc(d, 'mchub:steam', { x: x + a + 0.5, y: y + 1, z: z + c + 0.5 }); }
            else if (/water/.test(q.typeId)) { ptc(d, 'mchub:steam', { x: x + a + 0.5, y: y + 1, z: z + c + 0.5 }); if (Math.random() < 0.1) snd(p, 'random.fizz'); }
          }
        }
      }
    }, 10);
  };
  SHS.fireflies = function () {
    system.runInterval(() => {
      if (!isNight()) return;
      for (const p of players()) {
        if (p.dimension.id !== 'minecraft:overworld') continue; const d = p.dimension, L = p.location;
        for (let k = 0; k < 4; k++) { const x = Math.floor(L.x) + Math.floor(Math.random() * 17) - 8, z = Math.floor(L.z) + Math.floor(Math.random() * 17) - 8, y = topAt(d, x, z, Math.floor(L.y)); if (y !== null && skyAbove(d, x, y, z)) ptc(d, 'mchub:firefly', { x: x + 0.5, y: y + 1.6, z: z + 0.5 }); }
      }
    }, 10);
  };
  SHS.stars = function () {
    system.runInterval(() => { if (!isNight()) return; for (const p of players()) if (p.dimension.id === 'minecraft:overworld') { const L = p.location; ptc(p.dimension, 'mchub:twinkle', { x: L.x, y: Math.max(L.y, 70) + 50, z: L.z }); } }, 8);
  };
  SHS.mist = function () {
    fogClear('mchub_mist');
    system.runInterval(() => { const t = safe(() => world.getTimeOfDay(), 6000); fogSet('mchub_mist', 'mchub:mist_fog', t >= 22300 || t <= 2500); }, 40);
  };
  SHS.spores = function () {
    system.runInterval(() => { for (const p of players()) { const L = p.location, d = p.dimension; if (!skyAbove(d, Math.floor(L.x), Math.floor(L.y) + 1, Math.floor(L.z))) ptc(d, 'mchub:spore', { x: L.x, y: L.y + 1, z: L.z }); } }, 8);
  };
  SHS.neon = function () {
    fogClear('mchub_neon');
    system.runInterval(() => { const n = isNight(); fogSet('mchub_neon', 'mchub:neon_fog', n); if (n) for (const p of players()) { const L = p.location; ptc(p.dimension, 'mchub:neon', { x: L.x, y: L.y + 1.5, z: L.z }); } }, 10);
  };
  MS.fog = function () {
    fogClear('mchub_fog');
    system.runInterval(() => {
      const n = isNight(); const was = FOGS.mchub_fog && FOGS.mchub_fog.on;
      fogSet('mchub_fog', 'mchub:night_fog', n);
      if (n && !was) for (const p of players()) bar(p, '§7Опустился туман… Тень где-то рядом');
    }, 100);
  };

  // ================= сборка паков из «деталек» =================
  // деталь (part): { id, hello, script, ui, bp:{путь:данные}, rp:{путь:данные}, particles:[], biomes:{}, terrain:{}, blocks:{}, lang:[] }
  const iconPNG = item => { const c = MC.canvas(256, 256); MC.app.drawArt(item, c); return MC.canvasPNG(c); };
  const srcOf = f => f.gen ? f() : body(f);
  const fogFile = (id, color, start, end, fixed) => ({ ['fogs/' + id.replace(':', '_') + '.json']: J(MC.fx.fog(id, color, start, end, fixed)) });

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


  // ---------- мобы ----------
  function modelGeo(id, list, atlas) {
    const bones = [{ name: 'body', pivot: [0, 8, 0], cubes: [] }]; const legs = [];
    for (const b of list) {
      const faces = MC.r3d.faces(b.mat), uv = {};
      for (const f in FACE) uv[FACE[f]] = atlas.uv(faces[f]);
      const cube = { origin: [+(b.x * 16).toFixed(2), +(b.y * 16).toFixed(2), +(-(b.z + b.d) * 16).toFixed(2)], size: [+(b.w * 16).toFixed(2), +(b.h * 16).toFixed(2), +(b.d * 16).toFixed(2)], uv };
      if (b.y < 0.06 && b.h >= 0.15 && b.w <= 0.45 && b.d <= 0.45 && !b.pre && legs.length < 4) legs.push({ b, cube }); else bones[0].cubes.push(cube);
    }
    legs.sort((p, q) => (q.b.z - p.b.z) || (p.b.x - q.b.x)).forEach((l, i) => bones.push({ name: 'leg' + i, parent: 'body', pivot: [+((l.b.x + l.b.w / 2) * 16).toFixed(2), +(l.b.h * 16).toFixed(2), +(-(l.b.z + l.b.d / 2) * 16).toFixed(2)], cubes: [l.cube] }));
    return { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.' + id, texture_width: 64, texture_height: 64, visible_bounds_width: 5, visible_bounds_height: 5, visible_bounds_offset: [0, 1.5, 0] }, bones }] };
  }
  const MOBS = {
    shadow: { id: 'mchub:shadow', name: 'Тень', geo: 'humanoid', skin: 'shadow', health: 30, speed: 0.3, damage: 5, scale: 1.25, hostile: true, burns: true, spawn: { surface: true, night: true, weight: 8 }, egg: ['#101014', '#ffffff'], loot: [['minecraft:ender_pearl', 0, 1], ['minecraft:coal', 0, 2]] },
    guest: { id: 'mchub:night_guest', name: 'Ночной гость', geo: 'humanoid', skin: 'guest', health: 40, speed: 0.27, damage: 6, scale: 1.1, hostile: true, burns: true, doors: true, spawn: { surface: true, night: true, weight: 6 }, egg: ['#16161c', '#ff2020'], loot: [['minecraft:gold_nugget', 1, 4]] },
    miner: { id: 'mchub:ghost_miner', name: 'Шахтёр-призрак', geo: 'humanoid', skin: 'ghost', health: 24, speed: 0.26, damage: 4, scale: 1, hostile: true, ghost: true, spawn: { underground: true, weight: 10 }, egg: ['#dfe6ff', '#d8d06a'], loot: [['minecraft:raw_iron', 0, 2], ['minecraft:raw_gold', 0, 1], ['minecraft:diamond', 0, 1]] },
    robot: { id: 'mchub:robot_helper', name: 'Робот-помощник', geo: 'humanoid', skin: 'robot', health: 40, speed: 0.3, damage: 7, scale: 1, tame: 'iron_ingot', spawn: { surface: true, day: true, weight: 4, animal: true }, egg: ['#7d868f', '#38d6ff'], loot: [['minecraft:iron_ingot', 1, 3], ['minecraft:redstone', 0, 4]] },
    chicken: { id: 'mchub:big_chicken', name: 'Гигантская курица', geo: 'chicken', health: 40, speed: 0.28, scale: 5, ride: true, eggs: true, panic: true, spawn: { surface: true, day: true, weight: 3, animal: true }, egg: ['#f4f4f4', '#d62828'], loot: [['minecraft:feather', 4, 10], ['minecraft:chicken', 2, 5]] },
    dog: { id: 'mchub:pet_dog', name: 'Пёсик', geo: 'model', model: () => MC.art.MOD.dog('#b07a3e'), size: [0.6, 0.9], health: 24, speed: 0.3, damage: 4, tame: 'bone', spawn: { surface: true, day: true, weight: 5, animal: true }, egg: ['#b07a3e', '#5a3a1e'], loot: [['minecraft:bone', 0, 2]] },
    cat: { id: 'mchub:pet_cat', name: 'Рыжий кот', geo: 'model', model: () => MC.art.MOD.cat('#f0a040'), size: [0.5, 0.7], health: 16, speed: 0.32, damage: 2, tame: 'cod', spawn: { surface: true, day: true, weight: 5, animal: true }, egg: ['#f0a040', '#ffffff'], loot: [['minecraft:string', 0, 2]] },
    dragon: { id: 'mchub:dragon', name: 'Дракон', geo: 'model', model: () => MC.art.MOD.dragon('#7a3fe4', 0.5), size: [2.2, 2.2], health: 80, speed: 0.3, fly: true, tame: 'cooked_beef', ride: true, spawn: { surface: true, day: true, weight: 1, animal: true }, egg: ['#7a3fe4', '#ffe14d'], loot: [['minecraft:diamond', 1, 3], ['minecraft:experience_bottle', 2, 5]] },
    trex: { id: 'mchub:trex', name: 'Тираннозавр', geo: 'model', model: () => MC.art.MOD.trex(), size: [1.4, 2.6], health: 70, speed: 0.3, damage: 10, hostile: true, spawn: { surface: true, day: true, weight: 2, biome: 'jungle' }, egg: ['#4f8a3a', '#e8d090'], loot: [['minecraft:bone', 2, 6], ['minecraft:beef', 2, 4]] },
    longneck: { id: 'mchub:longneck', name: 'Длинношей', geo: 'model', model: () => MC.art.MOD.longneck(), size: [1.6, 3], health: 60, speed: 0.22, ride: true, spawn: { surface: true, day: true, weight: 3, biome: 'jungle', animal: true }, egg: ['#a8763e', '#5a3a1e'], loot: [['minecraft:beef', 3, 6]] },
    car: { id: 'mchub:car', name: 'Машина', geo: 'model', model: () => MC.art.MOD.car('#d62828'), size: [1.6, 1.2], health: 30, speed: 0.45, ride: true, vehicle: true, egg: ['#d62828', '#222222'], loot: [['minecraft:iron_ingot', 2, 4]], recipe: [['minecraft:iron_ingot', 5], ['minecraft:redstone', 2], ['minecraft:coal', 1]] },
    police: { id: 'mchub:police_car', name: 'Полицейская машина', geo: 'model', model: () => MC.art.MOD.car('#2f5fd8', true), size: [1.6, 1.3], health: 30, speed: 0.5, ride: true, vehicle: true, egg: ['#2f5fd8', '#ffffff'], loot: [['minecraft:iron_ingot', 2, 4]], recipe: [['minecraft:iron_ingot', 5], ['minecraft:redstone', 2], ['minecraft:lapis_lazuli', 1]] }
  };
  AD.MOBS = MOBS;
  // яйца призыва можно скрафтить на верстаке (в творческом они и так есть в разделе «Природа» → яйца)
  const ITEM_RU = { 'minecraft:ender_pearl': 'жемчуг Края', 'minecraft:coal': 'уголь', 'minecraft:gold_nugget': 'золотой самородок', 'minecraft:redstone': 'редстоун', 'minecraft:raw_iron': 'сырое железо', 'minecraft:torch': 'факел', 'minecraft:iron_ingot': 'железный слиток', 'minecraft:wheat_seeds': 'семена', 'minecraft:bone': 'кость', 'minecraft:cod': 'треска', 'minecraft:diamond': 'алмаз', 'minecraft:beef': 'говядина', 'minecraft:vine': 'лианы', 'minecraft:lapis_lazuli': 'лазурит', 'minecraft:egg': 'яйцо' };
  const EGG_RECIPES = {
    shadow: [['minecraft:egg', 1], ['minecraft:ender_pearl', 1], ['minecraft:coal', 2]],
    night_guest: [['minecraft:egg', 1], ['minecraft:gold_nugget', 2], ['minecraft:redstone', 1]],
    ghost_miner: [['minecraft:egg', 1], ['minecraft:raw_iron', 1], ['minecraft:torch', 1]],
    robot_helper: [['minecraft:egg', 1], ['minecraft:iron_ingot', 3], ['minecraft:redstone', 2]],
    big_chicken: [['minecraft:egg', 4], ['minecraft:wheat_seeds', 2]],
    pet_dog: [['minecraft:egg', 1], ['minecraft:bone', 2]],
    pet_cat: [['minecraft:egg', 1], ['minecraft:cod', 2]],
    dragon: [['minecraft:egg', 1], ['minecraft:diamond', 2], ['minecraft:ender_pearl', 2]],
    trex: [['minecraft:egg', 1], ['minecraft:bone', 4], ['minecraft:beef', 1]],
    longneck: [['minecraft:egg', 1], ['minecraft:bone', 2], ['minecraft:vine', 2]]
  };
  function mobPart(m, texCanvas) {
    const key = m.id.split(':')[1], C = {};
    C['minecraft:type_family'] = { family: ['mchub', key, m.hostile ? 'monster' : 'mob', 'mob'] };
    C['minecraft:health'] = { value: m.health, max: m.health };
    C['minecraft:collision_box'] = m.geo === 'chicken' ? { width: 0.6, height: 0.8 } : m.size ? { width: m.size[0], height: m.size[1] } : { width: 0.6, height: 1.9 };
    C['minecraft:scale'] = { value: m.scale || 1 };
    C['minecraft:movement'] = { value: m.speed };
    C['minecraft:movement.basic'] = {}; C['minecraft:jump.static'] = {}; C['minecraft:can_climb'] = {};
    C['minecraft:physics'] = {}; C['minecraft:pushable'] = { is_pushable: true, is_pushable_by_piston: true };
    C['minecraft:breathable'] = { total_supply: 15, suffocate_time: 0 };
    C['minecraft:nameable'] = {};
    C['minecraft:loot'] = { table: 'loot_tables/entities/mchub_' + key + '.json' };
    if (m.fly) { C['minecraft:navigation.fly'] = { can_path_over_water: true, can_path_from_air: true }; C['minecraft:can_fly'] = {}; C['minecraft:flying_speed'] = { value: 0.25 }; C['minecraft:behavior.random_fly'] = { priority: 6, xz_dist: 16, y_dist: 8, y_offset: 2, speed_multiplier: 1, can_land_on_trees: false }; C['minecraft:damage_sensor'] = { triggers: { cause: 'fall', deals_damage: false } }; }
    else C['minecraft:navigation.walk'] = { can_path_over_water: true, avoid_water: true, can_open_doors: !!m.doors, can_pass_doors: true };
    if (!m.vehicle) {
      C['minecraft:behavior.float'] = { priority: 0 };
      if (!m.fly) C['minecraft:behavior.random_stroll'] = { priority: 7, speed_multiplier: 0.9 };
      C['minecraft:behavior.look_at_player'] = { priority: 8, look_distance: 10, probability: 0.03 };
      C['minecraft:behavior.random_look_around'] = { priority: 9 };
    } else C['minecraft:damage_sensor'] = { triggers: { cause: 'fall', deals_damage: false } };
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
    if (m.panic) C['minecraft:behavior.panic'] = { priority: 1, speed_multiplier: 1.4 };
    if (m.eggs) { C['minecraft:spawn_entity'] = { entities: [{ min_wait_time: 240, max_wait_time: 480, spawn_sound: 'plop', spawn_item: 'egg' }] }; C['minecraft:damage_sensor'] = { triggers: { cause: 'fall', deals_damage: false } }; C['minecraft:behavior.tempt'] = { priority: 3, speed_multiplier: 1, items: ['wheat_seeds'] }; }
    if (m.ride) { C['minecraft:rideable'] = { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.horse', seats: [{ position: [0, m.geo === 'chicken' ? 0.62 : (m.size ? m.size[1] * 0.72 : 1.1), m.vehicle ? -0.1 : 0] }] }; C['minecraft:input_ground_controlled'] = {}; }
    const groups = {}, events = {};
    if (m.tame) {
      C['minecraft:behavior.tempt'] = { priority: 4, speed_multiplier: 1.1, items: [m.tame] };
      if (m.damage) C['minecraft:attack'] = { damage: m.damage };
      groups.wild = { 'minecraft:tameable': { probability: 1, tame_items: m.tame, tame_event: { event: 'mchub:tamed', target: 'self' } } };
      groups.tamed = { 'minecraft:is_tamed': {}, 'minecraft:sittable': {}, 'minecraft:leashable': { soft_distance: 4, hard_distance: 6, max_distance: 10 }, 'minecraft:behavior.stay_while_sitting': { priority: 1 }, 'minecraft:behavior.follow_owner': { priority: 5, speed_multiplier: 1.2, start_distance: 7, stop_distance: 2 } };
      if (m.damage) Object.assign(groups.tamed, { 'minecraft:behavior.owner_hurt_by_target': { priority: 2 }, 'minecraft:behavior.owner_hurt_target': { priority: 2 }, 'minecraft:behavior.melee_attack': { priority: 3, speed_multiplier: 1.3, track_target: true }, 'minecraft:behavior.nearest_attackable_target': { priority: 4, must_see: true, reselect_targets: true, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'monster' }, max_dist: 16 }] } });
      events['minecraft:entity_spawned'] = { add: { component_groups: ['wild'] } };
      events['mchub:tamed'] = { remove: { component_groups: ['wild'] }, add: { component_groups: ['tamed'] } };
    }
    const ent = { format_version: '1.16.0', 'minecraft:entity': { description: { identifier: m.id, is_spawnable: true, is_summonable: true, is_experimental: false }, components: C } };
    if (Object.keys(groups).length) { ent['minecraft:entity'].component_groups = groups; ent['minecraft:entity'].events = events; }
    const bp = {}, rp = {};
    bp['entities/mchub_' + key + '.json'] = J(ent);
    bp['loot_tables/entities/mchub_' + key + '.json'] = J({ pools: [{ rolls: 1, entries: m.loot.map(([it, a, b]) => ({ type: 'item', name: it, weight: 1, functions: [{ function: 'set_count', count: { min: a, max: b } }] })) }] });
    if (m.spawn) {
      const cond = { 'minecraft:weight': { default: m.spawn.weight }, 'minecraft:herd': { min_size: 1, max_size: 1 } };
      if (m.spawn.underground) { cond['minecraft:spawns_underground'] = {}; cond['minecraft:height_filter'] = { min: -60, max: 40 }; cond['minecraft:brightness_filter'] = { min: 0, max: 7, adjust_for_weather: false }; cond['minecraft:difficulty_filter'] = { min: 'easy', max: 'hard' }; cond['minecraft:biome_filter'] = { test: 'has_biome_tag', value: 'overworld' }; }
      else { cond['minecraft:spawns_on_surface'] = {}; cond['minecraft:biome_filter'] = { test: 'has_biome_tag', value: m.spawn.biome || (m.spawn.animal ? 'animal' : 'monster') }; }
      if (m.spawn.night) { cond['minecraft:brightness_filter'] = { min: 0, max: 7, adjust_for_weather: true }; cond['minecraft:difficulty_filter'] = { min: 'easy', max: 'hard' }; }
      if (m.spawn.day) cond['minecraft:brightness_filter'] = { min: 7, max: 15, adjust_for_weather: false };
      bp['spawn_rules/mchub_' + key + '.json'] = J({ format_version: '1.8.0', 'minecraft:spawn_rules': { description: { identifier: m.id, population_control: m.hostile ? 'monster' : 'animal' }, conditions: [cond] } });
    }
    const rec = m.recipe || EGG_RECIPES[key] || [['minecraft:egg', 1], [(m.loot && m.loot[0] && m.loot[0][0]) || 'minecraft:bone', 2], [['minecraft:redstone', 'minecraft:coal', 'minecraft:string', 'minecraft:feather', 'minecraft:flint', 'minecraft:paper'][MC.hash(m.id) % 6], 1]];
    if (rec) bp['recipes/mchub_' + key + '_egg.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: m.id + '_egg_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: m.id + '_spawn_egg', count: 1 } } });
    let geoId, geoFile, png;
    if (m.geo === 'humanoid') { geoId = 'geometry.mchub_humanoid'; geoFile = HUMANOID_GEO; const sk = MC.skins.clone(texCanvas || MC.art.skin(m.skin)); if (m.ghost) { const x = sk.getContext('2d'), im = x.getImageData(0, 0, 64, 64); for (let i = 3; i < im.data.length; i += 4) im.data[i] = Math.round(im.data[i] * 0.62); x.putImageData(im, 0, 0); } png = MC.canvasPNG(sk); }
    else if (m.geo === 'chicken') { const at = makeAtlas(); geoFile = chickenGeo(at, m.colors); geoId = geoFile['minecraft:geometry'][0].description.identifier = 'geometry.mchub_' + key; png = MC.canvasPNG(at.cv); }
    else { const at = makeAtlas(); geoId = 'geometry.mchub_' + key; geoFile = modelGeo('mchub_' + key, m.model(), at); png = MC.canvasPNG(at.cv); }
    const anim = m.geo === 'humanoid' ? { move: 'animation.humanoid.move', look_at_target: 'animation.humanoid.look_at_target.default', bob: 'animation.humanoid.bob' } : m.geo === 'chicken' ? { move: 'animation.chicken.move', general: 'animation.chicken.general', look_at_target: 'animation.common.look_at_target' } : { move: 'animation.quadruped.walk' };
    const animate = m.geo === 'humanoid' ? ['look_at_target', 'move', 'bob'] : m.geo === 'chicken' ? ['general', { move: 'query.modified_move_speed' }, 'look_at_target'] : [{ move: 'query.modified_move_speed' }];
    // своё яйцо: похожее на моба, а у машин — маленькая 3D-машина
    const EGP = MC.eggs.part(m.id, m.vehicle && m.model ? MC.eggs.model(m.model()) : MC.eggs.draw(MC.eggs.LOOK[m.id] || { base: m.egg[0], spot: m.egg[1], eyes: '#111111' }));
    Object.assign(rp, EGP.rp);
    rp['entity/mchub_' + key + '.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: m.id, materials: { default: m.ghost ? 'entity_alphablend' : 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/' + key }, geometry: { default: geoId }, animations: anim, scripts: { animate }, render_controllers: ['controller.render.default'], spawn_egg: { texture: EGP.name } } } });
    rp['textures/entity/mchub/' + key + '.png'] = png;
    rp['models/entity/' + geoId.replace('geometry.', '') + '.geo.json'] = J(geoFile);
    return { id: 'mob:' + key, bp, rp, itex: EGP.itex, lang: ['entity.' + m.id + '.name=' + m.name, 'item.spawn_egg.entity.' + m.id + '.name=' + (m.vehicle ? m.name : 'Яйцо призыва: ' + m.name)] };
  }
  AD.mobPart = mobPart;

  // ---------- мебель ----------
  function furnitureParts(only, tint) {
    const M = MC.art.MOD, B = (x, y, z, w, h, d, mat) => ({ x, y, z, w, h, d, mat }), T = tint || '#c0392b';
    const LIST = [
      ['chair', 'Стул', M.chair('#8a5a2b', T), { box: [[-6, 0, -6], [12, 9, 12]] }, [['minecraft:stick', 3]]],
      ['table', 'Стол', M.table('#8a5a2b', 1, 1, 0.78, 'planks'), { box: [[-8, 0, -8], [16, 12, 16]] }, [['minecraft:stick', 4]]],
      ['lamp', 'Лампа', M.lamp(), { box: [[-4, 0, -4], [8, 16, 8]], light: 15 }, [['minecraft:torch', 1], ['minecraft:stick', 1]]],
      ['tv', 'Телевизор', [B(-0.5, 0, -0.2, 1, 0.4, 0.4, 'dark_planks'), B(-0.62, 0.42, -0.05, 1.24, 0.72, 0.08, { pz: 'screen', side: '#1a1a1a' }), B(-0.08, 0.4, -0.04, 0.16, 0.04, 0.06, '#222222')], { box: [[-8, 0, -4], [16, 16, 8]] }, [['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:iron_ingot', 1]]],
      ['plant', 'Цветок в горшке', M.plant(), { box: [[-5, 0, -5], [10, 16, 10]] }, [['minecraft:flower_pot', 1], ['minecraft:wheat_seeds', 1]]],
      ['armchair', 'Кресло', [B(-0.48, 0, -0.45, 0.96, 0.1, 0.9, '#3a2a1a'), B(-0.48, 0.1, -0.45, 0.96, 0.32, 0.9, T), B(-0.4, 0.42, -0.36, 0.8, 0.12, 0.76, MC.shade(T, 0.15)), B(-0.48, 0.42, -0.48, 0.96, 0.5, 0.18, T), B(-0.5, 0.1, -0.45, 0.12, 0.52, 0.9, MC.shade(T, -0.15)), B(0.38, 0.1, -0.45, 0.12, 0.52, 0.9, MC.shade(T, -0.15))], { box: [[-8, 0, -8], [16, 10, 16]] }, [['minecraft:stick', 2], ['minecraft:leather', 1]]],
      ['fridge', 'Холодильник', [B(-0.42, 0, -0.38, 0.84, 1.45, 0.76, 'c:#e9ebee'), B(-0.42, 0.95, 0.38, 0.84, 0.03, 0.01, '#9aa0a8'), B(0.26, 1.05, 0.38, 0.05, 0.3, 0.05, '#888888'), B(0.26, 0.4, 0.38, 0.05, 0.3, 0.05, '#888888')], { box: [[-7, 0, -7], [14, 16, 14]] }, [['minecraft:iron_ingot', 3]]],
      ['bookshelf', 'Шкаф с книгами', [B(-0.5, 0, -0.3, 1, 1.4, 0.6, { pz: 'bookshelf', side: 'dark_planks' })], { box: [[-8, 0, -5], [16, 16, 10]] }, [['minecraft:book', 2], ['minecraft:stick', 2]]],
      ['bed', 'Кровать-диван', [B(-0.5, 0, -0.5, 1, 0.3, 1, 'planks'), B(-0.46, 0.3, -0.46, 0.92, 0.2, 0.92, '#f2f2f2'), B(-0.47, 0.3, -0.1, 0.94, 0.24, 0.56, T), B(-0.5, 0.3, -0.5, 1, 0.6, 0.12, 'planks')], { box: [[-8, 0, -8], [16, 9, 16]] }, [['minecraft:stick', 2], ['minecraft:feather', 2]]],
      ['bath', 'Ванна', M.bath(), { box: [[-8, 0, -8], [16, 9, 16]] }, [['minecraft:iron_ingot', 4]]],
      ['sink', 'Раковина', M.sink(), { box: [[-7, 0, -5], [14, 14, 10]] }, [['minecraft:iron_ingot', 2]]],
      ['bench', 'Скамейка', M.bench(), { box: [[-8, 0, -5], [16, 8, 10]] }, [['minecraft:stick', 5]]],
      ['lantern', 'Фонарь', M.lantern(), { box: [[-3, 0, -3], [6, 16, 6]], light: 15 }, [['minecraft:torch', 1], ['minecraft:iron_nugget', 2]]],
      ['throne', 'Трон', M.throne(), { box: [[-8, 0, -8], [16, 16, 16]], scale: 0.7 }, [['minecraft:gold_ingot', 4]]],
      ['banner', 'Флаг замка', M.banner(), { box: [[-8, 0, -1], [16, 16, 2]], scale: 0.75 }, [['minecraft:string', 2], ['minecraft:stick', 1]]],
      ['pc', 'Компьютер', [B(-0.5, 0.58, -0.4, 1, 0.08, 0.8, '#2a2a2e'), B(-0.45, 0, -0.35, 0.08, 0.58, 0.08, '#2a2a2e'), B(0.37, 0, -0.35, 0.08, 0.58, 0.08, '#2a2a2e'), B(-0.45, 0, 0.27, 0.08, 0.58, 0.08, '#2a2a2e'), B(0.37, 0, 0.27, 0.08, 0.58, 0.08, '#2a2a2e'), B(-0.35, 0.66, -0.2, 0.7, 0.45, 0.05, { pz: 'screen', side: '#111111' }), B(-0.3, 0.66, 0.05, 0.6, 0.03, 0.18, '#333333')], { box: [[-8, 0, -7], [16, 16, 14]] }, [['minecraft:redstone', 2], ['minecraft:glass', 1], ['minecraft:iron_ingot', 1]]]
    ];
    // атлас и модели строим из полного списка: тогда в «сборке» разные мебельные моды дают одинаковую картинку и не портят друг друга
    const at = makeAtlas(), bp = {}, rp = {}, blocks = {}, lang = [], sfx = tint ? '_' + tint.slice(1) : '';
    const geos = LIST.map(([k0, , model, o]) => J(geoFromModel('mchub_' + k0 + sfx, model, at, o.scale)));
    LIST.forEach(([k0, name, model, o, rec], i) => {
      if (only && only.indexOf(k0) < 0) return;
      const k = k0 + sfx, id = 'mchub:' + k;
      rp['models/blocks/mchub_' + k + '.geo.json'] = geos[i];
      const comps = { 'minecraft:geometry': 'geometry.mchub_' + k, 'minecraft:material_instances': { '*': { texture: 'mchub_furniture' + sfx, render_method: 'alpha_test' } }, 'minecraft:collision_box': { origin: o.box[0], size: o.box[1] }, 'minecraft:selection_box': { origin: o.box[0], size: o.box[1] }, 'minecraft:destructible_by_mining': { seconds_to_destroy: 0.6 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 3 }, 'minecraft:light_dampening': 0 };
      if (o.light) comps['minecraft:light_emission'] = o.light;
      bp['blocks/mchub_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:block': { description: { identifier: id, menu_category: { category: 'construction' } }, components: comps } });
      bp['recipes/mchub_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: id, count: 1 } } });
      blocks[id] = { sound: 'wood' }; lang.push('tile.' + id + '.name=' + name);
    });
    rp['textures/blocks/mchub_furniture' + sfx + '.png'] = MC.canvasPNG(at.cv);
    return [{ id: 'furniture' + sfx + ':' + (only || ['all']).join(','), bp, rp, blocks, terrain: { ['mchub_furniture' + sfx]: { textures: 'textures/blocks/mchub_furniture' + sfx } }, lang }];
  }
  AD.furnitureParts = furnitureParts;

  // ---------- шейдеры: детали ----------
  const P = {};
  P.water = (mode, colors) => {
    const c = colors || { calm: { color: '#3a8ff0', fog: '#2a6fc9', transparency: 0.55, distance: 40 }, clear: { color: '#56d4ff', fog: '#7be6ff', transparency: 0.22, distance: 100 }, storm: { color: '#2d5f94', fog: '#1f4a75', transparency: 0.62, distance: 32 } }[mode];
    return { id: 'water:' + mode + (colors ? c.color : ''), script: srcOf(SHS.water(mode)), particles: ['mchub:ripple', 'mchub:wave', 'mchub:sparkle', 'mchub:spray'], rp: { 'textures/blocks/water_still_grey.png': MC.canvasPNG(MC.fx.water(mode)) }, biomes: MC.fx.water_biomes(c), short: 'вода' };
  };
  P.rain = () => ({ id: 'rain', script: srcOf(SHS.rain), particles: ['mchub:puddle', 'mchub:ripple', 'mchub:splash'], rp: fogFile('mchub:rain_fog', '#5a6578', 0.05, 0.75), short: 'дождь' });
  P.wind = kind => ({ id: 'wind:' + kind, script: srcOf(SHS.wind(kind)), particles: [{ calm: 'mchub:leaf', storm: 'mchub:leaf_storm', autumn: 'mchub:leaf_autumn', petal: 'mchub:petal' }[kind]], rp: kind === 'storm' ? fogFile('mchub:storm_fog', '#4a5060', 0.02, 0.6) : {}, short: 'ветер' });
  P.aurora = () => ({ id: 'aurora', script: srcOf(SHS.aurora), particles: ['mchub:aurora_green', 'mchub:aurora_purple', 'mchub:twinkle'], short: 'сияние' });
  P.sunset = () => ({ id: 'sunset', script: srcOf(SHS.sunset), particles: ['mchub:mote'], rp: Object.assign({ 'textures/environment/sun.png': MC.canvasPNG(MC.fx.sun()) }, fogFile('mchub:golden_fog', '#ffb060', 0.25, 1.0)), short: 'закат' });
  P.torch = () => ({ id: 'torch', script: srcOf(SHS.torch), particles: ['mchub:ember'], short: 'свет' });
  P.snow = () => ({ id: 'snow', script: srcOf(SHS.snow), particles: ['mchub:snowflake'], short: 'снег' });
  P.sand = () => ({ id: 'sand', script: srcOf(SHS.sand), particles: ['mchub:sand_grain'], short: 'песок' });
  P.mix = () => ({ id: 'mix', script: srcOf(SHS.mix), particles: ['mchub:splash', 'mchub:steam'], short: 'мокрый песок' });
  P.lava = () => ({ id: 'lava', script: srcOf(SHS.lava), particles: ['mchub:ember', 'mchub:steam'], short: 'лава' });
  P.fireflies = () => ({ id: 'fireflies', script: srcOf(SHS.fireflies), particles: ['mchub:firefly'], short: 'светлячки' });
  P.stars = () => ({ id: 'stars', script: srcOf(SHS.stars), particles: ['mchub:twinkle'], short: 'звёзды' });
  P.mist = () => ({ id: 'mist', script: srcOf(SHS.mist), rp: fogFile('mchub:mist_fog', '#dfe6ee', 0.0, 0.45), short: 'туман' });
  P.spores = () => ({ id: 'spores', script: srcOf(SHS.spores), particles: ['mchub:spore'], short: 'пещеры' });
  P.neon = () => ({ id: 'neon', script: srcOf(SHS.neon), particles: ['mchub:neon'], rp: fogFile('mchub:neon_fog', '#5a1a9a', 0.05, 0.85), short: 'неон' });
  P.squish = kind => {
    const id = 'mchub:squish_' + kind;
    const ent = { format_version: '1.16.0', 'minecraft:entity': { description: { identifier: id, is_spawnable: false, is_summonable: true, is_experimental: false }, component_groups: { despawn: { 'minecraft:instant_despawn': {} } }, components: { 'minecraft:type_family': { family: ['mchub_fx', 'inanimate'] }, 'minecraft:collision_box': { width: 0.01, height: 0.01 }, 'minecraft:physics': { has_gravity: false, has_collision: false }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false }, 'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 1, max: 1 }, 'minecraft:knockback_resistance': { value: 1 } }, events: { 'mchub:despawn': { add: { component_groups: ['despawn'] } } } } };
    const client = { format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: id, materials: { default: 'entity_alphablend' }, textures: { default: 'textures/entity/mchub/' + kind + '_block' }, geometry: { default: 'geometry.mchub_block' }, animations: { squish: kind === 'slime' ? 'animation.mchub.squish' : 'animation.mchub.press' }, scripts: { animate: ['squish'] }, render_controllers: ['controller.render.default'] } } };
    return { id: 'squish:' + kind, script: srcOf(kind === 'slime' ? SHS.slime : SHS.honey), particles: kind === 'honey' ? ['mchub:honey_drip'] : [], bp: { ['entities/mchub_squish_' + kind + '.json']: J(ent) }, rp: { ['entity/mchub_squish_' + kind + '.entity.json']: J(client), 'models/entity/mchub_block.geo.json': J(MC.fx.blockGeo), 'animations/mchub_squish.animation.json': J(MC.fx.squishAnim), ['textures/entity/mchub/' + kind + '_block.png']: MC.canvasPNG(MC.fx.blockTex(kind)) }, short: kind === 'slime' ? 'слизь' : 'мёд' };
  };
  P.hd = () => {
    const rp = {};
    for (const n of MC.fx.HD_LIST) {
      rp['textures/blocks/' + n + '.png'] = MC.canvasPNG(MC.fx.hd(n));
      // карта нормалей (цветная — так можно), а не карта высот: Minecraft принимает карту высот только одноканальной, иначе весь набор с ошибкой
      rp['textures/blocks/' + n + '_normal.png'] = MC.canvasPNG(MC.fx.normalmap(n, /glass/.test(n) ? 0.6 : 2.2));
      rp['textures/blocks/' + n + '.texture_set.json'] = J({ format_version: '1.16.100', 'minecraft:texture_set': { color: n, metalness_emissive_roughness: /gold_block|iron_block/.test(n) ? [200, 0, 90] : /diamond_block|glass|obsidian/.test(n) ? [0, 0, 60] : [0, 0, 220], normal: n + '_normal' } });
    }
    // крошечный скрипт: пак становится «модом + ресурсами» — включается как все (в наборах поведения) и здоровается в чате;
    // pbr: «Яркая графика» (Vibrant Visuals) остаётся включённой и использует наши объёмные текстуры
    return { id: 'hd', rp, script: '// HD-текстуры', pbr: true, short: 'реализм' };
  };
  AD.P = P;

  // ---------- что есть что ----------
  const CHEAT_HELLO = {
    xray: 'Рентген: посмотри вниз и быстро присядь 2 раза — камень вокруг станет стеклом на 12 секунд.',
    radar: 'Радар алмазов включён: стрелка внизу экрана показывает, где ближайшие алмазы.',
    fly: 'Полёт: держи прыжок — летишь вверх, отпусти — плавно спускаешься.',
    jetpack: 'Джетпак: держи прыжок — быстро взлетаешь с огнём, отпусти — плавно спускаешься.',
    god: 'Бессмертие включено.', food: 'Вечная еда включена.', night: 'Ночное зрение включается само ночью, в пещерах и под водой.', speed: 'Супер-скорость включена.', jump: 'Супер-прыжок включён.',
    map: 'Координаты показаны в углу. Присядь — увидишь, куда смотришь.',
    timber: 'Сруби нижнее бревно — упадёт всё дерево. Присядь, чтобы рубить по одному.',
    vein: 'Кирка копает 3×3. Присядь, чтобы копать по одному блоку.',
    home: 'Посмотри вверх и посиди 3 секунды — дом запомнится. Посмотри вверх и присядь 2 раза — ты дома.',
    magnet: 'Магнит включён: вещи сами летят к тебе.', day: 'Вечный день включён.',
    chest: 'Сундук всего: смотри прямо и быстро присядь 3 раза.',
    lightning: 'Молния: смотри на блок и быстро присядь 2 раза.',
    blink: 'Телепорт взглядом: смотри на блок и держи присед 1,5 секунды.',
    waterwalk: 'Ходи по воде — под ногами появляется лёд. Присядь, чтобы нырнуть.',
    lavawalk: 'Ходи по лаве — под ногами застывает магма. Присядь, чтобы не застывала.',
    invis: 'Невидимость включена.', strength: 'Сила включена: бьёшь в 3 раза сильнее.', haste: 'Быстрая добыча включена.',
    waterpower: 'Сила воды: под водой дышишь, видишь и плывёшь быстро.', nofall: 'Падения больше не страшны.', keepinv: 'Вещи остаются после смерти.',
    bridge: 'Строитель мостов: иди присев — под ногами появляется булыжник.',
    itemrain: 'Дождь из вещей: посмотри вверх и быстро присядь 3 раза.',
    autosmelt: 'Автоплавка: железная, золотая и медная руда сразу падает слитками.',
    tntcannon: 'ТНТ-пушка: возьми TNT, смотри вперёд и быстро присядь 2 раза.'
  };
  const MOD_REAL = {
    'm-elevator': { fn: MS.elevator, hello: 'Лифты: поставь железные блоки друг над другом. Встань на блок: прыжок — вверх, присесть — вниз.' },
    'm-conveyor': { fn: MS.conveyor, hello: 'Конвейеры: пурпурная глазурованная керамика стала лентой — вещи и ты едете по стрелке.' },
    'm-farm': { fn: MS.farm, hello: 'Автоферма: рядом с тобой пшеница, морковь, картошка и свёкла растут быстрее и сами собираются.' },
    'm-dance': { fn: MS.dance, hello: 'Возьми в руку музыкальную пластинку — мобы вокруг начнут танцевать!' },
    'm-fakediamond': { fn: MS.fakediamond, hello: 'Розыгрыш включён: некоторые алмазы теперь фальшивые!' },
    'm-confetti': { fn: MS.confetti, hello: 'Конфетти-TNT: динамит больше не ломает блоки, а взрывается конфетти.' },
    'm-fog': { mobs: ['shadow'], fn: MS.fog, rp: () => fogFile('mchub:night_fog', '#8e94a8', 3, 24, true), hello: 'Ночью опускается туман и приходит Тень. Будь осторожен!' },
    'm-guest': { mobs: ['guest'], hello: 'Ночной гость бродит в темноте и умеет открывать двери…' },
    'm-miner': { mobs: ['miner'], hello: 'В тёмных шахтах бродит Шахтёр-призрак.' },
    'm-robot': { mobs: ['robot'], hello: 'Найди Робота и дай ему железный слиток — он станет твоим помощником.' },
    'm-bigchicken': { mobs: ['chicken'], hello: 'Гигантские курицы гуляют по миру! На них можно кататься.' },
    'm-pets': { mobs: ['dog', 'cat'], hello: 'Пёсика приручи костью, кота — сырой треской. Они будут ходить за тобой.' },
    'm-cat': { mobs: ['cat'], hello: 'Рыжий кот гуляет по миру. Приручи его сырой треской.' },
    'm-dragons': { mobs: ['dragon'], hello: 'Драконы летают над миром. Покорми дракона жареной говядиной — он станет твоим, на нём можно сидеть.' },
    'm-dinos': { mobs: ['trex', 'longneck'], hello: 'В джунглях живут тираннозавры (опасно!) и добрые длинношеи, на которых можно кататься.' },
    'm-cars': { mobs: ['car', 'police'], hello: 'Машины: скрафти яйцо машины (5 железа, 2 редстоуна, уголь) или возьми в творческом. Садись и езди!' },
    'm-magic': { fn: MS.magic, hello: 'Магия: возьми огненный стержень. 2 приседания — молния, 3 — телепорт, держи присед 2 секунды — лечение.' },
    'm-swords': { fn: MS.swords, hello: 'Легендарные мечи: незеритовый поджигает, алмазный замораживает, золотой бьёт молнией, железный отбрасывает.' },
    'm-armor': { fn: MS.armor, hello: 'Броня героев: надень полный комплект одной брони — получишь суперсилу.' },
    'm-bloodmoon': { fn: MS.bloodmoon, rp: () => fogFile('mchub:blood_fog', '#7a0a0a', 0.05, 0.7), hello: 'Иногда ночью восходит Кровавая луна — красный туман и толпы мобов до утра.' },
    'm-eyes': { fn: MS.eyes, particles: ['mchub:eyes', 'mchub:eyes_yellow'], hello: 'Ночью из темноты на тебя смотрят светящиеся глаза…' },
    'm-home': { furniture: ['chair', 'table', 'lamp', 'tv', 'plant', 'armchair', 'fridge', 'bookshelf', 'bed', 'pc'] }, 'm-bath': { furniture: ['bath', 'sink', 'plant', 'lamp'] }, 'm-garden': { furniture: ['bench', 'lantern', 'plant', 'table'] }, 'm-castle': { furniture: ['throne', 'banner', 'chair', 'lamp'], tint: '#b3242b' }, 'm-kitchen': { furniture: ['fridge', 'table', 'chair', 'lamp'] }, 'm-gaming': { furniture: ['pc', 'armchair', 'lamp', 'tv'], tint: '#7a2cf0' }
  };
  const SHADER_REAL = {
    'sh-ultra': () => [P.hd()], 'sh-water': () => [P.water('calm')], 'sh-reef': () => [P.water('clear')], 'sh-rainwaves': () => [P.water('storm'), P.rain()],
    'sh-sand': () => [P.sand()], 'sh-mix': () => [P.mix(), P.sand()], 'sh-lava': () => [P.lava()], 'sh-elements': () => [P.sand(), P.mix(), P.lava()],
    'sh-slime': () => [P.squish('slime')], 'sh-honey': () => [P.squish('honey')], 'sh-wind': () => [P.wind('calm')], 'sh-storm': () => [P.wind('storm')],
    'sh-sakura': () => [P.wind('petal')], 'sh-autumn': () => [P.wind('autumn')], 'sh-aurora': () => [P.aurora()], 'sh-sunset': () => [P.sunset()],
    'sh-rain': () => [P.rain()], 'sh-torch': () => [P.torch()], 'sh-snow': () => [P.snow()], 'sh-fireflies': () => [P.fireflies()], 'sh-stars': () => [P.stars(), P.aurora()],
    'sh-mist': () => [P.mist()], 'sh-caveglow': () => [P.spores()], 'sh-neon': () => [P.neon()],
    'sh-tropic': () => [P.water('clear', { color: '#2fe0c8', fog: '#3ff0d8', transparency: 0.25, distance: 90 })],
    'sh-pinkwater': () => [P.water('calm', { color: '#ff6fb5', fog: '#ff8fc8', transparency: 0.45, distance: 50 })]
  };
  const SHADER_HELLO = { 'sh-ultra': 'Ультра Реализм: подробные текстуры 64×64 для камня, булыжника, досок, брёвен, кирпичей, руд и блоков металла. Включи в настройках Minecraft «Видео» → «Яркая графика» (Vibrant Visuals), если она есть на твоём телефоне, — блоки станут объёмными, металл заблестит', 'sh-water': 'Живая вода: волны на воде, блики солнца, круги от дождя.', 'sh-reef': 'Кристальная вода: прозрачная вода, далеко видно дно.', 'sh-rainwaves': 'Волны в дождь: в дождь по воде бегут волны и круги, у лодки брызги.', 'sh-sand': 'Песчинки: песок осыпается горкой, летят песчинки.', 'sh-mix': 'Песок + вода: песок у воды намокает и становится грязью, на солнце высыхает.', 'sh-lava': 'Лава искрит, шипит у воды и плавит песок в стекло.', 'sh-elements': 'Физика стихий: песок осыпается, мокнет у воды, плавится у лавы.', 'sh-slime': 'Прыгни на блок слизи — он сплющится и подбросит тебя!', 'sh-honey': 'Встань на мёд — он проминается и тянет вниз.', 'sh-wind': 'Ветер: с деревьев летят листья.', 'sh-storm': 'Ураган: ветер толкает, листья несутся, в дождь — тёмный туман.', 'sh-sakura': 'Сакура: с деревьев летят розовые лепестки.', 'sh-autumn': 'Осень: с деревьев летят оранжевые листья.', 'sh-aurora': 'Ночью на севере неба переливается сияние.', 'sh-sunset': 'Золотой закат: большое солнце и тёплая дымка на закате.', 'sh-rain': 'Ливень: лужи, круги и брызги в дождь.', 'sh-torch': 'Возьми факел в руку — вокруг станет светло, свет мерцает.', 'sh-snow': 'Снегопад: снег идёт и копится на блоках.', 'sh-fireflies': 'Ночью над травой летают светлячки.', 'sh-stars': 'Звёздная ночь: звёзды мерцают и сияние в небе.', 'sh-mist': 'Утром мир окутывает белый туман.', 'sh-caveglow': 'В пещерах парят светящиеся споры.', 'sh-neon': 'Ночью мир становится фиолетово-неоновым.', 'sh-tropic': 'Тропическая бирюзовая вода.', 'sh-pinkwater': 'Розовая вода во всём мире!' };

  const cheatPart = k => ({ id: 'cheat:' + k, script: srcOf(CH[k]), ui: k === 'chest', hello: CHEAT_HELLO[k], short: k });
  AD.cheatPart = cheatPart; AD.CHEATS = CH;
  AD.ext = AD.ext || {}; // моды из других файлов (machines.js): { parts(), how }
  // броня и оружие из модов — в своих группах творческого инвентаря (раскрываются «+», идут после незеритовых)
  const SLOT_GROUP = { 'slot.armor.head': 'helmet', 'slot.armor.chest': 'chestplate', 'slot.armor.legs': 'leggings', 'slot.armor.feet': 'boots' };
  const TAG_GROUP = { 'minecraft:is_sword': 'sword', 'minecraft:is_pickaxe': 'pickaxe', 'minecraft:is_axe': 'axe', 'minecraft:is_shovel': 'shovel', 'minecraft:is_hoe': 'hoe' };
  AD.itemGroupOf = function (I) {
    const c = I.components || {}, w = c['minecraft:wearable'], tags = (c['minecraft:tags'] && c['minecraft:tags'].tags) || [];
    if (w && SLOT_GROUP[w.slot]) return SLOT_GROUP[w.slot];
    for (const t of tags) if (TAG_GROUP[t]) return TAG_GROUP[t];
    return null;
  };
  function groupItems(parts) {
    for (const p of parts) for (const f in p.bp || {}) {
      if (!/^items\/.+\.json$/.test(f)) continue;
      let j; try { j = JSON.parse(p.bp[f]); } catch (e) { continue; }
      const I = j['minecraft:item']; if (!I || !I.description) continue;
      const mc = I.description.menu_category = I.description.menu_category || { category: 'equipment' };
      if (mc.group) continue;
      const g = AD.itemGroupOf(I); if (!g) continue;
      const v = String(j.format_version || '1.20.80').split('.').map(Number), newer = v[0] > 1 || (v[0] === 1 && (v[1] > 21 || (v[1] === 21 && v[2] >= 60)));
      mc.category = 'equipment'; mc.group = (newer ? 'minecraft:' : '') + 'itemGroup.name.' + g; // с формата 1.21.60 группа пишется с «minecraft:»
      p.bp[f] = J(j);
    }
    return parts;
  }
  AD.parts = function (item) { return groupItems(partsOf(item) || []); };
  function partsOf(item) {
    if (item.parts) return item.parts();
    if (AD.ext[item.id]) return AD.ext[item.id].parts();
    if (item.cat === 'cheats') { const k = item.id.slice(2); return CH[k] ? [cheatPart(k)] : []; }
    if (item.cat === 'shaders') { const f = SHADER_REAL[item.id]; if (!f) return []; const ps = f(); ps.forEach(p => p.hello = SHADER_HELLO[item.id]); return ps; }
    const r = MOD_REAL[item.id]; if (!r) return [];
    const ps = [];
    if (r.furniture) return furnitureParts(r.furniture === true ? null : r.furniture, r.tint).map(p => Object.assign(p, { hello: 'Мебель в творческом инвентаре (раздел «Конструкции») и на верстаке.' }));
    for (const k of (r.mobs || [])) ps.push(mobPart(MOBS[k]));
    if (r.fn || r.rp || r.particles) ps.push({ id: 'mod:' + item.id, script: r.fn ? srcOf(r.fn) : null, rp: r.rp ? r.rp() : {}, particles: r.particles || [] });
    ps.forEach(p => p.hello = r.hello);
    return ps;
  }
  AD.has = item => !!item && (item.parts || AD.ext[item.id] ? true : item.cat === 'cheats' ? !!CH[item.id.slice(2)] : item.cat === 'shaders' ? !!SHADER_REAL[item.id] : !!MOD_REAL[item.id]);

  function manifest(key, name, desc, kind, extra) {
    const u = s => MC.uuid(key + ':' + kind + ':' + s);
    const m = { format_version: 2, header: { name: 'MC HUB: ' + name + (kind === 'rp' ? ' (ресурсы)' : ''), description: String(desc || '').slice(0, 120), uuid: u('h'), version: [1, 0, 0], min_engine_version: ENGINE }, modules: [] };
    if (kind === 'bp') {
      m.modules.push({ type: 'data', uuid: u('d'), version: [1, 0, 0] });
      if (extra.script) { m.modules.push({ type: 'script', language: 'javascript', uuid: u('s'), version: [1, 0, 0], entry: 'scripts/main.js' }); m.dependencies = [{ module_name: '@minecraft/server', version: SV }]; if (extra.ui) m.dependencies.push({ module_name: '@minecraft/server-ui', version: UIV }); }
      if (extra.rp) (m.dependencies = m.dependencies || []).push({ uuid: MC.uuid(key + ':rp:h'), version: [1, 0, 0] });
    } else { m.modules.push({ type: 'resources', uuid: u('r'), version: [1, 0, 0] }); if (extra.bp) m.dependencies = [{ uuid: MC.uuid(key + ':bp:h'), version: [1, 0, 0] }]; if (extra.pbr) { m.capabilities = ['pbr']; m.header.min_engine_version = [1, 21, 120]; } }
    return m;
  }
  function mainScript(name, parts, hello, ui) {
    let s = '// MC HUB — ' + name + '\nimport { world, system, ItemStack, BlockPermutation } from "@minecraft/server";\n' + (ui ? 'import { ActionFormData, ModalFormData } from "@minecraft/server-ui";\n' : '') + 'const HELLO = ' + JSON.stringify(hello) + ';\n' + body(HELPERS) + '\n';
    for (const p of parts) if (p.script) s += '// ---- ' + p.id + '\ntry { (() => {\n' + p.script + '\n})(); } catch (e) { console.warn("MC HUB ' + p.id + ': " + e); }\n';
    return s;
  }
  // собрать пак из деталей: одна деталь — свой пак, несколько — один общий («сборка»)
  AD.assemble = function (key, name, desc, parts, icon) {
    const seen = new Set(); parts = parts.filter(p => p && !seen.has(p.id) && seen.add(p.id));
    const bp = {}, rp = {}, biomes = {}, terrain = {}, blocks = {}, lang = [], parts2 = new Set(), flip = {}, itex = {};
    for (const p of parts) { (p.flip || []).forEach(f => flip[f.atlas_tile] = f); Object.assign(itex, p.itex || {}); Object.assign(bp, p.bp || {}); Object.assign(rp, p.rp || {}); Object.assign(biomes, p.biomes || {}); Object.assign(terrain, p.terrain || {}); Object.assign(blocks, p.blocks || {}); lang.push(...(p.lang || [])); (p.particles || []).forEach(x => parts2.add(x)); }
    if (parts2.size) { rp['textures/particle/mchub_particles.png'] = MC.fx.atlasPNG(); for (const id of parts2) rp['particles/' + id.replace(':', '_') + '.json'] = J(MC.fx.particle(id)); }
    if (Object.keys(biomes).length) rp['biomes_client.json'] = J({ biomes });
    if (Object.keys(terrain).length) rp['textures/terrain_texture.json'] = J({ resource_pack_name: 'mchub', texture_name: 'atlas.terrain', padding: 8, num_mip_levels: 4, texture_data: terrain });
    if (Object.keys(flip).length) rp['textures/flipbook_textures.json'] = J(Object.values(flip));
    if (Object.keys(itex).length) rp['textures/item_texture.json'] = J({ resource_pack_name: 'mchub', texture_name: 'atlas.items', texture_data: itex });
    if (Object.keys(blocks).length) rp['blocks.json'] = J(Object.assign({ format_version: [1, 1, 0] }, blocks));
    if (lang.length) { const t = lang.join('\n') + '\n'; rp['texts/en_US.lang'] = t; rp['texts/ru_RU.lang'] = t; rp['texts/languages.json'] = '["en_US","ru_RU"]'; }
    const hasScript = parts.some(p => p.script), ui = parts.some(p => p.ui);
    const hello = parts.length === 1 || new Set(parts.map(p => p.hello)).size === 1 ? (parts[0] && parts[0].hello) || name : 'Сборка «' + name + '»: включено ' + parts.length + ' штук. ' + parts.map(p => p.hello).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4).join(' ');
    if (hasScript) bp['scripts/main.js'] = mainScript(name, parts, hello, ui);
    const needBP = Object.keys(bp).length > 0, needRP = Object.keys(rp).length > 0;
    const files = [], put = (n, d) => files.push({ name: n, data: d });
    if (needBP && needRP) {
      const tag = key.replace(/[^a-z0-9]/gi, '').slice(0, 24);
      const B = 'MCHub_' + tag + '_BP/', Rr = 'MCHub_' + tag + '_RP/';
      put(B + 'manifest.json', J(manifest(key, name, desc, 'bp', { script: hasScript, ui, rp: true }))); put(B + 'pack_icon.png', icon);
      for (const k in bp) put(B + k, bp[k]);
      put(Rr + 'manifest.json', J(manifest(key, name, desc, 'rp', { bp: true, pbr: parts.some(p => p.pbr) }))); put(Rr + 'pack_icon.png', icon);
      for (const k in rp) put(Rr + k, rp[k]);
      return { ext: 'mcaddon', files };
    }
    if (needBP) { put('manifest.json', J(manifest(key, name, desc, 'bp', { script: hasScript, ui }))); put('pack_icon.png', icon); for (const k in bp) put(k, bp[k]); return { ext: 'mcpack', files }; }
    put('manifest.json', J(manifest(key, name, desc, 'rp', { pbr: parts.some(p => p.pbr) }))); put('pack_icon.png', icon); for (const k in rp) put(k, rp[k]);
    return { ext: 'mcpack', files };
  };
  const built = new Map();
  function buildItem(item) {
    const x = AD.ext[item.id], k = item.id + '|' + (item.ver || '') + '|' + (x && x.ready ? (x.ready() ? 1 : 0) : ''); // ready: у мода догрузились звуки
    if (!built.has(k)) built.set(k, AD.assemble(item.id + (item.ver || ''), item.name, item.desc, AD.parts(item), iconPNG(item)));
    return built.get(k);
  }
  AD.kind = item => buildItem(item).ext;
  AD.build = item => { const r = buildItem(item); return { ext: r.ext, bytes: MC.zip(r.files) }; };
  AD.files = item => buildItem(item).files;
  AD.scriptOf = item => { const f = buildItem(item).files.find(f => /scripts\/main\.js$/.test(f.name)); return f ? f.data : null; };
  AD.buildMany = function (name, items) {
    const parts = []; for (const it of items) parts.push(...AD.parts(it));
    const key = 'build-' + MC.hash(items.map(i => i.id).sort().join(',') + name).toString(36);
    const c = MC.canvas(256, 256); MC.app.drawBuildIcon(c, items);
    const r = AD.assemble(key, name, 'Своя сборка MC HUB: ' + items.map(i => i.name).join(', '), parts, MC.canvasPNG(c));
    return { ext: r.ext, bytes: MC.zip(r.files), files: r.files, name: 'MCHub_' + key + '.' + r.ext };
  };
  AD.modSrc = name => srcOf(MS[name]);
  AD.modHello = kind => { const r = MOD_REAL['m-' + ({ fake: 'fakediamond' }[kind] || kind)]; return r ? r.hello : ''; };
  AD.blockPart = function (id, name, color, light) {
    const key = 'mchub_ai_' + MC.hash(id + color).toString(36), bid = 'mchub:' + key;
    const c = MC.canvas(16, 16), x = c.getContext('2d'); x.drawImage(MC.tex.get('c:' + color), 0, 0);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 0, 1, 16); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    const comps = { 'minecraft:geometry': 'geometry.mchub_ai_block', 'minecraft:material_instances': { '*': { texture: key, render_method: 'opaque' } }, 'minecraft:destructible_by_mining': { seconds_to_destroy: 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 6 }, 'minecraft:map_color': color };
    if (light) comps['minecraft:light_emission'] = 15;
    return { id: 'block:' + key, bp: { ['blocks/' + key + '.json']: J({ format_version: '1.20.80', 'minecraft:block': { description: { identifier: bid, menu_category: { category: 'construction' } }, components: comps } }), ['recipes/' + key + '.json']: J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: bid + '_recipe' }, tags: ['crafting_table'], ingredients: [{ item: 'minecraft:cobblestone', count: 1 }, { item: 'minecraft:' + (light ? 'glowstone_dust' : 'clay_ball'), count: 1 }], result: { item: bid, count: 8 } } }) }, rp: { ['textures/blocks/' + key + '.png']: MC.canvasPNG(c), 'models/blocks/mchub_ai_block.geo.json': AI_BLOCK_GEO }, terrain: { [key]: { textures: 'textures/blocks/' + key } }, blocks: { [bid]: { sound: 'stone' } }, lang: ['tile.' + bid + '.name=' + name] };
  };
  // блок от ИИ — не простой кубик, а со скошенными рёбрами (как плитка)
  const AI_BLOCK_GEO = J({ format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.mchub_ai_block', texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: 'b', pivot: [0, 0, 0], cubes: [[[-8, 1, -7], [16, 14, 14]], [[-7, 0, -7], [14, 16, 14]], [[-7, 1, -8], [14, 14, 16]]].map(([o, sz]) => ({ origin: o, size: sz, uv: { north: { uv: [8 - o[0] - sz[0], 16 - o[1] - sz[1]], uv_size: [sz[0], sz[1]] }, south: { uv: [o[0] + 8, 16 - o[1] - sz[1]], uv_size: [sz[0], sz[1]] }, east: { uv: [8 - o[2] - sz[2], 16 - o[1] - sz[1]], uv_size: [sz[2], sz[1]] }, west: { uv: [o[2] + 8, 16 - o[1] - sz[1]], uv_size: [sz[2], sz[1]] }, up: { uv: [o[0] + 8, o[2] + 8], uv_size: [sz[0], sz[2]] }, down: { uv: [o[0] + 8, o[2] + 8], uv_size: [sz[0], sz[2]] } } })) }] }] });
  AD.how = function (item) {
    if (item.how) return item.how;
    if (item.cat === 'cheats') return CHEAT_HELLO[item.id.slice(2)] || '';
    if (item.cat === 'shaders') return SHADER_HELLO[item.id] || '';
    if (AD.ext[item.id]) return AD.ext[item.id].how;
    const r = MOD_REAL[item.id]; if (!r) return '';
    if (r.furniture) return 'Мебель лежит в творческом инвентаре (раздел «Конструкции»). В выживании скрафти на верстаке: стул — 3 палки, стол — 4 палки, лампа — факел и палка, кресло — 2 палки и кожа, телевизор — стекло, редстоун и железо.';
    if (r.mobs) return r.hello + ' Яйцо призыва лежит в творческом инвентаре (раздел «Природа», в конце — яйца; или поиск «Яйцо призыва»). В выживании его можно скрафтить на верстаке: обычное яйцо + ' + r.mobs.map(k => { const m = MOBS[k], rec = m.recipe || EGG_RECIPES[m.id.split(':')[1]] || []; return m.name.toLowerCase() + ' — ' + rec.filter(x => x[0] !== 'minecraft:egg').map(x => (ITEM_RU[x[0]] || x[0].split(':')[1]) + ' ×' + x[1]).join(', '); }).join('; ') + '.';
    return r.hello;
  };
})();
