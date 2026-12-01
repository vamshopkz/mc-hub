'use strict';
// Свои яйца призыва: у каждого моба своё яйцо, похожее на него (цвет, глаза, уши, рога, гребень…).
// Машины и лодки — не яйцо, а маленькая 3D-модель (как лодка в инвентаре Minecraft).
(function () {
  const EG = MC.eggs = {};
  const S = 32;
  // как выглядит яйцо каждого моба
  const LOOK = {
    'mchub:shadow': { base: '#16161c', spot: '#2a2a36', eyes: '#ffffff', glow: true },
    'mchub:night_guest': { base: '#1c1c24', spot: '#33333f', eyes: '#ff2020', glow: true, smile: '#ff2020' },
    'mchub:ghost_miner': { base: '#dfe6ff', spot: '#b8c4ec', eyes: '#3a3a5a', helmet: '#e8c020', lamp: '#fff6a0' },
    'mchub:robot_helper': { base: '#8a939c', spot: '#6a737c', visor: '#38d6ff', antenna: '#ff3b3b', bolts: true },
    'mchub:big_chicken': { base: '#f4f4f4', spot: '#e2e2e2', eyes: '#111111', comb: '#d62828', beak: '#f2a51e' },
    'mchub:pet_dog': { base: '#b07a3e', spot: '#8a5a2a', eyes: '#111111', ears: 'dog', earC: '#5a3a1e', nose: '#111111' },
    'mchub:pet_cat': { base: '#f0a040', spot: '#c87818', stripes: '#c87818', eyes: '#2a9d4a', ears: 'cat', earC: '#f0a040', nose: '#f48fb1' },
    'mchub:dragon': { base: '#7a3fe4', spot: '#5a28b0', scales: true, eyes: '#ffe14d', glow: true, horns: '#ffe14d' },
    'mchub:trex': { base: '#4f8a3a', spot: '#3e7030', stripes: '#3e7030', eyes: '#ffe14d', teeth: true },
    'mchub:longneck': { base: '#a8763e', spot: '#7a5428', eyes: '#111111', neck: '#a8763e' },
    'mchub:sea_fish': { base: '#ff7a1a', spot: '#ffffff', bands: '#ffffff', eyes: '#111111', fin: '#ff8f3a' },
    'mchub:shark': { base: '#7a8a98', spot: '#5a6774', belly: '#eef2f6', eyes: '#111111', finTop: '#5a6774', teeth: true },
    'mchub:jellyfish': { base: '#ff9ad8', spot: '#ffc8ec', alpha: 0.85, eyes: null, tentacles: '#ff6fc0', glow: true }
  };
  EG.LOOK = LOOK;
  // что умеет моб (для раздела «Инвентарь»)
  EG.INFO = {
    'mchub:shadow': 'Тень приходит ночью в тумане. Опасна! Боится солнца.',
    'mchub:night_guest': 'Ночной гость с красными глазами бродит в темноте и открывает двери.',
    'mchub:ghost_miner': 'Шахтёр-призрак живёт в тёмных шахтах. Победи его — выпадет руда.',
    'mchub:robot_helper': 'Дай роботу железный слиток — он станет твоим и будет защищать тебя.',
    'mchub:big_chicken': 'Курица размером с дом. Несёт яйца, на ней можно кататься.',
    'mchub:pet_dog': 'Приручи пёсика костью — он будет ходить за тобой и защищать.',
    'mchub:pet_cat': 'Приручи кота сырой треской — он будет ходить за тобой.',
    'mchub:dragon': 'Покорми дракона жареной говядиной — он станет твоим, на нём можно сидеть.',
    'mchub:trex': 'Тираннозавр живёт в джунглях. Очень опасен!',
    'mchub:longneck': 'Добрый длинношей. На нём можно кататься.',
    'mchub:car': 'Красная машина: нажми — сядешь и поедешь. Крафт: 5 железа, 2 редстоуна и уголь.',
    'mchub:police_car': 'Полицейская машина с мигалкой: садись и езди.'
  };
  // профиль яйца: полуширина на строке y
  const half = y => { const t = (y - 3) / 26; if (t < 0 || t > 1) return 0; const k = t < 0.58 ? Math.sqrt(1 - Math.pow((0.58 - t) / 0.58, 2)) : Math.sqrt(1 - Math.pow((t - 0.58) / 0.42, 2)); return 10.5 * k * (0.86 + 0.14 * t); };
  EG.draw = function (L) {
    const c = MC.canvas(S, S), x = c.getContext('2d'), rnd = MC.rng('egg' + L.base + L.spot);
    const px = (a, b, col, w, h) => { x.fillStyle = col; x.fillRect(a, b, w || 1, h || 1); };
    x.globalAlpha = L.alpha || 1;
    for (let y = 2; y < 30; y++) {
      const h = Math.round(half(y)); if (!h) continue;
      for (let xx = 16 - h; xx < 16 + h; xx++) {
        const edge = xx === 16 - h || xx === 16 + h - 1 || !Math.round(half(y - 1)) || !Math.round(half(y + 1)) || Math.abs(xx - 15.5) > half(y - 1) || Math.abs(xx - 15.5) > half(y + 1);
        const lx = (xx - 16) / 11, ly = (y - 16) / 14, sh = -lx * 0.35 - ly * 0.3;
        let col = L.belly && y > 18 && Math.abs(xx - 15.5) < h - 2 ? L.belly : L.base;
        col = edge ? MC.shade(L.base, -0.55) : sh > 0.12 ? MC.shade(col, 0.22) : sh < -0.16 ? MC.shade(col, -0.2) : col;
        px(xx, y, col);
      }
    }
    // блик
    px(10, 8, 'rgba(255,255,255,.75)', 2, 3); px(12, 6, 'rgba(255,255,255,.55)', 2, 1);
    // пятна, полосы, чешуя
    const inside = (a, b) => b > 4 && b < 28 && Math.abs(a - 15.5) < half(b) - 1.2;
    if (L.scales) for (let y = 17; y < 27; y += 3) for (let a = 7 + (y % 2) * 2; a < 26; a += 4) if (inside(a, y)) px(a, y, L.spot, 2, 1);
    if (L.stripes) for (const y of [19, 23]) for (let a = 6; a < 27; a++) if (inside(a, y) && (a + y) % 5) px(a, y, L.stripes, 1, 2);
    if (L.bands) for (const y of [9, 20]) for (let a = 4; a < 28; a++) if (inside(a, y)) px(a, y, L.bands, 1, 2);
    if (L.spot && !L.scales && !L.stripes && !L.bands) for (let k = 0; k < 7; k++) { const a = 7 + Math.floor(rnd() * 18), b = 17 + Math.floor(rnd() * 10); if (inside(a, b) && inside(a + 1, b + 1)) px(a, b, L.spot, 2, 2); }
    x.globalAlpha = 1;
    // уши, рога, гребень, шлем — сверху
    if (L.ears === 'dog') { px(7, 9, L.earC, 3, 7); px(22, 9, L.earC, 3, 7); }
    if (L.ears === 'cat') { for (let i = 0; i < 4; i++) { px(9 + i, 6 - i + 3, L.earC, 4 - i, 1); px(19, 9 - i, L.earC, 4 - i, 1); } px(10, 7, MC.shade(L.earC, -0.3)); px(21, 7, MC.shade(L.earC, -0.3)); }
    if (L.horns) { px(10, 2, L.horns, 2, 4); px(9, 1, L.horns, 2, 2); px(20, 2, L.horns, 2, 4); px(21, 1, L.horns, 2, 2); }
    if (L.comb) { px(13, 1, L.comb, 2, 3); px(15, 0, L.comb, 2, 4); px(17, 1, L.comb, 2, 3); }
    if (L.helmet) { px(9, 3, L.helmet, 14, 4); px(8, 6, MC.shade(L.helmet, -0.25), 16, 1); px(14, 3, L.lamp, 4, 3); }
    if (L.finTop) { px(15, 0, L.finTop, 2, 4); px(14, 2, L.finTop, 2, 2); }
    if (L.antenna) { px(15, 0, '#555', 2, 4); px(14, 0, L.antenna, 4, 2); }
    if (L.neck) { px(17, 0, L.neck, 4, 7); px(18, 0, MC.shade(L.neck, -0.4)); }
    // глаза
    if (L.visor) { px(9, 12, '#1a1a1a', 14, 5); px(10, 13, L.visor, 12, 3); }
    else if (L.eyes) {
      const ey = 12;
      if (L.glow) { px(10, ey, L.eyes, 3, 3); px(19, ey, L.eyes, 3, 3); px(9, ey + 1, MC.shade(L.eyes, -0.4), 1, 1); px(22, ey + 1, MC.shade(L.eyes, -0.4), 1, 1); }
      else { px(10, ey, '#ffffff', 3, 3); px(19, ey, '#ffffff', 3, 3); px(11, ey + 1, L.eyes, 2, 2); px(20, ey + 1, L.eyes, 2, 2); }
    }
    if (L.bolts) { px(8, 19, '#c8c8c8', 2, 2); px(22, 19, '#c8c8c8', 2, 2); px(12, 22, '#4a4a4a', 8, 1); }
    if (L.beak) { px(14, 16, L.beak, 4, 2); px(15, 18, MC.shade(L.beak, -0.2), 2, 1); }
    if (L.nose) px(15, 16, L.nose, 2, 2);
    if (L.smile) { for (let i = 0; i < 8; i++) px(12 + i, 18 + (i === 0 || i === 7 ? 0 : 1), L.smile); }
    if (L.teeth) { px(10, 17, '#1a1a1a', 12, 3); for (let i = 0; i < 6; i++) px(10 + i * 2, 17, '#ffffff', 1, 2); }
    if (L.fin) { px(3, 17, L.fin, 3, 5); px(26, 17, L.fin, 3, 5); }
    if (L.tentacles) { for (const a of [9, 13, 17, 21]) { px(a, 26, L.tentacles, 1, 3); px(a + 1, 29, L.tentacles, 1, 2); } }
    return c;
  };
  // машины, лодки и т.п. — 3D-модель вместо яйца
  EG.model = function (list, yaw) {
    const c = MC.canvas(64, 64), sc = MC.r3d.scene(); sc.model(list);
    sc.render(c.getContext('2d'), 64, 64, { pad: 2, yaw: yaw != null ? yaw : Math.PI * 0.8, pitch: 0.45 });
    return c;
  };
  EG.has = id => !!LOOK[id];
  // деталь пака: картинка яйца + запись в item_texture.json → имя для spawn_egg.texture
  EG.part = function (id, cv) {
    const n = 'mchub_egg_' + id.split(':')[1], path = 'textures/items/' + n;
    return { name: n, rp: { [path + '.png']: MC.canvasPNG(cv || EG.draw(LOOK[id])) }, itex: { [n]: { textures: path } } };
  };
})();
