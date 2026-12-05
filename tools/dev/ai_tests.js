// ВРЕМЕННЫЕ тесты «ИИ MC HUB» (не публиковать; копия — tools/dev/ai_tests.js). Запуск: AI_RUN() → { pass, total, fails }
window.AI_TESTS = [
  // --- скины: блогеры + материалы ---
  ['сделай золотого домера', { type: 'skin', real: 'domer', mat: 'gold', noAcc: 1, name: /^Золотой Домер$/ }],
  ['золотой Домер', { type: 'skin', real: 'domer', mat: 'gold', noAcc: 1 }],
  ['Скин: короче ну сделай мне золотого домера пж', { type: 'skin', real: 'domer', mat: 'gold', noAcc: 1 }],
  ['домер из алмазов', { type: 'skin', real: 'domer', mat: 'diamond', noAcc: 1, name: /Алмазный Домер/ }],
  ['нубик-зомби', { type: 'skin', real: 'nubik', mat: 'zombie', name: /Нубик-зомби/ }],
  ['зомби нубик', { type: 'skin', real: 'nubik', mat: 'zombie' }],
  ['компот в короне', { type: 'skin', real: 'kompot', acc: ['crown'], mat: null }],
  ['тумка в тёмных очках', { type: 'skin', real: 'tumka', acc: ['sunglasses'] }],
  ['лололошка огненный', { type: 'skin', real: 'lololoshka', mat: 'fire' }],
  ['синий домер', { type: 'skin', real: 'domer', tint: 1, mat: null }],
  ['домер призрак', { type: 'skin', real: 'domer', mat: 'ghost' }],
  ['робот домер', { type: 'skin', real: 'domer', mat: 'robot' }],
  ['шоколадный домер', { type: 'skin', real: 'domer', mat: 'chocolate' }],
  ['серебряный нубик', { type: 'skin', real: 'nubik', mat: 'silver' }],
  ['злой домер', { type: 'skin', real: 'domer', evil: 1, name: /^Злой Домер$/ }],
  ['домер со светящимися глазами', { type: 'skin', real: 'domer', glow: 1, noAcc: 1 }],
  ['домер в костюме крипера', { type: 'skin', real: 'domer', bodyFrom: 'creeper' }],
  ['домер ведьма', { type: 'skin', real: 'domer', costume: 'witch' }],
  ['нубик ангел', { type: 'skin', real: 'nubik', costume: 'angel' }],
  ['домер дед мороз', { type: 'skin', real: 'domer', costume: 'santa' }],
  // --- скины: мобы ---
  ['крипер в новогодней шапке', { type: 'skin', mob: 'creeper', acc: ['santa'], mat: null, name: /Крипер в новогодней шапке/ }],
  ['слизень-дед-мороз', { type: 'skin', mob: 'slime', costume: 'santa' }],
  ['эндермен в костюме', { type: 'skin', mob: 'enderman', wear: 'suit' }],
  ['эндермен в костюме ниндзя', { type: 'skin', mob: 'enderman', costume: 'ninja' }],
  ['ледяной скелет с мечом', { type: 'skin', mob: 'skeleton', mat: 'ice', acc: ['sword'] }],
  ['ледяной скелет с алмазным мечом', { type: 'skin', mob: 'skeleton', mat: 'ice', acc: ['sword'], accMat: { sword: 'diamond' }, name: /с алмазным мечом/ }],
  ['красный крипер', { type: 'skin', mob: 'creeper', tint: 1 }],
  ['неоновый эндермен', { type: 'skin', mob: 'enderman', mat: 'neon' }],
  ['свинья в короне', { type: 'skin', mob: 'pig', acc: ['crown'] }],
  ['житель с мечом', { type: 'skin', mob: 'villager', acc: ['sword'] }],
  ['скин железный голем', { type: 'skin', mob: 'irongolem', mat: null }],
  ['снеговик в шарфе', { type: 'skin', mob: 'snowgolem', acc: ['scarf'] }],
  ['скин херобрин', { type: 'skin', mob: 'herobrine' }],
  ['скин визер скелет', { type: 'skin', mob: 'wither_skeleton' }],
  ['золотой крипер с короной', { type: 'skin', mob: 'creeper', mat: 'gold', acc: ['crown'] }],
  ['лавовый крипер', { type: 'skin', mob: 'creeper', mat: 'lava' }],
  ['изумрудный стив', { type: 'skin', mob: 'steve', mat: 'emerald' }],
  ['алекс в шляпе ведьмы', { type: 'skin', mob: 'alex', acc: ['witchhat'] }],
  ['скин ведьма', { type: 'skin', mob: 'witch' }],
  ['пчела в очках', { type: 'skin', mob: 'bee', acc: ['glasses'] }],
  ['крепер в шапке', { type: 'skin', mob: 'creeper', acc: ['beanie'] }],
  ['скин эндэрмэн', { type: 'skin', mob: 'enderman' }],
  ['скин костюм крипера', { type: 'skin', mob: 'creeper', noWear: 1 }],
  ['скин варден', { type: 'skin', mob: 'warden' }],
  ['аксолотль в короне', { type: 'skin', mob: 'axolotl', acc: ['crown'] }],
  // --- скины: каталог и люди ---
  ['радужный кот', { type: 'skin', cat: 's-kitty', mat: 'rainbow' }],
  ['скин пират', { type: 'skin', cat: 's-pirate' }],
  ['панда', { type: 'skin', cat: 's-panda' }],
  ['тень', { type: 'skin', cat: 's-shadow' }],
  ['алмазный воин', { type: 'skin', cat: 's-diamond', mat: null }],
  ['скин: ниндзя в синем худи с красными глазами', { type: 'skin', cat: 's-ninja', wear: 'hoodie', eyes: 1 }],
  ['девочка в розовом платье', { type: 'skin', cat: 's-girl', wear: 'dress', name: /^Девочка в платье$/ }],
  ['парень в синем худи с наушниками', { type: 'skin', spec: 1, wear: 'hoodie', acc: ['headphones'] }],
  ['скин полицейский', { type: 'skin', anyBase: 1 }],
  ['скин в красной кепке', { type: 'skin', spec: 1, acc: ['cap'] }],
  // --- вопросы ---
  ['крипер', { type: 'ask' }],
  ['дракон', { type: 'ask' }],
  ['кот', { type: 'ask' }],
  ['ангел', { type: 'skin', name: /ангел/i }],
  ['эндермен с красными глазами', { type: 'skin', mob: 'enderman', eyes: 1, name: /с красными глазами/ }],
  ['домер злой с огненными глазами', { type: 'skin', real: 'domer', evil: 1, glow: 1 }],
  ['ну короче сделай мне пожалуйста такого золотого домера в шапке деда мороза и чтобы с мечом', { type: 'skin', real: 'domer', mat: 'gold', acc: ['santa', 'sword'] }],
  ['сделай красным', { type: 'skin', spec: 1, name: /красный/, oldSpec: 1 }],
  ['сделай скин шрека', { type: 'askwho' }],
  ['Домер', { type: 'skin', real: 'domer', noAcc: 1, mat: 'gold', after: ['скин шрек золотой'] }],
  // --- правки готового скина ---
  ['сделай алмазным', { type: 'skin', real: 'domer', mat: 'diamond', name: /Алмазный Домер/, after: ['золотой домер'] }],
  ['убери шапку', { type: 'skin', mob: 'creeper', noAcc: 1, after: ['крипер в новогодней шапке'] }],
  ['добавь корону', { type: 'skin', real: 'domer', acc: ['crown'], after: ['скин домер'] }],
  ['сделай красным', { type: 'skin', cat: 's-ninja', tint: 1, after: ['скин ниндзя'], name: /^Красный ниндзя$/ }],
  ['добавь меч', { type: 'skin', real: 'domer', mat: 'gold', acc: ['sword'], after: ['золотой домер'] }],
  // --- читы ---
  ['чит летать', { type: 'cheat', cheats: ['fly'] }],
  ['летать и быстро бегать', { type: 'cheat', cheats: ['fly', 'speed'] }],
  ['чит на алмазы', { type: 'cheat', cheats: ['diamond_ore'] }],
  ['хочу бессмертие', { type: 'cheat', cheats: ['god'] }],
  // --- шейдеры ---
  ['шейдер розовая вода и светлячки', { type: 'shader', parts: ['water', 'fireflies'] }],
  ['красивая вода и звёзды', { type: 'shader', parts: ['water', 'stars'] }],
  ['шейдр снег', { type: 'shader', parts: ['snow'] }],
  ['шейдер с тенями', { type: 'shader', parts: ['hd'] }],
  // --- моды ---
  ['мод огромный злой зелёный монстр который нападает ночью и роняет алмазы', { type: 'mod', kind: 'mob', hostile: 1, name: /монстр/i }],
  ['мод добрый синий робот помощник', { type: 'mod', kind: 'mob', skinCat: 's-robot' }],
  ['мод золотой домер который нападает', { type: 'mod', kind: 'mob', skinReal: 'domer', skinMat: 'gold', hostile: 1 }],
  ['мод крипер в шапке который нападает', { type: 'mod', kind: 'mob', skinMob: 'creeper', hostile: 1 }],
  ['мод розовая мебель', { type: 'mod', kind: 'furniture' }],
  ['мебель', { type: 'mod', kind: 'furniture', name: /^Мебель$/ }],
  ['мод лифт из золотых блоков', { type: 'mod', kind: 'elevator' }],
  ['мод дракон', { type: 'mod', kind: 'mob' }]
];
window.AI_RUN = function (only) {
  const res = [];
  for (const [phrase, ex] of AI_TESTS) {
    if (only && !only.test(phrase)) continue;
    const ctx = {}; let r;
    if (ex.oldSpec) ctx.last = { kind: 'skin', id: 'u-old', name: 'Герой в худи (синий)', src: 'скин в синем худи', data: { skin: '#e8b892', hair: '#4a2a14', top: { style: 'hoodie', color: '#2f5fd8' }, pants: '#2c3e66', extras: [] } };
    try { for (const q of ex.after || []) MC.ai.make(q, ctx); r = MC.ai.make(phrase, ctx); }
    catch (e) { res.push({ phrase, ok: false, errs: ['ОШИБКА ' + (e.stack || e)] }); continue; }
    const errs = [], sp = r.spec, d = sp && sp.data, ck = (c, m) => { if (!c) errs.push(m); };
    if (ex.type === 'ask') ck(!sp && r.ask && r.ask.indexOf('Скин') >= 0, 'ожидал вопрос «скин/мод?», а получил ' + (sp ? sp.kind + ' ' + sp.name : r.text));
    else if (ex.type === 'askwho') ck(!sp && r.ask && r.ask.length === 3 && r.ask.indexOf('Скин') < 0, 'ожидал 3 варианта: ' + JSON.stringify(r.ask) + ' ' + (sp ? sp.name : ''));
    else ck(sp && sp.kind === ex.type, 'тип ' + (sp ? sp.kind : r.text));
    if (sp && sp.kind === 'skin') {
      const b = d.base || {};
      if (ex.real) ck(b.real === ex.real, 'основа ' + JSON.stringify(b));
      if (ex.mob) ck(b.mob === ex.mob, 'основа ' + JSON.stringify(b));
      if (ex.cat) ck(b.cat === ex.cat, 'основа ' + JSON.stringify(b));
      if (ex.spec) ck(!!b.spec, 'основа ' + JSON.stringify(b));
      if ('mat' in ex) ck((d.mat || null) === ex.mat, 'материал ' + d.mat);
      if (ex.tint) ck(!!d.tint || (b.spec && b.spec.top), 'нет цвета');
      if (ex.acc) ck(ex.acc.every(a => (d.acc || []).indexOf(a) >= 0), 'вещи ' + JSON.stringify(d.acc));
      if (ex.noAcc) ck(!(d.acc || []).length && !d.costume, 'лишние вещи ' + JSON.stringify(d.acc) + ' ' + d.costume);
      if (ex.accMat) for (const k in ex.accMat) ck(d.accMat && d.accMat[k] === ex.accMat[k], 'материал вещи ' + JSON.stringify(d.accMat));
      if (ex.wear) ck(d.wear === ex.wear, 'одежда ' + d.wear);
      if (ex.noWear) ck(!d.wear, 'лишняя одежда ' + d.wear);
      if (ex.costume) ck(d.costume === ex.costume, 'наряд ' + d.costume);
      if (ex.bodyFrom) ck(d.bodyFrom === ex.bodyFrom, 'тело ' + d.bodyFrom);
      if (ex.glow) ck(!!d.glowEyes, 'глаза не светятся');
      if (ex.evil) ck(!!d.evil, 'не злой');
      if (ex.eyes) ck(!!(d.parts && d.parts.eyes) || (b.spec && b.spec.eyes), 'глаза не перекрашены');
      if (ex.name) ck(ex.name.test(sp.name), 'имя «' + sp.name + '»');
      try { const c = MC.skins.make(d); ck(c && c.width === 64, 'нет картинки'); } catch (e) { errs.push('рисование: ' + e); }
    }
    if (sp && sp.kind === 'cheat' && ex.cheats) ck(ex.cheats.every(k => d.cheats.indexOf(k) >= 0 || d.effects.some(e => e[0] === k) || d.ores.indexOf(k) >= 0), 'чит ' + JSON.stringify(d));
    if (sp && sp.kind === 'shader' && ex.parts) ck(ex.parts.every(k => d.parts.some(p => p[0] === k)), 'шейдер ' + JSON.stringify(d.parts.map(p => p[0])));
    if (sp && sp.kind === 'mod') {
      if (ex.kind) ck(d.kind === ex.kind, 'вид мода ' + d.kind);
      if (ex.hostile) ck(!!d.hostile, 'не злой');
      const sk = d.skin && d.skin.v === 2 ? d.skin.base : null;
      if (ex.skinReal) ck(sk && sk.real === ex.skinReal, 'скин моба ' + JSON.stringify(d.skin && d.skin.base));
      if (ex.skinMob) ck(sk && sk.mob === ex.skinMob, 'скин моба ' + JSON.stringify(d.skin && d.skin.base));
      if (ex.skinCat) ck(sk && sk.cat === ex.skinCat, 'скин моба ' + JSON.stringify(d.skin && d.skin.base));
      if (ex.skinMat) ck(d.skin && d.skin.mat === ex.skinMat, 'материал моба ' + (d.skin && d.skin.mat));
      if (ex.name) ck(ex.name.test(sp.name), 'имя «' + sp.name + '»');
      try { const it = MC.ai.build(sp); const ps = it.parts(); ck(ps.length > 0, 'пустой мод'); } catch (e) { errs.push('сборка мода: ' + e); }
    }
    res.push({ phrase, ok: !errs.length, errs, name: sp ? sp.kind + ': ' + sp.name : 'вопрос: ' + JSON.stringify(r.ask), say: r.text });
  }
  return { pass: res.filter(x => x.ok).length, total: res.length, fails: res.filter(x => !x.ok), all: res };
};
// коллаж: фраза + 3D-скин (спереди и сзади)
window.AI_COLLAGE = function (phrases, name, cols) {
  cols = cols || 4; const W = 300, H = 330, rows = Math.ceil(phrases.length / cols);
  const C = MC.canvas(W * cols, H * rows), x = C.getContext('2d');
  x.fillStyle = '#17131f'; x.fillRect(0, 0, C.width, C.height);
  phrases.forEach((ph, i) => {
    const ctx = {}; let r = null; const steps = [].concat(ph);
    for (const q of steps) r = MC.ai.make(q, ctx);
    const cx = (i % cols) * W, cy = Math.floor(i / cols) * H;
    x.fillStyle = '#231d30'; x.fillRect(cx + 6, cy + 6, W - 12, H - 12);
    if (r && r.spec && r.spec.kind === 'skin') {
      const sk = MC.skins.make(r.spec.data);
      for (const [k, yaw] of [[0, -0.5], [1, Math.PI - 0.5]]) { const c = MC.canvas(140, 230); MC.skins.render3d(c, sk, yaw, { pitch: 0.12 }); x.drawImage(c, cx + 10 + k * 140, cy + 52); }
      x.fillStyle = '#ffe58a'; x.font = 'bold 15px sans-serif'; x.fillText(r.spec.name.slice(0, 34), cx + 14, cy + 300);
    } else { x.fillStyle = '#ff8a8a'; x.font = '14px sans-serif'; x.fillText('не скин', cx + 14, cy + 300); }
    x.fillStyle = '#ffffff'; x.font = '15px sans-serif';
    const t = '«' + steps.join(' → ') + '»'; x.fillText(t.slice(0, 38), cx + 14, cy + 26); if (t.length > 38) x.fillText(t.slice(38, 76), cx + 14, cy + 44);
  });
  return fetch('http://127.0.0.1:8907/', { method: 'POST', body: name + '|' + C.toDataURL('image/png') }).then(r => r.text());
};
// разговор: сначала «делать?», потом делает; вопросы — ответ, а не мод. AI_FLOW() → { pass, total, fails }
window.AI_FLOW_TESTS = [
  [['сделай золотого домера'], { offer: /Золотой Домер/, noSpec: 1 }],
  [['сделай золотого домера', 'да'], { spec: /^Золотой Домер$/ }],
  [['сделай золотого домера', 'Да, делай'], { spec: /^Золотой Домер$/ }],
  [['сделай золотого домера', 'нет'], { noSpec: 1, noOffer: 1 }],
  [['сделай золотого домера', 'сделай синим'], { offer: /Синий Домер/, noSpec: 1 }],
  [['сделай золотого домера', 'сделай синим', 'да'], { spec: /Синий Домер/ }],
  [['сделай золотого домера', 'да', 'добавь корону'], { offer: /корон/, noSpec: 1 }],
  [['сделай золотого домера', 'да', 'добавь корону', 'да'], { spec: /корон/, sameId: 1 }],
  [['хочу скин крипера в шапке', 'Да, делай'], { spec: /Крипер в шапке/ }],
  [['домер в шапке'], { offer: /Домер в шапке/ }],
  [['сделай богача'], { offer: /Богач/ }],
  [['мистер бист в новогодней шапке', 'да'], { spec: /Мистер Бист.* новогодней шапке/ }],
  [['няшка'], { offer: /Няшка/ }],
  [['летний домер', 'да'], { spec: /Домер/ }],
  [['можешь сделать богача?'], { offer: /Богач/, noSpec: 1 }],
  [['мод: огромный злой зелёный монстр, который нападает ночью'], { offer: /монстр/i, noSpec: 1 }],
  [['мод: огромный злой зелёный монстр, который нападает ночью', 'да'], { kind: 'mod' }],
  [['чит летать и быстро бегать', 'давай'], { kind: 'cheat' }],
  [['шейдер розовая вода', 'ок'], { kind: 'shader' }],
  [['что такое крипер?'], { noSpec: 1, noOffer: 1, text: /взрыв/i }],
  [['как приручить волка'], { noSpec: 1, noOffer: 1, text: /кост/i }],
  [['привет'], { noSpec: 1, noOffer: 1 }],
  [['спасибо'], { noSpec: 1, noOffer: 1 }],
  [['кто такой домер?'], { noSpec: 1, noOffer: 1 }],
  [['где найти алмазы'], { noSpec: 1, noOffer: 1, text: /-?5[0-9]|ниже/ }],
  [['как сделать скин домера'], { noSpec: 1, offer: /Домер/ }],
  [['зомби'], { noSpec: 1, ask: 'Скин' }],
  [['зомби', 'Скин', 'да'], { spec: /Зомби/ }],
  [['67 в шапке', 'да'], { spec: /Сикс Севен \(67\) в шапке/ }],
  [['сделай тунг тунг сахура', 'да'], { spec: /Тунг Тунг Тунг Сахур/ }],
  [['золотой тралалело'], { offer: /Золотой Тралалело/ }],
  [['что значит 67?'], { noSpec: 1, noOffer: 1, text: /Skrilla/ }],
  [['кто такой тунг тунг сахур'], { noSpec: 1, noOffer: 1, text: /брейнрот/ }]
];
window.AI_FLOW = function () {
  const res = [];
  for (const [steps, ex] of AI_FLOW_TESTS) {
    const ctx = {}; let r = null, firstId = null, errs = [];
    try { for (const q of steps) { r = MC.ai.reply(q, ctx); if (r.spec && !firstId) firstId = r.spec.id; } } catch (e) { res.push({ steps, ok: false, errs: ['ОШИБКА ' + (e.stack || e)] }); continue; }
    const ck = (c, m) => { if (!c) errs.push(m); };
    if (ex.noSpec) ck(!r.spec, 'сделал без спроса: ' + (r.spec && r.spec.name));
    if (ex.noOffer) ck(!r.offer, 'предложил: ' + (r.offer && r.offer.name));
    if (ex.offer) ck(r.offer && ex.offer.test(r.offer.name) && /Делать\?/.test(r.text), 'нет предложения: ' + (r.offer ? r.offer.name : r.text.slice(0, 80)));
    if (ex.spec) ck(r.spec && ex.spec.test(r.spec.name), 'не сделал: ' + (r.spec ? r.spec.name : r.text.slice(0, 80)));
    if (ex.kind) ck(r.spec && r.spec.kind === ex.kind, 'тип: ' + (r.spec ? r.spec.kind : r.text.slice(0, 80)));
    if (ex.sameId) ck(r.spec && r.spec.id === firstId, 'другой id');
    if (ex.text) ck(ex.text.test(r.text.replace(/<[^>]+>/g, ' ')), 'ответ: ' + r.text.replace(/<[^>]+>/g, ' ').slice(0, 120));
    if (ex.ask) ck(r.ask && r.ask.indexOf(ex.ask) >= 0, 'нет кнопки ' + ex.ask);
    res.push({ steps: steps.join(' → '), ok: !errs.length, errs, say: r.text.replace(/<[^>]+>/g, ' ').slice(0, 140) });
  }
  return { pass: res.filter(x => x.ok).length, total: res.length, fails: res.filter(x => !x.ok) };
};
