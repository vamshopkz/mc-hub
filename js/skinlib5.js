'use strict';
// Проработанные скины, часть 5 — «Мемы»: люди, которые любят мемы (67 / Six Seven, Сигма, Гигачад, Альтушка, NPC…),
// мемные звери (Доге, Шлёпа, Чипи-чипи кот) и герои итальянского брейнрота (Тунг Тунг Тунг Сахур, Тралалело Тралала…).
(function () {
  const L = MC.skinlib; if (!L || !L.BREEDS) return;
  const B = L.BREEDS, S4 = L.SIDES, R = c => L.ramp(c);

  // ---------- подборка «Мемы» — сразу после «Новый год» ----------
  if (L.COLLS && !L.COLLS.some(c => c.id === 'memes')) { const at = L.COLLS.findIndex(c => c.id === 'ny'); L.COLLS.splice(at < 0 ? 0 : at + 1, 0, { id: 'memes', name: 'Мемы' }); }
  const MTAG = ['мем', 'мемы', 'мемный', 'мемные', 'прикол', 'тренд', 'тикток'];

  // ---------- буквы и цифры 3×5 для принтов ----------
  const FONT = {
    '6': ['XXX', 'X..', 'XXX', 'X.X', 'XXX'], '7': ['XXX', '..X', '.X.', '.X.', '.X.'],
    G: ['XXX', 'X..', 'X.X', 'X.X', 'XXX'], X: ['X.X', 'X.X', '.X.', 'X.X', 'X.X'], D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'], L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
    O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'], K: ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'], W: ['X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'], S: ['XXXXX', '.X...', '..X..', '.X...', 'XXXXX'],
    N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'], P: ['XXX', 'X.X', 'XXX', 'X..', 'X..'], C: ['XXX', 'X..', 'X..', 'X..', 'XXX']
  };
  // напечатать строку; тени: верх светлее, низ темнее — как краска на ткани
  function print(P, part, face, text, c, ox, oy) {
    const r = R(c); let x = ox;
    for (const ch of String(text)) { const g = FONT[ch]; if (!g) { x += 2; continue; } for (let y = 0; y < 5; y++) for (let i = 0; i < g[y].length; i++) if (g[y][i] === 'X') P.put(part, face, x + i, oy + y, r[y < 2 ? 2 : y > 3 ? 4 : 3]); x += g[0].length + 1; }
    return P;
  }
  L.print = print;

  // ---------- вещи ----------
  B.x_multi = B.x_multi || ((P, v) => { for (const e of v.ex || []) if (B['x_' + e]) B['x_' + e](P, v); });
  // футболка вся в «67»: на груди и спине, по бокам, а на плечах — большие 6 и 7
  B.x_s67 = (P, v) => {
    const c = v.p67 || '#1a1a1a';
    print(P, 'body', 'front', '67', c, 0, 0); print(P, 'body', 'front', '67', c, 1, 6);
    print(P, 'body', 'back', '67', c, 1, 0); print(P, 'body', 'back', '67', c, 0, 6);
    print(P, 'body', 'right', '6', c, 0, 1); print(P, 'body', 'right', '7', c, 1, 7);
    print(P, 'body', 'left', '7', c, 1, 1); print(P, 'body', 'left', '6', c, 0, 7);
    // плечи — нашивки: тёмный квадрат, а в нём 6 (правое плечо) и 7 (левое) цветом футболки; сверху, спереди, сбоку и сзади
    const bg = v.s67bg || (v.top && v.top.c) || (v.shirt && v.shirt.c) || '#f4f4f4', pr = R(c);
    for (const [a, d] of [['rsleeve', '6'], ['lsleeve', '7']]) {
      for (const f of ['front', 'back', a === 'rsleeve' ? 'right' : 'left']) {
        for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) P.put(a, f, x, y, pr[y === 0 ? 2 : y === 6 ? 5 : 3 + ((x + y) % 5 === 0 ? 1 : 0)]);
        print(P, a, f, d, bg, a === 'rsleeve' ? 1 : 0, 1);
      }
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) P.put(a, 'top', x, y, (d === '6' ? ['XXX.', 'XX..', 'X.X.', 'XXX.'] : ['XXX.', '..X.', '.X..', '.X..'])[y][x] === 'X' ? R(bg)[2] : pr[3]);
    }
  };
  // лицо как у рэпера Skrilla, с песни которого начался мем «67»: дреды, белая повязка-дюрег, усы и бородка, цепь с кулоном
  B.x_dreads = (P, v) => {
    const hr = R(v.hair || '#16120e'), dr = R(v.durag || '#eeeef2'), dm = L.m('cloth', v.durag || '#eeeef2', { salt: 551 });
    P.paint('hat', dm, ['top']);
    for (const f of S4) for (let x = 0; x < 8; x++) { P.put('hat', f, x, 0, dr[x % 3 === 0 ? 3 : 2]); P.put('hat', f, x, 1, dr[x % 2 ? 3 : 4]); if (f !== 'front') P.put('hat', f, x, 2, dr[4]); }
    for (let y = 2; y < 7; y++) for (const x of [3, 4]) P.put('hat', 'back', x, y, dr[y === 6 ? 5 : 3 + (x === 4 ? 1 : 0)]); // хвостик дюрега
    // дреды: свисают по бокам и сзади до плеч
    for (const f of ['back', 'right', 'left']) for (let x = 0; x < 8; x++) for (let y = 3; y < 8; y++) if (!(f === 'back' && (x === 3 || x === 4) && y < 7)) P.put('hat', f, x, y, (x % 2 ? hr[3] : hr[5]));
    for (const x of [0, 7]) for (let y = 2; y < 7; y++) P.put('hat', 'front', x, y, y % 2 ? hr[3] : hr[4]);
    for (const f of ['back']) for (let x = 0; x < 8; x++) P.put('jacket', f, x, 0, x % 2 ? hr[4] : hr[5]);
    // усы и бородка
    const bd = R('#1a120c');
    for (const x of [2, 5]) P.put('head', 'front', x, 6, bd[3]);
    for (const x of [3, 4]) { P.put('head', 'front', x, 5, bd[4]); P.put('head', 'front', x, 7, bd[3]); }
    // серебряная цепь с кулоном-орлом
    const sv = R('#d8dce4');
    for (let x = 1; x < 7; x++) P.put('jacket', 'front', x, Math.abs(x - 3.5) < 1.5 ? 1 : 0, sv[x % 2 ? 1 : 3]);
    P.tpl('jacket', 'front', ['XX', 'XX'], { X: sv[2] }, 3, 2); P.put('jacket', 'front', 3, 2, sv[1]);
  };
  // большой принт на груди: «Σ», «GG», «XD», «W», «L», «NPC», «OK»
  B.x_mprint = (P, v) => {
    const t = v.mp || 'S', c = v.mpC || '#ffffff', w = t.split('').reduce((s, ch) => s + (FONT[ch] ? FONT[ch][0].length + 1 : 2), -1);
    print(P, 'body', 'front', t, c, Math.max(0, Math.floor((8 - w) / 2)), 2);
    if (v.mpBack) print(P, 'body', 'back', t, c, Math.max(0, Math.floor((8 - w) / 2)), 2);
  };
  B.x_choker = (P, v) => { const c = R(v.chokC || '#1a1a1a'); for (const f of S4) for (let x = 0; x < 8; x++) P.put('jacket', f, x, 0, c[f === 'front' ? 3 : 4]); P.put('jacket', 'front', 3, 1, '#d8dce4'); P.put('jacket', 'front', 4, 1, '#b8bcc8'); };
  B.x_stripesleeve = (P, v) => { const a = R(v.ssA || '#1a1a1a'), b = R(v.ssB || '#ff4a9a'); for (const p of ['rarm', 'larm']) for (let y = 0; y < 11; y++) P.ring(p, y, (x, f) => (y % 2 ? b : a)[f === 'front' ? 3 : 4]); };
  B.x_jaw = P => { // Гигачад: квадратная челюсть и тени скул
    for (const [x, y] of [[0, 5], [0, 6], [7, 5], [7, 6], [1, 7], [6, 7]]) P.tone('head', 'front', x, y, 2);
    for (const [x, y] of [[1, 4], [6, 4], [2, 7], [5, 7]]) P.tone('head', 'front', x, y, 1);
    for (const f of ['right', 'left']) for (let y = 4; y < 8; y++) P.tone('head', f, f === 'right' ? 6 : 1, y, 1);
  };
  B.x_tufts = (P, v) => { for (const f of ['front', 'back']) for (const [x, y] of [[0, 0], [1, 0], [6, 0], [7, 0]]) P.put('hat', f, x, y, '#1a1410'); for (const [x, y] of [[1, 1], [6, 1]]) P.put('hat', 'front', x, y, '#2a2018'); };
  B.x_doge = P => { for (const [x, y] of [[2, 3], [5, 3]]) P.put('head', 'front', x, y - 1, '#f8f0e0'); };
  B.x_mtutu = (P, v) => { const t = R(v.tutu || '#ffb0d0'); for (const lp of ['rpants', 'lpants']) for (const f of S4) for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) P.put(lp, f, x, y, t[(y === 2 ? 4 : 2) + ((x + y) % 2)]); };
  // голова-чашка капучино: белый фарфор, ручка сбоку, пенка с сердечком сверху, глазки на чашке
  B.x_cuphead = (P, v) => {
    const cup = v.cup || '#f4f2ee', cr = R(cup), cm = L.m('cloth', cup, { salt: 557 }), fo = R(v.foam || '#d8a878'), co = R(v.coffee || '#7a4a24');
    P.clear('hat'); P.paint('head', cm);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5); P.put('head', 'top', x, y, d > 3.4 ? cr[2] : d > 2.4 ? co[3] : fo[(x + y) % 3 ? 2 : 3]); }
    for (const [x, y] of [[3, 3], [4, 3], [2, 2], [5, 2], [3, 4], [4, 4]]) P.put('head', 'top', x, y, '#fff6ec'); // сердечко на пенке
    for (const f of S4) for (let x = 0; x < 8; x++) { P.put('head', f, x, 0, cr[1]); P.put('head', f, x, 7, cr[4]); }
    for (const f of S4) for (let x = 0; x < 8; x++) P.put('head', f, x, 6, R(v.band || '#c8946a')[3]);
    const hand = v.handSide || 'left'; for (const [x, y] of [[2, 2], [3, 2], [4, 2], [2, 3], [5, 3], [2, 4], [5, 4], [2, 5], [3, 5], [4, 5]]) P.put('hat', hand, x, y, cr[3]);
    P.tpl('head', 'front', v.ninja ? ['........', '........', 'KKKKKKKK', 'KWKKKKWK', 'KKKKKKKK', '........'] : ['........', '........', '.LL..LL.', '.WK..KW.', '..b..b..', '...mm...'], { K: '#1a1a1e', W: '#f4f4f4', L: '#2a1a1a', b: '#ffb0c8', m: '#c8546a' }, 0, 0);
  };

  // ---------- герои итальянского брейнрота (рисуем целиком, своими пикселями) ----------
  const fill = (P, parts, c, mat, salt) => { const m = L.m(mat || 'cloth', c, { salt: salt || 571 }); for (const p of parts) P.paint(p, m); };
  const BODY = ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg'];
  // Тунг Тунг Тунг Сахур: деревянное бревно с глазами и бита в руке
  B.tung = (P, v) => {
    fill(P, BODY, v.c || '#c89a62', 'wood', 581);
    const rg = R(v.c || '#c89a62');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.round(Math.hypot(x - 3.5, y - 3.5)); P.put('head', 'top', x, y, rg[d % 2 ? 2 : 4]); }
    P.tpl('head', 'front', ['........', '.BB..BB.', 'WWW..WWW', 'WKW..WKW', 'WWW..WWW', '........', '.M....M.', '..MMMM..'], { B: '#3a2414', W: '#f8f4ec', K: '#111', M: '#3a1a0a' });
    const bt = R('#7a4a24'); for (let y = 4; y < 12; y++) for (const f of ['front', 'right']) { P.put('rarm', f, 1, y, bt[y < 7 ? 2 : 3]); P.put('rarm', f, 2, y, bt[y < 7 ? 3 : 4]); }
    for (const x of [0, 1, 2, 3]) P.put('rsleeve', 'front', x, 4, bt[2]);
  };
  // Тралалело Тралала: акула на ногах в кроссовках
  B.trala = (P, v) => {
    B.animal(P, { kind: 'shark', fur: v.c || '#5a8ab8', c2: '#eef4f8', belly: true, ears: null });
    P.tpl('head', 'front', ['........', '........', '.K....K.', '........', 'WWWWWWWW', 'WTWTWTWW', '.WWWWWW.', '........'], { K: '#111', W: '#eef4f8', T: '#f8f8f8' });
    for (let x = 0; x < 8; x++) P.put('head', 'front', x, 5, x % 2 ? '#eef4f8' : '#c8d4dc');
    L.shoes(P, 'sneakers', { c: v.shoe || '#2a6ad8', sole: '#f4f4f4' });
    for (const lg of ['rleg', 'lleg']) for (let y = 0; y < 8; y++) P.ring(lg, y, (x, f) => R(v.c || '#5a8ab8')[f === 'front' ? 3 : 4]);
  };
  // Бомбардиро Крокодило: крокодил-самолёт с крыльями и пропеллером
  B.bombardiro = (P, v) => {
    fill(P, ['head', 'rarm', 'larm', 'rleg', 'lleg'], v.c || '#4a7a3a', 'scales', 591);
    fill(P, ['body'], '#6a7a6a', 'metal', 592);
    P.tpl('head', 'front', ['........', '.YK..KY.', '........', 'GGGGGGGG', 'WGWGWGWG', 'GWGWGWGW', 'GGGGGGGG', '........'], { Y: '#f5d03a', K: '#111', G: L.dk(v.c || '#4a7a3a', 0.15), W: '#f4f4f0' });
    const wg = R('#8a9a8a'); for (let y = 2; y < 6; y++) for (let x = 0; x < 8; x++) P.put('jacket', 'back', x, y, wg[y === 2 ? 2 : y === 5 ? 4 : 3]);
    for (const f of ['right', 'left']) for (let y = 2; y < 6; y++) for (let x = 0; x < 4; x++) P.put('jacket', f, x, y, wg[3]);
    L.icon(P, 'body', 'front', 'star', '#d62828', 1, 3);
    for (const [x, y] of [[3, 0], [4, 0], [2, 1], [5, 1]]) P.put('hat', 'front', x, y, '#3a3a40');
  };
  // Балерина Капучина: голова-чашка, розовая пачка, пуанты
  B.ballerina = (P, v) => {
    B.human(P, { skin: '#f4dccc', hs: 'bald', top: { k: 'tank', c: v.c || '#ff9ac8' }, bot: { k: 'leggings', c: '#ffe0ec' }, shoe: { k: 'slippers', c: v.c || '#ff9ac8' } });
    B.x_cuphead(P, {}); B.x_mtutu(P, { tutu: v.c || '#ff9ac8' });
  };
  // Капучино Ассасино: чашка-ниндзя
  B.assassino = (P, v) => {
    B.human(P, { skin: '#d9a57c', hs: 'bald', top: { k: 'long', c: '#1a1a22', belt: '#c62828' }, bot: { k: 'pants', c: '#1a1a22' }, shoe: { k: 'socks', c: '#121216' } });
    B.x_cuphead(P, { cup: '#2a2a30', foam: '#c89a6a', coffee: '#5a341a', band: '#c62828', ninja: true });
    const k = R('#d8dce4'); for (let y = 0; y < 10; y++) P.put('jacket', 'back', 6 - Math.floor(y / 2), y, k[y < 2 ? 4 : 2]);
  };
  // Брр Брр Патапим: обезьянка-дерево с большим носом и огромными ступнями
  B.patapim = (P, v) => {
    fill(P, ['head', 'rarm', 'larm'], '#8a5a34', 'fur', 601);
    fill(P, ['body'], '#4a8a3a', 'leaf', 602); fill(P, ['rleg', 'lleg'], '#6a4424', 'bark', 603);
    P.tpl('head', 'front', ['........', '........', '.WK..KW.', '...NN...', '...NN...', '...NN...', '..MMMM..', '........'], { W: '#f4f4f0', K: '#111', N: '#c8846a', M: '#3a1a10' });
    for (const lg of ['rleg', 'lleg']) { P.ring(lg, 10, '#3a2414'); P.ring(lg, 11, '#2a1a0e'); P.paint(lg, L.m('leather', '#3a2414'), ['bottom']); }
    for (const [x, y] of [[1, 0], [3, 0], [5, 0], [6, 1], [2, 1]]) P.put('hat', 'top', x, y, '#5aa83a');
  };
  // Шимпанзини Бананини: шимпанзе в банане
  B.chimpanzini = (P, v) => {
    fill(P, ['body', 'rleg', 'lleg'], '#f5d03a', 'cloth', 611); fill(P, ['head', 'rarm', 'larm'], '#5a3a22', 'fur', 612);
    P.tpl('head', 'front', ['........', '........', '.TTTTTT.', '.WKTTKW.', '.TTTTTT.', '..TTTT..', '..MMMM..', '...TT...'], { T: '#d8b08a', W: '#f4f4f0', K: '#111', M: '#3a1a10' });
    const pe = R('#f5d03a'); for (const f of ['front', 'back']) for (const [x, y] of [[0, 0], [1, 1], [6, 1], [7, 0]]) P.put('jacket', f, x, y, pe[2]);
    for (const lg of ['rleg', 'lleg']) P.ring(lg, 11, '#6a4a1a');
  };
  // Лирили Ларила: слон-кактус в сандалиях
  B.lirili = (P, v) => {
    fill(P, ['head', 'rleg', 'lleg'], '#9aa0a8', 'skin', 621); fill(P, ['body', 'rarm', 'larm'], '#4a9a4a', 'leaf', 622);
    P.tpl('head', 'front', ['........', '........', '.WK..KW.', '...GG...', '...GG...', '...GG...', '...GG...', '....G...'], { W: '#f4f4f0', K: '#111', G: '#7a8088' });
    for (const f of ['right', 'left']) for (let y = 1; y < 7; y++) for (let x = 1; x < 6; x++) P.put('hat', f, x, y, R('#9aa0a8')[(x + y) % 3 ? 3 : 4]);
    for (const p of ['body', 'rarm', 'larm']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 1; y < h; y += 3) for (let x = (y % 2); x < w; x += 3) P.put(p, f, x, y, '#f4f0c8'); }
    L.shoes(P, 'sandals', { c: '#8a5a2a' });
  };
  // Трипи Тропи: креветка с мордочкой кота
  B.tripi = (P, v) => {
    fill(P, ['body', 'rarm', 'larm', 'rleg', 'lleg'], '#ff8a6a', 'cloth', 631);
    for (const p of ['body', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 2; y < h; y += 3) for (let x = 0; x < w; x++) P.put(p, f, x, y, '#e8604a'); }
    B.animal(P, { kind: 'cat', fur: '#f2a23b', c2: '#fff1dc', belly: false }); // голова кота
    fill(P, ['body', 'rarm', 'larm', 'rleg', 'lleg'], '#ff8a6a', 'cloth', 632);
    for (const p of ['body', 'rleg', 'lleg']) for (const f of S4) { const [w, h] = P.size(p, f); for (let y = 2; y < h; y += 3) for (let x = 0; x < w; x++) P.put(p, f, x, y, '#e8604a'); }
    for (const [x, y] of [[2, 0], [3, 1], [5, 0], [4, 1]]) P.put('hat', 'top', x, y, '#e8604a');
  };

  // ---------- люди ----------
  const PSK = ['#f4cfb2', '#f0c19c', '#e8b892', '#d9a57c', '#c99872', '#a8764e', '#8d5a3b'];
  const HB = ['#3b2414', '#5a3218', '#16161c', '#d8b04a', '#8a4a1e'], HG = ['#3b2414', '#f2d16b', '#16161c', '#c8541e', '#5a3218'], EYES = ['#3a6ad0', '#2a9d4a', '#6b3d1c', '#2ab0d8'];
  function man(seed, girl, o) {
    const r = MC.rng('s5' + seed), pk = a => a[Math.floor(r() * a.length)];
    const v = { skin: pk(PSK), hair: pk(girl ? HG : HB), hs: girl ? pk(['long', 'ponytail', 'wavy', 'bob', 'pigtails']) : pk(['short', 'side', 'fringe', 'spiky', 'parted']), eyes: pk(EYES), ek: girl ? 'lash' : pk(['normal', 'big']), mouth: girl ? pk(['lips', 'smile']) : pk(['smile', 'grin']) };
    if (girl) v.blush = true;
    Object.assign(v, o || {}); if (v.ex) v.extra = 'multi';
    return { lib: 'human', v };
  }
  const mob = (base, v) => ({ lib: 'mobx', v: Object.assign({ base }, v) });

  const NEW = [], G = ['girls'], M = ['boys'];
  const add = (id, name, skin, cols, tags, desc, dl) => NEW.push({ id: 'g-meme-' + id, name, skin, cols: ['memes'].concat(cols || []), tags: MTAG.concat(tags || []).concat(name.toLowerCase().replace(/[«»()]/g, '').split(/[\s-]+/).filter(w => w.length > 1)), desc, dl: dl || (60000 + MC.hash('s5' + id) % 260000) });
  const T67 = ['67', 'six seven', 'сикс севен', 'шестьдесят семь', '6 7', 'шесть семь', 'сиксевен'];
  const D67 = 'Мем «6-7» начался с песни «Doot Doot (6 7)» рэпера Skrilla. ';

  // ===== 67 / Six Seven =====
  add('67', 'Сикс Севен (67)', man('67main', false, { skin: '#6a442c', hair: '#16120e', hs: 'long', eyes: '#2a1a10', mouth: 'smirk', top: { k: 'long', c: '#f4f4f4' }, bot: { k: 'jeans', c: '#1e1e24' }, shoe: { k: 'sneakers', c: '#f4f4f4', sole: '#1a1a1a' }, ex: ['s67', 'dreads'] }), M, T67.concat(['skrilla', 'скрилла', 'рэпер']),
    D67 + 'Этот скин — с лицом в его стиле: дреды, белая повязка-дюрег, усы с бородкой и серебряная цепь. Футболка вся в «67», а на плечах — большие 6 и 7.', 420000);
  add('67-black', 'Сикс Севен в чёрном (67)', man('67black', false, { skin: '#6a442c', hair: '#16120e', hs: 'long', eyes: '#2a1a10', mouth: 'smirk', top: { k: 'long', c: '#1a1a20' }, bot: { k: 'cargo', c: '#3a3a44' }, shoe: { k: 'sneakers', c: '#1a1a1a', sole: '#f5c542' }, ex: ['s67', 'dreads'], p67: '#f5c542', durag: '#1a1a20' }), M, T67.concat(['skrilla', 'золото']),
    D67 + 'Чёрная кофта с золотыми «67» по всей ткани и на плечах, чёрный дюрег и дреды.');
  add('67-camo', 'Сикс Севен в камуфляже (67)', man('67camo', false, { skin: '#6a442c', hair: '#16120e', hs: 'long', eyes: '#2a1a10', mouth: 'smirk', top: { k: 'long', c: '#5a7ab8', mat: 'camo', p2: '#1e2a4a' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, ex: ['s67', 'dreads'], p67: '#f4f4f4' }), M, T67.concat(['камуфляж', 'skrilla']),
    D67 + 'Синий камуфляж, белые «67» по всей кофте и на плечах, дреды и белый дюрег.');
  add('67-hoodie', 'Худи 67', man('67hood', false, { top: { k: 'hoodie', c: '#7a3fe4' }, bot: { k: 'sweat', c: '#24242c', stripe: '#f4f4f4' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['cap', { c: '#1a1a1a' }]], ex: ['s67'], p67: '#ffd23a' }), M, T67, 'Фиолетовое худи, по всему — жёлтые «67», на плечах тоже. Для тех, кто кричит «сикс-севен» на каждый вопрос.');
  add('67-girl', 'Девочка 67', man('67girl', true, { hs: 'ponytail', top: { k: 'hoodie', c: '#ff8ac0' }, bot: { k: 'skirt', c: '#1a1a20' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, ex: ['s67'], p67: '#ffffff' }), G, T67, 'Розовое худи в белых «67» и с 6 и 7 на плечах.');
  add('67-girl2', 'Девочка в футболке 67', man('67girl2', true, { hs: 'pigtails', top: { k: 'tee', c: '#f4f4f4' }, bot: { k: 'shorts', c: '#3a5a9a' }, shoe: { k: 'sneakers', c: '#ff6fb5' }, ex: ['s67'], p67: '#ff4a9a', hats: [['bow', { c: '#ff4a9a' }]] }), G, T67, 'Белая футболка, вся в розовых «67», бантик и кроссовки.');
  add('67-boy', 'Мальчик в футболке 67', man('67boy', false, { top: { k: 'tee', c: '#f08a24' }, bot: { k: 'shorts', c: '#24242c' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, ex: ['s67'], p67: '#1a1a1a' }), M, T67, 'Оранжевая футболка вся в «67», а на рукавах-плечах — 6 и 7.');
  add('67-baller', 'Баскетболист 67', man('67ball', false, { skin: '#c99872', hs: 'buzz', top: { k: 'jersey', c: '#2ab0b8', num: 67, numC: '#7a3fe4', trim: '#7a3fe4' }, bot: { k: 'shorts', c: '#2ab0b8', stripe: '#7a3fe4' }, shoe: { k: 'sneakers', c: '#7a3fe4' }, hats: [['headband', { c: '#f4f4f4' }]] }), M.concat('sport'), T67.concat(['баскетбол', 'баскетболист']), 'Баскетбольная форма с номером 67 — мем разлетелся по видео с баскетбола.');
  add('67-rich', 'Богач 67', man('67rich', false, { hs: 'parted', top: { k: 'suit', c: '#1e1e24', tie: '#f5c542' }, bot: { k: 'pants', c: '#1e1e24' }, shoe: { k: 'shoes', c: '#111' }, hats: [['sunglasses'], ['chain', { c: '#f5c542' }]], ex: ['s67'], p67: '#f5c542' }), M, T67.concat(['богач']), 'Чёрный костюм с золотыми «67» на плечах и спине, очки и золотая цепь.');
  for (const [b, nm, v] of [['creeper', 'Крипер 67', {}], ['zombie', 'Зомби 67', {}], ['skeleton', 'Скелет 67', {}], ['ender', 'Эндермен 67', {}], ['villager', 'Житель 67', { robe: '#8a6a3a', trim: '#5a4024' }]])
    add('67-' + b, nm, mob(b, Object.assign({ shirt: { k: 'tee', c: '#f4f4f4' }, ex: ['s67'] }, v)), ['mobs'], T67.concat([nm.split(' ')[0].toLowerCase()]), nm.split(' ')[0] + ' надел футболку, всю в «67», — с 6 и 7 на плечах.');

  // ===== люди-мемы =====
  add('sigma', 'Сигма', man('sigma', false, { hs: 'parted', hair: '#16161c', brow: 'angry', mouth: 'small', top: { k: 'tee', c: '#16161c' }, bot: { k: 'pants', c: '#16161c' }, shoe: { k: 'shoes', c: '#0e0e10' }, hats: [['sunglasses']], ex: ['mprint'], mp: 'S', mpC: '#f4f4f4', mpBack: true }), M, ['сигма', 'sigma', 'сигма бой'], 'Сигма: серьёзный взгляд, чёрные очки и знак Σ на груди и спине.');
  add('sigma-jacket', 'Сигма в кожанке', man('sigmaj', false, { hs: 'side', hair: '#16161c', brow: 'angry', mouth: 'small', top: { k: 'jacket', c: '#1a1a1e', mat: 'leather', inner: '#16161c' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'boots', c: '#111' }, hats: [['sunglasses']] }), M, ['сигма', 'sigma'], 'Чёрная кожаная куртка, очки и холодный взгляд — настоящий сигма.');
  add('sigma-girl', 'Сигма-девочка', man('sigmag', true, { hs: 'long', hair: '#16161c', brow: 'angry', mouth: 'small', top: { k: 'tee', c: '#16161c' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'boots', c: '#111' }, hats: [['sunglasses']], ex: ['mprint'], mp: 'S', mpC: '#ff6fb5' }), G, ['сигма', 'sigma'], 'Сигма-девочка: розовый знак Σ, очки и серьёзный вид.');
  add('gigachad', 'Гигачад', man('gigachad', false, { skin: '#c8bcb4', hair: '#16161c', hs: 'parted', eyes: '#2a2a2a', brow: 'angry', mouth: 'smirk', top: { k: 'tank', c: '#1a1a1e' }, bot: { k: 'jeans', c: '#2a2a30' }, shoe: { k: 'boots', c: '#111' }, hats: [['beard', { c: '#4a4a4c' }]], ex: ['jaw'] }), M, ['гигачад', 'гига чад', 'gigachad', 'чад', 'chad'], 'Гигачад: квадратная челюсть, борода и чёрно-белый вид, как на знаменитой мем-картинке.');
  add('skuf', 'Скуф', man('skuf', false, { skin: '#e8b892', hair: '#8a8a8a', hs: 'buzz', mouth: 'smile', top: { k: 'zip', c: '#1a1a20', stripes: '#f4f4f4', stripeRows: [9] }, bot: { k: 'sweat', c: '#1a1a20', stripe: '#f4f4f4' }, shoe: { k: 'slippers', c: '#1a1a1a' }, hats: [['cap', { c: '#1a1a1e' }], ['mustache', { c: '#6a6a6a' }]] }), M, ['скуф', 'skuf'], 'Скуф в спортивном костюме с полосками, кепке и тапочках — главный мем про дядь.');
  add('alt', 'Альтушка', man('alt', true, { skin: '#f4e4dc', hair: '#16161c', hs: 'long', streak: '#ff4a9a', ek: 'lash', eyes: '#7a3fe4', mouth: 'lips', top: { k: 'tee', c: '#1a1a20' }, bot: { k: 'skirt', c: '#1a1a20', mat: 'plaid', p2: '#c62828' }, shoe: { k: 'boots', c: '#111' }, hats: [['chain', { c: '#d8dce4' }]], ex: ['choker', 'stripesleeve'] }), G, ['альтушка', 'альт', 'alt'], 'Альтушка: чёрные волосы с розовой прядью, чокер, полосатые рукава, клетчатая юбка и ботинки.');
  add('alt2', 'Альтушка с ушками', man('alt2', true, { skin: '#f4e4dc', hair: '#9a5aff', hs: 'bob', ek: 'lash', eyes: '#2a9d4a', mouth: 'small', top: { k: 'hoodie', c: '#1a1a20', logo: 'heart', logoC: '#9a5aff' }, bot: { k: 'skirt', c: '#1a1a20' }, shoe: { k: 'boots', c: '#111' }, hats: [['catears', { c: '#1a1a20', inner: '#9a5aff' }]], ex: ['choker'] }), G, ['альтушка', 'альт'], 'Фиолетовое каре, кошачьи ушки, чокер и чёрное худи с сердечком.');
  add('npc', 'NPC', man('npc', false, { skin: '#d9a57c', hair: '#5a4a3a', hs: 'short', ek: 'blank', mouth: 'none', top: { k: 'tee', c: '#8a9098' }, bot: { k: 'pants', c: '#5a6068' }, shoe: { k: 'shoes', c: '#3a3a3a' } }), M, ['npc', 'нпс', 'нпц'], 'NPC: весь серый, с пустым взглядом и без улыбки — как фоновый житель из игры.');
  add('gg', 'Геймер GG', man('gg', false, { hs: 'spiky', hair: '#4a8aff', top: { k: 'hoodie', c: '#16161c' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'sneakers', c: '#39ff8a' }, hats: [['headphones', { c: '#39ff8a' }]], ex: ['mprint'], mp: 'GG', mpC: '#39ff8a', mpBack: true }), M, ['gg', 'гг', 'геймер'], 'Худи с надписью GG — «хорошая игра». Неоновые наушники и кроссовки.');
  add('xd', 'Девочка XD', man('xd', true, { hs: 'pigtails', top: { k: 'tee', c: '#ffd23a' }, bot: { k: 'shorts', c: '#3a5a9a' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, ex: ['mprint'], mp: 'XD', mpC: '#1a1a1a' }), G, ['xd', 'хд', 'смех'], 'Жёлтая футболка с XD — когда очень смешно.');
  add('w', 'Парень W', man('w', false, { top: { k: 'tee', c: '#2a9d4a' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['cap', { c: '#f4f4f4' }]], ex: ['mprint'], mp: 'W', mpC: '#f4f4f4', mpBack: true }), M, ['w', 'вин', 'win', 'победа'], 'Зелёная футболка с большой W — «победа», мем из чатов.');
  add('l', 'Парень L', man('l', false, { top: { k: 'tee', c: '#c62828' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'sneakers', c: '#1a1a1a' }, ex: ['mprint'], mp: 'L', mpC: '#f4f4f4', mpBack: true }), M, ['l', 'лох', 'проигрыш'], 'Красная футболка с большой L — «проиграл», мем из чатов.');
  add('ok', 'Окей-бумер', man('okb', false, { skin: '#f0c8b0', hair: '#c8c8cc', hs: 'parted', mouth: 'smile', top: { k: 'sweater', c: '#3a6aa8', c2: '#f4f4f4', pattern: 'zig' }, bot: { k: 'pants', c: '#6a5a4a' }, shoe: { k: 'shoes', c: '#3a2a1a' }, hats: [['glasses', { c: '#5a3a1a' }]], ex: ['mprint'], mp: 'OK', mpC: '#f4f4f4' }), M, ['ок бумер', 'бумер', 'ok boomer'], 'Дядя-бумер в свитере с надписью OK.');
  add('skibidi-fan', 'Фанат скибиди', man('skibfan', false, { hs: 'fringe', top: { k: 'hoodie', c: '#2a2a34', logo: 'eye', logoC: '#5ab8ff' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'sneakers', c: '#5ab8ff' }, hats: [['headphones', { c: '#5ab8ff' }]] }), M, ['скибиди', 'skibidi', 'фанат'], 'Фанат скибиди: худи с глазом-камерой и синие наушники.');
  add('meme-lord', 'Мем-лорд', man('memelord', false, { hs: 'spiky', hair: '#ff6a1a', mouth: 'grin', top: { k: 'hoodie', c: '#ffd23a', logo: 'smile', logoC: '#1a1a1a' }, bot: { k: 'cargo', c: '#3a3a44' }, shoe: { k: 'sneakers', c: '#ff4a9a' }, hats: [['crown', { c: '#f5c542' }], ['sunglasses']] }), M, ['мем лорд', 'мемлорд', 'король мемов'], 'Король мемов: корона, чёрные очки и жёлтое худи со смайликом.');
  add('meme-queen', 'Королева мемов', man('memequeen', true, { hs: 'wavy', hair: '#ff8ac0', top: { k: 'hoodie', c: '#7ad0ff', logo: 'smile', logoC: '#ff4a9a' }, bot: { k: 'skirt', c: '#ff8ac0' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['tiara', {}], ['sunglasses', { c: '#ff4a9a' }]] }), G, ['королева мемов', 'мемы'], 'Королева мемов: тиара, розовые очки и худи со смайликом.');

  // ===== мемные звери =====
  add('doge', 'Доге (сиба-ину)', mob('animal', { kind: 'fox', fur: '#d89a50', c2: '#f8f0e0', spot2: '#f8f0e0', paw: '#f8f0e0', eye: '#2a1a10', ex: ['doge'] }), ['animals', 'mobs'], ['доге', 'doge', 'сиба', 'сиба ину', 'собака', 'пёс'], 'Доге — рыжая сиба-ину с белыми щёчками, самая мемная собака интернета.');
  add('floppa', 'Шлёпа (большой кот)', mob('animal', { kind: 'cat', fur: '#c89a68', c2: '#f0e0c8', eye: '#3a2a1a', earC: '#c89a68', ex: ['tufts'] }), ['animals', 'mobs'], ['шлепа', 'шлёпа', 'floppa', 'флоппа', 'каракал', 'большой шлепа', 'кот'], 'Шлёпа — каракал с чёрными кисточками на ушах, мемный «большой кот».');
  add('chipi', 'Чипи-чипи кот', { lib: 'animal', v: { kind: 'cat', fur: '#f6f6f4', c2: '#ffffff', eye: '#4ab0ff' } }, ['animals', 'mobs'], ['чипи чипи', 'чипи чапа', 'кот', 'танцующий кот'], 'Белый кот из мема «чипи-чипи, чапа-чапа» — тот, что танцует.');
  add('banana-cat', 'Котик в костюме банана', { lib: 'kigu', v: { kind: 'cat', fur: '#f5d03a', c2: '#fff4b0', skin: '#f6f6f4', hair: '#f6f6f4', hs: 'fringe', ek: 'big', eyes: '#2a2a2a', mouth: 'cat' } }, ['animals'], ['банан кот', 'кот банан', 'плачущий кот', 'кот'], 'Мемный котик в жёлтом костюме банана.');

  // ===== итальянский брейнрот =====
  const BR = ['брейнрот', 'brainrot', 'итальянский брейнрот', 'italian brainrot'];
  add('tung', 'Тунг Тунг Тунг Сахур', { lib: 'tung', v: {} }, ['fun'], BR.concat(['тунг', 'сахур', 'тунг тунг', 'tung tung', 'sahur', 'бревно']), 'Деревянный Тунг Тунг Тунг Сахур с большими глазами и битой в руке.', 380000);
  add('tung-dark', 'Тунг Тунг Сахур (тёмный)', { lib: 'tung', v: { c: '#8a5a34' } }, ['fun', 'horror'], BR.concat(['тунг', 'сахур']), 'Тунг Тунг Сахур из тёмного дерева — ночная версия.');
  add('trala', 'Тралалело Тралала', { lib: 'trala', v: {} }, ['fun'], BR.concat(['тралалело', 'тралала', 'tralalero', 'акула', 'акула в кроссовках']), 'Голубая акула Тралалело Тралала — ходит на ногах в синих кроссовках.', 360000);
  add('bombardiro', 'Бомбардиро Крокодило', { lib: 'bombardiro', v: {} }, ['fun'], BR.concat(['бомбардиро', 'крокодило', 'bombardiro', 'крокодил', 'самолет']), 'Крокодил-самолёт Бомбардиро Крокодило: крылья на спине и звезда на корпусе.', 340000);
  add('ballerina', 'Балерина Капучина', { lib: 'ballerina', v: {} }, ['fun', 'girls'], BR.concat(['балерина капучина', 'капучина', 'ballerina cappuccina', 'капучино', 'кофе']), 'Балерина с головой-чашкой капучино: пенка с сердечком, розовая пачка и пуанты.', 330000);
  add('assassino', 'Капучино Ассасино', { lib: 'assassino', v: {} }, ['fun', 'boys'], BR.concat(['ассасино', 'капучино', 'cappuccino assassino', 'ниндзя', 'кофе']), 'Чашка кофе-ниндзя Капучино Ассасино с катаной за спиной.');
  add('patapim', 'Брр Брр Патапим', { lib: 'patapim', v: {} }, ['fun'], BR.concat(['патапим', 'брр брр', 'patapim', 'обезьяна', 'дерево']), 'Обезьянка-дерево Брр Брр Патапим: большой нос, листья на голове и огромные ступни.');
  add('chimpanzini', 'Шимпанзини Бананини', { lib: 'chimpanzini', v: {} }, ['fun'], BR.concat(['шимпанзини', 'бананини', 'chimpanzini', 'обезьяна', 'банан']), 'Шимпанзе внутри банана — Шимпанзини Бананини.');
  add('lirili', 'Лирили Ларила', { lib: 'lirili', v: {} }, ['fun'], BR.concat(['лирили', 'ларила', 'lirili larila', 'слон', 'кактус']), 'Слон-кактус Лирили Ларила с колючками и в сандалиях.');
  add('tripi', 'Трипи Тропи', { lib: 'tripi', v: {} }, ['fun'], BR.concat(['трипи тропи', 'трипи', 'tripi tropi', 'креветка', 'кот']), 'Креветка с мордочкой кота — Трипи Тропи.');

  const base = L.catalog;
  let cache = null;
  L.catalog = () => {
    if (cache) return cache;
    const a = base(), ids = new Set(a.map(s => s.id)), names = new Set(a.map(s => s.name.toLowerCase()));
    const extra = NEW.filter(s => { if (ids.has(s.id) || names.has(s.name.toLowerCase())) { console.warn('skinlib5: повтор', s.name); return false; } ids.add(s.id); names.add(s.name.toLowerCase()); return true; });
    // старые мемные скины — тоже в «Мемы»: Камерамен, ТВ-мен и т. п. живут в ИИ, а здесь — что есть в каталоге
    return (cache = a.map(s => /скибиди|камерамен|тв-мен/i.test(s.name) && !(s.cols || []).includes('memes') ? Object.assign({}, s, { cols: (s.cols || []).concat('memes') }) : s).concat(extra));
  };
})();
