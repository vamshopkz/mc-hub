'use strict';
// Кого ещё знает ИИ (и поиск скинов): богач, Мистер Бист, няшка, рэпер, школьник, бабушка, Халк, Амогус, Камерамен…
// У каждого 1–3 готовых проработанных вида (looks). Шапки, материалы, цвета и одежду ИИ добавляет поверх,
// поэтому работает «богач в новогодней шапке», «золотой Мистер Бист», «няшка с короной».
(function () {
  const AI = MC.ai, L = MC.skinlib; if (!AI || !AI.addSubj || !L) return;
  const B = L.BREEDS, SIDES = ['front', 'back', 'left', 'right'], R = c => L.ramp(c);
  const H = v => ({ lib: 'human', v });

  // ---------- головы и детали, которых не было ----------
  const headBox = (P, c, mat) => { P.clear('hat'); P.paint('head', L.m(mat || 'metal', c, { salt: 61 })); };
  B.x_tvhead = (P, v) => {
    headBox(P, v.headC || '#3a3a44');
    const S = R(v.screen || '#5ab8ff'), fr = '#24242a';
    for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) P.put('head', 'front', x, y, x === 0 || x === 7 || y === 0 || y === 6 ? fr : S[(x + y) % 5 === 0 ? 1 : y < 3 ? 2 : 3]);
    for (const [x, y] of [[2, 2], [5, 2]]) P.put('head', 'front', x, y, '#1a2a4a');
    for (let x = 2; x < 6; x++) P.put('head', 'front', x, 4, x === 2 || x === 5 ? '#1a2a4a' : S[5]);
    P.put('head', 'front', 2, 7, '#c62828'); P.put('head', 'front', 5, 7, '#c8ccd6');
    for (const [x, y] of [[2, 2], [3, 1], [5, 1], [6, 0], [1, 3]]) P.put('hat', 'front', x, y, '#a8b0bc');
  };
  B.x_camhead = (P, v) => {
    headBox(P, v.headC || '#4a4a54');
    const lens = [['........', '..KKKK..', '.KGGGGK.', '.KGBBGK.', '.KGBbGK.', '.KGGGGK.', '..KKKK..', '........'], { K: '#18181c', G: '#3a3a44', B: '#2a5ab8', b: '#9ad0ff' }];
    P.tpl('head', 'front', lens[0], lens[1]);
    P.put('head', 'front', 7, 0, '#ff2a2a'); P.put('head', 'front', 0, 0, '#c8ccd6');
    for (let x = 1; x < 7; x++) P.put('head', 'top', x, 7, '#2a2a30');
    for (const f of ['left', 'right']) for (let y = 2; y < 6; y++) P.put('head', f, 3, y, '#2a2a30');
  };
  B.x_speakerhead = (P, v) => {
    headBox(P, v.headC || '#1e1e24', 'cloth');
    const T = [['.KKKKKK.', 'KGGGGGGK', 'KGDDDDGK', 'KGDCCDGK', 'KGDCCDGK', 'KGDDDDGK', 'KGGGGGGK', '.KKKKKK.'], { K: '#0e0e12', G: '#3a3a44', D: '#24242a', C: '#8a8a94' }];
    P.tpl('head', 'front', T[0], T[1]);
    for (const f of ['left', 'right']) { P.put('head', f, 3, 3, '#3a3a44'); P.put('head', f, 4, 3, '#3a3a44'); }
  };
  B.x_spiderhead = (P, v) => {
    P.clear('hat'); const c = v.maskC || '#d42a2a', W = '#2a0a0a';
    P.paint('head', L.m('cloth', c, { salt: 71 }));
    for (const f of ['top', 'bottom', 'front', 'back', 'left', 'right']) { const [w, h] = P.size('head', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y) % 4 === 0 || (x - y + 8) % 4 === 0) P.put('head', f, x, y, L.mix(c, W, 0.55)); }
    P.tpl('head', 'front', ['KKK..KKK', 'WWK..KWW', 'KWK..KWK', '.K....K.'], { K: '#111', W: '#f4f4f4' }, 0, 2);
    for (const p of ['body', 'rarm', 'larm']) for (const f of SIDES) { const [w, h] = P.size(p, f); for (let y = 0; y < Math.min(h, 7); y++) for (let x = 0; x < w; x++) if (P.get(p, f, x, y) && ((x + y) % 4 === 0 || (x - y + 12) % 4 === 0)) P.tone(p, f, x, y, 2); }
    L.icon(P, 'body', 'front', 'spider', '#1a1a1a', 1, 2);
  };
  B.x_batcowl = (P, v) => {
    const c = v.cowl || '#1e1e26', CR = R(c);
    P.clear('hat');
    for (const f of ['top', 'back', 'left', 'right']) P.paint('head', L.m('leather', c, { salt: 73 }), [f]);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) P.put('head', 'front', x, y, CR[y === 4 ? 5 : 3]);
    for (const x of [2, 5]) P.put('head', 'front', x, 3, '#f4f4f4');
    for (const [x, y] of [[0, 0], [1, 1], [6, 1], [7, 0]]) P.put('hat', 'front', x, y, CR[2]);
    for (const [x, y] of [[0, 1], [7, 1]]) P.put('hat', 'front', x, y, CR[3]);
  };
  B.x_ironhelm = (P, v) => {
    P.clear('hat'); const r = v.c || '#b81c1c', g = v.c2 || '#f0c040';
    P.paint('head', L.m('metal', r, { salt: 75 }));
    const G = R(g);
    for (let y = 1; y < 8; y++) for (let x = 1; x < 7; x++) if (!(y >= 6 && (x === 1 || x === 6))) P.put('head', 'front', x, y, G[y < 3 ? 2 : y > 5 ? 4 : 3]);
    for (const x of [2, 3, 4, 5]) P.put('head', 'front', x, 3, x === 2 || x === 5 ? '#e8fbff' : G[3]);
    P.put('head', 'front', 2, 3, '#bff4ff'); P.put('head', 'front', 5, 3, '#bff4ff'); P.put('head', 'front', 3, 3, G[5]); P.put('head', 'front', 4, 3, G[5]);
    for (const x of [2, 3, 4, 5]) P.put('head', 'front', x, 6, G[5]);
    // реактор на груди
    P.tpl('body', 'front', ['.CC.', 'CWWC', 'CWWC', '.CC.'], { C: '#5ad8ff', W: '#e8fbff' }, 2, 2);
  };
  B.x_nemes = (P, v) => {
    const a = R(v.c || '#2a5ad8'), b = R(v.c2 || '#f5c542');
    for (const f of SIDES) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (f === 'front' && y >= 2 && x >= 1 && x <= 6) continue; P.put('hat', f, x, y, (y % 2 ? a : b)[f === 'front' ? 3 : 4]); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.put('hat', 'top', x, y, (y % 2 ? a : b)[2]);
    for (let x = 1; x < 7; x++) P.put('hat', 'front', x, 1, b[2]);
    P.put('hat', 'front', 3, 0, '#c62828'); P.put('hat', 'front', 4, 0, '#c62828');
    for (let y = 0; y < 6; y++) P.put('jacket', 'front', 3, y, b[3]), P.put('jacket', 'front', 4, y, a[3]);
  };
  B.x_patches = P => {
    for (const [p, f, x, y, c] of [['body', 'front', 1, 6, '#6a8aa8'], ['body', 'front', 2, 6, '#6a8aa8'], ['body', 'front', 1, 7, '#5a7a98'], ['body', 'front', 2, 7, '#6a8aa8'], ['rleg', 'front', 1, 4, '#a87a4a'], ['rleg', 'front', 2, 4, '#a87a4a'], ['rleg', 'front', 1, 5, '#98703f'], ['lleg', 'front', 1, 8, '#4a6a4a'], ['rarm', 'front', 2, 3, '#8a5a4a'], ['body', 'back', 5, 3, '#a87a4a'], ['body', 'back', 6, 3, '#a87a4a']]) P.put(p, f, x, y, c);
    for (const [p, f, x, y] of [['body', 'front', 6, 10], ['body', 'front', 5, 11], ['lleg', 'front', 2, 10], ['rarm', 'front', 1, 9]]) P.put(p, f, x, y, '#2a2018');
  };
  B.x_tutu = (P, v) => { const t = R(v.tutu || '#ffb0d0'); for (const lp of ['rpants', 'lpants']) for (const f of SIDES) for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) P.put(lp, f, x, y, t[(y === 2 ? 4 : 2) + ((x + y) % 2)]); };
  B.x_mermaid = (P, v) => { const s = R(v.tail || '#2ab0a0'); for (const lg of ['rleg', 'lleg']) for (const f of SIDES) { const [w, h] = P.size(lg, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.put(lg, f, x, y, s[2 + ((x + (y % 2) * 2) % 4 === 3 ? 2 : 0) + (y > 8 ? 1 : 0)]); } for (const lg of ['rleg', 'lleg']) for (const f of ['bottom']) { const [w, h] = P.size(lg, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.put(lg, f, x, y, s[1]); } for (const lp of ['rpants', 'lpants']) for (const f of SIDES) for (let x = 0; x < 4; x++) { P.put(lp, f, x, 10, s[1]); P.put(lp, f, x, 11, s[x % 2 ? 0 : 2]); } };
  // Амогус: весь в скафандре одного цвета, большое стекло и рюкзак
  B.crewmate = (P, v) => {
    const c = v.c || '#c8281e', m = L.m('cloth', c, { salt: 81 }), CR = R(c);
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
    P.tpl('head', 'front', ['........', '.VVVVVV.', 'VWVVVVVV', 'VVVVVVVV', '.VVVVVV.', '........'], { V: v.visor || '#8ad8f0', W: '#f4fcff' }, 0, 2);
    for (let x = 1; x < 7; x++) P.put('head', 'front', x, 6, '#5a9ab8');
    for (let y = 2; y < 10; y++) for (let x = 1; x < 7; x++) P.put('jacket', 'back', x, y, CR[(y === 2 ? 2 : y === 9 ? 5 : 3) + (x === 1 || x === 6 ? 1 : 0)]);
    for (const lg of ['rleg', 'lleg']) P.ring(lg, 11, CR[5]);
    if (v.hat) L.hat(P, v.hat[0], v.hat[1] || {});
  };
  // синий пушистый монстр с длинными руками и улыбкой
  B.huggy = (P, v) => {
    const c = v.c || '#2a5ad8', fur = L.m('fur', c, { salt: 83 }), Y = R(v.hand || '#f5d03a');
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, fur);
    for (const a of ['rarm', 'larm']) for (let y = 9; y < 12; y++) P.ring(a, y, (x, f) => Y[f === 'front' ? 3 : 4]);
    for (const lg of ['rleg', 'lleg']) for (let y = 10; y < 12; y++) P.ring(lg, y, (x, f) => Y[f === 'front' ? 3 : 4]);
    P.tpl('head', 'front', ['.WW..WW.', 'WKKWWKKW', '.WW..WW.', '........', 'RRRRRRRR', 'RTTTTTTR', 'RTTTTTTR', '.RRRRRR.'], { W: '#f4f4f4', K: '#111', R: '#d8283a', T: '#f8f4ea' }, 0, 0);
    for (let x = 1; x < 7; x++) if (x % 2) { P.put('head', 'front', x, 5, '#c8c0b0'); P.put('head', 'front', x + 1, 6, '#c8c0b0'); }
  };

  // ---------- кто ----------
  const SK = ['#f4cfb2', '#f0c19c', '#e8b892', '#d9a57c', '#c99872', '#a8764e', '#8d5a3b'];
  const P = [];
  const add = (k, n, g, gen, acc, re, looks, o, phr) => P.push([{ k, n, g, gen, acc, re, opt: Object.assign({ looks }, o || {}) }, phr]);
  add('rich', 'Богач', 'm', 'Богача', 0, /^(богач|богат(ый|ого|ому|ым|ея|ей|ею)$|богатен|миллионер|миллиардер|олигарх|мажор)/, [
    H({ skin: SK[1], hair: '#2a1a10', hs: 'parted', eyes: '#3a6ad0', mouth: 'smirk', top: { k: 'suit', c: '#1e1e24', tie: '#f5c542', inner: '#f4f4f6' }, bot: { k: 'pants', c: '#1e1e24' }, shoe: { k: 'shoes', c: '#111111' }, hats: [['sunglasses'], ['chain', { c: '#f5c542' }]] }),
    H({ skin: SK[2], hair: '#5a3218', hs: 'short', eyes: '#2a9d4a', mouth: 'smile', top: { k: 'suit', c: '#f4f2ec', tie: '#c62828' }, bot: { k: 'pants', c: '#f4f2ec' }, shoe: { k: 'shoes', c: '#6a4424' }, hats: [['tophat', { c: '#1e1e24' }], ['mustache', { c: '#5a3218' }], ['chain', { c: '#f5c542' }]] }),
    H({ skin: SK[4], hair: '#16161c', hs: 'side', eyes: '#6b3d1c', mouth: 'grin', top: { k: 'jacket', c: '#f5c542', mat: 'gold', inner: '#1a1a1a' }, bot: { k: 'pants', c: '#1a1a1a' }, shoe: { k: 'sneakers', c: '#f4f4f4', sole: '#f5c542' }, hats: [['sunglasses', { c: '#f5c542' }], ['chain', { c: '#f5c542' }]] })
  ]);
  add('poor', 'Бедняк', 'm', 'Бедняка', 0, /^(бедняк|бедн(ый|ого|ому|ым)$|нищ|бомж|оборван)/, [
    H({ skin: SK[3], hair: '#5a4a3a', hs: 'spiky', eyes: '#6b3d1c', mouth: 'frown', top: { k: 'tee', c: '#8a7a60' }, bot: { k: 'pants', c: '#5a5040' }, shoe: { k: 'sandals', c: '#6a4a2a' }, hats: [['beard', { c: '#5a4a3a' }]], extra: 'patches' }),
    H({ skin: SK[2], hair: '#3a2a1a', hs: 'curly', eyes: '#3a6ad0', mouth: 'small', top: { k: 'long', c: '#6a6a58' }, bot: { k: 'pants', c: '#4a4a40' }, shoe: { k: 'boots', c: '#3a2a1a' }, hats: [['beanie', { c: '#7a5a3a', pom: false }]], extra: 'patches' })
  ]);
  add('mrbeast', 'Мистер Бист', 'm', 'Мистера Биста', 'Мистера Биста', /^(мистербист|mrbeast|бист(а|у|ом|е)?$|beast$)/, [
    H({ skin: SK[1], hair: '#6a4424', hs: 'short', eyes: '#3a6ad0', mouth: 'grin', top: { k: 'hoodie', c: '#2a8ae8' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['beard', { c: '#6a4424' }]] }),
    H({ skin: SK[1], hair: '#6a4424', hs: 'short', eyes: '#3a6ad0', mouth: 'grin', top: { k: 'tee', c: '#1a1a20', logo: 'star', logoC: '#2a8ae8' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'sneakers', c: '#2a8ae8' }, hats: [['beard', { c: '#6a4424' }]] })
  ], { proper: 1 }, [/^(мистер|мистера|мистеру|мистером|мр|mr) (бист|beast)\S*/]);
  add('cute', 'Няшка', 'f', 'Няшки', 'няшку', /^(няш|милах|милаш|кавай|каваи|kawaii|мимими|милот)/, [
    H({ skin: '#f8dccc', hair: '#ff9ac8', hs: 'pigtails', ek: 'lash', eyes: '#c23a8a', mouth: 'cat', blush: true, top: { k: 'hoodie', c: '#ffc8e0', logo: 'heart', logoC: '#ff4f9a' }, bot: { k: 'skirt', c: '#ffffff' }, shoe: { k: 'shoes', c: '#ff8ac0' }, hats: [['catears', { c: '#ff9ac8', inner: '#ffd0e4' }]] }),
    H({ skin: '#f8e0d4', hair: '#c8a8ff', hs: 'long', ek: 'big', eyes: '#7a3fe4', mouth: 'smile', blush: true, top: { k: 'dress', c: '#e0d0ff', c2: '#f4ecff', len: 5, bowC: '#ff7ab0' }, bot: { k: 'skirt', c: '#e0d0ff' }, shoe: { k: 'shoes', c: '#b48cf0' }, hats: [['bunnyears', { c: '#ffffff', inner: '#ffc0d8' }]] }),
    H({ skin: '#f8dccc', hair: '#f2d16b', hs: 'bun', ek: 'lash', eyes: '#2ab0d8', mouth: 'smile', blush: true, top: { k: 'sweater', c: '#bff0e0', c2: '#ff8ac0', pattern: 'heart' }, bot: { k: 'skirt', c: '#7ad8c0' }, shoe: { k: 'shoes', c: '#ffffff' }, hats: [['bow', { c: '#ff6fb5' }]] })
  ]);
  add('gangster', 'Гангстер', 'm', 'Гангстера', 0, /^(гангстер|мафиоз|мафи(я|и|ю|ей)$|бандит)/, [
    H({ skin: SK[2], hair: '#16161c', hs: 'parted', mouth: 'smirk', brow: 'angry', top: { k: 'suit', c: '#24242c', tie: '#1a1a1a', inner: '#c62828' }, bot: { k: 'pants', c: '#24242c' }, shoe: { k: 'shoes', c: '#111' }, hats: [['cowboy', { c: '#2a2a30', c2: '#c62828' }], ['sunglasses']] }),
    H({ skin: SK[5], hair: '#16161c', hs: 'buzz', mouth: 'smirk', brow: 'angry', top: { k: 'long', c: '#1a1a1e' }, bot: { k: 'jeans', c: '#1a1a1e' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['cap', { c: '#1a1a1e' }], ['chain', { c: '#f5c542' }], ['sunglasses']] })
  ]);
  add('rapper', 'Рэпер', 'm', 'Рэпера', 0, /^(рэпер|репер|реппер|рэппер|rapper)/, [
    H({ skin: SK[6], hair: '#16161c', hs: 'buzz', mouth: 'smirk', top: { k: 'hoodie', c: '#f4f4f4', logo: 'star', logoC: '#c62828' }, bot: { k: 'cargo', c: '#3a3a40' }, shoe: { k: 'sneakers', c: '#c62828' }, hats: [['cap', { c: '#1a1a1a' }], ['chain', { c: '#f5c542' }], ['sunglasses']] }),
    H({ skin: SK[3], hair: '#2a1a10', hs: 'short', mouth: 'smirk', top: { k: 'puffer', c: '#1a1a20', inner: '#c62828' }, bot: { k: 'jeans', c: '#2a2a34' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['beanie', { c: '#c62828', pom: false }], ['chain', { c: '#d8dce4' }]] })
  ]);
  add('skater', 'Скейтер', 'm', 'Скейтера', 0, /^(скейтер|скейтбордист|скейт)/, [
    H({ skin: SK[1], hair: '#c8841e', hs: 'side', mouth: 'grin', top: { k: 'tee', c: '#f08a24', logo: 'bolt', logoC: '#1a1a1a' }, bot: { k: 'shorts', c: '#3a5a8a' }, shoe: { k: 'sneakers', c: '#1a1a1a' }, hats: [['cap', { c: '#c62828' }]] })
  ]);
  add('biker', 'Байкер', 'm', 'Байкера', 0, /^(байкер|мотоциклист)/, [
    H({ skin: SK[2], hair: '#3a3a3a', hs: 'buzz', mouth: 'frown', brow: 'angry', top: { k: 'jacket', c: '#1e1e22', mat: 'leather', inner: '#3a3a40', zip: '#c8ccd6' }, bot: { k: 'jeans', c: '#2a2a34' }, shoe: { k: 'boots', c: '#1a1a1a' }, hats: [['bandana', { c: '#1a1a1a' }], ['beard', { c: '#6a6a6a' }], ['sunglasses']] })
  ]);
  add('punk', 'Панк', 'm', 'Панка', 0, /^панк/, [
    H({ skin: SK[1], hair: '#ff3a8a', hs: 'mohawk', mouth: 'smirk', top: { k: 'jacket', c: '#1e1e22', mat: 'leather', inner: '#c62828' }, bot: { k: 'pants', c: '#c62828', mat: 'plaid', p2: '#1a1a1a' }, shoe: { k: 'boots', c: '#1a1a1a' }, hats: [['chain', { c: '#d8dce4' }]] })
  ]);
  add('emo', 'Эмо', 'm', 'Эмо', 'эмо', /^(эмо|emo|эмарь)$/, [
    H({ skin: '#f2dccb', hair: '#16161c', hs: 'emo', streak: '#ff3a8a', ek: 'sad', eyes: '#5a3a8a', mouth: 'small', top: { k: 'long', c: '#1a1a20', stripes: '#c62828', stripeRows: [2, 5, 8] }, bot: { k: 'jeans', c: '#1a1a20' }, shoe: { k: 'sneakers', c: '#1a1a1a' } })
  ]);
  add('goth', 'Готка', 'f', 'Готки', 'готку', /^(готк|готическ|гот(ы|а|ов)?$)/, [
    H({ skin: '#f2e4dc', hair: '#16161c', hs: 'long', ek: 'lash', eyes: '#8a2a8a', mouth: 'lips', lip: '#5a1a4a', top: { k: 'dress', c: '#1a1a20', c2: '#3a1a3a', len: 8 }, bot: { k: 'skirt', c: '#1a1a20' }, shoe: { k: 'boots', c: '#1a1a1a' }, hats: [['chain', { c: '#d8dce4' }]] })
  ]);
  add('schoolboy', 'Школьник', 'm', 'Школьника', 0, /^(школьник|ученик|первоклашк|первоклассник)/, [
    H({ skin: SK[1], hair: '#5a3218', hs: 'fringe', ek: 'big', eyes: '#3a6ad0', mouth: 'smile', top: { k: 'suit', c: '#1e2a5a', tie: '#c62828', backpack: '#2f5fd8' }, bot: { k: 'pants', c: '#1e2a5a' }, shoe: { k: 'shoes', c: '#1a1a1a' } }),
    H({ skin: SK[2], hair: '#f2d16b', hs: 'short', ek: 'big', eyes: '#2a9d4a', mouth: 'grin', top: { k: 'hoodie', c: '#2a9d4a', backpack: '#f08a24' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'sneakers', c: '#f4f4f4' } })
  ]);
  add('schoolgirl', 'Школьница', 'f', 'Школьницы', 'школьницу', /^(школьниц|ученица|ученицу|первоклассниц)/, [
    H({ skin: SK[0], hair: '#5a3218', hs: 'pigtails', ek: 'lash', eyes: '#2a9d4a', mouth: 'smile', blush: true, top: { k: 'dress', c: '#1e2a5a', c2: '#2a3a7a', len: 5, bowC: '#ffffff', backpack: '#ff6fb5' }, bot: { k: 'skirt', c: '#1e2a5a' }, shoe: { k: 'shoes', c: '#1a1a1a' }, hats: [['bow', { c: '#ffffff' }]] })
  ]);
  add('student', 'Студент', 'm', 'Студента', 0, /^студент(?!к)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'side', mouth: 'smile', top: { k: 'hoodie', c: '#8a9098', backpack: '#24242c' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['glasses', { c: '#1a1a1a' }]] })
  ]);
  add('teacher_f', 'Учительница', 'f', 'Учительницы', 'учительницу', /^(учительниц|училк)/, [
    H({ skin: SK[1], hair: '#6a3a1e', hs: 'bun', ek: 'lash', eyes: '#3a6ad0', mouth: 'lips', top: { k: 'jacket', c: '#7a1a3a', inner: '#f4f4f4' }, bot: { k: 'skirt', c: '#24242c', len: 6 }, shoe: { k: 'heels', c: '#1a1a1a' }, hats: [['glasses', { c: '#5a3a1a' }]] })
  ]);
  add('teacher', 'Учитель', 'm', 'Учителя', 0, /^(учител|препод|педагог)/, [
    H({ skin: SK[2], hair: '#6a6a6a', hs: 'parted', mouth: 'smile', top: { k: 'suit', c: '#6a4a2a', tie: '#2a5ad8' }, bot: { k: 'pants', c: '#4a3a2a' }, shoe: { k: 'shoes', c: '#3a2a1a' }, hats: [['glasses', { c: '#1a1a1a' }], ['mustache', { c: '#6a6a6a' }]] })
  ]);
  add('grandma', 'Бабушка', 'f', 'Бабушки', 'бабушку', /^(бабушк|бабул|бабк|бабуш|баба$|бабу$)/, [
    H({ skin: '#f0c8b0', hair: '#c8c8cc', hs: 'bun', eyes: '#5a6a8a', mouth: 'smile', blush: true, top: { k: 'sweater', c: '#8a3a5a', c2: '#f4e4cc', pattern: 'zig' }, bot: { k: 'skirt', c: '#3a3a4a', len: 6 }, shoe: { k: 'slippers', c: '#c62828' }, hats: [['glasses', { c: '#8a6a3a' }]] }),
    H({ skin: '#f0c8b0', hair: '#d8d8dc', hs: 'short', eyes: '#5a6a8a', mouth: 'smile', blush: true, top: { k: 'long', c: '#3a6a4a' }, bot: { k: 'skirt', c: '#5a3a2a', len: 8 }, shoe: { k: 'boots', c: '#3a2a1a' }, hats: [['bandana', { c: '#e8584a' }]] })
  ]);
  add('grandpa', 'Дедушка', 'm', 'Дедушки', 'дедушку', /^(дедушк|дедул|дед|деда|деду|дедом|старик|старичок|старичк)$/, [
    H({ skin: '#f0c8b0', hair: '#e8e8ec', hs: 'short', eyes: '#5a6a8a', mouth: 'smile', top: { k: 'zip', c: '#6a4a2a', zip: '#c8a86a' }, bot: { k: 'pants', c: '#6a6a72' }, shoe: { k: 'shoes', c: '#3a2a1a' }, hats: [['cap', { c: '#8a8a92' }], ['beard', { c: '#e8e8ec' }], ['glasses', { c: '#5a3a1a' }]] })
  ]);
  add('baby', 'Малыш', 'm', 'Малыша', 0, /^(малыш|младен|ребенок|ребенка|карапуз|бейби|baby|пупс)/, [
    H({ skin: '#f8dccc', hair: '#f8e6a8', hs: 'short', ek: 'big', eyes: '#3a8ad8', mouth: 'o', blush: true, top: { k: 'pajama', c: '#a8d8ff', stars: '#ffffff' }, bot: { k: 'pants', c: '#a8d8ff' }, shoe: { k: 'socks', c: '#ffffff' } }),
    H({ skin: '#f8dccc', hair: '#c8841e', hs: 'short', ek: 'big', eyes: '#2a9d4a', mouth: 'smile', blush: true, top: { k: 'pajama', c: '#ffc8dc' }, bot: { k: 'pants', c: '#ffc8dc' }, shoe: { k: 'socks', c: '#ffffff' }, hats: [['bow', { c: '#ff6fb5' }]] })
  ]);
  add('mom', 'Мама', 'f', 'Мамы', 'маму', /^(мама|маму|мамы|мамой|мамочк|мамул)$/, [
    H({ skin: SK[1], hair: '#6a3a1e', hs: 'wavy', ek: 'lash', eyes: '#2a9d4a', mouth: 'lips', top: { k: 'sweater', c: '#e8d4b0', c2: '#ffffff', pattern: 'heart' }, bot: { k: 'jeans', c: '#3a5a9a' }, shoe: { k: 'sneakers', c: '#f4f4f4' } })
  ]);
  add('dad', 'Папа', 'm', 'Папы', 'папу', /^(папа|папу|папы|папой|папочк|батя|бати|батю|батей)$/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'short', mouth: 'smile', top: { k: 'long', c: '#c62828', mat: 'plaid', p2: '#2a2a30' }, bot: { k: 'jeans', c: '#2c3e66' }, shoe: { k: 'boots', c: '#5a3a1a' }, hats: [['beard', { c: '#3a2414' }]] })
  ]);
  add('bride', 'Невеста', 'f', 'Невесты', 'невесту', /^невест/, [
    H({ skin: SK[0], hair: '#f2d16b', hs: 'bun', ek: 'lash', eyes: '#3a6ad0', mouth: 'lips', blush: true, top: { k: 'dress', c: '#f8f8fc', c2: '#ffffff', len: 10, bowC: '#f4e0e8' }, bot: { k: 'skirt', c: '#f8f8fc' }, shoe: { k: 'heels', c: '#f4f4f4' }, hats: [['flowers', { cs: ['#ffffff', '#ffd0e0', '#ffffff'] }]] })
  ]);
  add('groom', 'Жених', 'm', 'Жениха', 0, /^жених/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'parted', mouth: 'smile', top: { k: 'suit', c: '#16161c', tie: '#16161c' }, bot: { k: 'pants', c: '#16161c' }, shoe: { k: 'shoes', c: '#0e0e10' } })
  ]);
  add('ballerina', 'Балерина', 'f', 'Балерины', 'балерину', /^балерин/, [
    H({ skin: SK[0], hair: '#6a3a1e', hs: 'bun', ek: 'lash', eyes: '#3a6ad0', mouth: 'lips', blush: true, top: { k: 'tank', c: '#ffb0d0' }, bot: { k: 'leggings', c: '#ffd8e8' }, shoe: { k: 'slippers', c: '#ffb0d0' }, extra: 'tutu', tutu: '#ffc0dc' })
  ]);
  add('mermaid', 'Русалка', 'f', 'Русалки', 'русалку', /^(русал|русалоч)/, [
    H({ skin: SK[0], hair: '#e8484a', hs: 'wavy', ek: 'lash', eyes: '#2ab0d8', mouth: 'lips', blush: true, top: { k: 'tank', c: '#a86ae8' }, bot: { k: 'leggings', c: '#2ab0a0' }, shoe: { k: 'none' }, hats: [['flowers', { cs: ['#ff8ac0', '#ffffff', '#7ad0ff'] }]], extra: 'mermaid', tail: '#2ab0a0' }),
    H({ skin: SK[1], hair: '#7ad0ff', hs: 'long', ek: 'lash', eyes: '#7a3fe4', mouth: 'smile', blush: true, top: { k: 'tank', c: '#ff8ac0' }, bot: { k: 'leggings', c: '#a86ae8' }, shoe: { k: 'none' }, extra: 'mermaid', tail: '#a86ae8' })
  ]);
  add('fairy', 'Фея', 'f', 'Феи', 'фею', /^(фея|феи|фею|феей|феечк|фейр)/, [
    H({ skin: SK[0], hair: '#f2d16b', hs: 'long', ek: 'lash', eyes: '#2a9d4a', mouth: 'smile', blush: true, top: { k: 'dress', c: '#8ae08a', c2: '#ffb0d0', len: 5, wings: '#c8f0ff' }, bot: { k: 'skirt', c: '#8ae08a' }, shoe: { k: 'slippers', c: '#ffb0d0' }, hats: [['flowers']] })
  ]);
  add('elf', 'Лесной эльф', 'm', 'Лесного эльфа', 0, /^(эльф(а|у|ом|ы)?$|лесн\S* эльф)/, [
    H({ skin: SK[0], hair: '#f2e4a8', hs: 'long', eyes: '#2a9d4a', mouth: 'small', top: { k: 'long', c: '#3a7a3a', belt: '#6a4424', cape: '#2a5a2a' }, bot: { k: 'pants', c: '#6a4424' }, shoe: { k: 'boots', c: '#4a3018' }, hats: [['headband', { c: '#f5c542' }]] })
  ]);
  add('orc', 'Орк', 'm', 'Орка', 0, /^орк(а|у|ом|и|ов)?$/, [
    H({ skin: '#5a8a3a', hair: '#16161c', hs: 'mohawk', eyes: '#c62828', brow: 'angry', mouth: 'fangs', nose: 'big', top: { k: 'vest', c: '#6a4424', c2: '#5a8a3a', mat: 'leather' }, bot: { k: 'pants', c: '#4a3a2a' }, shoe: { k: 'boots', c: '#2a1a10' } })
  ]);
  add('goblin', 'Гоблин', 'm', 'Гоблина', 0, /^гоблин/, [
    H({ skin: '#7ab04a', hair: '#3a2a1a', hs: 'bald', ek: 'wide', eyes: '#f5c542', mouth: 'teeth', nose: 'big', top: { k: 'long', c: '#6a5030', belt: '#3a2a1a' }, bot: { k: 'shorts', c: '#4a3a2a' }, shoe: { k: 'none' }, extra: 'patches' })
  ]);
  add('troll', 'Тролль', 'm', 'Тролля', 0, /^тролл/, [
    H({ skin: '#8a9a7a', hair: '#c8841e', hs: 'mohawk', eyes: '#3a2a1a', mouth: 'grin', nose: 'big', top: { k: 'none' }, bot: { k: 'shorts', c: '#6a4a2a' }, shoe: { k: 'none' } })
  ]);
  add('pharaoh', 'Фараон', 'm', 'Фараона', 0, /^фараон/, [
    H({ skin: SK[4], hair: '#16161c', hs: 'bald', eyes: '#2a1a10', mouth: 'small', top: { k: 'robe', c: '#f4f0e4', c2: '#f5c542', len: 8 }, shoe: { k: 'sandals', c: '#f5c542' }, extra: 'nemes' })
  ]);
  add('samurai', 'Самурай', 'm', 'Самурая', 0, /^самура/, [
    H({ skin: SK[1], hair: '#16161c', hs: 'bun', brow: 'angry', mouth: 'small', top: { k: 'armor', c: '#a8201a', trim: '#f5c542', glove: '#1a1a1a' }, bot: { k: 'pants', c: '#1a1a20' }, shoe: { k: 'sandals', c: '#3a2a1a' }, hats: [['headband', { c: '#f4f4f4' }]] })
  ]);
  add('spy', 'Шпион', 'm', 'Шпиона', 0, /^(шпион|агент|разведчик)/, [
    H({ skin: SK[2], hair: '#16161c', hs: 'parted', mouth: 'smirk', top: { k: 'suit', c: '#16161c', tie: '#16161c' }, bot: { k: 'pants', c: '#16161c' }, shoe: { k: 'shoes', c: '#0e0e10' }, hats: [['sunglasses']] })
  ]);
  add('thief', 'Вор', 'm', 'Вора', 0, /^(вор(а|у|ом|ы)?$|грабител|воришк)/, [
    H({ skin: SK[2], hair: '#16161c', hs: 'short', mouth: 'smirk', top: { k: 'long', c: '#f4f4f4', mat: 'stripes', p2: '#1a1a1a' }, bot: { k: 'pants', c: '#1a1a1a' }, shoe: { k: 'sneakers', c: '#1a1a1a' }, hats: [['beanie', { c: '#1a1a1a', pom: false }], ['heromask', { c: '#1a1a1a' }]] })
  ]);
  add('tourist', 'Турист', 'm', 'Туриста', 0, /^(турист|путешественн)/, [
    H({ skin: SK[1], hair: '#c8841e', hs: 'short', mouth: 'grin', top: { k: 'tee', c: '#2ab0c4', mat: 'dots', p2: '#ffd23a', backpack: '#f08a24' }, bot: { k: 'shorts', c: '#d8c0a0' }, shoe: { k: 'sandals', c: '#6a4a2a' }, hats: [['cap', { c: '#f4f4f4' }], ['sunglasses']], extra: 'camera' })
  ]);
  add('farmer', 'Фермер', 'm', 'Фермера', 0, /^(фермер|колхозник|огородник|земледел)/, [
    H({ skin: SK[3], hair: '#6a3a1e', hs: 'short', mouth: 'smile', top: { k: 'overalls', c: '#c62828', c2: '#3a5a9a' }, bot: { k: 'pants', c: '#3a5a9a' }, shoe: { k: 'boots', c: '#5a3a1a' }, hats: [['cowboy', { c: '#e8c870', c2: '#c62828' }]] })
  ]);
  add('fisher', 'Рыбак', 'm', 'Рыбака', 0, /^(рыбак|рыболов)/, [
    H({ skin: SK[3], hair: '#6a6a6a', hs: 'short', mouth: 'smile', top: { k: 'vest', c: '#4a6a3a', c2: '#c8c0a0' }, bot: { k: 'pants', c: '#3a4a3a' }, shoe: { k: 'rubber', c: '#2a3a2a' }, hats: [['cowboy', { c: '#6a7a4a' }], ['beard', { c: '#6a6a6a' }]] })
  ]);
  add('hunter', 'Охотник', 'm', 'Охотника', 0, /^(охотник|егерь|егеря)/, [
    H({ skin: SK[2], hair: '#5a3218', hs: 'short', mouth: 'small', top: { k: 'jacket', c: '#5a6a3a', mat: 'camo', p2: '#3a4a2a', inner: '#4a5a2a' }, bot: { k: 'cargo', c: '#4a5a3a' }, shoe: { k: 'boots', c: '#3a2a1a' }, hats: [['cap', { c: '#e8741a' }]] })
  ]);
  add('athlete', 'Спортсмен', 'm', 'Спортсмена', 0, /^(спортсмен|бегун|атлет)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'buzz', mouth: 'grin', top: { k: 'zip', c: '#2a5ad8', zip: '#f4f4f4', stripes: '#f4f4f4', stripeRows: [9] }, bot: { k: 'sweat', c: '#2a5ad8', stripe: '#f4f4f4' }, shoe: { k: 'sneakers', c: '#f4f4f4' } })
  ]);
  add('strong', 'Качок', 'm', 'Качка', 0, /^(качок|качк|бодибилдер|силач|мускул)/, [
    H({ skin: SK[4], hair: '#2a1a10', hs: 'buzz', brow: 'angry', mouth: 'grin', top: { k: 'tank', c: '#f4f4f4' }, bot: { k: 'shorts', c: '#1a1a20' }, shoe: { k: 'sneakers', c: '#c62828' } })
  ]);
  add('boxer', 'Боксёр', 'm', 'Боксёра', 0, /^боксер/, [
    H({ skin: SK[3], hair: '#16161c', hs: 'buzz', brow: 'angry', mouth: 'smirk', top: { k: 'none' }, bot: { k: 'shorts', c: '#c62828', belt: '#f4f4f4' }, shoe: { k: 'boots', c: '#f4f4f4' }, extra: 'boxing', gloveC: '#c62828' })
  ]);
  add('streamer', 'Стример', 'm', 'Стримера', 0, /^(стример|ютубер|тиктокер|блогер)/, [
    H({ skin: SK[1], hair: '#9a5aff', hs: 'spiky', ek: 'big', eyes: '#3af0ff', mouth: 'grin', top: { k: 'hoodie', c: '#1a1a24', logo: 'star', logoC: '#ff3a3a' }, bot: { k: 'jeans', c: '#22242c' }, shoe: { k: 'sneakers', c: '#ff3a3a' }, hats: [['headphones', { c: '#ff3a3a' }]] })
  ]);
  add('scientist', 'Учёный', 'm', 'Учёного', 0, /^(ученый|ученого|ученому|ученым|профессор|химик|изобретател|научн)/, [
    H({ skin: SK[1], hair: '#f4f4f4', hs: 'spiky', mouth: 'grin', top: { k: 'labcoat', c: '#3a7bd5' }, bot: { k: 'pants', c: '#3a3a44' }, shoe: { k: 'shoes', c: '#1a1a1a' }, hats: [['goggles', { c: '#5a3a1a' }]] })
  ]);
  add('mechanic', 'Механик', 'm', 'Механика', 0, /^(механик|автомеханик|слесар|сантехник)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'short', mouth: 'smile', top: { k: 'overalls', c: '#c8c8c8', c2: '#2f4f8f' }, bot: { k: 'pants', c: '#2f4f8f' }, shoe: { k: 'boots', c: '#2a2a2a' }, hats: [['cap', { c: '#2f4f8f' }]], extra: 'paint' })
  ]);
  add('courier', 'Курьер', 'm', 'Курьера', 0, /^(курьер|доставщик)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'short', mouth: 'smile', top: { k: 'jacket', c: '#f5c542', inner: '#1a1a1a', backpack: '#f5c542' }, bot: { k: 'pants', c: '#24242c' }, shoe: { k: 'sneakers', c: '#f4f4f4' }, hats: [['cap', { c: '#f5c542' }]] })
  ]);
  add('magician', 'Фокусник', 'm', 'Фокусника', 0, /^(фокусник|иллюзионист)/, [
    H({ skin: SK[1], hair: '#16161c', hs: 'parted', mouth: 'smirk', top: { k: 'suit', c: '#16161c', tie: '#c62828', cape: '#c62828', gloves: '#f4f4f4' }, bot: { k: 'pants', c: '#16161c' }, shoe: { k: 'shoes', c: '#0e0e10' }, hats: [['tophat', { c: '#16161c' }], ['mustache', { c: '#16161c' }]] })
  ]);
  add('detective', 'Детектив', 'm', 'Детектива', 0, /^(детектив|сыщик|шерлок|следовател)/, [
    H({ skin: SK[1], hair: '#5a3218', hs: 'short', mouth: 'small', top: { k: 'robe', c: '#a8845a', c2: '#8a6a3a', len: 6, belt: '#5a3a1a' }, bot: { k: 'pants', c: '#3a3a44' }, shoe: { k: 'shoes', c: '#3a2a1a' }, hats: [['cowboy', { c: '#8a6a3a', c2: '#3a2a1a' }]] })
  ]);
  add('sailor', 'Моряк', 'm', 'Моряка', 0, /^(моряк|матрос)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'short', mouth: 'smile', top: { k: 'tee', c: '#f4f4f4', mat: 'stripes', p2: '#1e2a5a' }, bot: { k: 'pants', c: '#1e2a5a' }, shoe: { k: 'shoes', c: '#1a1a1a' }, hats: [['cap', { c: '#f4f4f4' }]] })
  ]);
  add('pilot', 'Пилот', 'm', 'Пилота', 0, /^(пилот|летчик|авиатор)/, [
    H({ skin: SK[2], hair: '#3a2414', hs: 'parted', mouth: 'smile', top: { k: 'uniform', c: '#1e2a5a', c2: '#f5c542' }, bot: { k: 'pants', c: '#1e2a5a' }, shoe: { k: 'shoes', c: '#0e0e10' }, hats: [['cap', { c: '#1e2a5a' }], ['sunglasses', { c: '#c8a86a' }]] })
  ]);
  add('dj', 'Диджей', 'm', 'Диджея', 0, /^(диджей|dj|ди джей)/, [
    H({ skin: SK[5], hair: '#16161c', hs: 'buzz', mouth: 'grin', top: { k: 'hoodie', c: '#16161c', logo: 'note', logoC: '#39ff8a' }, bot: { k: 'jeans', c: '#16161c' }, shoe: { k: 'sneakers', c: '#39ff8a' }, hats: [['headphones', { c: '#39ff8a' }], ['sunglasses']] })
  ]);
  add('cyber', 'Киберпанк', 'm', 'Киберпанка', 0, /^(киберпанк|кибер)/, [
    H({ skin: SK[1], hair: '#ff2a8a', hs: 'spiky', ek: 'glow', eyes: '#3af0ff', mouth: 'smirk', top: { k: 'jacket', c: '#16161c', inner: '#ff2a8a', zip: '#3af0ff' }, bot: { k: 'cargo', c: '#24242c' }, shoe: { k: 'boots', c: '#3af0ff' }, hats: [['goggles', { c: '#3af0ff' }]] })
  ]);
  add('anime_g', 'Аниме-девочка', 'f', 'Аниме-девочки', 'аниме-девочку', /^(анимешниц|тянк|тян$|тяночк)/, [
    H({ skin: SK[0], hair: '#5ab0ff', hs: 'long', ek: 'big', eyes: '#2a5ad8', mouth: 'smile', blush: true, top: { k: 'dress', c: '#f4f4f4', c2: '#1e2a5a', len: 5, bowC: '#c62828' }, bot: { k: 'skirt', c: '#1e2a5a' }, shoe: { k: 'shoes', c: '#5a3a1a' } })
  ], null, [/^аниме\S* (девочк|девушк)\S*/]);
  add('anime', 'Аниме-герой', 'm', 'Аниме-героя', 0, /^(аниме|анимешн|анимэ|анимешник)/, [
    H({ skin: SK[0], hair: '#f08a24', hs: 'spiky', ek: 'big', eyes: '#2a5ad8', mouth: 'grin', top: { k: 'uniform', c: '#24242c', c2: '#f5c542' }, bot: { k: 'pants', c: '#24242c' }, shoe: { k: 'sneakers', c: '#f4f4f4' } }),
    H({ skin: SK[1], hair: '#16161c', hs: 'spiky', ek: 'big', eyes: '#c62828', mouth: 'smirk', top: { k: 'kimono', c: '#f08a24', c2: '#1a1a1a' }, bot: { k: 'pants', c: '#f08a24' }, shoe: { k: 'sandals', c: '#2a2a30' }, hats: [['headband', { c: '#2a5ad8' }]] })
  ]);
  add('beauty', 'Красотка', 'f', 'Красотки', 'красотку', /^(красотк|красавиц|гламур)/, [
    H({ skin: SK[1], hair: '#f2d16b', hs: 'wavy', ek: 'lash', eyes: '#2a9d4a', mouth: 'lips', lip: '#d8283a', blush: true, top: { k: 'dress', c: '#d8283a', c2: '#e8384a', len: 6 }, bot: { k: 'skirt', c: '#d8283a' }, shoe: { k: 'heels', c: '#d8283a' }, hats: [['sunglasses']] })
  ]);
  add('prince', 'Принц', 'm', 'Принца', 0, /^принц(а|у|ем|ы)?$/, [
    H({ skin: SK[1], hair: '#f2d16b', hs: 'side', eyes: '#3a6ad0', mouth: 'smile', top: { k: 'uniform', c: '#f4f4f4', c2: '#f5c542', cape: '#2a5ad8' }, bot: { k: 'pants', c: '#2a5ad8' }, shoe: { k: 'boots', c: '#3a2a1a' }, hats: [['crown', { c: '#f5c542' }]] })
  ]);
  add('nurse', 'Медсестра', 'f', 'Медсестры', 'медсестру', /^(медсестр|медсестричк)/, [
    H({ skin: SK[1], hair: '#6a3a1e', hs: 'bun', ek: 'lash', eyes: '#3a6ad0', mouth: 'smile', top: { k: 'dress', c: '#f4f6f8', c2: '#ffffff', len: 5, logo: 'plus', logoC: '#d8283a' }, bot: { k: 'skirt', c: '#f4f6f8' }, shoe: { k: 'shoes', c: '#f4f4f4' } })
  ]);
  add('heroine', 'Супергероиня', 'f', 'Супергероини', 'супергероиню', /^супергероин/, [
    H({ skin: SK[1], hair: '#16161c', hs: 'long', ek: 'lash', eyes: '#3a6ad0', mouth: 'smirk', top: { k: 'long', c: '#7a3fe4', logo: 'star', logoC: '#f5c542', cape: '#f5c542', belt: '#f5c542' }, bot: { k: 'leggings', c: '#7a3fe4' }, shoe: { k: 'boots', c: '#f5c542' }, hats: [['heromask', { c: '#7a3fe4' }]] })
  ]);
  // герои фильмов и мемы — «по мотивам», своими пикселями
  add('spiderhero', 'Человек-паук', 'm', 'Человека-паука', 0, /^(спайдермен|спайдер|спайди)/, [
    H({ skin: '#d42a2a', hair: '#d42a2a', hs: 'bald', top: { k: 'long', c: '#d42a2a', sleeveC: '#2a4ab8', hands: false, gloves: '#d42a2a' }, bot: { k: 'leggings', c: '#2a4ab8' }, shoe: { k: 'boots', c: '#d42a2a' }, extra: 'spiderhead' })
  ], null, [/^(человек\S* паук\S*|spider ?man\S*)/]);
  add('bathero', 'Бэтмен', 'm', 'Бэтмена', 0, /^(бэтмен|бетмен|бэтмэн|бетмэн|batman)/, [
    H({ skin: SK[1], hair: '#1e1e26', hs: 'bald', mouth: 'frown', top: { k: 'long', c: '#4a4a54', logo: 'bat', logoC: '#16161c', cape: '#16161c', belt: '#f5c542', gloves: '#16161c' }, bot: { k: 'leggings', c: '#4a4a54' }, shoe: { k: 'boots', c: '#16161c' }, extra: 'batcowl' })
  ]);
  add('ironhero', 'Железный человек', 'm', 'Железного человека', 0, /^(айронмен|айрон|ironman)/, [
    H({ skin: SK[1], hs: 'bald', top: { k: 'armor', c: '#b81c1c', trim: '#f0c040', glove: '#f0c040' }, bot: { k: 'pants', c: '#b81c1c', mat: 'metal' }, shoe: { k: 'boots', c: '#f0c040' }, extra: 'ironhelm' })
  ], null, [/^(железн\S* человек\S*|iron man)/]);
  add('hulk', 'Халк', 'm', 'Халка', 0, /^(халк|hulk)/, [
    H({ skin: '#4a9a3a', hair: '#16161c', hs: 'short', eyes: '#2a6a1a', brow: 'angry', mouth: 'teeth', top: { k: 'none' }, bot: { k: 'shorts', c: '#6a2a8a' }, shoe: { k: 'none' }, extra: 'patches' })
  ]);
  add('crewmate', 'Амогус', 'm', 'Амогуса', 0, /^(амогус|амонгус|амонг|among|amogus|предател|импостер|импостор|импостэр)/, [
    { lib: 'crewmate', v: { c: '#c8281e' } }, { lib: 'crewmate', v: { c: '#2a5ad8' } }, { lib: 'crewmate', v: { c: '#3aa84a', hat: ['beanie', { c: '#f4f4f4' }] } }
  ], null, [/^(амонг ас|among us)\S*/]);
  add('huggy', 'Хаги Ваги', 'm', 'Хаги Ваги', 'Хаги Ваги', /^(хагиваги|хаги|хагги|хуги|huggy)/, [
    { lib: 'huggy', v: {} }, { lib: 'huggy', v: { c: '#ff6fb5', hand: '#ffd23a' } }
  ], { proper: 1 }, [/^(хаги|хагги|хуги|huggy)\S* (ваги|вагги|вуги|wuggy)\S*/]);
  add('cameraman', 'Камерамен', 'm', 'Камерамена', 0, /^(камерамен|камерамэн|кемерамен|cameraman|камерам)/, [
    H({ skin: SK[2], hs: 'bald', top: { k: 'suit', c: '#24242c', tie: '#1a1a1a', inner: '#f4f4f4' }, bot: { k: 'pants', c: '#24242c' }, shoe: { k: 'shoes', c: '#111' }, extra: 'camhead' })
  ], null, [/^(человек\S* камер\S*|камера мен\S*)/]);
  add('tvman', 'ТВ-мен', 'm', 'ТВ-мена', 0, /^(твмен|тивимен|tvman|тв-мен)/, [
    H({ skin: SK[2], hs: 'bald', top: { k: 'suit', c: '#2a2a34', tie: '#c62828', inner: '#f4f4f4' }, bot: { k: 'pants', c: '#2a2a34' }, shoe: { k: 'shoes', c: '#111' }, extra: 'tvhead' }),
    H({ skin: SK[2], hs: 'bald', top: { k: 'suit', c: '#f4f4f4', tie: '#2a5ad8' }, bot: { k: 'pants', c: '#f4f4f4' }, shoe: { k: 'shoes', c: '#111' }, extra: 'tvhead', screen: '#ff6fb5', headC: '#f4f4f4' })
  ], null, [/^(тв|tv|ти ви) ?(мен|man|мэн)\S*/, /^человек\S* телевизор\S*/]);
  add('speakerman', 'Спикермен', 'm', 'Спикермена', 0, /^(спикермен|спикермэн|speakerman|колонкомен)/, [
    H({ skin: SK[2], hs: 'bald', top: { k: 'suit', c: '#1a1a20', tie: '#c62828', inner: '#f4f4f4' }, bot: { k: 'pants', c: '#1a1a20' }, shoe: { k: 'shoes', c: '#111' }, extra: 'speakerhead' })
  ], null, [/^(человек\S* колонк\S*|спикер мен\S*)/]);

  // мемы: у них готовые скины в каталоге (skinlib5) — ИИ берёт их за основу и добавляет шапки, цвета, материалы
  const meme = (k, n, g, gen, acc, re, id, phr) => P.push([{ k, n, g, gen, acc, re, opt: { catId: 's-g-meme-' + id, catRe: re, proper: 1 } }, phr]);
  meme('m67', 'Сикс Севен (67)', 'm', 'Сикс Севена (67)', 0, /^(67|сикссевен|сиксевен|sixseven)$/, '67', [/^(6 7|six seven|сикс севен|шесть семь|шестьдесят семь)(?= |$)/]);
  meme('msigma', 'Сигма', 'm', 'Сигмы', 'сигму', /^(сигм|sigma)/, 'sigma');
  meme('mchad', 'Гигачад', 'm', 'Гигачада', 0, /^(гигачад|gigachad|чад(а|у|ом)?$|chad)/, 'gigachad', [/^гига чад\S*/]);
  meme('mskuf', 'Скуф', 'm', 'Скуфа', 0, /^(скуф|skuf)/, 'skuf');
  meme('malt', 'Альтушка', 'f', 'Альтушки', 'альтушку', /^(альтушк|альтух)/, 'alt');
  meme('mnpc', 'NPC', 'm', 'NPC', 'NPC', /^(npc|нпс|нпц)$/, 'npc');
  meme('mdoge', 'Доге', 'm', 'Доге', 'Доге', /^(доге|doge|сиба)$/, 'doge');
  meme('mfloppa', 'Шлёпа', 'm', 'Шлёпы', 'Шлёпу', /^(шлепа|шлепу|шлепы|шлепой|шлепка|floppa|флоппа)$/, 'floppa');
  meme('mchipi', 'Чипи-чипи кот', 'm', 'Чипи-чипи кота', 0, /^(чипи|chipi)/, 'chipi');
  meme('mtung', 'Тунг Тунг Тунг Сахур', 'm', 'Тунг Тунг Сахура', 0, /^(тунг|tung|сахур|sahur)/, 'tung');
  meme('mtrala', 'Тралалело Тралала', 'm', 'Тралалело', 'Тралалело', /^(тралалел|тралала|tralalero|tralala)/, 'trala');
  meme('mbomb', 'Бомбардиро Крокодило', 'm', 'Бомбардиро Крокодило', 'Бомбардиро Крокодило', /^(бомбардир|bombardiro|крокодило)/, 'bombardiro');
  meme('mcappu', 'Балерина Капучина', 'f', 'Балерины Капучины', 'Балерину Капучину', /^(капучин(а|у|ы|ой)$|cappuccina)/, 'ballerina', [/^балерин\S* капучин\S*/]);
  meme('massa', 'Капучино Ассасино', 'm', 'Капучино Ассасино', 'Капучино Ассасино', /^(ассасино|assassino|капучино)$/, 'assassino', [/^капучино ассасин\S*/]);
  meme('mpata', 'Брр Брр Патапим', 'm', 'Патапима', 0, /^(патапим|patapim)/, 'patapim', [/^брр брр\S*/]);
  meme('mchimp', 'Шимпанзини Бананини', 'm', 'Шимпанзини Бананини', 'Шимпанзини Бананини', /^(шимпанзин|бананини|chimpanzini)/, 'chimpanzini');
  meme('mlirili', 'Лирили Ларила', 'm', 'Лирили Ларилу', 'Лирили Ларилу', /^(лирили|ларила|lirili)/, 'lirili');
  meme('mtripi', 'Трипи Тропи', 'm', 'Трипи Тропи', 'Трипи Тропи', /^(трипи|тропи|tripi)$/, 'tripi');
  // подписи вариантов: «Мистер Бист в синем худи» и «Мистер Бист в чёрной футболке», а не два одинаковых
  const LOOKT = {
    rich: ['в чёрном костюме', 'в белом костюме', 'в золотой куртке'], poor: ['в заплатках', 'в старой шапке'], mrbeast: ['в синем худи', 'в чёрной футболке'],
    cute: ['с кошачьими ушками', 'с заячьими ушками', 'с бантиком'], gangster: ['в шляпе', 'в кепке'], rapper: ['в белом худи', 'в пуховике'],
    schoolboy: ['в форме', 'в худи'], grandma: ['в свитере', 'в платке'], baby: ['в голубой пижаме', 'в розовой пижаме'], mermaid: ['с бирюзовым хвостом', 'с фиолетовым хвостом'],
    anime: ['в форме', 'в кимоно'], crewmate: ['(красный)', '(синий)', '(зелёный)'], huggy: ['(синий)', '(розовый)'], tvman: ['в чёрном костюме', 'в белом костюме']
  };
  for (const [o] of P) { const t = LOOKT[o.k]; if (t) o.opt.looks.forEach((lk, i) => { if (t[i]) lk.t = t[i]; }); }
  for (const [o, phr] of P) AI.addSubj(o, phr);
  // сезон в описании скина → вещи: «летний Домер», «зимний крипер», «осенняя няшка», «весенний зомби»
  const SEASON = [[/(^|[^а-я])летн[а-я]*/gi, ' в тёмных очках в футболке '], [/(^|[^а-я])зимн[а-я]*/gi, ' в шапке и шарфе '], [/(^|[^а-я])осенн[а-я]*/gi, ' в шарфе в куртке '], [/(^|[^а-я])весенн[а-я]*/gi, ' с цветком ']];
  AI.seasonWords = t => { let s = String(t || ''); for (const [re, to] of SEASON) s = s.replace(re, (m, a) => a + to); return s; };
  AI.PEOPLE = P.map(x => x[0].k);
})();
