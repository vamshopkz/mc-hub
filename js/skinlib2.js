'use strict';
// Проработанные скины, часть 2 — «породы»: человек (любая одежда), космонавт, слизень, крипер, эндермен, зомби, скелет,
// животные и кигуруми, жители, големы, роботы, еда, монстры, праздничные и смешные персонажи.
(function () {
  const L = MC.skinlib, B = L.BREEDS, S4 = L.SIDES;
  const R = c => L.ramp(c);
  const K = (P, x, y, c, part, face) => P.put(part || 'head', face || 'front', x, y, c);

  // ---------- человек ----------
  B.human = function (P, v) {
    const sk = v.skin || '#e8b892';
    L.body(P, sk);
    const bot = Object.assign({ k: 'jeans', c: '#2c3e66' }, v.bot || {}), top = Object.assign({ k: 'tee', c: '#3a7bd5' }, v.top || {}), sh = Object.assign({ k: 'sneakers', c: '#3a3a3a' }, v.shoe || {});
    L.bottom(P, bot.k, Object.assign({ skin: sk }, bot));
    if (top.k !== 'none') L.top(P, top.k, Object.assign({ skin: sk }, top));
    L.shoes(P, sh.k, sh);
    L.hair(P, v.hs || 'short', v.hair || '#3b2414', { skin: sk, streak: v.streak, tie: v.tie });
    L.face(P, { skin: sk, eyes: v.eyes || '#3a6ad0', eyeKind: v.ek || 'normal', mouth: v.mouth || 'smile', hair: v.hair || '#3b2414', blush: v.blush, freckles: v.freckles, lip: v.lip, browKind: v.brow, brows: v.brows, noseKind: v.nose });
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
    if (v.extra && B['x_' + v.extra]) B['x_' + v.extra](P, v);
  };

  // ---------- космонавт: шлем с отражением, швы, нашивки, ранец, шланги, перчатки, ботинки ----------
  B.astro = function (P, v) {
    const sk = v.skin || '#f0c19c', suit = v.suit || '#eef0f4', acc = v.acc || '#e8641a', SR = R(suit), AR = R(acc);
    const metal = R(v.metal || '#a8b0bc'), glove = R(v.glove || L.hue(suit, 0, -0.05, -0.08)), boot = R(v.boot || L.hue(suit, 0, -0.05, -0.12));
    L.body(P, sk);
    const sm = L.m(v.suitMat || 'suit', suit, { salt: 51 });
    for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, sm);
    // складки ткани: вертикальные швы и мягкие тени
    for (const f of ['front', 'back']) for (let y = 1; y < 10; y++) { if (y % 3 !== 0) P.tone('body', f, 0, y, 1); }
    for (const p of ['rarm', 'larm', 'rleg', 'lleg']) for (const f of S4) { P.tone(p, f, 1, 2, 1); P.tone(p, f, 2, 7, 1); }
    // шейное кольцо
    for (let x = 0; x < 8; x++) { P.put('body', 'front', x, 0, metal[x % 2 ? 2 : 3]); P.put('body', 'back', x, 0, metal[4]); }
    for (let x = 0; x < 4; x++) { P.put('body', 'right', x, 0, metal[4]); P.put('body', 'left', x, 0, metal[4]); }
    for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) P.put('body', 'top', x, y, metal[(x + y) % 2 ? 3 : 4]);
    // пульт на груди
    P.tpl('body', 'front', ['FSSF', 'FrgF', 'FybF', 'FFFF'], { F: '#4a4e58', S: '#5af0ff', r: '#ff3a3a', g: '#3aff6a', y: '#ffd23a', b: '#3a8aff' }, 2, 4);
    P.put('body', 'front', 3, 4, '#c8fbff');
    // пояс с карманами
    for (const f of S4) { const w = f === 'front' || f === 'back' ? 8 : 4; for (let x = 0; x < w; x++) { P.put('body', f, x, 10, metal[4]); P.put('body', f, x, 11, metal[5]); } }
    P.put('body', 'front', 3, 10, metal[1]); P.put('body', 'front', 4, 10, metal[2]); P.put('body', 'front', 1, 10, SR[4]); P.put('body', 'front', 6, 10, SR[4]); P.put('body', 'front', 1, 11, SR[5]); P.put('body', 'front', 6, 11, SR[5]);
    // цветные полосы
    for (const a of ['rarm', 'larm']) { P.ring(a, 3, (x, f) => AR[f === 'front' ? 3 : 4]); P.ring(a, 4, (x, f) => AR[f === 'front' ? 4 : 5]); }
    for (const l of ['rleg', 'lleg']) { const of = l === 'rleg' ? 'right' : 'left'; for (let y = 0; y < 8; y++) { P.put(l, of, 1, y, AR[3]); P.put(l, of, 2, y, AR[4]); } }
    // нашивки на плечах: флаг (небо с солнцем) и знак полёта (звезда)
    P.tpl('rarm', 'right', ['bbbb', 'bysb', 'bbbb'], { b: '#3ab0e8', y: '#ffd23a', s: '#ffe68a' }, 0, 0);
    P.tpl('larm', 'left', ['.NN.', 'NWyN', 'NyyN', '.NN.'], { N: '#1e3a8a', W: '#ffffff', y: '#ffd23a' }, 0, 0);
    // локти и колени — шарниры
    for (const a of ['rarm', 'larm']) P.ring(a, 6, (x, f) => SR[f === 'front' ? 5 : 6]);
    for (const l of ['rleg', 'lleg']) { P.ring(l, 5, (x, f) => SR[f === 'front' ? 5 : 6]); P.put(l, 'front', 1, 4, SR[1]); P.put(l, 'front', 2, 4, SR[2]); }
    // перчатки с манжетой
    for (const a of ['rarm', 'larm']) { P.ring(a, 8, (x, f) => metal[x % 2 ? 2 : 3]); for (let y = 9; y < 12; y++) P.ring(a, y, (x, f) => glove[(f === 'front' ? 3 : 4) + (y === 11 ? 1 : 0)]); P.paint(a, L.m('cloth', v.glove || L.hue(suit, 0, -0.05, -0.08)), ['bottom']); P.put(a, 'front', 1, 11, glove[6]); P.put(a, 'front', 2, 11, glove[5]); }
    for (const a of ['rsleeve', 'lsleeve']) { P.ring(a, 8, (x, f) => glove[2]); P.ring(a, 9, (x, f) => glove[3]); }
    // ботинки
    for (const l of ['rleg', 'lleg']) { for (let y = 8; y < 12; y++) P.ring(l, y, (x, f) => boot[(f === 'front' ? 3 : 4) + (y === 11 ? 2 : 0)]); P.paint(l, L.m('cloth', '#4a4e58'), ['bottom']); P.put(l, 'front', 1, 9, boot[1]); }
    for (const l of ['rpants', 'lpants']) { P.ring(l, 8, (x, f) => metal[x % 2 ? 2 : 3]); }
    // ранец жизнеобеспечения и шланги
    const pk = R(v.pack || L.hue(suit, 0, 0, -0.04));
    P.tpl('jacket', 'back', ['.KKKKKK.', 'KTTgrTTK', 'KTUVVUTK', 'KTUVVUTK', 'KTUVVUTK', 'KTUVVUTK', 'KTUddUTK', 'KTTddTTK', 'KKKKKKKK', '.MMMMMM.'],
      { K: pk[4], T: pk[2], U: pk[3], V: '#3a3e48', d: '#5a5e68', g: '#3aff6a', r: '#ff3a3a', M: metal[4] }, 0, 1);
    for (const f of ['right', 'left']) for (let y = 1; y < 11; y++) for (let x = 0; x < 4; x++) if ((f === 'right' ? x < 2 : x > 1)) P.put('jacket', f, x, y, pk[y === 1 ? 3 : 4 + (y > 8 ? 1 : 0)]);
    for (let x = 0; x < 8; x++) P.put('jacket', 'top', x, 0, pk[2]);
    for (let y = 0; y < 4; y++) { P.put('jacket', 'front', 1, y, metal[y % 2 ? 2 : 4]); P.put('jacket', 'front', 6, y, metal[y % 2 ? 4 : 2]); }
    P.put('jacket', 'front', 2, 4, metal[3]); P.put('jacket', 'front', 5, 4, metal[3]);
    // голова: лицо под шлемом
    L.hair(P, v.hs || 'short', v.hair || '#6b3a1e', { skin: sk });
    L.face(P, { skin: sk, eyes: v.eyes || '#3a6ad0', eyeKind: v.ek || 'normal', mouth: 'smile', hair: v.hair || '#6b3a1e' });
    L.hat(P, 'helmet_space', { c: v.helmet || suit, rim: v.rim || '#9aa3b4', gold: v.visor === 'gold' });
    if (v.visor === 'gold') { P.put('hat', 'front', 5, 4, '#3a8ae8'); P.put('hat', 'front', 5, 5, '#3ac060'); P.put('hat', 'front', 4, 5, '#3a8ae8'); }
    if (v.visor === 'dark') for (let y = 2; y < 7; y++) for (let x = 1; x < 7; x++) P.put('hat', 'front', x, y, R('#1a2a4a')[2 + Math.min(4, (y - 2) + (x > 4 ? 1 : 0))]);
    if (v.visor === 'dark') { P.put('hat', 'front', 1, 2, '#9ad8ff'); P.put('hat', 'front', 2, 2, '#5aa8e8'); P.put('hat', 'front', 1, 3, '#5aa8e8'); }
    P.put('hat', 'front', 3, 0, '#fff8c0'); P.put('hat', 'front', 4, 0, '#ffe680');
    if (v.cat) L.hat(P, 'catears', { c: v.cat });
  };

  // ---------- слизень (желе с ядром и пузырьками) ----------
  B.slime = function (P, v) {
    const c = v.c || '#5ac048', SR = R(c), core = R(L.hue(c, 0, 0.05, -0.1));
    const sm = L.m(v.magma ? 'lava' : 'slime', v.magma ? '#3a1a10' : c, { salt: 61 });
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, sm);
    // ядро внутри тела
    for (let y = 2; y < 9; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, core[(y === 2 || x === 2) ? 3 : 4]);
    P.put('body', 'front', 3, 3, SR[1]); P.put('body', 'front', 4, 6, SR[2]);
    // лицо
    const D = v.dark || L.dk(SR[6], 0.55);
    const face = v.face || 'happy';
    if (face === 'happy') P.tpl('head', 'front', ['........', '........', '.DD..DD.', '.DW..DW.', '........', '.b....b.', '...MM...', '........'], { D, W: '#ffffff', b: L.mix(SR[3], '#ff7aa0', 0.55), M: D });
    else if (face === 'sleepy') P.tpl('head', 'front', ['........', '........', '........', '.DD..DD.', '........', '.b....b.', '...MM...', '........'], { D, b: L.mix(SR[3], '#ff7aa0', 0.5), M: D });
    else if (face === 'wow') P.tpl('head', 'front', ['........', '.DD..DD.', '.DW..DW.', '.DD..DD.', '........', '...MM...', '...MM...', '........'], { D, W: '#ffffff', M: D });
    else if (face === 'wink') P.tpl('head', 'front', ['........', '........', '.DD.....', '.DW..DD.', '........', '.b....b.', '..M..M..', '...MM...'], { D, W: '#ffffff', b: L.mix(SR[3], '#ff7aa0', 0.55), M: D });
    else if (face === 'angry') P.tpl('head', 'front', ['........', '.D....D.', '..D..D..', '.DD..DD.', '........', '........', '..MMMM..', '........'], { D, M: D });
    else P.tpl('head', 'front', ['........', '........', '.DD..DD.', '.DD..DD.', '........', '........', '.....M..', '........'], { D, M: D });
    // внешний слой желе: светлые края и пузырьки
    const rim = (part, faces) => { for (const f of faces) { const [w, h] = P.size(part, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1; if (edge && (f !== 'front' || part !== 'hat' || y === 0 || y === h - 1 || x === 0 || x === w - 1)) { if (L.nz(P.seed, x + w * 3, y + h, part.length) < 0.62) P.put(part, f, x, y, SR[f === 'top' ? 1 : (y === h - 1 ? 3 : 2)]); } else if (L.nz(P.seed, x, y, f.length + part.length * 3) < 0.05) P.put(part, f, x, y, SR[0]); } } };
    rim('hat', ['top', 'front', 'back', 'right', 'left']); rim('jacket', ['front', 'back', 'right', 'left']);
    for (const a of ['rsleeve', 'lsleeve', 'rpants', 'lpants']) for (const f of S4) for (let x = 0; x < 4; x++) if (L.nz(P.seed, x, f.length, a.length) < 0.6) P.put(a, f, x, 0, SR[2]);
    if (v.magma) { for (let y = 3; y < 5; y++) for (let x = 1; x < 7; x++) if (P.get('head', 'front', x, y) && (x === 1 || x === 2 || x === 5 || x === 6)) P.put('head', 'front', x, y, y === 3 ? '#ffd23a' : '#ff6a12'); }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- крипер ----------
  const CREEPER_FACE = ['........', '........', '.DD..DD.', '.DK..KD.', '...DD...', '..DKKD..', '..DKKD..', '..D..D..'];
  function creeperSkin(P, c, parts, c2, c3) {
    const m = L.m('camo', c, { c2: c2 || L.hue(c, -4, 0.04, 0.1), c3: c3 || L.hue(c, 4, 0, -0.12), salt: 71 });
    for (const p of parts) P.paint(p, m);
    for (const p of parts) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x + f.length * 9, y + p.length * 17, 72) < 0.045) P.put(p, f, x, y, L.lt(c, 0.55)); }
  }
  B.creeper = function (P, v) {
    const c = v.c || '#4ea43a', st = v.style || 'mob';
    if (st === 'mob') creeperSkin(P, c, ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']);
    else {
      creeperSkin(P, c, ['head', 'rarm', 'larm']);
      L.bottom(P, v.bot || 'jeans', { c: v.botC || '#2c3e66', skin: c });
      L.top(P, st, { c: v.topC || '#2a2a30', skin: c, logo: v.logo, logoC: v.logoC, inner: v.inner, tie: v.tie, c2: v.c2, pattern: v.pattern, hoodUp: true });
      for (const a of ['rarm', 'larm']) creeperSkin(P, c, []);
      L.shoes(P, v.shoe || 'sneakers', { c: v.shoeC || '#2a2a2a' });
      for (const a of ['rarm', 'larm']) { const m = L.m('camo', c, { c2: L.hue(c, -4, 0.04, 0.1), c3: L.hue(c, 4, 0, -0.12), salt: 73 }); P.paint(a, m, 'all', 11, 11); }
    }
    const D = v.faceC || L.ramp(c)[6];
    P.tpl('head', 'front', CREEPER_FACE, { D, K: L.dk(D, 0.5) });
    if (v.charged) for (const p of ['hat', 'jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y * 2 + f.length) % 6 === 0) P.put(p, f, x, y, (x + y) % 4 ? '#7ad8ff' : '#c8f4ff'); }
    if (v.lights) for (const f of S4) for (let x = 0; x < (f === 'front' || f === 'back' ? 8 : 4); x++) { const y = 3 + Math.round(Math.sin((x + (f === 'back' ? 8 : 0)) * 0.8) * 1.2); P.put('jacket', f, x, y, '#2a6a2a'); if (x % 2 === 0) P.put('jacket', f, x, y + 1, ['#ff3a3a', '#ffd23a', '#3a8aff', '#3aff6a'][(x / 2 + f.length) % 4]); }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- эндермен ----------
  B.ender = function (P, v) {
    const c = v.c || '#16121c', E = R(v.eye || '#d050ff');
    const m = L.m('cloth', c, { salt: 81 });
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
    if (v.suit) { L.top(P, 'suit', { c: v.suit, tie: v.tie || '#7a2ab8', skin: c }); L.bottom(P, 'pants', { c: v.suit, skin: c }); L.shoes(P, 'shoes', { c: '#121214' }); for (const a of ['rarm', 'larm']) P.paint(a, m, 'all', 11, 11); }
    if (v.hoodie) { L.top(P, 'hoodie', { c: v.hoodie, skin: c, logo: 'eye', logoC: '#d050ff' }); for (const a of ['rarm', 'larm']) P.paint(a, m, 'all', 11, 11); }
    // частицы Края
    for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg', 'head']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = L.nz(P.seed, x + f.length * 5, y + p.length * 11, 82); if (q < 0.025) P.put(p, f, x, y, E[q < 0.01 ? 1 : 4]); } }
    P.tpl('head', 'front', ['........', '........', '........', '........', 'ABA..ABA', '.C....C.', '........', '..dddd..'], { A: E[2], B: E[0], C: E[5], d: L.lt(c, 0.06) });
    P.tpl('head', 'front', ['........', '........', '........', 'eeeeeeee'], { e: L.lt(c, 0.04) }, 0, 0);
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
    if (v.block) { const br = R(v.block); for (let y = 0; y < 4; y++) for (let x = 2; x < 6; x++) P.put('jacket', 'front', x, y + 5, br[(x + y) % 3 ? 3 : 2]); }
  };

  // ---------- зомби, утопленник, кадавр, зомби-шахтёр… ----------
  B.zombie = function (P, v) {
    const sk = v.skin || '#5f8f3d', SR = R(sk);
    L.body(P, sk);
    for (const p of ['head', 'rarm', 'larm']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x + f.length * 7, y + p.length * 3, 91) < 0.12) P.put(p, f, x, y, SR[L.nz(P.seed, x, y, 92) < 0.5 ? 4 : 2]); }
    L.bottom(P, v.bot || 'pants', { c: v.botC || '#3a3f7a', skin: sk });
    L.top(P, v.top || 'tee', { c: v.topC || '#2a9aa0', skin: sk, hands: true });
    L.shoes(P, v.shoe || 'shoes', { c: v.shoeC || '#3a3a3a' });
    // рваная одежда: дырки и бахрома
    for (const [p, f, x, y] of [['body', 'front', 1, 10], ['body', 'front', 2, 11], ['body', 'front', 6, 9], ['body', 'back', 3, 11], ['rleg', 'front', 2, 7], ['lleg', 'right', 1, 8], ['rarm', 'front', 2, 3], ['body', 'front', 5, 4]]) P.put(p, f, x, y, SR[3]);
    L.hair(P, v.hs || 'buzz', v.hair || '#243a1a', { skin: sk });
    P.tpl('head', 'front', ['........', '........', '........', '.dd..dd.', '.kK..Kk.', '...nn...', '..mmmm..', '........'], { d: SR[5], k: '#0e1a0a', K: '#1a2a12', n: SR[5], m: SR[6] });
    if (v.eyes) { K(P, 1, 4, v.eyes); K(P, 6, 4, v.eyes); }
    if (v.seaweed) for (const [p, f, x, y] of [['hat', 'front', 0, 1], ['hat', 'front', 0, 2], ['hat', 'right', 6, 3], ['jacket', 'front', 6, 2], ['jacket', 'front', 6, 3], ['jacket', 'front', 7, 4], ['rsleeve', 'front', 1, 5], ['rpants', 'front', 2, 3]]) P.put(p, f, x, y, '#2a8a4a');
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- скелет (кости на тёмном) ----------
  B.skeleton = function (P, v) {
    const bone = v.bone || '#d8d6cc', BR = R(bone), gap = v.gap || L.dk(bone, 0.82);
    const gm = L.m('cloth', gap, { salt: 101 }), bm = L.m('stone', bone, { salt: 102 });
    for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, gm);
    P.paint('head', bm);
    P.tpl('head', 'front', ['........', '........', '.KK..KK.', '.KG..GK.', '........', '...KK...', '.TtTtTt.', '..KKKK..'], { K: '#141414', G: v.glow || '#2a2a2a', T: BR[2], t: '#202020' });
    // рёбра и позвоночник
    for (const y of [1, 3, 5, 7]) for (let x = 1; x < 7; x++) P.put('body', 'front', x, y, BR[y === 1 ? 2 : 3]);
    for (let y = 0; y < 10; y++) { P.put('body', 'front', 3, y, BR[3]); P.put('body', 'front', 4, y, BR[4]); P.put('body', 'back', 3, y, BR[3]); P.put('body', 'back', 4, y, BR[4]); }
    for (let x = 1; x < 7; x++) { P.put('body', 'front', x, 10, BR[3]); P.put('body', 'back', x, 10, BR[4]); }
    for (let x = 0; x < 8; x++) P.put('body', 'top', x, 1, BR[2]);
    // кости рук и ног
    for (const p of ['rarm', 'larm', 'rleg', 'lleg']) { for (const f of S4) for (let y = 0; y < 12; y++) { P.put(p, f, 1, y, BR[(f === 'front' ? 3 : 4) + (y === 5 || y === 6 ? -1 : 0)]); P.put(p, f, 2, y, BR[(f === 'front' ? 4 : 5)]); } P.put(p, 'top', 1, 1, BR[1]); P.put(p, 'top', 2, 1, BR[2]); P.put(p, 'top', 1, 2, BR[2]); P.put(p, 'top', 2, 2, BR[3]); }
    if (v.cloak) { const cm = L.m('cloth', v.cloak, { salt: 103 }); for (const p of ['jacket']) P.paint(p, cm, 'sides', 0, 10); for (const f of S4) { const [w] = P.size('jacket', f); for (let x = 0; x < w; x++) if (L.nz(P.seed, x, 11, f.length) < 0.6) P.put('jacket', f, x, 11, R(v.cloak)[5]); } for (const a of ['rsleeve', 'lsleeve']) P.paint(a, cm, 'sides', 0, 5); }
    if (v.hoodie) { L.top(P, 'hoodie', { c: v.hoodie, skin: bone, hands: true }); for (const a of ['rarm', 'larm']) { for (const f of S4) { P.put(a, f, 1, 11, BR[3]); P.put(a, f, 2, 11, BR[4]); } } }
    if (v.armor) L.top(P, 'armor', { c: v.armor, skin: bone });
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- животные: голова-мордочка, мех, лапы ----------
  // лицо: '.' мех, w — мордочка/светлое, e — белок, p — зрачок, i — радужка, n — нос, k — розовое, m — рот, b — клюв, r — красное, s — пятно
  const AF = {
    cat: ['........', '........', '........', '.ip..pi.', '.wp..pw.', '...kk...', '..wwww..', '..w..w..'],
    dog: ['........', '........', '........', '.ep..pe.', '........', '..wnnw..', '..wwww..', '...kk...'],
    wolf: ['........', '........', '........', '.ep..pe.', '........', '..wnnw..', '..wwww..', '..wmmw..'],
    fox: ['........', '........', '........', 'ww.ss.ww', 'ep.ss.pe', 'wwwwwwww', '.wwnnww.', '..wwww..'],
    pig: ['........', '........', '........', '........', '.ep..pe.', '..wkkw..', '..wwww..', '........'],
    cow: ['........', '........', '........', '.pe..ep.', '........', '.wwwwww.', '.wnwwnw.', '.wwwwww.'],
    sheep: ['ssssssss', 's......s', 's......s', 'sep..pes', 's......s', 's.kkkk.s', 's..kk..s', 'ssssssss'],
    chicken: ['........', '........', '........', '.p....p.', '..bbbb..', '..bbbb..', '...rr...', '...rr...'],
    panda: ['........', '........', '.ss..ss.', 'sep..pes', '.ss..ss.', '...nn...', '..wmmw..', '........'],
    bear: ['........', '........', '........', '.p....p.', '........', '..wnnw..', '..wwww..', '...ww...'],
    frog: ['eppeeppe', 'eppeeppe', '........', '........', '........', 'mmmmmmmm', '........', '........'],
    axolotl: ['........', '........', '........', '.p....p.', '........', '..mmmm..', '........', '........'],
    bee: ['........', '........', '........', '.pp..pp.', '.pe..ep.', '........', '...mm...', '........'],
    rabbit: ['........', '........', '........', '.ip..pi.', '........', '...kk...', '..wmmw..', '...ww...'],
    tiger: ['s.s..s.s', '........', '.s....s.', '.ip..pi.', '.wp..pw.', '...kk...', '..wwww..', 's.w..w.s'],
    lion: ['........', '........', '........', '.ip..pi.', '........', '..wnnw..', '..wwww..', '...mm...'],
    owl: ['........', '.ww..ww.', 'wipwwpiw', '.ww..ww.', '...bb...', '...bb...', '........', '........'],
    penguin: ['........', '........', '.wwwwww.', 'wepwwpew', 'wwwbbwww', 'wwwbbwww', 'wwwwwwww', '.wwwwww.'],
    duck: ['........', '........', '........', '.ep..pe.', '........', '.bbbbbb.', '.bbbbbb.', '..bbbb..'],
    shark: ['........', '........', '........', '.ep..pe.', '........', 'mmmmmmmm', 'mwmwmwmm', '........'],
    dino: ['........', '........', '.ep..pe.', '........', '........', 'mmmmmmmm', '.w.w.w..', '........'],
    monkey: ['........', '........', '.wwwwww.', '.ep..pe.', '.wwwwww.', '.wwnnww.', '.wmmmmw.', '..wwww..'],
    unicorn: ['........', '........', '........', '.ip..pi.', '........', '..wkkw..', '..wwww..', '........'],
    raccoon: ['........', '........', 'ssssssss', 'sep..pes', 'ssw..wss', '...nn...', '..wwww..', '...mm...'],
    koala: ['........', '........', '........', '.ep..pe.', '...nn...', '...nn...', '..wmmw..', '........'],
    hamster: ['........', '........', '........', '.ep..pe.', '.w.kk.w.', 'ww.mm.ww', 'wwwwwwww', '.wwwwww.']
  };
  L.ANIMAL_FACES = AF;
  // nm: имя животного; fur, c2 (мордочка/живот), spots, ears, eye
  B.animal = function (P, v) {
    const kind = v.kind || 'cat', fur = v.fur || '#f2a23b', c2 = v.c2 || '#fff1dc', FR = R(fur), CR = R(c2);
    const mat = v.mat || ({ frog: 'skin', axolotl: 'skin', shark: 'skin', dino: 'scales', pig: 'skin', chicken: 'fur', penguin: 'cloth', duck: 'fur' }[kind] || 'fur');
    const fm = L.m(mat, fur, { salt: 111 });
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, fm);
    if (v.spots) { const sm = R(v.spots); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = L.nz(P.seed, (x >> 1) + f.length * 3, (y >> 1) + p.length * 5, 112); if (q < (v.spotN || 0.22)) P.put(p, f, x, y, sm[(x + y) % 3 ? 3 : 4]); } } }
    if (v.stripes) { const sr = R(v.stripes); for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg', 'head']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((y + (x >> 1)) % 4 === 0 && (p !== 'head' || f !== 'front')) P.put(p, f, x, y, sr[f === 'front' ? 3 : 4]); } }
    // светлый живот и лапки
    if (v.limbs) { const lm = L.m(mat, v.limbs, { salt: 114 }); for (const p of ['rarm', 'larm', 'rleg', 'lleg']) P.paint(p, lm); for (const f of L.SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 0, L.ramp(v.limbs)[3]); } }
    if (v.belly !== false) for (let y = 2; y < 11; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, CR[(y === 2 ? 2 : y > 8 ? 4 : 3) + (x === 2 || x === 5 ? 1 : 0)]);
    const paw = v.paw ? R(v.paw) : FR;
    for (const p of ['rarm', 'larm', 'rleg', 'lleg']) { P.ring(p, 11, (x, f) => paw[f === 'front' ? 4 : 5]); P.paint(p, L.m(mat, v.paw || fur), ['bottom']); if (kind === 'chicken' || kind === 'duck' || kind === 'penguin' || kind === 'owl') { for (let y = 8; y < 12; y++) if (p[1] === 'l') P.ring(p, y, (x, f) => R('#f0a020')[f === 'front' ? 3 : 4]); } }
    if (/cat|dog|wolf|fox|bear|panda|tiger|lion|rabbit|raccoon|koala|hamster|monkey/.test(kind)) for (const p of ['rarm', 'larm', 'rleg', 'lleg']) { P.put(p, 'front', 1, 11, paw[6]); }
    // мордочка
    const iris = v.eye || '#3aa84a';
    const pal = { w: CR[3], e: '#f4f6fb', p: '#141418', i: iris, n: v.nose || '#3a2a2a', k: v.pink || '#f08aa8', m: '#2a1a1a', b: v.beak || '#f0a020', r: '#d82a2a', s: v.spot2 || FR[6] };
    if (kind === 'frog') { pal.e = v.c2 || '#f4f6fb'; }
    P.tpl('head', 'front', AF[kind] || AF.cat, pal);
    if (kind === 'sheep') { const wm = L.m('fur', v.wool || '#f4f4f0', { salt: 113 }); for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, wm, 'all', 0, p[1] === 'l' && p.endsWith('leg') ? 6 : 8); P.tpl('head', 'front', AF.sheep, { s: R(v.wool || '#f4f4f0')[3], e: '#f4f6fb', p: '#141418', k: v.pink || '#e8a0a8' }); for (const f of ['top', 'back', 'right', 'left']) P.paint('head', wm, [f]); for (const f of ['top', 'back', 'right', 'left', 'front']) { const [w, h] = P.size('hat', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((f !== 'front' || x === 0 || x === 7 || y === 0) && L.nz(P.seed, x, y, f.length) < 0.6) P.put('hat', f, x, y, R(v.wool || '#f4f4f0')[(x + y) % 3 ? 2 : 3]); } }
    if (kind === 'axolotl') { const gl = R(v.gill || '#e84a7a'); for (const f of ['right', 'left']) for (const [x, y] of [[2, 1], [3, 0], [4, 1], [5, 0], [3, 2], [4, 3]]) P.put('hat', f, f === 'right' ? x : 7 - x, y, gl[(x + y) % 2 ? 2 : 4]); for (const x of [0, 1, 6, 7]) P.put('hat', 'front', x, 1, gl[3]); }
    if (kind === 'bee') { for (const p of ['body', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) if (Math.floor((y + (p === 'body' ? 0 : 12)) / 3) % 2 === 1) for (let x = 0; x < w; x++) P.put(p, f, x, y, R('#2a2018')[f === 'front' ? 3 : 4]); } for (let y = 0; y < 8; y++) for (const x of [0, 1, 6, 7]) P.put('jacket', 'back', x, y, R('#d8f0ff')[(y % 3 === 2 ? 3 : 1) + (x === 0 || x === 7 ? 1 : 0)]); P.put('hat', 'front', 2, 0, '#2a2018'); P.put('hat', 'front', 5, 0, '#2a2018'); P.put('hat', 'top', 2, 7, '#2a2018'); P.put('hat', 'top', 5, 7, '#2a2018'); P.put('hat', 'top', 2, 6, '#2a2018'); P.put('hat', 'top', 5, 6, '#2a2018'); }
    if (kind === 'unicorn') { const mane = ['#ff5a7a', '#ffb43a', '#ffe14a', '#5ad06a', '#4ab0ff', '#9a6aff']; for (let y = 0; y < 8; y++) for (const x of [3, 4]) { P.put('hat', 'top', x, y, mane[y % 6]); P.put('hat', 'back', x, y, mane[(y + 2) % 6]); } P.put('hat', 'front', 3, 0, '#ffe68a'); P.put('hat', 'front', 4, 0, '#f5c542'); P.put('hat', 'top', 3, 7, '#ffe68a'); P.put('hat', 'top', 4, 6, '#f5c542'); }
    if (kind === 'dino' || kind === 'shark') { const sp = R(v.c2 || '#e84a3a'); for (let y = 0; y < 8; y++) { P.put('hat', 'top', 3, y, sp[y % 2 ? 3 : 2]); P.put('hat', 'back', 3, y, sp[3]); } for (let y = 0; y < 10; y += 2) P.put('jacket', 'back', 3, y, sp[3]); }
    if (kind === 'lion') { const mn = R(v.mane || '#b8601a'); for (const f of ['front', 'right', 'left', 'top', 'back']) { const [w, h] = P.size('hat', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f !== 'front' || x === 0 || x === 7 || y === 0 || y === 7 || ((x === 1 || x === 6) && y > 4)) if (L.nz(P.seed, x, y, f.length + 9) < 0.8) P.put('hat', f, x, y, mn[(x + y) % 3 ? 3 : 4]); } }
    const ears = v.ears || { cat: 'catears', dog: 'bearears', wolf: 'catears', fox: 'foxears', bear: 'bearears', panda: 'bearears', tiger: 'catears', rabbit: 'bunnyears', raccoon: 'catears', koala: 'mouseears', hamster: 'mouseears', monkey: 'mouseears', pig: 'catears', cow: 'horns', unicorn: 'catears', lion: null }[kind];
    if (ears) L.hat(P, ears, { c: v.earC || (kind === 'panda' || kind === 'koala' ? (v.spots || '#2a2a2a') : fur), inner: v.pink || '#ffb0c8' });
    if (kind === 'cow') L.hat(P, 'horns', { c: '#e8e0d0' });
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- кигуруми: лицо человека в капюшоне-звере ----------
  B.kigu = function (P, v) {
    const sk = v.skin || '#f4cfb2', fur = v.fur || '#f2a23b', c2 = v.c2 || '#fff1dc', FR = R(fur), CR = R(c2);
    L.body(P, sk);
    const fm = L.m('fur', fur, { salt: 121 });
    for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, fm);
    for (let y = 2; y < 11; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, CR[(y === 2 ? 2 : y > 8 ? 4 : 3) + (x === 2 || x === 5 ? 1 : 0)]);
    if (v.stripes) { const sr = R(v.stripes); for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((y + (x >> 1)) % 4 === 0 && !(p === 'body' && f === 'front' && x > 1 && x < 6)) P.put(p, f, x, y, sr[f === 'front' ? 3 : 4]); } }
    if (v.spots) { const sm = R(v.spots); for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, (x >> 1) + f.length * 3, (y >> 1) + p.length * 5, 122) < 0.22 && !(p === 'body' && f === 'front' && x > 1 && x < 6)) P.put(p, f, x, y, sm[3]); } }
    for (const p of ['rarm', 'larm', 'rleg', 'lleg']) { for (const y of [10, 11]) P.ring(p, y, (x, f) => CR[(f === 'front' ? 3 : 4) + (y === 11 ? 1 : 0)]); }
    for (const p of ['rleg', 'lleg']) P.paint(p, L.m('fur', c2), ['bottom']);
    L.hair(P, v.hs || 'fringe', v.hair || '#6b3a1e', { skin: sk });
    L.face(P, { skin: sk, eyes: v.eyes || '#3a6ad0', eyeKind: v.ek || 'cute', mouth: v.mouth || 'smile', hair: v.hair || '#6b3a1e', blush: v.blush === false ? null : '#f49aa8' });
    // капюшон-голова зверя
    const hm = L.m('fur', fur, { salt: 123 });
    P.paint('hat', hm, ['top', 'back', 'right', 'left']);
    for (let x = 0; x < 8; x++) P.put('hat', 'front', x, 0, FR[2]);
    for (let y = 0; y < 8; y++) { P.put('hat', 'front', 0, y, FR[y > 5 ? 4 : 3]); P.put('hat', 'front', 7, y, FR[y > 5 ? 4 : 3]); }
    // глаза и мордочка на капюшоне сверху-спереди
    const top = L.ANIMAL_FACES[v.kind] ? true : false;
    for (const x of [1, 6]) { P.put('hat', 'top', x, 6, '#141418'); P.put('hat', 'top', x, 5, '#f4f6fb'); }
    if (v.kind === 'dino' || v.kind === 'shark' || v.kind === 'dragon') { for (let x = 1; x < 7; x++) P.put('hat', 'front', x, 1, x % 2 ? '#f4f4f0' : FR[4]); const sp = R(v.c3 || c2); for (let y = 0; y < 8; y++) { P.put('hat', 'top', 3, y, sp[2 + (y % 2)]); P.put('hat', 'back', 3, y, sp[3]); P.put('jacket', 'back', 3, y + 1, sp[3]); } }
    const ears = { cat: 'catears', fox: 'foxears', bear: 'bearears', panda: 'bearears', tiger: 'catears', rabbit: 'bunnyears', dog: 'bearears', wolf: 'catears', unicorn: 'catears', mouse: 'mouseears', koala: 'mouseears', pig: 'catears', cow: 'horns', dragon: 'horns', raccoon: 'catears', reindeer: 'antlers', sheep: 'mouseears', lion: 'bearears' }[v.kind];
    if (ears) L.hat(P, ears, { c: v.earC || fur, inner: v.inner || '#ffb0c8', nose: v.kind === 'reindeer' });
    if (v.kind === 'unicorn') { P.put('hat', 'front', 3, 0, '#ffe68a'); P.put('hat', 'front', 4, 0, '#f5c542'); const mane = ['#ff5a7a', '#ffb43a', '#ffe14a', '#5ad06a', '#4ab0ff', '#9a6aff']; for (let y = 0; y < 8; y++) { P.put('hat', 'back', 3, y, mane[y % 6]); P.put('hat', 'back', 4, y, mane[(y + 1) % 6]); } }
    if (v.kind === 'bee') { for (const y of [3, 6, 9]) for (const f of S4) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, y, '#2a2018'); } }
    if (v.tail) { const tr = R(v.tail); for (let y = 8; y < 12; y++) { P.put('jacket', 'back', 3, y, tr[3]); P.put('jacket', 'back', 4, y, tr[4]); } }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- житель ----------
  B.villager = function (P, v) {
    const sk = v.skin || '#c8946a', SR = R(sk);
    L.body(P, sk);
    L.top(P, 'robe', { c: v.robe || '#7a5a3a', c2: v.trim || '#4a3424', belt: v.belt || '#3a2a1a', len: 10, skin: sk });
    L.shoes(P, 'shoes', { c: '#3a2a1e' });
    L.hair(P, 'buzz', v.hair || '#4a3424', { skin: sk });
    L.nose(P, sk, 'big');
    P.tpl('head', 'front', ['........', '........', '........', '.HHHHHH.', '.WG..GW.', '........', '........', '........'], { H: v.brow || '#3a2418', W: '#f4f4ec', G: v.eye || '#2a8a3a' });
    K(P, 2, 6, SR[5]); K(P, 5, 6, SR[5]);
    if (v.apron) { const ar = R(v.apron); for (let y = 2; y < 12; y++) for (let x = 1; x < 7; x++) P.put('body', 'front', x, y, ar[(y === 2 ? 2 : 3) + (x === 1 || x === 6 ? 1 : 0)]); for (const lp of ['rpants', 'lpants']) for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) P.put(lp, 'front', x, y, ar[4]); }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- големы ----------
  B.golem = function (P, v) {
    const c = v.c || '#d8d2c8', CR = R(c), mat = v.mat || 'stone';
    const m = L.m(mat, c, { salt: 131 });
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
    // трещины
    for (const [p, f, x, y] of [['body', 'front', 2, 3], ['body', 'front', 3, 4], ['body', 'front', 3, 5], ['body', 'back', 5, 7], ['rarm', 'front', 1, 6], ['lleg', 'front', 2, 4], ['head', 'right', 3, 2]]) P.put(p, f, x, y, CR[6]);
    if (v.vines !== false) { const vn = R(v.vine || '#3a8a2a'); for (const [p, f, x0] of [['body', 'front', 1], ['rarm', 'front', 2], ['lleg', 'left', 1], ['body', 'back', 5], ['head', 'right', 2]]) for (let y = 0; y < 9; y++) if (L.nz(P.seed, x0, y, p.length) < 0.75) P.put(p, f, x0 + (y % 3 === 1 ? 1 : 0), y, vn[(y % 2) + 2]); }
    P.tpl('head', 'front', ['........', '........', '.BBBBBB.', '.WR..RW.', '...NN...', '...NN...', '...NN...', '..mmmm..'], { B: CR[5], W: CR[2], R: v.eye || '#c8281a', N: CR[4], m: CR[5] });
    P.put('head', 'front', 3, 3, CR[3]); P.put('head', 'front', 4, 3, CR[3]);
    if (v.flower) { P.put('rarm', 'front', 1, 10, '#d82a2a'); P.put('rarm', 'front', 2, 10, '#ff4a3a'); P.put('rarm', 'front', 1, 11, '#3a8a2a'); }
    if (v.snow) { const sn = L.m('snow', '#f4f8fc'); for (const p of ['body', 'rleg', 'lleg']) P.paint(p, sn); for (const p of ['rarm', 'larm']) { P.paint(p, L.m('wood', '#6a4422')); } L.hat(P, 'pumpkin'); if (v.noPumpkin) { P.clear('hat'); P.paint('head', sn); P.tpl('head', 'front', ['........', '........', '.KK..KK.', '.KK..KK.', '...OO...', '...OO...', '.K.KK.K.', '..K..K..'], { K: '#1a1a1a', O: '#f08a1a' }); } }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- робот ----------
  B.robot = function (P, v) {
    const c = v.c || '#8a949e', c2 = v.c2 || '#38d6ff', CR = R(c), AR = R(c2), mat = v.mat || 'metal';
    const m = L.m(mat, c, { salt: 141 });
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
    // панели и заклёпки
    for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let x = 0; x < w; x++) { P.put(p, f, x, 5, CR[5]); } for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) P.put(p, f, x, y, CR[1]); }
    // экран на груди
    const scr = v.screen || 'heart';
    P.tpl('body', 'front', ['FFFFFF', 'F....F', 'F....F', 'F....F', 'F....F', 'FFFFFF'], { F: CR[6] }, 1, 1);
    for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, AR[5 + ((x + y) % 2 ? 0 : 1)]);
    const ic = L.ICON[scr]; if (ic) for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (ic[y][x] === 'X' && x > 0 && y < 4) P.put('body', 'front', 1 + x, 2 + y, AR[1 + (y > 2 ? 1 : 0)]);
    for (const y of [8, 9]) for (let x = 1; x < 7; x++) P.put('body', 'front', x, y, (x % 2) ? CR[5] : CR[3]);
    P.put('body', 'front', 6, 10, '#ff3a3a'); P.put('body', 'front', 5, 10, '#3aff6a');
    // суставы
    for (const p of ['rarm', 'larm', 'rleg', 'lleg']) P.ring(p, 6, (x, f) => CR[6]);
    for (const a of ['rarm', 'larm']) { P.ring(a, 10, (x, f) => AR[3]); P.ring(a, 11, (x, f) => CR[5]); }
    for (const l of ['rleg', 'lleg']) { P.ring(l, 10, (x, f) => CR[4]); P.ring(l, 11, (x, f) => CR[6]); }
    // голова
    const hk = v.head || 'visor';
    if (hk === 'visor') { L.eyes(P, 'visor', c2, { row: 4 }); for (let x = 1; x < 7; x++) K(P, x, 6, x % 2 ? CR[5] : CR[4]); }
    else if (hk === 'tv') { for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) K(P, x, y, AR[(y === 1 ? 5 : 6)]); P.tpl('head', 'front', ['......', '......', '.E..E.', '......', '.M..M.', '..MM..'], { E: AR[0], M: AR[1] }, 1, 1); for (let x = 0; x < 8; x++) { K(P, x, 0, CR[2]); K(P, x, 7, CR[5]); } for (let y = 0; y < 8; y++) { K(P, 0, y, CR[3]); K(P, 7, y, CR[4]); } K(P, 6, 7, '#ff3a3a'); }
    else if (hk === 'round') { P.tpl('head', 'front', ['........', '........', '.EEe.EE.', '.EeE.Ee.', '........', '..MMMM..', '..M..M..', '........'], { E: AR[2], e: AR[0], M: CR[6] }); }
    else if (hk === 'cyclops') { P.tpl('head', 'front', ['........', '..FFFF..', '.FAAeAF.', '.FAeeAF.', '..FFFF..', '........', '.MMMMMM.', '........'], { F: CR[6], A: AR[3], e: AR[0], M: CR[5] }); }
    // антенна
    if (v.antenna !== false) { P.put('hat', 'top', 3, 3, CR[3]); P.put('hat', 'top', 4, 4, CR[4]); P.put('hat', 'top', 3, 4, CR[2]); P.put('hat', 'front', 3, 0, '#ff3a3a'); P.put('hat', 'front', 4, 0, CR[3]); }
    for (const f of ['right', 'left']) { P.put('hat', f, 3, 3, CR[2]); P.put('hat', f, 4, 3, CR[3]); P.put('hat', f, 3, 4, CR[4]); P.put('hat', f, 4, 4, AR[2]); }
    if (v.jet) for (let y = 2; y < 10; y++) for (const x of [1, 2, 5, 6]) P.put('jacket', 'back', x, y, y > 7 ? (y === 9 ? '#ff8a1c' : CR[5]) : CR[(x === 1 || x === 5) ? 2 : 3]);
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // киборг: половина лица — металл и красный глаз
  B.x_cyborg = function (P, v) {
    const mr = R('#9aa2ac');
    for (let y = 0; y < 8; y++) for (let x = 4; x < 8; x++) if (!(y < 2)) K(P, x, y, mr[(x === 4 ? 4 : 3) + (y === 7 ? 1 : 0) - (x === 6 && y === 2 ? 2 : 0)]);
    K(P, 5, 4, '#ff2a2a'); K(P, 6, 4, '#ff8a8a'); K(P, 4, 3, '#3a3e48'); K(P, 4, 5, '#3a3e48');
    for (let y = 0; y < 12; y++) P.put('larm', 'front', 1, y, mr[2]), P.put('larm', 'front', 2, y, mr[4]), P.put('larm', 'left', 1, y, mr[3]);
    P.put('larm', 'front', 1, 6, '#ff2a2a');
  };
  B.x_stethoscope = function (P) { for (const [x, y] of [[1, 0], [1, 1], [1, 2], [2, 3], [2, 4], [6, 0], [6, 1], [6, 2], [5, 3], [5, 4]]) P.put('jacket', 'front', x, y, '#2a2a30'); P.put('jacket', 'front', 3, 5, '#c8ccd6'); P.put('jacket', 'front', 4, 5, '#c8ccd6'); P.put('jacket', 'front', 3, 6, '#9aa0aa'); };
  B.x_reflect = function (P, v) { const y1 = R('#e8f040'), sv = R('#e8ecf0'); for (const f of S4) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) { P.put('body', f, x, 6, sv[2]); P.put('body', f, x, 7, y1[3]); } } for (const a of ['rarm', 'larm', 'rleg', 'lleg']) { P.ring(a, a.endsWith('arm') ? 7 : 6, (x, f) => sv[2]); P.ring(a, a.endsWith('arm') ? 8 : 7, (x, f) => y1[3]); } };
  B.x_vest = function (P, v) { const o = R(v.vestC || '#ff7a1a'), sv = R('#e8ecf0'); for (const f of ['front', 'back']) for (let y = 0; y < 11; y++) for (let x = 0; x < 8; x++) if (f === 'back' || x < 3 || x > 4) P.put('jacket', f, x, y, (y === 4 || y === 8) ? sv[2] : o[(y < 1 ? 2 : 3) + (x === 0 || x === 7 ? 1 : 0)]); for (const f of ['right', 'left']) for (let y = 0; y < 11; y++) for (let x = 0; x < 4; x++) P.put('jacket', f, x, y, (y === 4 || y === 8) ? sv[3] : o[4]); };
  B.x_lamp = function (P) { P.put('hat', 'front', 3, 1, '#fff8c0'); P.put('hat', 'front', 4, 1, '#ffe680'); P.put('hat', 'front', 3, 2, '#c8a040'); P.put('hat', 'front', 4, 2, '#a88030'); };
  B.x_guitar = function (P) { const g = R('#c8641a'); for (let i = 0; i < 8; i++) P.put('jacket', 'front', i, 2 + i, '#2a1a10'); for (let y = 7; y < 12; y++) for (let x = 3; x < 7; x++) P.put('jacket', 'front', x, y, g[(x + y) % 3 ? 3 : 2]); P.put('jacket', 'front', 4, 9, '#2a1a10'); P.put('jacket', 'front', 5, 9, '#2a1a10'); for (let y = 0; y < 6; y++) P.put('jacket', 'front', y > 2 ? 2 : 1, y, '#6a4422'); };
  B.x_paint = function (P) { for (const [p, f, x, y, c] of [['body', 'front', 1, 3, '#ff3a3a'], ['body', 'front', 5, 6, '#3a8aff'], ['body', 'front', 2, 8, '#ffd23a'], ['body', 'front', 6, 9, '#3aff6a'], ['rarm', 'front', 2, 8, '#ff3a3a'], ['larm', 'front', 1, 5, '#a83aff'], ['rleg', 'front', 1, 3, '#3a8aff']]) P.put(p, f, x, y, c); };
  B.x_sash = function (P, v) { const s = R(v.sash || '#d62828'); for (let y = 0; y < 12; y++) { const x = Math.round(y * 7 / 11); P.put('body', 'front', x, y, s[3]); if (x + 1 < 8) P.put('body', 'front', x + 1, y, s[4]); P.put('body', 'back', 7 - x, y, s[4]); } if (v.medal) { P.put('body', 'front', 2, 3, '#f5c542'); P.put('body', 'front', 2, 4, '#c08a1a'); } };
  B.x_bolts = function (P) { for (const f of ['right', 'left']) { P.put('body', f, 1, 0, '#9aa2ac'); P.put('body', f, 2, 0, '#c8ccd6'); P.put('jacket', f, 1, 0, '#9aa2ac'); } };
  B.x_stitches = function (P) { for (let x = 1; x < 7; x++) P.put('head', 'front', x, 2, x % 2 ? '#2a1a1a' : '#5a3a3a'); for (const x of [2, 4, 6]) P.put('head', 'front', x, 1, '#2a1a1a'); };
  B.x_ornaments = function (P) { const cs = ['#ff3a3a', '#ffd23a', '#3a8aff', '#ff6fb5', '#f4f4f4']; let i = 0; for (const [p, f] of [['body', 'front'], ['body', 'back'], ['rarm', 'front'], ['larm', 'front'], ['rleg', 'front'], ['lleg', 'front']]) { const [w, h] = P.size(p, f); for (let y = 1; y < h; y += 3) for (let x = (y % 2); x < w; x += 3) P.put(p, f, x, y, cs[(i++) % cs.length]); } for (let y = 0; y < 12; y++) { const x = (y * 3) % 8; P.put('jacket', 'front', x, y, '#f5c542'); } };
  B.x_icing = function (P) { const w = '#fbf6ee'; for (const [p, f] of [['rarm', 'front'], ['larm', 'front'], ['rleg', 'front'], ['lleg', 'front']]) for (let x = 0; x < 4; x++) { P.put(p, f, x, 7, x % 2 ? w : '#e8dccc'); } for (const y of [3, 6]) { P.put('body', 'front', 3, y, '#ff3a3a'); P.put('body', 'front', 4, y, '#d82a2a'); } for (let x = 0; x < 8; x++) P.put('body', 'front', x, 0, x % 2 ? w : '#e8dccc'); };
  B.x_tail = function (P, v) { const t = R(v.tailC || '#d82a2a'); for (let y = 6; y < 12; y++) P.put('jacket', 'back', 3 + (y > 9 ? 1 : 0), y, t[3]); P.put('jacket', 'back', 4, 11, t[1]); };
  B.x_wingsBat = function (P) { const w = R('#2a1a2a'); for (let y = 0; y < 10; y++) for (const x of [0, 1, 6, 7]) if (y < 9 - (x === 0 || x === 7 ? 3 : 0)) P.put('jacket', 'back', x, y, w[(y % 3 === 2 ? 4 : 3)]); };
  B.x_bandage = function (P) { for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) if (y % 3 === 0) for (let x = 0; x < w; x++) P.tone(p, f, x, y, 1); } };
  B.x_sweat = function (P, v) { L.hat(P, 'headband', { c: v.bandC || '#f4f4f4' }); for (const a of ['rsleeve', 'lsleeve']) P.ring(a, 9, (x, f) => R(v.bandC || '#f4f4f4')[3]); };
  B.x_badge = function (P, v) { L.icon(P, 'body', 'front', v.badge || 'star', v.badgeC || '#f5c542', 4, 1); };

  // ---------- еда-персонажи ----------
  B.food = function (P, v) {
    const k = v.kind, sk = v.skin || '#f4cfb2';
    const face = (o) => { L.eyes(P, o && o.eyes || 'cute', '#3a2a1a', { skin: sk }); L.mouth(P, o && o.mouth || 'smile', { skin: v.faceSkin || sk }); if (!o || o.blush !== false) L.blush(P, '#ff8aa0'); };
    const all = (m) => { for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); };
    const limbs = (c) => { for (const p of ['rarm', 'larm', 'rleg', 'lleg']) P.paint(p, L.m('cloth', c)); };
    switch (k) {
      case 'watermelon': {
        const rind = L.m('stripes', '#2e8a2e', { c2: '#5ac04a', w: 1, salt: 151 });
        P.paint('head', L.m('vstripes', '#2e8a2e', { c2: '#5ac04a', w: 1 })); for (let y = 1; y < 8; y++) for (let x = 1; x < 7; x++) K(P, x, y, y === 1 ? '#f0f0d0' : R('#e83a4a')[3 + (y > 5 ? 1 : 0)]);
        for (const [x, y] of [[2, 6], [5, 6], [3, 7]]) K(P, x, y, '#1a1a1a');
        P.paint('body', L.m('cloth', '#e83a4a', { salt: 152 })); for (const [x, y] of [[1, 2], [4, 3], [6, 5], [2, 7], [5, 9], [3, 10], [1, 10]]) P.put('body', 'front', x, y, '#1a1a1a'); for (const [x, y] of [[2, 3], [5, 6], [6, 9]]) P.put('body', 'back', x, y, '#1a1a1a');
        for (const p of ['rarm', 'larm', 'rleg', 'lleg']) P.paint(p, rind);
        for (const f of L.SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) { P.put('body', f, x, 0, '#f0f0d0'); P.put('body', f, x, 11, '#2e8a2e'); } }
        L.eyes(P, 'cute', '#1a1a1a', { row: 4 }); L.mouth(P, 'smile', { skin: '#e83a4a' }); break;
      }
      case 'burger': {
        const bun = L.m('cloth', '#d8963a', { salt: 153 }); P.paint('head', bun); for (const [x, y] of [[1, 0], [4, 1], [6, 0], [2, 2], [5, 2]]) { K(P, x, y, '#fff4d8', 'head', 'top'); K(P, x, y, '#fff4d8', 'head', 'front'); }
        for (let x = 0; x < 8; x++) for (const f of L.SIDES) { P.put('head', f, x, 7, R('#5ac03a')[x % 2 ? 2 : 3]); }
        const rows = ['#5ac03a', '#ffd23a', '#6a3a1e', '#6a3a1e', '#d83a2a', '#d8963a']; for (const f of L.SIDES) { const [w] = P.size('body', f); for (let y = 0; y < 12; y++) for (let x = 0; x < w; x++) P.put('body', f, x, y, R(rows[Math.min(5, Math.floor(y / 2))])[3 + (f === 'front' ? 0 : 1) + (y % 2)]); }
        limbs('#d8963a'); face(); break;
      }
      case 'pizza': {
        L.body(P, sk); P.paint('head', L.m('cloth', '#ffcf5a', { salt: 154 })); for (const [x, y] of [[1, 1], [5, 1], [3, 6], [6, 6], [1, 6]]) { K(P, x, y, '#c8301a'); K(P, x + 1, y, '#a82a14'); }
        for (const f of L.SIDES) for (let x = 0; x < 8; x++) P.put('head', f, x, 0, R('#c8843a')[3]);
        P.paint('body', L.m('cloth', '#ffcf5a', { salt: 155 })); for (const [x, y] of [[1, 2], [5, 4], [2, 7], [6, 9], [3, 10]]) { P.put('body', 'front', x, y, '#c8301a'); P.put('body', 'front', x + 1, y, '#a82a14'); P.put('body', 'front', x, y + 1, '#a82a14'); }
        for (const [x, y] of [[4, 1], [1, 5], [5, 7]]) P.put('body', 'front', x, y, '#3a8a2a');
        limbs('#c8843a'); face(); break;
      }
      case 'banana': { const m = L.m('cloth', '#ffe14a', { salt: 156 }); all(m); for (const p of ['head']) for (const f of L.SIDES) P.put(p, f, 3, 0, '#5a4a1a'); for (let y = 0; y < 12; y++) { P.put('body', 'front', 1, y, R('#ffe14a')[4]); P.put('body', 'front', 6, y, R('#ffe14a')[4]); } P.put('hat', 'top', 3, 3, '#3a2a10'); P.put('hat', 'top', 4, 3, '#5a4a1a'); face(); break; }
      case 'carrot': { const m = L.m('cloth', '#f08a1a', { salt: 157 }); all(m); for (const p of ['head', 'body', 'rleg', 'lleg']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 1; y < h; y += 3) P.put(p, f, (y + p.length) % w, y, R('#f08a1a')[5]); } const lf = R('#3aa82a'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) P.put('hat', 'top', x, y, lf[2 + (x % 3)]); for (const f of L.SIDES) for (let x = 0; x < 8; x += 2) P.put('hat', f, x, 0, lf[3]); face(); break; }
      case 'strawberry': { const m = L.m('cloth', '#e8283a', { salt: 158 }); all(m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y * 3) % 5 === 0 && !(p === 'head' && f === 'front' && y > 2)) P.put(p, f, x, y, '#ffe68a'); } const lf = R('#3aa82a'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.put('head', 'top', x, y, lf[2 + ((x + y) % 3)]); for (const f of L.SIDES) for (let x = 0; x < 8; x++) if (x % 2 === 0) { P.put('hat', f, x, 0, lf[3]); P.put('hat', f, x, 1, lf[4]); } face(); break; }
      case 'donut': { L.body(P, sk); const d = L.m('cloth', '#d8963a', { salt: 159 }); P.paint('head', d); const ic = v.icing || '#ff7ab0'; for (const f of ['top', 'front', 'back', 'right', 'left']) { const [w, h] = P.size('head', f); for (let y = 0; y < (f === 'top' ? h : 3); y++) for (let x = 0; x < w; x++) if (f === 'top' || y < 2 || (x + y) % 3) P.put('head', f, x, y, R(ic)[f === 'top' ? 2 : 3]); } for (const [x, y, c] of [[1, 1, '#ffffff'], [3, 4, '#3a8aff'], [6, 2, '#ffd23a'], [2, 6, '#3aff6a'], [5, 5, '#ff3a3a']]) P.put('head', 'top', x, y, c); for (let y = 3; y < 5; y++) for (let x = 3; x < 5; x++) P.put('head', 'top', x, y, R('#8a5a2a')[4]); L.top(P, 'tee', { c: ic, skin: sk, logo: 'heart', logoC: '#ffffff' }); L.bottom(P, 'shorts', { c: '#7a4a24', skin: sk }); L.shoes(P, 'sneakers', { c: ic }); face(); break; }
      case 'icecream': { L.body(P, sk); P.paint('head', L.m('cloth', v.scoop || '#ffb0cc', { salt: 160 })); for (const f of L.SIDES) for (let x = 0; x < 8; x++) { P.put('hat', f, x, 7, R(v.scoop || '#ffb0cc')[x % 2 ? 2 : 3]); if (x % 3 === 0) P.put('hat', f, x, 6, R(v.scoop || '#ffb0cc')[3]); } P.put('hat', 'top', 3, 3, '#d8283a'); P.put('hat', 'top', 4, 3, '#a81a2a'); P.put('hat', 'top', 4, 2, '#3a8a2a'); const cone = L.m('wood', '#d8a050', { salt: 161 }); P.paint('body', cone); for (const p of ['rleg', 'lleg']) P.paint(p, cone); for (const f of L.SIDES) { const [w] = P.size('body', f); for (let y = 0; y < 12; y++) for (let x = 0; x < w; x++) if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) P.put('body', f, x, y, R('#d8a050')[5]); } limbs('#d8a050'); for (const a of ['rarm', 'larm']) P.paint(a, L.m('cloth', v.scoop || '#ffb0cc'), 'all', 0, 3); face(); break; }
      case 'cupcake': { L.body(P, sk); P.paint('head', L.m('cloth', v.cream || '#f4e8ff', { salt: 162 })); for (const [x, y, c] of [[1, 1, '#ff3a8a'], [4, 0, '#3aa8ff'], [6, 2, '#ffd23a'], [2, 2, '#3aff6a']]) K(P, x, y, c); P.put('hat', 'top', 3, 3, '#d8283a'); P.put('hat', 'top', 4, 3, '#a81a2a'); P.paint('body', L.m('vstripes', v.wrap || '#ff7ab0', { c2: L.hue(v.wrap || '#ff7ab0', 0, 0, -0.12), w: 1 })); L.bottom(P, 'pants', { c: v.wrap || '#ff7ab0', skin: sk }); limbs(v.wrap || '#ff7ab0'); for (const a of ['rarm', 'larm']) P.paint(a, L.m('skin', sk), 'all', 11, 11); face(); break; }
      case 'sushi': { L.body(P, sk); P.paint('head', L.m('cloth', '#f6f4ee', { salt: 163 })); for (const f of L.SIDES) for (let x = 0; x < 8; x++) { P.put('hat', f, x, 0, R('#ff8a5a')[2]); P.put('hat', f, x, 1, R('#ff8a5a')[(x % 2) ? 3 : 2]); } P.paint('hat', L.m('cloth', '#ff8a5a'), ['top']); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 3 === 0) P.put('hat', 'top', x, y, '#ffd0b8'); P.paint('body', L.m('cloth', '#1e2a1e', { salt: 164 })); for (let x = 0; x < 8; x++) P.put('body', 'front', x, 5, '#2a3a2a'); limbs('#f6f4ee'); face(); break; }
      case 'hotdog': { L.body(P, sk); L.top(P, 'long', { c: '#d8963a', skin: sk }); for (let y = 0; y < 12; y++) for (const x of [3, 4]) P.put('body', 'front', x, y, R('#c8402a')[3 + (x === 4 ? 1 : 0)]); for (let y = 1; y < 12; y += 2) P.put('body', 'front', 3 + (y % 4 === 1 ? 0 : 1), y, '#ffd23a'); L.bottom(P, 'pants', { c: '#d8963a', skin: sk }); L.shoes(P, 'sneakers', { c: '#c8402a' }); L.hair(P, 'short', '#c8402a', { skin: sk }); face({ eyes: 'normal' }); L.hat(P, 'cap', { c: '#ffd23a', c2: '#c8402a' }); break; }
      case 'cookie': { const m = L.m('stone', '#c8884a', { salt: 165 }); all(m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x, y, p.length * 7 + f.length) < 0.1 && !(p === 'head' && f === 'front' && y > 2)) P.put(p, f, x, y, '#4a2a14'); } face(); break; }
      case 'toast': { const m = L.m('cloth', '#f0d090', { salt: 166 }); all(m); for (const p of ['head', 'body']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x === 0 || x === w - 1 || (p === 'head' && y === 0)) P.put(p, f, x, y, R('#b8742a')[3]); } P.paint('head', L.m('cloth', '#b8742a'), ['top']); for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, R('#ffe14a')[(x + y) % 3 ? 2 : 3]); face(); break; }
      case 'avocado': { L.body(P, sk); P.paint('head', L.m('cloth', '#3a6a1e', { salt: 167 })); for (let y = 1; y < 8; y++) for (let x = 1; x < 7; x++) K(P, x, y, R('#c8e070')[3 + (y > 5 ? 1 : 0)]); P.paint('body', L.m('cloth', '#c8e070', { salt: 168 })); for (let y = 4; y < 9; y++) for (let x = 2; x < 6; x++) P.put('body', 'front', x, y, R('#8a5a2a')[(x === 2 || y === 4) ? 2 : 4]); limbs('#3a6a1e'); L.eyes(P, 'cute', '#1a1a1a'); L.mouth(P, 'smile', { skin: '#c8e070' }); L.blush(P, '#ff8aa0'); break; }
      case 'egg': { const m = L.m('cloth', '#f8f6f0', { salt: 169 }); all(m); for (let y = 2; y < 9; y++) for (let x = 1; x < 7; x++) if (Math.hypot(x - 3.5, y - 5.5) < 3.2) P.put('body', 'front', x, y, R('#ffc21a')[Math.hypot(x - 3, y - 5) < 1.5 ? 2 : 3]); face(); break; }
      case 'cheese': { const m = L.m('cloth', '#ffd23a', { salt: 170 }); all(m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x >> 1, y >> 1, p.length + f.length * 9) < 0.12 && !(p === 'head' && f === 'front' && y > 2)) P.put(p, f, x, y, R('#ffd23a')[5]); } face(); break; }
      case 'pineapple': { const m = L.m('scales', '#f0b82a', { salt: 171 }); all(m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y) % 3 === 0 && !(p === 'head' && f === 'front' && y > 2)) P.put(p, f, x, y, R('#a86a1a')[3]); } const lf = R('#3aa82a'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x * y) % 3 !== 1) P.put('hat', 'top', x, y, lf[2 + (x % 3)]); for (const f of L.SIDES) for (let x = 0; x < 8; x++) if (x % 2) P.put('hat', f, x, 0, lf[3]); face(); break; }
      case 'broccoli': { L.body(P, sk); P.paint('head', L.m('leaf', '#3a9a2a', { salt: 172 })); for (let y = 2; y < 8; y++) for (let x = 1; x < 7; x++) K(P, x, y, R('#8ad06a')[3]); const lm = L.m('leaf', '#3a9a2a'); P.paint('hat', lm, ['top', 'back', 'right', 'left']); for (let x = 0; x < 8; x++) P.put('hat', 'front', x, 0, R('#3a9a2a')[2]); P.paint('body', L.m('cloth', '#8ad06a', { salt: 173 })); limbs('#6ab04a'); L.eyes(P, 'cute', '#1a1a1a'); L.mouth(P, 'smile', { skin: '#8ad06a' }); break; }
      case 'popcorn': { L.body(P, sk); P.paint('body', L.m('vstripes', '#e8283a', { c2: '#f8f8f8', w: 1, salt: 174 })); L.bottom(P, 'pants', { c: '#e8283a', skin: sk }); limbs('#f8f8f8'); for (const a of ['rarm', 'larm']) P.paint(a, L.m('skin', sk), 'all', 11, 11); P.paint('head', L.m('skin', sk)); L.hair(P, 'afro', '#fff4c8', { skin: sk }); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (L.nz(P.seed, x, y, 175) < 0.2) P.put('hat', 'top', x, y, '#ffd23a'); L.face(P, { skin: sk, eyeKind: 'big', eyes: '#3a2a1a', mouth: 'grin', blush: true }); break; }
      case 'cake': { L.body(P, sk); P.paint('head', L.m('cloth', '#fff0f4', { salt: 176 })); for (const f of L.SIDES) for (let x = 0; x < 8; x++) { P.put('head', f, x, 0, '#fff8fa'); P.put('head', f, x, 1, x % 2 ? '#fff8fa' : R('#ff7ab0')[3]); } P.paint('head', L.m('cloth', '#fff8fa'), ['top']); P.put('hat', 'top', 3, 3, '#ff3a3a'); P.put('hat', 'top', 4, 4, '#d82a2a'); P.paint('body', L.m('stripes', '#c87a3a', { c2: '#fff0f4', w: 2, salt: 177 })); limbs('#fff0f4'); face(); break; }
      default: break;
    }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- странные и смешные ----------
  B.weird = function (P, v) {
    const k = v.kind, sk = v.skin || '#e8b892';
    const person = (top, bot) => { L.body(P, sk); L.bottom(P, bot && bot.k || 'jeans', Object.assign({ c: '#2c3e66', skin: sk }, bot || {})); L.top(P, top && top.k || 'tee', Object.assign({ c: '#3a7bd5', skin: sk }, top || {})); L.shoes(P, 'sneakers', { c: '#3a3a3a' }); };
    const blockHead = (cols, mat) => { P.paint('head', L.m(mat || 'stone', cols)); };
    switch (k) {
      case 'cat_sandwich': {
        person({ k: 'tee', c: '#f0d090' }, { k: 'pants', c: '#c8884a' });
        const sand = ['#f0d090', '#5ac03a', '#ffd23a', '#e87a8a', '#5ac03a', '#f0d090']; for (const f of L.SIDES) { const [w] = P.size('body', f); for (let y = 0; y < 12; y++) for (let x = 0; x < w; x++) P.put('body', f, x, y, R(sand[Math.floor(y / 2)])[3 + (f === 'front' ? 0 : 1) + (y % 2 && x % 3 === 0 ? 1 : 0)]); }
        P.paint('head', L.m('fur', '#f2a23b', { salt: 181 })); P.tpl('head', 'front', ['........', '........', '........', '.ip..pi.', '.wp..pw.', '...kk...', '..wwww..', '..w..w..'], { w: '#fff1dc', p: '#141418', i: '#3aa84a', k: '#f08aa8' });
        for (const f of ['top', 'back', 'right', 'left']) P.paint('hat', L.m('cloth', '#f0d090', { salt: 182 }), [f]); for (let x = 0; x < 8; x++) P.put('hat', 'front', x, 0, R('#b8742a')[3]); for (let y = 0; y < 8; y++) { P.put('hat', 'front', 0, y, R('#b8742a')[3]); P.put('hat', 'front', 7, y, R('#b8742a')[4]); }
        for (let y = 0; y < 8; y++) for (const f of ['right', 'left']) P.put('hat', f, f === 'right' ? 7 : 0, y, R('#b8742a')[4]);
        L.hat(P, 'catears', { c: '#f2a23b' }); break;
      }
      case 'tv': { person({ k: 'suit', c: '#2a2a30' }, { k: 'pants', c: '#2a2a30' }); P.paint('head', L.m('metal', '#4a4a52')); for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) K(P, x, y, v.screen === 'static' ? (L.nz(P.seed, x, y, 183) < 0.5 ? '#e8e8e8' : '#5a5a5a') : R('#2a6ad8')[4 + ((x + y) % 2)]); if (v.screen !== 'static') { K(P, 2, 3, '#ffffff'); K(P, 5, 3, '#ffffff'); K(P, 2, 5, '#ffffff'); K(P, 3, 6, '#ffffff'); K(P, 4, 6, '#ffffff'); K(P, 5, 5, '#ffffff'); } P.put('hat', 'top', 2, 3, '#9aa0aa'); P.put('hat', 'top', 1, 2, '#9aa0aa'); P.put('hat', 'top', 5, 3, '#9aa0aa'); P.put('hat', 'top', 6, 2, '#9aa0aa'); K(P, 6, 7, '#ff3a3a'); break; }
      case 'cactus': { const m = L.m('cloth', '#4a9a3a', { salt: 184 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y * 2) % 4 === 0) P.put(p, f, x, y, '#f4f0c8'); } for (let y = 0; y < 12; y++) { P.put('body', 'front', 2, y, R('#4a9a3a')[4]); P.put('body', 'front', 5, y, R('#4a9a3a')[4]); } P.tpl('head', 'front', ['........', '........', '........', '.DW..DW.', '.DD..DD.', '........', '..DDDD..', '........'], { D: '#1a2a12', W: '#ffffff' }); for (const [x, y, c] of [[3, 3, '#ff5a9a'], [4, 3, '#ff8ab8'], [3, 4, '#ff8ab8'], [4, 4, '#ffd23a']]) P.put('hat', 'top', x, y, c); L.pot && 0; for (const p of ['rleg', 'lleg']) P.paint(p, L.m('cloth', '#c8643a'), 'all', 6, 11); break; }
      case 'box': { person({ k: 'tee', c: v.c || '#3a7bd5' }, {}); P.paint('head', L.m('wood', '#c8a06a', { salt: 185 })); for (const f of L.SIDES) for (let y = 0; y < 8; y++) { P.put('head', f, 3, y, R('#c8a06a')[4]); } for (let x = 0; x < 8; x++) P.put('head', 'top', x, 4, '#d8c8a0'); P.tpl('head', 'front', ['........', '........', '.KK..KK.', '.K....K.', '........', '.K....K.', '..KKKK..', '........'], { K: '#2a2a2a' }); break; }
      case 'block': {
        const BL = { dirt: ['#8a5a3a', 'stone', '#5ac03a'], tnt: ['#d82a2a', 'cloth', null], diamond: ['#8a8a8a', 'stone', null], chest: ['#a8742a', 'wood', null], log: ['#6a4a2a', 'bark', null], sand: ['#e8d8a0', 'stone', null], snow: ['#f4f8fc', 'snow', null], netherrack: ['#7a2a2a', 'stone', null], pumpkin: ['#e8861a', 'cloth', null], melon: ['#5ac04a', 'vstripes', null], bookshelf: ['#a8742a', 'wood', null], glowstone: ['#f0c86a', 'stone', null], ice: ['#a8d8f4', 'crystal', null], gold: ['#f0c040', 'gold', null], lapis: ['#2a4ab8', 'stone', null], emerald: ['#2ad060', 'crystal', null] };
        const b = BL[v.block] || BL.dirt, m = L.m(b[1], b[0], { salt: 186, c2: v.block === 'melon' ? '#3a8a2a' : null });
        for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
        if (b[2]) { const gm = L.m('leaf', b[2]); P.paint('head', gm, ['top']); for (const f of L.SIDES) for (let x = 0; x < 8; x++) { P.put('head', f, x, 0, R(b[2])[3]); if (L.nz(P.seed, x, 1, f.length) < 0.5) P.put('head', f, x, 1, R(b[2])[4]); } }
        if (v.block === 'tnt') for (const p of ['body', 'head']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let x = 0; x < w; x++) for (let y = Math.floor(h / 2) - 1; y <= Math.floor(h / 2); y++) P.put(p, f, x, y, '#f4f4f4'); if (p === 'body') for (const [x, y] of [[1, 5], [3, 5], [5, 5], [2, 6], [4, 6], [6, 6]]) if (x < w) P.put(p, f, x, y, '#1a1a1a'); }
        if (v.block === 'diamond') for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x >> 1, y >> 1, p.length + f.length) < 0.16) P.put(p, f, x, y, (x + y) % 2 ? '#5af0f0' : '#c8ffff'); }
        if (v.block === 'chest') { for (const f of L.SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 2, '#3a2a1a'); } P.put('body', 'front', 3, 2, '#c8ccd6'); P.put('body', 'front', 4, 2, '#c8ccd6'); P.put('body', 'front', 3, 3, '#9aa0aa'); P.put('body', 'front', 4, 3, '#9aa0aa'); }
        if (v.block === 'bookshelf') for (const p of ['body']) for (const f of L.SIDES) { const [w] = P.size(p, f); for (let y = 1; y < 11; y++) if (y % 5) for (let x = 0; x < w; x++) P.put(p, f, x, y, ['#c62828', '#2a5ad8', '#2e9e4a', '#f5c542', '#7a3fe4'][(x + y) % 5]); }
        if (v.block === 'log') { const ring = R('#b8946a'); P.paint('head', L.m('wood', '#b8946a'), ['top']); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (Math.round(Math.hypot(x - 3.5, y - 3.5)) % 2 === 0) P.put('head', 'top', x, y, ring[4]); }
        L.eyes(P, 'cute', '#141418'); L.mouth(P, 'smile', { skin: b[0] });
        break;
      }
      case 'bulb': { person({ k: 'suit', c: '#3a3a44' }, { k: 'pants', c: '#3a3a44' }); P.paint('head', L.m('glow', '#fff4a8')); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (Math.hypot(x - 3.5, y - 3.5) < 2) K(P, x, y, '#ffffff'); for (const f of L.SIDES) for (let x = 0; x < 8; x++) P.put('head', f, x, 7, R('#9aa0aa')[x % 2 ? 2 : 4]); L.eyes(P, 'dot', '#3a2a10'); L.mouth(P, 'smile', { skin: '#fff4a8' }); break; }
      case 'cube': { person({ k: 'hoodie', c: '#2a2a30' }, { k: 'jeans' }); const cs = ['#ffffff', '#ffd23a', '#ff3a3a', '#ff8a1a', '#2a5ad8', '#2e9e4a']; for (const f of L.ALL) { const [w, h] = P.size('head', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.put('head', f, x, y, (x % 3 === 2 && x < 7) || (y % 3 === 2 && y < 7) ? '#141418' : L.ramp(cs[(Math.floor(x / 3) + Math.floor(y / 3) * 2 + L.ALL.indexOf(f)) % 6])[3]); } break; }
      case 'cloud': { const m = L.m('snow', '#f4f6fa', { salt: 187 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); for (const p of ['hat', 'jacket']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x >> 1, y >> 1, p.length + f.length) < 0.35 && !(p === 'hat' && f === 'front' && y > 1 && y < 7 && x > 0 && x < 7)) P.put(p, f, x, y, '#ffffff'); } L.eyes(P, 'cute', '#3a4a6a'); L.mouth(P, 'smile', { skin: '#dce4f0' }); L.blush(P, '#ffb0c8'); for (const p of ['rleg', 'lleg']) for (const f of L.SIDES) for (let x = 0; x < 4; x++) if ((x + f.length) % 2) P.put(p, f, x, 11, '#7ab0ff'); break; }
      case 'rainbow_man': { const m = L.m('rainbow', '#ff0000', { salt: 188 }); for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); P.paint('head', L.m('skin', sk)); L.hair(P, 'afro', '#ff5a7a', { skin: sk }); for (const f of L.ALL) { const [w, h] = P.size('hat', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (P.get('hat', f, x, y)) P.put('hat', f, x, y, L.hsv((x + y) / 14, 0.7, 0.98)); } L.face(P, { skin: sk, eyeKind: 'big', eyes: '#7a3fe4', mouth: 'grin', blush: true }); L.hat(P, 'sunglasses', { c: '#16161c' }); break; }
      case 'ghost_sheet': { const m = L.m('cloth', '#f4f4f8', { salt: 189 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); for (const p of ['rleg', 'lleg']) for (const f of L.SIDES) for (let x = 0; x < 4; x++) if ((x + f.length) % 2) P.put(p, f, x, 11, '#c8ccd8'); P.tpl('head', 'front', ['........', '........', '.KK..KK.', '.KK..KK.', '........', '...KK...', '...KK...', '........'], { K: '#1a1a22' }); if (v.blush) L.blush(P, '#ffb0c8'); break; }
      case 'duck_suit': { person({ k: 'suit', c: '#2a2a36', tie: '#d82a2a' }, { k: 'pants', c: '#2a2a36' }); P.paint('head', L.m('fur', '#ffe14a', { salt: 190 })); P.tpl('head', 'front', ['........', '........', '........', '.ep..pe.', '........', '.bbbbbb.', '.BBBBBB.', '........'], { e: '#ffffff', p: '#141418', b: '#ff9a1a', B: '#e87a0a' }); for (const a of ['rarm', 'larm']) P.paint(a, L.m('fur', '#ffe14a'), 'all', 11, 11); L.hat(P, 'tophat', {}); break; }
      case 'sock': { const c = v.c || '#e83a5a', m = L.m('knit', c, { salt: 191 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); for (const p of ['body', 'head']) for (const f of L.SIDES) { const [w] = P.size(p, f); for (let x = 0; x < w; x++) P.put(p, f, x, 0, '#f4f4f4'); } for (const p of ['rleg', 'lleg']) P.paint(p, L.m('knit', '#f4f4f4'), 'all', 9, 11); L.eyes(P, 'blank', '#ffffff'); K(P, 2, 4, '#1a1a1a'); K(P, 5, 4, '#1a1a1a'); K(P, 1, 4, '#ffffff'); K(P, 6, 4, '#ffffff'); L.mouth(P, 'open', { skin: c }); break; }
      case 'noob_robot': { B.robot(P, { c: '#3ab0b0', c2: '#ffd23a', head: 'round', screen: 'smile' }); break; }
      case 'penguin_waiter': { B.animal(P, { kind: 'penguin', fur: '#1e1e26', c2: '#f4f4f4', eye: '#141418', beak: '#f0a020' }); L.hat(P, 'collar', { c: '#141418', tag: '#d82a2a' }); for (const y of [4, 6, 8]) P.put('body', 'front', 3, y, '#1e1e26'); P.put('body', 'front', 3, 1, '#d82a2a'); P.put('body', 'front', 4, 1, '#d82a2a'); P.put('body', 'front', 2, 1, '#a81a1a'); P.put('body', 'front', 5, 1, '#a81a1a'); break; }
      default: break;
    }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- монстры и хоррор ----------
  B.monster = function (P, v) {
    const k = v.kind, sk = v.skin || '#e8b892';
    switch (k) {
      case 'mummy': { const m = L.m('cloth', '#e8dcc0', { salt: 201 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of L.ALL) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((y + (x > w / 2 && y % 2 ? 1 : 0) + p.length) % 3 === 0) P.put(p, f, x, y, R('#e8dcc0')[4]); } for (const x of [1, 2, 5, 6]) K(P, x, 4, '#141010'); K(P, 2, 4, v.eye || '#5aff3a'); K(P, 5, 4, v.eye || '#5aff3a'); for (const [p, f, x, y] of [['jacket', 'front', 6, 8], ['jacket', 'front', 6, 9], ['jacket', 'front', 7, 10], ['rsleeve', 'front', 2, 11], ['lpants', 'right', 1, 10]]) P.put(p, f, x, y, '#d8ccb0'); break; }
      case 'vampire': { B.human(P, { skin: '#f2e6ec', hair: '#141418', hs: 'parted', eyes: '#d82a2a', ek: 'normal', mouth: 'fangs', top: { k: 'suit', c: '#1a1a22', tie: '#a81a2a', cape: '#1a1a22' }, bot: { k: 'pants', c: '#1a1a22' }, shoe: { k: 'shoes', c: '#0e0e12' } }); for (let y = 0; y < 12; y++) for (const x of [2, 3, 4, 5]) P.put('jacket', 'back', x, y, R('#a81a2a')[3 + (y > 9 ? 1 : 0)]); for (const f of L.SIDES) for (let x = 0; x < (f === 'front' || f === 'back' ? 8 : 4); x++) P.put('jacket', f, x, 0, R('#a81a2a')[2]); P.put('jacket', 'front', 3, 0, null); P.put('jacket', 'front', 4, 0, null); break; }
      case 'werewolf': { B.animal(P, { kind: 'wolf', fur: v.fur || '#6a5a4a', c2: '#a89878', eye: '#ffd23a', belly: true }); L.bottom(P, 'shorts', { c: '#3a4a6a', skin: v.fur || '#6a5a4a' }); for (const p of ['rleg', 'lleg']) for (const f of L.SIDES) for (let x = 0; x < 4; x++) if ((x + f.length) % 2) P.put(p, f, x, 5, R('#3a4a6a')[5]); for (const p of ['rarm', 'larm']) { P.put(p, 'front', 0, 11, '#f4f0e0'); P.put(p, 'front', 2, 11, '#f4f0e0'); } L.mouth(P, 'fangs', { skin: '#a89878', dark: '#2a1a1a' }); break; }
      case 'frank': { B.human(P, { skin: '#7aa86a', hair: '#1a1a1a', hs: 'buzz', eyes: '#2a2a2a', ek: 'sleepy', mouth: 'stitch', top: { k: 'jacket', c: '#2a2a30', inner: '#5a5a6a' }, bot: { k: 'pants', c: '#2a2a30' }, shoe: { k: 'boots', c: '#1a1a1a' } }); for (let x = 0; x < 8; x++) { P.put('head', 'front', x, 0, '#1a1a1a'); P.put('hat', 'front', x, 0, '#1a1a1a'); } for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.put('hat', 'top', x, y, '#1a1a1a'); B.x_stitches(P); B.x_bolts(P); break; }
      case 'pumpkinhead': { B.human(P, { skin: '#3a2a1a', hs: 'bald', ek: 'none', mouth: 'none', top: { k: 'jacket', c: '#4a2a5a', inner: '#e8861a' }, bot: { k: 'pants', c: '#2a1e2a' }, shoe: { k: 'boots', c: '#1a1a1a' } }); L.hat(P, 'pumpkin'); for (const a of ['rarm', 'larm']) P.paint(a, L.m('cloth', '#1a1a1a'), 'all', 11, 11); for (const [x, y] of [[0, 5], [1, 6], [6, 5], [7, 6]]) P.put('jacket', 'front', x, y + 3, '#3a8a2a'); break; }
      case 'scarecrow': { B.human(P, { skin: '#d8c090', hs: 'bald', ek: 'none', mouth: 'none', top: { k: 'long', c: '#8a5a3a', p2: '#6a3a2a' }, bot: { k: 'pants', c: '#5a6a3a' }, shoe: { k: 'boots', c: '#4a3424' } }); P.paint('head', L.m('cloth', '#d8c090', { salt: 203 })); P.tpl('head', 'front', ['........', '........', '.KK..KK.', '.KK..KK.', '...TT...', '........', '.XxXxXx.', '........'], { K: '#2a1a10', T: '#e8861a', X: '#2a1a10', x: '#d8c090' }); for (const a of ['rarm', 'larm']) { for (const f of L.SIDES) for (let x = 0; x < 4; x++) P.put(a, f, x, 11, (x % 2) ? '#f0d060' : '#c8a040'); } for (const f of L.SIDES) for (let x = 0; x < (f === 'front' || f === 'back' ? 8 : 4); x++) if (x % 2) P.put('jacket', f, x, 11, '#f0d060'); L.hat(P, 'cowboy', { c: '#a8843a', c2: '#6a4a1a' }); B.x_paint(P); break; }
      case 'clown': { B.human(P, { skin: '#f8f6f2', hair: '#ff4a2a', hs: 'afro', eyes: '#2a6ad8', ek: 'normal', mouth: 'wide', top: { k: 'long', c: '#ffd23a', mat: 'dots', p2: '#ff3a8a' }, bot: { k: 'pants', c: '#3a8aff', mat: 'dots', p2: '#ffffff' }, shoe: { k: 'shoes', c: '#d82a2a' } }); K(P, 3, 5, '#ff2a2a'); K(P, 4, 5, '#d81a1a'); K(P, 1, 3, '#3a8aff'); K(P, 6, 3, '#3a8aff'); L.hat(P, 'collar', { c: '#ffffff', tag: '#ff3a8a' }); for (const y of [2, 5, 8]) P.put('body', 'front', 3, y, '#ff3a3a'); break; }
      case 'demon': { B.human(P, { skin: '#c8282a', hair: '#1a0a0a', hs: 'spiky', eyes: '#ffd23a', ek: 'glow', mouth: 'fangs', top: { k: 'jacket', c: '#1a1014', inner: '#3a0a0a' }, bot: { k: 'pants', c: '#1a1014' }, shoe: { k: 'boots', c: '#0e0808' } }); L.hat(P, 'horns', { c: '#2a1a1a', big: true }); B.x_tail(P, { tailC: '#c8282a' }); B.x_wingsBat(P); break; }
      case 'shadow': { const m = L.m('cloth', '#0e0e14', { salt: 204 }); for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m); L.eyes(P, 'glow', v.eye || '#ffffff', { row: 4 }); for (const p of ['hat', 'jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']) for (const f of L.SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (L.nz(P.seed, x, y, p.length * 3 + f.length) < 0.08) P.put(p, f, x, y, '#24203a'); } break; }
      case 'faceless': { B.human(P, { skin: '#f4f4f4', hs: 'bald', ek: 'none', mouth: 'none', nose: 'none', brows: false, top: { k: 'suit', c: '#121216', tie: '#121216', inner: '#f4f4f4' }, bot: { k: 'pants', c: '#121216' }, shoe: { k: 'shoes', c: '#0a0a0e' } }); P.paint('head', L.m('cloth', '#f4f4f4', { salt: 205 })); break; }
      case 'eyeball': { const m = L.m('cloth', '#f4f0f0', { salt: 206 }); P.paint('head', m); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y * 3) % 7 === 0) P.put('head', y % 2 ? 'right' : 'left', x, y, '#d82a3a'); P.tpl('head', 'front', ['........', '..IIII..', '.IIDDII.', '.IDKWDI.', '.IDKKDI.', '.IIDDII.', '..IIII..', '........'], { I: v.iris || '#3aa84a', D: L.dk(v.iris || '#3aa84a', 0.35), K: '#0a0a0a', W: '#ffffff' }); L.body && 0; const sk2 = '#5a2a4a'; for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, L.m('slime', sk2, { salt: 207 })); break; }
      case 'doll': { B.human(P, { skin: '#f8e8e4', hair: v.hair || '#f2d16b', hs: 'pigtails', eyes: '#1a1a1a', ek: 'dot2', mouth: 'lips', lip: '#c83a4a', blush: '#f08a9a', top: { k: 'dress', c: v.c || '#7a3a5a', c2: '#f4f0f4', len: 6 }, bot: { k: 'skirt', c: v.c || '#7a3a5a' }, shoe: { k: 'shoes', c: '#1a1a1a' }, tie: '#1a1a1a' }); for (const [x, y] of [[5, 2], [6, 3], [5, 4], [6, 5]]) K(P, x, y, '#5a4a4a'); break; }
      case 'zombie_bride': { B.zombie(P, { skin: '#8aa87a', top: 'dress', topC: '#e8e4dc', bot: 'skirt', hs: 'long', hair: '#e8e8e8' }); L.hat(P, 'flowers', { cs: ['#e8e4dc', '#c8c4bc'] }); break; }
      case 'witchdoc': { B.human(P, { skin: '#6a8a5a', hair: '#2a1a2a', hs: 'long', eyes: '#d8ff3a', ek: 'glow', mouth: 'grin', top: { k: 'robe', c: '#3a1e4a', c2: '#7aff3a', stars: '#7aff3a', len: 10 }, shoe: { k: 'boots', c: '#1a1a1a' } }); L.hat(P, 'witch', { c: '#2a1e3a', c2: '#7aff3a' }); L.nose(P, '#6a8a5a', 'big'); K(P, 4, 5, '#3a5a2a'); break; }
      default: break;
    }
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };

  // ---------- инопланетянин ----------
  B.alien = function (P, v) {
    const sk = v.skin || '#7ad06a', SR = R(sk);
    L.body(P, sk);
    if (v.suit) { L.top(P, 'long', { c: v.suit, skin: sk, logo: 'star', logoC: v.c2 || '#ffd23a' }); L.bottom(P, 'pants', { c: v.suit, skin: sk }); L.shoes(P, 'boots', { c: v.c2 || '#c8ccd6' }); }
    P.tpl('head', 'front', ['........', '........', 'KKK..KKK', 'KWK..KKK', '.KK..KK.', '........', '...mm...', '........'], { K: v.eye || '#0e0e14', W: '#c8f0ff', m: SR[5] });
    P.put('hat', 'top', 1, 3, SR[3]); P.put('hat', 'top', 6, 3, SR[3]); P.put('hat', 'front', 1, 0, SR[3]); P.put('hat', 'front', 6, 0, SR[3]); P.put('hat', 'top', 1, 2, '#ff5aff'); P.put('hat', 'top', 6, 2, '#ff5aff');
    for (const h of v.hats || []) L.hat(P, h[0], h[1] || {});
  };
})();
