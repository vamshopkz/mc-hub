'use strict';
// Мод «Подводный мир»: 30 видов рыб (сачок и коллекция), акулы, медузы, коралловые рифы с силами, сундуки с сокровищами,
// ракушки с жемчугом, подводная лодка с сонаром, маска аквалангиста и ласты. Рифы сами появляются в океане рядом с игроком.
(function () {
  const AD = MC.addons, SEA = MC.sea = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const sh = (c, f) => MC.shade(c, f);
  const r2 = v => Math.round(v * 100) / 100;

  // ---------- 30 рыб ----------
  // sh — форма тела, s — размер, c — основной цвет, back/belly — спинка/брюшко, stripes: [от, до, цвет, слой] (0 — хвост, 1 — голова)
  const FISH = [
    { k: 'clown', n: 'Рыба-клоун', sh: 'std', s: 0.8, c: '#ff7a1a', stripes: [[0.1, 0.2, '#ffffff'], [0.44, 0.56, '#ffffff'], [0.8, 0.9, '#ffffff']], fin: '#ff8f3a', tail: '#ff7a1a', fact: 'Живёт в актинии: её жгучие щупальца рыбку-клоуна не жалят.' },
    { k: 'blue_tang', n: 'Голубой хирург', sh: 'tall', s: 0.9, hm: 0.75, c: '#2f6bff', back: '#16246a', fin: '#16246a', tail: '#ffd21f', fact: 'Это рыбка Дори из мультика. У хвоста у неё спрятан острый шип, как скальпель.' },
    { k: 'yellow_tang', n: 'Жёлтый хирург', sh: 'tall', s: 0.8, c: '#ffd81f', fin: '#ffe45a', tail: '#ffd81f', marks: [[0.12, 0, 0.05, '#ffffff']], fact: 'Днём ярко-жёлтый, а ночью бледнеет и прячется среди кораллов.' },
    { k: 'queen_angel', n: 'Королевский ангел', sh: 'tall', s: 0.9, c: '#3aa0ff', back: '#2a7ad8', belly: '#ffd21f', fin: '#ffd21f', tail: '#ffd21f', marks: [[0.86, 0.36, 0.06, '#1a3aa8']], fact: 'На лбу у неё синее пятнышко, похожее на корону, — поэтому «королевский».' },
    { k: 'emperor_angel', n: 'Императорский ангел', sh: 'tall', s: 0.95, c: '#1a3aa8', stripes: [[0.08, 0.14, '#ffe14d'], [0.24, 0.3, '#ffe14d'], [0.4, 0.46, '#ffe14d'], [0.56, 0.62, '#ffe14d'], [0.82, 0.9, '#101030']], fin: '#2a4ad0', tail: '#ffd21f', fact: 'Мальки у него совсем другие — тёмные с белыми кольцами, будто это другая рыба.' },
    { k: 'butterfly', n: 'Рыба-бабочка', sh: 'tall', s: 0.7, c: '#ffe14d', belly: '#fff6c0', stripes: [[0.8, 0.88, '#1a1a1a']], fin: '#ffd21f', tail: '#ffe14d', marks: [[0.24, 0.18, 0.06, '#1a1a1a']], fact: 'У хвоста у неё тёмное пятно, похожее на глаз, — хищник путает, где у рыбки голова.' },
    { k: 'mandarin', n: 'Мандаринка', sh: 'std', s: 0.6, c: '#1f5fe0', stripes: [[0.1, 0.18, '#ff8a2a'], [0.3, 0.38, '#ff8a2a'], [0.5, 0.58, '#ff8a2a'], [0.72, 0.8, '#ff8a2a']], fin: '#ff8a2a', tail: '#1f5fe0', fact: 'Одна из самых ярких рыб на свете — синяя с оранжевыми узорами, как будто нарисована.' },
    { k: 'parrot', n: 'Рыба-попугай', sh: 'std', s: 1.25, c: '#2ad19a', back: '#159a7a', belly: '#ff9ad1', stripes: [[0.88, 1, '#ff9ad1', 'mid']], fin: '#ff6fb0', tail: '#ff9ad1', fact: 'Грызёт кораллы клювом и выплёвывает белый песок — из такого песка сделаны пляжи.' },
    { k: 'puffer', n: 'Рыба-шар', sh: 'round', s: 0.9, c: '#e8d27a', back: '#9a8a4a', belly: '#fffbe8', spots: ['#5a4a20', 10], fin: '#e8d27a', fact: 'Когда испугается — надувается водой и превращается в шарик.' },
    { k: 'porcupine', n: 'Рыба-ёж', sh: 'round', s: 1.05, c: '#c8b080', belly: '#fffbe8', spots: ['#3a2a1a', 12], spikes: '#f4ecd0', fin: '#c8b080', fact: 'Вся покрыта иголками — когда она раздувается, иголки встают торчком.' },
    { k: 'idol', n: 'Мавританский идол', sh: 'tall', s: 0.9, hm: 1.1, c: '#f4f4f4', stripes: [[0, 0.14, '#1a1a1a'], [0.28, 0.42, '#ffd21f'], [0.55, 0.74, '#1a1a1a']], fin: '#1a1a1a', tail: '#1a1a1a', streamer: '#f4f4f4', snout: true, fact: 'У него длинный белый плавник, как флаг, а нос вытянут трубочкой.' },
    { k: 'gramma', n: 'Королевский грамма', sh: 'std', s: 0.6, c: '#ffd21f', stripes: [[0.5, 1, '#9b30ff']], fin: '#ffd21f', tail: '#ffd21f', fact: 'Спереди фиолетовая, сзади жёлтая — будто её покрасили двумя красками.' },
    { k: 'wrasse', n: 'Губан-чистильщик', sh: 'long', s: 0.55, c: '#1a1a2a', back: '#4ab8ff', belly: '#f4f8ff', fin: '#4ab8ff', tail: '#1a1a2a', fact: 'Работает «зубным врачом»: чистит другим рыбам зубы и жабры, и они его не трогают.' },
    { k: 'lionfish', n: 'Рыба-крылатка', sh: 'std', s: 0.9, c: '#f4e8d8', stripes: [[0.04, 0.1, '#b3242b'], [0.18, 0.25, '#b3242b'], [0.33, 0.4, '#b3242b'], [0.48, 0.55, '#b3242b'], [0.63, 0.7, '#b3242b'], [0.8, 0.86, '#b3242b']], fin: '#c43a2a', tail: '#f4e8d8', lion: true, fact: 'Её колючие плавники-перья ядовиты — трогать нельзя!' },
    { k: 'chromis', n: 'Синяя хромис', sh: 'std', s: 0.55, c: '#3ad1c8', back: '#2a9dff', belly: '#c8fff8', fin: '#3ab8ff', tail: '#2a9dff', fact: 'Плавает большими стаями над кораллами и ныряет в них при опасности.' },
    { k: 'tuna', n: 'Тунец', sh: 'long', s: 1.4, c: '#9aa8c0', back: '#1a2a5a', belly: '#eef2f8', fin: '#ffd21f', tail: '#1a2a5a', fact: 'Плавает со скоростью до 70 км/ч — быстрее машины в городе!' },
    { k: 'mackerel', n: 'Скумбрия', sh: 'long', s: 0.8, c: '#c8d0d8', back: '#2a7a6a', belly: '#f6f8fa', stripes: [[0.1, 0.16, '#0f2a2a', 'back'], [0.28, 0.34, '#0f2a2a', 'back'], [0.46, 0.52, '#0f2a2a', 'back'], [0.64, 0.7, '#0f2a2a', 'back']], fin: '#5a8a80', tail: '#2a7a6a', fact: 'У скумбрии нет плавательного пузыря, поэтому она почти всё время плывёт.' },
    { k: 'sardine', n: 'Сардина', sh: 'long', s: 0.5, c: '#c8d4e0', back: '#2a5a8a', belly: '#ffffff', fin: '#9ab0c8', tail: '#2a5a8a', w: 14, fact: 'Сардины собираются в огромные стаи — в одной бывают миллионы рыбок.' },
    { k: 'barracuda', n: 'Барракуда', sh: 'long', s: 1.5, hm: 0.75, c: '#c0c8d0', back: '#4a5a6a', belly: '#f2f2f2', spots: ['#2a3038', 6], fin: '#5a6a7a', tail: '#4a5a6a', w: 6, fact: 'У барракуды острые зубы, как у собаки, и она очень любопытная.' },
    { k: 'marlin', n: 'Голубой марлин', sh: 'long', s: 1.8, c: '#3a6aff', back: '#0f2a6a', belly: '#e8eef8', fin: '#1a3aa8', tail: '#0f2a6a', spear: true, dorsal: 0.55, w: 4, fact: 'Нос у марлина — длинное копьё. Это одна из самых быстрых рыб в океане.' },
    { k: 'snapper', n: 'Красный луциан', sh: 'std', s: 1.1, c: '#e8503a', back: '#c03020', belly: '#ffb0a0', fin: '#ff7a6a', tail: '#d84030', fact: 'Живёт больше 50 лет и любит прятаться у затонувших кораблей.' },
    { k: 'grouper', n: 'Групер', sh: 'std', s: 1.5, hm: 1.15, c: '#8a6a4a', belly: '#c8a880', spots: ['#4a3020', 14], fin: '#7a5a3a', tail: '#7a5a3a', w: 6, fact: 'Огромный окунь: может проглотить рыбу целиком одним махом.' },
    { k: 'picasso', n: 'Рыба Пикассо', sh: 'std', s: 0.85, hm: 1.1, c: '#e8e0c8', stripes: [[0.16, 0.24, '#2a6bff'], [0.4, 0.46, '#1a1a1a'], [0.62, 0.7, '#ffd21f'], [0.86, 0.92, '#2a6bff']], fin: '#e8e0c8', tail: '#e8e0c8', fact: 'Это рыба-спинорог. Она раскрашена, как картина художника Пикассо.' },
    { k: 'moray', n: 'Мурена', sh: 'eel', s: 1, c: '#3a6a2a', spots: ['#d8e070', 18], fin: '#3a6a2a', w: 6, fact: 'Живёт в норке среди камней и всё время открывает рот — так она дышит.' },
    { k: 'flounder', n: 'Камбала', sh: 'flat', s: 1, c: '#a8906a', belly: '#f4f0e8', spots: ['#6a5030', 10], fin: '#988060', tail: '#988060', fact: 'Лежит на дне плашмя, и оба глаза у неё — на одной стороне головы.' },
    { k: 'sunfish', n: 'Рыба-луна', sh: 'round', s: 1.6, hm: 1.5, c: '#a8b0b8', back: '#7a848e', belly: '#e0e4e8', fin: '#7a848e', tail: '#8a949e', dorsal: 0.5, anal: 0.5, w: 2, fact: 'Самая тяжёлая костная рыба: весит больше двух тонн — как два автомобиля!' },
    { k: 'angler', n: 'Удильщик', sh: 'round', s: 0.9, c: '#3a2a2a', belly: '#5a4040', fin: '#2a1a1a', tail: '#2a1a1a', lure: true, w: 4, fact: 'Живёт в темноте на глубине и приманивает добычу светящимся «фонариком» на голове.' },
    { k: 'flying', n: 'Летучая рыба', sh: 'long', s: 0.8, c: '#8ab0e8', back: '#1a4aa8', belly: '#f0f4ff', fin: '#9ad0ff', tail: '#1a4aa8', wings: true, fact: 'Выпрыгивает из воды и планирует на плавниках-крыльях больше 100 метров.' },
    { k: 'seahorse', n: 'Морской конёк', sh: 'horse', s: 0.8, c: '#ffb020', back: '#d07a10', fin: '#ffe08a', w: 6, fact: 'Морской конёк — тоже рыба! А малышей у них вынашивает папа.' },
    { k: 'golden', n: 'Золотая рыбка', sh: 'std', s: 0.85, c: '#ffc21f', back: '#ff9a1a', belly: '#ffe680', fin: '#ffd86a', tail: '#ffb43a', fancy: true, w: 1, fact: 'Говорят, она исполняет желания… Поймай её сачком — и узнаешь!' }
  ];
  SEA.FISH = FISH;
  const FI = {}; FISH.forEach((f, i) => { FI[f.k] = i; });
  const SHARK = { k: 'shark', sh: 'long', s: 2.6, hm: 1.35, c: '#7a8a98', back: '#5a6774', belly: '#eef2f6', fin: '#5a6774', tail: '#5a6774', dorsal: 0.95, tl: 0.24, tailH: 1.5, pect: true, eyeDark: true, eyeS: 0.45, mouth: true };

  // формы тела: длина, высота, толщина (в блоках при размере 1), p — профиль высоты от хвоста к голове
  const SHAPE = {
    std: { L: 0.5, H: 0.26, W: 0.12, p: [0.3, 0.7, 0.95, 1, 0.95, 0.65], dorsal: 0.3, anal: 0.14, tl: 0.28 },
    tall: { L: 0.4, H: 0.42, W: 0.07, p: [0.3, 0.75, 1, 1, 0.85, 0.5], dorsal: 0.3, anal: 0.28, tl: 0.24 },
    long: { L: 0.8, H: 0.2, W: 0.14, p: [0.25, 0.6, 0.9, 1, 0.95, 0.6], dorsal: 0.35, anal: 0.2, tl: 0.24 },
    round: { L: 0.4, H: 0.34, W: 0.3, p: [0.4, 0.85, 1, 1, 0.92, 0.7], dorsal: 0.15, anal: 0.12, tl: 0.2, fan: true },
    flat: { L: 0.55, H: 0.06, W: 0.4, p: [0.35, 0.8, 1, 1, 0.85, 0.5], flat: true, tl: 0.2 },
    eel: { L: 1.3, H: 0.12, W: 0.09, p: [0.4, 0.75, 0.9, 1, 1, 1, 0.95, 0.75], dorsal: 0.3, eel: true, tl: 0 }
  };
  const lerpP = (p, t) => { const f = Math.max(0, Math.min(1, t)) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)); return p[i] + (p[i + 1] - p[i]) * (f - i); };

  // рыба из брусков: голова смотрит в +z, центр тела в (0, 0, 0); хвост — отдельная кость (машет)
  function fishModel(f) {
    if (f.sh === 'horse') return horseModel(f);
    const S = SHAPE[f.sh], s = f.s || 1, L = S.L * s, H = S.H * s * (f.hm || 1), W = S.W * s, out = [];
    const fin = f.fin || sh(f.c, -0.25), tailC = f.tail || fin;
    const add = (x, y, z, w, h, d, m, o) => out.push(B(x, y, z, w, h, d, m, o));
    const zt = t => -L / 2 + t * L;
    const hh = t => S.flat ? H : H * lerpP(S.p, t);
    const ww = t => S.flat ? W * lerpP(S.p, t) : W * (0.55 + 0.45 * lerpP(S.p, t));
    const boneAt = t => S.eel && t < 0.4 ? 'tail' : 'body';
    // тело ломтиками; на границах полосок — разрезы, поэтому полоски ровные
    const cuts = new Set([0, 1]), nseg = S.eel ? 10 : 6;
    for (let i = 1; i < nseg; i++) cuts.add(i / nseg);
    for (const q of f.stripes || []) { cuts.add(Math.max(0, q[0])); cuts.add(Math.min(1, q[1])); }
    const ts = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < ts.length - 1; i++) {
      const t0 = ts[i], t1 = ts[i + 1]; if (t1 - t0 < 0.004) continue;
      const tc = (t0 + t1) / 2, h = hh(tc), w = ww(tc), st = (f.stripes || []).find(q => tc > q[0] && tc < q[1]);
      const lay = S.flat ? [[-h / 2, -h / 2 + h * 0.4, f.belly || f.c, 'belly'], [-h / 2 + h * 0.4, h / 2, f.c, 'mid']]
        : [[-h / 2, -h / 2 + h * 0.32, f.belly || f.c, 'belly'], [-h / 2 + h * 0.32, h / 2 - h * 0.35, f.c, 'mid'], [h / 2 - h * 0.35, h / 2, f.back || f.c, 'back']];
      if (st) for (const l of lay) if (!st[3] || st[3] === l[3]) l[2] = st[2];
      const m = []; for (const l of lay) { const q = m[m.length - 1]; if (q && q[2] === l[2]) q[1] = l[1]; else m.push(l.slice()); }
      for (const [y0, y1, col] of m) add(-w / 2, y0, zt(t0), w, y1 - y0, zt(t1) - zt(t0), col, { bone: boneAt(tc) });
    }
    // пятна и метки
    const r = MC.rng('fish' + f.k);
    const dot = (t, yr, sz, col) => {
      const h = hh(t), w = ww(t), bone = boneAt(t);
      if (S.flat) { add(yr * w - sz / 2, h / 2, zt(t) - sz / 2, sz, 0.006, sz, col, { bone }); return; }
      for (const sd of [-1, 1]) add(sd > 0 ? w / 2 : -w / 2 - 0.006, yr * h - sz / 2, zt(t) - sz / 2, 0.006, sz, sz, col, { bone });
    };
    if (f.spots) for (let i = 0; i < f.spots[1]; i++) dot(0.12 + r() * 0.74, (r() - 0.5) * 0.7, Math.max(0.022, (S.flat ? W : H) * 0.11), f.spots[0]);
    for (const [t, yr, sz, col] of f.marks || []) dot(t, yr, sz * s, col);
    // глаза
    const te = S.flat ? 0.82 : S.eel ? 0.93 : 0.84, he = hh(te), we = ww(te), es = Math.max(0.035, Math.min(0.1, H * 0.2 * (f.eyeS || 1)));
    if (S.flat) for (const sd of [-1, 1]) { add(sd * we * 0.12 - es / 2, he / 2, zt(te) - es / 2, es, 0.02, es, '#ffffff'); add(sd * we * 0.12 - es * 0.3, he / 2 + 0.02, zt(te) - es * 0.3, es * 0.6, 0.008, es * 0.6, '#111111'); }
    else for (const sd of [-1, 1]) {
      const y = he * (S.eel ? 0.05 : 0.12), xo = sd > 0 ? we / 2 : -we / 2, ps = es * (f.eyeDark ? 0.7 : 0.6);
      if (!f.eyeDark) add(sd > 0 ? xo : xo - 0.008, y - es / 2, zt(te) - es / 2, 0.008, es, es, '#ffffff');
      const off = f.eyeDark ? 0 : 0.008;
      add(sd > 0 ? xo + off : xo - off - 0.006, y - ps / 2, zt(te) - ps / 2 + es * 0.08, 0.006, ps, ps, '#111111');
    }
    // плавники
    if (!S.flat) {
      const dh = H * (f.dorsal != null ? f.dorsal : S.dorsal || 0);
      if (dh > 0) {
        if (f.lion) for (let t = 0.22; t < 0.86; t += 0.07) add(-0.006, hh(t) / 2 * 0.85, zt(t), 0.012, dh * 1.9 + hh(t) * 0.075, 0.014, fin);
        else {
          const [a, b] = S.eel ? [0.06, 0.9] : [0.3, 0.74], K = S.eel ? [1, 1, 1, 1] : [0.45, 0.75, 1, 0.8], n = K.length;
          for (let i = 0; i < n; i++) { const t0 = a + (b - a) * i / n, t1 = a + (b - a) * (i + 1) / n, top = hh((t0 + t1) / 2) / 2; add(-0.01, top * 0.8, zt(t0), 0.02, dh * K[i] + top * 0.2, zt(t1) - zt(t0), fin, { bone: boneAt((t0 + t1) / 2) }); }
        }
      }
      const ah = H * (f.anal != null ? f.anal : S.anal || 0);
      if (ah > 0 && !S.eel) {
        const K = [0.6, 1, 0.75], a = 0.22, b = f.sh === 'tall' || S.fan ? 0.6 : 0.46;
        for (let i = 0; i < 3; i++) { const t0 = a + (b - a) * i / 3, t1 = a + (b - a) * (i + 1) / 3, bot = hh((t0 + t1) / 2) / 2; add(-0.01, -bot - ah * K[i], zt(t0), 0.02, ah * K[i] + bot * 0.2, zt(t1) - zt(t0), fin); }
      }
      const hp = hh(0.66), wp = ww(0.66);
      for (const sd of [-1, 1]) {
        const xo = sd > 0 ? wp / 2 : -wp / 2;
        if (f.wings || f.pect) { const span = f.wings ? L * 0.45 : H * 0.7; add(sd > 0 ? xo : xo - span, -hp * (f.pect ? 0.3 : 0.05), zt(0.42), span, f.pect ? 0.03 : 0.014, zt(0.72) - zt(0.42), fin); }
        else if (f.lion) add(sd > 0 ? xo : xo - H * 0.5, -hp * 0.45, zt(0.6), H * 0.5, hp * 0.6, 0.02, fin);
        else if (!S.eel) add(sd > 0 ? xo : xo - 0.014, -hp * 0.3, zt(0.6), 0.014, H * 0.22, L * 0.1, sh(fin, -0.1));
      }
    }
    // хвост
    const bones = [];
    if (S.eel) bones.push(['tail', [0, 0, zt(0.4)]]);
    else {
      bones.push(['tail', [0, 0, -L / 2]]);
      const tl = L * (f.tl || S.tl), th = H * (f.tailH || (f.fancy ? 1.3 : S.fan ? 0.75 : 0.9)), T = { bone: 'tail' };
      if (S.flat) add(-W * 0.3, -H * 0.2, -L / 2 - tl, W * 0.6, H * 0.4, tl + 0.01, tailC, T);
      else if (S.fan || f.fancy) {
        add(-0.01, -th * 0.22, -L / 2 - tl * 0.4, 0.02, th * 0.44, tl * 0.4 + 0.01, tailC, T);
        add(-0.01, -th * 0.5, -L / 2 - tl, 0.02, th, tl * 0.6, tailC, T);
        if (f.fancy) { add(-0.008, -th * 0.66, -L / 2 - tl * 1.3, 0.016, th * 0.36, tl * 0.4, sh(tailC, 0.3), T); add(-0.008, th * 0.3, -L / 2 - tl * 1.3, 0.016, th * 0.36, tl * 0.4, sh(tailC, 0.3), T); }
      } else {
        add(-0.012, -th * 0.14, -L / 2 - tl * 0.45, 0.024, th * 0.28, tl * 0.45 + 0.01, tailC, T);
        add(-0.01, th * 0.08, -L / 2 - tl, 0.02, th * (f.mouth ? 0.55 : 0.42), tl * 0.55, tailC, T);
        add(-0.01, -th * 0.5, -L / 2 - tl, 0.02, th * 0.42, tl * 0.55, tailC, T);
      }
    }
    // особенности
    if (f.spear) add(-0.016, hh(1) * 0.1 - 0.016, L / 2 - 0.01, 0.032, 0.032, L * 0.38, f.back || f.c);
    if (f.snout) add(-0.018, -0.02, L / 2 - 0.01, 0.036, 0.04, L * 0.14, f.c);
    if (f.lure) {
      const t = 0.92, y = hh(t) / 2;
      add(-0.008, y, zt(t), 0.016, H * 0.5, 0.016, '#4a3a3a'); add(-0.008, y + H * 0.5 - 0.016, zt(t), 0.016, 0.016, L * 0.25, '#4a3a3a');
      add(-0.032, y + H * 0.5 - 0.04, zt(t) + L * 0.25, 0.064, 0.064, 0.064, 'n:#ffe680', { emissive: true });
      const w = ww(1); add(-w * 0.35, -H * 0.12, L / 2 - 0.004, w * 0.7, 0.028, 0.012, '#f4f4f4');
    }
    if (f.spikes) for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const h = hh(t), w = ww(t);
      add(-0.01, h / 2, zt(t) - 0.01, 0.02, 0.06, 0.02, f.spikes); add(-0.01, -h / 2 - 0.06, zt(t) - 0.01, 0.02, 0.06, 0.02, f.spikes);
      for (const sd of [-1, 1]) for (const yy of [-0.2, 0.2]) add(sd > 0 ? w / 2 : -w / 2 - 0.06, yy * h - 0.01, zt(t) - 0.01, 0.06, 0.02, 0.02, f.spikes);
    }
    if (f.streamer) add(-0.008, hh(0.55) / 2 + H * S.dorsal * 0.9, zt(-0.15), 0.016, 0.025, zt(0.6) - zt(-0.15), f.streamer);
    if (f.mouth) {
      const w = ww(0.9), h = hh(0.9);
      add(-w * 0.42, -h * 0.28, zt(0.84), w * 0.84, 0.025, L * 0.1, '#3a2a2a'); add(-w * 0.4, -h * 0.28 + 0.025, zt(0.85), w * 0.8, 0.02, L * 0.08, '#f4f4f4');
      for (const sd of [-1, 1]) for (const t of [0.72, 0.75, 0.78]) add(sd > 0 ? ww(t) / 2 : -ww(t) / 2 - 0.006, -hh(t) * 0.15, zt(t), 0.006, hh(t) * 0.35, 0.012, sh(f.c, -0.3));
    }
    return { list: out, bones };
  }
  // морской конёк стоит вертикально
  function horseModel(f) {
    const c = f.c, d = f.back, s = f.s || 1, L = [];
    const a = (x, y, z, w, h, dd, m, o) => L.push(B(x * s, (y - 0.33) * s, z * s, w * s, h * s, dd * s, m, o));
    a(-0.05, 0.52, -0.03, 0.1, 0.1, 0.13, c); a(-0.025, 0.54, 0.1, 0.05, 0.045, 0.1, c); a(-0.03, 0.62, -0.03, 0.06, 0.05, 0.06, d);
    a(-0.055, 0.4, -0.07, 0.11, 0.14, 0.11, c); a(-0.065, 0.24, -0.06, 0.13, 0.17, 0.13, c); a(-0.05, 0.25, 0.07, 0.1, 0.13, 0.03, sh(c, 0.2));
    for (const y of [0.27, 0.32, 0.37]) a(-0.07, y, -0.065, 0.14, 0.014, 0.14, d);
    const T = { bone: 'tail' };
    a(-0.045, 0.13, -0.08, 0.09, 0.12, 0.09, c, T); a(-0.035, 0.05, -0.1, 0.07, 0.09, 0.07, d, T); a(-0.03, 0, -0.06, 0.06, 0.06, 0.06, c, T); a(-0.025, 0.01, -0.01, 0.05, 0.05, 0.05, d, T); a(-0.02, 0.05, 0.02, 0.04, 0.04, 0.04, c, T);
    a(-0.006, 0.28, -0.11, 0.012, 0.12, 0.05, f.fin);
    for (const sd of [-1, 1]) { a(sd > 0 ? 0.05 : -0.058, 0.555, 0.02, 0.008, 0.035, 0.035, '#ffffff'); a(sd > 0 ? 0.058 : -0.064, 0.562, 0.03, 0.006, 0.02, 0.02, '#111111'); }
    return { list: L, bones: [['tail', [0, (0.24 - 0.33) * s, -0.06 * s]]] };
  }
  // медуза: купол и щупальца (полупрозрачные)
  function jellyModel() {
    const c = '#ff7ad0', c3 = '#c050ff', r = MC.rng('jelly'), L = [], bell = o => Object.assign({ bone: 'bell' }, o), legs = o => Object.assign({ bone: 'legs' }, o);
    L.push(B(-0.3, 0.5, -0.3, 0.6, 0.22, 0.6, c, bell({ alpha: 0.75 })), B(-0.22, 0.72, -0.22, 0.44, 0.12, 0.44, c, bell({ alpha: 0.75 })), B(-0.12, 0.84, -0.12, 0.24, 0.06, 0.24, c, bell({ alpha: 0.75 })));
    L.push(B(-0.33, 0.47, -0.33, 0.66, 0.05, 0.66, c3, bell({ alpha: 0.8 })), B(-0.14, 0.55, -0.14, 0.28, 0.2, 0.28, '#ffd0f0', bell({ alpha: 0.9 })));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.cos(a) * 0.24, z = Math.sin(a) * 0.24, len = 0.3 + r() * 0.2; L.push(B(x - 0.015, 0.48 - len, z - 0.015, 0.03, len, 0.03, '#ffb0e8', legs({ alpha: 0.6 }))); }
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08; L.push(B(x - 0.035, 0.12, z - 0.035, 0.07, 0.36, 0.07, c3, legs({ alpha: 0.7 })), B(x - 0.03 + Math.cos(a) * 0.03, 0, z - 0.03 + Math.sin(a) * 0.03, 0.06, 0.14, 0.06, c3, legs({ alpha: 0.7 }))); }
    return { list: L, bones: [['bell', [0, 0.5, 0]], ['legs', [0, 0.5, 0]]] };
  }
  // подводная лодка: нос в +z, винт — отдельная кость (крутится)
  function subModel() {
    const Y = '#f5c542', Yd = '#d9a520', G = '#8fe0ff', D = '#3a3a44', R = '#d62828', L = [], b = (x, y, z, w, h, d, m, o) => L.push(B(x, y, z, w, h, d, m, o));
    b(-0.45, 0.1, -1, 0.9, 0.9, 2, Y); b(-0.5, 0.2, -0.9, 1, 0.7, 1.8, Y); b(-0.4, 0.05, -0.9, 0.8, 1, 1.8, Y);
    b(-0.38, 0.17, 1, 0.76, 0.76, 0.25, Y); b(-0.28, 0.27, 1.25, 0.56, 0.56, 0.12, Yd);
    b(-0.12, 0.42, 1.36, 0.24, 0.24, 0.05, 'n:#fff6c8', { emissive: true });
    b(-0.36, 0.19, -1.25, 0.72, 0.72, 0.25, Y); b(-0.26, 0.29, -1.45, 0.52, 0.52, 0.2, Yd); b(-0.15, 0.4, -1.6, 0.3, 0.3, 0.15, Yd);
    b(-0.51, 0.46, -0.9, 1.02, 0.08, 1.8, R);
    b(-0.28, 1.0, -0.35, 0.56, 0.38, 0.7, Y); b(-0.22, 1.38, -0.25, 0.44, 0.08, 0.5, Yd); b(-0.3, 1.0, -0.37, 0.6, 0.06, 0.74, R);
    b(-0.18, 1.12, 0.35, 0.36, 0.16, 0.02, G);
    b(-0.04, 1.46, -0.15, 0.08, 0.35, 0.08, D); b(-0.04, 1.75, -0.15, 0.08, 0.08, 0.2, D);
    for (const z of [-0.5, 0, 0.5]) for (const sd of [-1, 1]) { b(sd > 0 ? 0.5 : -0.53, 0.55, z - 0.12, 0.03, 0.24, 0.24, D); b(sd > 0 ? 0.52 : -0.54, 0.58, z - 0.09, 0.02, 0.18, 0.18, G); }
    b(-0.75, 0.45, -1.25, 0.3, 0.05, 0.3, Yd); b(0.45, 0.45, -1.25, 0.3, 0.05, 0.3, Yd); b(-0.025, 0.72, -1.5, 0.05, 0.45, 0.3, Yd); b(-0.025, -0.12, -1.5, 0.05, 0.35, 0.3, Yd);
    const P = { bone: 'prop' };
    b(-0.05, 0.5, -1.8, 0.1, 0.1, 0.2, D, P); b(-0.35, 0.52, -1.76, 0.7, 0.06, 0.03, D, P); b(-0.03, 0.2, -1.76, 0.06, 0.7, 0.03, D, P);
    return { list: L, bones: [['prop', [0, 0.55, -1.75]]] };
  }

  // ---------- блоки: кораллы, сундук, ракушка (в долях блока, перед — к +z) ----------
  const CORAL = {
    pink: { name: 'Розовый коралл', c: ['#7a1048', '#c8246e', '#ff5ca8', '#ffc2dc'], dye: 'pink' },
    orange: { name: 'Оранжевый коралл', c: ['#7a2e06', '#d85a12', '#ff9a3a', '#ffe0b0'], dye: 'orange' },
    purple: { name: 'Фиолетовый коралл', c: ['#34106a', '#6a26c0', '#a46aff', '#e4d0ff'], dye: 'purple' },
    cyan: { name: 'Бирюзовый коралл', c: ['#064a4a', '#109c94', '#36e0cc', '#c0fff4'], dye: 'cyan' }
  };
  SEA.CORAL = CORAL;
  function coralModel(k) {
    const C = CORAL[k].c, r = MC.rng('coral:' + k), P = 1 / 16, L = [], cl = v => Math.max(-7, Math.min(5, v));
    L.push(B(-4 * P, 0, -4 * P, 8 * P, P, 8 * P, C[0]));
    const n = k === 'purple' ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * 0.5, rad = i === 0 ? 0 : 2.5 + r() * 3;
      const x = cl(Math.round(Math.cos(a) * rad - 1)), z = cl(Math.round(Math.sin(a) * rad - 1)), h = Math.round(i === 0 ? 13 : 6 + r() * 7);
      L.push(B(x * P, P, z * P, 2 * P, (h - 3) * P, 2 * P, C[1]), B(x * P, (h - 2) * P, z * P, 2 * P, 2 * P, 2 * P, C[3]));
      if (r() < 0.75 && h > 7) {
        const bx = cl(x + (Math.cos(a) >= 0 ? 2 : -2)), bz = cl(z + (Math.sin(a) >= 0 ? 1 : -1)), by = Math.round(h * 0.45), bh = 3 + Math.round(r() * 3);
        L.push(B(Math.min(x, bx) * P, by * P, Math.min(z, bz) * P, (Math.abs(bx - x) + 2) * P, 2 * P, (Math.abs(bz - z) + 2) * P, C[1]));
        L.push(B(bx * P, (by + 2) * P, bz * P, 2 * P, bh * P, 2 * P, C[2]), B(bx * P, (by + 2 + bh) * P, bz * P, 2 * P, P, 2 * P, C[3]));
      }
    }
    return L;
  }
  function chestModel(open) {
    const P = 1 / 16, W = '#8a5426', Wd = '#6a3c18', G = '#f5c542', Gd = '#c8961a', L = [], b = (x, y, z, w, h, d, m, o) => L.push(B(x * P, y * P, z * P, w * P, h * P, d * P, m, o));
    b(-7, 0, -6, 14, 9, 12, W); b(-7.3, 0, -6.3, 14.6, 1, 12.6, Gd);
    for (const x of [-6, 4]) b(x, 0, -6.25, 2, 9, 12.5, G);
    if (!open) {
      b(-7, 9, -6, 14, 4, 12, Wd); for (const x of [-6, 4]) b(x, 9, -6.25, 2, 4.25, 12.5, G);
      b(-1.5, 7, 6, 3, 4, 0.8, G); b(-0.5, 8, 6.8, 1, 1.5, 0.3, '#2a1a0a');
    } else {
      b(-7, 9, -7.5, 14, 7, 2.5, Wd); for (const x of [-6, 4]) b(x, 9, -7.75, 2, 7, 2.75, G);
      b(-6, 8, -5, 12, 1.5, 10, G, { emissive: true });
      for (const [x, z, h, m] of [[-4, -3, 2, G], [1, -2, 2.5, Gd], [-2, 1, 2, G], [3, 2, 1.5, G], [-5, 2, 1.5, '#e8263a'], [2, -4, 1.5, '#2ad1ff'], [0, 3, 1.5, '#3ad16a'], [-1, -1, 1.5, '#ffffff']]) b(x, 9.5, z, 2, h, 2, m);
      b(-1.5, 7, 6, 3, 2, 0.8, G);
    }
    return L;
  }
  function clamModel(pearl) {
    const P = 1 / 16, S = '#d8d0bc', Sd = '#a89a80', M = '#2a9db0', L = [], b = (x, y, z, w, h, d, m, o) => L.push(B(x * P, y * P, z * P, w * P, h * P, d * P, m, o));
    for (let i = 0; i < 5; i++) b(-6 + i * 2.4, 0, -5, 2.4, i % 2 ? 2.6 : 3, 10, i % 2 ? Sd : S);
    if (pearl) {
      b(-5, 2.6, -4, 10, 0.8, 8, M);
      for (const [x, z] of [[-4, -3], [2, 2], [-1, 1], [3, -2], [-3, 2]]) b(x, 3.4, z, 1, 0.2, 1, '#8af0ff');
      b(-1.5, 3.4, -1, 3, 3, 3, '#f4f2ff', { emissive: true }); b(-1, 5.4, -0.5, 1, 1, 1, '#ffffff', { emissive: true });
      for (let i = 0; i < 5; i++) b(-6 + i * 2.4, 3, -6, 2.4, i % 2 ? 8 : 9, i % 2 ? 2.2 : 2.6, i % 2 ? Sd : S);
    } else {
      for (let i = 0; i < 5; i++) b(-6 + i * 2.4, 2.6, -5, 2.4, i % 2 ? 2.4 : 2.8, 10, i % 2 ? Sd : S);
      b(-5.8, 2.4, 4.8, 11.6, 0.6, 0.4, M);
    }
    return L;
  }
  SEA.fishModel = k => fishModel(typeof k === 'number' ? FISH[k] : FISH[FI[k]]).list;
  SEA.sharkModel = () => fishModel(SHARK).list;
  SEA.jellyModel = () => jellyModel().list;
  SEA.subModel = () => subModel().list;
  SEA.coralModel = coralModel; SEA.chestModel = chestModel; SEA.clamModel = clamModel;

  // ---------- палитра и геометрия Bedrock ----------
  // палитра: каждый цвет — клетка 4×4, кубик берёт середину клетки (сплошной цвет)
  function palette(n) {
    const cv = MC.canvas(n, n), x = cv.getContext('2d'), map = new Map(), per = n / 4;
    return {
      n, cv,
      uv(b) {
        let col = String(b.mat || '#888888').replace(/^[a-z]:/, '');
        if (b.alpha != null && b.alpha < 1) col += Math.round(b.alpha * 255).toString(16).padStart(2, '0');
        let c = map.get(col);
        if (!c) {
          const i = map.size;
          if (i >= per * per) { console.warn('MC HUB sea: палитра заполнена'); c = [0, 0]; }
          else { c = [(i % per) * 4, Math.floor(i / per) * 4]; x.fillStyle = col; x.fillRect(c[0], c[1], 4, 4); map.set(col, c); }
        }
        return { uv: [c[0] + 1, c[1] + 1], uv_size: [2, 2] };
      }
    };
  }
  const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];
  const bounds = list => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const q of list) { a[0] = Math.min(a[0], q.x); a[1] = Math.min(a[1], q.y); a[2] = Math.min(a[2], q.z); b[0] = Math.max(b[0], q.x + q.w); b[1] = Math.max(b[1], q.y + q.h); b[2] = Math.max(b[2], q.z + q.d); } return { a, b }; };
  // бруски (в блоках, перед к +z) → описание геометрии (в пикселях, перед к −z — как у мобов Minecraft)
  function geo(id, model, pal, o) {
    o = o || {};
    const list = model.list || model, dy = o.dy || 0, bones = { body: { name: 'body', parent: 'root', pivot: [0, r2((o.cy || 0) * 16), 0], cubes: [] } }, order = ['body'];
    for (const [name, pv] of model.bones || []) { bones[name] = { name, parent: 'body', pivot: [r2(pv[0] * 16), r2((pv[1] + dy) * 16), r2(-pv[2] * 16)], cubes: [] }; order.push(name); }
    for (const b of list) {
      const uv = {}, u = pal.uv(b); for (const f of FACES) uv[f] = u;
      (bones[b.bone] || bones.body).cubes.push({ origin: [r2(b.x * 16), r2((b.y + dy) * 16), r2(-(b.z + b.d) * 16)], size: [r2(Math.max(0.1, b.w * 16)), r2(Math.max(0.1, b.h * 16)), r2(Math.max(0.1, b.d * 16))], uv });
    }
    const vb = o.vb || 3;
    return { description: { identifier: 'geometry.' + id, texture_width: pal.n, texture_height: pal.n, visible_bounds_width: vb, visible_bounds_height: vb, visible_bounds_offset: [0, vb / 3, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0] }].concat(order.map(k => bones[k])) };
  }
  const geoFile = descs => JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs }); // без отступов — файлы геометрии большие
  // модель ставим ногами на землю
  const grounded = (id, m, pal, vb) => { const bb = bounds(m.list), dy = -bb.a[1] + 0.02; return { desc: geo(id, m, pal, { dy, cy: (bb.b[1] - bb.a[1]) / 2 + 0.02, vb: vb || Math.max(1.5, (bb.b[2] - bb.a[2]) * 1.5) }), size: [bb.b[0] - bb.a[0], bb.b[1] - bb.a[1], bb.b[2] - bb.a[2]] }; };

  // ---------- картинки предметов ----------
  const OP = () => MC.ores.pix;
  function pmap(rows, legend) {
    const c = MC.canvas(16, 16), x = c.getContext('2d');
    rows.forEach((row, j) => { for (let i = 0; i < row.length && i < 16; i++) { const col = legend[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } });
    return c;
  }
  const ICON = {
    pearl: () => OP().raster(set => { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if ((i + 0.5 - 8) ** 2 + (j + 0.5 - 8.5) ** 2 < 4.6 * 4.6) set(i, j, 1); set(6, 6, 3); set(7, 6, 3); set(6, 7, 3); }, ['#5a5a70', '#b8b8d0', '#ececf8', '#ffffff', '#ffffff']),
    tooth: () => OP().raster(set => { OP().poly(set, [[4, 3], [12, 3], [8.5, 14]], 1); set(6, 4, 3); set(6, 5, 3); set(7, 6, 3); }, ['#6a6050', '#c8c0a8', '#f0ead8', '#ffffff', '#ffffff']),
    sword: () => OP().raster(set => { OP().ITEM.sword(set); for (const [a, b] of [[7, 9], [9, 7], [11, 5]]) set(a + 1, b + 1, 1); }, ['#2a3440', '#5a6a7a', '#9aaab8', '#d0dce6', '#ffffff']),
    net: () => OP().raster(set => {
      OP().handle(set, 2, 14, 8, 8); OP().handle(set, 3, 14, 9, 8);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const dd = Math.hypot(i + 0.5 - 11, j + 0.5 - 5); if (dd < 4.4 && dd >= 3.4) set(i, j, 1); else if (dd < 3.4 && (i + j) % 2 === 0) set(i, j, 3); }
    }, ['#1a1a1a', '#3a3a3a', '#6a6a6a', '#a8a8a8', '#e8f4ff']),
    mask: () => pmap([
      '................', '.............YY.', '.............Yy.', '.............Yy.', '..KKKKKKKKKK.Yy.', '.KccccKKccccKYy.', 'SKcwccKKcwccKSy.', 'SKccccKKccccKSy.',
      '.KccccccccccKYy.', '.KKccccKcccKKYy.', '..KKKKK.KKKKYYy.', '.........YYYYy..', '.........YYyy...'
    ], { K: '#1a1a1a', c: '#8fe0ff', w: '#e8fbff', S: '#333333', Y: '#ffd21f', y: '#d9a514' }),
    fins: () => pmap([
      '................', '...kk......kk...', '..kYYk....kYYk..', '..kYYk....kYYk..', '..kBBk....kBBk..', '.kYyYYk..kYYyYk.', '.kYYYYk..kYYYYk.', 'kYyYyYYkkYYyYyYk',
      'kYYYYYYkkYYYYYYk', 'kYyYyYYkkYYyYyYk', 'kYYYYYYkkYYYYYYk', '.kkkkkk..kkkkkk.'
    ], { k: '#7a5a08', Y: '#ffd21f', y: '#e8a010', B: '#2a6bff' })
  };
  // рыбка сбоку, голова вправо
  function fishIcon(f) {
    const g = [...Array(16)].map(() => Array(16).fill(null)), set = (i, j, c) => { if (i >= 0 && j >= 0 && i < 16 && j < 16) g[j][i] = c; };
    const fin = f.fin || sh(f.c, -0.25), dark = sh(f.c, -0.6);
    if (f.sh === 'horse') {
      const M = ['', '......dd', '.....cccc', '.....cecccccc', '.....cccc', '......ccc', '.....fcccc', '....ffccccc', '.....dcccc', '.....dcccc', '......dccc', '.......cc', '......cc', '.....cc..c', '.....ccccc'];
      const lg = { c: f.c, d: f.back, e: '#111111', f: f.fin };
      M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (lg[row[i]]) set(i, j, lg[row[i]]); });
    } else {
      const S = SHAPE[f.sh], x0 = S.eel ? 1 : f.spear ? 3 : 4, x1 = f.spear ? 12 : 14;
      const ratio = S.flat ? 0.5 : Math.min(1.25, S.H * (f.hm || 1) / S.L), maxH = Math.max(3, Math.min(12, Math.round(ratio * 12 + (S.fan ? 2 : 0))));
      const col = []; // высота по столбцам
      for (let px = x0; px <= x1; px++) {
        const t = (px - x0 + 0.5) / (x1 - x0 + 1), h = Math.max(2, Math.round(maxH * lerpP(S.p, t))), top = Math.round(8 - h / 2);
        col[px] = [top, h, t];
        const st = (f.stripes || []).find(q => t > q[0] && t < q[1]);
        for (let j = 0; j < h; j++) {
          const v = j / h, layer = S.flat ? 'mid' : v < 0.35 ? 'back' : v > 0.68 ? 'belly' : 'mid';
          let c = layer === 'back' ? (f.back || f.c) : layer === 'belly' ? (f.belly || f.c) : f.c;
          if (st && (!st[3] || st[3] === layer)) c = st[2];
          set(px, top + j, c);
        }
      }
      const r = MC.rng('icon' + f.k);
      if (f.spots) for (let i = 0; i < Math.min(8, f.spots[1]); i++) { const px = x0 + 1 + Math.floor(r() * (x1 - x0 - 2)), q = col[px]; if (q && q[1] > 2) set(px, q[0] + 1 + Math.floor(r() * (q[1] - 2)), f.spots[0]); }
      // спинной и нижний плавник
      if (!S.flat) for (let px = x0; px <= x1; px++) {
        const q = col[px]; if (!q) continue;
        if (f.lion ? px % 2 === 0 && q[2] > 0.2 && q[2] < 0.85 : q[2] > 0.3 && q[2] < 0.75) { set(px, q[0] - 1, fin); if (f.sh === 'tall' || f.lion || f.dorsal > 0.4) set(px, q[0] - 2, fin); }
        if ((f.sh === 'tall' || S.fan) && q[2] > 0.25 && q[2] < 0.55) set(px, q[0] + q[1], fin);
      }
      // хвост
      const tc = f.tail || fin;
      if (!S.eel) for (let k = 1; k <= 3; k++) { const px = x0 - k, sp = S.fan || f.fancy ? k + 1 : k; for (let j = -sp; j <= sp; j++) if (S.fan || f.fancy || Math.abs(j) >= k - 1) set(px, 8 + j, tc); }
      // глаз
      const eq = col[x1 - 1] || col[x1];
      if (eq) { const ey = eq[0] + Math.max(1, Math.round(eq[1] * 0.3)); set(x1 - 1, ey, '#111111'); if (eq[1] >= 5) set(x1 - 2, ey, '#ffffff'); }
      if (f.spear) for (let px = x1 + 1; px < 16; px++) set(px, 8, f.back || f.c);
      if (f.lure) { const q = col[x1 - 1]; set(x1 - 1, q[0] - 1, '#4a3a3a'); set(x1 - 1, q[0] - 2, '#4a3a3a'); set(x1, q[0] - 3, '#4a3a3a'); set(x1 + 1, q[0] - 3, '#ffe680'); }
      if (f.wings) for (let px = x0 + 2; px <= x0 + 6; px++) { set(px, 4, fin); set(px + 1, 3, fin); }
      if (f.spikes) for (let px = x0; px <= x1; px += 2) { const q = col[px]; set(px, q[0] - 1, f.spikes); set(px, q[0] + q[1], f.spikes); }
      if (f.streamer) for (let px = x0 - 1; px <= x0 + 5; px++) set(px, 2, f.streamer);
    }
    // контур
    const c = MC.canvas(16, 16), x = c.getContext('2d');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      let v = g[j][i];
      if (!v) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[j + b] && g[j + b][i + a]); if (!nb) continue; v = dark; }
      x.fillStyle = v; x.fillRect(i, j, 1, 1);
    }
    return c;
  }
  SEA.fishIcon = i => fishIcon(FISH[i]);
  // броня: маска (шлем, слой 1) и ласты (ботинки, слой 1) — текстуры 64×32
  function maskTex() {
    const c = MC.canvas(64, 32), x = c.getContext('2d'), f = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    f('#2a2a2a', 0, 11, 32, 2);
    f('#1a1a1a', 8, 9, 8, 5); f('#8fe0ff', 9, 10, 2, 3); f('#8fe0ff', 13, 10, 2, 3); f('#e8fbff', 9, 10, 1, 1); f('#e8fbff', 13, 10, 1, 1);
    f('#ffd21f', 20, 8, 2, 6); f('#d9a514', 21, 8, 1, 6); f('#ffd21f', 14, 14, 2, 1);
    return c;
  }
  function finsTex() {
    const c = MC.canvas(64, 32), x = c.getContext('2d');
    x.fillStyle = '#ffd21f'; x.fillRect(0, 27, 16, 5); x.fillRect(8, 16, 4, 4);
    x.fillStyle = '#e8a010'; for (let i = 0; i < 16; i += 2) x.fillRect(i, 29, 1, 3);
    x.fillStyle = '#2a6bff'; x.fillRect(0, 27, 16, 1);
    return c;
  }
  SEA.maskTex = maskTex; SEA.finsTex = finsTex;

  // ---------- файлы пака ----------
  const shaped = (id, pat, key, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shaped': { description: { identifier: id }, tags: ['crafting_table'], pattern: pat, key, result: { item: out, count: n || 1 } } });
  const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
  const furnace = (id, input, out) => J({ format_version: '1.12.0', 'minecraft:recipe_furnace': { description: { identifier: id }, tags: ['furnace', 'smoker', 'campfire'], input, output: out } });
  const itemJSON = (id, name, icon, cat, comps) => J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: id, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': icon, 'minecraft:display_name': { value: name } }, comps) } });
  const ent = (id, comps, groups, events) => { const e = { format_version: '1.16.0', 'minecraft:entity': { description: { identifier: id, is_spawnable: true, is_summonable: true, is_experimental: false }, components: comps } }; if (groups) { e['minecraft:entity'].component_groups = groups; e['minecraft:entity'].events = events; } return J(e); };
  const lootT = list => J({ pools: list.map(([it, a, b]) => ({ rolls: 1, entries: [{ type: 'item', name: it, weight: 1, functions: [{ function: 'set_count', count: { min: a, max: b } }] }] })) });
  const spawnRule = (id, w, herd, extra) => J({ format_version: '1.8.0', 'minecraft:spawn_rules': { description: { identifier: id, population_control: 'water_animal' }, conditions: [Object.assign({ 'minecraft:spawns_underwater': {}, 'minecraft:distance_filter': { min: 12, max: 32 }, 'minecraft:weight': { default: w }, 'minecraft:herd': { min_size: herd[0], max_size: herd[1] }, 'minecraft:biome_filter': { test: 'has_biome_tag', value: 'ocean' } }, extra || {})] } });
  const client = (id, tex, geos, anims, animate, rc, egg, mat) => J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: id, materials: { default: mat || 'entity_alphatest' }, textures: { default: tex }, geometry: geos, animations: anims, scripts: { animate }, render_controllers: [rc || 'controller.render.default'], spawn_egg: typeof egg === 'string' ? { texture: egg } : { base_color: egg[0], overlay_color: egg[1] } } } });
  const SWIM = (speed, uw) => ({
    'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_air: false, breathes_water: true, generates_bubbles: false },
    'minecraft:navigation.generic': { is_amphibious: false, can_path_over_water: false, can_swim: true, can_walk: false, can_breach: false, can_sink: false },
    'minecraft:movement.sway': { sway_amplitude: 0 }, 'minecraft:movement': { value: speed }, 'minecraft:underwater_movement': { value: uw },
    'minecraft:physics': {}, 'minecraft:pushable': { is_pushable: true, is_pushable_by_piston: true }, 'minecraft:nameable': {}
  });
  const FLOCK = { in_water: true, match_variants: false, use_center_of_mass: true, low_flock_limit: 4, high_flock_limit: 8, goal_weight: 2, loner_chance: 0.1, influence_radius: 3, breach_influence: 7, separation_weight: 1.75, separation_threshold: 0.95, cohesion_weight: 1.85, cohesion_threshold: 1.95, innner_cohesion_threshold: 1.25, min_height: 1.5, max_height: 6, block_distance: 1, block_weight: 0.75 };
  const ANIM = () => J({
    format_version: '1.8.0', animations: {
      'animation.mchub_sea.fish': { loop: true, bones: { tail: { rotation: [0, 'math.sin(q.life_time * 700) * 28', 0] }, body: { rotation: [0, 'math.sin(q.life_time * 700 - 80) * 5', 0] } } },
      'animation.mchub_sea.shark': { loop: true, bones: { tail: { rotation: [0, 'math.sin(q.life_time * 260) * 20', 0] }, body: { rotation: [0, 'math.sin(q.life_time * 260 - 80) * 4', 0] } } },
      'animation.mchub_sea.jelly': { loop: true, bones: { bell: { scale: ['1 + math.sin(q.life_time * 160) * 0.08', '1 - math.sin(q.life_time * 160) * 0.07', '1 + math.sin(q.life_time * 160) * 0.08'] }, legs: { rotation: ['math.sin(q.life_time * 160 + 60) * 7', 0, 'math.cos(q.life_time * 120) * 5'] } } },
      'animation.mchub_sea.prop': { loop: true, bones: { prop: { rotation: [0, 0, 'q.life_time * (q.has_rider ? 1200 : 60)'] } } }
    }
  });

  // мобы: рыбы (30 видов в одном мобе), акула, медуза, подводная лодка
  function mobsPart() {
    const bp = {}, rp = {}, lang = [], itex = {};
    // свои яйца: рыбка, акула, медуза — яйцо в их цветах, лодка — маленькая 3D-лодка
    const egg = (id, cv) => { const e = MC.eggs.part(id, cv); Object.assign(rp, e.rp); Object.assign(itex, e.itex); return e.name; };
    // рыбы
    const fpal = palette(128), groups = {}, events = {}, rand = [], all = FISH.map((_, i) => 'v' + i), descs = [], geoMap = {};
    FISH.forEach((f, i) => {
      const g = grounded('mchub_sea_fish_' + i, fishModel(f), fpal); descs.push(g.desc); geoMap['f' + i] = 'geometry.mchub_sea_fish_' + i;
      groups['v' + i] = { 'minecraft:variant': { value: i }, 'minecraft:collision_box': { width: r2(Math.min(1.2, Math.max(0.35, Math.max(g.size[0], g.size[2]) * 0.6))), height: r2(Math.min(1.2, Math.max(0.25, g.size[1] * 0.9))) } };
      rand.push({ weight: f.w || 10, add: { component_groups: ['v' + i] } });
      events['mchub:v' + i] = { remove: { component_groups: all.filter(n => n !== 'v' + i) }, add: { component_groups: ['v' + i] } };
    });
    events['minecraft:entity_spawned'] = { randomize: rand };
    bp['entities/mchub_sea_fish.json'] = ent('mchub:sea_fish', Object.assign(SWIM(0.12, 0.14), {
      'minecraft:type_family': { family: ['fish', 'mchub_fish', 'mob'] }, 'minecraft:health': { value: 6, max: 6 }, 'minecraft:collision_box': { width: 0.5, height: 0.4 },
      'minecraft:behavior.panic': { priority: 1, speed_multiplier: 1.25 },
      'minecraft:behavior.avoid_mob_type': { priority: 2, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'shark' }, max_dist: 8, walk_speed_multiplier: 1.3, sprint_speed_multiplier: 1.6 }] },
      'minecraft:behavior.random_swim': { priority: 3, speed_multiplier: 1, xz_dist: 16, y_dist: 4, interval: 0 },
      'minecraft:behavior.swim_wander': { priority: 4, interval: 0.0166, look_ahead: 5, speed_multiplier: 0.014, wander_time: 5 },
      'minecraft:behavior.swim_idle': { priority: 5, idle_time: 5, success_rate: 0.1 },
      'minecraft:flocking': FLOCK, 'minecraft:despawn': { despawn_from_distance: {} },
      'minecraft:loot': { table: 'loot_tables/entities/mchub_sea_fish.json' }, 'minecraft:experience_reward': { on_death: 'query.last_hit_by_player ? 1 : 0' }
    }), groups, events);
    bp['loot_tables/entities/mchub_sea_fish.json'] = lootT([['minecraft:cod', 1, 1]]);
    bp['spawn_rules/mchub_sea_fish.json'] = spawnRule('mchub:sea_fish', 12, [3, 6]);
    rp['models/entity/mchub_sea_fish.geo.json'] = geoFile(descs);
    rp['textures/entity/mchub/sea_fish.png'] = MC.canvasPNG(fpal.cv);
    rp['render_controllers/mchub_sea.render_controllers.json'] = J({ format_version: '1.8.0', render_controllers: { 'controller.render.mchub_sea_fish': { arrays: { geometries: { 'Array.geo': FISH.map((_, i) => 'Geometry.f' + i) } }, geometry: 'Array.geo[q.variant]', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] } } });
    rp['entity/mchub_sea_fish.entity.json'] = client('mchub:sea_fish', 'textures/entity/mchub/sea_fish', geoMap, { swim: 'animation.mchub_sea.fish' }, ['swim'], 'controller.render.mchub_sea_fish', egg('mchub:sea_fish'));
    bp['recipes/mchub_sea_fish_egg.json'] = shapeless('mchub:sea_fish_egg_recipe', [['minecraft:egg', 1], ['minecraft:cod', 2]], 'mchub:sea_fish_spawn_egg');
    lang.push('entity.mchub:sea_fish.name=Рыбка', 'item.spawn_egg.entity.mchub:sea_fish.name=Рыбка (случайная из 30)');
    // акула
    const spal = palette(32), sg = grounded('mchub_sea_shark', fishModel(SHARK), spal, 5);
    bp['entities/mchub_shark.json'] = ent('mchub:shark', Object.assign(SWIM(0.12, 0.17), {
      'minecraft:type_family': { family: ['shark', 'monster', 'mchub', 'mob'] }, 'minecraft:health': { value: 30, max: 30 }, 'minecraft:collision_box': { width: 1.2, height: 0.9 },
      'minecraft:breathable': { total_supply: 60, suffocate_time: 0, breathes_air: false, breathes_water: true, generates_bubbles: false },
      'minecraft:attack': { damage: 5 }, 'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1.4, track_target: true },
      'minecraft:behavior.nearest_attackable_target': { priority: 3, must_see: true, reselect_targets: true, within_radius: 16, entity_types: [{ filters: { all_of: [{ test: 'is_family', subject: 'other', value: 'player' }, { test: 'in_water', subject: 'other', value: true }] }, max_dist: 16 }, { filters: { test: 'is_family', subject: 'other', value: 'mchub_fish' }, max_dist: 10 }] },
      'minecraft:behavior.hurt_by_target': { priority: 1 },
      'minecraft:behavior.random_swim': { priority: 5, speed_multiplier: 1, xz_dist: 20, y_dist: 6, interval: 0 },
      'minecraft:behavior.swim_wander': { priority: 6, interval: 0.0166, look_ahead: 5, speed_multiplier: 0.014, wander_time: 5 },
      'minecraft:despawn': { despawn_from_distance: {} }, 'minecraft:experience_reward': { on_death: 'query.last_hit_by_player ? 10 : 0' },
      'minecraft:loot': { table: 'loot_tables/entities/mchub_shark.json' }
    }));
    bp['loot_tables/entities/mchub_shark.json'] = lootT([['mchub:shark_tooth', 1, 2], ['minecraft:cod', 0, 2]]);
    bp['spawn_rules/mchub_shark.json'] = spawnRule('mchub:shark', 3, [1, 1], { 'minecraft:difficulty_filter': { min: 'easy', max: 'hard' }, 'minecraft:height_filter': { min: -10, max: 52 } });
    rp['models/entity/mchub_sea_shark.geo.json'] = geoFile([sg.desc]);
    rp['textures/entity/mchub/shark.png'] = MC.canvasPNG(spal.cv);
    rp['entity/mchub_shark.entity.json'] = client('mchub:shark', 'textures/entity/mchub/shark', { default: 'geometry.mchub_sea_shark' }, { swim: 'animation.mchub_sea.shark' }, ['swim'], null, egg('mchub:shark'));
    bp['recipes/mchub_shark_egg.json'] = shapeless('mchub:shark_egg_recipe', [['minecraft:egg', 1], ['mchub:shark_tooth', 2], ['minecraft:cod', 1]], 'mchub:shark_spawn_egg');
    lang.push('entity.mchub:shark.name=Акула', 'item.spawn_egg.entity.mchub:shark.name=Яйцо призыва: Акула');
    // медуза
    const jpal = palette(32), jg = grounded('mchub_sea_jelly', jellyModel(), jpal, 2);
    bp['entities/mchub_jellyfish.json'] = ent('mchub:jellyfish', Object.assign(SWIM(0.05, 0.05), {
      'minecraft:type_family': { family: ['jellyfish', 'mchub', 'mob'] }, 'minecraft:health': { value: 6, max: 6 }, 'minecraft:collision_box': { width: 0.6, height: 0.8 },
      'minecraft:behavior.random_swim': { priority: 3, speed_multiplier: 1, xz_dist: 6, y_dist: 6, interval: 20 },
      'minecraft:behavior.swim_idle': { priority: 4, idle_time: 6, success_rate: 0.2 },
      'minecraft:despawn': { despawn_from_distance: {} }, 'minecraft:loot': { table: 'loot_tables/entities/mchub_jellyfish.json' }
    }));
    bp['loot_tables/entities/mchub_jellyfish.json'] = lootT([['minecraft:slime_ball', 0, 1], ['minecraft:glow_ink_sac', 0, 1]]);
    bp['spawn_rules/mchub_jellyfish.json'] = spawnRule('mchub:jellyfish', 5, [2, 4]);
    rp['models/entity/mchub_sea_jelly.geo.json'] = geoFile([jg.desc]);
    rp['textures/entity/mchub/jellyfish.png'] = MC.canvasPNG(jpal.cv);
    rp['entity/mchub_jellyfish.entity.json'] = client('mchub:jellyfish', 'textures/entity/mchub/jellyfish', { default: 'geometry.mchub_sea_jelly' }, { pulse: 'animation.mchub_sea.jelly' }, ['pulse'], null, egg('mchub:jellyfish'), 'entity_alphablend');
    bp['recipes/mchub_jellyfish_egg.json'] = shapeless('mchub:jellyfish_egg_recipe', [['minecraft:egg', 1], ['minecraft:slime_ball', 1], ['minecraft:glow_ink_sac', 1]], 'mchub:jellyfish_spawn_egg');
    lang.push('entity.mchub:jellyfish.name=Медуза', 'item.spawn_egg.entity.mchub:jellyfish.name=Яйцо призыва: Медуза');
    // подводная лодка
    const upal = palette(32), ug = grounded('mchub_sea_sub', subModel(), upal, 5);
    bp['entities/mchub_submarine.json'] = ent('mchub:submarine', {
      'minecraft:type_family': { family: ['mchub', 'submarine', 'inanimate'] }, 'minecraft:health': { value: 60, max: 60 },
      'minecraft:damage_sensor': { triggers: [{ cause: 'all', deals_damage: false }] }, 'minecraft:collision_box': { width: 1.5, height: 1.4 },
      'minecraft:physics': {}, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: true }, 'minecraft:knockback_resistance': { value: 1 },
      'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_air: true, breathes_water: true },
      'minecraft:movement': { value: 0.25 }, 'minecraft:underwater_movement': { value: 0.22 }, 'minecraft:movement.basic': {},
      'minecraft:navigation.walk': { can_path_over_water: true, avoid_water: false }, 'minecraft:input_ground_controlled': {},
      'minecraft:rideable': { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.boat', crouching_skip_interact: true, seats: [{ position: [0, 0.75, 0] }] },
      'minecraft:nameable': {}
    });
    rp['models/entity/mchub_sea_sub.geo.json'] = geoFile([ug.desc]);
    rp['textures/entity/mchub/submarine.png'] = MC.canvasPNG(upal.cv);
    rp['entity/mchub_submarine.entity.json'] = client('mchub:submarine', 'textures/entity/mchub/submarine', { default: 'geometry.mchub_sea_sub' }, { prop: 'animation.mchub_sea.prop' }, ['prop'], null, egg('mchub:submarine', MC.eggs.model((m => m.list || m)(subModel()), Math.PI * 0.75)));
    bp['recipes/mchub_submarine.json'] = shaped('mchub:submarine_recipe', ['IGI', 'IRI', 'III'], { I: { item: 'minecraft:iron_ingot' }, G: { item: 'minecraft:glass' }, R: { item: 'minecraft:redstone' } }, 'mchub:submarine_spawn_egg', 1);
    lang.push('entity.mchub:submarine.name=Подводная лодка', 'item.spawn_egg.entity.mchub:submarine.name=Подводная лодка');
    rp['animations/mchub_sea.animation.json'] = ANIM();
    return { id: 'sea:mobs', bp, rp, lang, itex };
  }

  // блоки: 4 коралла с силами, сундук с сокровищами, ракушка с жемчугом — все могут стоять в воде
  function blocksPart() {
    const bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], pal = palette(32), descs = [], TEX = 'mchub_sea_blocks';
    const LIQ = { detection_rules: [{ liquid_type: 'water', can_contain_liquid: true, on_liquid_touches: 'no_reaction' }] };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const mat = { '*': { texture: TEX, render_method: 'opaque', ambient_occlusion: false, face_dimming: true } };
    const block = (id, name, desc, comps, perms, cat, sound) => {
      const o = { description: Object.assign({ identifier: id, menu_category: { category: cat } }, desc), components: comps }; if (perms) o.permutations = perms;
      bp['blocks/' + id.split(':')[1] + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': o }); blocks[id] = { sound }; lang.push('tile.' + id + '.name=' + name);
    };
    for (const k in CORAL) {
      const C = CORAL[k], id = 'mchub:coral_' + k;
      descs.push(geo('mchub_sea_coral_' + k, coralModel(k), pal, { vb: 2 }));
      block(id, C.name, {}, {
        'minecraft:geometry': 'geometry.mchub_sea_coral_' + k, 'minecraft:material_instances': mat,
        'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-7, 0, -7], size: [14, 15, 14] },
        'minecraft:light_emission': 6, 'minecraft:light_dampening': 0, 'minecraft:destructible_by_mining': { seconds_to_destroy: 0.4 },
        'minecraft:destructible_by_explosion': { explosion_resistance: 1 }, 'minecraft:liquid_detection': LIQ, 'minecraft:map_color': C.c[1]
      }, null, 'nature', 'stone');
      bp['recipes/mchub_sea_coral_' + k + '.json'] = shapeless(id + '_recipe', [['minecraft:kelp', 2], ['minecraft:' + C.dye + '_dye', 1]], id, 1);
    }
    const ch = 'mchub:treasure_chest';
    descs.push(geo('mchub_sea_chest', chestModel(false), pal, { vb: 2 }), geo('mchub_sea_chest_open', chestModel(true), pal, { vb: 2 }));
    block(ch, 'Сундук с сокровищами', { states: { 'mchub:open': [false, true], 'mchub:wild': [false, true] }, traits: TRAIT }, {
      'minecraft:geometry': 'geometry.mchub_sea_chest', 'minecraft:material_instances': mat,
      'minecraft:collision_box': { origin: [-7, 0, -6], size: [14, 13, 12] }, 'minecraft:selection_box': { origin: [-7, 0, -6], size: [14, 13, 12] },
      'minecraft:destructible_by_mining': { seconds_to_destroy: 2.5 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 5 },
      'minecraft:light_dampening': 0, 'minecraft:liquid_detection': LIQ, 'minecraft:map_color': '#8a5426'
    }, ROT.concat([{ condition: "q.block_state('mchub:open')", components: { 'minecraft:geometry': 'geometry.mchub_sea_chest_open', 'minecraft:light_emission': 7 } }]), 'items', 'wood');
    bp['recipes/mchub_sea_chest.json'] = shaped(ch + '_recipe', ['NNN', 'NCN', 'NNN'], { N: { item: 'minecraft:gold_nugget' }, C: { item: 'minecraft:chest' } }, ch, 1);
    const cl = 'mchub:giant_clam';
    descs.push(geo('mchub_sea_clam', clamModel(true), pal, { vb: 2 }), geo('mchub_sea_clam_shut', clamModel(false), pal, { vb: 2 }));
    block(cl, 'Ракушка с жемчугом', { states: { 'mchub:pearl': [true, false] }, traits: TRAIT }, {
      'minecraft:geometry': 'geometry.mchub_sea_clam', 'minecraft:material_instances': mat,
      'minecraft:collision_box': { origin: [-6, 0, -6], size: [12, 6, 12] }, 'minecraft:selection_box': { origin: [-6, 0, -6], size: [12, 12, 12] },
      'minecraft:light_emission': 4, 'minecraft:light_dampening': 0, 'minecraft:destructible_by_mining': { seconds_to_destroy: 1.2 },
      'minecraft:destructible_by_explosion': { explosion_resistance: 3 }, 'minecraft:liquid_detection': LIQ, 'minecraft:map_color': '#2a9db0'
    }, ROT.concat([{ condition: "!q.block_state('mchub:pearl')", components: { 'minecraft:geometry': 'geometry.mchub_sea_clam_shut', 'minecraft:light_emission': 0 } }]), 'nature', 'stone');
    bp['recipes/mchub_sea_clam.json'] = shapeless(cl + '_recipe', [['minecraft:bone_meal', 3], ['minecraft:kelp', 2]], cl, 1);
    rp['models/blocks/mchub_sea.geo.json'] = geoFile(descs);
    rp['textures/blocks/' + TEX + '.png'] = MC.canvasPNG(pal.cv); terrain[TEX] = { textures: 'textures/blocks/' + TEX };
    return { id: 'sea:blocks', bp, rp, terrain, blocks, lang };
  }

  // предметы: сачок, 30 рыб, жемчужина, зуб и меч акулы, маска и ласты
  function itemsPart() {
    const bp = {}, rp = {}, itex = {}, lang = [];
    const icon = (n, cv) => { rp['textures/items/' + n + '.png'] = MC.canvasPNG(cv); itex[n] = { textures: 'textures/items/' + n }; return n; };
    bp['items/mchub_sea_net.json'] = itemJSON('mchub:fish_net', 'Сачок', icon('mchub_sea_i_net', ICON.net()), 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:hand_equipped': true, 'minecraft:durability': { max_durability: 120 } });
    bp['recipes/mchub_sea_net.json'] = shaped('mchub:fish_net_recipe', [' SS', ' SS', '/  '], { S: { item: 'minecraft:string' }, '/': { item: 'minecraft:stick' } }, 'mchub:fish_net', 1);
    FISH.forEach(f => {
      const id = 'mchub:fish_' + f.k;
      bp['items/mchub_sea_fish_' + f.k + '.json'] = itemJSON(id, f.n, icon('mchub_sea_i_' + f.k, fishIcon(f)), 'items', { 'minecraft:max_stack_size': 16 });
      bp['recipes/mchub_sea_fish_' + f.k + '_cook.json'] = furnace(id + '_cook', id, 'minecraft:cooked_cod');
    });
    bp['items/mchub_sea_pearl.json'] = itemJSON('mchub:pearl', 'Жемчужина', icon('mchub_sea_i_pearl', ICON.pearl()), 'items', { 'minecraft:max_stack_size': 64 });
    bp['items/mchub_sea_tooth.json'] = itemJSON('mchub:shark_tooth', 'Зуб акулы', icon('mchub_sea_i_tooth', ICON.tooth()), 'items', { 'minecraft:max_stack_size': 64 });
    bp['items/mchub_sea_sword.json'] = itemJSON('mchub:shark_sword', 'Акулий меч', icon('mchub_sea_i_sword', ICON.sword()), 'equipment', {
      'minecraft:max_stack_size': 1, 'minecraft:hand_equipped': true, 'minecraft:damage': 7, 'minecraft:durability': { max_durability: 700 },
      'minecraft:enchantable': { slot: 'sword', value: 12 }, 'minecraft:repairable': { repair_items: [{ items: ['mchub:shark_tooth'], repair_amount: 'q.max_durability * 0.25' }] },
      'minecraft:digger': { use_efficiency: true, destroy_speeds: [{ block: 'minecraft:web', speed: 15 }, { block: 'minecraft:kelp', speed: 15 }] }, 'minecraft:tags': { tags: ['minecraft:is_sword'] }
    });
    bp['recipes/mchub_sea_sword.json'] = shaped('mchub:shark_sword_recipe', ['T', 'T', '/'], { T: { item: 'mchub:shark_tooth' }, '/': { item: 'minecraft:stick' } }, 'mchub:shark_sword', 1);
    const armor = (id, name, ic, slot, es, prot, dur, geom, vis, tex, rep, pat, key) => {
      bp['items/' + id.replace(':', '_') + '.json'] = itemJSON(id, name, ic, 'equipment', {
        'minecraft:max_stack_size': 1, 'minecraft:wearable': { slot, protection: prot }, 'minecraft:durability': { max_durability: dur, damage_chance: { min: 60, max: 100 } },
        'minecraft:enchantable': { slot: es, value: 10 }, 'minecraft:repairable': { repair_items: [{ items: [rep], repair_amount: 'q.max_durability * 0.25' }] }, 'minecraft:tags': { tags: ['minecraft:is_armor'] }
      });
      rp['textures/models/armor/' + tex + '.png'] = MC.canvasPNG(tex === 'mchub_sea_mask' ? maskTex() : finsTex());
      rp['attachables/' + id.replace(':', '_') + '.json'] = J({ format_version: '1.8.0', 'minecraft:attachable': { description: { identifier: id, materials: { default: 'armor', enchanted: 'armor_enchanted' }, textures: { default: 'textures/models/armor/' + tex, enchanted: 'textures/misc/enchanted_item_glint' }, geometry: { default: 'geometry.humanoid.armor.' + geom }, scripts: { parent_setup: 'variable.' + vis + '_layer_visible = 0.0;' }, render_controllers: ['controller.render.armor'] } } });
      bp['recipes/' + id.replace(':', '_') + '.json'] = shaped(id + '_recipe', pat, key, id, 1);
    };
    armor('mchub:scuba_mask', 'Маска аквалангиста', icon('mchub_sea_i_mask', ICON.mask()), 'slot.armor.head', 'armor_head', 2, 330, 'helmet', 'helmet', 'mchub_sea_mask', 'mchub:pearl', ['III', 'GPG'], { I: { item: 'minecraft:iron_ingot' }, G: { item: 'minecraft:glass' }, P: { item: 'mchub:pearl' } });
    armor('mchub:flippers', 'Ласты', icon('mchub_sea_i_fins', ICON.fins()), 'slot.armor.feet', 'armor_feet', 1, 260, 'boots', 'boot', 'mchub_sea_fins', 'minecraft:kelp', ['L L', 'K K'], { L: { item: 'minecraft:leather' }, K: { item: 'minecraft:kelp' } });
    return { id: 'sea:items', bp, rp, itex, lang };
  }

  // ---------- скрипт в игре ----------
  function SEA_SCRIPT() {
    const P = 'mchub:', PI = Math.PI, N = FISH.length;
    const GOLD = FISH.findIndex(f => f[0] === 'golden'), FLY = FISH.findIndex(f => f[0] === 'flying');
    const isW = b => !!b && (b.typeId === 'minecraft:water' || b.typeId === 'minecraft:flowing_water');
    const WEED = /kelp|seagrass|sea_pickle|bubble_column|_coral$|_coral_fan$|coral_wall_fan/;
    const wet = b => isW(b) || (!!b && WEED.test(b.typeId));
    const creative = p => { const g = safe(() => p.getGameMode()); if (g !== undefined && g !== null) return /creative/i.test(String(g)); return !!safe(() => p.matches({ gameMode: 'creative' }), false); };
    const drop = (d, l, id, n) => { let ok = false; while (n > 0) { const c = Math.min(64, n); try { d.spawnItem(new ItemStack(id, c), l); ok = true; } catch (e) { return ok; } n -= c; } return ok; };
    const give = (p, id, n) => { let it; try { it = new ItemStack(id, n || 1); } catch (e) { return false; } let left = it; try { left = p.getComponent('minecraft:inventory').container.addItem(it); } catch (e) { left = it; } if (left) drop(p.dimension, p.location, id, left.amount || n || 1); return true; };
    const eqOf = p => safe(() => p.getComponent('minecraft:equippable'));
    const slotId = (p, s) => { const e = eqOf(p), i = e && safe(() => e.getEquipment(s)); return (i && i.typeId) || ''; };
    const inWater = p => { if (safe(() => p.isInWater, false)) return true; const L = p.location; return isW(blockAt(p.dimension, L.x, L.y + 1.5, L.z)) || isW(blockAt(p.dimension, L.x, L.y + 0.3, L.z)); };
    const told = new Set();
    const tell = (p, k, t) => { if (told.has(p.id + k)) return; told.add(p.id + k); say(p, '§b[MC HUB]§r ' + t); };
    const keyOf = b => b.location.x + ',' + b.location.y + ',' + b.location.z;
    const mid = b => ({ x: b.location.x + 0.5, y: b.location.y + 0.5, z: b.location.z + 0.5 });
    const near = (d, type, l, r) => safe(() => d.getEntities({ type, location: l, maxDistance: r }), []);
    const ench = (it, n) => safe(() => { const e = it.getComponent('minecraft:enchantable'); const x = e && e.getEnchantment(n); return x ? x.level : 0; }, 0) || 0;
    function wear(p, n) {
      if (creative(p)) return;
      const eq = eqOf(p); if (!eq) return;
      const it = safe(() => eq.getEquipment('Mainhand')); if (!it || it.typeId.indexOf(P) !== 0) return;
      const du = safe(() => it.getComponent('minecraft:durability')); if (!du) return;
      const unb = ench(it, 'unbreaking'); let add = 0;
      for (let i = 0; i < n; i++) if (Math.random() < 1 / (unb + 1)) add++;
      if (!add) return;
      if (du.damage + add >= du.maxDurability) { safe(() => eq.setEquipment('Mainhand', undefined)); snd(p, 'random.break', 1); return; }
      try { du.damage = du.damage + add; eq.setEquipment('Mainhand', it); } catch (e) { }
    }
    function take(p, id) {
      if (creative(p)) return;
      try { const inv = p.getComponent('minecraft:inventory').container, slot = p.selectedSlotIndex !== undefined ? p.selectedSlotIndex : p.selectedSlot, s = inv.getItem(slot); if (!s || s.typeId !== id) return; if (s.amount > 1) { s.amount -= 1; inv.setItem(slot, s); } else inv.setItem(slot, undefined); } catch (e) { }
    }

    // ----- память мира: какие куски уже с рифами, где сундуки, когда вырастет жемчуг -----
    const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let SEED = 0, ready = false, dirty = false, CLAMS = {};
    const DONE = new Set(), WAIT = new Map(), CHESTS = new Set(), KEY = 'mchub_sea_';
    system.runTimeout(() => {
      let s = safe(() => world.getDynamicProperty(KEY + 'seed'));
      if (typeof s !== 'number') { s = Math.floor(Math.random() * 2147483647); safe(() => world.setDynamicProperty(KEY + 'seed', s)); }
      SEED = s | 0;
      for (let i = 0; i < 8; i++) { const t = safe(() => world.getDynamicProperty(KEY + i)); if (typeof t !== 'string' || !t) break; for (const c of t.split(';')) if (c) DONE.add(c); }
      const ch = safe(() => world.getDynamicProperty(KEY + 'chests')); if (typeof ch === 'string') for (const c of ch.split(';')) if (c) CHESTS.add(c);
      const cl = safe(() => world.getDynamicProperty(KEY + 'clams')); if (typeof cl === 'string' && cl) CLAMS = safe(() => JSON.parse(cl), {}) || {};
      ready = true;
    }, 40);
    const save = () => {
      if (!dirty) return; dirty = false;
      const all = [...DONE].slice(-3000).join(';');
      for (let i = 0; i < 8; i++) safe(() => world.setDynamicProperty(KEY + i, all.slice(i * 30000, (i + 1) * 30000)));
      safe(() => world.setDynamicProperty(KEY + 'chests', [...CHESTS].slice(-300).join(';')));
      const o = {}; for (const k of Object.keys(CLAMS).slice(-300)) o[k] = CLAMS[k]; CLAMS = o;
      safe(() => world.setDynamicProperty(KEY + 'clams', JSON.stringify(o)));
    };
    system.runInterval(save, 200);

    // ----- коралловые рифы: каждый кусок 16×16 в океане рядом с игроком один раз -----
    const seedOf = (cx, cz, n) => (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(n + 11, 83492791) ^ SEED) | 0;
    const CB = ['tube', 'brain', 'bubble', 'fire', 'horn'].map(k => 'minecraft:' + k + '_coral_block');
    const DIRS = ['north', 'south', 'east', 'west'];
    const OLDCB = { 'minecraft:tube_coral_block': 'blue', 'minecraft:brain_coral_block': 'pink', 'minecraft:bubble_coral_block': 'purple', 'minecraft:fire_coral_block': 'red', 'minecraft:horn_coral_block': 'yellow' };
    // дно под водой: первый твёрдый блок под водой (ищем сверху вниз)
    function floorAt(d, x, z, from) {
      let water = 0;
      for (let y = from; y > from - 48; y--) {
        const b = blockAt(d, x, y, z); if (!b) return null;
        if (wet(b)) { water++; continue; }
        if (isAir(b)) { if (water) return null; continue; }
        return water >= 3 ? { y, depth: water } : null;
      }
      return null;
    }
    function putIn(b, id, states) {
      if (!isW(b)) return false;
      try { if (states) b.setPermutation(BlockPermutation.resolve(id, states)); else b.setType(id); } catch (e) {
        const old = OLDCB[id]; if (!old) return false; // в старых версиях игры коралловые блоки — один блок с цветом
        try { b.setPermutation(BlockPermutation.resolve('minecraft:coral_block', { coral_color: old })); } catch (e2) { return false; }
      }
      if (id.indexOf(P) === 0) safe(() => b.setWaterlogged(true));
      return true;
    }
    function chestAt(d, x, z, r) {
      const g = floorAt(d, x, z, 64); if (!g || g.depth < 2) return;
      if (putIn(blockAt(d, x, g.y + 1, z), P + 'treasure_chest', { 'mchub:wild': true, 'minecraft:cardinal_direction': DIRS[Math.floor(r() * 4)] })) { CHESTS.add(x + ',' + (g.y + 1) + ',' + z); dirty = true; }
    }
    function reef(d, cx, cz) {
      const x0 = cx * 16, z0 = cz * 16;
      if (!blockAt(d, x0 + 8, 63, z0 + 8) || !blockAt(d, x0 + 8, 10, z0 + 8)) return false; // кусок ещё не загружен
      const r = rng(seedOf(cx, cz, 0)), mx = x0 + 3 + Math.floor(r() * 10), mz = z0 + 3 + Math.floor(r() * 10);
      const f = floorAt(d, mx, mz, 64); if (!f || f.depth < 5) return true; // тут не океан
      const at = (x, z) => floorAt(d, x, z, f.y + 10);
      if (r() < 0.55) {
        const nm = 3 + Math.floor(r() * 3);
        for (let i = 0; i < nm; i++) {
          const x = mx + Math.floor(r() * 9) - 4, z = mz + Math.floor(r() * 9) - 4, h = 1 + Math.floor(r() * 3), id = CB[Math.floor(r() * CB.length)], g = at(x, z);
          if (!g || g.depth < h + 3) continue;
          for (let k = 1; k <= h; k++) putIn(blockAt(d, x, g.y + k, z), id);
          for (const [a, c] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (r() < 0.5) { const g2 = at(x + a, z + c); if (g2 && g2.depth > 3) putIn(blockAt(d, x + a, g2.y + 1, z + c), id); }
        }
        const nc = 6 + Math.floor(r() * 6);
        for (let i = 0; i < nc; i++) {
          const x = mx + Math.floor(r() * 11) - 5, z = mz + Math.floor(r() * 11) - 5, g = at(x, z);
          if (g && g.depth >= 2) putIn(blockAt(d, x, g.y + 1, z), P + 'coral_' + CORALS[Math.floor(r() * CORALS.length)]);
        }
        if (r() < 0.45) { const x = mx + Math.floor(r() * 5) - 2, z = mz + Math.floor(r() * 5) - 2, g = at(x, z); if (g && g.depth >= 2) putIn(blockAt(d, x, g.y + 1, z), P + 'giant_clam', { 'minecraft:cardinal_direction': DIRS[Math.floor(r() * 4)] }); }
        if (r() < 0.2) chestAt(d, mx + Math.floor(r() * 7) - 3, mz + Math.floor(r() * 7) - 3, r);
      } else if (f.depth >= 8 && r() < 0.08) chestAt(d, mx, mz, r);
      return true;
    }
    system.runInterval(() => {
      if (!ready) return;
      let budget = 1;
      for (const p of players()) {
        const d = p.dimension; if (String(d.id).indexOf('overworld') < 0) continue;
        const pcx = Math.floor(p.location.x / 16), pcz = Math.floor(p.location.z / 16);
        for (let rad = 0; rad <= 3 && budget > 0; rad++) for (let a = -rad; a <= rad && budget > 0; a++) for (let c = -rad; c <= rad && budget > 0; c++) {
          if (Math.max(Math.abs(a), Math.abs(c)) !== rad) continue;
          const key = (pcx + a) + ',' + (pcz + c); if (DONE.has(key) || (WAIT.get(key) || 0) > T) continue;
          budget--;
          if (reef(d, pcx + a, pcz + c)) { DONE.add(key); dirty = true; } else WAIT.set(key, T + 100);
        }
      }
    }, 4);

    // ----- рыбы, медузы и акулы вокруг игрока в океане -----
    const WSUM = FISH.reduce((s, f) => s + f[3], 0);
    const pick = () => { let x = Math.random() * WSUM; for (let i = 0; i < N; i++) { x -= FISH[i][3]; if (x < 0) return i; } return 0; };
    const spawnFish = (d, l, v) => { const e = safe(() => d.spawnEntity(P + 'sea_fish', l)); if (e) safe(() => e.triggerEvent(P + 'v' + v)); return e; };
    const peaceful = () => /peaceful/i.test(String(safe(() => world.getDifficulty(), '')));
    function waterSpot(d, L, r0, r1) {
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * PI * 2, rr = r0 + Math.random() * (r1 - r0), x = L.x + Math.cos(a) * rr, z = L.z + Math.sin(a) * rr, y = Math.min(60, L.y + Math.random() * 8 - 4);
        if (isW(blockAt(d, x, y, z)) && isW(blockAt(d, x, y + 1, z)) && isW(blockAt(d, x, y - 1, z))) return { x, y, z };
      }
      return null;
    }
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location; if (String(d.id).indexOf('overworld') < 0) continue;
        if (!isW(blockAt(d, L.x, 61, L.z)) || !isW(blockAt(d, L.x, 57, L.z))) continue; // не в океане
        const fish = near(d, P + 'sea_fish', L, 40);
        for (const e of fish) if (Math.random() < 0.25 && safe(() => e.getComponent('minecraft:variant').value, -1) === FLY && safe(() => e.location.y, 0) > 56) { const a = Math.random() * PI * 2; safe(() => e.applyImpulse({ x: Math.cos(a) * 0.5, y: 0.75, z: Math.sin(a) * 0.5 })); }
        if (fish.length < 12) { const s = waterSpot(d, L, 10, 20); if (s) { const v = pick(), n = v === GOLD ? 1 : 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) spawnFish(d, { x: s.x + Math.random() - 0.5, y: s.y + Math.random() * 0.5, z: s.z + Math.random() - 0.5 }, v); } }
        if (Math.random() < 0.04 && !near(d, P + 'jellyfish', L, 40).length) { const s = waterSpot(d, L, 12, 22); if (s) for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) safe(() => d.spawnEntity(P + 'jellyfish', { x: s.x + Math.random() * 2 - 1, y: s.y, z: s.z + Math.random() * 2 - 1 })); }
        if (Math.random() < 0.015 && !peaceful() && !near(d, P + 'shark', L, 56).length) { const fl = floorAt(d, L.x, L.z, 64); if (fl && fl.depth >= 12) { const s = waterSpot(d, L, 18, 28); if (s) safe(() => d.spawnEntity(P + 'shark', s)); } }
      }
    }, 80);

    // ----- сачок и коллекция рыб -----
    const COL = 'mchub_sea_col';
    const colOf = p => { const s = safe(() => p.getDynamicProperty(COL)); return typeof s === 'string' && s.length === N ? s : '0'.repeat(N); };
    const WISH = [
      p => { give(p, 'minecraft:diamond', 3); return '3 алмаза'; },
      p => { give(p, 'minecraft:gold_ingot', 8); return '8 золотых слитков'; },
      p => { give(p, P + 'pearl', 5); return '5 жемчужин'; },
      p => { give(p, 'minecraft:heart_of_the_sea', 1); return 'сердце моря'; },
      p => { fx(p, 'regeneration', 2400, 1); fx(p, 'speed', 2400, 1); fx(p, 'luck', 2400, 1); fx(p, 'water_breathing', 2400, 0); return 'силу моря на 2 минуты'; }
    ];
    function catchFish(p, t) {
      const v = safe(() => t.getComponent('minecraft:variant').value, -1); if (!(v >= 0 && v < N)) return;
      const l = safe(() => t.location); safe(() => t.remove());
      const f = FISH[v]; give(p, P + 'fish_' + f[0], 1); snd(p, 'random.pop', 1.3); if (l) ptc(p.dimension, 'mchub:splash', l);
      wear(p, 1);
      let s = colOf(p); const first = s[v] !== '1';
      if (first) { s = s.slice(0, v) + '1' + s.slice(v + 1); safe(() => p.setDynamicProperty(COL, s)); }
      const n = s.split('').filter(c => c === '1').length;
      if (first) { say(p, '§b[MC HUB]§r Новая рыба: §e' + f[1] + '§r! ' + f[2] + ' §7Коллекция: ' + n + ' из ' + N + '.'); snd(p, 'random.levelup', 1.5); }
      else bar(p, '§bПоймана: ' + f[1] + ' §7(коллекция ' + n + ' из ' + N + ')');
      if (v === GOLD) say(p, '§6Золотая рыбка исполнила желание: ' + WISH[Math.floor(Math.random() * WISH.length)](p) + '!');
      if (first && n === N) {
        give(p, 'minecraft:trident', 1); give(p, 'minecraft:heart_of_the_sea', 1); give(p, 'minecraft:diamond', 5);
        safe(() => p.onScreenDisplay.setTitle('§6Все ' + N + ' рыб!', { subtitle: 'Ты — мастер подводного мира', fadeInDuration: 10, stayDuration: 70, fadeOutDuration: 20 }));
        say(p, '§6[MC HUB] Ты собрал всех ' + N + ' рыб! Подарок: трезубец, сердце моря и 5 алмазов.');
      }
    }
    // ----- подводная лодка -----
    const HITS = new Map();
    function hitSub(p, s) {
      const rd = safe(() => s.getComponent('minecraft:rideable').getRiders(), []); if (rd.some(e => e.id === p.id)) return;
      const h = HITS.get(s.id), n = h && T - h.t < 40 ? h.n + 1 : 1; HITS.set(s.id, { n, t: T });
      if (n < 3) { bar(p, '§eУдарь лодку ' + (n === 1 ? 'ещё 2 раза' : 'ещё раз') + ', чтобы забрать её'); snd(p, 'random.anvil_land', 1.6); return; }
      HITS.delete(s.id);
      if (!creative(p)) drop(s.dimension, s.location, P + 'submarine_spawn_egg', 1);
      safe(() => s.remove()); snd(p, 'random.break', 1);
    }
    function sonar(r, s) {
      const L = s.location; let best = null, bd = 1e12;
      for (const k of CHESTS) { const q = k.split(',').map(Number), dd = (q[0] - L.x) ** 2 + (q[1] - L.y) ** 2 + (q[2] - L.z) ** 2; if (dd < bd) { bd = dd; best = q; } }
      if (!best || bd > 160 * 160) { bar(r, '§bСонар: §7сокровищ рядом нет — плыви дальше'); return; }
      const dx = best[0] + 0.5 - L.x, dz = best[2] + 0.5 - L.z, dy = best[1] - L.y, dist = Math.round(Math.sqrt(bd));
      const yaw = safe(() => r.getRotation().y, 0), want = Math.atan2(-dx, dz) * 180 / PI, rel = ((want - yaw) % 360 + 540) % 360 - 180;
      const side = dist < 3 ? 'прямо тут' : Math.abs(rel) < 30 ? 'прямо' : Math.abs(rel) > 150 ? 'сзади' : rel > 0 ? 'справа' : 'слева';
      bar(r, '§bСонар: §6сундук с сокровищами §f' + dist + ' бл. — ' + side + (dy < -3 ? ', ниже' : dy > 3 ? ', выше' : ''));
    }
    function drive(s) {
      const r = safe(() => s.getComponent('minecraft:rideable').getRiders(), [])[0]; if (!r) return;
      const d = s.dimension, L = s.location;
      if (T % 20 === 0) { fx(r, 'water_breathing', 60, 0); fx(r, 'night_vision', 400, 0); fx(r, 'conduit_power', 60, 0); tell(r, 'sub', 'Подводная лодка: плыви кнопками, как на лошади. Посмотри вниз — нырнёшь, вверх — всплывёшь. Внизу экрана сонар показывает, где сундук с сокровищами. Выйти — присесть. Забрать лодку — ударить её 3 раза.'); }
      if (T % 30 === 0) sonar(r, s);
      if (!isW(blockAt(d, L.x, L.y + 0.7, L.z))) return;
      const v = safe(() => s.getVelocity(), { x: 0, y: 0, z: 0 }), pitch = safe(() => r.getRotation().x, 0);
      let ty = Math.abs(pitch) > 18 ? -Math.sin(pitch * PI / 180) * 0.16 : 0;
      if (ty > 0 && !isW(blockAt(d, L.x, L.y + 1.5, L.z))) ty = 0; // выше поверхности не всплывает
      let ix = 0, iz = 0;
      if (Math.abs(pitch) > 18 && Math.hypot(v.x, v.z) < 0.1) { const dir = safe(() => r.getViewDirection(), null); if (dir) { ix = dir.x * 0.04; iz = dir.z * 0.04; } }
      safe(() => s.applyImpulse({ x: ix, y: ty - v.y, z: iz }));
      if (T % 6 === 0) { const vd = safe(() => s.getViewDirection(), { x: 0, z: 0 }); ptc(d, 'mchub:splash', { x: L.x - vd.x * 1.8, y: L.y + 0.55, z: L.z - vd.z * 1.8 }); }
    }
    system.runInterval(() => {
      const seen = new Set();
      for (const p of players()) for (const s of near(p.dimension, P + 'submarine', p.location, 64)) { if (seen.has(s.id)) continue; seen.add(s.id); drive(s); }
    }, 1);

    // ----- удары: сачок, акулий меч, лодка -----
    try {
      world.afterEvents.entityHitEntity.subscribe(ev => {
        const p = ev.damagingEntity, t = ev.hitEntity; if (!p || p.typeId !== 'minecraft:player' || !t) return;
        const it = held(p), id = (it && it.typeId) || '', tt = safe(() => t.typeId, '');
        if (tt === P + 'submarine') { hitSub(p, t); return; }
        if (id === P + 'fish_net') {
          if (tt === P + 'sea_fish') catchFish(p, t);
          else if (tt === P + 'jellyfish') { fx(p, 'poison', 60, 0); bar(p, '§cМедузу сачком не поймать — она жжётся!'); }
          else bar(p, '§eСачком ловят рыбок: подплыви к рыбке и ударь её сачком');
          return;
        }
        if (id === P + 'shark_sword') {
          if (inWater(p)) { safe(() => t.applyDamage(4, { cause: 'entityAttack', damagingEntity: p })); const l = safe(() => t.location); if (l) ptc(t.dimension, 'mchub:splash', { x: l.x, y: l.y + 0.8, z: l.z }); }
          wear(p, 1);
        }
      });
    } catch (e) { }

    // ----- отпустить рыбку, жемчужина -----
    const FIDX = {}; FISH.forEach((f, i) => { FIDX[P + 'fish_' + f[0]] = i; });
    try {
      world.afterEvents.itemUse.subscribe(ev => {
        const p = ev.source, it = ev.itemStack; if (!p || !it) return; const id = it.typeId;
        if (FIDX[id] !== undefined) {
          const v = FIDX[id], L = p.location, d = p.dimension, dir = safe(() => p.getViewDirection(), { x: 0, y: 0, z: 0 });
          let at = { x: L.x + dir.x * 1.5, y: L.y + 1.3 + dir.y * 1.5, z: L.z + dir.z * 1.5 };
          if (!isW(blockAt(d, at.x, at.y, at.z))) at = inWater(p) ? { x: L.x, y: L.y + 0.8, z: L.z } : null;
          if (!at) { bar(p, '§eОтпусти рыбку в воде — или пожарь её в печи'); return; }
          if (spawnFish(d, at, v)) { take(p, id); bar(p, '§bРыбка «' + FISH[v][1] + '» уплыла!'); ptc(d, 'mchub:splash', at); }
        } else if (id === P + 'pearl') {
          fx(p, 'water_breathing', 1200, 0); take(p, id); snd(p, 'random.orb', 1.4);
          ptc(p.dimension, 'mchub:sparkle', { x: p.location.x, y: p.location.y + 1.2, z: p.location.z }); bar(p, '§bЖемчужина: минуту дышишь под водой');
        }
      });
    } catch (e) { }

    // ----- сундук с сокровищами и ракушка с жемчугом -----
    const LOOT = [['minecraft:gold_ingot', 2, 6, 1], ['minecraft:gold_nugget', 4, 12, 1], ['minecraft:emerald', 1, 4, 0.8], ['minecraft:diamond', 1, 3, 0.5], [P + 'pearl', 1, 3, 0.9], ['minecraft:iron_ingot', 2, 5, 0.6], ['minecraft:nautilus_shell', 1, 1, 0.35], ['minecraft:heart_of_the_sea', 1, 1, 0.12], ['minecraft:trident', 1, 1, 0.05], ['minecraft:experience_bottle', 2, 5, 0.6], [P + 'ruby', 1, 2, 0.25], [P + 'sapphire', 1, 2, 0.25], [P + 'amethyst', 1, 2, 0.25]];
    function treasure(d, l, p) {
      for (const [id, a, b, ch] of LOOT) if (Math.random() < ch) drop(d, l, id, a + Math.floor(Math.random() * (b - a + 1)));
      ptc(d, 'mchub:sparkle', l); if (p) { snd(p, 'random.levelup', 1.2); bar(p, '§6Сокровища! Золото, драгоценности и жемчуг — забирай!'); }
    }
    function chestUse(p, b) {
      const pm = b.permutation, open = !!safe(() => pm.getState('mchub:open'), false), wild = !!safe(() => pm.getState('mchub:wild'), false);
      if (open) { safe(() => b.setPermutation(pm.withState('mchub:open', false))); snd(p, 'random.chestclosed', 1); return; }
      let np = pm.withState('mchub:open', true);
      if (wild || creative(p)) { if (wild) np = np.withState('mchub:wild', false); const c = mid(b); treasure(b.dimension, { x: c.x, y: c.y + 0.6, z: c.z }, p); if (CHESTS.delete(keyOf(b))) dirty = true; }
      else bar(p, '§eСундук пустой. Сокровища лежат в других сундуках на дне моря — ищи их сонаром подводной лодки!');
      safe(() => b.setPermutation(np)); snd(p, 'random.chestopen', 1);
    }
    function clamUse(p, b) {
      const pm = b.permutation, has = !!safe(() => pm.getState('mchub:pearl'), true), k = keyOf(b), now = safe(() => world.getAbsoluteTime(), T);
      if (has) {
        safe(() => b.setPermutation(pm.withState('mchub:pearl', false)));
        const c = mid(b); drop(b.dimension, { x: c.x, y: c.y + 0.4, z: c.z }, P + 'pearl', 1); snd(p, 'random.pop', 0.8); ptc(b.dimension, 'mchub:sparkle', c);
        CLAMS[k] = now + 6000 + Math.floor(Math.random() * 6000); dirty = true;
        tell(p, 'clam', 'Жемчужина! В этой ракушке вырастет новая через 5–10 минут. Из жемчуга делают маску аквалангиста, а если нажать жемчужиной — минуту дышишь под водой.');
      } else {
        const t = CLAMS[k];
        if (t === undefined || now >= t) { safe(() => b.setPermutation(pm.withState('mchub:pearl', true))); delete CLAMS[k]; dirty = true; bar(p, '§bЖемчуг вырос — нажми ещё раз!'); }
        else bar(p, '§eЖемчуг ещё растёт: примерно ' + Math.max(1, Math.ceil((t - now) / 1200)) + ' мин.');
      }
    }
    const LAST = new Map();
    try {
      world.afterEvents.playerInteractWithBlock.subscribe(ev => {
        const p = ev.player, b = ev.block; if (!p || !b) return;
        const id = safe(() => b.typeId, ''); if (id !== P + 'treasure_chest' && id !== P + 'giant_clam') return;
        const k = keyOf(b), last = LAST.get(p.id);
        if (last && last.k === k && T - last.t < 8) { last.t = T; return; } // долгое нажатие не щёлкает крышкой
        LAST.set(p.id, { k, t: T });
        if (id === P + 'treasure_chest') chestUse(p, b); else clamUse(p, b);
      });
    } catch (e) { }
    try {
      world.afterEvents.playerBreakBlock.subscribe(ev => {
        const p = ev.player, b = ev.block, pm = ev.brokenBlockPermutation, id = safe(() => pm.type.id, '');
        if (id === P + 'treasure_chest') {
          if (CHESTS.delete(keyOf(b))) dirty = true;
          if (safe(() => pm.getState('mchub:wild'), false) && !safe(() => pm.getState('mchub:open'), false) && !creative(p)) treasure(b.dimension, mid(b), p);
        } else if (id === P + 'giant_clam' && CLAMS[keyOf(b)] !== undefined) { delete CLAMS[keyOf(b)]; dirty = true; }
      });
    } catch (e) { }
    // жемчуг дорастает сам
    system.runInterval(() => {
      if (!ready) return;
      const now = safe(() => world.getAbsoluteTime(), T), d = safe(() => world.getDimension('overworld')); if (!d) return;
      for (const k in CLAMS) {
        if (CLAMS[k] > now) continue;
        const q = k.split(',').map(Number), b = blockAt(d, q[0], q[1], q[2]); if (!b) continue;
        if (b.typeId === P + 'giant_clam') safe(() => b.setPermutation(b.permutation.withState('mchub:pearl', true)));
        delete CLAMS[k]; dirty = true;
      }
    }, 200);

    // ----- силы кораллов, маска, ласты -----
    const CFX = { pink: [['regeneration', 60, 0]], orange: [['water_breathing', 200, 0]], purple: [['night_vision', 400, 0]], cyan: [['dolphins_grace', 60, 0]] };
    const CMSG = { pink: 'Розовый коралл лечит, когда ты рядом с ним под водой.', orange: 'Оранжевый коралл даёт воздух — рядом с ним не утонешь.', purple: 'Фиолетовый коралл: рядом с ним в воде всё видно.', cyan: 'Бирюзовый коралл: рядом с ним плаваешь быстро, как дельфин.' };
    system.runInterval(() => {
      for (const p of players()) {
        if (!inWater(p)) continue;
        const d = p.dimension, L = p.location, seen = {};
        for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) for (let y = -2; y <= 2; y++) { const b = blockAt(d, L.x + a, L.y + y, L.z + c), id = b && b.typeId; if (id && id.indexOf(P + 'coral_') === 0) seen[id.slice(P.length + 6)] = 1; }
        for (const k in seen) { for (const e of CFX[k] || []) fx(p, e[0], e[1], e[2]); tell(p, 'c' + k, CMSG[k]); }
        if (slotId(p, 'Head') === P + 'scuba_mask') { fx(p, 'water_breathing', 60, 0); fx(p, 'night_vision', 400, 0); tell(p, 'mask', 'Маска аквалангиста: под водой дышишь и всё хорошо видно.'); }
        if (slotId(p, 'Feet') === P + 'flippers') { fx(p, 'dolphins_grace', 60, 0); tell(p, 'fins', 'Ласты: в воде плаваешь быстро, как дельфин.'); }
      }
    }, 20);
    // медузы жалят
    const STING = new Map();
    system.runInterval(() => {
      for (const p of players()) {
        if (!inWater(p)) continue; const L = p.location;
        if ((STING.get(p.id) || -99) + 40 > T) continue;
        if (near(p.dimension, P + 'jellyfish', { x: L.x, y: L.y + 0.9, z: L.z }, 1.4).length) { STING.set(p.id, T); fx(p, 'poison', 60, 0); bar(p, '§cАй! Медуза ужалила'); }
      }
    }, 10);
  }
  const engine = () => ({ id: 'sea:engine', script: 'const FISH = ' + JSON.stringify(FISH.map(f => [f.k, f.n, f.fact, f.w || 10])) + ';\nconst CORALS = ' + JSON.stringify(Object.keys(CORAL)) + ';\n' + body(SEA_SCRIPT), particles: ['mchub:sparkle', 'mchub:splash'] });

  const HELLO = 'Подводный мир: в океане вокруг тебя появляются коралловые рифы, 30 видов рыб, медузы, акулы и сундуки с сокровищами. Лови рыб сачком — собери все 30! Всё есть в творческом инвентаре, поиск: «Сачок», «Коралл», «Подводная лодка».';
  const HOW = 'Где найти: плыви в океан — вокруг тебя сами появляются коралловые рифы, стаи рыб, медузы, а на глубине — акулы. Это работает и в новом мире, и в старом. ' +
    'Рыбы: 30 видов — от рыбы-клоуна до рыбы-луны и золотой рыбки. Сделай сачок (4 нитки и палка) и ударь им рыбку — она попадёт в инвентарь и в коллекцию. За каждую новую рыбу — интересный факт о ней, за всех 30 — трезубец, сердце моря и алмазы. Золотая рыбка очень редкая и исполняет желание. Рыбку можно отпустить в воду (нажми ею в воде) или пожарить в печи. ' +
    'Кораллы: 4 цвета, светятся. Рядом с ними под водой розовый лечит, оранжевый даёт воздух, фиолетовый даёт видеть в темноте, бирюзовый — быстро плавать. Крафт: 2 ламинарии + краситель. ' +
    'Сундуки с сокровищами лежат на дне — открой (нажми) и забирай золото, изумруды, алмазы и жемчуг. Ракушка с жемчугом даёт жемчужину, новая вырастает через 5–10 минут. Жемчужина: нажми — минуту дышишь под водой. ' +
    'Подводная лодка: крафт — 7 железа, стекло и редстоун (стекло сверху посередине, редстоун в центре). Поставь в воду и садись. Плыви кнопками, смотри вниз — ныряешь, вверх — всплываешь. Внутри дышишь и всё видно, а сонар внизу экрана показывает, где ближайший сундук с сокровищами. Забрать лодку — ударить её 3 раза. ' +
    'Маска аквалангиста (3 железа, 2 стекла, жемчужина): под водой дышишь и видишь. Ласты (2 кожи, 2 ламинарии): плаваешь быстро, как дельфин. Акулий меч (2 зуба акулы и палка): под водой бьёт сильнее. Осторожно: медузы жалят, а акулы нападают на тех, кто в воде. ' +
    'В творческом режиме: маска — в группе «Шлемы», ласты — в группе «Ботинки», акулий меч — в группе «Мечи» (вкладка «Снаряжение», нажми «+», они сразу после незеритовых), рыбы и предметы — «Снаряжение» и «Предметы», кораллы и ракушка — «Природа», яйца лодки, рыбки, акулы и медузы — «Природа» в конце (или поиск «Подводная лодка», «Сачок», «Коралл»).';
  AD.ext = AD.ext || {};
  const INFO = {
    'mchub:fish_net': 'Сачок: ударь им рыбку в воде — она попадёт в инвентарь и в твою коллекцию (всего 30 видов).',
    'mchub:pearl': 'Жемчужина из ракушки. Нажми — минуту дышишь под водой.',
    'mchub:shark_tooth': 'Зуб акулы. Из 2 зубов и палки делается акулий меч.',
    'mchub:shark_sword': 'Акулий меч: под водой бьёт намного сильнее.',
    'mchub:scuba_mask': 'Маска аквалангиста: под водой дышишь и хорошо видишь.',
    'mchub:flippers': 'Ласты: под водой плаваешь быстро, как дельфин.',
    'mchub:treasure_chest': 'Сундук с сокровищами. На дне моря в нём золото, изумруды, алмазы и жемчуг — нажми, чтобы открыть.',
    'mchub:giant_clam': 'Ракушка: нажми — получишь жемчужину. Через 5–10 минут вырастет новая.',
    'mchub:sea_fish_spawn_egg': 'Выпускает случайную рыбку из 30 видов.',
    'mchub:shark_spawn_egg': 'Акула: нападает на тех, кто в воде. Из неё выпадают зубы.',
    'mchub:jellyfish_spawn_egg': 'Медуза светится и жалится — не подплывай близко!',
    'mchub:submarine_spawn_egg': 'Подводная лодка: садись и смотри вниз — ныряет, вверх — всплывает. Сонар ищет сундуки. Ударь 3 раза, чтобы забрать.'
  };
  for (const k in CORAL) INFO['mchub:coral_' + k] = CORAL[k].name + ' светится и стоит прямо в воде. Рядом с ним под водой: ' + ({ pink: 'лечение', orange: 'воздух', purple: 'ночное зрение', cyan: 'быстрое плавание' })[k] + '.';
  for (const f of FISH) INFO['mchub:fish_' + f.k] = f.fact + ' Отпусти в воду (нажми, стоя в воде) или пожарь в печи.';
  AD.ext['m-ocean'] = { parts: () => [engine(), mobsPart(), blocksPart(), itemsPart()].map(p => Object.assign(p, { hello: HELLO })), how: HOW, info: INFO };
  SEA.hello = HELLO;
})();
