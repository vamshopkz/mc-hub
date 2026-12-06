// ВРЕМЕННАЯ имитация @minecraft/server для проверки скриптов (НЕ публиковать).
window.MCMOCK = function (opts) {
  opts = opts || {};
  const log = [], errs = [], cmds = [], parts = [], sounds = [], bars = [], msgs = [];
  const blocks = new Map(); // "dim|x,y,z" -> {id, states}
  const key = (d, x, y, z) => d + '|' + Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z);
  const props = {};
  let tick = 0, eid = 1;
  const intervals = [], timeouts = [];
  const subs = {};
  const ev = (side, name) => ({ subscribe: fn => { (subs[side + '.' + name] = subs[side + '.' + name] || []).push(fn); return fn; }, unsubscribe: () => { } });
  const evProxy = side => new Proxy({}, { get: (t, n) => ev(side, n) });
  class BlockPermutation {
    constructor(id, states) { this.type = { id }; this._id = id; this._st = Object.assign({}, states || {}); }
    static resolve(id, states) { return new BlockPermutation(id, states); }
    getState(k) { return this._st[k]; }
    withState(k, v) { return new BlockPermutation(this._id, Object.assign({}, this._st, { [k]: v })); }
    getAllStates() { return Object.assign({}, this._st); }
    matches(id) { return id === this._id; }
  }
  const DEF_STATES = id => (opts.states && opts.states[id]) ? Object.assign({}, opts.states[id]) : {};
  function mkBlock(dim, x, y, z) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (opts.loaded && !opts.loaded(dim.id, x, y, z)) return undefined;
    const k = key(dim.id, x, y, z);
    const g = () => blocks.get(k) || { id: (opts.ground ? opts.ground(dim.id, x, y, z) : (y < 60 ? 'minecraft:stone' : 'minecraft:air')), states: {} };
    const b = {
      dimension: dim, location: { x, y, z }, x, y, z,
      get typeId() { return g().id; }, get type() { return { id: g().id }; },
      get isAir() { return g().id === 'minecraft:air'; }, get isLiquid() { return /water|lava/.test(g().id); },
      get permutation() { const q = g(); return new BlockPermutation(q.id, q.states); },
      get isWaterlogged() { return !!g().wl; },
      setType(id) { if (typeof id !== 'string') id = id.id; blocks.set(k, { id, states: DEF_STATES(id), wl: g().wl }); if (!opts.quiet) log.push('set ' + k + ' ' + id); },
      setPermutation(p) { blocks.set(k, { id: p._id, states: Object.assign(DEF_STATES(p._id), p._st), wl: g().wl }); if (!opts.quiet) log.push('perm ' + k + ' ' + p._id + ' ' + JSON.stringify(p._st)); },
      setWaterlogged(v) { const q = g(); blocks.set(k, Object.assign({}, q, { wl: !!v })); },
      above(n) { return mkBlock(dim, x, y + (n || 1), z); }, below(n) { return mkBlock(dim, x, y - (n || 1), z); },
      getRedstonePower() { return 0; }, center() { return { x: x + 0.5, y: y + 0.5, z: z + 0.5 }; }, bottomCenter() { return { x: x + 0.5, y, z: z + 0.5 }; },
      hasTag() { return false; }, getComponent(n) { if (/inventory/.test(n) && /chest/.test(g().id)) { const q = g(); if (!q.inv) { q.inv = mkContainer(27); blocks.set(k, q); } return { container: q.inv }; } return undefined; }, isValid: () => true
    };
    return b;
  }
  const entities = [];
  function mkEntity(type, loc, dim, extra) {
    const e = Object.assign({
      id: String(eid++), typeId: type, dimension: dim, location: Object.assign({}, loc), nameTag: '', _fx: {}, _comps: {}, _tags: new Set(), _vel: { x: 0, y: 0, z: 0 }, _rot: { x: 0, y: 0 }, _valid: true,
      isValid() { return this._valid; }, get valid() { return this._valid; },
      getComponent(n) { n = n.replace(/^minecraft:/, ''); return this._comps[n]; },
      hasComponent(n) { return !!this.getComponent(n); },
      addEffect(id, t, o) { this._fx[typeof id === 'string' ? id : id.id] = { t, a: o && o.amplifier }; return true; },
      removeEffect(id) { delete this._fx[id]; return true; },
      getEffect(id) { return this._fx[id] ? { duration: this._fx[id].t, amplifier: this._fx[id].a || 0 } : undefined; },
      getEffects() { return Object.keys(this._fx).map(k => ({ typeId: k })); },
      teleport(l, o) { this.location = Object.assign({}, l); if (o && o.dimension) this.dimension = o.dimension; if (o && o.rotation) this._rot = o.rotation; log.push('tp ' + this.typeId + ' ' + [l.x, l.y, l.z].map(v => Math.round(v * 10) / 10).join(',') + (o && o.dimension ? ' ' + o.dimension.id : '')); },
      tryTeleport(l, o) { this.teleport(l, o); return true; },
      applyImpulse(v) { this._vel.x += v.x; this._vel.y += v.y; this._vel.z += v.z; }, clearVelocity() { this._vel = { x: 0, y: 0, z: 0 }; },
      applyKnockback(a, b, c, d) { this._kb = [a, b, c, d]; }, applyDamage(n) { this._dmg = (this._dmg || 0) + n; return true; },
      getVelocity() { return Object.assign({}, this._vel); }, getRotation() { return Object.assign({}, this._rot); }, setRotation(r) { this._rot = r; },
      getViewDirection() { return { x: 0, y: -Math.sin((this._rot.x || 0) * Math.PI / 180), z: 1 }; },
      getHeadLocation() { return { x: this.location.x, y: this.location.y + 1.6, z: this.location.z }; },
      kill() { this._valid = false; return true; }, remove() { this._valid = false; const i = entities.indexOf(this); if (i >= 0) entities.splice(i, 1); },
      triggerEvent(n) { log.push('event ' + this.typeId + ' ' + n); if (/despawn/.test(n)) this.remove(); },
      addTag(t) { this._tags.add(t); return true; }, removeTag(t) { return this._tags.delete(t); }, hasTag(t) { return this._tags.has(t); }, getTags() { return [...this._tags]; },
      getDynamicProperty(k) { return (this._dp || {})[k]; }, setDynamicProperty(k, v) { (this._dp = this._dp || {})[k] = v; },
      getProperty(k) { return (this._pr || {})[k]; }, setProperty(k, v) { (this._pr = this._pr || {})[k] = v; }, extinguishFire() { return true; },
      runCommand(c) { cmds.push(c); return { successCount: 1 }; }, runCommandAsync(c) { cmds.push(c); return Promise.resolve({ successCount: 1 }); },
      isSneaking: false, isOnGround: true, isInWater: false, isSwimming: false, isJumping: false
    }, extra || {});
    entities.push(e); return e;
  }
  const dims = {};
  function mkDim(id) {
    const d = {
      id: 'minecraft:' + id,
      getBlock(l) { return mkBlock(d, l.x, l.y, l.z); },
      getEntities(o) { o = o || {}; return entities.filter(e => e._valid && e.dimension === d && (!o.type || e.typeId === o.type) && (!o.excludeTypes || o.excludeTypes.indexOf(e.typeId) < 0) && (!o.location || Math.hypot(e.location.x - o.location.x, e.location.y - o.location.y, e.location.z - o.location.z) <= (o.maxDistance || 1e9)) && (!o.families || (e._fam || []).some(f => o.families.indexOf(f) >= 0))); },
      getEntitiesAtBlockLocation(l) { return entities.filter(e => e.dimension === d && Math.floor(e.location.x) === Math.floor(l.x) && Math.floor(e.location.y) === Math.floor(l.y) && Math.floor(e.location.z) === Math.floor(l.z)); },
      getPlayers() { return players.filter(p => p.dimension === d); },
      spawnEntity(t, l) { if (opts.badEntities && opts.badEntities.indexOf(t) >= 0) throw new Error('no entity ' + t); const e = mkEntity(t.split('<')[0], l, d); e._fam = []; if (/seat|submarine|car|rover|rocket/.test(t)) e._comps.rideable = mkRideable(e); log.push('spawn ' + t + ' ' + [l.x, l.y, l.z].map(v => Math.round(v * 10) / 10).join(',')); return e; },
      spawnItem(it, l) { log.push('item ' + it.typeId + ' x' + it.amount); const e = mkEntity('minecraft:item', l, d); e._comps.item = { itemStack: it }; return e; },
      spawnParticle(id, l) { if (parts.length < 5000) parts.push(id); },
      runCommand(c) { cmds.push(c.length > 120 ? c.slice(0, 120) : c); const m = /^fill (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) ([a-z_:]+)/.exec(c); if (m && opts.doFill) { const [x1, y1, z1, x2, y2, z2] = m.slice(1, 7).map(Number), id = m[7].indexOf(':') < 0 ? 'minecraft:' + m[7] : m[7]; if ((Math.abs(x2 - x1) + 1) * (Math.abs(y2 - y1) + 1) * (Math.abs(z2 - z1) + 1) > 32768) throw new Error('fill too big'); const rpm = / replace ([a-z_:]+)/.exec(c), rid = rpm ? (rpm[1].indexOf(':') < 0 ? 'minecraft:' + rpm[1] : rpm[1]) : null; for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) { if (rid) { const cur = mkBlock(d, x, y, z); if (!cur || cur.typeId !== rid) continue; } blocks.set(key(d.id, x, y, z), { id, states: DEF_STATES(id) }); } } return { successCount: 1 }; }, runCommandAsync(c) { cmds.push(c); return Promise.resolve({ successCount: 1 }); },
      playSound(s) { sounds.push(s); }, createExplosion() { return true; },
      getTopmostBlock(l) { for (let y = 200; y > -64; y--) { const b = mkBlock(d, l.x, y, l.z); if (b && !b.isAir) return b; } },
      heightRange: { min: id === 'the_end' ? 0 : -64, max: id === 'the_end' ? 256 : 320 }
    };
    return d;
  }
  for (const n of ['overworld', 'nether', 'the_end']) dims[n] = mkDim(n);
  function mkRideable(e) { const r = { riders: [], getRiders() { return r.riders.filter(x => x._valid); }, addRider(p) { r.riders.push(p); p._comps.riding = { entityRidingOn: e }; return true; }, ejectRider(p) { r.riders = r.riders.filter(x => x !== p); delete p._comps.riding; }, ejectRiders() { for (const p of r.riders) delete p._comps.riding; r.riders = []; } }; return r; }
  class ItemStack { constructor(id, n) { if (typeof id !== 'string') id = id.id; this.typeId = id; this.amount = n || 1; this.type = { id }; this.nameTag = undefined; this._dur = 0; } getComponent(n) { if (/durability/.test(n)) { const s = this; return { get damage() { return s._dur; }, set damage(v) { s._dur = v; }, maxDurability: 100 }; } if (/enchant/.test(n)) return { getEnchantment() { return undefined; } }; } clone() { const c = new ItemStack(this.typeId, this.amount); c._dur = this._dur; return c; } getLore() { return []; } setLore() { } isStackableWith(o) { return o && o.typeId === this.typeId; } }
  function mkContainer(n) { const slots = new Array(n).fill(undefined); return { size: n, emptySlotsCount: 0, getItem(i) { return slots[i]; }, setItem(i, it) { slots[i] = it; }, addItem(it) { for (let i = 0; i < n; i++) if (slots[i] && slots[i].typeId === it.typeId) { slots[i].amount += it.amount; log.push('give ' + it.typeId + ' x' + it.amount); return undefined; } for (let i = 0; i < n; i++) if (!slots[i]) { slots[i] = it; log.push('give ' + it.typeId + ' x' + it.amount); return undefined; } return it; }, slots }; }
  const players = [];
  function addPlayer(name, loc, dim) {
    const p = mkEntity('minecraft:player', loc, dims[dim || 'overworld'], { name, selectedSlotIndex: 0, onScreenDisplay: { setActionBar: t => bars.push(t), setTitle: t => bars.push('TITLE ' + t), updateSubtitle() { } }, sendMessage: t => msgs.push(typeof t === 'string' ? t : JSON.stringify(t)), playSound: s => sounds.push(s), getGameMode: () => opts.gamemode || 'survival', getSpawnPoint() { }, setSpawnPoint(s) { log.push('spawnpoint ' + JSON.stringify(s)); } });
    p._comps.inventory = { container: mkContainer(36) };
    const eq = {}; p._comps.equippable = { getEquipment: s => eq[s], setEquipment: (s, it) => { eq[s] = it; }, getEquipmentSlot: s => ({ getItem: () => eq[s], setItem: it => { eq[s] = it; } }) };
    p._comps.health = { currentValue: 20, effectiveMax: 20, setCurrentValue(v) { this.currentValue = v; }, resetToMaxValue() { this.currentValue = 20; } };
    p._eq = eq; p._fam = ['player'];
    players.push(p); return p;
  }
  const world = {
    getAllPlayers: () => players.filter(p => p._valid), getPlayers: () => players.filter(p => p._valid),
    getDimension: n => dims[n.replace(/^minecraft:/, '')],
    getDynamicProperty: k => props[k], setDynamicProperty: (k, v) => { props[k] = v; }, getDynamicPropertyIds: () => Object.keys(props),
    getTimeOfDay: () => opts.time != null ? opts.time : (6000 + tick) % 24000, getAbsoluteTime: () => 1000 + tick, getDay: () => 0,
    getDifficulty: () => opts.difficulty || 'Normal', getEntity: id => entities.find(e => e.id === id), getDefaultSpawnLocation: () => ({ x: 0, y: 32767, z: 0 }),
    afterEvents: evProxy('after'), beforeEvents: evProxy('before'), seed: '12345', sendMessage: t => msgs.push(t)
  };
  const system = {
    get currentTick() { return tick; },
    runInterval(fn, n) { const o = { fn, n: n || 1, next: tick + (n || 1), id: intervals.length + timeouts.length + 1 }; intervals.push(o); return o.id; },
    runTimeout(fn, n) { const o = { fn, at: tick + (n || 1), id: intervals.length + timeouts.length + 1000 }; timeouts.push(o); return o.id; },
    run(fn) { return system.runTimeout(fn, 1); }, clearRun(id) { for (const a of [intervals, timeouts]) { const i = a.findIndex(o => o.id === id); if (i >= 0) a.splice(i, 1); } },
    runJob(g) { const it = g; const step = () => { for (let i = 0; i < 50; i++) { const r = it.next(); if (r.done) return; } system.runTimeout(step, 1); }; step(); return 1; },
    afterEvents: evProxy('sys.after'), beforeEvents: evProxy('sys.before')
  };
  class ActionFormData { constructor() { this._b = []; } title(t) { this._t = t; return this; } body(t) { return this; } button(t) { this._b.push(t); return this; } show() { log.push('form ' + this._t + ' ' + this._b.join('|')); return Promise.resolve({ canceled: false, selection: opts.formPick || 0 }); } }
  class ModalFormData { constructor() { this._f = []; } title(t) { this._t = t; return this; } textField(l, ph, d) { this._f.push('text:' + l); return this; } dropdown(l, o, d) { this._f.push('drop:' + o.length); return this; } toggle(l) { this._f.push('toggle'); return this; } slider(l) { this._f.push('slider'); return this; } submitButton() { return this; } show(p) { log.push('modal ' + this._t); const v = opts.modal ? opts.modal(this, p) : null; return Promise.resolve(v ? { canceled: false, formValues: v } : { canceled: true, cancelationReason: 'UserClosed' }); } }
  class MolangVariableMap { setFloat() { } setColorRGB() { } setVector3() { } setColorRGBA() { } setSpeedAndDirection() { } }
  const api = { world, system, ItemStack, BlockPermutation, ActionFormData, ModalFormData, MolangVariableMap, EquipmentSlot: { Head: 'Head', Chest: 'Chest', Legs: 'Legs', Feet: 'Feet', Mainhand: 'Mainhand', Offhand: 'Offhand' }, GameMode: { creative: 'creative', survival: 'survival' } };
  function load(src) {
    const code = src.replace(/^\s*import[^\n]*\n/gm, '');
    const f = new Function(...Object.keys(api), code);
    try { f(...Object.values(api)); } catch (e) { errs.push('LOAD: ' + e.stack); }
  }
  function step(n) {
    for (let k = 0; k < (n || 1); k++) {
      tick++;
      for (const o of intervals.slice()) if (tick >= o.next) { o.next = tick + o.n; try { o.fn(); } catch (e) { errs.push('tick ' + tick + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } }
      for (const o of timeouts.slice()) if (tick >= o.at) { timeouts.splice(timeouts.indexOf(o), 1); try { o.fn(); } catch (e) { errs.push('timeout: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } }
      for (const e of entities) { if (e._vel && e.typeId !== 'minecraft:player') { e.location.x += e._vel.x; e.location.y += e._vel.y; e.location.z += e._vel.z; e._vel.x *= 0.8; e._vel.y *= 0.8; e._vel.z *= 0.8; } }
    }
  }
  function fire(name, data) { for (const fn of subs[name] || []) { try { fn(data); } catch (e) { errs.push(name + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } } }
  const setBlock = (x, y, z, id, states, dim) => blocks.set(key('minecraft:' + (dim || 'overworld'), x, y, z), { id, states: Object.assign(DEF_STATES(id), states || {}) });
  const getBlock = (x, y, z, dim) => mkBlock(dims[dim || 'overworld'], x, y, z);
  return { api, world, system, dims, players, entities, blocks, props, log, errs, cmds, parts, sounds, bars, msgs, addPlayer, load, step, fire, setBlock, getBlock, ItemStack, subs, get tick() { return tick; } };
};
