'use strict';
// Мод «Робот Роби: друг или враг». Роби вылупляется из яйца и сразу становится твоим помощником: ходит за тобой,
// защищает от монстров, даёт еду, ищет алмазы, строит дом, лечит и танцует. С ним можно говорить: кнопка «Поговорить»
// (смотришь на Роби) или «Рация» — открывается окошко, нажимаешь микрофон на клавиатуре телефона и говоришь.
// Роби отвечает настоящим голосом (66 фраз, tools/robi/make_voice.py). Через 6 минут дружбы у него сбой (мигает, заикается),
// через 7 — злой режим: красные глаза, вырастает в полтора раза, гонится и «ест» (держит во рту, пока не вырвешься
// тремя приседаниями). Снова добрым его делает «Пульт перезагрузки». В приложении — разговор с Роби с настоящей кнопкой
// «зажми и говори» (распознавание речи браузера или Android).
(function () {
  const AD = MC.addons, DECO = MC.deco, R = MC.r3d, RB = MC.robi = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const P = 'mchub:', ID = P + 'robi', KEY = 'mchub_robi';
  const r2 = v => Math.round(v * 100) / 100;

  // ---------- цвета: добрый (белый пластик, голубой) и злой (тёмная сталь, красный) ----------
  // у каждой роли свой цвет в обоих наборах — тогда злая текстура ложится на те же места атласа
  const PAL = {
    g: { shell: '#eef2f6', shell2: '#c6d0db', joint: '#4a5562', trim: '#2fa8ff', trim2: '#1d6fd1', sole: '#2a3038', light: '#7cf6ff', ant: '#ffd23a', mouth: '#5a2630', teeth: '#dfe3e8', btnA: '#ff5a5a', btnB: '#5ad87a', ear: '#9fe4ff' },
    e: { shell: '#3b4049', shell2: '#2a2e36', joint: '#17191e', trim: '#d42a2a', trim2: '#7e1010', sole: '#0f1114', light: '#ff3b2f', ant: '#ff1a1a', mouth: '#2a0404', teeth: '#efe6cf', btnA: '#ffae00', btnB: '#ff4a00', ear: '#ff6a5a' }
  };

  // ---------- текстуры: экран-лицо и панель на груди ----------
  const px16 = (bg, fn) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 16, 16); fn((a, b, col, w, h) => { x.fillStyle = col; x.fillRect(a, b, w || 1, h || 1); }); return c; };
  const TEX = {
    // добрый: большие голубые глаза с бликом, улыбка, розовые щёчки (экран вытянут по ширине — глаза рисуем высокими)
    robi_face_g: () => px16('#0b1a2c', p => {
      for (let y = 0; y < 16; y += 2) p(0, y, 'rgba(255,255,255,.035)', 16, 1);
      for (const ex of [3, 9]) { p(ex + 1, 2, '#5cf0ff', 2, 1); p(ex, 3, '#5cf0ff', 4, 6); p(ex + 1, 9, '#5cf0ff', 2, 1); p(ex + 1, 3, '#ffffff', 1, 2); p(ex, 4, '#bffaff', 1, 1); p(ex + 2, 7, '#2fc8ff', 2, 2); }
      p(4, 12, '#5cf0ff'); p(5, 13, '#5cf0ff', 6, 1); p(11, 12, '#5cf0ff');
      p(1, 11, 'rgba(255,120,170,.75)', 2, 1); p(13, 11, 'rgba(255,120,170,.75)', 2, 1);
    }),
    // злой: красные злые глаза-щёлки, нахмуренные брови, помехи на экране
    robi_face_e: () => px16('#160404', p => {
      for (let y = 0; y < 16; y += 2) p(0, y, 'rgba(255,40,40,.06)', 16, 1);
      const EY = ['X....', 'XXX..', 'XXXXX', 'XXXXX', 'XXXXX', '.XXX.'];
      for (const [ex, fl] of [[2, false], [9, true]]) {
        EY.forEach((row, j) => { for (let i = 0; i < 5; i++) if ((fl ? row[4 - i] : row[i]) === 'X') p(ex + i, 4 + j, '#ff2a1a'); });
        p(ex + 2, 6, '#3a0000', 1, 3); p(ex + (fl ? 3 : 1), 6, '#ffb0a0');
      }
      for (const [x, y] of [[1, 2], [2, 2], [3, 3], [4, 3], [5, 4], [6, 4]]) { p(x, y, '#ff6a50'); p(15 - x, y, '#ff6a50'); }
      p(0, 12, 'rgba(255,60,40,.5)', 5, 1); p(9, 13, 'rgba(255,60,40,.45)', 7, 1); p(3, 14, 'rgba(255,60,40,.3)', 4, 1);
    }),
    robi_chest_g: () => px16('#c6d0db', p => {
      p(1, 1, '#4a5562', 14, 14); p(2, 2, '#16263a', 12, 12);
      for (const [x, y, w, h] of [[6, 4, 4, 1], [5, 5, 6, 1], [4, 6, 8, 3], [5, 9, 6, 1], [6, 10, 4, 1]]) p(x, y, '#2fa8ff', w, h);
      p(6, 6, '#7cf6ff', 4, 3); p(7, 5, '#7cf6ff', 2, 1); p(7, 6, '#ffffff', 1, 1);
      p(3, 12, '#ff5a5a', 2, 1); p(7, 12, '#ffd23a', 2, 1); p(11, 12, '#5ad87a', 2, 1);
    }),
    robi_chest_e: () => px16('#2a2e36', p => {
      p(1, 1, '#17191e', 14, 14); p(2, 2, '#1a0505', 12, 12);
      for (const [x, y, w, h] of [[6, 4, 4, 1], [5, 5, 6, 1], [4, 6, 8, 3], [5, 9, 6, 1], [6, 10, 4, 1]]) p(x, y, '#d42a2a', w, h);
      p(6, 6, '#ff3b2f', 4, 3); p(7, 5, '#ff8a6a', 2, 1); p(8, 6, '#2a0404', 1, 3); p(7, 8, '#2a0404', 1, 2);
      p(3, 12, '#ff1a1a', 2, 1); p(7, 12, '#ff1a1a', 2, 1); p(11, 12, '#ff1a1a', 2, 1);
    })
  };
  RB.TEX = TEX;
  for (const k in TEX) MC.tex.put(k, TEX[k]());

  // ---------- модель (бруски в блоках, перед к +z, у каждого бруска своя кость) ----------
  // кости: root → ноги; body → руки, голова; голова → челюсть (открывается, когда ест) и антенна
  const BONES = { root: [null, 0, 0, 0], legL: ['root', 0.13, 0.62, 0], legR: ['root', -0.13, 0.62, 0], body: ['root', 0, 0.66, 0], armL: ['body', 0.36, 1.12, 0], armR: ['body', -0.36, 1.12, 0], head: ['body', 0, 1.28, 0], jaw: ['head', 0, 1.40, -0.2], antenna: ['head', 0, 1.82, 0] };
  RB.BONES = BONES;
  function model(k) {
    const c = PAL[k], L = [], M = col => 'c:' + col;
    const add = (bone, x, y, z, w, h, d, mat, o) => L.push(B(x, y, z, w, h, d, mat, Object.assign({ bone }, o || {})));
    const sym = (bone, cx, y, z, w, h, d, mat, o) => add(bone, cx - w / 2, y, z, w, h, d, mat, o);
    for (const s of [1, -1]) {
      const bn = s > 0 ? 'legL' : 'legR', cx = s * 0.13;
      sym(bn, cx, 0, -0.12, 0.22, 0.08, 0.32, M(c.sole));          // подошва
      sym(bn, cx, 0.08, -0.1, 0.2, 0.06, 0.26, M(c.shell2));       // ботинок
      sym(bn, cx, 0.03, 0.16, 0.18, 0.09, 0.04, M(c.trim2));       // носок
      sym(bn, cx, 0.14, -0.09, 0.19, 0.28, 0.19, M(c.shell));      // голень
      sym(bn, cx, 0.36, 0.07, 0.14, 0.1, 0.06, M(c.trim));         // наколенник
      sym(bn, cx, 0.22, 0.1, 0.12, 0.03, 0.012, M(c.trim));        // полоска
      sym(bn, cx, 0.42, -0.065, 0.13, 0.2, 0.13, M(c.joint));      // бедро-шарнир
    }
    // корпус
    sym('body', 0, 0.58, -0.14, 0.4, 0.14, 0.28, M(c.shell2));     // таз
    sym('body', 0, 0.7, -0.16, 0.44, 0.08, 0.32, M(c.joint));      // пояс-шарнир
    sym('body', 0, 0.78, -0.17, 0.56, 0.4, 0.34, M(c.shell));      // туловище
    sym('body', 0, 0.8, 0.17, 0.48, 0.36, 0.03, M(c.shell));       // грудь (скругление)
    add('body', -0.13, 0.9, 0.2, 0.26, 0.18, 0.015, { pz: 'robi_chest_' + k, side: c.trim2 }); // панель: сердце-ядро и лампочки
    sym('body', 0, 0.8, -0.2, 0.48, 0.36, 0.03, M(c.shell2));      // спина
    sym('body', 0, 0.84, -0.27, 0.3, 0.26, 0.07, M(c.joint));      // батарея на спине
    sym('body', 0, 0.9, -0.275, 0.24, 0.03, 0.01, M(c.trim));
    sym('body', 0, 0.98, -0.275, 0.24, 0.03, 0.01, M(c.light));
    for (const s of [1, -1]) sym('body', s * 0.29, 0.8, -0.15, 0.02, 0.36, 0.3, M(c.shell2)); // бока
    sym('body', 0, 1.18, -0.15, 0.48, 0.03, 0.3, M(c.shell2));     // плечи сверху
    sym('body', 0, 1.2, -0.1, 0.28, 0.04, 0.2, M(c.joint));        // воротник
    sym('body', 0, 1.22, -0.07, 0.14, 0.1, 0.14, M(c.joint));      // шея
    for (const s of [1, -1]) { sym('body', s * 0.36, 1.1, -0.11, 0.15, 0.12, 0.22, M(c.trim)); sym('body', s * 0.36, 1.13, -0.115, 0.12, 0.1, 0.23, M(c.trim2)); } // наплечники
    sym('body', 0.15, 0.82, 0.2, 0.05, 0.05, 0.012, M(c.btnA)); sym('body', 0.15, 0.89, 0.2, 0.05, 0.05, 0.012, M(c.btnB)); // кнопки
    // руки
    for (const s of [1, -1]) {
      const bn = s > 0 ? 'armL' : 'armR', cx = s * 0.36;
      sym(bn, cx, 1.02, -0.06, 0.12, 0.12, 0.12, M(c.joint));      // плечевой шарнир
      sym(bn, cx, 0.84, -0.065, 0.13, 0.2, 0.13, M(c.shell));      // плечо
      sym(bn, cx, 0.78, -0.055, 0.11, 0.08, 0.11, M(c.joint));     // локоть
      sym(bn, cx, 0.58, -0.08, 0.16, 0.22, 0.16, M(c.shell));      // предплечье-перчатка
      sym(bn, cx, 0.72, -0.085, 0.17, 0.03, 0.17, M(c.trim));      // полоска
      sym(bn, cx, 0.54, -0.05, 0.1, 0.05, 0.1, M(c.joint));        // запястье
      sym(bn, cx, 0.45, -0.07, 0.13, 0.1, 0.14, M(c.shell2));      // ладонь
      add(bn, cx - 0.055, 0.37, 0.025, 0.035, 0.09, 0.04, M(c.trim2)); // пальцы-клешни
      add(bn, cx + 0.02, 0.37, 0.025, 0.035, 0.09, 0.04, M(c.trim2));
      add(bn, cx - 0.018, 0.37, -0.065, 0.035, 0.09, 0.04, M(c.trim2));
    }
    // голова: «череп» с экраном-лицом, уши-фонарики, зубы прячутся, пока челюсть закрыта
    add('head', -0.31, 1.40, -0.24, 0.62, 0.38, 0.48, { side: c.shell, top: c.shell, bottom: c.mouth });
    sym('head', 0, 1.78, -0.2, 0.54, 0.04, 0.4, M(c.shell2));
    add('head', -0.25, 1.47, 0.24, 0.5, 0.27, 0.015, { pz: 'robi_face_' + k, side: c.joint }); // экран
    sym('head', 0, 1.74, 0.22, 0.58, 0.03, 0.05, M(c.trim));       // козырёк над экраном
    for (const s of [1, -1]) { sym('head', s * 0.33, 1.5, -0.09, 0.04, 0.18, 0.18, M(c.trim)); sym('head', s * 0.358, 1.54, -0.05, 0.015, 0.1, 0.1, M(c.ear), { emissive: true }); }
    sym('head', 0, 1.52, -0.255, 0.3, 0.18, 0.015, M(c.joint));   // решётка на затылке
    for (let i = 0; i < 5; i++) add('head', -0.2 + i * 0.085, 1.34, 0.11, 0.05, 0.06, 0.08, M(c.teeth), { teeth: 1 }); // верхние зубы
    // челюсть
    add('jaw', -0.29, 1.27, -0.22, 0.58, 0.13, 0.45, { side: c.shell2, top: c.mouth, bottom: c.shell2 });
    sym('jaw', 0, 1.29, 0.23, 0.4, 0.04, 0.015, M(c.trim));
    for (let i = 0; i < 5; i++) add('jaw', -0.17 + i * 0.085, 1.40, 0.12, 0.05, 0.06, 0.08, M(c.teeth), { teeth: 1 }); // нижние зубы
    // антенна
    sym('antenna', 0, 1.82, -0.018, 0.036, 0.18, 0.036, M(c.joint));
    sym('antenna', 0, 2.0, -0.05, 0.1, 0.1, 0.1, M(c.ant), { emissive: true });
    return L;
  }
  RB.model = model;

  // поза для картинок в приложении — те же углы, что у анимации в игре (градусы, как в Bedrock)
  function posed(list, pose) {
    const mats = {};
    const mOf = bn => {
      if (mats[bn]) return mats[bn];
      const [par, x, y, z] = BONES[bn] || BONES.root, a = (pose[bn] || [0, 0, 0]).map(v => v * Math.PI / 180);
      const local = R.mul(R.T(x, y, z), R.RY(a[1]), R.RX(a[0]), R.RZ(a[2]), R.T(-x, -y, -z));
      return (mats[bn] = par ? R.mul(mOf(par), local) : local);
    };
    // в рисовалке приложения картинка экрана растягивается на всю грань (как в игре), а зубы при закрытом рте не видны
    const img = v => typeof v === 'string' && /^robi_/.test(v) ? { img: MC.tex.get(v), sx: 0, sy: 0, sw: 16, sh: 16 } : v;
    const open = pose.jaw && pose.jaw[0] > 5;
    return list.filter(b => open || !b.teeth).map(b => Object.assign({}, b, { pre: mOf(b.bone || 'root'), mat: b.mat && typeof b.mat === 'object' && !b.mat.color ? Object.assign({}, b.mat, { pz: img(b.mat.pz) }) : b.mat }));
  }
  RB.posed = posed;

  // ---------- геометрия Bedrock с костями (перед к −z) ----------
  const FACE = { pz: 'north', nz: 'south', px: 'east', nx: 'west', py: 'up', ny: 'down' };
  function atlases() {
    const g = model('g'), e = model('e'), at = DECO.atlas(), ae = DECO.atlas(), uvs = [];
    g.forEach((b, i) => {
      const fg = R.faces(b.mat), fe = R.faces(e[i].mat), uv = {};
      for (const k in FACE) { const u = at.uv(fg[k]), u2 = ae.uv(fe[k]); if (u) uv[FACE[k]] = u; if (u && u2 && (u.uv[0] !== u2.uv[0] || u.uv[1] !== u2.uv[1])) console.warn('robi atlas mismatch', i, k); }
      uvs.push(uv);
    });
    return { g, at, ae, uvs };
  }
  function geometry(A) {
    const bones = {}, order = Object.keys(BONES);
    for (const bn of order) { const [par, x, y, z] = BONES[bn]; bones[bn] = Object.assign({ name: bn, pivot: [r2(x * 16), r2(y * 16), r2(-z * 16)], cubes: [] }, par ? { parent: par } : {}); }
    A.g.forEach((b, i) => bones[b.bone].cubes.push({ origin: [r2(b.x * 16), r2(b.y * 16), r2(-(b.z + b.d) * 16)], size: [r2(Math.max(0.05, b.w * 16)), r2(Math.max(0.05, b.h * 16)), r2(Math.max(0.05, b.d * 16))], uv: A.uvs[i] }));
    return { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.' + KEY, texture_width: A.at.n, texture_height: A.at.n, visible_bounds_width: 3, visible_bounds_height: 4, visible_bounds_offset: [0, 1.5, 0] }, bones: order.map(k => bones[k]).filter(b => b.cubes.length || b.name === 'root' || Object.keys(BONES).some(c => BONES[c][0] === b.name)) }] };
  }

  // ---------- иконки предметов ----------
  const pix = (rows, pal, dy) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y + (dy || 0), 1, 1); } }); return c; };
  RB.icons = {
    robi_radio: () => pix(['...........o....', '...........o....', '...........o....', '.....oooooooo...', '....obbbbbbbbo..', '....obssssssbo..', '....obsllllsbo..', '....obssssssbo..', '....obbbbbbbbo..', '....obgbgbgbbo..', '....obbbbbbbbo..', '....obgbgbgbbo..', '....obbbbbbbbo..', '....obbrrbbbbo..', '....obbbbbbbbo..', '.....oooooooo...'], { o: '#14161c', b: '#3a4050', s: '#1d6fd1', l: '#7cf6ff', g: '#22252e', r: '#ff5a5a' }),
    robi_remote: () => pix(['................', '......oooo......', '.....owwwwo.....', '....owwrrwwo....', '....owrrrrwo....', '....owwrrwwo....', '....owwwwwwo....', '....owbwwbwo....', '....owwwwwwo....', '....owbwwbwo....', '....owwwwwwo....', '....owggggwo....', '....owwwwwwo....', '.....owwwwo.....', '......oooo......'], { o: '#2a3038', w: '#eef2f6', r: '#e02424', b: '#2fa8ff', g: '#5ad87a' }),
    robi_chip: () => pix(['................', '...y.y.y.y.y....', '..oooooooooo....', 'y.oggggggggo.y..', '..oglllllggo....', 'y.ogllkklggo.y..', '..oglkkkklgo....', 'y.ogllkklggo.y..', '..ogglllgggo....', 'y.oggggggggo.y..', '..oooooooooo....', '...y.y.y.y.y....'], { o: '#0e2a18', g: '#1f7a3a', l: '#5ad87a', k: '#7cf6ff', y: '#f5c542' }, 2)
  };

  // ---------- мозг: что ответить на фразу. Чистая функция: работает и в игре (скрипт), и в приложении ----------
  function ROBI_BRAIN(text, mode, mem) {
    const t = ' ' + String(text || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    mem = mem || {};
    const pick = a => a[Math.floor(Math.random() * a.length)];
    // [ключ, шаблон, ответ доброго, ответ злого]; null — в этом режиме правило пропускается
    const RULES = [
      ['evil', / (стань|становись|будь|сделайся|превратись в) (злым|злой|злодеем)| злой режим| режим зла/, 'evil_ask', 'e_laugh'],
      ['please', / (пожалуйст|пощади|отпусти|не ешь|не надо|не трогай|не убивай|стань добр|будь добр|прости)/, null, 'e_please'],
      ['reboot', / (перезагру|выключ|отключ|ребут|reboot|сломайся)/, null, 'e_noreboot'],
      ['follow', / (за мной|иди сюда|иди ко мне|ко мне|пошли|пойдем|идем|догоняй|иди за|следуй|сюда)/, 'follow', 'e_chase1'],
      ['stay', / (стой|стоп|жди|сиди|останься|подожди|замри|не ходи|стоять|остановись)/, 'stay', 'e_laugh'],
      ['gift', / (подар|сюрприз|награ|дай алмаз)/, 'gift', 'e_laugh'],
      ['food', / (голод|есть хочу|хочу есть|еда|еду|еды|покорми|кушать|поесть|хлеб|мяс|накорми)/, 'food', 'e_chase3'],
      ['dia', / (алмаз|руд|сокровищ|изумруд)/, 'dia_look', 'e_unknown'],
      ['house', / (дом|построй|строй|хижин|избушк)/, 'house', 'e_unknown'],
      ['torch', / (факел|темно|свет)/, 'torch', 'e_laugh'],
      ['heal', / (вылеч|лечи|больно|ранен|здоровь|почини меня|аптечк|умираю)/, 'heal', 'e_laugh'],
      ['guard', / (защищ|охран|спаси|монстр|зомби|крипер|скелет|паук)/, 'guard', 'e_laugh'],
      ['attack', / (атак|убей|бей |напади|дерись)/, 'attack', 'e_laugh'],
      ['joke', / (шутк|пошути|анекдот|смешн|рассмеши|шути)/, 'joke', 'e_laugh'],
      ['dance', / (танц|станцуй|потанцуй|диско|музык|спой|песн)/, 'dance', 'e_laugh'],
      ['jump', / (прыг)/, 'jump', 'e_laugh'],
      ['eat', / (что ты ешь|что ты любишь|чем питаешься|ты ешь|любимая еда|что ты кушаешь)/, 'eat_what', 'e_yum'],
      ['kind', / (ты добрый|ты злой|съешь меня|меня съешь|ты опасн|ты страшн|ты меня не съешь|добрый ли)/, 'kind', 'e_chase3'],
      ['how', / (как дела|как ты |как поживаешь|как настроение)/, 'howareyou', 'e_chase3'],
      ['age', / (сколько тебе лет|возраст|ты старый|когда родился)/, 'age', 'e_unknown'],
      ['name', / (как тебя зовут|кто ты|ты кто|твое имя|как зовут|ты робот)/, 'name', 'e_unknown'],
      ['friend', / (друг|дружи|люблю|обожаю)/, 'love', 'e_friend'],
      ['hi', / (привет|здравств|здорово|хай|хеллоу|hello|салам|добрый день|добрый вечер|доброе утро|алло|ау )/, 'hi', 'e_hear'],
      ['bye', / (пока|до свидан|прощай|спокойной ночи|до встречи)/, 'bye', 'e_laugh'],
      ['thanks', / (спасибо|благодар|молодец|умница|класс|круто|супер)/, 'thanks', 'e_laugh'],
      ['time', / (день|ночь|время|час|утро|вечер)/, 'time', 'e_hear'],
      ['where', / (где ты)/, 'follow', 'e_hear'],
      ['can', / (умеешь|можешь|помощь|помоги|команды|что делать)/, 'can', 'e_unknown']
    ];
    const evil = mode === 2;
    for (const [k, re, g, e] of RULES) {
      const id = evil ? e : g;
      if (!id || !re.test(t)) continue;
      if (mode === 1 && Math.random() < 0.45) return { id: pick(['gl1', 'gl2', 'gl3', 'gl4', 'gl5']), act: null, key: k };
      if (!evil && k === 'joke') { mem.joke = ((mem.joke || 0) % 3) + 1; return { id: 'joke' + mem.joke, act: 'joke', key: k }; }
      return { id, act: evil ? (k === 'please' ? 'please' : null) : k, key: k };
    }
    if (mode === 1) return { id: pick(['gl1', 'gl2', 'gl3', 'gl4', 'gl5']), act: null, key: '?' };
    if (evil) return { id: pick(['e_unknown', 'e_hear', 'e_laugh']), act: null, key: '?' };
    mem.unk = !mem.unk;
    return { id: mem.unk ? 'unknown1' : 'unknown2', act: null, key: '?' };
  }
  RB.brain = ROBI_BRAIN;
  RB.OPT_G = ['Привет!', 'Иди за мной', 'Стой тут', 'Я голоден', 'Найди алмазы', 'Построй дом', 'Вылечи меня', 'Дай подарок', 'Расскажи шутку', 'Потанцуй', 'Что ты умеешь?', 'Стань злым'];
  RB.OPT_E = ['Пожалуйста, не ешь меня!', 'Ты мой друг!', 'Перезагрузка!', 'Где ты?', 'Стань добрым!'];

  // ================= скрипт мода =================
  function ROBI_SCRIPT() {
    const P = 'mchub:', RID = P + 'robi';
    const LN = __LINES__, VOICE = __VOICE__, OPT_G = __OPTG__, OPT_E = __OPTE__;
    const BRAIN = __BRAIN__;
    const GLITCH_AT = 6 * 60 * 20, EVIL_AT = 7 * 60 * 20, MORE = 3 * 60 * 20; // после каждой перезагрузки Роби добрый на 3 минуты дольше
    const DIMS = ['overworld', 'nether', 'the_end'];
    const ST = new Map();
    const st = r => { let s = ST.get(r.id); if (!s) ST.set(r.id, s = { cd: {}, eat: null, said: 0, actUntil: 0, talkUntil: 0, please: false, freezeUntil: 0, eatCd: 0, mem: {}, ent: r, m: 0 }); s.ent = r; return s; };
    const valid = e => safe(() => (typeof e.isValid === 'function' ? e.isValid() : e.isValid), false);
    const mode = r => safe(() => r.getProperty('mchub:mode'), 0) || 0;
    const setP = (r, k, v) => safe(() => r.setProperty(k, v));
    const ev = (r, e) => safe(() => r.triggerEvent(e));
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const pl = id => players().find(p => p.id === id);
    const prop = (e, k, d) => { const v = safe(() => e.getDynamicProperty(k)); return v === undefined ? d : v; };
    const setDP = (e, k, v) => safe(() => e.setDynamicProperty(k, v));
    const ownerOf = r => { const id = prop(r, 'mchub_rb_owner', null); return id ? pl(id) : null; };
    const nameOf = r => safe(() => r.nameTag, '') || 'Роби';
    const survival = p => { const g = String(safe(() => p.getGameMode(), 'survival')).toLowerCase(); return g.indexOf('creative') < 0 && g.indexOf('spectator') < 0; };
    const wait = t => new Promise(res => system.runTimeout(res, t));
    const robots = () => { const out = []; for (const d of DIMS) { const dim = safe(() => world.getDimension(d)); if (dim) for (const e of safe(() => dim.getEntities({ type: RID }), [])) out.push(e); } return out; };
    const setAct = (r, a, t) => { setP(r, 'mchub:act', a); st(r).actUntil = a ? system.currentTick + t : 0; };
    const freeze = (r, t) => { fx(r, 'slowness', t, 7); st(r).freezeUntil = system.currentTick + t; };
    const near = (r, rad) => players().filter(p => p.dimension.id === r.dimension.id && dist(p.location, r.location) < rad);

    // ---------- голос и субтитры ----------
    function speakAt(dim, loc, id, name, to) {
      const L = LN[id]; if (!L || !dim) return 0;
      const col = L[0] === 'e' ? '§c' : L[0] === 'x' ? '§e' : '§b';
      for (const p of players()) if (p === to || (p.dimension.id === dim.id && dist(p.location, loc) < 40)) say(p, col + '[' + name + ']§r ' + L[1]);
      if (VOICE) {
        safe(() => dim.playSound('mchub.robi.' + id, loc, { volume: 1.5 }));
        if (to && (to.dimension.id !== dim.id || dist(to.location, loc) > 18)) safe(() => to.playSound('mchub.robi.' + id, { volume: 0.9 })); // по рации — прямо в ухо
      } else safe(() => dim.playSound(L[0] === 'e' ? 'mob.irongolem.hit' : 'random.orb', loc, { pitch: L[0] === 'e' ? 0.5 : 1.7 }));
      return L[1].length;
    }
    function speak(r, id, to) {
      if (!valid(r)) return;
      const n = speakAt(r.dimension, r.location, id, nameOf(r), to); if (!n) return;
      const s = st(r); s.said = system.currentTick; s.talkUntil = system.currentTick + 12 + Math.round(n * 1.4); setP(r, 'mchub:talk', true);
    }
    const sparks = r => { const L = r.location; for (let i = 0; i < 4; i++) ptc(r.dimension, i % 2 ? 'minecraft:lava_particle' : 'minecraft:basic_smoke_particle', { x: L.x + (Math.random() - 0.5) * 0.8, y: L.y + 1.4 + Math.random() * 0.6, z: L.z + (Math.random() - 0.5) * 0.8 }); safe(() => r.dimension.playSound('random.fizz', L, { pitch: 1.6, volume: 0.6 })); };

    // ---------- предметы ----------
    const invOf = p => safe(() => p.getComponent('minecraft:inventory').container);
    const hasItem = (p, id) => { const c = invOf(p); if (!c) return false; for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === id) return true; } return false; };
    const give = (r, p, list) => {
      for (const [id, n] of list) { const st2 = new ItemStack(id, n), c = invOf(p); const left = c ? safe(() => c.addItem(st2), st2) : st2; if (left) safe(() => p.dimension.spawnItem(left, p.location)); }
      safe(() => p.playSound('random.pop', { pitch: 1.2 })); if (valid(r)) ptc(r.dimension, 'minecraft:villager_happy', { x: r.location.x, y: r.location.y + 1.2, z: r.location.z });
    };
    const GIFTS = [['minecraft:iron_ingot', 3], ['minecraft:emerald', 2], ['minecraft:golden_apple', 1], ['minecraft:cookie', 6], ['minecraft:experience_bottle', 4], ['minecraft:gold_ingot', 2], ['minecraft:diamond', 1]];

    // ---------- хозяин ----------
    function adopt(r, p) {
      if (!valid(r)) return;
      const tm = safe(() => r.getComponent('minecraft:tameable'));
      if (tm && !safe(() => tm.isTamed, false)) safe(() => tm.tame(p)); else if (!safe(() => r.getComponent('minecraft:is_tamed'))) ev(r, 'mchub:tamed');
      setDP(r, 'mchub_rb_owner', p.id); setDP(r, 'mchub_rb_ft', 0); setP(r, 'mchub:mode', 0);
      setAct(r, 2, 50); speak(r, 'hello_new', p);
      if (!hasItem(p, P + 'robi_radio')) give(r, p, [[P + 'robi_radio', 1]]);
      say(p, '§7Говори с Роби: посмотри на него и нажми §fПоговорить§7, или используй §fРацию§7. В окошке нажми на поле и на §fмикрофон на клавиатуре§7 — телефон сам напишет твои слова.');
    }
    world.afterEvents.entitySpawn.subscribe(e => {
      const r = e.entity; if (!r || r.typeId !== RID || /load/i.test(String(e.cause))) return;
      system.runTimeout(() => {
        if (!valid(r) || prop(r, 'mchub_rb_owner', null)) return;
        let best = null, bd = 12; for (const p of players()) { if (p.dimension.id !== r.dimension.id) continue; const d = dist(p.location, r.location); if (d < bd) { bd = d; best = p; } }
        if (best) adopt(r, best);
      }, 3);
    });
    // самый подходящий Роби для игрока: свой и поближе
    const robotFor = p => { let best = null, bd = 1e9; for (const r of robots()) { const own = prop(r, 'mchub_rb_owner', null) === p.id, same = r.dimension.id === p.dimension.id, d = (same ? dist(r.location, p.location) : 5000) + (own ? 0 : 200); if ((own || (same && d < 230)) && d < bd) { bd = d; best = r; } } return best; };

    // ---------- разговор ----------
    const BUSY = new Set(), LAST = new Map(), LISTEN = new Map();
    async function talk(p, r, radio) {
      if (!r) { bar(p, '§7Роби нет рядом. Возьми яйцо «Робот Роби».'); return; }
      if (BUSY.has(p.id) || system.currentTick - (LAST.get(p.id) || -99) < 10) return;
      BUSY.add(p.id); LAST.set(p.id, system.currentTick);
      const m = mode(r);
      if (m < 2) speak(r, 'listen', p); else safe(() => r.dimension.playSound('mob.irongolem.hit', r.location, { pitch: 0.4 }));
      setAct(r, 4, 600);
      const opts = m === 2 ? OPT_E : OPT_G;
      const f = new ModalFormData().title((radio ? 'Рация — ' : '') + nameOf(r) + (m === 2 ? ' §4(злой)' : ' слушает'))
        .textField('Нажми на поле, потом на §lмикрофон§r на клавиатуре и скажи. Или напиши:', 'например: иди за мной')
        .dropdown('Или выбери фразу:', ['— скажу своё —'].concat(opts), 0)
        .submitButton('Сказать');
      let res = null;
      for (let i = 0; i < 20; i++) { res = await f.show(p).catch(() => null); if (!res || res.cancelationReason !== 'UserBusy') break; await wait(10); }
      BUSY.delete(p.id); if (valid(r)) setAct(r, 0, 0);
      if (!res || res.canceled) return;
      const v = res.formValues || []; let text = String(v[0] || '').trim(); const k = Number(v[1]) || 0;
      if (!text && k > 0) text = opts[k - 1];
      if (!text) return;
      say(p, '§7[Ты]§r ' + text);
      system.runTimeout(() => respond(r, p, text), 6);
    }
    function respond(r, p, text) {
      if (!valid(r)) return;
      const m = mode(r), s = st(r), now = system.currentTick, res = BRAIN(text, m, s.mem);
      let id = res.id;
      const cd = (k, t) => { if (now - (s.cd[k] === undefined ? -1e9 : s.cd[k]) < t) return false; s.cd[k] = now; return true; };
      if (m < 2) switch (res.act) {
        case 'follow': case 'where': ev(r, 'mchub:follow'); break;
        case 'stay': ev(r, 'mchub:stay'); break;
        case 'food': if (cd('food', 1200)) give(r, p, [['minecraft:bread', 3], ['minecraft:cooked_beef', 2]]); else id = 'food_wait'; break;
        case 'gift': if (cd('gift', 2400)) give(r, p, [Math.random() < 0.12 ? GIFTS[6] : GIFTS[Math.floor(Math.random() * 6)]]); else id = 'gift_wait'; break;
        case 'heal': if (cd('heal', 1200)) { fx(p, 'regeneration', 140, 1); fx(p, 'absorption', 1200, 0); for (let i = 0; i < 5; i++) ptc(p.dimension, 'minecraft:heart_particle', { x: p.location.x + Math.random() - 0.5, y: p.location.y + 1 + Math.random(), z: p.location.z + Math.random() - 0.5 }); } else id = 'heal_wait'; break;
        case 'torch': give(r, p, [['minecraft:torch', 8]]); break;
        case 'guard': case 'attack': ev(r, 'mchub:follow'); fx(r, 'strength', 1200, 1); break;
        case 'dance': setAct(r, 1, 120); dance(r, 120); break;
        case 'hi': case 'friend': setAct(r, 2, 50); break;
        case 'jump': safe(() => r.applyImpulse({ x: 0, y: 0.75, z: 0 })); break;
        case 'time': { const t = safe(() => world.getTimeOfDay(), 1000); id = t > 12800 && t < 23200 ? 'night' : 'day'; break; }
        case 'dia': speak(r, 'dia_look', p); scanDiamonds(r, p); return;
        case 'house': if (cd('house', 2400)) { speak(r, 'house', p); buildHouse(r, p); return; } id = 'house_wait'; break;
        case 'evil': speak(r, 'evil_ask', p); system.runTimeout(() => { if (!valid(r) || mode(r) === 2) return; setP(r, 'mchub:mode', 1); setDP(r, 'mchub_rb_ft', EVIL_AT + prop(r, 'mchub_rb_turns', 0) * MORE - 200); speak(r, 'gl1'); sparks(r); }, 90); return;
      } else if (res.act === 'please') {
        if (!s.please) { s.please = true; freeze(r, 200); setAct(r, 0, 0); system.runTimeout(() => { if (valid(r) && mode(r) === 2) speak(r, 'e_go', p); }, 200); } else id = 'e_laugh';
      }
      if (id) speak(r, id, p);
    }
    // взаимодействие: «Поговорить», железный слиток (подружиться), пульт (перезагрузка)
    world.afterEvents.playerInteractWithEntity.subscribe(e => {
      const r = e.target, p = e.player; if (!r || r.typeId !== RID) return;
      const it = e.beforeItemStack, iid = it ? it.typeId : '';
      if (iid === 'minecraft:iron_ingot' && !prop(r, 'mchub_rb_owner', null)) { system.runTimeout(() => adopt(r, p), 2); return; }
      if (iid === P + 'robi_remote') { reboot(r, p); return; }
      talk(p, r, false);
    });
    // рация: зажал — Роби слушает, отпустил — говоришь; если зажимать нельзя, обычное нажатие сразу открывает окошко
    world.afterEvents.itemStartUse.subscribe(e => {
      if (!e.itemStack || e.itemStack.typeId !== P + 'robi_radio') return;
      const p = e.source, r = robotFor(p); LISTEN.set(p.id, system.currentTick);
      snd(p, 'random.orb', 1.9); if (r) { setAct(r, 4, 400); if (mode(r) < 2) speak(r, 'listen', p); }
    });
    const stopUse = e => { const p = e.source; if (!p || !LISTEN.has(p.id)) return; LISTEN.delete(p.id); snd(p, 'random.click', 1.4); talk(p, robotFor(p), true); };
    world.afterEvents.itemStopUse.subscribe(stopUse);
    world.afterEvents.itemReleaseUse.subscribe(stopUse);
    world.afterEvents.itemUse.subscribe(e => {
      const p = e.source, it = e.itemStack; if (!p || !it) return;
      if (it.typeId === P + 'robi_radio') system.runTimeout(() => { if (!LISTEN.has(p.id)) talk(p, robotFor(p), true); }, 4);
      else if (it.typeId === P + 'robi_remote') {
        const hit = safe(() => p.getEntitiesFromViewDirection({ maxDistance: 24 }), []).map(h => h.entity).find(x => x && x.typeId === RID);
        if (hit) reboot(hit, p); else bar(p, '§7Наведи пульт на Роби и нажми.');
      }
    });

    // ---------- умения ----------
    function dance(r, t) {
      const L0 = r.location; let i = 0;
      const h = system.runInterval(() => {
        i += 6; if (i > t || !valid(r)) { system.clearRun(h); return; }
        const L = r.location; ptc(r.dimension, 'minecraft:note_particle', { x: L.x + (Math.random() - 0.5), y: L.y + 2.2, z: L.z + (Math.random() - 0.5) });
        safe(() => r.dimension.playSound(i % 12 ? 'note.harp' : 'note.bell', L, { pitch: [0.7, 0.9, 1.06, 1.2, 1.4][Math.floor(Math.random() * 5)], volume: 0.8 }));
      }, 6);
      return L0;
    }
    function dirText(p, x, z) {
      const L = p.location, ang = Math.atan2(-(x + 0.5 - L.x), z + 0.5 - L.z) * 180 / Math.PI, rel = ((ang - yawOf(p)) % 360 + 540) % 360 - 180;
      return Math.abs(rel) < 45 ? 'впереди' : Math.abs(rel) > 135 ? 'сзади' : rel > 0 ? 'справа' : 'слева';
    }
    function scanDiamonds(r, p) {
      setAct(r, 5, 80);
      const d = p.dimension, c = p.location, cx = Math.floor(c.x), cy = Math.floor(c.y), cz = Math.floor(c.z), RR = 12, rows = [];
      for (let y = cy - 16; y <= cy + 4; y++) rows.push(y);
      let i = 0, best = null, bd = 1e9;
      const step = () => {
        for (let n = 0; n < 2 && i < rows.length; n++, i++) {
          const y = rows[i];
          for (let x = -RR; x <= RR; x++) for (let z = -RR; z <= RR; z++) {
            const b = blockAt(d, cx + x, y, cz + z); if (!b) continue;
            const id = b.typeId; if (id !== 'minecraft:diamond_ore' && id !== 'minecraft:deepslate_diamond_ore') continue;
            const dd = x * x + (y - cy) * (y - cy) * 1.5 + z * z; if (dd < bd) { bd = dd; best = { x: cx + x, y, z: cz + z }; }
          }
        }
        if (i < rows.length) { system.runTimeout(step, 1); return; }
        if (!valid(r)) return;
        if (!best) { speak(r, 'dia_no', p); return; }
        speak(r, 'dia_yes', p);
        const dy = best.y - cy, hd = Math.round(Math.hypot(best.x - cx, best.z - cz));
        say(p, '§bАлмазы: ' + dirText(p, best.x, best.z) + ', ' + hd + ' бл., ' + (dy < -1 ? 'ниже на ' + (-dy) : dy > 1 ? 'выше на ' + dy : 'на твоём уровне') + '. Иди за искрами!');
        let k = 0;
        const h = system.runInterval(() => {
          k++; if (k > 40 || !valid(p)) { system.clearRun(h); return; }
          const L = p.location, vx = best.x + 0.5 - L.x, vy = best.y + 0.5 - (L.y + 1), vz = best.z + 0.5 - L.z, len = Math.hypot(vx, vy, vz); if (len < 1.5) { system.clearRun(h); return; }
          for (let j = 1; j <= Math.min(8, len); j += 1.2) ptc(p.dimension, 'minecraft:villager_happy', { x: L.x + vx / len * j, y: L.y + 1 + vy / len * j, z: L.z + vz / len * j });
        }, 5);
      };
      step();
    }
    // домик 7×7: бревенчатые углы, стены из досок, окна, проём к тебе, крыша в два яруса, фонарь и верстак.
    // Ставит только в пустые клетки (keep) — твои постройки не ломает.
    function buildHouse(r, p) {
      const d = p.dimension, yaw = yawOf(p) * Math.PI / 180, fx0 = -Math.sin(yaw), fz0 = Math.cos(yaw);
      const ax = Math.abs(fx0) > Math.abs(fz0) ? Math.sign(fx0) : 0, az = ax ? 0 : Math.sign(fz0) || 1;
      const L = p.location, cx = Math.floor(L.x) + ax * 6, cz = Math.floor(L.z) + az * 6, y = Math.floor(L.y);
      const x0 = cx - 3, x1 = cx + 3, z0 = cz - 3, z1 = cz + 3, C = [];
      const f = (a, b, c, e, g, h, blk, how) => C.push('fill ' + a + ' ' + b + ' ' + c + ' ' + e + ' ' + g + ' ' + h + ' ' + blk + ' ' + (how || 'keep'));
      f(x0, y - 1, z0, x1, y - 1, z1, 'oak_planks'); f(x0, y - 1, z0, x1, y - 1, z1, 'oak_planks', 'replace grass_block'); f(x0, y - 1, z0, x1, y - 1, z1, 'oak_planks', 'replace dirt');
      for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) f(a, y, b, a, y + 3, b, 'oak_log');
      for (let h = 0; h < 4; h++) { f(x0, y + h, z0, x1, y + h, z0, 'oak_planks'); f(x0, y + h, z1, x1, y + h, z1, 'oak_planks'); f(x0, y + h, z0, x0, y + h, z1, 'oak_planks'); f(x1, y + h, z0, x1, y + h, z1, 'oak_planks'); }
      // окна на боковых стенах и проём со стороны игрока
      const side = ax ? [[cx, z0], [cx, z1]] : [[x0, cz], [x1, cz]];
      for (const [a, b] of side) C.push('fill ' + a + ' ' + (y + 1) + ' ' + b + ' ' + a + ' ' + (y + 2) + ' ' + b + ' glass_pane replace oak_planks');
      const dx = ax > 0 ? x0 : ax < 0 ? x1 : cx, dz = az > 0 ? z0 : az < 0 ? z1 : cz;
      C.push('fill ' + dx + ' ' + y + ' ' + dz + ' ' + dx + ' ' + (y + 1) + ' ' + dz + ' air replace oak_planks');
      f(x0 - 1, y + 4, z0 - 1, x1 + 1, y + 4, z1 + 1, 'spruce_planks'); f(x0 + 1, y + 5, z0 + 1, x1 - 1, y + 5, z1 - 1, 'spruce_planks'); f(x0 + 2, y + 6, z0 + 2, x1 - 2, y + 6, z1 - 2, 'spruce_slab');
      C.push('setblock ' + (x0 + 1) + ' ' + y + ' ' + (z0 + 1) + ' lantern keep'); C.push('setblock ' + (x1 - 1) + ' ' + y + ' ' + (z1 - 1) + ' crafting_table keep'); C.push('setblock ' + (x1 - 1) + ' ' + y + ' ' + (z0 + 1) + ' flower_pot keep');
      setAct(r, 6, C.length * 3 + 20);
      let i = 0;
      const h = system.runInterval(() => {
        if (i >= C.length) { system.clearRun(h); if (valid(r)) { speak(r, 'house_done', p); setAct(r, 2, 50); } return; }
        run(d, C[i++]);
        ptc(d, 'minecraft:villager_happy', { x: cx + (Math.random() - 0.5) * 7, y: y + Math.random() * 5, z: cz + (Math.random() - 0.5) * 7 });
        safe(() => d.playSound('use.wood', { x: cx, y: y + 1, z: cz }, { volume: 0.9 }));
      }, 3);
    }

    // ---------- сбой, злой режим, поедание ----------
    function turnEvil(r) {
      const s = st(r); setP(r, 'mchub:mode', 2); ev(r, 'mchub:evil'); setAct(r, 0, 0);
      s.please = false; s.eatCd = system.currentTick + 100;
      safe(() => r.dimension.playSound('ambient.weather.thunder', r.location, { volume: 2, pitch: 0.8 }));
      ptc(r.dimension, 'minecraft:huge_explosion_emitter', r.location);
      speak(r, 'turn');
      for (const p of near(r, 48)) {
        safe(() => p.onScreenDisplay.setTitle('§4РОБИ СТАЛ ЗЛЫМ!', { subtitle: '§cБеги! Спасёт Пульт перезагрузки', fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 20 }));
        safe(() => p.camera.fade({ fadeColor: { red: 0.5, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.2, fadeOutTime: 0.8 } }));
      }
    }
    function grab(r, s, p) {
      s.eat = { pid: p.id, t: 0, n: 0, was: !!p.isSneaking, ride: false };
      ev(r, 'mchub:mouth_on'); setAct(r, 3, 400); speak(r, 'e_grab', p);
      safe(() => p.camera.fade({ fadeColor: { red: 0.55, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.15, holdTime: 0.3, fadeOutTime: 0.6 } }));
      fx(p, 'darkness', 140, 0); fx(p, 'nausea', 140, 0);
      system.runTimeout(() => { if (!s.eat || !valid(r)) return; const rd = safe(() => r.getComponent('minecraft:rideable')); s.eat.ride = !!(rd && safe(() => rd.addRider(p), false)); }, 1);
    }
    function endEat(r, s, p, why) {
      s.eat = null; s.eatCd = system.currentTick + 160;
      if (valid(r)) { const rd = safe(() => r.getComponent('minecraft:rideable')); if (rd) safe(() => rd.ejectRiders()); ev(r, 'mchub:mouth_off'); setAct(r, 0, 0); freeze(r, 60); }
      if (!p || !valid(p) || why === 'dead' || why === 'cancel') return;
      unfx(p, 'darkness'); unfx(p, 'nausea');
      const yaw = (valid(r) ? safe(() => r.getRotation().y, 0) : 0) * Math.PI / 180;
      safe(() => p.applyKnockback(-Math.sin(yaw), Math.cos(yaw), 1.8, 0.5));
      if (valid(r)) speak(r, why === 'escape' ? 'e_spit' : (Math.random() < 0.5 ? 'e_spit' : 'e_laugh'), p);
      bar(p, '§aТы вырвался! Беги!');
    }
    function evilTick(r, s, now) {
      if (s.eat) return;
      if (now - s.said > 300 + Math.random() * 240 && near(r, 32).length) speak(r, ['e_chase1', 'e_chase2', 'e_chase3', 'e_chase4', 'e_laugh'][Math.floor(Math.random() * 5)]);
      if (now < s.eatCd || now < s.freezeUntil) return;
      for (const p of near(r, 2.5)) {
        if (!survival(p) || safe(() => p.getComponent('minecraft:riding'))) continue;
        grab(r, s, p); break;
      }
    }
    // каждый тик — тот, кого едят
    system.runInterval(() => {
      for (const s of ST.values()) {
        const e = s.eat; if (!e) continue;
        const r = s.ent, p = pl(e.pid);
        if (!valid(r) || !p || mode(r) !== 2) { endEat(r, s, p, 'cancel'); continue; }
        e.t++;
        const sn = !!p.isSneaking; if (sn && !e.was) e.n++; e.was = sn;
        const riding = safe(() => p.getComponent('minecraft:riding'));
        if (e.ride && !riding && e.n < 3 && e.t < 110) { if (e.t > 2) e.n = Math.max(e.n, 1); const rd = safe(() => r.getComponent('minecraft:rideable')); if (rd) safe(() => rd.addRider(p)); }
        if (!e.ride) { const yaw = safe(() => r.getRotation().y, 0) * Math.PI / 180, L = r.location; safe(() => p.teleport({ x: L.x - Math.sin(yaw) * 0.9, y: L.y + 1.1, z: L.z + Math.cos(yaw) * 0.9 })); }
        if (e.t % 20 === 10) { safe(() => p.applyDamage(2, { cause: 'entityAttack', damagingEntity: r })); safe(() => r.dimension.playSound('random.eat', r.location, { pitch: 0.6, volume: 1.2 })); ptc(r.dimension, 'minecraft:critical_hit_emitter', { x: p.location.x, y: p.location.y + 1, z: p.location.z }); }
        if (e.t % 10 === 1) bar(p, '§cТебя ест Роби! §fПрисядь 3 раза, чтобы вырваться: ' + e.n + '/3');
        if (e.n >= 3 || e.t >= 110) endEat(r, s, p, e.n >= 3 ? 'escape' : 'spit');
      }
    }, 1);
    world.afterEvents.entityDie.subscribe(e => {
      const dead = e.deadEntity, src = e.damageSource && e.damageSource.damagingEntity;
      if (dead && dead.typeId === 'minecraft:player') {
        for (const s of ST.values()) if (s.eat && s.eat.pid === dead.id) { s.eat = null; s.eatCd = system.currentTick + 200; if (valid(s.ent)) { ev(s.ent, 'mchub:mouth_off'); setAct(s.ent, 0, 0); } }
        if (src && src.typeId === RID && valid(src)) system.runTimeout(() => speak(src, 'e_yum'), 10);
        return;
      }
      if (!dead || dead.typeId !== RID) return;
      const s = ST.get(dead.id); if (!s) return;
      if (s.m === 2 && s.dim) speakAt(safe(() => world.getDimension(s.dim)), s.loc, 'e_die', 'Роби');
      ST.delete(dead.id);
    });
    world.afterEvents.entityHurt.subscribe(e => {
      const r = e.hurtEntity; if (!r || r.typeId !== RID) return;
      const src = e.damageSource && e.damageSource.damagingEntity; if (!src || src.typeId !== 'minecraft:player') return;
      const s = st(r), m = mode(r), now = system.currentTick;
      if (m === 0 && now - (s.cd.hurt || -1e9) > 200) { s.cd.hurt = now; speak(r, 'hurt', src); }
      else if (m === 2 && !s.eat && now - (s.cd.hurt || -1e9) > 400 && Math.random() < 0.5) { s.cd.hurt = now; speak(r, 'e_hurt', src); }
    });
    // пульт перезагрузки: снова добрый, но в следующий раз сбой случится позже
    function reboot(r, p) {
      const s = st(r), now = system.currentTick, m = mode(r);
      if (now - (s.cd.remote === undefined ? -1e9 : s.cd.remote) < 200) { bar(p, '§7Пульт заряжается…'); return; }
      if (m === 0) { bar(p, '§7Роби и так добрый. Пульт пригодится, если он станет злым.'); return; }
      s.cd.remote = now;
      if (s.eat) endEat(r, s, pl(s.eat.pid), 'spit');
      if (m === 2) speak(r, 'e_remote', p);
      freeze(r, 150); setAct(r, 5, 150);
      let k = 0; const h = system.runInterval(() => { if (++k > 24 || !valid(r)) { system.clearRun(h); return; } sparks(r); }, 5);
      system.runTimeout(() => { if (valid(r)) speak(r, 'rb_count', p); }, 50);
      system.runTimeout(() => {
        if (!valid(r)) return;
        ev(r, 'mchub:reset'); setP(r, 'mchub:mode', 0); s.please = false;
        setDP(r, 'mchub_rb_turns', prop(r, 'mchub_rb_turns', 0) + (m === 2 ? 1 : 0)); setDP(r, 'mchub_rb_ft', 0);
        system.runTimeout(() => {
          if (!valid(r)) return;
          const o = ownerOf(r) || p, tm = safe(() => r.getComponent('minecraft:tameable'));
          if (tm) safe(() => tm.tame(o)); else ev(r, 'mchub:tamed');
          setDP(r, 'mchub_rb_owner', o.id); speak(r, 'rb_back', p); setAct(r, 2, 60);
          safe(() => r.dimension.playSound('random.levelup', r.location, { pitch: 1.4 }));
        }, 3);
      }, 125);
    }

    // ---------- главный цикл ----------
    system.runInterval(() => {
      const now = system.currentTick;
      for (const [pid] of LISTEN) { const p = pl(pid); if (!p) { LISTEN.delete(pid); continue; } bar(p, '§b(( Роби слушает… ))§7 отпусти — и скажи'); }
      for (const r of robots()) {
        if (!valid(r)) continue;
        const s = st(r), m = mode(r); s.m = m; s.loc = r.location; s.dim = r.dimension.id;
        if (s.talkUntil && now > s.talkUntil) { s.talkUntil = 0; setP(r, 'mchub:talk', false); }
        if (s.actUntil && now > s.actUntil) { s.actUntil = 0; setP(r, 'mchub:act', 0); }
        if (m === 2) { evilTick(r, s, now); continue; }
        const owner = ownerOf(r); if (!owner) continue;
        const ft = prop(r, 'mchub_rb_ft', 0) + 5, add = prop(r, 'mchub_rb_turns', 0) * MORE; setDP(r, 'mchub_rb_ft', ft);
        if (m === 0 && ft >= GLITCH_AT + add) { setP(r, 'mchub:mode', 1); speak(r, 'gl1'); sparks(r); continue; }
        if (m === 1) {
          if (ft >= EVIL_AT + add) { turnEvil(r); continue; }
          if (now - s.said > 220 && Math.random() < 0.08) { speak(r, ['gl2', 'gl3', 'gl4', 'gl5'][Math.floor(Math.random() * 4)]); sparks(r); }
          continue;
        }
        if (now - (s.cd.mon || -1e9) > 1200 && Math.random() < 0.04) {
          const mobs = safe(() => r.dimension.getEntities({ location: r.location, maxDistance: 10, families: ['monster'] }), []).filter(x => x.typeId !== RID);
          if (mobs.length) { s.cd.mon = now; speak(r, 'monster', owner); }
        }
      }
    }, 5);
  }

  // ---------- сущность ----------
  function robiPart() {
    const A = atlases(), bp = {}, rp = {};
    const walk = { 'minecraft:movement.basic': {}, 'minecraft:jump.static': {}, 'minecraft:can_climb': {}, 'minecraft:navigation.walk': { can_path_over_water: true, avoid_water: true, avoid_damage_blocks: true, can_pass_doors: true } };
    const C = Object.assign({
      'minecraft:type_family': { family: ['mchub', 'robi', 'robot', 'mob'] },
      'minecraft:health': { value: 60, max: 60 }, 'minecraft:collision_box': { width: 0.7, height: 1.85 }, 'minecraft:scale': { value: 1 },
      'minecraft:movement': { value: 0.28 }, 'minecraft:physics': {}, 'minecraft:pushable': { is_pushable: true, is_pushable_by_piston: true },
      'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_water: true }, 'minecraft:nameable': {}, 'minecraft:persistent': {},
      'minecraft:loot': { table: 'loot_tables/entities/' + KEY + '.json' }, 'minecraft:follow_range': { value: 24, max: 24 },
      'minecraft:damage_sensor': { triggers: [{ cause: 'fall', deals_damage: false }, { cause: 'drowning', deals_damage: false }] },
      'minecraft:behavior.float': { priority: 0 },
      'minecraft:interact': { interactions: [{ on_interact: { filters: { all_of: [{ test: 'is_family', subject: 'other', value: 'player' }, { test: 'has_equipment', subject: 'other', domain: 'hand', operator: '!=', value: 'iron_ingot' }] }, event: 'mchub:talk', target: 'self' }, interact_text: 'action.interact.mchub_robi_talk', swing: true }] }
    }, walk);
    const groups = {
      wild: {
        'minecraft:tameable': { probability: 1, tame_items: 'iron_ingot', tame_event: { event: 'mchub:tamed', target: 'self' } },
        'minecraft:behavior.random_stroll': { priority: 7, speed_multiplier: 0.8 }, 'minecraft:behavior.look_at_player': { priority: 8, look_distance: 8, probability: 0.05 }, 'minecraft:behavior.random_look_around': { priority: 9 }
      },
      good: {
        'minecraft:is_tamed': {}, 'minecraft:attack': { damage: 6 },
        'minecraft:behavior.follow_owner': { priority: 4, speed_multiplier: 1.15, start_distance: 6, stop_distance: 2.5 },
        'minecraft:behavior.owner_hurt_by_target': { priority: 1 }, 'minecraft:behavior.owner_hurt_target': { priority: 2 },
        'minecraft:behavior.melee_attack': { priority: 3, speed_multiplier: 1.25, track_target: true },
        'minecraft:behavior.nearest_attackable_target': { priority: 5, must_see: true, reselect_targets: true, within_radius: 14, entity_types: [{ filters: { all_of: [{ test: 'is_family', subject: 'other', value: 'monster' }, { test: 'is_family', subject: 'other', operator: '!=', value: 'creeper' }, { test: 'is_family', subject: 'other', operator: '!=', value: 'robi' }] }, max_dist: 14 }] },
        'minecraft:behavior.random_stroll': { priority: 8, speed_multiplier: 0.8 }, 'minecraft:behavior.look_at_player': { priority: 7, look_distance: 8, probability: 0.05 }, 'minecraft:behavior.random_look_around': { priority: 9 }
      },
      stay: { 'minecraft:movement': { value: 0 } },
      evil: {
        'minecraft:type_family': { family: ['mchub', 'robi', 'robot', 'monster', 'mob'] }, 'minecraft:scale': { value: 1.55 }, 'minecraft:movement': { value: 0.31 },
        'minecraft:health': { value: 120, max: 120 }, 'minecraft:attack': { damage: 3 }, 'minecraft:follow_range': { value: 48, max: 48 }, 'minecraft:knockback_resistance': { value: 0.6 },
        'minecraft:behavior.hurt_by_target': { priority: 1 },
        'minecraft:behavior.nearest_attackable_target': { priority: 1, must_see: false, reselect_targets: true, within_radius: 40, persist_time: 10, entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: 40 }] },
        'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1.3, track_target: true },
        'minecraft:behavior.random_stroll': { priority: 7, speed_multiplier: 1 }, 'minecraft:behavior.look_at_player': { priority: 6, look_distance: 16, probability: 0.3 }
      },
      // рот: на время «поедания» в Роби появляется место для игрока
      mouth: { 'minecraft:rideable': { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.mchub_robi_talk', pull_in_entities: false, seats: [{ position: [0, 1.35, 0.55] }] } }
    };
    const events = {
      'minecraft:entity_spawned': { add: { component_groups: ['wild'] } },
      'mchub:tamed': { remove: { component_groups: ['wild', 'evil', 'stay'] }, add: { component_groups: ['good'] } },
      'mchub:evil': { remove: { component_groups: ['wild', 'good', 'stay', 'mouth'] }, add: { component_groups: ['evil'] } },
      'mchub:reset': { remove: { component_groups: ['evil', 'good', 'stay', 'mouth'] }, add: { component_groups: ['wild'] } },
      'mchub:stay': { add: { component_groups: ['stay'] } }, 'mchub:follow': { remove: { component_groups: ['stay'] } },
      'mchub:mouth_on': { add: { component_groups: ['mouth'] } }, 'mchub:mouth_off': { remove: { component_groups: ['mouth'] } },
      'mchub:talk': { set_property: { 'mchub:act': 4 } }
    };
    bp['entities/' + KEY + '.json'] = J({ format_version: '1.20.0', 'minecraft:entity': {
      description: { identifier: ID, is_spawnable: true, is_summonable: true, is_experimental: false, properties: {
        'mchub:mode': { type: 'int', range: [0, 2], default: 0, client_sync: true }, 'mchub:act': { type: 'int', range: [0, 6], default: 0, client_sync: true }, 'mchub:talk': { type: 'bool', default: false, client_sync: true } } },
      component_groups: groups, components: C, events
    } });
    bp['loot_tables/entities/' + KEY + '.json'] = J({ pools: [{ rolls: 1, entries: [{ type: 'item', name: 'minecraft:iron_ingot', weight: 1, functions: [{ function: 'set_count', count: { min: 2, max: 4 } }] }] }, { rolls: 1, entries: [{ type: 'item', name: 'minecraft:redstone', weight: 1, functions: [{ function: 'set_count', count: { min: 1, max: 4 } }] }] }, { rolls: 1, entries: [{ type: 'item', name: P + 'robi_chip', weight: 1 }] }] });
    const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });
    bp['recipes/' + KEY + '_egg.json'] = shapeless(ID + '_egg_recipe', [['minecraft:egg', 1], ['minecraft:iron_ingot', 4], ['minecraft:redstone', 2], ['minecraft:glass', 1]], ID + '_spawn_egg');
    bp['recipes/' + KEY + '_egg2.json'] = shapeless(ID + '_egg_recipe2', [[P + 'robi_chip', 1], ['minecraft:iron_ingot', 3]], ID + '_spawn_egg');
    // клиент: анимация на выражениях Molang — ходьба, взгляд, челюсть, руки, танец, сбой
    const W = 'v.walk', T = 'q.life_time';
    const anim = {
      legL: { rotation: ['v.act == 1 ? math.sin(' + T + ' * 720) * 25 : ' + W, 0, 0] },
      legR: { rotation: ['v.act == 1 ? -math.sin(' + T + ' * 720) * 25 : -' + W, 0, 0] },
      body: { rotation: ['v.act == 3 ? 12 : (v.act == 6 ? 8 : 0)', 'v.act == 1 ? math.sin(' + T + ' * 360) * 25 : 0', 'v.mode == 1 ? (math.random(0, 1) > 0.85 ? math.random(-10, 10) : 0) : 0'], position: [0, 'v.act == 1 ? math.abs(math.sin(' + T + ' * 720)) * 1.5 : 0', 0] },
      head: { rotation: ['q.target_x_rotation - (v.act == 3 ? 20 : 0) + (v.act == 5 ? math.sin(' + T + ' * 500) * 10 : 0)', 'q.target_y_rotation + (v.act == 5 ? math.sin(' + T + ' * 250) * 40 : 0)', 'v.act == 4 ? 14 : (v.mode == 1 ? math.sin(' + T + ' * 1500) * 7 : 0)'] },
      jaw: { rotation: ['v.act == 3 ? 22 + math.sin(' + T + ' * 900) * 22 : (v.mode == 2 ? 14 + math.sin(' + T + ' * 240) * 5 + v.talk * math.abs(math.sin(' + T + ' * 700)) * 14 : v.talk * math.abs(math.sin(' + T + ' * 700)) * 16)', 0, 0] },
      armL: { rotation: ['v.act == 1 ? -150 + math.sin(' + T + ' * 700) * 30 : ((v.act == 3 || v.mode == 2) ? -85 + math.sin(' + T + ' * 400) * 10 : (v.act == 6 ? -40 : -' + W + ' * 0.8))', 0, 'v.act == 1 ? -15 : 0'] },
      armR: { rotation: ['v.act == 2 ? -160 : (v.act == 1 ? -150 - math.sin(' + T + ' * 700) * 30 : ((v.act == 3 || v.mode == 2) ? -85 - math.sin(' + T + ' * 400) * 10 : (v.act == 6 ? -70 + math.sin(' + T + ' * 1100) * 45 : ' + W + ' * 0.8)))', 0, 'v.act == 2 ? 20 + math.sin(' + T + ' * 720) * 25 : (v.act == 1 ? 15 : 0)'] },
      antenna: { rotation: [0, 0, 'math.sin(' + T + ' * 240) * 10 + (v.mode == 1 ? math.random(-20, 20) : 0)'] }
    };
    rp['animations/' + KEY + '.animation.json'] = J({ format_version: '1.8.0', animations: { ['animation.' + KEY + '.main']: { loop: true, bones: anim } } });
    // злая текстура; во время сбоя мигает то добрая, то злая
    rp['render_controllers/' + KEY + '.render_controllers.json'] = J({ format_version: '1.8.0', render_controllers: { ['controller.render.' + KEY]: {
      arrays: { textures: { 'Array.skins': ['Texture.default', 'Texture.evil'] } }, geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
      textures: ["Array.skins[q.property('mchub:mode') == 2 ? 1 : (q.property('mchub:mode') == 1 ? (math.mod(math.floor(q.life_time * 7), 4) == 0 ? 1 : 0) : 0)]"]
    } } });
    const EGP = MC.eggs.part(ID, RB.eggIcon());
    Object.assign(rp, EGP.rp);
    rp['entity/' + KEY + '.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: {
      identifier: ID, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/robi', evil: 'textures/entity/mchub/robi_evil' },
      geometry: { default: 'geometry.' + KEY }, animations: { main: 'animation.' + KEY + '.main' },
      scripts: { pre_animation: ["v.mode = q.property('mchub:mode');", "v.act = q.property('mchub:act');", "v.talk = q.property('mchub:talk') ? 1 : 0;", 'v.walk = math.cos(q.modified_distance_moved * 38.17) * 40 * math.min(1, q.modified_move_speed * 1.6);'], animate: ['main'] },
      render_controllers: ['controller.render.' + KEY], spawn_egg: { texture: EGP.name } } } });
    rp['models/entity/' + KEY + '.geo.json'] = J(geometry(A));
    rp['textures/entity/mchub/robi.png'] = MC.canvasPNG(A.at.cv);
    rp['textures/entity/mchub/robi_evil.png'] = MC.canvasPNG(A.ae.cv);
    return { id: 'robi:mob', bp, rp, itex: EGP.itex, lang: ['entity.' + ID + '.name=Робот Роби', 'item.spawn_egg.entity.' + ID + '.name=Робот Роби', 'action.interact.mchub_robi_talk=Поговорить'] };
  }
  RB.eggIcon = () => MC.eggs.model(posed(model('g'), { armR: [-160, 0, 20] }).filter(b => b.bone !== 'legL' && b.bone !== 'legR'), Math.PI * 0.85);

  function itemsPart() {
    const bp = {}, rp = {}, itex = {};
    const item = (k, name, cat, comps, rec, n) => {
      const t = 'mchub_' + k; rp['textures/items/' + t + '.png'] = MC.canvasPNG(RB.icons[k]()); itex[t] = { textures: 'textures/items/' + t };
      bp['items/' + t + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': t, 'minecraft:display_name': { value: name } }, comps) } });
      bp['recipes/' + t + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: P + k + '_recipe' }, tags: ['crafting_table'], ingredients: rec.map(([it, c]) => ({ item: it, count: c })), result: { item: P + k, count: n || 1 } } });
    };
    item('robi_radio', 'Рация Роби', 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:hand_equipped': true, 'minecraft:use_modifiers': { use_duration: 30, movement_modifier: 1 } }, [['minecraft:iron_ingot', 1], ['minecraft:redstone', 1], ['minecraft:copper_ingot', 1], ['minecraft:stick', 1]]);
    item('robi_remote', 'Пульт перезагрузки', 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:use_modifiers': { use_duration: 0.1 } }, [['minecraft:iron_ingot', 2], ['minecraft:redstone', 3], ['minecraft:gold_ingot', 1]]);
    item('robi_chip', 'Чип Роби', 'items', { 'minecraft:max_stack_size': 16 }, [['minecraft:redstone', 2], ['minecraft:gold_nugget', 2], ['minecraft:emerald', 1]]);
    return { id: 'robi:items', bp, rp, itex };
  }
  // голос: звуки .ogg + sound_definitions.json (если голос ещё не загрузился — пак без звуков, только субтитры)
  function voicePart() {
    const V = MC.robiVoice, rp = {}, defs = {};
    if (!V) return null;
    for (const id in V) { defs['mchub.robi.' + id] = { category: 'neutral', min_distance: 6, max_distance: 40, sounds: [{ name: 'sounds/mchub/robi/' + id, volume: 1, load_on_low_memory: true }] }; rp['sounds/mchub/robi/' + id + '.ogg'] = MC.unb64(V[id]); }
    rp['sounds/sound_definitions.json'] = J({ format_version: '1.20.20', sound_definitions: defs });
    return { id: 'robi:voice', rp };
  }
  RB.script = function () {
    const lines = MC.robiLines || {}, voice = !!MC.robiVoice;
    return body(ROBI_SCRIPT).replace('__LINES__', () => JSON.stringify(lines)).replace('__VOICE__', voice ? 'true' : 'false')
      .replace('__OPTG__', () => JSON.stringify(RB.OPT_G)).replace('__OPTE__', () => JSON.stringify(RB.OPT_E)).replace('__BRAIN__', () => ROBI_BRAIN.toString());
  };

  // ---------- голос в приложении: подгружаем по требованию (800 КБ) ----------
  let loading = null;
  RB.need = function () {
    if (MC.robiVoice) return Promise.resolve(true);
    if (!loading) loading = new Promise(res => {
      const s = document.createElement('script');
      s.src = 'js/robi_voice.js' + (location.protocol === 'file:' ? '' : '?v=' + MC.VERSION);
      s.onload = () => res(!!MC.robiVoice); s.onerror = () => { loading = null; res(false); };
      document.head.appendChild(s);
    });
    return loading;
  };
  RB.voiceLoaded = () => { };

  const HELLO = 'Робот Роби: призови его яйцом «Робот Роби» — он станет твоим помощником и даст Рацию. Говори с ним: посмотри на Роби и нажми «Поговорить». Но через 7 минут у Роби случится сбой… Сделай Пульт перезагрузки!';
  const HOW = 'Яйцо «Робот Роби» лежит в творческом инвентаре (раздел «Природа», в конце — яйца) или скрафти: яйцо + 4 железа + 2 редстоуна + стекло. Призови Роби рядом с собой — он станет твоим и даст Рацию. Говорить: посмотри на Роби и нажми «Поговорить» (или используй Рацию), нажми на поле и на микрофон на клавиатуре телефона — и скажи: «иди за мной», «стой», «я голоден», «найди алмазы», «построй дом», «вылечи меня», «потанцуй», «расскажи шутку». Через 6 минут у Роби начинается сбой, через 7 он становится злым: вырастает, гонится и ест — присядь 3 раза, чтобы вырваться. Снова добрым его делает Пульт перезагрузки (2 железа, 3 редстоуна, золото): наведи на Роби и нажми. Играй в «Выживании»: в «Творческом» злые мобы не нападают.';
  const INFO = {
    'mchub:robi': 'Робот Роби: сначала помощник, а через 7 минут — злой. Посмотри на него и нажми «Поговорить».',
    'mchub:robi_radio': 'Рация: говори с Роби издалека. Нажми (или зажми и отпусти) — откроется окошко, нажми на микрофон на клавиатуре и скажи.',
    'mchub:robi_remote': 'Пульт перезагрузки: наведи на злого Роби и нажми — он снова станет добрым.',
    'mchub:robi_chip': 'Чип Роби: выпадает из Роби. Чип + 3 железа = новое яйцо Роби.'
  };
  MC.eggs.INFO[ID] = INFO[ID];
  AD.ext['m-robi'] = {
    parts: () => { if (!MC.robiVoice) RB.need(); return [{ id: 'robi:script', script: RB.script(), ui: true }, robiPart(), itemsPart(), voicePart()].filter(Boolean).map(p => Object.assign(p, { hello: HELLO })); },
    ready: () => !!MC.robiVoice,
    how: HOW,
    info: INFO
  };
  RB.HELLO = HELLO;

  // ---------- картинка мода ----------
  if (MC.art && MC.art.scenes) MC.art.scenes.mechRobi = (S) => {
    const H = MC.art.h, put = (list, x, y, z, yaw, s) => S.model(list, R.mul(R.T(x, y, z), R.RY(yaw || 0), R.S(s || 1)));
    H.island(S, 8, 6, 'grass');
    S.block(7, 1, 0, 'chest'); S.block(0, 1, 0, 'leaves'); S.block(1, 1, 0, 'leaves'); S.block(0, 1, 1, 'leaves');
    put(posed(model('g'), { armR: [-160, 0, 20], head: [-8, 20, 8] }), 1.7, 1, 3.7, 0.55, 1.3);
    put(posed(model('e'), { jaw: [38, 0, 0], armL: [-88, 0, 0], armR: [-80, 0, 0], head: [-10, 0, 0], body: [10, 0, 0] }), 6.0, 1, 2.3, 0.3, 1.95);
    H.fig(S, 'gamer', 3.9, 1, 3.9, 0.7, { ra: 0.9, la: -0.9, rl: -0.7, ll: 0.7 });
    return {
      pitch: 0.42, zoom: 1.12, fitPts: [[0, 0.4, 0], [8, 0.4, 0], [0, 0.4, 6], [8, 0.4, 6], [0, -1, 6], [8, -1, 6], [1.7, 6.6, 3.7], [6.0, 8.0, 2.3]],
      bg: (c, W, Hh) => { const g = c.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#78c4ff'); g.addColorStop(0.5, '#a9b4ff'); g.addColorStop(1, '#5a0f1e'); c.fillStyle = g; c.fillRect(0, 0, W, Hh); },
      post: (c, W, Hh, S2) => {
        const gl = MC.art.glow;
        for (const [x, y, z, col, rr] of [[1.85, 3.1, 4.0, 'rgba(90,240,255,.55)', 0.07], [6.1, 4.15, 2.8, 'rgba(255,40,30,.75)', 0.1], [6.0, 5.1, 2.3, 'rgba(255,30,30,.6)', 0.05]]) { const p = S2.project(x, y, z); gl(c, p[0], p[1], W * rr, col); }
        const bub = (x, y, z, txt, bg, fg, dx) => {
          const p = S2.project(x, y, z), tx = p[0]; p[0] += (dx || 0) * W; const fs = Math.round(W * 0.042); c.font = '900 ' + fs + 'px system-ui, sans-serif';
          const tw = c.measureText(txt).width, pw = tw + fs * 1.1, ph = fs * 1.7, bx = Math.min(W - pw - 4, Math.max(4, p[0] - pw / 2)), by = p[1] - ph - fs * 0.6;
          c.fillStyle = bg; c.beginPath(); if (c.roundRect) c.roundRect(bx, by, pw, ph, fs * 0.5); else c.rect(bx, by, pw, ph); c.fill();
          const t0 = Math.max(bx + fs * 0.7, Math.min(bx + pw - fs * 0.7, tx)); c.beginPath(); c.moveTo(t0 - fs * 0.4, by + ph - 1); c.lineTo(t0 + fs * 0.4, by + ph - 1); c.lineTo(tx, by + ph + fs * 0.6); c.fill();
          c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(txt, bx + fs * 0.55, by + ph / 2);
        };
        bub(1.7, 3.95, 3.7, 'Привет, друг!', '#ffffff', '#1d4f9a', -0.07);
        bub(6.0, 5.35, 2.3, 'Я голоден!', '#d42a2a', '#ffffff', 0.05);
      }
    };
  };

  // ================= разговор с Роби прямо в приложении =================
  // зажал кнопку — слушает (распознавание речи браузера или Android), отпустил — Роби отвечает голосом
  RB.mount = function (box) {
    RB.need();
    const ACT = { food: 'Роби даёт тебе 3 хлеба и 2 стейка', gift: 'Роби дарит подарок', heal: 'Роби лечит тебя: сердечки восстанавливаются', torch: 'Роби даёт 8 факелов', follow: 'Роби идёт за тобой', stay: 'Роби стоит на месте', guard: 'Роби охраняет тебя', attack: 'Роби бьёт монстров', dance: 'Роби танцует', house: 'Роби строит домик 7×7 перед тобой', dia: 'Роби ищет алмазы вокруг тебя', jump: 'Роби прыгает', hi: 'Роби машет рукой', evil: 'У Роби начинается сбой…', please: 'Роби замер на 10 секунд — беги!' };
    let m = 0, mem = {}, audio = null, talkUntil = 0, raf = 0, rec = null, holding = false, heard = '', alive = true, chomp = 0;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, nat = MC.native && MC.native.listenStart && (!MC.native.canListen || MC.native.canListen()) ? MC.native : null;
    const canVoice = !!(nat || SR);
    box.innerHTML = '<div class="rbt"><div class="rbt-top"><canvas class="rbt-face" width="120" height="120"></canvas><div class="rbt-t"><b>Поговори с Роби</b><span>' + (canVoice ? 'Зажми кнопку и скажи — Роби ответит голосом. В Minecraft так же: «Поговорить» или Рация.' : 'Напиши Роби — он ответит голосом. В Minecraft: «Поговорить» или Рация.') + '</span></div></div>' +
      '<div class="rbt-mode">' + [['0', 'Добрый'], ['1', 'Сбой'], ['2', 'Злой']].map(([k, n]) => '<button class="tchip' + (k === '0' ? ' on' : '') + '" data-m="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<div class="rbt-log"></div><div class="rbt-quick"></div>' +
      '<div class="rbt-bar"><input class="rbt-in" placeholder="или напиши: иди за мной" enterkeyhint="send"><button class="rbt-send" aria-label="Сказать">' + MC.icon('play', 20) + '</button></div>' +
      (canVoice ? '<button class="rbt-mic">' + MC.icon('mic', 26) + '<span>Зажми и говори</span></button>' : '') + '</div>';
    const $ = s => box.querySelector(s), log = $('.rbt-log'), face = $('.rbt-face'), quick = $('.rbt-quick'), inp = $('.rbt-in'), mic = $('.rbt-mic');
    const add = (who, html) => { const d = document.createElement('div'); d.className = 'rbt-msg ' + who; d.innerHTML = html; log.appendChild(d); while (log.children.length > 14) log.firstChild.remove(); log.scrollTop = log.scrollHeight; return d; };
    const fillQuick = () => { quick.innerHTML = (m === 2 ? RB.OPT_E : RB.OPT_G).map(t => '<button class="rbt-q">' + MC.esc(t) + '</button>').join(''); };
    const play = id => {
      const L = (MC.robiLines || {})[id]; if (!L) return;
      talkUntil = performance.now() + 500 + L[1].length * 60;
      const V = MC.robiVoice && MC.robiVoice[id];
      if (V) { try { if (audio) audio.pause(); audio = new Audio('data:audio/ogg;base64,' + V); audio.onended = () => { talkUntil = 0; }; audio.play().catch(() => { }); } catch (e) { } }
    };
    const say = id => { const L = (MC.robiLines || {})[id]; if (!L) return; add('rb ' + (L[0] === 'e' ? 'evil' : L[0] === 'x' ? 'gl' : ''), '<b>Роби:</b> ' + MC.esc(L[1])); play(id); };
    const setMode = k => { m = k; box.querySelectorAll('.rbt-mode .tchip').forEach(b => b.classList.toggle('on', +b.dataset.m === k)); fillQuick(); };
    const respond = text => {
      text = String(text || '').trim(); if (!text) return;
      add('me', MC.esc(text));
      const r = RB.brain(text, m, mem); let id = r.id;
      if (r.act === 'time') { const h = new Date().getHours(); id = h >= 21 || h < 6 ? 'night' : 'day'; }
      setTimeout(() => {
        if (!alive) return;
        if (r.act === 'dia') { say('dia_look'); setTimeout(() => alive && say(Math.random() < 0.6 ? 'dia_yes' : 'dia_no'), 2600); }
        else say(id);
        if (r.act && ACT[r.act]) add('note', ACT[r.act]);
        if (r.act === 'house') setTimeout(() => alive && say('house_done'), 3200);
        if (r.act === 'evil') setTimeout(() => { if (!alive) return; setMode(1); say('gl1'); setTimeout(() => { if (!alive) return; setMode(2); say('turn'); add('note', 'В игре: Роби вырастает, гонится за тобой и ест. Присядь 3 раза, чтобы вырваться. Спасёт Пульт перезагрузки.'); }, 3600); }, 3800);
        if (r.act === 'please') setTimeout(() => alive && m === 2 && say('e_go'), 6000);
        if (r.key === 'reboot' && m === 2) setTimeout(() => { if (!alive) return; add('note', 'В игре злого Роби выключает только Пульт перезагрузки. Нажимаю его…'); say('e_remote'); setTimeout(() => { if (!alive) return; say('rb_count'); setTimeout(() => { if (!alive) return; setMode(0); say('rb_back'); }, 3600); }, 2400); }, 3400);
      }, 350);
    };
    box.querySelector('.rbt-mode').onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; setMode(+b.dataset.m); say(m === 2 ? 'turn' : m === 1 ? 'gl3' : 'hi'); };
    quick.onclick = e => { const b = e.target.closest('.rbt-q'); if (b) respond(b.textContent); };
    const send = () => { const t = inp.value; inp.value = ''; respond(t); };
    $('.rbt-send').onclick = send; inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    // распознавание речи
    let live = null;
    RB.onSpeech = (text, fin) => { heard = text || ''; if (live) live.textContent = heard || '…'; if (fin) finish(); };
    RB.onSpeechErr = code => {
      if (live) { live.remove(); live = null; }
      const msg = { denied: 'Разреши микрофон, чтобы говорить с Роби.', again: 'Микрофон разрешён! Теперь зажми кнопку и говори.', none: 'На этом телефоне нет распознавания речи — напиши словами.' }[code] || (code === 5 && !holding ? '' : 'Не расслышал. Зажми кнопку, скажи и отпусти.');
      if (msg) add('note', msg); holding = false; if (mic) mic.classList.remove('on');
    };
    const finish = () => { if (live) { live.remove(); live = null; } const t = heard.trim(); heard = ''; if (t) respond(t); else if (!holding) add('note', 'Ничего не услышал. Зажми кнопку и говори, потом отпусти.'); };
    const start = () => {
      if (holding) return; holding = true; heard = ''; mic.classList.add('on'); live = add('me live', '…');
      if (m < 2) play('listen');
      if (nat) { try { nat.listenStart(); } catch (e) { RB.onSpeechErr('x'); } return; }
      try {
        rec = new SR(); rec.lang = 'ru-RU'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
        rec.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; RB.onSpeech(t, false); };
        rec.onerror = e => RB.onSpeechErr(e.error === 'not-allowed' ? 'denied' : e.error);
        rec.onend = () => { rec = null; if (!holding) finish(); };
        rec.start();
      } catch (e) { RB.onSpeechErr('x'); }
    };
    const stop = () => { if (!holding) return; holding = false; mic.classList.remove('on'); if (nat) { try { nat.listenStop(); } catch (e) { } } else if (rec) { try { rec.stop(); } catch (e) { } } else finish(); };
    if (mic) {
      mic.addEventListener('pointerdown', e => { e.preventDefault(); try { mic.setPointerCapture(e.pointerId); } catch (x) { } start(); });
      mic.addEventListener('pointerup', stop); mic.addEventListener('pointercancel', stop); mic.addEventListener('contextmenu', e => e.preventDefault());
    }
    // лицо Роби на экранчике: моргает, рот двигается, когда говорит
    const fx = face.getContext('2d');
    const draw = t => {
      if (!alive) return;
      const W = face.width, sp = performance.now() < talkUntil || (audio && !audio.paused && !audio.ended), ev = m === 2 || (m === 1 && Math.floor(t / 140) % 4 === 0);
      fx.fillStyle = ev ? '#160404' : '#0b1a2c'; fx.fillRect(0, 0, W, W);
      fx.fillStyle = ev ? 'rgba(255,40,40,.08)' : 'rgba(255,255,255,.05)'; for (let y = 0; y < W; y += 6) fx.fillRect(0, y, W, 2);
      const blink = !ev && (t % 3600) < 140, cx = W / 2, col = ev ? '#ff2a1a' : '#5cf0ff', jit = m === 1 ? (Math.random() - 0.5) * 6 : 0;
      fx.fillStyle = col;
      for (const s of [-1, 1]) {
        const ex = cx + s * 26 + jit;
        if (blink) fx.fillRect(ex - 12, 46, 24, 5);
        else if (ev) { fx.beginPath(); fx.moveTo(ex - 15, 38 + (s < 0 ? -6 : 6)); fx.lineTo(ex + 15, 38 + (s < 0 ? 6 : -6)); fx.lineTo(ex + 13, 58); fx.lineTo(ex - 13, 58); fx.closePath(); fx.fill(); }
        else { fx.beginPath(); if (fx.roundRect) fx.roundRect(ex - 12, 28, 24, 34, 10); else fx.rect(ex - 12, 28, 24, 34); fx.fill(); fx.fillStyle = '#fff'; fx.fillRect(ex - 7, 33, 6, 8); fx.fillStyle = col; }
      }
      const open = sp ? 4 + Math.abs(Math.sin(t / 70)) * 14 : (ev ? 6 : 0);
      if (ev) { fx.fillStyle = '#2a0404'; fx.fillRect(cx - 34, 76, 68, 10 + open); fx.fillStyle = '#efe6cf'; for (let i = 0; i < 6; i++) { fx.fillRect(cx - 32 + i * 11.5, 76, 8, 6); fx.fillRect(cx - 27 + i * 11.5, 80 + open, 8, 6); } }
      else if (open) { fx.fillStyle = col; fx.beginPath(); fx.ellipse(cx, 86, 16, 3 + open / 2, 0, 0, Math.PI * 2); fx.fill(); }
      else { fx.strokeStyle = col; fx.lineWidth = 5; fx.beginPath(); fx.arc(cx, 72, 18, 0.2 * Math.PI, 0.8 * Math.PI); fx.stroke(); }
      if (holding) { fx.strokeStyle = 'rgba(124,246,255,' + (0.5 + Math.sin(t / 120) * 0.4) + ')'; fx.lineWidth = 6; fx.strokeRect(3, 3, W - 6, W - 6); }
      chomp++; raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    fillQuick();
    RB.need().then(() => { if (alive) say('hello_new'); });
    return { stop() { alive = false; cancelAnimationFrame(raf); try { if (audio) audio.pause(); } catch (e) { } if (holding) stop(); RB.onSpeech = RB.onSpeechErr = null; } };
  };
})();
