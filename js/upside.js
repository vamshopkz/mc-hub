'use strict';
// Мод «Перевёрнутый мир»: «Перевёрнутый портал» уносит тебя высоко в небо над облаками (обычный мир, далеко от дома).
// Там скрипт кусками 16×16 строит острова: внизу — обычные с травой, над ними — перевёрнутые (трава снизу, деревья растут вниз,
// на них висят перевёрнутые яблоки). «Вода вверх» течёт с нижних островов к перевёрнутым и поднимает тебя; под перевёрнутой травой
// гравитация обратная — падаешь вверх и ходишь по потолку. Облака пружинят, по облачным мостикам ходят между островами.
// Задания с наградами на доске, странные мобы: потолочная корова, летучая рыба и перевёрнутый крипер (переворачивает гравитацию).
(function () {
  const AD = MC.addons, DECO = MC.deco, R3 = MC.r3d, UD = MC.upside = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:';

  // ---------- текстуры 16×16 ----------
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  const rgb = (r, g, b, a) => a == null ? 'rgb(' + cl(r) + ',' + cl(g) + ',' + cl(b) + ')' : 'rgba(' + cl(r) + ',' + cl(g) + ',' + cl(b) + ',' + a + ')';
  const px16 = (fn, seed) => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng(seed); for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { const v = fn(i, y, r); if (!v) continue; x.fillStyle = v; x.fillRect(i, y, 1, 1); } return c; };
  const grassPx = (i, y, r) => { const q = r(), n = (q - 0.5) * 26; return q > 0.93 ? rgb(70, 140, 44) : q < 0.06 ? rgb(118, 190, 76) : rgb(94 + n, 168 + n, 59 + n * 0.5); };
  const dirtPx = (i, y, r) => { const q = r(), n = (q - 0.5) * 20; return q > 0.9 ? rgb(92, 62, 39) : q < 0.07 ? rgb(150, 110, 76) : rgb(123 + n, 86 + n, 56 + n); };
  // край зелени у перевёрнутой травы — снизу и неровный
  const fringe = [3, 4, 3, 2, 4, 5, 3, 3, 4, 2, 3, 5, 4, 3, 2, 4];
  const TEX = {
    ud_grass_down: () => px16(grassPx, 'udg'),
    ud_grass_side: () => px16((i, y, r) => { const v = dirtPx(i, y, r); return y >= 16 - fringe[i] ? grassPx(i, y, r) : v; }, 'udgs'),
    ud_dirt: () => px16(dirtPx, 'udd'),
    // облако: белое, мягкие серо-голубые тени
    ud_cloud: () => px16((i, y, r) => { const q = r(), sh = Math.sin(i * 0.7 + y * 0.3) + Math.cos(y * 0.9 - i * 0.2); const v = 246 - (sh < -1.1 ? 16 : sh < -0.4 ? 7 : 0) - q * 5; return rgb(v, v + 2, v + 8); }, 'udc'),
    // вода вверх: полупрозрачная, светлые струйки бегут вверх (кадр f из 8)
    ud_upfall: f => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng('udw'); f = f || 0; for (let y = 0; y < 16; y++) for (let i = 0; i < 16; i++) { const q = r(); x.fillStyle = rgb(58 + q * 20, 128 + q * 24, 228, 0.62); x.fillRect(i, y, 1, 1); } for (const [i, ph, len] of [[2, 0, 5], [5, 7, 4], [8, 3, 6], [11, 10, 4], [14, 5, 5]]) for (let k = 0; k < len; k++) { const y = ((ph - f * 2 - k) % 16 + 32) % 16; x.fillStyle = k === 0 ? 'rgba(255,255,255,.95)' : 'rgba(200,235,255,' + (0.75 - k * 0.12).toFixed(2) + ')'; x.fillRect(i, y, 1, 1); } return c; }
  };
  UD.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]()); // для картинок в приложении

  // ---------- модели блоков (перед к +z) ----------
  const MD = UD.models = {
    // перевёрнутый портал: рамка, у которой арка внизу, небесная гладь с облачками внутри и облачка сверху
    portal: () => [
      B(-.5, .22, -.1, .12, 1.5, .2, 'c:#e6e8f2'), B(.38, .22, -.1, .12, 1.5, .2, 'c:#e6e8f2'), B(-.52, 1.62, -.12, 1.04, .14, .24, 'c:#c8cce0'),
      B(-.42, .14, -.1, .84, .1, .2, 'c:#d6d8e8'), B(-.3, .06, -.1, .6, .1, .2, 'c:#d6d8e8'), B(-.16, 0, -.1, .32, .08, .2, 'c:#c8cce0'),
      B(-.38, .24, -.02, .76, 1.38, .04, 'n:#7cc6ff'), B(-.3, 1.2, -.03, .3, .1, .06, 'n:#ffffff'), B(-.2, 1.28, -.03, .16, .06, .06, 'n:#ffffff'), B(.06, .78, -.03, .26, .08, .06, 'n:#ffffff'), B(-.26, .48, -.03, .22, .08, .06, 'n:#f0e8ff'), B(.1, .36, -.03, .14, .14, .06, 'n:#c89aff'),
      B(-.36, 1.76, -.14, .3, .1, .28, 'c:#ffffff'), B(-.12, 1.76, -.1, .34, .1, .22, 'c:#f4f6ff'), B(.2, 1.76, -.12, .2, .08, .24, 'c:#ffffff')
    ],
    // перевёрнутое яблоко: висит на черешке под листвой
    fruit: () => [B(-.2, .42, -.2, .4, .38, .4, 'c:#d8262b'), B(-.17, .8, -.17, .34, .04, .34, 'c:#b01e22'), B(-.03, .84, -.03, .06, .16, .06, 'c:#5a3a1e'), B(.03, .9, -.03, .16, .03, .08, 'c:#4caf3a'), B(-.06, .39, -.06, .12, .03, .12, 'c:#7a1416'), B(-.13, .64, .2, .07, .08, .01, 'c:#ff9a9a'), B(.2, .55, -.08, .01, .1, .12, 'c:#f05a5e')],
    // переключатель гравитации: подставка, светящееся кольцо и большая стрелка (вверх или вниз)
    switch: up => {
      const l = [B(-.42, 0, -.42, .84, .1, .84, 'c:#3a3a4c'), B(-.36, .1, -.36, .72, .03, .72, 'n:#b46cff'), B(-.1, .13, -.1, .2, .3, .2, 'c:#5a5a70')];
      const A = 'n:#dcb0ff', y0 = .44;
      for (const rot of [0, 1]) {
        const bx = (x, y, w, h) => rot ? B(-.06, y, x, .12, h, w, A) : B(x, y, -.06, w, h, .12, A);
        if (up) { l.push(bx(-.06, y0, .12, .3), bx(-.26, y0 + .3, .52, .08), bx(-.18, y0 + .38, .36, .08), bx(-.1, y0 + .46, .2, .08)); }
        else { l.push(bx(-.1, y0, .2, .08), bx(-.18, y0 + .08, .36, .08), bx(-.26, y0 + .16, .52, .08), bx(-.06, y0 + .24, .12, .3)); }
      }
      return l;
    },
    // доска заданий на двух столбиках: листки, один вверх ногами, и жёлтый «!»
    board: () => [
      B(-.46, 0, -.05, .1, 1.62, .1, 'c:#6b4a2a'), B(.36, 0, -.05, .1, 1.62, .1, 'c:#6b4a2a'), B(-.5, .55, -.04, 1, .95, .08, 'c:#b07c40'), B(-.56, 1.52, -.1, 1.12, .1, .2, 'c:#6b4a2a'),
      B(-.42, .66, .04, .32, .4, .01, 'c:#f4ecd8'), B(-.02, .92, .04, .34, .44, .01, 'c:#fff8e0'), B(.04, .62, .04, .3, .24, .01, 'c:#e4f2ff'),
      ...[.96, .88, .8, .72].map((y, i) => B(-.38, y - .02, .05, .22 - (i % 2) * .06, .02, .01, 'c:#3a3a6a')),
      ...[1.26, 1.18, 1.1, 1.02].map((y, i) => B(.02 + (i % 2) * .06, y, .05, .24 - (i % 2) * .06, .02, .01, 'c:#3a3a6a')),
      B(.08, .76, .05, .2, .02, .01, 'c:#3a3a6a'), B(.08, .7, .05, .14, .02, .01, 'c:#3a3a6a'),
      B(-.29, 1.14, .05, .06, .22, .01, 'n:#ffcc00'), B(-.29, 1.06, .05, .06, .05, .01, 'n:#ffcc00'), B(.13, 1.34, .05, .06, .06, .02, 'c:#d62828')
    ],
    // перевёрнутый сундук: крышка снизу, замок вверх ногами; полный — с золотой искоркой в щели
    chest: full => {
      const l = [B(-.44, 0, -.44, .88, .28, .88, 'c:#8a5f25'), B(-.42, full ? .28 : .34, -.42, .84, .54, .84, 'c:#a8742e'), B(-.45, full ? .27 : .3, -.45, .9, .03, .9, 'c:#5a3a14'),
        B(-.07, .12, .44, .14, .2, .03, 'c:#d8d8d8'), B(-.04, .16, .46, .08, .06, .02, 'c:#5a5a5a'), B(-.45, .62, -.45, .9, .04, .9, 'c:#6a4518')];
      for (const x of [-.44, .4]) l.push(B(x, 0, -.44, .04, full ? .82 : .88, .88, 'c:#7a7a80'));
      if (full) l.push(B(-.3, .275, .44, .24, .02, .02, 'n:#ffe066'), B(.12, .275, .44, .12, .02, .02, 'n:#ffe066'));
      else l.push(B(-.4, .28, -.4, .8, .06, .8, 'c:#1a1208'));
      return l;
    }
  };

  // ---------- модели мобов (перед к +z), по костям ----------
  const MOB = UD.mobs = {
    // потолочная корова: висит вверх ногами, копыта к потолку
    cow: () => {
      const H = 1.42, W = 'c:#f4f4f4', K = 'c:#2a2a2a';
      const flip = l => l.map(q => Object.assign({}, q, { y: H - q.y - q.h }));
      const legs = [[-.4, -.55], [.18, -.55], [-.4, .33], [.18, .33]].map(([x, z]) => flip([B(x, 0, z, .22, .5, .22, W), B(x - .005, 0, z - .005, .23, .08, .23, 'c:#3a3a3a')]));
      const torso = flip([B(-.45, .5, -.65, .9, .7, 1.3, W), B(-.46, .76, -.3, .02, .3, .42, K), B(.44, .62, .1, .02, .34, .36, K), B(-.2, 1.2, -.4, .42, .01, .5, K), B(.44, .9, -.5, .02, .2, .24, K), B(-.16, .42, -.22, .32, .09, .32, 'c:#f4a6b0'), B(-.03, 1.0, -.66, .06, .02, .02, W), B(-.04, .7, -.72, .08, .35, .08, K)]);
      const head = flip([B(-.28, .74, .6, .56, .5, .44, W), B(-.21, .74, 1.04, .42, .2, .05, 'c:#e8b0a0'), B(-.13, .82, 1.09, .05, .05, .01, '#5a3a3a'), B(.08, .82, 1.09, .05, .05, .01, '#5a3a3a'), B(-.2, 1.04, 1.04, .09, .09, .02, '#111111'), B(.11, 1.04, 1.04, .09, .09, .02, '#111111'), B(-.18, 1.07, 1.06, .04, .04, .01, '#ffffff'), B(.13, 1.07, 1.06, .04, .04, .01, '#ffffff'), B(-.36, 1.22, .76, .08, .14, .08, 'c:#e8dcc0'), B(.28, 1.22, .76, .08, .14, .08, 'c:#e8dcc0'), B(-.42, 1.06, .72, .14, .07, .1, W), B(.28, 1.06, .72, .14, .07, .1, W), B(-.1, 1.12, .9, .2, .12, .02, K)]);
      return { H, bones: [{ name: 'body', pivot: [0, H / 2, 0], list: torso }, { name: 'head', parent: 'body', pivot: [0, H - .9, .62], list: head }].concat(legs.map((l, i) => ({ name: 'leg' + i, parent: 'body', pivot: [l[0].x + .11, H - .5, l[0].z + .11], list: l }))) };
    },
    // летучая рыба: голубая с жёлтой полосой, плавники-крылья
    fish: () => {
      const C = 'c:#3a8eff', F = 'c:#bfe8ff';
      return {
        H: .5, bones: [
          { name: 'body', pivot: [0, .25, 0], list: [B(-.16, .1, -.35, .32, .3, .7, C), B(-.15, .08, -.3, .3, .05, .6, 'c:#e2f2ff'), B(-.165, .22, -.12, .33, .06, .3, 'c:#ffd23a'), B(-.17, .27, .2, .02, .07, .07, '#111111'), B(.15, .27, .2, .02, .07, .07, '#111111'), B(-.06, .17, .35, .12, .05, .02, 'c:#1a4aa8'), B(-.02, .4, -.18, .04, .12, .32, 'c:#9ad8ff')] },
          { name: 'tail', parent: 'body', pivot: [0, .25, -.35], list: [B(-.03, .08, -.62, .06, .34, .28, F), B(-.02, .2, -.4, .04, .1, .06, C)] },
          { name: 'finl', parent: 'body', pivot: [-.16, .27, 0], list: [B(-.64, .26, -.14, .48, .03, .32, F), B(-.6, .265, -.1, .3, .03, .02, 'c:#ffffff')] },
          { name: 'finr', parent: 'body', pivot: [.16, .27, 0], list: [B(.16, .26, -.14, .48, .03, .32, F), B(.3, .265, -.1, .3, .03, .02, 'c:#ffffff')] }
        ]
      };
    },
    // перевёрнутый крипер: голова внизу (лицо вверх ногами), ноги дрыгаются сверху
    creeper: () => {
      const G = 'c:#4caf50', D = 'c:#2e7d32', K = '#111111';
      const head = [B(-.25, 0, -.25, .5, .5, .5, 'c:#5cc04a'), B(-.18, .07, .25, .12, .12, .01, K), B(.06, .07, .25, .12, .12, .01, K), B(-.06, .2, .25, .12, .16, .01, K), B(-.12, .3, .25, .06, .14, .01, K), B(.06, .3, .25, .06, .14, .01, K), B(-.26, .12, -.1, .01, .12, .12, D), B(.25, .3, .05, .01, .1, .1, D), B(-.1, -.005, -.12, .16, .01, .16, D)];
      const torso = [B(-.25, .5, -.13, .5, .72, .26, G), B(-.26, .7, -.06, .01, .12, .1, D), B(.25, .9, -.02, .01, .1, .12, D), B(-.1, .82, .13, .14, .1, .01, D), B(.02, 1.04, -.14, .12, .1, .01, D)];
      const legs = [[-.25, .13], [.01, .13], [-.25, -.37], [.01, -.37]].map(([x, z]) => [B(x, 1.22, z, .24, .36, .24, G), B(x, 1.5, z, .24, .08, .24, D)]);
      return { H: 1.58, bones: [{ name: 'body', pivot: [0, .6, 0], list: head.concat(torso) }].concat(legs.map((l, i) => ({ name: 'leg' + i, parent: 'body', pivot: [l[0].x + .12, 1.22, l[0].z + .12], list: l }))) };
    }
  };
  // все бруски моба одним списком (для картинок и яйца)
  UD.flat = m => [].concat(...m.bones.map(b => b.list));
  // геометрия моба с костями (Bedrock: перед к −z)
  function mobGeo(key, m) {
    const at = DECO.atlas(), r2 = v => +v.toFixed(3);
    const bones = m.bones.map(b => Object.assign({ name: b.name, pivot: [r2(b.pivot[0] * 16), r2(b.pivot[1] * 16), r2(-b.pivot[2] * 16)], cubes: DECO.geo('t', b.list, at).bones[0].cubes }, b.parent ? { parent: b.parent } : {}));
    const file = { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.mchub_' + key, texture_width: at.n, texture_height: at.n, visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] }, bones }] };
    return { file, png: MC.canvasPNG(at.cv) };
  }
  const ANIM = {
    ud_cow: { leg0: ['math.sin(q.life_time * 220) * 26', 0, 0], leg1: ['-math.sin(q.life_time * 220) * 26', 0, 0], leg2: ['-math.sin(q.life_time * 220) * 26', 0, 0], leg3: ['math.sin(q.life_time * 220) * 26', 0, 0], head: ['math.sin(q.life_time * 90) * 7', 0, 0] },
    ud_flyfish: { finl: [0, 0, 'math.sin(q.life_time * 760) * 38'], finr: [0, 0, '-math.sin(q.life_time * 760) * 38'], tail: [0, 'math.sin(q.life_time * 520) * 22', 0], body: ['math.sin(q.life_time * 200) * 4', 0, 0] },
    ud_creeper: { leg0: ['math.sin(q.life_time * 400) * 34', 0, 0], leg1: ['-math.sin(q.life_time * 400) * 34', 0, 0], leg2: ['-math.sin(q.life_time * 400) * 34', 0, 0], leg3: ['math.sin(q.life_time * 400) * 34', 0, 0], body: [0, 0, 'math.sin(q.life_time * 160) * 6'] }
  };
  const flipCv = cv => { const c = MC.canvas(cv.width, cv.height), x = c.getContext('2d'); x.translate(0, cv.height); x.scale(1, -1); x.drawImage(cv, 0, 0); return c; };
  // яйца: корова и крипер — вверх ногами
  const LOOKS = {
    'mchub:ud_cow': [{ base: '#f4f4f4', spot: '#2a2a2a', eyes: '#111111', horns: '#e8dcc0', nose: '#f4a6b0' }, true],
    'mchub:ud_flyfish': [{ base: '#3a8eff', spot: '#ffd23a', bands: '#ffd23a', eyes: '#111111', fin: '#bfe8ff', finTop: '#9ad8ff' }, false],
    'mchub:ud_creeper': [{ base: '#4caf50', spot: '#2e7d32', eyes: '#111111', smile: '#111111' }, true]
  };
  for (const id in LOOKS) MC.eggs.LOOK[id] = LOOKS[id][0];
  UD.egg = id => { const cv = MC.eggs.draw(LOOKS[id][0]); return LOOKS[id][1] ? flipCv(cv) : cv; };
  const MOBDEF = {
    cow: { id: P + 'ud_cow', name: 'Потолочная корова', geo: 'model', model: () => UD.flat(MOB.cow()), size: [0.9, 1.3], health: 12, speed: 0.2, egg: ['#f4f4f4', '#2a2a2a'], loot: [['minecraft:beef', 1, 2], ['minecraft:leather', 0, 1]], recipe: [['minecraft:egg', 1], ['minecraft:leather', 1], ['minecraft:feather', 1]] },
    fish: { id: P + 'ud_flyfish', name: 'Летучая рыба', geo: 'model', model: () => UD.flat(MOB.fish()), size: [0.6, 0.5], health: 6, speed: 0.3, fly: true, egg: ['#3a8eff', '#ffd23a'], loot: [[P + 'ud_flyfish_food', 1, 1]], recipe: [['minecraft:egg', 1], ['minecraft:cod', 1], ['minecraft:feather', 1]] },
    creeper: { id: P + 'ud_creeper', name: 'Перевёрнутый крипер', geo: 'model', model: () => UD.flat(MOB.creeper()), size: [0.6, 1.6], health: 16, speed: 0.22, egg: ['#4caf50', '#2e7d32'], loot: [['minecraft:gunpowder', 0, 2], ['minecraft:feather', 0, 1]], recipe: [['minecraft:egg', 1], ['minecraft:gunpowder', 1], ['minecraft:feather', 1]] }
  };
  // моб из общего набора + свои кости, анимация, яйцо вверх ногами и свои правила
  function mobPartUD(k) {
    const m = MOBDEF[k], key = m.id.split(':')[1], p = AD.mobPart(m);
    const ef = 'entities/mchub_' + key + '.json', ent = JSON.parse(p.bp[ef]), C = ent['minecraft:entity'].components;
    if (k === 'cow') {
      // висит на потолке: без силы тяжести и без своей ходьбы — водит её скрипт
      for (const c of ['minecraft:navigation.walk', 'minecraft:behavior.random_stroll', 'minecraft:behavior.float', 'minecraft:movement.basic', 'minecraft:jump.static', 'minecraft:can_climb', 'minecraft:behavior.random_look_around', 'minecraft:behavior.look_at_player']) delete C[c];
      C['minecraft:physics'] = { has_gravity: false, has_collision: true };
      C['minecraft:pushable'] = { is_pushable: false, is_pushable_by_piston: true };
      C['minecraft:interact'] = { interactions: [{ on_interact: { filters: { all_of: [{ test: 'is_family', subject: 'other', value: 'player' }, { test: 'has_equipment', domain: 'hand', subject: 'other', value: 'bucket:0' }] } }, use_item: true, transform_to_item: P + 'ud_milk', play_sounds: 'milk', interact_text: 'action.interact.milk' }] };
      C['minecraft:experience_reward'] = { on_death: 'query.last_hit_by_player ? 2 : 0' };
    }
    if (k === 'fish') { C['minecraft:physics'] = { has_gravity: false, has_collision: true }; C['minecraft:experience_reward'] = { on_death: 'query.last_hit_by_player ? 2 : 0' }; }
    if (k === 'creeper') C['minecraft:experience_reward'] = { on_death: 'query.last_hit_by_player ? 3 : 0' };
    p.bp[ef] = J(ent);
    const g = mobGeo(key, MOB[k]());
    p.rp['models/entity/mchub_' + key + '.geo.json'] = J(g.file);
    p.rp['textures/entity/mchub/' + key + '.png'] = g.png;
    const bones = {}; for (const b in ANIM[key]) bones[b] = { rotation: ANIM[key][b] };
    p.rp['animations/mchub_' + key + '.animation.json'] = J({ format_version: '1.8.0', animations: { ['animation.mchub_' + key + '.move']: { loop: true, bones } } });
    p.rp['entity/mchub_' + key + '.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: m.id, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/' + key }, geometry: { default: 'geometry.mchub_' + key }, animations: { move: 'animation.mchub_' + key + '.move' }, scripts: { animate: ['move'] }, render_controllers: ['controller.render.default'], spawn_egg: { texture: 'mchub_egg_' + key } } } });
    p.rp['textures/items/mchub_egg_' + key + '.png'] = MC.canvasPNG(UD.egg(m.id));
    return p;
  }

  // ---------- блоки ----------
  const NAMES = { ud_portal: 'Перевёрнутый портал', ud_grass: 'Перевёрнутая трава', ud_cloud: 'Облако', ud_upfall: 'Вода вверх', ud_fruit: 'Ветка с перевёрнутым яблоком', ud_switch: 'Переключатель гравитации', ud_board: 'Доска заданий', ud_chest: 'Перевёрнутый сундук' };
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], flip = [], ATL = 'mchub_upside';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
    const tex = (n, cv) => { rp['textures/blocks/' + n + '.png'] = MC.canvasPNG(cv); terrain[n] = { textures: 'textures/blocks/' + n }; };
    const block = (k, comps, o) => {
      o = o || {}; const id = P + k, desc = Object.assign({ identifier: id, menu_category: { category: o.cat || 'construction' } }, o.desc || {});
      const B0 = { description: desc, components: Object.assign({ 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: o.blast || 4 } }, comps) };
      if (o.perms) B0.permutations = o.perms;
      bp['blocks/mchub_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'stone' }; lang.push('tile.' + id + '.name=' + NAMES[k]);
      bp['recipes/mchub_' + k + '.json'] = shapeless(id + '_recipe', o.rec, id, o.n);
    };
    const g3 = (k, model, max) => { descs.push(DECO.geo('mchub_' + k, DECO.fitModel(model, max || 1.8), at)); return 'geometry.mchub_' + k; };
    const FULL = { origin: [-8, 0, -8], size: [16, 16, 16] };
    // перевёрнутая трава: зелень снизу, земля сверху — под ней гравитация обратная
    tex('mchub_ud_grass_down', TEX.ud_grass_down()); tex('mchub_ud_grass_side', TEX.ud_grass_side()); tex('mchub_ud_dirt', TEX.ud_dirt());
    block('ud_grass', {
      'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:map_color': '#5ea83b',
      'minecraft:material_instances': { '*': { texture: 'mchub_ud_grass_side', render_method: 'opaque' }, up: { texture: 'mchub_ud_dirt', render_method: 'opaque' }, down: { texture: 'mchub_ud_grass_down', render_method: 'opaque' } }
    }, { cat: 'nature', hard: 0.7, sound: 'grass', rec: [['minecraft:grass_block', 1], ['minecraft:feather', 1]], n: 2 });
    // облако: мягкое и пружинит
    tex('mchub_ud_cloud', TEX.ud_cloud());
    block('ud_cloud', { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: 'mchub_ud_cloud', render_method: 'opaque' } }, 'minecraft:map_color': '#f4f6fc' }, { cat: 'nature', hard: 0.3, blast: 1, sound: 'cloth', rec: [['minecraft:white_wool', 2], ['minecraft:feather', 1], ['minecraft:sugar', 1]], n: 4 });
    // вода вверх: прозрачная, струйки бегут вверх, сквозь неё проходишь — и она поднимает
    const fr = 8, wc = MC.canvas(16, 16 * fr), wx = wc.getContext('2d'); for (let f = 0; f < fr; f++) wx.drawImage(TEX.ud_upfall(f), 0, f * 16);
    tex('mchub_ud_upfall', wc); flip.push({ flipbook_texture: 'textures/blocks/mchub_ud_upfall', atlas_tile: 'mchub_ud_upfall', ticks_per_frame: 3 });
    block('ud_upfall', {
      'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: 'mchub_ud_upfall', render_method: 'blend', ambient_occlusion: false } },
      'minecraft:collision_box': false, 'minecraft:selection_box': FULL, 'minecraft:light_emission': 6, 'minecraft:light_dampening': 0, 'minecraft:map_color': '#3a82e4'
    }, { cat: 'nature', hard: 0.2, blast: 1, sound: 'glass', rec: [['minecraft:glass', 1], ['minecraft:blue_dye', 1], ['minecraft:feather', 1]], n: 4 });
    // 3D-блоки
    block('ud_portal', {
      'minecraft:geometry': g3('ud_portal', MD.portal(), 1.86), 'minecraft:material_instances': mat, 'minecraft:light_emission': 11, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': FULL, 'minecraft:selection_box': FULL, 'minecraft:map_color': '#7cc6ff'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 3, blast: 30, sound: 'metal', rec: [['minecraft:obsidian', 4], ['minecraft:ender_pearl', 1], ['minecraft:feather', 2], ['minecraft:glowstone_dust', 1]] });
    block('ud_fruit', {
      'minecraft:geometry': g3('ud_fruit', MD.fruit()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-4, 6, -4], size: [8, 10, 8] }, 'minecraft:map_color': '#d8262b',
      'minecraft:loot': 'loot_tables/blocks/mchub_ud_fruit.json'
    }, { cat: 'nature', hard: 0.1, blast: 1, sound: 'grass', rec: [[P + 'ud_apple', 1], ['minecraft:stick', 1]] });
    bp['loot_tables/blocks/mchub_ud_fruit.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: P + 'ud_apple', weight: 1 }] }] });
    const gsu = g3('ud_switch', MD.switch(true)), gsd = g3('ud_switch_down', MD.switch(false));
    block('ud_switch', {
      'minecraft:geometry': gsu, 'minecraft:material_instances': mat, 'minecraft:light_emission': 8, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-7, 0, -7], size: [14, 15, 14] }, 'minecraft:selection_box': { origin: [-7, 0, -7], size: [14, 16, 14] }, 'minecraft:map_color': '#b46cff'
    }, { desc: { traits: TRAIT, states: { 'mchub:ud_up': [true, false] } }, perms: ROT.concat([{ condition: "!q.block_state('mchub:ud_up')", components: { 'minecraft:geometry': gsd } }]), hard: 1.5, sound: 'metal', rec: [['minecraft:iron_ingot', 3], ['minecraft:redstone', 2], ['minecraft:feather', 1], ['minecraft:amethyst_shard', 1]] });
    block('ud_board', {
      'minecraft:geometry': g3('ud_board', MD.board(), 1.7), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-8, 0, -2], size: [16, 16, 4] }, 'minecraft:selection_box': { origin: [-8, 0, -2], size: [16, 16, 4] }, 'minecraft:map_color': '#b07c40'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 1, sound: 'wood', rec: [['minecraft:oak_planks', 2], ['minecraft:stick', 2], ['minecraft:paper', 3]] });
    const gcf = g3('ud_chest', MD.chest(true)), gce = g3('ud_chest_open', MD.chest(false));
    block('ud_chest', {
      'minecraft:geometry': gcf, 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-7, 0, -7], size: [14, 15, 14] }, 'minecraft:selection_box': { origin: [-7, 0, -7], size: [14, 15, 14] }, 'minecraft:map_color': '#a8742e'
    }, { desc: { traits: TRAIT, states: { 'mchub:ud_full': [true, false] } }, perms: ROT.concat([{ condition: "!q.block_state('mchub:ud_full')", components: { 'minecraft:geometry': gce } }]), hard: 1.5, sound: 'wood', rec: [['minecraft:chest', 1], ['minecraft:feather', 1], ['minecraft:gold_ingot', 1]] });
    rp['models/blocks/mchub_upside.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'upside:blocks', bp, rp, terrain, blocks, lang, flip };
  }

  // ---------- предметы ----------
  const pix = (rows, pal, dy) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y + (dy || 0), 1, 1); } }); return c; };
  UD.icons = {
    // яблоко вверх ногами: хвостик и листик снизу
    ud_apple: () => pix(['....oooooo......', '...orrrrrro.....', '..orrrrrrrro....', '.orrrrrrrrrro...', '.orrrrrrrrrro...', '.orrrrrrrhhro...', '.orrrrrrrhhro...', '.orrrrrrrrrro...', '..orrrrrrrro....', '...orroorro.....', '....oo.so.......', '.......sgg......', '.......sggg.....', '........gg......'], { o: '#5a0e10', r: '#d8262b', h: '#ff9a9a', s: '#5a3a1e', g: '#4caf3a' }, 1),
    // ведро вверх дном, а молоко не выливается
    ud_milk: () => {
      const c = MC.canvas(16, 16), x = c.getContext('2d'), f = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w || 1, h || 1); };
      // ведро вверх дном: узкое дно сверху, широкое горлышко снизу, молоко внутри не выливается
      for (let y = 2; y <= 11; y++) { const hw = 3 + Math.floor((y - 2) * 0.45); f('#22242c', 8 - hw - 1, y, 2 * hw + 2, 1); f('#b8bcc8', 8 - hw, y, 2 * hw, 1); f('#e4e8f0', 8 - hw + 1, y, 1, 1); f('#868a96', 8 + hw - 2, y, 1, 1); }
      f('#22242c', 4, 1, 8, 1); f('#22242c', 2, 12, 12, 1); f('#f4f6ff', 3, 12, 10, 2); f('#ffffff', 4, 12, 4, 1); f('#22242c', 2, 13, 1, 1); f('#22242c', 13, 13, 1, 1); f('#22242c', 3, 14, 10, 1);
      f('#22242c', 5, 15, 6, 1); f('#22242c', 4, 14, 1, 1); f('#22242c', 11, 14, 1, 1); // ручка висит снизу
      f('#ffffff', 2, 3, 1, 2); f('#ffffff', 13, 5, 1, 2); f('#d8dcff', 13, 4, 1, 1); // капли летят вверх
      return c;
    },
    // антигравитационное перо: белое с фиолетовым свечением
    ud_feather: () => pix(['...........pp...', '..........pwwp..', '.........pwwwp..', '........pwwwlp..', '.......pwwwlwp..', '......pwwwlwp...', '.....pwwwlwp....', '....pwwwlwp.....', '...pwwwlwp......', '...pwwlwp.......', '..pwwlwp........', '..pwlpp.........', '.pll............', '.l..............', 'l...............'], { p: '#b46cff', w: '#ffffff', l: '#8a8a9a' }, 0),
    // летучая рыба: голубая, жёлтая полоса, крылья-плавники
    ud_flyfish_food: () => pix(['.......ff.......', '......fwwf......', '..oooofwwfooo...', '.obbbbbbbbbbbo..', 'obbbyyybbbbbekbo', 'obbbyyybbbbbbbbo', '.obbbbbbbbbbbo..', '..ooooffwfooo...', '.....fwwf.......', '......ff........'], { o: '#1a4aa8', b: '#3a8eff', y: '#ffd23a', f: '#9ad8ff', w: '#e2f2ff', e: '#ffffff', k: '#111111' }, 3)
  };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {}, lang = [];
    const item = (k, name, cat, comps, rec, n) => {
      const t = 'mchub_i_' + k; rp['textures/items/' + t + '.png'] = MC.canvasPNG(UD.icons[k]()); itex[t] = { textures: 'textures/items/' + t };
      bp['items/mchub_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': t, 'minecraft:display_name': { value: name } }, comps) } });
      bp['recipes/mchub_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + k + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: P + k, count: n || 1 } } });
    };
    item('ud_apple', 'Перевёрнутое яблоко', 'items', { 'minecraft:max_stack_size': 64, 'minecraft:food': { nutrition: 4, saturation_modifier: 0.6, can_always_eat: true }, 'minecraft:use_modifiers': { use_duration: 1.4, movement_modifier: 0.35 }, 'minecraft:use_animation': 'eat' }, [['minecraft:apple', 1], ['minecraft:feather', 1]]);
    item('ud_milk', 'Перевёрнутое молоко', 'items', { 'minecraft:max_stack_size': 1, 'minecraft:food': { nutrition: 1, saturation_modifier: 0.3, can_always_eat: true, using_converts_to: 'minecraft:bucket' }, 'minecraft:use_modifiers': { use_duration: 1.6, movement_modifier: 0.35 }, 'minecraft:use_animation': 'drink' }, [['minecraft:milk_bucket', 1], ['minecraft:feather', 1]]);
    item('ud_feather', 'Антигравитационное перо', 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:use_modifiers': { use_duration: 0.1 }, 'minecraft:glint': true }, [['minecraft:feather', 2], ['minecraft:glowstone_dust', 1], ['minecraft:amethyst_shard', 1]]);
    item('ud_flyfish_food', 'Летучая рыба', 'items', { 'minecraft:max_stack_size': 64, 'minecraft:food': { nutrition: 5, saturation_modifier: 0.6, can_always_eat: true }, 'minecraft:use_modifiers': { use_duration: 1.4, movement_modifier: 0.35 }, 'minecraft:use_animation': 'eat' }, [['minecraft:cod', 1], ['minecraft:feather', 1]]);
    return { id: 'upside:items', bp, rp, itex, lang };
  }

  // ================= скрипт перевёрнутого мира =================
  function UPSIDE_SCRIPT() {
    const P = 'mchub:', OW = 'minecraft:overworld';
    const X0 = 19872, Z0 = 19872, N = 16, CI = 8, CJ = 8; // 256×256 блоков высоко над облаками, далеко от дома
    const cX = X0 + CI * 16 + 8, cZ = Z0 + CJ * 16 + 8;
    const GR = P + 'ud_grass', CL = P + 'ud_cloud', UF = P + 'ud_upfall', COW = P + 'ud_cow', FISH = P + 'ud_flyfish', CRP = P + 'ud_creeper';
    const LEAD = sole('upside');
    const ow = () => safe(() => world.getDimension('overworld'));
    const inBox = (x, z, m) => x >= X0 - m && x < X0 + N * 16 + m && z >= Z0 - m && z < Z0 + N * 16 + m;
    const inUp = e => !!e && e.dimension.id === OW && inBox(e.location.x, e.location.z, 24) && e.location.y > 200;
    let SEED = null;
    const seed = () => { if (SEED === null) { let s = safe(() => world.getDynamicProperty('mchub_ud_seed')); if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('mchub_ud_seed', s)); } SEED = s; } return SEED; };
    const hash = (x, z, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul((k | 0) + 1, 2246822519) ^ seed(); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const putT = (d, x, y, z, id, st) => { const b = blockAt(d, x, y, z); if (!b) return false; try { if (st) b.setPermutation(BlockPermutation.resolve(id, st)); else b.setType(id); return true; } catch (e) { return false; } };
    const setState = (b, k, v) => { try { b.setPermutation(b.permutation.withState(k, v)); return true; } catch (e) { return false; } };
    const stateOf = (b, k, d) => safe(() => b.permutation.getState(k), d);
    const give = (p, id, n) => { try { const inv = p.getComponent('minecraft:inventory').container; const left = inv.addItem(new ItemStack(id, n || 1)); if (left) p.dimension.spawnItem(left, p.location); } catch (e) { } };
    const creative = p => safe(() => /creative/i.test(String(p.getGameMode())), false);
    const takeHeld = p => { try { const inv = p.getComponent('minecraft:inventory').container, s = p.selectedSlotIndex, it = inv.getItem(s); if (!it) return; if (it.amount > 1) { it.amount--; inv.setItem(s, it); } else inv.setItem(s, undefined); } catch (e) { } };
    const valid = e => !!e && safe(() => (typeof e.isValid === 'function' ? e.isValid() : e.isValid), false);
    const DIRS = ['north', 'south', 'east', 'west'];

    // ---------- острова (всё из seed — одинаково у всех) ----------
    const near1 = (ci, cj) => Math.abs(ci - CI) + Math.abs(cj - CJ) === 1;
    const okC = (ci, cj) => ci >= 0 && cj >= 0 && ci < N && cj < N;
    // нижний остров: трава сверху
    function low(ci, cj) {
      if (ci === CI && cj === CJ) return { x: cX, z: cZ, r: 7, top: 264, home: true };
      if (!okC(ci, cj) || (!near1(ci, cj) && hash(ci, cj, 10) > 0.58)) return null;
      return { x: X0 + ci * 16 + 6 + Math.floor(hash(ci, cj, 11) * 5), z: Z0 + cj * 16 + 6 + Math.floor(hash(ci, cj, 12) * 5), r: 3 + Math.floor(hash(ci, cj, 13) * 3), top: 263 + Math.floor(hash(ci, cj, 14) * 3) };
    }
    // перевёрнутый остров: трава снизу, сверху каменная макушка
    function up(ci, cj) {
      if (ci === CI && cj === CJ) return { x: cX + 1, z: cZ - 1, r: 6, bot: 290, h: 6, home: true };
      if (!okC(ci, cj) || hash(ci, cj, 20) > 0.5) return null;
      return { x: X0 + ci * 16 + 7 + Math.floor(hash(ci, cj, 21) * 3), z: Z0 + cj * 16 + 7 + Math.floor(hash(ci, cj, 22) * 3), r: 4 + Math.floor(hash(ci, cj, 23) * 3), bot: 288 + Math.floor(hash(ci, cj, 24) * 5), h: 5 + Math.floor(hash(ci, cj, 25) * 3) };
    }
    // где «Вода вверх» соединяет остров снизу с островом сверху
    const link = (L, U) => L && U ? (L.home ? { x: cX + 2, z: cZ - 2 } : { x: Math.round((L.x + U.x) / 2), z: Math.round((L.z + U.z) / 2) }) : null;
    // форма острова: восьмиугольник из трёх прямоугольников
    const OCT = r => { const b = Math.round(r * 0.72), c = Math.round(r * 0.42), o = [[r, c], [b, b], [c, r]]; return o.filter((q, i) => o.findIndex(w => w[0] === q[0] && w[1] === q[1]) === i); };
    const inOct = (dx, dz, r) => OCT(r).some(([a, b]) => Math.abs(dx) <= a && Math.abs(dz) <= b);
    const shape = (d, x, z, r, y0, y1, id) => { for (const [a, b] of OCT(r)) run(d, 'fill ' + (x - a) + ' ' + y0 + ' ' + (z - b) + ' ' + (x + a) + ' ' + y1 + ' ' + (z + b) + ' ' + id); };
    const LEAVES = 'minecraft:oak_leaves ["persistent_bit"=true]';
    const chunkOf = (x, z) => [Math.floor((x - X0) / 16), Math.floor((z - Z0) / 16)];
    // мостики из облаков к соседям справа и снизу
    function bridges(ci, cj) {
      const A = low(ci, cj), out = []; if (!A) return out;
      for (const [a, b, k] of [[1, 0, 31], [0, 1, 32]]) {
        const Bn = low(ci + a, cj + b); if (!Bn || Math.abs(Bn.top - A.top) > 1) continue;
        if (!(A.home || Bn.home) && hash(ci, cj, k) > 0.6) continue;
        out.push([A, Bn]);
      }
      return out;
    }
    // место, куда опустить игрока на острове (не в воду и не в струю)
    function spotOn(L, ci, cj) {
      if (L.home) return { x: cX - 1 + 0.5, y: L.top + 1, z: cZ + 1 + 0.5 };
      const s = link(L, up(ci, cj));
      if (s && Math.abs(s.x - L.x) <= 1 && Math.abs(s.z - L.z) <= 1) return { x: L.x - 2 * Math.sign(s.x - L.x || 1) + 0.5, y: L.top + 1, z: L.z - 2 * Math.sign(s.z - L.z || 1) + 0.5 };
      return { x: L.x + 0.5, y: L.top + 1, z: L.z + 0.5 };
    }
    const HOME = () => spotOn(low(CI, CJ), CI, CJ);

    function buildLow(d, L, U, ci, cj) {
      const { x, z, r, top } = L, rn = k => hash(ci, cj, 200 + k);
      shape(d, x, z, r, top, top, 'minecraft:grass_block');
      shape(d, x, z, r, top - 2, top - 1, 'minecraft:dirt');
      for (let k = 1; r - k >= 0; k++) shape(d, x, z, r - k, top - 2 - k, top - 2 - k, 'minecraft:stone');
      if (r >= 4) { putT(d, x + 1, top - 4, z, rn(1) < 0.5 ? 'minecraft:iron_ore' : 'minecraft:coal_ore'); putT(d, x - 1, top - 3, z + 1, 'minecraft:coal_ore'); }
      putT(d, x, top - 3 - r, z, 'minecraft:hanging_roots');
      const s = link(L, U);
      if (s) {
        const pond = Math.abs(s.x - x) <= r - 3 && Math.abs(s.z - z) <= r - 3;
        if (pond) run(d, 'fill ' + (s.x - 1) + ' ' + top + ' ' + (s.z - 1) + ' ' + (s.x + 1) + ' ' + top + ' ' + (s.z + 1) + ' water');
        run(d, 'fill ' + s.x + ' ' + (top + 1) + ' ' + s.z + ' ' + s.x + ' ' + (U.bot - 1) + ' ' + s.z + ' ' + P + 'ud_upfall');
      }
      // цветы и трава
      const FL = ['minecraft:short_grass', 'minecraft:poppy', 'minecraft:dandelion', 'minecraft:short_grass', 'minecraft:cornflower', 'minecraft:oxeye_daisy'];
      for (let n = 0; n < r + 1; n++) {
        const dx = Math.floor(rn(10 + n) * (2 * r + 1)) - r, dz = Math.floor(rn(30 + n) * (2 * r + 1)) - r;
        if (!inOct(dx, dz, r) || (s && Math.abs(x + dx - s.x) <= 1 && Math.abs(z + dz - s.z) <= 1) || (L.home && Math.abs(dx) <= 5 && Math.abs(dz) <= 5)) continue;
        putT(d, x + dx, top + 1, z + dz, FL[Math.floor(rn(50 + n) * FL.length)]);
      }
      if (L.home) {
        putT(d, x - 4, top + 1, z, P + 'ud_portal', { 'minecraft:cardinal_direction': 'east' });
        putT(d, x - 4, top + 1, z + 3, P + 'ud_board', { 'minecraft:cardinal_direction': 'east' });
        putT(d, x + 3, top + 1, z + 4, P + 'ud_chest', { 'mchub:ud_full': true, 'minecraft:cardinal_direction': 'north' });
        putT(d, x + 4, top + 1, z + 1, P + 'ud_switch', { 'mchub:ud_up': true, 'minecraft:cardinal_direction': 'west' });
        for (const [a, b] of [[-6, -2], [-6, 2], [5, 5], [-3, -6]]) putT(d, x + a, top + 1, z + b, 'minecraft:lantern');
      } else if (rn(70) < 0.16) {
        const dx = r >= 4 ? -2 : -1; if (!(s && Math.abs(x + dx - s.x) <= 1 && Math.abs(z - s.z) <= 1)) putT(d, x + dx, top + 1, z, P + 'ud_chest', { 'mchub:ud_full': true, 'minecraft:cardinal_direction': DIRS[Math.floor(rn(71) * 4)] });
      }
    }
    function buildUp(d, U, L, ci, cj) {
      const { x, z, r, bot, h } = U, top = bot + h, rn = k => hash(ci, cj, 400 + k);
      shape(d, x, z, r, bot, bot, P + 'ud_grass');
      shape(d, x, z, r, bot + 1, bot + 2, 'minecraft:dirt');
      for (let y = bot + 3; y <= top; y++) shape(d, x, z, Math.max(1, r - (y - bot - 2)), y, y, 'minecraft:stone');
      const tr = Math.max(1, r - (h - 2));
      if (U.home || rn(1) < 0.55) putT(d, x, top + 1, z, P + 'ud_chest', { 'mchub:ud_full': true, 'minecraft:cardinal_direction': DIRS[Math.floor(rn(2) * 4)] });
      if (tr >= 2 && rn(3) < 0.5) putT(d, x + 1, top + 1, z - 1, 'minecraft:short_grass');
      // деревья растут вниз: ствол вниз от травы, крона внизу, на ней висят перевёрнутые яблоки
      const s = link(L, U), trees = [], nT = U.home ? 2 : 1 + (rn(5) < 0.45 ? 1 : 0);
      for (let t = 0, tries = 0; t < nT && tries < 12; tries++) {
        const tx = x + Math.floor(rn(10 + tries) * (2 * r - 3)) - (r - 2), tz = z + Math.floor(rn(30 + tries) * (2 * r - 3)) - (r - 2);
        if (!inOct(tx - x, tz - z, r - 1)) continue;
        if (s && Math.hypot(tx - s.x, tz - s.z) < 3.5) continue;
        if (trees.some(q => Math.hypot(q[0] - tx, q[1] - tz) < 4.5)) continue;
        trees.push([tx, tz]); t++;
        const Lg = 3 + Math.floor(rn(50 + t) * 3), e = bot - Lg; // e — нижний блок ствола
        run(d, 'fill ' + tx + ' ' + e + ' ' + tz + ' ' + tx + ' ' + (bot - 1) + ' ' + tz + ' oak_log');
        run(d, 'fill ' + (tx - 2) + ' ' + (e - 1) + ' ' + (tz - 2) + ' ' + (tx + 2) + ' ' + e + ' ' + (tz + 2) + ' ' + LEAVES + ' replace air');
        run(d, 'fill ' + (tx - 1) + ' ' + (e - 2) + ' ' + (tz - 1) + ' ' + (tx + 1) + ' ' + (e - 2) + ' ' + (tz + 1) + ' ' + LEAVES + ' replace air');
        run(d, 'fill ' + (tx - 1) + ' ' + (e + 1) + ' ' + (tz - 1) + ' ' + (tx + 1) + ' ' + (e + 1) + ' ' + (tz + 1) + ' ' + LEAVES + ' replace air');
        for (const [a, b, k] of [[-1, 0, 60], [1, 1, 61], [0, -1, 62], [1, -1, 63]]) if (rn(k + t * 5) < 0.6) putT(d, tx + a, e - 3, tz + b, P + 'ud_fruit');
      }
      return trees;
    }
    function genChunk(d, ci, cj) {
      const x0 = X0 + ci * 16, z0 = Z0 + cj * 16, Y = 270;
      if (!blockAt(d, x0, Y, z0) || !blockAt(d, x0 + 15, Y, z0 + 15) || !blockAt(d, x0 + 15, Y, z0) || !blockAt(d, x0, Y, z0 + 15)) return false;
      const br = bridges(ci, cj);
      for (const [, Bn] of br) if (!blockAt(d, Bn.x, Bn.top, Bn.z)) return false; // сосед ещё не загружен — построим позже
      const L = low(ci, cj), U = up(ci, cj), rn = k => hash(ci, cj, 600 + k);
      if (L) buildLow(d, L, U, ci, cj);
      let trees = [];
      if (U) trees = buildUp(d, U, L, ci, cj);
      // облачные мостики: ровные, шириной 2
      for (const [A, Bn] of br) {
        const dx = Bn.x - A.x, dz = Bn.z - A.z, len = Math.hypot(dx, dz), seen = new Set(), y = A.top;
        for (let t = A.r - 0.5; t <= len - Bn.r + 0.5; t += 0.5) {
          const px = Math.round(A.x + dx * t / len), pz = Math.round(A.z + dz * t / len);
          for (const [ox, oz] of [[0, 0], Math.abs(dx) > Math.abs(dz) ? [0, 1] : [1, 0]]) {
            const k = (px + ox) + ',' + (pz + oz); if (seen.has(k)) continue; seen.add(k);
            const b = blockAt(d, px + ox, y, pz + oz); if (b && isAir(b)) putT(d, px + ox, y, pz + oz, P + 'ud_cloud');
          }
        }
      }
      // облачка-ступеньки в пустых местах
      if (!L) for (let n = 0; n < 1 + (rn(1) < 0.5 ? 1 : 0); n++) {
        const cx = x0 + 3 + Math.floor(rn(2 + n) * 10), cz = z0 + 3 + Math.floor(rn(5 + n) * 10), y = 257 + Math.floor(rn(8 + n) * 10), w = 1 + Math.floor(rn(11 + n) * 2), dd = 1 + Math.floor(rn(14 + n) * 2);
        run(d, 'fill ' + (cx - w) + ' ' + y + ' ' + (cz - dd) + ' ' + (cx + w) + ' ' + y + ' ' + (cz + dd) + ' ' + P + 'ud_cloud replace air');
        run(d, 'fill ' + (cx - w + 1) + ' ' + (y + 1) + ' ' + cz + ' ' + cx + ' ' + (y + 1) + ' ' + cz + ' ' + P + 'ud_cloud replace air');
      }
      // жители: корова на потолке, крипер на острове, рыба в воздухе
      if (U && (U.home || rn(20) < 0.45)) spawnCow(d, U, trees);
      if (L && !L.home && rn(21) < 0.16) safe(() => d.spawnEntity(CRP, { x: L.x + 0.5, y: L.top + 1, z: L.z + 0.5 + (L.r >= 4 ? 2 : 1) }));
      if (rn(22) < 0.2) safe(() => d.spawnEntity(FISH, { x: x0 + 8.5, y: 272 + Math.floor(rn(23) * 10), z: z0 + 8.5 }));
      return true;
    }
    function spawnCow(d, U, trees) {
      for (const [a, b] of [[U.r - 2, 0], [0, U.r - 2], [-(U.r - 2), 0], [0, -(U.r - 2)], [1, 1]]) {
        const x = U.x + a, z = U.z + b;
        if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 3)) continue;
        if (!isAir(blockAt(d, x, U.bot - 1, z)) || !isAir(blockAt(d, x, U.bot - 2, z))) continue;
        return safe(() => d.spawnEntity(COW, { x: x + 0.5, y: U.bot - 1.32, z: z + 0.5 }));
      }
    }
    let DONE = null, DIRTY = false;
    const done = () => { if (DONE === null) { const s = safe(() => world.getDynamicProperty('mchub_ud_done')); DONE = typeof s === 'string' && s.length === N * N ? s.split('') : new Array(N * N).fill('0'); } return DONE; };
    const FAIL = new Map();
    system.runInterval(() => { if (!LEAD()) return;
      const ps = players().filter(inUp); if (!ps.length) return;
      const d = ow(); if (!d) return;
      const D = done();
      for (const p of ps) {
        const [ci0, cj0] = chunkOf(p.location.x, p.location.z);
        let best = null, bd = 1e9;
        for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
          const ci = ci0 + a, cj = cj0 + b; if (!okC(ci, cj)) continue;
          const k = ci * N + cj; if (D[k] === '1') continue; const f = FAIL.get(k); if (f !== undefined && T - f < 40) continue;
          const dd = a * a + b * b; if (dd < bd) { bd = dd; best = [ci, cj, k]; }
        }
        if (best) { if (genChunk(d, best[0], best[1])) { D[best[2]] = '1'; DIRTY = true; } else FAIL.set(best[2], T); return; }
      }
    }, 3);
    system.runInterval(() => { if (!LEAD()) return; if (DIRTY) { DIRTY = false; safe(() => world.setDynamicProperty('mchub_ud_done', done().join(''))); } }, 100);

    // ---------- задания ----------
    const Q = [
      { k: 'apple', n: 5, t: 'Сорви 5 перевёрнутых яблок — они висят на деревьях, которые растут вниз', r: [['minecraft:emerald', 3]] },
      { k: 'upfall', n: 1, t: 'Встань в «Воду вверх» — она поднимет тебя к перевёрнутому острову', r: [[P + 'ud_feather', 1], ['minecraft:emerald', 2]] },
      { k: 'ceiling', n: 1, t: 'Походи по потолку: под перевёрнутой травой гравитация тянет вверх', r: [['minecraft:emerald', 3]] },
      { k: 'bounce', n: 5, t: 'Подпрыгни на облаке 5 раз', r: [['minecraft:emerald', 4], [P + 'ud_cloud', 4]] },
      { k: 'milk', n: 1, t: 'Подои потолочную корову: нажми на неё с ведром', r: [['minecraft:diamond', 1]] },
      { k: 'fish', n: 1, t: 'Поймай летучую рыбу', r: [['minecraft:emerald', 5]] },
      { k: 'chest', n: 2, t: 'Открой 2 перевёрнутых сундука — они стоят на макушках перевёрнутых островов', r: [['minecraft:diamond', 2], ['minecraft:golden_apple', 1]] }
    ];
    const RU = { 'minecraft:emerald': ['изумруд', 'изумруды'], 'minecraft:diamond': ['алмаз', 'алмазы'], 'minecraft:golden_apple': ['золотое яблоко', 'золотые яблоки'], [P + 'ud_feather']: ['антигравитационное перо', 'перья'], [P + 'ud_cloud']: ['облако', 'облака'] };
    const qGet = p => { try { const q = JSON.parse(p.getDynamicProperty('mchub_ud_q') || 'null'); if (q && typeof q.i === 'number') return q; } catch (e) { } return { i: 0, n: 0 }; };
    const qSet = (p, q) => safe(() => p.setDynamicProperty('mchub_ud_q', JSON.stringify(q)));
    function showQuest(p, chat) {
      const q = qGet(p);
      if (q.i >= Q.length) { const s = '§6Все задания Перевёрнутого мира выполнены! Ты настоящий герой вверх ногами.'; if (chat) say(p, s); else bar(p, s); return; }
      const c = Q[q.i], s = '§eЗадание ' + (q.i + 1) + ' из ' + Q.length + ': §f' + c.t + (c.n > 1 ? ' §7(' + q.n + '/' + c.n + ')' : '');
      if (chat) say(p, s); else bar(p, s);
    }
    function quest(p, k, a) {
      const q = qGet(p); if (q.i >= Q.length) return; const c = Q[q.i]; if (c.k !== k) return;
      q.n = Math.min(c.n, q.n + (a || 1));
      if (q.n < c.n) { qSet(p, q); bar(p, '§eЗадание ' + (q.i + 1) + '/' + Q.length + ': §f' + q.n + ' из ' + c.n); return; }
      for (const [id, n] of c.r) give(p, id, n);
      q.i++; q.n = 0; qSet(p, q);
      snd(p, 'random.levelup', 1.2);
      say(p, '§aЗадание выполнено! §7Награда: ' + c.r.map(([id, n]) => (RU[id] ? RU[id][n > 1 ? 1 : 0] : id) + (n > 1 ? ' ×' + n : '')).join(', '));
      if (q.i >= Q.length) system.runTimeout(() => { safe(() => p.onScreenDisplay.setTitle('§6Герой вверх ногами!')); showQuest(p, true); snd(p, 'random.totem', 1); }, 40);
      else system.runTimeout(() => showQuest(p, true), 50);
    }

    // ---------- вход и выход ----------
    const GO = new Set(), PEND = new Map(), IN = new Set();
    function enterUp(p) {
      if (GO.has(p.id) || PEND.has(p.id)) return; GO.add(p.id);
      const L = p.location; safe(() => p.setDynamicProperty('mchub_ud_ret', JSON.stringify({ d: p.dimension.id, x: L.x, y: L.y, z: L.z })));
      run(p.dimension, 'camera "' + p.name + '" fade time 0.5 1.4 1.0 color 150 205 255');
      snd(p, 'mob.endermen.portal', 1.4); bar(p, '§bМир переворачивается…');
      system.runTimeout(() => {
        GO.delete(p.id); const d = ow(); if (!d) return; const h = HOME();
        fx(p, 'resistance', 300, 4); fx(p, 'slow_falling', 300, 0);
        try { p.teleport({ x: h.x, y: h.y + 0.2, z: h.z }, { dimension: d }); PEND.set(p.id, { t: 0 }); IN.add(p.id); } catch (e) { say(p, '§cНе получилось. Попробуй ещё раз.'); }
      }, 30);
    }
    function leaveUp(p, how) {
      if (GO.has(p.id)) return; GO.add(p.id); PEND.delete(p.id);
      run(p.dimension, 'camera "' + p.name + '" fade time 0.5 1.0 0.8 color 255 255 255');
      snd(p, 'mob.endermen.portal', 0.8); bar(p, '§bМир переворачивается обратно…');
      system.runTimeout(() => {
        let q = null; try { q = JSON.parse(p.getDynamicProperty('mchub_ud_ret') || 'null'); } catch (e) { }
        if (!q) { const s = safe(() => world.getDefaultSpawnLocation(), { x: 0, y: 100, z: 0 }); q = { d: OW, x: s.x + 0.5, y: s.y > 300 ? 100 : s.y + 1, z: s.z + 0.5 }; fx(p, 'slow_falling', 300, 0); }
        fx(p, 'resistance', 100, 4); unfx(p, 'levitation');
        try { p.teleport({ x: q.x, y: q.y + 0.2, z: q.z }, { dimension: world.getDimension(q.d) }); } catch (e) { }
        GO.delete(p.id); IN.delete(p.id); ZONE.delete(p.id);
        if (how !== 'fail') system.runTimeout(() => { snd(p, 'random.levelup', 1); say(p, '§bТы вернулся из Перевёрнутого мира. Портал отнесёт тебя обратно, когда захочешь.'); }, 20);
      }, 25);
    }
    // пока остров с порталом строится — держим на месте; потом приветствие
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        const q = PEND.get(p.id); if (!q) continue; q.t += 5; const h = HOME();
        if (done()[CI * N + CJ] === '1' && q.t >= 10) {
          safe(() => p.teleport({ x: h.x, y: h.y + 0.05, z: h.z }, { dimension: ow() })); unfx(p, 'slow_falling'); PEND.delete(p.id);
          snd(p, 'random.levelup', 0.7);
          say(p, '§bТы в Перевёрнутом мире! Острова висят над облаками, деревья растут вниз, а вода течёт вверх. Встань в «Воду вверх» — она поднимет тебя к перевёрнутому острову, там можно ходить по потолку. Облака пружинят. Задания — на доске у портала.');
          if (!safe(() => p.getDynamicProperty('mchub_ud_seen'), false)) { safe(() => p.setDynamicProperty('mchub_ud_seen', true)); give(p, P + 'ud_feather', 1); give(p, P + 'ud_apple', 2); say(p, '§7В кармане нашлись антигравитационное перо и 2 перевёрнутых яблока. Перо: возьми в руку и нажми «использовать» — подбросит вверх.'); }
          system.runTimeout(() => showQuest(p, true), 60);
          continue;
        }
        if (q.t > 600) { PEND.delete(p.id); say(p, '§cОстрова не успели построиться. Возвращаю домой.'); leaveUp(p, 'fail'); continue; }
        if (p.location.y < h.y - 3) { safe(() => p.teleport({ x: h.x, y: h.y + 0.2, z: h.z })); fx(p, 'slow_falling', 100, 0); }
      }
    }, 5);

    // ---------- гравитация: вода вверх, потолок, облака ----------
    const ZONE = new Map(), DROP = new Map(), UPF = new Set(), VY = new Map(), FALL = new Map(), BNC = new Map(), HINT = new Map();
    function flipGrav(p, t) { fx(p, 'levitation', t, 1); fx(p, 'slow_falling', t + 160, 0); }
    function bounce(p, s) {
      try { p.applyKnockback(0, 0, 0, s); } catch (e) { try { p.applyKnockback({ x: 0, z: 0 }, s); } catch (e2) { fx(p, 'levitation', 6, Math.round(s * 8)); } }
    }
    function gravity(p, d, L) {
      let dist = -1; const hy = Math.floor(L.y + 1.85);
      for (let k = 0; k < 12; k++) { const b = blockAt(d, L.x, hy + k, L.z); if (!b) break; if (isAir(b)) continue; if (b.typeId === GR) dist = k; break; }
      if (ZONE.has(p.id) && p.isSneaking) { // присел — отпускаешь потолок: секунду падаешь, потом плавно
        ZONE.delete(p.id); DROP.set(p.id, T + 50); unfx(p, 'levitation'); bar(p, '§7Ты отпустил потолок!');
        system.runTimeout(() => fx(p, 'slow_falling', 160, 0), 20); return;
      }
      const dr = DROP.get(p.id);
      if (dist >= 0 && !p.isSneaking && !(dr !== undefined && T < dr)) {
        fx(p, 'levitation', 12, dist > 4 ? 2 : dist > 0 ? 1 : 0); unfx(p, 'slow_falling');
        if (!ZONE.has(p.id)) { ZONE.set(p.id, 0); const hn = HINT.get(p.id); if (hn === undefined || T - hn > 600) { HINT.set(p.id, T); bar(p, '§dГравитация перевернулась — ты падаешь вверх! Присядь, чтобы отпустить потолок.'); } }
        if (dist === 0) { const t = ZONE.get(p.id) + 4; ZONE.set(p.id, t); if (t === 8) bar(p, '§dТы ходишь по потолку вверх ногами!'); if (t === 60) quest(p, 'ceiling', 1); }
      } else if (ZONE.has(p.id)) { ZONE.delete(p.id); unfx(p, 'levitation'); fx(p, 'slow_falling', 80, 0); }
    }
    function clouds(p, d, L) {
      const v = safe(() => p.getVelocity(), { x: 0, y: 0, z: 0 }), last = VY.has(p.id) ? VY.get(p.id) : 0; VY.set(p.id, v.y);
      if (v.y < -0.55) { // быстро падает на облако — облако смягчит
        for (let k = 1; k <= 4; k++) { const b = blockAt(d, L.x, L.y - k, L.z); if (!b) break; if (isAir(b)) continue; if (b.typeId === CL) { fx(p, 'resistance', 12, 4); FALL.set(p.id, T); } break; }
      }
      const below = blockAt(d, L.x, L.y - 0.3, L.z);
      if (!below || below.typeId !== CL || !p.isOnGround) return;
      const lb = BNC.get(p.id); if (lb !== undefined && T - lb < 8) return;
      const fl = FALL.get(p.id), hard = fl !== undefined && T - fl < 30;
      if (last >= -0.22 && !hard) return;
      BNC.set(p.id, T); FALL.delete(p.id);
      bounce(p, hard || last < -0.6 ? 1.1 : 0.8);
      for (let n = 0; n < 6; n++) ptc(d, 'minecraft:white_smoke_particle', { x: L.x + (Math.random() - 0.5), y: L.y + 0.1, z: L.z + (Math.random() - 0.5) });
      snd(p, 'mob.slime.big', 1.3); quest(p, 'bounce', 1);
    }
    // упал с островов — облака подбрасывают обратно; край неба — назад
    function landing(x, z) {
      const [ci0, cj0] = chunkOf(x, z), D = done(); let best = null, bd = 1e9;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const ci = ci0 + a, cj = cj0 + b; if (!okC(ci, cj) || D[ci * N + cj] !== '1') continue; const L = low(ci, cj); if (!L) continue; const dd = Math.hypot(L.x - x, L.z - z); if (dd < bd) { bd = dd; best = spotOn(L, ci, cj); } }
      return best || HOME();
    }
    function rescue(p, L) {
      if (L.y < 238 && L.y > 120) { const s = landing(L.x, L.z); fx(p, 'slow_falling', 100, 0); fx(p, 'resistance', 60, 4); safe(() => p.teleport({ x: s.x, y: s.y + 0.2, z: s.z })); snd(p, 'mob.slime.big', 0.8); bar(p, '§bОблака подбросили тебя обратно к островам!'); return; }
      const m = 6, nx = Math.max(X0 - m + 2, Math.min(X0 + N * 16 + m - 2, L.x)), nz = Math.max(Z0 - m + 2, Math.min(Z0 + N * 16 + m - 2, L.z));
      if (nx !== L.x || nz !== L.z) { safe(() => p.teleport({ x: nx, y: L.y, z: nz })); fx(p, 'slow_falling', 60, 0); bar(p, '§7Дальше только пустое небо. Возвращайся к островам.'); }
    }
    let K2 = 0;
    system.runInterval(() => { if (!LEAD()) return; K2++;
      for (const p of players()) {
        if (GO.has(p.id) || PEND.has(p.id)) continue;
        const d = p.dimension, L = p.location;
        // вода вверх
        const f = blockAt(d, L.x, L.y + 0.2, L.z), hb = blockAt(d, L.x, L.y + 1.4, L.z);
        const inUf = (!!f && f.typeId === UF) || (!!hb && hb.typeId === UF);
        if (inUf) {
          fx(p, 'levitation', 8, 5); unfx(p, 'slow_falling');
          if (!UPF.has(p.id)) { UPF.add(p.id); snd(p, 'bubble.upinside', 1); bar(p, '§bВода вверх поднимает тебя!'); quest(p, 'upfall', 1); }
          if (K2 % 2 === 0) ptc(d, 'minecraft:water_splash_particle', { x: L.x, y: L.y + 0.4, z: L.z });
        } else if (UPF.has(p.id)) { UPF.delete(p.id); if (!ZONE.has(p.id)) fx(p, 'slow_falling', 60, 0); }
        if (K2 % 2 === 0 && !inUf) gravity(p, d, L);
        clouds(p, d, L);
        if (d.id === OW && inBox(L.x, L.z, 96)) { if (L.y > 245 && inBox(L.x, L.z, 8)) IN.add(p.id); if (K2 % 5 === 0 && IN.has(p.id)) rescue(p, L); }
        else if (K2 % 50 === 0 && IN.has(p.id) && !inBox(L.x, L.z, 200)) IN.delete(p.id);
      }
    }, 2);

    // ---------- нажатия на блоки ----------
    const LOOT = [['minecraft:emerald', 1, 3, 0.8, 'Изумруды'], [P + 'ud_apple', 1, 3, 0.6, 'Перевёрнутые яблоки'], ['minecraft:feather', 2, 4, 0.5, 'Перья'], [P + 'ud_cloud', 2, 4, 0.3, 'Облака'], [P + 'ud_feather', 1, 1, 0.12, 'Антигравитационное перо'], ['minecraft:diamond', 1, 1, 0.15, 'Алмаз'], ['minecraft:golden_apple', 1, 1, 0.1, 'Золотое яблоко']];
    function openChest(p, b) {
      if (!stateOf(b, 'mchub:ud_full', false)) { bar(p, '§7Сундук пустой.'); snd(p, 'random.chestclosed', 1.3); return; }
      setState(b, 'mchub:ud_full', false); const got = [];
      for (const [id, a, c, ch, nm] of LOOT) if (Math.random() < ch) { const n = a + Math.floor(Math.random() * (c - a + 1)); give(p, id, n); got.push(nm + (n > 1 ? ' ×' + n : '')); }
      if (!got.length) { give(p, 'minecraft:emerald', 1); got.push('Изумруд'); }
      snd(p, 'random.chestopen', 0.8); bar(p, '§aВ перевёрнутом сундуке: ' + got.join(', '));
      quest(p, 'chest', 1);
    }
    const SWC = new Map();
    function flipAround(p, b) {
      const k = b.location.x + ',' + b.location.y + ',' + b.location.z, t = SWC.get(k);
      if (t !== undefined && T - t < 100) { bar(p, '§7Переключатель заряжается…'); return; }
      SWC.set(k, T); if (SWC.size > 100) SWC.clear();
      setState(b, 'mchub:ud_up', !stateOf(b, 'mchub:ud_up', true));
      const d = b.dimension, C = { x: b.location.x + 0.5, y: b.location.y + 0.5, z: b.location.z + 0.5 };
      for (const e of safe(() => d.getEntities({ location: C, maxDistance: 6 }), [])) {
        if (e.typeId === 'minecraft:player') { flipGrav(e, 100); bar(e, '§dГравитация перевернулась! Ты падаешь вверх…'); continue; }
        if (/item|xp_orb|arrow|painting|ud_cow|minecart|boat|leash/.test(e.typeId)) continue;
        fx(e, 'levitation', 60, 1); fx(e, 'slow_falling', 160, 0);
      }
      for (let n = 0; n < 12; n++) ptc(d, 'minecraft:portal_reverse_particle', { x: C.x + (Math.random() - 0.5) * 4, y: C.y, z: C.z + (Math.random() - 0.5) * 4 });
      snd(p, 'beacon.activate', 1.4);
    }
    function pickFruit(p, b) { safe(() => b.setType('minecraft:air')); give(p, P + 'ud_apple', 1); snd(p, 'random.pop', 1.1); quest(p, 'apple', 1); }
    onUse((p, b) => {
      if (!LEAD()) return;
      const id = b.typeId; if (!/^mchub:ud_/.test(id)) return;
      if (id === P + 'ud_portal') { if (p.isSneaking) return; if (inUp(p)) leaveUp(p, 'portal'); else enterUp(p); return; }
      if (id === P + 'ud_fruit') { pickFruit(p, b); return; }
      if (id === P + 'ud_chest') { openChest(p, b); return; }
      if (id === P + 'ud_board') { snd(p, 'item.book.page_turn'); showQuest(p, true); return; }
      if (id === P + 'ud_switch') { if (p.isSneaking) return; flipAround(p, b); }
    });
    try { world.afterEvents.playerBreakBlock.subscribe(ev => { if (!LEAD()) return; const t = safe(() => ev.brokenBlockPermutation.type.id, ''); if (t === P + 'ud_fruit' && ev.player) quest(ev.player, 'apple', 1); }); } catch (e) { }
    try { world.afterEvents.playerPlaceBlock.subscribe(ev => { if (!LEAD()) return; const b = ev.block; if (b && b.typeId === P + 'ud_portal' && !inUp(ev.player)) bar(ev.player, '§bНажми на портал — попадёшь в Перевёрнутый мир!'); }); } catch (e) { }

    // ---------- предметы ----------
    const FCD = new Map();
    try {
      world.afterEvents.itemUse.subscribe(ev => {
        if (!LEAD()) return; const p = ev.source, it = ev.itemStack; if (!p || !it || it.typeId !== P + 'ud_feather') return;
        const t = FCD.get(p.id); if (t !== undefined && T - t < 40) { bar(p, '§7Перо ещё заряжается…'); return; }
        FCD.set(p.id, T); fx(p, 'levitation', 20, 7); fx(p, 'slow_falling', 220, 0);
        for (let n = 0; n < 8; n++) ptc(p.dimension, 'minecraft:white_smoke_particle', { x: p.location.x + (Math.random() - 0.5), y: p.location.y + 0.2, z: p.location.z + (Math.random() - 0.5) });
        snd(p, 'mob.enderdragon.flap', 1.5); bar(p, '§dПеро подбросило тебя вверх! Теперь медленно опускаешься.');
      });
    } catch (e) { }
    try {
      world.afterEvents.itemCompleteUse.subscribe(ev => {
        if (!LEAD()) return; const p = ev.source, it = ev.itemStack; if (!p || !it) return;
        if (it.typeId === P + 'ud_apple') { flipGrav(p, 50); bar(p, '§dПеревёрнутое яблоко! Тебя тянет вверх…'); }
        else if (it.typeId === P + 'ud_milk') { for (const e of ['darkness', 'blindness', 'nausea', 'slowness', 'weakness', 'poison', 'wither', 'hunger', 'mining_fatigue']) unfx(p, e); fx(p, 'levitation', 100, 0); fx(p, 'slow_falling', 260, 0); bar(p, '§fПеревёрнутое молоко: ты лёгкий, как облако!'); }
        else if (it.typeId === P + 'ud_flyfish_food') { fx(p, 'slow_falling', 600, 0); fx(p, 'water_breathing', 600, 0); bar(p, '§bЛетучая рыба: 30 секунд ты паришь, как рыба в воздухе.'); }
      });
    } catch (e) { }
    // доим потолочную корову (ведро само превращается в перевёрнутое молоко)
    try {
      world.afterEvents.playerInteractWithEntity.subscribe(ev => {
        if (!LEAD()) return; const p = ev.player, e = ev.target, it = ev.itemStack; if (!p || !e || e.typeId !== COW || !it || it.typeId !== 'minecraft:bucket') return;
        const n0 = it.amount;
        system.runTimeout(() => {
          const h = held(p);
          if (h && h.typeId === 'minecraft:bucket' && h.amount === n0 && !creative(p)) { takeHeld(p); give(p, P + 'ud_milk', 1); }
          snd(p, 'mob.cow.milk', 0.8); bar(p, '§fТы подоил потолочную корову! Получилось перевёрнутое молоко.'); quest(p, 'milk', 1);
        }, 2);
      });
    } catch (e) { }
    try { world.afterEvents.entityDie.subscribe(ev => { if (!LEAD()) return; const e = ev.deadEntity, s = ev.damageSource && ev.damageSource.damagingEntity; if (!e || !s || s.typeId !== 'minecraft:player') return; if (safe(() => e.typeId) === FISH) { quest(s, 'fish', 1); bar(s, '§bТы поймал летучую рыбу!'); } }); } catch (e) { }
    try { world.afterEvents.playerSpawn.subscribe(ev => { const p = ev.player; ZONE.delete(p.id); DROP.delete(p.id); UPF.delete(p.id); PEND.delete(p.id); }); } catch (e) { }

    // ---------- мобы ----------
    // потолочная корова: гуляет вверх ногами, прижавшись копытами к потолку
    const COWS = new Map(); let KC = 0;
    function moveCow(s) {
      const e = s.e; if (!valid(e)) return false;
      const d = e.dimension, L = e.location, y0 = Math.floor(L.y + 1.32);
      let cy = null;
      for (let k = 0; k <= 16; k++) { const b = blockAt(d, L.x, y0 + k, L.z); if (!b) break; if (isAir(b) || b.typeId === UF) continue; cy = y0 + k; break; }
      let vx = 0, vz = 0, vy = 0;
      if (cy !== null) {
        const dy = (cy - 1.3) - L.y; vy = Math.max(-0.25, Math.min(0.35, dy * 0.5));
        if (Math.abs(dy) < 0.25) {
          if (--s.steps <= 0) { s.yaw += (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 120); s.steps = 15 + Math.floor(Math.random() * 40); s.pause = Math.random() < 0.3; }
          if (!s.pause) {
            const a = s.yaw * Math.PI / 180, dx = -Math.sin(a), dz = Math.cos(a), ax = L.x + dx * 0.9, az = L.z + dz * 0.9;
            const roof = blockAt(d, ax, cy, az), mid = blockAt(d, ax, L.y + 0.6, az), low2 = blockAt(d, ax, L.y + 0.05, az);
            if (roof && !isAir(roof) && roof.typeId !== UF && isAir(mid) && isAir(low2)) { vx = dx * 0.05; vz = dz * 0.05; } else { s.yaw += 150 + Math.random() * 60; s.steps = 10; }
          }
        }
      }
      safe(() => e.clearVelocity()); safe(() => e.applyImpulse({ x: vx, y: vy, z: vz })); safe(() => e.setRotation({ x: 0, y: s.yaw }));
      if (Math.random() < 0.004) safe(() => d.playSound('mob.cow.say', L, { pitch: 0.7, volume: 1 }));
      return true;
    }
    system.runInterval(() => { if (!LEAD()) return; KC++;
      if (KC % 10 === 1) {
        const seen = new Set();
        for (const p of players()) for (const e of safe(() => p.dimension.getEntities({ type: COW, location: p.location, maxDistance: 48 }), [])) { seen.add(e.id); if (!COWS.has(e.id)) COWS.set(e.id, { e, yaw: Math.random() * 360, steps: 0, pause: false }); }
        for (const k of [...COWS.keys()]) if (!seen.has(k)) COWS.delete(k);
      }
      for (const [k, s] of COWS) if (!moveCow(s)) COWS.delete(k);
    }, 2);
    // перевёрнутый крипер: скачет на голове к тебе, шипит и… переворачивает гравитацию (без взрыва и без урона)
    const CR = new Map();
    function pop(c) {
      const d = c.dimension, L = c.location;
      for (const q of players()) { if (q.dimension.id !== d.id) continue; const Q2 = q.location; if (Math.hypot(Q2.x - L.x, Q2.y - L.y, Q2.z - L.z) < 5) { flipGrav(q, 50); bar(q, '§aПеревёрнутый крипер перевернул тебе гравитацию! Ты падаешь вверх!'); } }
      for (let n = 0; n < 4; n++) ptc(d, 'minecraft:large_explosion', { x: L.x + (Math.random() - 0.5) * 2, y: L.y + 1, z: L.z + (Math.random() - 0.5) * 2 });
      safe(() => d.playSound('random.explode', L, { pitch: 1.7, volume: 0.6 }));
      safe(() => c.applyImpulse({ x: 0, y: 0.7, z: 0 }));
    }
    system.runInterval(() => { if (!LEAD()) return;
      for (const p of players()) {
        for (const c of safe(() => p.dimension.getEntities({ type: CRP, location: p.location, maxDistance: 14 }), [])) {
          let s = CR.get(c.id); if (!s) CR.set(c.id, s = { fuse: 0, cool: 0, hop: 0, last: -1 });
          if (s.last === T) continue; s.last = T;
          const L = c.location, dx = p.location.x - L.x, dz = p.location.z - L.z, dist = Math.hypot(dx, dz);
          if (s.fuse > 0) { s.fuse++; ptc(c.dimension, 'minecraft:basic_smoke_particle', { x: L.x, y: L.y + 0.3, z: L.z }); if (s.fuse >= 4) { s.fuse = 0; s.cool = T + 240; if (dist < 5) pop(c); } continue; }
          if (dist < 3 && T >= s.cool) { s.fuse = 1; safe(() => c.dimension.playSound('random.fuse', L, { pitch: 1.3, volume: 1 })); bar(p, '§aПшшш… перевёрнутый крипер!'); continue; }
          if (dist > 1.6 && ++s.hop % 2 === 0) { const k = 0.3 / Math.max(1, dist); safe(() => c.applyImpulse({ x: dx * k, y: 0.42, z: dz * k })); safe(() => c.setRotation({ x: 0, y: Math.atan2(-dx, dz) * 180 / Math.PI })); }
        }
      }
      if (CR.size > 120) CR.clear();
    }, 10);
    // летучие рыбы плавают в воздухе; новые жители появляются, если рядом никого
    let KF = 0;
    system.runInterval(() => { if (!LEAD()) return; KF++;
      const d = ow();
      for (const p of players()) {
        for (const f of safe(() => p.dimension.getEntities({ type: FISH, location: p.location, maxDistance: 32 }), [])) {
          const L = f.location, inside = inUp(f);
          const vy = inside && L.y < 252 ? 0.25 : inside && L.y > 300 ? -0.2 : (Math.random() - 0.5) * 0.12;
          if (Math.random() < 0.6) safe(() => f.applyImpulse({ x: (Math.random() - 0.5) * 0.3, y: vy, z: (Math.random() - 0.5) * 0.3 }));
          if (inside && L.y < 240) safe(() => f.teleport({ x: L.x, y: 270, z: L.z }));
        }
        if (!d || !inUp(p) || KF % 5 !== 0 || PEND.has(p.id)) continue;
        const L = p.location, [ci0, cj0] = chunkOf(L.x, L.z), D = done();
        const pick = fn => { for (let t = 0; t < 8; t++) { const ci = ci0 + Math.floor(Math.random() * 5) - 2, cj = cj0 + Math.floor(Math.random() * 5) - 2; if (!okC(ci, cj) || D[ci * N + cj] !== '1') continue; const r = fn(ci, cj); if (r) return [r, ci, cj]; } return null; };
        if (safe(() => d.getEntities({ type: FISH, location: L, maxDistance: 40 }).length, 9) < 3) { const q = pick(low); if (q) safe(() => d.spawnEntity(FISH, { x: q[0].x + 0.5, y: q[0].top + 6 + Math.floor(Math.random() * 8), z: q[0].z + 0.5 })); }
        if (KF % 20 === 0 && safe(() => d.getEntities({ type: COW, location: L, maxDistance: 40 }).length, 9) < 1) { const q = pick(up); if (q) spawnCow(d, q[0], []); }
        if (KF % 20 === 10 && safe(() => d.getEntities({ type: CRP, location: L, maxDistance: 40 }).length, 9) < 1 && Math.random() < 0.5) { const q = pick((ci, cj) => { const l = low(ci, cj); return l && !l.home ? l : null; }); if (q) safe(() => d.spawnEntity(CRP, { x: q[0].x + 0.5, y: q[0].top + 1, z: q[0].z + 0.5 + (q[0].r >= 4 ? 2 : 1) })); }
      }
    }, 20);
  }

  const HELLO = 'Перевёрнутый мир: поставь «Перевёрнутый портал» и нажми на него — попадёшь на острова над облаками, где деревья растут вниз, вода течёт вверх, а под перевёрнутой травой можно ходить по потолку.';
  const HOW = 'Всё лежит в творческом (поиск «Перевёрн», «Облако», «Вода вверх») и крафтится на верстаке. Поставь «Перевёрнутый портал» (4 обсидиана, жемчуг Края, 2 пера и светокаменная пыль) и нажми на него — окажешься высоко в небе над облаками, на острове с порталом домой и доской заданий. Острова строятся вокруг тебя, пока ходишь. Снизу — обычные острова с травой, над ними висят перевёрнутые: трава снизу, деревья растут вниз, на них — перевёрнутые яблоки. «Вода вверх» течёт с нижних островов к верхним: встань в неё — поднимет. Под «Перевёрнутой травой» гравитация обратная: падаешь вверх и ходишь по потолку (присядь — отпустишь). Облака пружинят, по облачным мостикам можно ходить между островами. Упадёшь — облака подбросят обратно. Странные жители: потолочная корова висит вверх ногами (подои её ведром — будет перевёрнутое молоко), летучая рыба плавает в воздухе, перевёрнутый крипер скачет на голове и переворачивает тебе гравитацию — без взрыва. На доске заданий — 7 заданий с наградами. Блоки работают и дома: перевёрнутая трава на потолке, облако-батут, вода-лифт, переключатель гравитации.';
  const INFO = {
    'mchub:ud_portal': 'Перевёрнутый портал: нажми — попадёшь в Перевёрнутый мир над облаками. Там такой же портал вернёт домой.',
    'mchub:ud_grass': 'Перевёрнутая трава: зелень снизу. Под ней гравитация обратная — падаешь вверх и ходишь по потолку. Присядь — отпустишь.',
    'mchub:ud_cloud': 'Облако: мягкое и пружинит. Прыгни на него — подбросит вверх. Упасть на облако не больно.',
    'mchub:ud_upfall': 'Вода вверх: течёт снизу вверх. Встань в неё — поднимет, как лифт.',
    'mchub:ud_fruit': 'Ветка с перевёрнутым яблоком: нажми — сорвёшь яблоко.',
    'mchub:ud_switch': 'Переключатель гравитации: нажми — всё вокруг (и ты) на 5 секунд падает вверх, а потом медленно опускается.',
    'mchub:ud_board': 'Доска заданий: нажми — узнаешь, какое задание сейчас. За каждое — награда.',
    'mchub:ud_chest': 'Перевёрнутый сундук: нажми — внутри изумруды, яблоки, перья, а иногда алмаз.',
    'mchub:ud_apple': 'Перевёрнутое яблоко: съешь — гравитация ненадолго перевернётся, и ты упадёшь вверх.',
    'mchub:ud_milk': 'Перевёрнутое молоко (от потолочной коровы): лечит от плохих эффектов, и ты становишься лёгким, как облако.',
    'mchub:ud_feather': 'Антигравитационное перо: возьми в руку и нажми «использовать» — подбросит вверх, потом медленно опускаешься.',
    'mchub:ud_flyfish_food': 'Летучая рыба: съешь — 30 секунд паришь и дышишь под водой.',
    'mchub:ud_cow': 'Потолочная корова висит вверх ногами под перевёрнутыми островами и гуляет по потолку. Подои её ведром.',
    'mchub:ud_flyfish': 'Летучая рыба плавает в воздухе между островами и машет плавниками, как крыльями.',
    'mchub:ud_creeper': 'Перевёрнутый крипер скачет на голове. Подкрадётся, зашипит — и перевернёт тебе гравитацию. Без взрыва и без урона.'
  };
  for (const id of ['mchub:ud_cow', 'mchub:ud_flyfish', 'mchub:ud_creeper']) MC.eggs.INFO[id] = INFO[id];
  AD.ext['m-upside'] = {
    parts: () => [{ id: 'upside:script', script: body(UPSIDE_SCRIPT) }, blocksPart(), itemsPart(), mobPartUD('cow'), mobPartUD('fish'), mobPartUD('creeper')].map(p => Object.assign(p, { hello: HELLO })),
    how: HOW,
    info: INFO
  };
  UD.HELLO = HELLO;

  // ---------- картинка мода: остров снизу, перевёрнутый остров сверху, вода вверх, корова на потолке ----------
  if (MC.art && MC.art.scenes) MC.art.scenes.funUpside = (S) => {
    const PI = Math.PI, R = R3;
    const put = (list, x, y, z, yaw, s, extra) => S.model(list, R.mul(R.T(x, y, z), R.RY(yaw || 0), extra || R.I, R.S(s || 1)));
    const UG = { py: 'ud_dirt', ny: 'ud_grass_down', side: 'ud_grass_side' };
    const oct = (r, fn) => { const b = Math.round(r * 0.72), c = Math.round(r * 0.42); for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if ((Math.abs(dx) <= r && Math.abs(dz) <= c) || (Math.abs(dx) <= b && Math.abs(dz) <= b) || (Math.abs(dx) <= c && Math.abs(dz) <= r)) fn(dx, dz); };
    // нижний остров: трава, земля, каменный низ
    const lx = 2, lz = 5;
    oct(3, (a, b) => { S.block(lx + a, 0, lz + b, a === 1 && b === 0 ? 'water' : 'grass'); S.block(lx + a, -1, lz + b, 'dirt'); });
    oct(2, (a, b) => S.block(lx + a, -2, lz + b, 'stone')); oct(1, (a, b) => S.block(lx + a, -3, lz + b, 'stone')); S.block(lx, -4, lz, 'stone');
    // перевёрнутый остров: трава снизу, каменная макушка с сундуком
    const ux = 6, uz = 3, uy = 10;
    oct(5, (a, b) => { S.block(ux + a, uy, uz + b, UG); S.block(ux + a, uy + 1, uz + b, 'dirt'); });
    oct(4, (a, b) => S.block(ux + a, uy + 2, uz + b, 'stone')); oct(3, (a, b) => S.block(ux + a, uy + 3, uz + b, 'stone')); oct(1, (a, b) => S.block(ux + a, uy + 4, uz + b, 'stone'));
    put(MD.chest(true), ux + .5, uy + 5, uz + .5, PI * 0.15, 1);
    // деревья растут вниз, на них перевёрнутые яблоки
    const htree = (tx, tz, len) => {
      for (let y = uy - 1; y >= uy - len; y--) S.block(tx, y, tz, 'log');
      const e = uy - len;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (Math.abs(a) === 2 && Math.abs(b) === 2) continue; S.block(tx + a, e - 1, tz + b, 'leaves'); if (Math.abs(a) <= 1 && Math.abs(b) <= 1) { S.block(tx + a, e - 2, tz + b, 'leaves'); if (!(a === 0 && b === 0)) S.block(tx + a, e + 1, tz + b, 'leaves'); } }
      for (const [a, b] of [[-1, 0], [1, 1], [0, -1], [1, -1]]) put(MD.fruit(), tx + a + .5, e - 3, tz + b + .5, 0, 1);
    };
    htree(9, 1, 3); htree(5, 0, 2);
    // вода вверх: от пруда до перевёрнутой травы
    for (let y = 1; y < uy; y++) S.block(lx + 1, y, lz, 'ud_upfall', { alpha: 0.8 });
    // потолочная корова под островом, крипер на голове, летучие рыбы, портал
    put(UD.flat(MOB.cow()), 6.4, uy - 1.42 * 1.3, 7.3, PI * 0.12, 1.3);
    put(UD.flat(MOB.creeper()), lx - 1 + .5, 1, lz + 1.5, PI * 0.2, 1);
    put(UD.flat(MOB.fish()), 10.6, 3.4, 7.2, PI * 0.75, 2); put(UD.flat(MOB.fish()), -1.2, 6.4, 3.2, PI * 0.62, 1.8);
    put(MD.portal(), lx - 1.5, 1, lz - 1.2, PI * 0.25, 1);
    // облачный мостик
    for (let k = 0; k < 5; k++) { S.block(lx + 4 + k, 0, lz + 1, 'ud_cloud'); S.block(lx + 4 + k, 0, lz + 2, 'ud_cloud'); }
    return {
      yaw: PI * 0.2, pitch: -0.1, zoom: 1.05,
      bg: (c, W, H) => {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5aa8f0'); g.addColorStop(0.7, '#bfe2ff'); g.addColorStop(1, '#eef8ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const sg = c.createRadialGradient(W * 0.84, H * 0.14, 0, W * 0.84, H * 0.14, W * 0.16); sg.addColorStop(0, 'rgba(255,250,210,.95)'); sg.addColorStop(0.35, 'rgba(255,244,180,.55)'); sg.addColorStop(1, 'rgba(255,244,180,0)'); c.fillStyle = sg; c.fillRect(0, 0, W, H);
        // море облаков внизу
        const r = MC.rng('udsea'), u = Math.max(2, Math.round(W / 90));
        for (let i = 0; i < 26; i++) { const x = r() * W, y = H * (0.8 + r() * 0.22), w = (4 + Math.floor(r() * 8)) * u * 2, h = (2 + Math.floor(r() * 2)) * u; c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.95)' : 'rgba(232,242,255,.95)'; c.fillRect(Math.round(x - w / 2), Math.round(y), w, h + H * 0.1); c.fillRect(Math.round(x - w / 4), Math.round(y - h), Math.round(w / 2), h); }
        for (let i = 0; i < 4; i++) { const x = r() * W, y = H * (0.08 + r() * 0.25), w = (5 + Math.floor(r() * 6)) * u * 2; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(Math.round(x), Math.round(y), w, u * 2); c.fillRect(Math.round(x + w * 0.2), Math.round(y - u * 2), Math.round(w * 0.5), u * 2); }
      },
      post: (c, W, H, S2) => {
        // искры у воды вверх
        const r = MC.rng('udsp');
        for (let i = 0; i < 18; i++) { const p = S2.project(lx + 1.5 + (r() - 0.5) * 0.9, 1 + r() * (uy - 1), lz + 0.5 + (r() - 0.5) * 0.9); const s = Math.max(2, Math.round(W / 160)); c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.9)' : 'rgba(190,230,255,.9)'; c.fillRect(Math.round(p[0]), Math.round(p[1]), s, s); }
        const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,30,70,.22)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
      }
    };
  };
})();
