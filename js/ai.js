'use strict';
// «ИИ MC HUB» — без интернета и без нейросети: разбирает русский текст правилами и собирает настоящий скин, шейдер, мод или чит.
(function () {
  const AI = MC.ai = {};
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”]/g, ' ');
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const COLORS = [
    [/красн/, '#d62828', 'красный'], [/оранж/, '#f08a24', 'оранжевый'], [/желт/, '#f2d14a', 'жёлтый'], [/золот/, '#f5c542', 'золотой'], [/салат/, '#9be36a', 'салатовый'], [/лайм|кислотн/, '#7cff5a', 'кислотный'],
    [/зелен/, '#3a9d3a', 'зелёный'], [/бирюз/, '#2fb7c4', 'бирюзовый'], [/голуб/, '#4fc6e8', 'голубой'], [/син/, '#2f5fd8', 'синий'], [/фиолет/, '#7a3fe4', 'фиолетовый'], [/сирен|лилов/, '#b48cf0', 'сиреневый'],
    [/пурпур/, '#a12cff', 'пурпурный'], [/розов/, '#ff6fb5', 'розовый'], [/малин/, '#c2185b', 'малиновый'], [/бордов/, '#7a1020', 'бордовый'], [/черн/, '#1a1a1a', 'чёрный'], [/бел/, '#f2f2f2', 'белый'],
    [/сер(ый|ая|ое|ые|ого|ую|ой|ым)($|[^а-я])|серебр/, '#9aa0a8', 'серый'], [/коричн|шоколад/, '#7a4a24', 'коричневый'], [/бежев/, '#e8d4b0', 'бежевый'], [/неон/, '#39ff8a', 'неоновый']
  ];
  // цвет ищем с начала слова: «мебель» — не «белый»
  const COLW = COLORS.map(([re, hex, name]) => [new RegExp('^(?:' + re.source + ')'), hex, name]);
  function colorsIn(t) { const out = []; const words = t.split(/[^a-zа-я0-9]+/).filter(Boolean); words.forEach((w, i) => { for (const [re, hex, name] of COLW) if (re.test(w)) { out.push({ i, hex, name, w }); break; } }); return { words, out }; }
  // цвет, который стоит рядом с нужным словом (до или после)
  function colorFor(t, nounRe) {
    const { words, out } = colorsIn(t);
    for (const c of out) for (const k of [c.i + 1, c.i + 2, c.i - 1]) if (words[k] && nounRe.test(words[k])) return c.hex;
    return null;
  }
  const firstColor = t => { const c = colorsIn(t).out[0]; return c ? c.hex : null; };
  const colorName = hex => { const c = COLORS.find(x => x[1] === hex); return c ? c[2] : ''; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const GEND = s => /(а|я)$/.test(String(s).trim().split(/\s+/).pop()) ? 'f' : 'm';
  function adjForm(adj, g) { if (g !== 'f') return adj; return adj.replace(/ий$/, /[гкхжшщч]ий$/.test(adj) ? 'ая' : 'яя').replace(/ый$|ой$/, 'ая'); }
  function recolorName(name, hex) {
    const nc = colorName(hex), soft = /ий$/.test(nc), stem = nc.replace(/(ый|ий|ой)$/, '');
    const form = end => /ая|яя/.test(end) ? stem + (soft ? 'яя' : 'ая') : /ое|ее/.test(end) ? stem + (soft ? 'ее' : 'ое') : /ые|ие/.test(end) ? stem + (soft ? 'ие' : 'ые') : nc;
    let done = false;
    const out = name.replace(/(красн|оранж|ж[её]лт|золот|салат|кислотн|зел[её]н|бирюз|голуб|син|фиолет|сирен|пурпур|розов|малин|бордов|ч[её]рн|бел|сер|коричн|бежев|неон)[а-яё]*/i, w => { done = true; const r = form(w.slice(-2).toLowerCase()); return w[0] === w[0].toUpperCase() ? cap(r) : r; });
    return done ? out : cap(adjForm(nc, GEND(name))) + ' ' + name.toLowerCase();
  }
  AI.COLORS = COLW; AI.colorName = colorName; AI.adjForm = adjForm; AI.GEND = GEND; AI.norm = norm;
  function nameFrom(text) { const m = text.match(/(?:назови|назвать|называется|имя|зовут)\s+[«"]?([^«»".,!?\n]{2,24})/i); return m ? cap(m[1].trim()) : null; }

  // ---------- тип ----------
  function typeOf(t) {
    if (/скин|skin|персонаж|внешност|(^|[^а-я])облик/.test(t)) return 'skin';
    if (/шейдер|шейдр|шэйдер|шедер|шейдор|shader|графи/.test(t)) return 'shader';
    if (/(^|[^а-яa-z])чит(ы|ов|а|ик|ом|ик|ер[а-я]*)?($|[^а-я])|cheat/.test(t)) return 'cheat';
    if (/(^|[^а-яa-z])мод(ы|а|ов|ом|у|ик|ик[а-я]+)?($|[^а-я])|(^|[^a-z])mod|аддон|дополнени/.test(t)) return 'mod';
    return null;
  }
  // без слов «скин/мод/шейдер/чит»: понимаем по смыслу, а если правда непонятно — спросим
  AI.guessType = function (t) {
    const P = AI.parseSkin ? AI.parseSkin(t) : null;
    const ch = AI.cheatSpec(t), cheat = ch.cheats.length + ch.effects.length + ch.ores.length;
    const ms = AI.modSpec(t), sh = AI.shaderSpec(t).parts.length, md = ms.kind;
    if (P && P.base) {
      const bare = !(P.mat || P.tint || P.acc.length || P.wear || P.costume || Object.keys(P.parts).length || P.glowEyes);
      if (bare && md === 'mob' && !P.base.real && !(P.base.costume && !P.base.mob && ms.base === 'humanoid')) return null; // «зомби», «кот» — скин или моб? спросим
      return 'skin';
    }
    if (P && (P.wear || (P.acc.length && !md))) return 'skin';
    if (!cheat && !sh && AI.skinFrom) { // имя скина из каталога: «панда», «тень», «алмазный воин»
      const r = AI.skinFrom(t, { noAsk: true });
      if (r.data && r.data.base && r.data.base.cat) return r.parsed && r.parsed.catExact ? 'skin' : md ? null : 'skin';
    }
    if (cheat && !sh && !md) return 'cheat';
    if (sh && !cheat && !md) return 'shader';
    if (md && !cheat && !sh) return 'mod';
    return null;
  };

  // ---------- СКИН ----------
  const THEMES = [[/рыцар/, 's-knight', 'Рыцарь'], [/ниндз/, 's-ninja', 'Ниндзя'], [/робот/, 's-robot', 'Робот'], [/пират/, 's-pirate', 'Пират'], [/скелет/, 's-skeleton', 'Скелет'], [/вампир/, 's-vampire', 'Вампир'], [/космонавт|астронавт/, 's-astro', 'Космонавт'], [/супергеро|герой/, 's-hero', 'Супергерой'], [/принцесс/, 's-princess', 'Принцесса'], [/хакер/, 's-hacker', 'Хакер'], [/повар/, 's-chef', 'Повар'], [/футбол/, 's-football', 'Футболист'], [/дед мороз|санта/, 's-santa', 'Дед Мороз'], [/панд/, 's-panda', 'Панда'], [/тигр/, 's-tiger', 'Тигр'], [/(^|[^а-я])кот(ик|а|у|ом|ы|ёнок|енок)?($|[^а-я])|кошк|котён|котен/, 's-kitty', 'Котик'], [/дракон/, 's-dragon', 'Дракон'], [/тень|теневой/, 's-shadow', 'Тень'], [/компот/, 's-kompot', 'Компот'], [/домер/, 's-domer', 'Домер'], [/тумк/, 's-tumka', 'Тумка'], [/лололош/, 's-lololoshka', 'Лололошка'], [/нубик|нуб($|[^а-я])/, 's-nubik', 'Нубик'], [/геймер/, 's-gamer', 'Геймер'], [/алмазн/, 's-diamond', 'Алмазный воин'], [/девочк|девушк/, 's-girl', 'Девочка']];
  const ZOMBIE = { skin: '#6f9a5a', hairStyle: 'bald', eyes: '#d61f2f', eyeStyle: 'glow', brows: false, mouth: 'open', top: { style: 'tshirt', color: '#3a6e8a' }, pants: '#3a3f7a', shoes: '#3a3a3a' };
  AI.skinSpec = function (t, base) {
    let spec, title = null;
    for (const [re, id, nm] of THEMES) if (re.test(t)) { const it = MC.catalog.find(i => i.id === id); if (it) { spec = JSON.parse(JSON.stringify(it.skin)); title = nm; } break; }
    if (!spec && /зомби/.test(t)) { spec = JSON.parse(JSON.stringify(ZOMBIE)); title = 'Зомби'; }
    if (!spec) spec = base ? JSON.parse(JSON.stringify(base)) : { skin: '#e8b892', hair: '#4a2a14', hairStyle: 'short', eyes: '#3a6ad0', mouth: 'smile', top: { style: 'tshirt', color: '#7a3fe4' }, pants: '#2c3e66', shoes: '#444444', extras: [] };
    spec.top = spec.top || {}; spec.extras = spec.extras || [];
    const snap = JSON.stringify(spec);
    const top = [[/худи|толстовк|кофт/, 'hoodie'], [/футболк/, 'tshirt'], [/куртк|пиджак|жилет/, 'jacket'], [/костюм|смокинг/, 'suit'], [/брон|доспех/, 'armor'], [/плать/, 'dress'], [/мантия|халат|роба/, 'robe'], [/майк/, 'tank'], [/кигуруми|пижам/, 'kigu'], [/рубаш|свитер|лонгслив/, 'long']];
    for (const [re, st] of top) if (re.test(t)) { spec.top.style = st; break; }
    const TOPN = /худи|толстовк|кофт|футболк|куртк|пиджак|костюм|брон|доспех|плать|мантия|халат|майк|рубаш|свитер|одежд|кигуруми/;
    const c1 = colorFor(t, TOPN); if (c1) spec.top.color = c1;
    const cp = colorFor(t, /штан|джинс|брюк|шорт|юбк/); if (cp) spec.pants = cp;
    const ch = colorFor(t, /волос|прическ|чёлк|челк/); if (ch) spec.hair = ch;
    const ce = colorFor(t, /глаз/); if (ce) spec.eyes = ce;
    const cs = colorFor(t, /ботин|кросс|обув|сапог|кед/); if (cs) spec.shoes = cs;
    if (/светящ.{0,6}глаз|глаз.{0,8}светя/.test(t)) spec.eyeStyle = 'glow';
    if (!c1 && !cp && !ch && !ce && !cs) { const f = firstColor(t); if (f) spec.top.color = f; }
    if (/темнокож|смугл|загорел/.test(t)) spec.skin = '#8d5a3b'; if (/бледн/.test(t)) spec.skin = '#f2dccb'; if (/зелен.{0,4}кож/.test(t)) spec.skin = '#6f9a5a';
    const hair = [[/лыс/, 'bald'], [/длинн.{0,8}волос|волос.{0,8}длинн/, 'long'], [/ирокез/, 'mohawk'], [/кудр/, 'curly'], [/колюч|ежик/, 'spiky'], [/хвост/, 'ponytail'], [/пучок/, 'bun'], [/челк/, 'fringe']];
    for (const [re, st] of hair) if (re.test(t)) { spec.hairStyle = st; break; }
    const ex = new Set(spec.extras);
    const EX = [[/темн.{0,4}очк|солнечн.{0,4}очк/, 'sunglasses'], [/очк/, 'glasses'], [/наушник/, 'headphones'], [/кепк/, 'cap'], [/шапк/, 'beanie'], [/корон/, 'crown'], [/маск/, 'mask'], [/бород/, 'beard'], [/рог/, 'horns'], [/уш(и|ки)/, 'catears'], [/шлем/, 'helmet'], [/капюшон/, 'hood'], [/бандан/, 'bandana'], [/шарф/, 'scarf'], [/галстук/, 'tie'], [/цеп/, 'chain'], [/рюкзак/, 'backpack'], [/крыль/, 'wings'], [/шрам/, 'scar'], [/визор/, 'visorband']];
    for (const [re, e] of EX) if (re.test(t)) { if (e === 'glasses' && ex.has('sunglasses')) continue; ex.add(e); }
    spec.extras = [...ex];
    const ca = colorFor(t, /кепк|шапк|корон|шлем|маск|наушник|бандан|шарф|галстук|рюкзак|плащ|крыль|капюшон/);
    if (ca) { spec.cap = spec.beanie = spec.mask = spec.headphones = spec.bandana = spec.scarf = spec.backpack = spec.hood = ca; spec.tie = ca; }
    if (/плащ/.test(t)) spec.top.cape = ca || '#d62828';
    if (/улыб|весел/.test(t)) spec.mouth = 'smile'; if (/зл(ой|ая|ые)|страшн/.test(t)) spec.mouth = 'teeth';
    if (spec.real && JSON.stringify(spec) !== snap) delete spec.real; // попросили изменить — рисуем по описанию
    spec.seed = 'ai' + MC.hash(t);
    if (!title) { const c = colorName(spec.top.color); const st = { hoodie: 'в худи', tshirt: 'в футболке', jacket: 'в куртке', suit: 'в костюме', armor: 'в броне', dress: 'в платье', robe: 'в мантии', kigu: 'в кигуруми', long: 'в кофте', tank: 'в майке' }[spec.top.style] || ''; title = 'Герой ' + st + (c ? ' (' + c + ')' : ''); }
    else { const c = colorFor(t, TOPN) || (c1 ? c1 : null); if (c) title = cap(adjForm(colorName(c), GEND(title))) + ' ' + title.toLowerCase(); }
    return { spec, title };
  };

  // ---------- ЧИТ ----------
  const ORES = [[/алмаз/, 'diamond_ore', 'алмазы'], [/золот/, 'gold_ore', 'золото'], [/желез/, 'iron_ore', 'железо'], [/изумруд/, 'emerald_ore', 'изумруды'], [/угол|угл/, 'coal_ore', 'уголь'], [/редстоун|красн.{0,4}пыл/, 'redstone_ore', 'редстоун'], [/лазурит/, 'lapis_ore', 'лазурит'], [/мед[ьи]($|[^а-я])|медн/, 'copper_ore', 'медь'], [/незерит|обломк/, 'ancient_debris', 'незерит']];
  const CHEATS = [
    [/джетпак|реактивн|ракетн.{0,6}ранц/, 'jetpack', 'джетпак'], [/лета|полет|лететь|летат/, 'fly', 'полёт'], [/бессмерт|не умира|неуязв|бессмертн/, 'god', 'бессмертие'],
    [/рентген|сквозь стен|x-?ray|видеть руд/, 'xray', 'рентген'], [/магнит|притяг/, 'magnet', 'магнит'], [/домой|телепорт.{0,6}дом/, 'home', 'телепорт домой'],
    [/телепорт.{0,12}(взгляд|смотр)|куда смотр.{0,12}телепорт/, 'blink', 'телепорт взглядом'], [/молни/, 'lightning', 'молния'], [/вечн.{0,4}день|всегда день|не было ночи/, 'day', 'вечный день'],
    [/координат|компас/, 'map', 'координаты'], [/рубить|рубк|дерев.{0,10}цел/, 'timber', 'рубка деревьев'], [/3.?[хx].?3|много блоков|копать.{0,6}сразу/, 'vein', 'копка 3×3'],
    [/сундук|выда|получ.{0,8}вещ/, 'chest', 'сундук всего'], [/мост/, 'bridge', 'мосты'], [/дожд.{0,6}из|с неба пада|сыплются/, 'itemrain', 'дождь из вещей'], [/автоплав|слитк/, 'autosmelt', 'автоплавка'],
    [/тнт|tnt|динамит|пушк/, 'tntcannon', 'ТНТ-пушка'], [/по вод/, 'waterwalk', 'ходьба по воде'], [/по лав/, 'lavawalk', 'ходьба по лаве'], [/падени|упаст|разбиться/, 'nofall', 'без урона от падения'],
    [/вещи.{0,15}смерт|не теря|сохран.{0,8}вещ/, 'keepinv', 'вещи не пропадают'], [/под вод|дышать|плава/, 'waterpower', 'сила воды'], [/ночн.{0,6}зрен|видеть в темнот|в темноте видеть/, 'night', 'ночное зрение']
  ];
  const EFFECTS = [[/быстр.{0,8}(бег|ход|двиг)|скорост|бегать быстр|быстрым/, 'speed', 'скорость'], [/прыг|прыжк/, 'jump_boost', 'супер-прыжок'], [/сильн|сила|силу|удар/, 'strength', 'сила'], [/копа.{0,8}быстр|быстр.{0,8}копа|добыч/, 'haste', 'быстрая добыча'], [/невидим/, 'invisibility', 'невидимость'], [/голод|еда|не есть|сыт/, 'saturation', 'вечная еда'], [/огнеуп|не гор|огонь не/, 'fire_resistance', 'огнеупорность'], [/регенер|лечени|леч/, 'regeneration', 'лечение']];
  AI.cheatSpec = function (t) {
    const f = { cheats: [], effects: [], ores: [], labels: [] }; const strong = /очень|супер|сильно|мега|максимал/.test(t);
    for (const [re, k, lb] of CHEATS) if (re.test(t) && f.cheats.indexOf(k) < 0) { if (k === 'fly' && f.cheats.indexOf('jetpack') >= 0) continue; f.cheats.push(k); f.labels.push(lb); }
    for (const [re, e, lb] of EFFECTS) if (re.test(t)) { if (e === 'strength' && /силу? вод/.test(t)) continue; f.effects.push([e, e === 'saturation' ? 2 : 100, strong ? 4 : e === 'jump_boost' ? 3 : 2]); f.labels.push(lb); }
    if (/найти|ищ|радар|где |показ|стрелк|искать|находить|(^|[^а-я])на (алмаз|золот|желез|изумруд|угол|угл|редстоун|лазурит|мед|незерит)/.test(t)) for (const [re, o, lb] of ORES) if (re.test(t)) { f.ores.push(o); f.labels.push('радар: ' + lb); }
    if (f.ores.length && f.cheats.indexOf('xray') >= 0 && !/рентген/.test(t)) f.cheats.splice(f.cheats.indexOf('xray'), 1);
    return f;
  };
  function radarSrc(ores) {
    let src = MC.addons.CHEATS.radar.toString(); src = src.slice(src.indexOf('{') + 1, src.lastIndexOf('}'));
    const names = { diamond_ore: 'Алмазы', gold_ore: 'Золото', iron_ore: 'Железо', emerald_ore: 'Изумруды', coal_ore: 'Уголь', redstone_ore: 'Редстоун', lapis_ore: 'Лазурит', copper_ore: 'Медь', ancient_debris: 'Незерит' };
    return src.replace('TARGET = /diamond_ore$/', 'TARGET = /(' + ores.join('|') + ')$/').replace("'§bАлмазы: §f'", JSON.stringify('§b' + ores.map(o => names[o]).join(', ') + ': §f')).replace("'§7Алмазов рядом нет'", "'§7Рядом ничего нет'");
  }

  // ---------- МОД ----------
  const DROPS = [[/алмаз/, 'minecraft:diamond'], [/золот/, 'minecraft:gold_ingot'], [/желез/, 'minecraft:iron_ingot'], [/изумруд/, 'minecraft:emerald'], [/яблок/, 'minecraft:apple'], [/мяс|стейк/, 'minecraft:cooked_beef'], [/кост/, 'minecraft:bone'], [/пер[ьо]/, 'minecraft:feather'], [/угол|угл/, 'minecraft:coal'], [/тотем/, 'minecraft:totem_of_undying'], [/торт/, 'minecraft:cake'], [/печень/, 'minecraft:cookie']];
  AI.modSpec = function (t) {
    const s = { name: nameFrom(t) };
    const FURN = [[/стул/, 'chair'], [/стол(?!б)/, 'table'], [/ламп|светильн/, 'lamp'], [/телевиз/, 'tv'], [/цвет(ок|ы)|растени|горшк/, 'plant'], [/кресл|диван/, 'armchair'], [/холодильн/, 'fridge'], [/шкаф|книг/, 'bookshelf'], [/кроват/, 'bed'], [/компьют|(^|[^а-я])пк($|[^а-я])/, 'pc']];
    if (/мебел|стул|стол(?!б)|ламп|телевиз|кресл|диван|холодильн|шкаф|кроват|компьют/.test(t) && !/моб|монстр/.test(t)) { s.kind = 'furniture'; s.only = FURN.filter(([re]) => re.test(t)).map(x => x[1]); if (/мебел/.test(t) && s.only.length < 2) s.only = null; s.tint = firstColor(t); return s; }
    const SCR = [[/лифт/, 'elevator'], [/конвейер|лент/, 'conveyor'], [/ферм|урожа|грядк|огород/, 'farm'], [/танц|дискот/, 'dance'], [/розыгр|фальш|прикол|обман/, 'fake'], [/конфетти|салют/, 'confetti'], [/маги|заклин|волшеб/, 'magic'], [/меч/, 'swords'], [/брон.{0,10}сил|сил.{0,10}брон/, 'armor'], [/кровав.{0,6}лун/, 'bloodmoon'], [/глаз.{0,10}(темнот|лес|ночь)|светящ.{0,6}глаз/, 'eyes']];
    for (const [re, k] of SCR) if (re.test(t)) { s.kind = k; break; }
    if (s.kind === 'elevator') { const b = [[/золот/, 'gold_block'], [/алмаз/, 'diamond_block'], [/изумруд/, 'emerald_block'], [/стекл/, 'glass'], [/камен/, 'stone']].find(([re]) => re.test(t)); s.block = b ? b[1] : 'iron_block'; }
    if (s.kind === 'fake') { const o = ORES.find(([re]) => re.test(t)); s.ore = o ? o[1] : 'diamond_ore'; }
    if (s.kind) return s;
    const MOB = [[/дракон/, 'dragon'], [/динозавр|тиранозавр|тираннозавр|рекс/, 'trex'], [/длинношей|диплодок|бронтозавр/, 'longneck'], [/собак|(^|[^а-я])п[её]с(ик|а|у|ом)?($|[^а-я])|щен/, 'dog'], [/(^|[^а-я])кот(ик|а|у|ом|ы|ёнок|енок)?($|[^а-я])|кошк|котён|котен/, 'cat'], [/куриц|(^|[^а-я])кур($|[^а-я])|цыпл/, 'chicken'], [/машин|авто|тачк/, 'car']];
    for (const [re, k] of MOB) if (re.test(t)) { s.kind = 'mob'; s.base = k; break; }
    if (!s.kind && /моб|монстр|существ|чудовищ|зомби|призрак|робот|питом|животн|друг|помощник|человечк|житель|страшил|босс|нпс|npc|воин|рыцар|ниндз|пират|скелет|вампир|охотник|злодей/.test(t)) { s.kind = 'mob'; s.base = 'humanoid'; }
    const skinText = t.replace(/(роня|да[её]т|выпада|дроп|оставля|кида)[а-я]*( [а-я]+){0,3}/g, ' ');
    const ps = AI.parseSkin ? AI.parseSkin(skinText) : null;
    if (!s.kind && ps && ps.base && (ps.base.mob || ps.base.real)) { s.kind = 'mob'; s.base = 'humanoid'; }
    if (!s.kind && /туман/.test(t)) s.kind = 'fog';
    if (!s.kind && /блок/.test(t)) s.kind = 'block';
    if (!s.kind) return s;
    if (s.kind === 'block') { s.color = firstColor(t) || '#7a3fe4'; s.light = /светящ|свет|ламп|горящ/.test(t); return s; }
    if (s.kind === 'fog') { s.color = firstColor(t) || '#b0b6c4'; s.night = /ноч/.test(t); return s; }
    s.hostile = /зл(ой|ая|ые|ого)|страшн|напада|атаку|монстр|хоррор|опасн|куса|враг|злодей|босс/.test(t) || (s.base === 'trex' && !/добр|друг/.test(t));
    s.tame = !s.hostile && /друг|питом|помощник|приручить|добр|мой|защищ/.test(t);
    s.scale = /гигант|огромн|большущ|великан|размером с дом/.test(t) ? 3 : /маленьк|мини|крошечн/.test(t) ? 0.6 : 1;
    s.speed = /быстр/.test(t) ? 0.4 : /медлен/.test(t) ? 0.18 : 0;
    s.fly = s.base === 'dragon' || /лета(ет|ющ)/.test(t);
    s.ride = s.base === 'car' || /кататься|ездить|верхом|сесть|сидеть на/.test(t);
    s.night = /ноч/.test(t); s.under = /пещер|шахт|под земл/.test(t);
    s.drops = DROPS.filter(([re]) => re.test(t) && /роня|да[её]т|выпада|дроп|оставля|кида/.test(t)).map(x => x[1]);
    s.color = firstColor(t);
    if (s.base === 'humanoid') { const sd = ps && ps.base && AI.skinFrom ? AI.skinFrom(skinText, { noAsk: true }) : null; s.skin = sd && sd.data ? sd.data : AI.skinSpec(t).spec; }
    return s;
  };

  // ---------- ШЕЙДЕР ----------
  AI.shaderSpec = function (t) {
    const s = { parts: [], labels: [] }; const add = (k, lb, arg) => { if (!s.parts.some(p => p[0] === k)) { s.parts.push([k, arg]); s.labels.push(lb); } };
    const wc = colorFor(t, /вод/);
    if (/вод|волн|лодк|море|океан/.test(t)) { const mode = /прозрачн|кристал|чист/.test(t) ? 'clear' : /волн|шторм|лодк|бур/.test(t) ? 'storm' : 'calm'; add('water', 'вода' + (wc ? ' (' + colorName(wc) + ')' : ''), { mode, color: wc }); }
    if (/дожд|луж|ливен|ливн/.test(t)) add('rain', 'дождь и лужи');
    if (/туман|дымк/.test(t) && !/утр/.test(t)) add('fog', 'туман', { color: colorFor(t, /туман|дымк/) || '#c8ccd6', night: /ноч/.test(t) });
    if (/утр.{0,10}туман|туман.{0,10}утр/.test(t)) add('mist', 'утренний туман');
    if (/снег|зим|снежин/.test(t)) add('snow', 'снегопад');
    if (/сияни|аврор/.test(t)) add('aurora', 'северное сияние');
    if (/звезд/.test(t)) add('stars', 'звёзды');
    if (/закат|рассвет|солнц/.test(t)) add('sunset', 'золотой закат');
    if (/светлячк/.test(t)) add('fireflies', 'светлячки');
    if (/неон/.test(t)) add('neon', 'неон');
    if (/лепест|сакур/.test(t)) add('wind', 'лепестки сакуры', 'petal');
    else if (/осен|листопад|оранжев.{0,6}лист/.test(t)) add('wind', 'осенние листья', 'autumn');
    else if (/ураган|бур[яи]|шторм.{0,6}ветер/.test(t)) add('wind', 'ураган', 'storm');
    else if (/ветер|листь|листв/.test(t)) add('wind', 'листья на ветру', 'calm');
    if (/факел|свет в руке|освещ|фонар/.test(t)) add('torch', 'свет факела');
    if (/реалист|текстур|hd|четк|подробн|(^|[^а-я])тен(и|ей|ями)($|[^а-я])|красив.{0,6}граф/.test(t)) add('hd', 'реалистичные текстуры');
    if (/(^|[^а-я])неб(о|а|е)($|[^а-я])/.test(t) && !s.parts.some(p => /stars|aurora|sunset/.test(p[0]))) add('stars', 'звёзды');
    if (/слиз/.test(t)) add('slime', 'пружинящая слизь');
    if (/мед(?!лен)|медов/.test(t)) add('honey', 'медовые блоки');
    if (/песок|песчин/.test(t)) add('sand', 'осыпающийся песок');
    if (/лав/.test(t)) add('lava', 'живая лава');
    if (/пещер|спор/.test(t)) add('spores', 'светящиеся пещеры');
    return s;
  };

  // ---------- спецификация → предмет ----------
  const hexRGB = h => MC.hex(h).map(v => v / 255);
  AI.build = function (spec) {
    const P = MC.addons.P, base = { id: spec.id, name: spec.name, desc: spec.desc, size: spec.size || 1, dl: spec.dl || 0, tags: ['от игрока', 'ии'], feats: spec.feats || [], ai: true, by: spec.by || '', spec };
    if (spec.kind === 'skin') return Object.assign(base, { cat: 'skins', skin: spec.data, size: 0.1 });
    if (spec.kind === 'cheat') {
      const f = spec.data;
      return Object.assign(base, { cat: 'cheats', art: { s: { fly: 'cheatFly', jetpack: 'cheatJetpack', xray: 'cheatXray', god: 'cheatGod', magnet: 'cheatMagnet', home: 'cheatHome', lightning: 'cheatLightning', blink: 'cheatBlink', tntcannon: 'cheatTnt', bridge: 'cheatBridge', itemrain: 'cheatItemrain', waterwalk: 'cheatWaterwalk', lavawalk: 'cheatLavawalk', chest: 'cheatChest', timber: 'cheatTimber', vein: 'cheatVein', day: 'cheatDay', night: 'cheatNight', map: 'cheatMap' }[f.cheats[0]] || (f.ores.length ? 'cheatRadar' : f.effects.length ? { speed: 'cheatSpeed', jump_boost: 'cheatJump', strength: 'cheatStrength', haste: 'cheatHaste', invisibility: 'cheatInvis', saturation: 'cheatFood' }[f.effects[0][0]] || 'cheatGod' : 'cheatGod') },
        how: 'Включено: ' + f.labels.join(', ') + '.',
        parts: () => {
          const ps = f.cheats.map(k => MC.addons.cheatPart(k));
          if (f.effects.length) ps.push({ id: 'fx:' + spec.id, script: 'const FX = ' + JSON.stringify(f.effects) + ';\nsystem.runInterval(() => { for (const p of players()) for (const e of FX) fx(p, e[0], e[1], e[2]); }, 40);\n', short: 'эффекты' });
          if (f.ores.length) ps.push({ id: 'radar:' + f.ores.join(','), script: radarSrc(f.ores), short: 'радар' });
          ps.forEach(p => p.hello = spec.name + ': ' + f.labels.join(', '));
          return ps;
        } });
    }
    if (spec.kind === 'shader') {
      const f = spec.data, first = f.parts[0] ? f.parts[0][0] : 'water';
      const demo = { water: { t: 'water', p: f.parts[0] && f.parts[0][1] && f.parts[0][1].color ? { color: f.parts[0][1].color } : 'pool' }, rain: { t: 'rain' }, fog: { t: 'sky', p: 'mist' }, mist: { t: 'sky', p: 'mist' }, snow: { t: 'snow' }, aurora: { t: 'sky', p: 'aurora' }, stars: { t: 'sky', p: 'stars' }, sunset: { t: 'sky', p: 'sunset' }, fireflies: { t: 'sky', p: 'fireflies' }, neon: { t: 'sky', p: 'neon' }, wind: { t: 'wind', p: { w: 0.5, leaf: f.parts[0] && f.parts[0][1] } }, torch: { t: 'torch' }, hd: { t: 'hd' }, slime: { t: 'squish', p: 'slime' }, honey: { t: 'squish', p: 'honey' }, sand: { t: 'sand', p: 'sand' }, lava: { t: 'sand', p: 'lava' }, spores: { t: 'torch', p: 'spores' } }[first] || { t: 'water', p: 'pool' };
      return Object.assign(base, { cat: 'shaders', demo, how: 'Включено: ' + f.labels.join(', ') + '.',
        parts: () => f.parts.map(([k, a]) => {
          let p;
          if (k === 'water') p = P.water(a.mode, a.color ? { color: a.color, fog: MC.shade(a.color, -0.15), transparency: a.mode === 'clear' ? 0.25 : 0.5, distance: a.mode === 'clear' ? 90 : 45 } : null);
          else if (k === 'fog') { const id = 'mchub:ai_fog_' + a.color.slice(1); p = { id: 'fog:' + a.color + a.night, rp: { ['fogs/' + id.replace(':', '_') + '.json']: MC.fx.J(MC.fx.fog(id, a.color, 0.05, 0.6)) }, script: 'fogClear("mchub_aifog");\nsystem.runInterval(() => fogSet("mchub_aifog", ' + JSON.stringify(id) + ', ' + (a.night ? 'isNight()' : 'true') + '), 40);\n' }; }
          else if (k === 'wind') p = P.wind(a); else if (k === 'slime' || k === 'honey') p = P.squish(k); else p = P[k]();
          p.hello = spec.name + ': ' + f.labels.join(', '); return p;
        }) });
    }
    // мод
    const m = spec.data;
    const art = { s: { furniture: 'furnHome', elevator: 'mechElevator', conveyor: 'mechConveyor', farm: 'mechFarm', dance: 'funDance', fake: 'funFake', confetti: 'funTnt', magic: 'otherMagic', swords: 'otherSwords', armor: 'otherArmor', bloodmoon: 'horrorMoon', eyes: 'horrorEyes', fog: 'horrorFog', block: 'aiBlock' }[m.kind] || 'aiMob', mob: m };
    return Object.assign(base, { cat: 'mods', art, how: spec.how, parts: () => {
      const A = MC.addons, hello = spec.name + ': ' + (spec.how || '');
      let ps = [];
      const scr = (fnName, rep) => { let src = MC.addons.modSrc(fnName); for (const [a, b] of (rep || [])) src = src.split(a).join(b); return [{ id: 'ai:' + spec.id, script: src }]; };
      if (m.kind === 'furniture') ps = A.furnitureParts(m.only && m.only.length ? m.only : null, m.tint);
      else if (m.kind === 'elevator') ps = scr('elevator', [["'minecraft:iron_block'", "'minecraft:" + m.block + "'"]]);
      else if (m.kind === 'fake') ps = scr('fakediamond', [['/diamond_ore$/', '/' + m.ore + '$/'], ["'minecraft:diamond'", "'minecraft:" + ({ diamond_ore: 'diamond', gold_ore: 'raw_gold', iron_ore: 'raw_iron', emerald_ore: 'emerald', coal_ore: 'coal', redstone_ore: 'redstone', lapis_ore: 'lapis_lazuli', copper_ore: 'raw_copper', ancient_debris: 'ancient_debris' }[m.ore] || 'diamond') + "'"]]);
      else if (['conveyor', 'farm', 'dance', 'confetti', 'magic', 'swords', 'armor', 'bloodmoon', 'eyes'].indexOf(m.kind) >= 0) { ps = scr({ fake: 'fakediamond' }[m.kind] || m.kind); if (m.kind === 'eyes') ps[0].particles = ['mchub:eyes', 'mchub:eyes_yellow']; if (m.kind === 'bloodmoon') ps[0].rp = { 'fogs/mchub_blood_fog.json': MC.fx.J(MC.fx.fog('mchub:blood_fog', '#7a0a0a', 0.05, 0.7)) }; }
      else if (m.kind === 'fog') { const id = 'mchub:ai_fog_' + m.color.slice(1); ps = [{ id: 'aifog:' + spec.id, rp: { ['fogs/' + id.replace(':', '_') + '.json']: MC.fx.J(MC.fx.fog(id, m.color, 0.03, 0.55)) }, script: 'fogClear("mchub_aifog");\nsystem.runInterval(() => fogSet("mchub_aifog", ' + JSON.stringify(id) + ', ' + (m.night ? 'isNight()' : 'true') + '), 40);\n' }]; }
      else if (m.kind === 'block') ps = [A.blockPart(spec.id, spec.name, m.color, m.light)];
      else if (m.kind === 'mob') ps = [A.mobPart(AI.mobDef(spec), m.base === 'humanoid' ? MC.skins.make(m.skin) : null)];
      ps.forEach(p => p.hello = hello);
      return ps;
    } });
  };
  AI.mobDef = function (spec) {
    const m = spec.data, key = 'ai_' + MC.hash(spec.id).toString(36), B = MC.addons.MOBS;
    const tpl = { humanoid: { geo: 'humanoid', health: 30, speed: 0.28, damage: 5 }, dog: B.dog, cat: B.cat, dragon: B.dragon, trex: B.trex, longneck: B.longneck, chicken: B.chicken, car: B.car }[m.base] || { geo: 'humanoid', health: 30, speed: 0.28, damage: 5 };
    const d = Object.assign({}, tpl, { id: 'mchub:' + key, name: spec.name });
    const col = m.color;
    if (m.base === 'dog') d.model = () => MC.art.MOD.dog(col || '#b07a3e'); if (m.base === 'cat') d.model = () => MC.art.MOD.cat(col || '#f0a040');
    if (m.base === 'dragon') d.model = () => MC.art.MOD.dragon(col || '#7a3fe4', 0.5); if (m.base === 'car') d.model = () => MC.art.MOD.car(col || '#d62828');
    d.hostile = !!m.hostile; d.burns = false; d.tame = m.tame ? (tpl.tame || 'iron_ingot') : null; if (m.hostile) { d.tame = null; d.damage = d.damage || 5; }
    d.scale = (tpl.scale || 1) * (m.scale || 1); if (m.speed) d.speed = m.speed; d.fly = !!m.fly; d.ride = !!m.ride || !!tpl.ride; d.vehicle = m.base === 'car';
    d.spawn = m.base === 'car' ? null : { surface: !m.under, underground: !!m.under, night: !!m.night || (m.hostile && !m.under), day: !m.night && !m.hostile && !m.under, weight: 5, animal: !m.hostile };
    d.loot = m.drops && m.drops.length ? m.drops.map(id => [id, 1, 2]) : (tpl.loot || [['minecraft:rotten_flesh', 0, 2]]);
    d.egg = [col || '#7a3fe4', m.hostile ? '#ff2b2b' : '#ffffff'];
    if (d.size && m.scale !== 1) d.size = [d.size[0] * m.scale, d.size[1] * m.scale];
    return d;
  };

  // ---------- разговор ----------
  const HELP = 'Напиши, что хочешь, — я пойму, это <b>скин</b>, <b>шейдер</b>, <b>мод</b> или <b>чит</b>, покажу, что понял, и спрошу «делать?». А ещё можно задать мне вопрос про Minecraft — например, «как приручить волка?». Примеры:<br>• «Золотой Домер в новогодней шапке»<br>• «Крипер в костюме» или «ледяной скелет с алмазным мечом»<br>• «Чит: летать, быстро бегать и искать алмазы»<br>• «Мод: огромный злой зелёный монстр, который нападает ночью и роняет алмазы»<br>• «Шейдер: розовая вода, светлячки и звёзды»<br>Я знаю блогеров (Компот, Домер, Тумка, Лололошка, Нубик), всех главных мобов Minecraft, все скины из каталога, материалы (золото, алмаз, изумруд, незерит, лёд, огонь, лава, радуга, неон, призрак, зомби…) и вещи: шапки, короны, очки, плащи, крылья, мечи.';
  AI.hello = 'Привет! Я ИИ MC HUB 🤖<br>' + HELP;
  const uid = () => 'u-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  // сборка по фразе (без вопроса «делать?») — её зовёт AI.reply, когда пора предложить готовый вариант
  AI.make = function (text, ctx) {
    const t = norm(text); let type = typeOf(t);
    const newColor = firstColor(t);
    // ответ на «кого ты имел в виду?» — подставляем выбранного в первую фразу
    if (ctx.pendingSkin && (!type || type === 'skin')) {
      const ps = ctx.pendingSkin; ctx.pendingSkin = null;
      if (!/^(нет|не надо|отмена|никого|не то)/.test(t)) {
        const merged = ps.rest + ' ' + t.replace(/скин|skin/g, ' ');
        const r = AI.skinFrom(merged, { noAsk: true });
        if (r.data && (r.parsed.base || r.data.base.cat)) return skinReply(r, merged, text, ctx, null, nameFrom(text));
      }
    }
    let modify = false;
    if (!type && ctx.last) {
      if (ctx.last.kind === 'skin' && AI.isSkinEdit) modify = AI.isSkinEdit(t) || /^(сделай|перекрась|поменяй)\s+(его|ее|её|их)\b/.test(t);
      else modify = /добавь|убери|ещё|еще|больше|меньше|быстрее|сильнее|выше|медленнее/.test(t) || (newColor && /сделай|измени|пусть|поменяй|перекрась|теперь|давай/.test(t)) || /^(сделай|перекрась)\s+(его|ее|её|их)?\s*\S+(ым|им|ой|ую|ее|ее)$/.test(t);
    }
    if (!type && modify) type = ctx.last.kind;
    if (!type) type = AI.guessType(t);
    if (!type) { if (t.length < 3) return { text: 'Напиши, что создать 🙂<br>' + HELP }; ctx.pending = text; return { text: 'Это <b>скин</b>, <b>шейдер</b>, <b>мод</b> или <b>чит</b>? Нажми — и я сразу сделаю.', ask: ['Скин', 'Шейдер', 'Мод', 'Чит'] }; }
    let full = t; if (ctx.pending && t.split(/\s+/).length <= 2) { full = norm(ctx.pending) + ' ' + t; ctx.pending = null; }
    ctx.pending = null;
    if (modify && ctx.last && type !== 'skin') full = norm(ctx.last.src) + ' ' + t;
    const id = modify && ctx.last ? ctx.last.id : uid(), nm = nameFrom(text);
    let spec;
    if (type === 'skin') {
      let r;
      if (modify && ctx.last && ctx.last.kind === 'skin') r = AI.skinModify(AI.skinUpgrade(ctx.last.data, ctx.last.name), t);
      else {
        r = AI.skinFrom(full.replace(/(^|\s)(скин|skin)(\s|$)/g, ' '));
        if (r.ask) { ctx.pendingSkin = { rest: r.ask.rest }; return { text: r.ask.text, ask: r.ask.options }; }
      }
      return skinReply(r, modify && ctx.last ? norm(ctx.last.src) + ' ' + t : full, text, ctx, modify && ctx.last ? ctx.last.id : null, nm);
    } else if (type === 'cheat') {
      const f = AI.cheatSpec(full);
      if (!f.cheats.length && !f.effects.length && !f.ores.length) return { text: 'Я пока не понял, что должен делать чит 🤔 Напиши, например: «чит: летать», «чит: быстро бегать и высоко прыгать», «чит: искать алмазы и золото», «чит: ходить по воде», «чит: молния»…' };
      spec = { kind: 'cheat', id, name: nm || cap(f.labels.slice(0, 3).join(' + ')), data: f, desc: 'Чит от ИИ MC HUB: ' + f.labels.join(', ') + '.', feats: f.labels.map(cap).slice(0, 6) };
    } else if (type === 'shader') {
      const f = AI.shaderSpec(full);
      if (modify && newColor) f.parts.forEach(p => { if ((p[0] === 'water' || p[0] === 'fog') && p[1]) p[1].color = newColor; });
      if (!f.parts.length) return { text: 'Что должно быть в шейдере? Я умею: воду (любого цвета, прозрачную, с волнами), дождь и лужи, туман (любого цвета), снег, северное сияние, звёзды, закат, светлячков, неон, листья, сакуру, осень, ураган, свет от факела, реалистичные текстуры, слизь, мёд, песок, лаву, светящиеся пещеры.' };
      spec = { kind: 'shader', id, name: nm || cap(f.labels.slice(0, 3).join(' + ')), data: f, desc: 'Шейдер от ИИ MC HUB: ' + f.labels.join(', ') + '.', feats: f.labels.map(cap).slice(0, 6) };
    } else {
      const m = AI.modSpec(full);
      if (modify && newColor) { m.color = newColor; m.tint = m.tint ? newColor : m.tint; if (m.skin) m.skin = m.skin.v === 2 ? AI.skinModify(m.skin, t).data : AI.skinSpec(t, m.skin).spec; }
      if (!m.kind) return { text: 'Какой мод сделать? Я умею: нового моба (монстра, робота, собаку, кота, дракона, динозавра, курицу, машину, любого моба Minecraft или блогера) — любого цвета и размера, злого или доброго; мебель; лифты; конвейеры; ферму; танцы мобов; розыгрыш; конфетти-TNT; магию; мечи; броню; кровавую луну; глаза в темноте; туман; новый цветной или светящийся блок.' };
      const r = MC.rng(id);
      const who = m.skin && m.skin.v === 2 && m.skin.who && m.skin.who.src !== 'spec' ? AI.skinTitle(m.skin) : null;
      const base = { dragon: 'Дракон', trex: 'Динозавр', longneck: 'Длинношей', dog: 'Пёсик', cat: 'Кот', chicken: 'Курица', car: 'Машина', humanoid: who || (m.skin && /робот/.test(full) ? 'Робот' : /призрак/.test(full) ? 'Призрак' : /зомби/.test(full) ? 'Зомби' : m.hostile ? 'Монстр' : 'Помощник') }[m.base] || '';
      let title = { furniture: 'Мебель', elevator: 'Лифты', conveyor: 'Конвейеры', farm: 'Автоферма', dance: 'Дискотека мобов', fake: 'Розыгрыш с рудой', confetti: 'Конфетти-TNT', magic: 'Магия', swords: 'Легендарные мечи', armor: 'Сила брони', bloodmoon: 'Кровавая луна', eyes: 'Глаза в темноте', fog: 'Туман', block: 'Новый блок', mob: base }[m.kind];
      if (m.kind === 'mob' && who) title = (m.hostile ? 'Злой ' : m.tame ? 'Добрый ' : '') + (m.hostile || m.tame ? who[0].toLowerCase() + who.slice(1) : who);
      else if (m.kind === 'mob') { const g = { car: 'f', chicken: 'f' }[m.base] || 'm'; const adj = [m.scale > 1 ? 'гигантский' : m.scale < 1 ? 'маленький' : '', m.hostile ? 'злой' : m.tame ? 'добрый' : '', m.color ? colorName(m.color) : ''].filter(Boolean).map(a => adjForm(a, g)).join(' '); title = cap((adj ? adj + ' ' : '') + base.toLowerCase()); }
      if ((m.kind === 'block' || m.kind === 'fog' || m.kind === 'furniture') && (m.color || m.tint)) title += ' (' + colorName(m.color || m.tint) + ')';
      const how = AI.modHow(m);
      spec = { kind: 'mod', id, name: m.name || nm || title || ('Мод ' + pick(r, ['Альфа', 'Бета', 'Гамма'])), data: m, how, desc: 'Мод от ИИ MC HUB по описанию: «' + text.slice(0, 90) + '».', feats: AI.modFeats(m) };
    }
    spec.src = full; spec.size = Math.round((0.4 + (MC.hash(id) % 50) / 10) * 10) / 10;
    ctx.last = spec;
    return { text: AI.say(spec), spec };
  };
  function skinReply(r, src, text, ctx, keepId, nm) {
    const id = keepId || uid(), d = r.data, w = d.who || {};
    const feats = ['Создан ИИ', 'Работает в Minecraft', 'Можно изменить в редакторе'];
    if (w.src === 'real') feats.unshift('Основа: настоящий скин ' + w.gen); else if (w.src === 'mob') feats.unshift('Основа: ' + w.n + ' из Minecraft'); else if (w.src === 'cat') feats.unshift('Основа: скин ' + w.gen);
    if (d.mat && AI.MATS[d.mat]) feats.splice(1, 0, 'Материал: ' + AI.MATS[d.mat].m);
    const spec = { kind: 'skin', id, name: nm || r.title, data: d, explain: r.explain, desc: 'Скин, который создал ИИ MC HUB по описанию: «' + text.slice(0, 90) + '». ' + r.explain + '.', feats: feats.slice(0, 5) };
    spec.src = src; spec.size = Math.round((0.4 + (MC.hash(id) % 50) / 10) * 10) / 10;
    ctx.last = spec;
    return { text: AI.say(spec), spec };
  }
  AI.modHow = function (m) {
    switch (m.kind) {
      case 'mob': return (m.hostile ? 'Монстр появляется ' + (m.under ? 'в пещерах' : m.night ? 'ночью' : 'ночью') + ' и нападает.' : m.tame ? 'Приручи его, и он будет ходить за тобой.' : 'Он гуляет по миру.') + (m.ride ? ' На нём можно кататься.' : '') + ' В творческом режиме возьми «Яйцо призыва».';
      case 'furniture': return 'Мебель лежит в творческом инвентаре (раздел «Конструкции») и крафтится на верстаке.';
      case 'elevator': return 'Поставь ' + ({ gold_block: 'золотые', diamond_block: 'алмазные', emerald_block: 'изумрудные', glass: 'стеклянные', stone: 'каменные' }[m.block] || 'железные') + ' блоки друг над другом. Встань на блок: прыжок — вверх, присесть — вниз.';
      case 'block': return 'Новый блок лежит в творческом инвентаре (раздел «Конструкции»).';
      case 'fog': return m.night ? 'Ночью опускается туман.' : 'Туман всегда.';
      case 'fake': return 'Иногда из руды выпадает сюрприз вместо добычи.';
      default: return MC.addons.modHello(m.kind) || '';
    }
  };
  AI.modFeats = function (m) {
    if (m.kind === 'mob') return [m.hostile ? 'Злой' : m.tame ? 'Приручается' : 'Мирный', m.scale > 1 ? 'Гигантский' : m.scale < 1 ? 'Маленький' : 'Обычного размера', m.fly ? 'Летает' : 'Ходит', m.ride ? 'Можно кататься' : 'Яйцо призыва'];
    if (m.kind === 'furniture') return ['Мебель-блоки', 'Крафт на верстаке', m.tint ? 'Цвет: ' + colorName(m.tint) : 'Классический цвет'];
    return ['Создан ИИ', 'Работает в Minecraft'];
  };
  // ---------- разговор: сначала понять, потом спросить «делать?», и только после «да» — сделать ----------
  const clean = t => norm(t).replace(/[^a-zа-я0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const YES = /^(да|ага|угу|давай|делай|делаем|конечно|ок|окей|ok|хорошо|го|погнали|поехали|верно|правильно|точно|ес|yes|ну да|да да|да делай|да давай|да сделай|давай делай|делай давай|сделай|сделай его|сделай это|сделай так|создавай|создай|рисуй|давай сделай|ну давай|можно|хочу|да хочу|да конечно|конечно давай|\+)$/;
  const NO = /^(нет|не|неа|ноу|no|не надо|не нужно|отмена|отменить|отмени|стоп|не делай|не то|не хочу|не так|нет не надо|нет спасибо)$/;
  const CHANGE = /^(поменять|изменить|поменяй|измени|исправь|исправить|другое|по другому)$/;
  const KINDW = { skin: 'скин', shader: 'шейдер', mod: 'мод', cheat: 'чит' };
  AI.YES_CHIPS = ['Да, делай', 'Нет', 'Поменять'];
  function offerText(sp, edit, from) {
    const w = KINDW[sp.kind], nm = '<b>' + w + ' «' + MC.esc(sp.name) + '»</b>';
    let what = '';
    if (sp.kind === 'skin') what = sp.explain ? MC.esc(sp.explain[0].toLowerCase() + sp.explain.slice(1)) + '.' : '';
    else if (sp.kind === 'mod') what = MC.esc(sp.how || '');
    else what = MC.esc((sp.data.labels || []).join(', ')) + '.';
    const head = edit && from ? 'Понял: поменять «' + MC.esc(from) + '» — получится ' + nm + '.' : 'Я понял так: сделать ' + nm + '.';
    return head + (what ? '<br>' + cap(what) : '') + '<br><b>Делать?</b>';
  }
  function propose(text, ctx, prefix) {
    const keep = ctx.last, base = ctx.offer ? ctx.offer.spec : keep;
    if (ctx.offer) ctx.last = ctx.offer.spec; // «сделай синим» — правка того, что сейчас предлагаю
    const r = AI.make(text, ctx);
    if (!r.spec) { ctx.last = keep; return prefix ? Object.assign({}, r, { text: prefix + r.text }) : r; }
    const sp = r.spec, edit = !!(base && sp.id === base.id);
    ctx.last = keep;
    ctx.offer = { spec: sp };
    return { text: (prefix || '') + offerText(sp, edit, edit ? base.name : null), ask: AI.YES_CHIPS, offer: sp };
  }
  AI.reply = function (text, ctx) {
    const t = clean(text), qa = AI.qa;
    if (ctx.offer) {
      if (YES.test(t)) { const sp = ctx.offer.spec; ctx.offer = null; ctx.last = sp; return { text: AI.say(sp), spec: sp }; }
      if (NO.test(t)) { ctx.offer = null; return { text: 'Хорошо, не делаю 👌 Напиши, что сделать по-другому, или задай вопрос.', ask: ['Поменять цвет', 'Другой вариант', 'Что ты умеешь?'] }; }
      if (CHANGE.test(t)) return { text: 'Что поменять? Напиши, например: «сделай синим», «добавь корону», «без шапки» или «сделай злым».' };
    } else if (YES.test(t) && ctx.last && /^(да|ок|окей|хорошо|давай|\+)$/.test(t)) return { text: 'Уже готово 🙂 Хочешь что-то поменять или сделать новое? Напиши, что именно.' };
    if (/друг(им|ой|ого|ую) цвет|в друг(ой|ом) цвет/.test(t) && (ctx.offer || ctx.last)) { // кнопка «Сделай другим цветом»
      const cs = ['синим', 'красным', 'зелёным', 'фиолетовым', 'розовым', 'бирюзовым', 'оранжевым', 'золотым'];
      text = 'сделай ' + cs[Math.floor(Math.random() * cs.length)];
    }
    const kind = qa && qa.kind ? qa.kind(text, ctx) : null;
    if (kind === 'question' || kind === 'chat' || kind === 'can') {
      let a = null; try { a = qa.answer(text, ctx); } catch (e) { console.error('qa', e); }
      if (a && a.offer) {
        const pr = propose(a.offer, ctx, (a.text ? a.text + '<br><br>' : ''));
        if (pr.offer) return pr;
        if (a.text) return { text: a.text, ask: a.ask };
      }
      if (a && a.text) return { text: a.text, ask: a.ask };
      if (kind === 'can') return propose(text, ctx, 'Да, могу! ');
    }
    return propose(text, ctx);
  };
  AI.say = function (spec) {
    const w = { skin: 'скин', shader: 'шейдер', mod: 'мод', cheat: 'чит' }[spec.kind];
    let s = 'Готово! Я сделал ' + w + ' «<b>' + MC.esc(spec.name) + '</b>».';
    if (spec.kind === 'skin' && spec.explain) s += '<br>' + MC.esc(spec.explain) + '.';
    else if (spec.kind !== 'skin') s += '<br>' + MC.esc(spec.kind === 'mod' ? spec.how : spec.desc);
    s += '<br>Можно скачать его в Minecraft, поделиться или опубликовать для всех. Хочешь что-то поменять — просто напиши, например ' + (spec.kind === 'skin' ? '«сделай алмазным», «добавь корону» или «убери шапку»' : '«сделай синим» или «добавь ещё полёт»') + '.';
    return s;
  };
})();
