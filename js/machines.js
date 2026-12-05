'use strict';
// Механизмы для Minecraft: шестерёнки, моторы, дробилка, бур, вентилятор, ветряк, солнечная панель, провода, лампа.
// Блоки лежат в творческом инвентаре («Конструкции», поиск по названию) и крафтятся на верстаке.
(function () {
  const AD = MC.addons, MM = MC.mach = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };

  // ---------- пиксельные картинки 16×16 (анимация — кадры столбиком) ----------
  const C = { d: '#2c3138', s: '#59616d', m: '#7b8491', l: '#a7b0bc', w: '#d5dbe2', b: '#c9973a', bl: '#f0c56a', bd: '#7f5a1c', cu: '#d2763a', cul: '#f0a066', r: '#c0392b', y: '#f2c230', k: '#16181c', o: '#e07b20', od: '#a8540f', g: '#3fd16a' };
  function strip(n, draw) { const c = MC.canvas(16, 16 * n), x = c.getContext('2d'); for (let f = 0; f < n; f++) { x.save(); x.translate(0, 16 * f); draw(x, f, n); x.restore(); } return c; }
  const P = (x, X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const R = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  function plate(x, base) { // стальная пластина с рамкой и заклёпками
    R(x, 0, 0, 16, 16, base || C.s);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((MC.hash(i * 31 + j * 7 + 3) & 7) === 0) P(x, i, j, 'rgba(255,255,255,.07)');
    R(x, 0, 0, 16, 1, C.l); R(x, 0, 0, 1, 16, C.l); R(x, 0, 15, 16, 1, C.d); R(x, 15, 0, 1, 16, C.d);
    for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) { P(x, a, b, C.w); P(x, a + 1, b + 1, C.d); }
  }
  // шестерёнка: зубцы по кругу, поворот ang
  function gearShape(x, ang, teeth, rIn, rOut, hole, cols) {
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - ang;
      const tooth = Math.cos(a * teeth) > -0.05;
      if (r > (tooth ? rOut : rIn) || r < hole) continue;
      const lit = (-dx - dy) / (r + 0.01), edge = r > rIn - 1 || r < hole + 0.9;
      let col = cols[0];
      if (edge && lit > 0.25) col = cols[1]; else if (edge && lit < -0.25) col = cols[2];
      if (Math.abs(r - (hole + 1.6)) < 0.45) col = cols[2];
      P(x, i, j, col);
    }
  }
  const TEX = {
    steel: () => strip(1, x => plate(x)),
    gear: () => strip(1, x => { plate(x, C.d); gearShape(x, 0, 8, 5.4, 7.6, 1.5, [C.b, C.bl, C.bd]); }),
    gear_spin: () => strip(4, (x, f) => { plate(x, C.d); gearShape(x, f * Math.PI / 16, 8, 5.4, 7.6, 1.5, [C.b, C.bl, C.bd]); }),
    motor_side: () => strip(1, x => motorSide(x, false)),
    motor_side_on: () => strip(1, x => motorSide(x, true)),
    motor_top: () => strip(1, x => hub(x, 0)),
    motor_top_spin: () => strip(4, (x, f) => hub(x, f * Math.PI / 6)),
    crusher_side: () => strip(1, x => { plate(x); for (let i = 0; i < 16; i++) for (let j = 11; j < 15; j++) P(x, i, j, ((i + j) >> 1) % 2 ? C.y : C.k); R(x, 3, 4, 10, 4, C.d); R(x, 4, 5, 8, 2, C.m); }),
    crusher_top: () => strip(1, x => rollers(x, 0)),
    crusher_top_spin: () => strip(4, (x, f) => rollers(x, f)),
    drill_side: () => strip(1, x => { R(x, 0, 0, 16, 16, C.o); R(x, 0, 0, 16, 1, '#f5a050'); R(x, 0, 15, 16, 1, C.od); for (const c of [3, 12]) { R(x, c, 0, 1, 16, C.od); } for (let j = 2; j < 16; j += 4) { P(x, 1, j, C.w); P(x, 14, j, C.w); } R(x, 5, 4, 6, 8, C.d); for (let j = 5; j < 11; j += 2) R(x, 6, j, 4, 1, C.m); }),
    drill_top: () => strip(1, x => { plate(x, C.o); gearShape(x, 0, 6, 4.2, 5.8, 1.3, [C.m, C.l, C.d]); }),
    drill_bit: () => strip(1, x => bit(x, 0)),
    drill_bit_spin: () => strip(4, (x, f) => bit(x, f)),
    fan_side: () => strip(1, x => { plate(x); for (let j = 3; j < 14; j += 2) R(x, 2, j, 12, 1, C.d); }),
    fan_top: () => strip(1, x => fanTop(x, 0)),
    fan_top_spin: () => strip(4, (x, f) => fanTop(x, f * Math.PI / 8)),
    windmill: () => strip(1, x => mill(x, 0)),
    windmill_spin: () => strip(4, (x, f) => mill(x, f * Math.PI / 8)),
    wood_top: () => strip(1, x => { R(x, 0, 0, 16, 16, '#8a5a2b'); for (let j = 0; j < 16; j += 4) R(x, 0, j, 16, 1, '#6b4420'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((MC.hash(i * 13 + j * 17) & 15) === 0) P(x, i, j, '#a06a35'); R(x, 6, 6, 4, 4, C.m); P(x, 7, 7, C.w); }),
    solar_top: () => strip(1, x => { R(x, 0, 0, 16, 16, C.l); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { R(x, 1 + a * 7, 1 + b * 7, 7, 7, '#16244f'); for (let i = 0; i < 7; i += 3) { R(x, 1 + a * 7 + i, 1 + b * 7, 1, 7, '#2a4590'); R(x, 1 + a * 7, 1 + b * 7 + i, 7, 1, '#2a4590'); } P(x, 2 + a * 7, 2 + b * 7, '#8fb4ff'); P(x, 3 + a * 7, 2 + b * 7, '#5a7fd8'); } }),
    solar_side: () => strip(1, x => { R(x, 0, 0, 16, 16, C.l); R(x, 0, 10, 16, 6, C.m); R(x, 0, 10, 16, 1, C.w); R(x, 0, 15, 16, 1, C.s); }),
    wire: () => strip(1, x => { x.clearRect(0, 0, 16, 16); R(x, 7, 0, 2, 16, C.cu); R(x, 0, 7, 16, 2, C.cu); R(x, 7, 0, 1, 16, C.cul); R(x, 0, 7, 16, 1, C.cul); R(x, 6, 6, 4, 4, C.bd); R(x, 7, 7, 2, 2, C.bl); }),
    saw_side: () => strip(1, x => saw(x, 0)),
    saw_side_spin: () => strip(4, (x, f) => saw(x, f * Math.PI / 16)),
    saw_top: () => strip(1, x => { plate(x, '#8a5a2b'); R(x, 1, 7, 14, 2, C.k); for (let i = 1; i < 15; i += 2) P(x, i, 7, C.l); R(x, 0, 0, 16, 1, '#a06a35'); }),
    smelter_side: () => strip(1, x => smelter(x, false)),
    smelter_side_on: () => strip(4, (x, f) => smelter(x, true, f)),
    smelter_top: () => strip(1, x => { plate(x, '#4a3a34'); for (let i = 3; i < 13; i += 2) R(x, i, 3, 1, 10, C.k); }),
    collector_side: () => strip(1, x => collector(x, false)),
    collector_side_on: () => strip(1, x => collector(x, true)),
    collector_top: () => strip(1, x => { plate(x); for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) { const r = Math.max(Math.abs(i + 0.5 - 8), Math.abs(j + 0.5 - 8)); if (r < 5.5) P(x, i, j, r < 2 ? C.k : r < 3.5 ? C.d : C.m); } }),
    lamp_off: () => strip(1, x => lamp(x, false)),
    lamp_on: () => strip(1, x => lamp(x, true))
  };
  function motorSide(x, on) {
    plate(x); for (let j = 2; j < 14; j += 2) R(x, 1, j, 14, 1, C.d);
    R(x, 0, 6, 16, 4, C.r); R(x, 0, 6, 16, 1, '#e05a4a'); R(x, 0, 9, 16, 1, '#8a2018');
    R(x, 11, 7, 2, 2, on ? C.g : '#5a1010'); if (on) P(x, 11, 7, '#b8ffcc');
  }
  function hub(x, ang) {
    plate(x);
    for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, r = Math.hypot(dx, dy);
      if (r > 6) continue;
      let col = r > 5.2 ? C.k : C.d;
      for (let k = 0; k < 3; k++) { const t = ang + k * 2 * Math.PI / 3, along = dx * Math.cos(t) + dy * Math.sin(t), perp = Math.abs(-dx * Math.sin(t) + dy * Math.cos(t)); if (along > 0 && along < 5.2 && perp < 0.95) col = along > 3.6 ? C.bd : C.bl; }
      if (r < 2) col = r < 1 ? C.k : C.b;
      P(x, i, j, col);
    }
  }
  function rollers(x, f) {
    R(x, 0, 0, 16, 16, C.d); R(x, 0, 0, 16, 1, C.m); R(x, 0, 15, 16, 1, C.k);
    for (const y0 of [1, 9]) { R(x, 1, y0, 14, 6, C.m); R(x, 1, y0, 14, 1, C.l); R(x, 1, y0 + 5, 14, 1, C.s); for (let i = 1 + ((f + (y0 > 1 ? 2 : 0)) % 4); i < 15; i += 4) R(x, i, y0 + 1, 1, 4, C.d); }
    R(x, 0, 7, 16, 2, C.k);
  }
  function bit(x, f) {
    plate(x, C.s);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + f * Math.PI / 2 / 1;
      if (r > 6.5) continue;
      const sp = Math.sin(a * 2 + r * 0.9);
      P(x, i, j, sp > 0.3 ? C.w : sp > -0.4 ? C.l : C.m);
      if (r < 1.3) P(x, i, j, C.w);
    }
  }
  function fanTop(x, ang) {
    plate(x); R(x, 1, 1, 14, 14, C.d);
    for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, r = Math.hypot(dx, dy);
      if (r > 6.9) continue;
      if (r > 6.2) { P(x, i, j, C.m); continue; }
      for (let k = 0; k < 4; k++) { const t = ang + k * Math.PI / 2 + r * 0.12, along = dx * Math.cos(t) + dy * Math.sin(t), perp = -dx * Math.sin(t) + dy * Math.cos(t); if (along > 1 && perp > -0.6 && perp < 1.9) P(x, i, j, perp > 0.9 ? C.w : C.l); }
      if (r < 1.7) P(x, i, j, r < 0.9 ? C.bd : C.b);
    }
  }
  function mill(x, ang) {
    R(x, 0, 0, 16, 16, '#6b4420'); R(x, 1, 1, 14, 14, '#7fb2e0'); R(x, 1, 9, 14, 6, '#9ccbee');
    for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, r = Math.hypot(dx, dy);
      for (let k = 0; k < 4; k++) {
        const t = ang + k * Math.PI / 2, along = dx * Math.cos(t) + dy * Math.sin(t), perp = -dx * Math.sin(t) + dy * Math.cos(t);
        if (along < 0.8 || along > 7.2) continue;
        if (Math.abs(perp) < 0.55) P(x, i, j, '#7a4a20');
        else if (perp > 0.55 && perp < 2.9 && along > 1.8) P(x, i, j, (Math.round(along) % 2) ? '#ffffff' : '#ece4cf');
      }
      if (r < 1.3) P(x, i, j, '#4a2a10');
    }
    R(x, 0, 0, 16, 1, '#8a5a2b'); R(x, 0, 15, 16, 1, '#4a2a10');
  }
  function saw(x, ang) {
    R(x, 0, 0, 16, 16, '#8a5a2b'); for (let j = 0; j < 16; j += 4) R(x, 0, j, 16, 1, '#6b4420'); R(x, 0, 12, 16, 4, C.s); R(x, 0, 12, 16, 1, C.l);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 13; j++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 7, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - ang;
      const tooth = ((a / (2 * Math.PI) * 16) % 1 + 1) % 1 < 0.5;
      if (r > (tooth ? 6.6 : 5.6)) continue;
      P(x, i, j, r < 1.4 ? C.k : r < 2.4 ? C.d : r > 5 ? C.w : C.l);
    }
  }
  function smelter(x, on, f) {
    R(x, 0, 0, 16, 16, '#5a4a44'); for (let j = 0; j < 16; j += 4) { R(x, 0, j, 16, 1, '#3e322e'); for (let i = (j / 4) % 2 ? 0 : 4; i < 16; i += 8) R(x, i, j, 1, 4, '#3e322e'); }
    R(x, 3, 6, 10, 7, C.k);
    if (on) for (let i = 4; i < 12; i++) for (let j = 7; j < 12; j++) { const h = MC.hash(i * 7 + j * 3 + (f || 0) * 13) % 3; P(x, i, j, j < 9 - h ? '#ff5a1a' : j < 10 ? '#ffb020' : '#fff0a0'); }
    R(x, 3, 5, 10, 1, C.m); R(x, 2, 13, 12, 1, C.m);
  }
  function collector(x, on) {
    plate(x); R(x, 4, 3, 8, 10, C.d);
    for (let i = 0; i < 4; i++) { R(x, 5 + i, 4 + i, 6 - i * 2, 1, on ? C.g : '#2f6a40'); }
    R(x, 7, 8, 2, 4, on ? '#b8ffcc' : '#3f8a50');
  }
  function lamp(x, on) {
    R(x, 0, 0, 16, 16, on ? '#ffe9a0' : '#4a4436');
    for (let i = 1; i < 15; i++) for (let j = 1; j < 15; j++) { const r = Math.hypot(i + 0.5 - 8, j + 0.5 - 8); if (on) P(x, i, j, r < 3 ? '#ffffff' : r < 5.5 ? '#fff4c8' : '#ffd860'); else if ((MC.hash(i * 7 + j * 11) & 7) === 0) P(x, i, j, '#5a5442'); }
    for (const k of [0, 15]) { R(x, k, 0, 1, 16, C.cu); R(x, 0, k, 16, 1, C.cu); }
    R(x, 4, 7, 8, 1, on ? '#ffb020' : '#2a2620'); R(x, 7, 4, 1, 8, on ? '#ffb020' : '#2a2620');
  }
  const texCache = {};
  MM.tex = n => texCache[n] || (texCache[n] = TEX[n]());

  // ---------- блоки: настоящие 3D-модели (не кубики) ----------
  // палитра 16×16: 16 цветов по 4×4 пикселя, грани деталей берут цвет отсюда
  const PAL = ['#c9973a', '#f0c56a', '#7f5a1c', '#2c3138', '#59616d', '#a7b0bc', '#d2763a', '#c0392b', '#f2c230', '#16181c', '#e07b20', '#9a6a38', '#5e3c1c', '#f4f0e4', '#e2ecf4', '#7a2418'];
  MM.PAL = PAL;
  TEX.pal = () => strip(1, x => PAL.forEach((c, k) => {
    const cx = (k % 4) * 4, cy = (k >> 2) * 4; R(x, cx, cy, 4, 4, c);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const h = MC.hash(k * 97 + i * 7 + j * 13) % 5; if (h === 0) P(x, cx + i, cy + j, MC.shade(c, 0.06)); else if (h === 1) P(x, cx + i, cy + j, MC.shade(c, -0.06)); }
  }));
  TEX.led_on = () => strip(1, x => { R(x, 0, 0, 16, 16, '#3fd16a'); R(x, 2, 2, 6, 6, '#b8ffcc'); });
  TEX.led_off = () => strip(1, x => R(x, 0, 0, 16, 16, '#5a1010'));
  const cb = (o, s, c, f) => ({ o, s, c, f }); // c — цвет палитры, f — материал граней ({ north: 'hub' } или строка для всех граней)
  // плоская пиксельная картинка → детали (соседние пиксели одного цвета в строке сливаются)
  function sheet(g, W, H, plane, off, thick) {
    const out = [];
    for (let j = 0; j < H; j++) {
      let i = 0;
      while (i < W) {
        const c = g(i, j); if (c < 0) { i++; continue; }
        let e = i + 1; while (e < W && g(e, j) === c) e++;
        if (plane === 'xy') out.push(cb([off[0] + i, off[1] + (H - 1 - j), off[2]], [e - i, 1, thick], c));
        else out.push(cb([off[0] + i, off[1], off[2] + j], [e - i, thick, 1], c));
        i = e;
      }
    }
    return out;
  }
  // шестерёнка/диск пилы: зубцы по кругу; cols = [основной, светлый, тёмный]
  const wheel = (ang, R0, R1, hole, teeth, N, cols, spokes) => (i, j) => {
    const c = N / 2, dx = i + 0.5 - c, dy = j + 0.5 - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - ang, tooth = Math.cos(a * teeth) > -0.2;
    if (r > (tooth ? R1 : R0) || r < hole) return -1;
    if (spokes && r > hole + 1.3 && r < R0 - 1.6 && Math.cos(a * spokes) < -0.25) return -1; // окна между спицами
    const lit = (-dx - dy) / (r + 0.01);
    if (r < hole + 1.3) return cols[2];
    return r > R0 - 1.6 ? (lit > 0.3 ? cols[1] : lit < -0.3 ? cols[2] : cols[0]) : cols[0];
  };
  // лопасти: n штук, вдоль от a0 до a1, ширина w; парус (sail) и перекладина (spar)
  const blades = (ang, N, n, a0, a1, w, sail, spar, hubc, twist) => (i, j) => {
    const c = N / 2, dx = i + 0.5 - c, dy = j + 0.5 - c, r = Math.hypot(dx, dy);
    if (r < 1.5) return hubc;
    for (let k = 0; k < n; k++) {
      const t = ang + k * 2 * Math.PI / n + (twist || 0) * r, al = dx * Math.cos(t) + dy * Math.sin(t), pe = -dx * Math.sin(t) + dy * Math.cos(t);
      if (al < a0 || al > a1) continue;
      if (spar >= 0 && Math.abs(pe) < 0.55) return spar;
      if (pe > (spar >= 0 ? 0.55 : -0.9) && pe < w) return Array.isArray(sail) ? sail[Math.round(al) % 2] : sail;
    }
    return -1;
  };
  const legs = (h, ins, c) => [[-8 + ins, -8 + ins], [6 - ins, -8 + ins], [-8 + ins, 6 - ins], [6 - ins, 6 - ins]].map(([x, z]) => cb([x, 0, z], [2, h, 2], c));
  const MODEL = {
    gear: f => sheet(wheel(f ? Math.PI / 8 : 0, 5.6, 7.9, 1.2, 8, 16, [0, 1, 2], 4), 16, 16, 'xy', [-8, 0, -1.5], 3).concat([cb([-1, 7, -8], [2, 2, 16], 5)]),
    motor: () => [cb([-7, 0, -6], [14, 2, 12], 3), cb([-6, 2, -4], [12, 10, 8], 4), cb([-6, 3, -5], [12, 8, 10], 4), cb([-2, 1.5, -5.5], [4, 11, 11], 7), cb([4, 2.5, -5.2], [1, 9, 10.4], 3), cb([-5, 2.5, -5.2], [1, 9, 10.4], 3), cb([-1, 6, -8], [2, 2, 3], 5), cb([-3, 4, -9], [6, 6, 1], 0, { north: 'hub', south: 'hub' }), cb([2, 12, -1], [2, 1, 2], null, 'led')],
    crusher: () => legs(4, 0, 3).concat([cb([-8, 4, -8], [16, 10, 2], 8, { north: 'hz' }), cb([-8, 4, 6], [16, 10, 2], 8, { south: 'hz' }), cb([-8, 4, -6], [2, 10, 12], 8, { west: 'hz' }), cb([6, 4, -6], [2, 10, 12], 8, { east: 'hz' }), cb([-6, 4, -6], [12, 1, 12], 9),
      cb([-6, 9, -5], [12, 4, 4], 4, { up: 'roll' }), cb([-6, 10, -6], [12, 2, 6], 4), cb([-6, 9, 1], [12, 4, 4], 4, { up: 'roll' }), cb([-6, 10, 0], [12, 2, 6], 4)]),
    drill: () => legs(9, 1, 3).concat([cb([-6, 9, -6], [12, 7, 12], 10, { north: 'dside', south: 'dside', east: 'dside', west: 'dside' }), cb([-2, 16, -2], [4, 1, 4], 0), cb([-3, 5, -3], [6, 4, 6], null, 'bit'), cb([-2, 2, -2], [4, 3, 4], null, 'bit'), cb([-1, 0, -1], [2, 2, 2], null, 'bit')]),
    fan: f => [cb([-8, 0, -8], [16, 5, 2], 4), cb([-8, 0, 6], [16, 5, 2], 4), cb([-8, 0, -6], [2, 5, 12], 4), cb([6, 0, -6], [2, 5, 12], 4), cb([-6, 0, -6], [12, 1, 12], 3), cb([-1, 1, -1], [2, 2, 2], 0)]
      .concat(sheet(blades(f ? Math.PI / 4 : 0, 12, 4, 0.8, 5.9, 2, [5, 14], -1, 0, 0.12), 12, 12, 'xz', [-6, 3, -6], 1))
      .concat([-5, -2, 1, 4].map(x => cb([x, 5, -6], [1, 1, 12], 3))),
    saw: f => legs(10, 0, 12).concat([cb([-8, 10, -8], [16, 2, 7], 11), cb([-8, 10, 1], [16, 2, 7], 11), cb([-1, 10.5, -1.5], [2, 2, 3], 3)])
      .concat(sheet(wheel(f ? Math.PI / 16 : 0, 5.6, 6.9, 1.2, 16, 14, [5, 14, 4]), 14, 14, 'xy', [-7, 5, -0.5], 1)),
    smelter: () => [cb([-8, 0, -8], [16, 13, 16], 4, { north: 'sm', south: 'sm', east: 'sm', west: 'sm', up: 'smtop', down: 'smtop' }), cb([2, 13, 2], [4, 6, 4], 12), cb([1.5, 18, 1.5], [5, 1, 5], 9)],
    collector: () => [cb([-8, 10, -8], [16, 6, 2], 4, { north: 'col' }), cb([-8, 10, 6], [16, 6, 2], 4, { south: 'col' }), cb([-8, 10, -6], [2, 6, 12], 4, { west: 'col' }), cb([6, 10, -6], [2, 6, 12], 4, { east: 'col' }), cb([-6, 10, -6], [12, 1, 12], 9), cb([-5, 5, -5], [10, 5, 10], 4), cb([-2, 0, -2], [4, 5, 4], 3)],
    windmill: f => [cb([-2, 0, -2], [4, 15, 4], 12), cb([-2.5, 13, -3.5], [5, 4, 6], 11), cb([-2, 14, -5.5], [4, 4, 2], 2)]
      .concat(sheet(blades(f ? Math.PI / 4 : 0, 26, 4, 1.4, 12.6, 4, [13, 14], 12, 2), 26, 26, 'xy', [-13, 3, -6.5], 1)),
    solar_panel: () => [cb([-3, 0, -3], [6, 1, 6], 3), cb([-1, 1, -1], [2, 5, 2], 4), cb([-8, 6, -8], [16, 2, 16], 5, { up: 'solar' })],
    wire: conn => {
      // узел посередине; концы — только к тем сторонам, где есть сосед (ни одного — просто узел)
      const c = [conn ? cb([-1.5, 0, -1.5], [3, 1.6, 3], 2) : cb([-2, 0, -2], [4, 2, 4], 2)], arm = (o, s) => c.push(cb(o, s, 6));
      if (conn & 1) arm([-1, 0, -8], [2, 1, 6.5]); if (conn & 4) arm([-1, 0, 1.5], [2, 1, 6.5]); if (conn & 2) arm([1.5, 0, -1], [6.5, 1, 2]); if (conn & 8) arm([-8, 0, -1], [6.5, 1, 2]);
      return c;
    },
    lamp: () => [cb([-2, 0, -2], [4, 3, 4], 4), cb([-1.5, 3, -1.5], [3, 1, 3], 5), cb([-3, 4, -3], [6, 6, 6], null, 'bulb'), cb([-2, 10, -2], [4, 1, 4], null, 'bulb')]
  };
  MM.MODEL = MODEL;
  const FULL = [[-8, 0, -8], [16, 16, 16]];
  const BL = {
    gear: { name: 'Шестерёнка', frames: true, dir: true, n: 4, rec: [['minecraft:iron_ingot', 2], ['minecraft:copper_ingot', 1]] },
    motor: { name: 'Мотор', dir: true, mats: { hub: 'motor_top', led: 'led_off' }, on: { hub: 'motor_top_spin', led: 'led_on' }, rec: [['minecraft:iron_ingot', 3], ['minecraft:redstone', 2], ['mchub:gear', 1]] },
    crusher: { name: 'Дробилка', mats: { hz: 'crusher_side', roll: 'crusher_top' }, on: { roll: 'crusher_top_spin' }, rec: [['minecraft:iron_ingot', 3], ['minecraft:flint', 2], ['mchub:gear', 2]] },
    drill: { name: 'Бур', mats: { dside: 'drill_side', bit: 'drill_bit' }, on: { bit: 'drill_bit_spin' }, rec: [['minecraft:iron_ingot', 3], ['minecraft:diamond', 1], ['mchub:gear', 2]] },
    fan: { name: 'Вентилятор', frames: true, coll: [[-8, 0, -8], [16, 6, 16]], rec: [['minecraft:iron_ingot', 2], ['minecraft:feather', 2], ['mchub:gear', 1]] },
    saw: { name: 'Пила', frames: true, dir: true, coll: [[-8, 0, -8], [16, 12, 16]], rec: [['minecraft:iron_ingot', 2], ['minecraft:iron_axe', 1], ['mchub:gear', 1]] },
    smelter: { name: 'Электропечь', mats: { sm: 'smelter_side', smtop: 'smelter_top' }, on: { sm: 'smelter_side_on' }, light: 13, rec: [['minecraft:furnace', 1], ['minecraft:iron_ingot', 2], ['minecraft:redstone', 1], ['mchub:gear', 1]] },
    collector: { name: 'Сборщик', mats: { col: 'collector_side' }, on: { col: 'collector_side_on' }, rec: [['minecraft:hopper', 1], ['minecraft:iron_ingot', 1], ['mchub:gear', 1]] },
    windmill: { name: 'Ветряк', frames: true, dir: true, coll: [[-3, 0, -3], [6, 16, 6]], rec: [['minecraft:stick', 4], ['minecraft:paper', 3], ['minecraft:iron_ingot', 1]] },
    solar_panel: { name: 'Солнечная панель', mats: { solar: 'solar_top' }, coll: [[-8, 0, -8], [16, 8, 16]], rec: [['minecraft:glass', 3], ['minecraft:lapis_lazuli', 2], ['minecraft:iron_ingot', 1], ['minecraft:redstone', 1]] },
    wire: { name: 'Провод', conn: true, coll: [[-8, 0, -8], [16, 1, 16]], sel: [[-8, 0, -8], [16, 2, 16]], n: 8, rec: [['minecraft:copper_ingot', 1], ['minecraft:string', 1]] },
    lamp: { name: 'Электролампа', mats: { bulb: 'lamp_off' }, on: { bulb: 'lamp_on' }, light: 15, coll: [[-3, 0, -3], [6, 11, 6]], rec: [['minecraft:glowstone_dust', 2], ['minecraft:glass', 1], ['minecraft:copper_ingot', 1]] }
  };
  MM.BL = BL;
  const HAS_ON = k => k !== 'wire' && k !== 'solar_panel';
  const tile = n => 'mchub_m_' + n;
  const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];
  function cubeJSON(q) {
    const uv = {};
    for (const fc of FACES) {
      const m = typeof q.f === 'string' ? q.f : q.f && q.f[fc];
      if (m) uv[fc] = { uv: [0, 0], uv_size: [16, 16], material_instance: m };
      else { const k = q.c == null ? 4 : q.c; uv[fc] = { uv: [(k % 4) * 4, (k >> 2) * 4], uv_size: [4, 4] }; }
    }
    return { origin: q.o, size: q.s, uv };
  }
  const geoJSON = (id, cubes) => ({ format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.' + id, texture_width: 16, texture_height: 16, visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] }, bones: [{ name: 'b', pivot: [0, 0, 0], cubes: cubes.map(cubeJSON) }] }] });
  // модель для картинок в приложении: { cubes, mats } — кубики в пикселях и материалы граней
  MM.model = (k, on, f, conn) => {
    const b = BL[k], mats = Object.assign({}, b.mats || {}, on ? b.on || {} : {});
    return { cubes: MODEL[k](b.conn ? conn || 0 : f ? 1 : 0), mats };
  };
  // деталь одного блока: файлы блока и моделей, рецепт, картинки, название
  function blockPart(k) {
    const b = BL[k], id = 'mchub:' + k, bp = {}, rp = {}, terrain = {}, flip = [];
    const gname = v => 'mchub_m_' + k + (v ? '_' + v : '');
    const variants = b.conn ? [...Array(16).keys()].map(n => ['c' + n, MODEL[k](n)]) : b.frames ? [['f0', MODEL[k](0)], ['f1', MODEL[k](1)]] : [['', MODEL[k](0)]];
    for (const [v, cubes] of variants) rp['models/blocks/' + gname(v) + '.geo.json'] = J(geoJSON(gname(v), cubes));
    const mats = over => { const m = { '*': { texture: tile('pal'), render_method: 'opaque' } }, all = Object.assign({}, b.mats || {}, over || {}); for (const n in all) m[n] = { texture: tile(all[n]), render_method: 'opaque' }; return m; };
    const coll = b.coll || FULL, sel = b.sel || coll;
    const comps = {
      'minecraft:geometry': 'geometry.' + gname(variants[0][0]), 'minecraft:material_instances': mats(),
      'minecraft:collision_box': { origin: coll[0], size: coll[1] }, 'minecraft:selection_box': { origin: sel[0], size: sel[1] }, 'minecraft:light_dampening': 0,
      'minecraft:destructible_by_mining': { seconds_to_destroy: 1.2 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 6 }, 'minecraft:map_color': '#7b8491'
    };
    const desc = { identifier: id, menu_category: { category: 'construction' } }, states = {}, perms = [];
    if (HAS_ON(k)) states['mchub:on'] = [false, true];
    if (b.frames) { states['mchub:f'] = [0, 1]; perms.push({ condition: "q.block_state('mchub:f') == 1", components: { 'minecraft:geometry': 'geometry.' + gname('f1') } }); }
    if (b.conn) { states['mchub:conn'] = [...Array(16).keys()]; for (let n = 1; n < 16; n++) perms.push({ condition: "q.block_state('mchub:conn') == " + n, components: { 'minecraft:geometry': 'geometry.' + gname('c' + n) } }); }
    if (b.on || b.light) { const pc = {}; if (b.on) pc['minecraft:material_instances'] = mats(b.on); if (b.light) pc['minecraft:light_emission'] = b.light; perms.push({ condition: "q.block_state('mchub:on')", components: pc }); }
    if (b.dir) {
      desc.traits = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
      for (const [d, r] of [['south', 180], ['east', 270], ['west', 90]]) perms.push({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, r, 0] } } });
    }
    if (Object.keys(states).length) desc.states = states;
    const blk = { description: desc, components: comps }; if (perms.length) blk.permutations = perms;
    bp['blocks/mchub_m_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:block': blk });
    bp['recipes/mchub_m_' + k + '.json'] = J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id + '_recipe' }, tags: ['crafting_table'], ingredients: b.rec.map(([it, c]) => ({ item: it, count: c })), result: { item: id, count: b.n || 1 } } });
    const used = new Set(['pal'].concat(Object.values(b.mats || {}), Object.values(b.on || {})));
    for (const t of used) {
      const cv = MM.tex(t);
      rp['textures/blocks/' + tile(t) + '.png'] = MC.canvasPNG(cv);
      terrain[tile(t)] = { textures: 'textures/blocks/' + tile(t) };
      if (cv.height > 16) flip.push({ flipbook_texture: 'textures/blocks/' + tile(t), atlas_tile: tile(t), ticks_per_frame: 2, frames: [...Array(cv.height / 16).keys()] });
    }
    return { id: 'mach:' + k, bp, rp, terrain, flip, blocks: { [id]: { sound: 'metal' } }, lang: ['tile.' + id + '.name=' + b.name] };
  }
  MM.blockPart = blockPart;
  // для картинок в приложении: первый кадр каждой текстуры как обычный блок 'mach_<имя>'
  for (const n in TEX) { const src = MM.tex(n), c = MC.canvas(16, 16); c.getContext('2d').drawImage(src, 0, 0); MC.tex.put('mach_' + n, c); }

  // ---------- скрипт: сила от мотора/ветряка/солнца идёт по шестерёнкам и проводам к машинам ----------
  function MACHINES() {
    const ON = 'mchub:on';
    const SRC = { 'mchub:motor': 1, 'mchub:windmill': 1, 'mchub:solar_panel': 1 };
    const COND = { 'mchub:gear': 1, 'mchub:wire': 1 };
    const USE = { 'mchub:crusher': 1, 'mchub:drill': 1, 'mchub:fan': 1, 'mchub:lamp': 1, 'mchub:saw': 1, 'mchub:smelter': 1, 'mchub:collector': 1 };
    const MACH = { 'mchub:gear': 1, 'mchub:motor': 1, 'mchub:crusher': 1, 'mchub:drill': 1, 'mchub:fan': 1, 'mchub:windmill': 1, 'mchub:solar_panel': 1, 'mchub:wire': 1, 'mchub:lamp': 1, 'mchub:saw': 1, 'mchub:smelter': 1, 'mchub:collector': 1 };
    const HASON = { 'mchub:gear': 1, 'mchub:motor': 1, 'mchub:windmill': 1, 'mchub:crusher': 1, 'mchub:drill': 1, 'mchub:fan': 1, 'mchub:lamp': 1, 'mchub:saw': 1, 'mchub:smelter': 1, 'mchub:collector': 1 };
    const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const KEY = 'mchub_machines', S = new Map();
    const kk = (d, x, y, z) => d + '|' + x + '|' + y + '|' + z;
    let dirty = false;
    system.runTimeout(() => {
      const s = safe(() => world.getDynamicProperty(KEY));
      if (typeof s === 'string' && s) for (const t of s.split(';')) { const a = t.split(','); if (a.length === 5) S.set(kk(a[0], +a[1], +a[2], +a[3]), { d: a[0], x: +a[1], y: +a[2], z: +a[3], t: a[4] }); }
    }, 20);
    const save = () => { if (!dirty) return; dirty = false; safe(() => world.setDynamicProperty(KEY, [...S.values()].slice(0, 400).map(m => [m.d, m.x, m.y, m.z, m.t].join(',')).join(';'))); };
    const add = (d, x, y, z, t) => { const k = kk(d, x, y, z); if (!S.has(k)) { S.set(k, { d, x, y, z, t }); dirty = true; } };
    const HINT = {
      'mchub:motor': 'Мотор: поставь рядом рычаг и включи его (или кнопку, блок редстоуна). Мотор закрутится и передаст силу шестерёнкам.',
      'mchub:gear': 'Шестерёнки передают силу дальше. Ставь их цепочкой вплотную: мотор → шестерёнки → машина.',
      'mchub:crusher': 'Дробилка: соедини её с мотором шестерёнками и кидай сверху булыжник, руду, кости, сахарный тростник…',
      'mchub:drill': 'Бур: соедини с мотором шестерёнками — он сам копает шахту вниз и выкидывает руду рядом с собой.',
      'mchub:fan': 'Вентилятор: соедини с мотором — он поднимает вверх всё, что над ним (до 8 блоков). Присядь, чтобы спуститься.',
      'mchub:windmill': 'Ветряк крутится сам на высоте 55+ блоков, если над ним открытое небо. Соедини его проводами или шестерёнками с машинами.',
      'mchub:solar_panel': 'Солнечная панель даёт энергию днём под открытым небом.',
      'mchub:wire': 'Провода передают энергию, как шестерёнки. Ставь их вплотную друг к другу.',
      'mchub:lamp': 'Электролампа горит, когда к ней приходит энергия: от мотора, ветряка или солнечной панели.',
      'mchub:saw': 'Пила: соедини с мотором шестерёнками и кидай сверху брёвна — получишь 6 досок из бревна, а из доски — палки.',
      'mchub:smelter': 'Электропечь: соедини с мотором — она плавит руду, песок, булыжник и жарит еду, которую бросишь сверху. Без угля!',
      'mchub:collector': 'Сборщик: соедини с мотором и поставь рядом сундук — он соберёт все вещи вокруг (8 блоков) и сложит в сундук.'
    };
    const told = new Set();
    // правило: механизмы нельзя ставить на землю (земля, трава, грядка, тропинка) и на листву; на доски, камень и другие блоки — можно
    const GROUND = /(^|:)(dirt|coarse_dirt|rooted_dirt|dirt_with_roots|grass_block|grass|podzol|mycelium|farmland|grass_path|dirt_path|mud)$|leaves/;
    const creative = p => { const g = safe(() => p.getGameMode()); if (g !== undefined && g !== null) return /creative/i.test(String(g)); return !!safe(() => p.matches({ gameMode: 'creative' }), false); };
    try {
      world.afterEvents.playerPlaceBlock.subscribe(ev => {
        const b = ev.block, id = b && b.typeId; if (!id) return;
        if (MACH[id]) {
          const L = b.location, under = blockAt(b.dimension, L.x, L.y - 1, L.z);
          if (under && GROUND.test(under.typeId)) {
            try { b.setType('minecraft:air'); } catch (e) { return; }
            const p = ev.player;
            if (p && !creative(p)) safe(() => p.getComponent('minecraft:inventory').container.addItem(new ItemStack(id, 1)));
            if (p) { bar(p, '§cНа землю и листву ставить нельзя — поставь на доски, камень или другой блок'); snd(p, 'note.bass', 0.6); }
            return;
          }
        }
        if (SRC[id]) add(b.dimension.id, b.location.x, b.location.y, b.location.z, id);
        if (MACH[id]) wnear(b.dimension, b.location.x, b.location.y, b.location.z);
        const p = ev.player; if (HINT[id] && p && !told.has(p.id + id)) { told.add(p.id + id); say(p, '§6[MC HUB]§r ' + HINT[id]); }
      });
    } catch (e) { }
    const st = (b, n) => safe(() => b.permutation.getState(n));
    try { world.afterEvents.playerBreakBlock.subscribe(ev => { const b = ev.block; if (b) system.runTimeout(() => wnear(b.dimension, b.location.x, b.location.y, b.location.z), 1); }); } catch (e) { }
    // провод: какие соседи — механизмы (С=1, В=2, Ю=4, З=8), такая и форма провода
    const SIDES = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
    function wconn(d, x, y, z) {
      const b = blockAt(d, x, y, z); if (!b || b.typeId !== 'mchub:wire') return;
      let c = 0; for (const [a, e, bit] of SIDES) { const n = blockAt(d, x + a, y, z + e); if (n && MACH[n.typeId]) c |= bit; }
      if (st(b, 'mchub:conn') !== c) try { b.setPermutation(b.permutation.withState('mchub:conn', c)); } catch (e) { }
    }
    const wnear = (d, x, y, z) => { wconn(d, x, y, z); for (const [a, e] of SIDES) wconn(d, x + a, y, z + e); };
    function POWER(b) {
      const id = b.typeId;
      if (id === 'minecraft:redstone_block' || id === 'minecraft:redstone_torch' || id === 'minecraft:powered_repeater' || id === 'minecraft:powered_comparator' || id === 'minecraft:lit_redstone_lamp') return true;
      if (id === 'minecraft:lever') return st(b, 'open_bit') === true;
      if (/button$/.test(id)) return st(b, 'button_pressed_bit') === true;
      if (id === 'minecraft:observer') return st(b, 'powered_bit') === true;
      if (id === 'minecraft:redstone_wire' || /pressure_plate$|daylight_detector/.test(id)) return (st(b, 'redstone_signal') || 0) > 0;
      return false;
    }
    function powered(m, d, b) {
      if (m.t === 'mchub:motor') {
        const rp = safe(() => b.getRedstonePower()); if (typeof rp === 'number' && rp > 0) return true;
        for (const [a, c, e] of N6) { const n = blockAt(d, m.x + a, m.y + c, m.z + e); if (n && POWER(n)) return true; }
        return false;
      }
      if (String(d.id).indexOf('overworld') < 0) return false;
      if (m.t === 'mchub:windmill') return m.y >= 55 && skyAbove(d, m.x, m.y, m.z);
      if (m.t === 'mchub:solar_panel') return !isNight() && skyAbove(d, m.x, m.y, m.z);
      return false;
    }
    function setOn(p, v) {
      const b = blockAt(p.d, p.x, p.y, p.z); if (!b || !HASON[b.typeId]) return;
      try { if (b.permutation.getState(ON) !== v) b.setPermutation(b.permutation.withState(ON, v)); } catch (e) { }
    }
    const near = (d, l, r) => players().filter(p => p.dimension.id === d.id && Math.hypot(p.location.x - l.x, p.location.y - l.y, p.location.z - l.z) < r);
    const outSpot = u => { for (const [a, e] of N4) if (isAir(blockAt(u.d, u.x + a, u.y, u.z + e))) return { x: u.x + a + 0.5, y: u.y + 0.2, z: u.z + e + 0.5 }; return { x: u.x + 0.5, y: u.y + 1.5, z: u.z + 0.5 }; };
    const give = (u, id, n) => { try { u.d.spawnItem(new ItemStack(id, Math.max(1, Math.min(64, n))), outSpot(u)); return true; } catch (e) { return false; } };
    // дробилка: что сверху — перемалывает
    const CR = {
      'minecraft:cobblestone': ['minecraft:gravel', 1], 'minecraft:gravel': ['minecraft:sand', 1], 'minecraft:stone': ['minecraft:cobblestone', 1], 'minecraft:sandstone': ['minecraft:sand', 4],
      'minecraft:iron_ore': ['minecraft:raw_iron', 2], 'minecraft:gold_ore': ['minecraft:raw_gold', 2], 'minecraft:copper_ore': ['minecraft:raw_copper', 5], 'minecraft:coal_ore': ['minecraft:coal', 2],
      'minecraft:diamond_ore': ['minecraft:diamond', 2], 'minecraft:lapis_ore': ['minecraft:lapis_lazuli', 8], 'minecraft:redstone_ore': ['minecraft:redstone', 6], 'minecraft:emerald_ore': ['minecraft:emerald', 2],
      'minecraft:bone': ['minecraft:bone_meal', 4], 'minecraft:sugar_cane': ['minecraft:sugar', 2], 'minecraft:blaze_rod': ['minecraft:blaze_powder', 4], 'minecraft:glowstone': ['minecraft:glowstone_dust', 4],
      'minecraft:wheat': ['minecraft:bread', 1], 'minecraft:clay': ['minecraft:clay_ball', 4], 'minecraft:flint': ['minecraft:gunpowder', 1],
      'mchub:ruby_ore': ['mchub:ruby', 2], 'mchub:deepslate_ruby_ore': ['mchub:ruby', 2], 'mchub:sapphire_ore': ['mchub:sapphire', 2], 'mchub:deepslate_sapphire_ore': ['mchub:sapphire', 2], 'mchub:amethyst_ore': ['mchub:amethyst', 2], 'mchub:deepslate_amethyst_ore': ['mchub:amethyst', 2]
    };
    function crush(u) {
      const c = { x: u.x + 0.5, y: u.y + 1.2, z: u.z + 0.5 };
      for (const e of safe(() => u.d.getEntities({ type: 'minecraft:item', location: c, maxDistance: 1.2 }), [])) {
        const l = e.location; if (Math.abs(l.x - c.x) > 0.6 || Math.abs(l.z - c.z) > 0.6 || l.y < u.y + 0.45 || l.y > u.y + 2) continue; // только то, что лежит на этой машине
        const s = safe(() => e.getComponent('minecraft:item').itemStack); if (!s) continue;
        const r = CR[s.typeId]; if (!r) continue;
        const n = s.amount * r[1];
        try { e.remove(); } catch (x) { try { e.kill(); } catch (y) { continue; } }
        give(u, r[0], n); ptc(u.d, 'mchub:sand_grain', c);
        for (const p of near(u.d, c, 12)) snd(p, 'dig.gravel', 0.8);
        return;
      }
    }
    // общий «конвейер»: забрать предметы, лежащие сверху машины, и выдать результат рядом
    function processTop(u, fn, fx) {
      const c = { x: u.x + 0.5, y: u.y + 1.2, z: u.z + 0.5 };
      for (const e of safe(() => u.d.getEntities({ type: 'minecraft:item', location: c, maxDistance: 1.2 }), [])) {
        const l = e.location; if (Math.abs(l.x - c.x) > 0.6 || Math.abs(l.z - c.z) > 0.6 || l.y < u.y + 0.45 || l.y > u.y + 2) continue; // только то, что лежит на этой машине
        const s = safe(() => e.getComponent('minecraft:item').itemStack); if (!s) continue;
        const r = fn(s.typeId); if (!r) continue;
        try { e.remove(); } catch (x) { try { e.kill(); } catch (y) { continue; } }
        let n = s.amount * r[1]; while (n > 0) { give(u, r[0], Math.min(64, n)); n -= 64; }
        ptc(u.d, fx, c); return true;
      }
      return false;
    }
    const WOOD = /^minecraft:(stripped_)?(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak)_(log|wood)$/;
    const sawIt = id => {
      const m = id.match(WOOD); if (m) return ['minecraft:' + m[2] + '_planks', 6];
      const n = id.match(/^minecraft:(stripped_)?(crimson|warped)_(stem|hyphae)$/); if (n) return ['minecraft:' + n[2] + '_planks', 6];
      if (/^minecraft:\w+_planks$/.test(id)) return ['minecraft:stick', 2];
      if (id === 'minecraft:bamboo_block') return ['minecraft:bamboo_planks', 3];
      if (id === 'minecraft:melon_block') return ['minecraft:melon_slice', 9];
      return null;
    };
    const SM = {
      'minecraft:raw_iron': 'minecraft:iron_ingot', 'minecraft:raw_gold': 'minecraft:gold_ingot', 'minecraft:raw_copper': 'minecraft:copper_ingot',
      'minecraft:iron_ore': 'minecraft:iron_ingot', 'minecraft:gold_ore': 'minecraft:gold_ingot', 'minecraft:copper_ore': 'minecraft:copper_ingot', 'minecraft:deepslate_iron_ore': 'minecraft:iron_ingot', 'minecraft:deepslate_gold_ore': 'minecraft:gold_ingot',
      'minecraft:sand': 'minecraft:glass', 'minecraft:red_sand': 'minecraft:glass', 'minecraft:cobblestone': 'minecraft:stone', 'minecraft:stone': 'minecraft:smooth_stone', 'minecraft:cobbled_deepslate': 'minecraft:deepslate',
      'minecraft:clay_ball': 'minecraft:brick', 'minecraft:clay': 'minecraft:hardened_clay', 'minecraft:netherrack': 'minecraft:netherbrick', 'minecraft:wet_sponge': 'minecraft:sponge', 'minecraft:cactus': 'minecraft:green_dye', 'minecraft:kelp': 'minecraft:dried_kelp',
      'minecraft:beef': 'minecraft:cooked_beef', 'minecraft:porkchop': 'minecraft:cooked_porkchop', 'minecraft:chicken': 'minecraft:cooked_chicken', 'minecraft:mutton': 'minecraft:cooked_mutton', 'minecraft:rabbit': 'minecraft:cooked_rabbit',
      'mchub:ruby_ore': 'mchub:ruby', 'mchub:deepslate_ruby_ore': 'mchub:ruby', 'mchub:sapphire_ore': 'mchub:sapphire', 'mchub:deepslate_sapphire_ore': 'mchub:sapphire', 'mchub:amethyst_ore': 'mchub:amethyst', 'mchub:deepslate_amethyst_ore': 'mchub:amethyst',
      'minecraft:cod': 'minecraft:cooked_cod', 'minecraft:salmon': 'minecraft:cooked_salmon', 'minecraft:potato': 'minecraft:baked_potato', 'minecraft:chorus_fruit': 'minecraft:popped_chorus_fruit'
    };
    const smeltIt = id => SM[id] ? [SM[id], 1] : WOOD.test(id) ? ['minecraft:charcoal', 1] : null;
    // сборщик: тянет вещи вокруг и кладёт в сундук рядом
    function collect(u) {
      let box = null;
      for (const [a, c, e] of N6) { const n = blockAt(u.d, u.x + a, u.y + c, u.z + e); if (n && /chest|barrel/.test(n.typeId)) { const inv = safe(() => n.getComponent('minecraft:inventory').container); if (inv) { box = inv; break; } } }
      const c = { x: u.x + 0.5, y: u.y + 0.5, z: u.z + 0.5 };
      for (const e of safe(() => u.d.getEntities({ type: 'minecraft:item', location: c, maxDistance: 8 }), []).slice(0, 12)) {
        if (box) {
          if (safe(() => box.emptySlotsCount, 1) <= 0) { for (const p of near(u.d, c, 10)) bar(p, '§eСундук у сборщика полный'); return; }
          const s = safe(() => e.getComponent('minecraft:item').itemStack); if (!s) continue;
          const left = safe(() => box.addItem(s), s); if (left && left.amount === s.amount) continue;
          const l = e.location; ptc(u.d, 'mchub:sparkle', l);
          try { e.remove(); } catch (x) { try { e.kill(); } catch (y) { } }
          if (left) safe(() => u.d.spawnItem(left, { x: u.x + 0.5, y: u.y + 1.2, z: u.z + 0.5 }));
        } else safe(() => e.teleport({ x: c.x, y: u.y + 1.1, z: c.z }));
      }
    }
    // бур: копает шахту вниз и выкидывает добычу рядом
    const DEPTH = new Map();
    const DROP = {
      'minecraft:stone': 'minecraft:cobblestone', 'minecraft:deepslate': 'minecraft:cobbled_deepslate', 'minecraft:grass_block': 'minecraft:dirt', 'minecraft:mycelium': 'minecraft:dirt', 'minecraft:podzol': 'minecraft:dirt',
      'minecraft:coal_ore': 'minecraft:coal', 'minecraft:deepslate_coal_ore': 'minecraft:coal', 'minecraft:iron_ore': 'minecraft:raw_iron', 'minecraft:deepslate_iron_ore': 'minecraft:raw_iron',
      'minecraft:copper_ore': ['minecraft:raw_copper', 3], 'minecraft:deepslate_copper_ore': ['minecraft:raw_copper', 3], 'minecraft:gold_ore': 'minecraft:raw_gold', 'minecraft:deepslate_gold_ore': 'minecraft:raw_gold',
      'minecraft:diamond_ore': 'minecraft:diamond', 'minecraft:deepslate_diamond_ore': 'minecraft:diamond', 'minecraft:emerald_ore': 'minecraft:emerald', 'minecraft:deepslate_emerald_ore': 'minecraft:emerald',
      'minecraft:lapis_ore': ['minecraft:lapis_lazuli', 5], 'minecraft:deepslate_lapis_ore': ['minecraft:lapis_lazuli', 5],
      'minecraft:redstone_ore': ['minecraft:redstone', 4], 'minecraft:lit_redstone_ore': ['minecraft:redstone', 4], 'minecraft:deepslate_redstone_ore': ['minecraft:redstone', 4], 'minecraft:lit_deepslate_redstone_ore': ['minecraft:redstone', 4],
      'minecraft:clay': ['minecraft:clay_ball', 4], 'minecraft:glowstone': ['minecraft:glowstone_dust', 3],
      'mchub:ruby_ore': 'mchub:ruby', 'mchub:deepslate_ruby_ore': 'mchub:ruby', 'mchub:sapphire_ore': 'mchub:sapphire', 'mchub:deepslate_sapphire_ore': 'mchub:sapphire', 'mchub:amethyst_ore': 'mchub:amethyst', 'mchub:deepslate_amethyst_ore': 'mchub:amethyst',
      'mchub:ruby_crystal': ['mchub:ruby', 2], 'mchub:sapphire_crystal': ['mchub:sapphire', 2], 'mchub:amethyst_crystal': ['mchub:amethyst', 2]
    };
    const STOP = /water|lava|bedrock|barrier|portal|command_block|structure|chest|barrel|shulker|furnace|hopper|dispenser|dropper|spawner|^mchub:(?!(deepslate_)?(ruby|sapphire|amethyst)_(ore|crystal)$)/;
    const NODROP = /grass$|short_grass|tall_grass|tallgrass|fern|flower|leaves|vine|snow_layer|deadbush|seagrass|kelp|torch|rail|carpet|button|lever|pressure_plate|sign|ice$/;
    function drill(u) {
      const k = kk(u.d.id, u.x, u.y, u.z); let y = DEPTH.get(k); if (y === undefined) y = u.y - 1;
      for (let i = 0; i < 96 && y > -64; i++, y--) {
        const b = blockAt(u.d, u.x, y, u.z); if (!b) return;
        if (isAir(b)) continue;
        const id = b.typeId;
        if (STOP.test(id)) {
          DEPTH.set(k, y);
          if (!DEPTH.has(k + '!')) { DEPTH.set(k + '!', 1); for (const p of near(u.d, u, 16)) bar(p, '§eБур остановился: внизу ' + (/water/.test(id) ? 'вода' : /lava/.test(id) ? 'лава' : /bedrock/.test(id) ? 'бедрок' : 'то, что нельзя ломать')); }
          return;
        }
        DEPTH.delete(k + '!');
        try { b.setType('minecraft:air'); } catch (e) { return; }
        if (!NODROP.test(id)) { const dr = DROP[id]; if (Array.isArray(dr)) give(u, dr[0], dr[1]); else give(u, dr || id, 1); }
        ptc(u.d, 'mchub:sand_grain', { x: u.x + 0.5, y: y + 0.6, z: u.z + 0.5 });
        for (const p of near(u.d, u, 12)) snd(p, 'dig.stone', 0.7);
        DEPTH.set(k, y - 1); return;
      }
      DEPTH.set(k, y);
    }
    // вентилятор: поднимает вверх всё, что над ним
    function fan(u) {
      const c = { x: u.x + 0.5, y: u.y + 4.5, z: u.z + 0.5 };
      for (const e of safe(() => u.d.getEntities({ location: c, maxDistance: 4.8 }), [])) {
        const l = e.location; if (Math.abs(l.x - c.x) > 0.95 || Math.abs(l.z - c.z) > 0.95 || l.y < u.y + 0.3 || l.y > u.y + 9) continue;
        if (e.typeId === 'minecraft:player') { if (!e.isSneaking) safe(() => e.applyKnockback(0, 0, 0, 0.36)); }
        else safe(() => e.applyImpulse({ x: 0, y: 0.08, z: 0 }));
      }
      if (T % 8 === 0) ptc(u.d, 'mchub:steam', { x: c.x, y: u.y + 1.1, z: c.z });
    }
    let lastOn = new Map(), users = [], cyc = 0;
    system.runInterval(() => {
      cyc++;
      const now = new Map(), us = new Map();
      for (const [k, m] of S) {
        const d = safe(() => world.getDimension(m.d)); if (!d) continue;
        let b; try { b = d.getBlock({ x: m.x, y: m.y, z: m.z }); } catch (e) { continue; }
        if (!b) continue;
        if (b.typeId !== m.t) { S.delete(k); dirty = true; continue; }
        if (!powered(m, d, b)) continue;
        now.set(k, { d, x: m.x, y: m.y, z: m.z });
        const q = [[m.x, m.y, m.z]], seen = new Set([k]); let guard = 0;
        while (q.length && guard++ < 160) {
          const [x, y, z] = q.shift();
          for (const [a, c, e] of N6) {
            const X = x + a, Y = y + c, Z = z + e, kn = kk(m.d, X, Y, Z); if (seen.has(kn)) continue; seen.add(kn);
            const n = blockAt(d, X, Y, Z); if (!n) continue; const id = n.typeId;
            if (COND[id]) { now.set(kn, { d, x: X, y: Y, z: Z }); q.push([X, Y, Z]); }
            else if (SRC[id]) q.push([X, Y, Z]);
            else if (USE[id]) { now.set(kn, { d, x: X, y: Y, z: Z }); us.set(kn, { d, x: X, y: Y, z: Z, t: id }); }
          }
        }
      }
      for (const [, p] of now) setOn(p, true);
      for (const [k, p] of lastOn) if (!now.has(k)) setOn(p, false);
      lastOn = now; users = [...us.values()];
      for (const u of users) {
        if (u.t === 'mchub:crusher') crush(u);
        else if (u.t === 'mchub:drill' && cyc % 2 === 0) drill(u);
        else if (u.t === 'mchub:saw') { if (processTop(u, sawIt, 'mchub:sand_grain')) for (const p of near(u.d, u, 12)) snd(p, 'step.wood', 1.4); }
        else if (u.t === 'mchub:smelter') { if (processTop(u, smeltIt, 'mchub:ember')) for (const p of near(u.d, u, 12)) snd(p, 'fire.fire', 1); else if (cyc % 4 === 0) ptc(u.d, 'mchub:ember', { x: u.x + 0.5, y: u.y + 1.1, z: u.z + 0.5 }); }
        else if (u.t === 'mchub:collector' && cyc % 2 === 0) collect(u);
      }
      save();
    }, 10);
    system.runInterval(() => { for (const u of users) if (u.t === 'mchub:fan') fan(u); }, 2);
    // вращение: кадры 0/1 меняются; у соседних шестерёнок кадры разные — зубец входит в зубец
    const FR = { 'mchub:gear': 1, 'mchub:windmill': 1, 'mchub:fan': 1, 'mchub:saw': 1 };
    let phase = 0;
    system.runInterval(() => {
      phase ^= 1;
      for (const [, p] of lastOn) {
        const b = blockAt(p.d, p.x, p.y, p.z); if (!b || !FR[b.typeId]) continue;
        const f = (((p.x + p.y + p.z) % 2) + 2 + phase) % 2;
        try { if (st(b, 'mchub:f') !== f) b.setPermutation(b.permutation.withState('mchub:f', f)); } catch (e) { }
      }
    }, 4);
    // раз в 10 секунд: найти моторы/ветряки/панели рядом с игроками (поставленные раньше) и выключить «застывшие» шестерёнки
    system.runInterval(() => {
      for (const p of players()) {
        const d = p.dimension, L = p.location, cx = Math.floor(L.x), cy = Math.floor(L.y), cz = Math.floor(L.z);
        for (let x = -6; x <= 6; x++) for (let y = -4; y <= 4; y++) for (let z = -6; z <= 6; z++) {
          const b = blockAt(d, cx + x, cy + y, cz + z); if (!b) continue; const id = b.typeId;
          if (SRC[id]) add(d.id, cx + x, cy + y, cz + z, id);
          if (id === 'mchub:wire') wconn(d, cx + x, cy + y, cz + z);
          if (HASON[id] && !lastOn.has(kk(d.id, cx + x, cy + y, cz + z)) && st(b, ON) === true) setOn({ d, x: cx + x, y: cy + y, z: cz + z }, false);
        }
      }
    }, 200);
  }
  const engine = () => ({ id: 'machines:engine', script: body(MACHINES), particles: ['mchub:sand_grain', 'mchub:steam', 'mchub:ember', 'mchub:sparkle'] });
  MM.engine = engine;

  // ---------- моды ----------
  const MODS = {
    'm-gears': {
      blocks: ['gear', 'motor', 'crusher', 'drill', 'fan', 'saw', 'smelter', 'collector'],
      hello: 'Шестерёнки и моторы: блоки в творческом инвентаре («Конструкции» или поиск «Шестерёнка», «Мотор»). Мотор + рычаг → шестерёнки → дробилка, бур, вентилятор, пила, электропечь или сборщик. Ставь на доски или камень, не на землю.',
      how: 'Где взять: творческий инвентарь, раздел «Конструкции», или поиск по словам «Шестерёнка», «Мотор», «Дробилка», «Бур», «Вентилятор», «Пила», «Электропечь», «Сборщик». В выживании — верстак: шестерёнки ×4 = 2 железа + медь; мотор = 3 железа + 2 редстоуна + шестерёнка; дробилка = 3 железа + 2 кремня + 2 шестерёнки; бур = 3 железа + алмаз + 2 шестерёнки; вентилятор = 2 железа + 2 пера + шестерёнка; пила = 2 железа + железный топор + шестерёнка; электропечь = печка + 2 железа + редстоун + шестерёнка; сборщик = воронка + железо + шестерёнка. Ставить можно на доски, камень и любые блоки, кроме земли и листвы. Как собрать: мотор, рядом включённый рычаг, от мотора цепочка шестерёнок вплотную, в конце — машина. Дробилка мелет то, что бросишь сверху (булыжник → гравий → песок, руда → слитки ×2). Бур копает шахту вниз и выкидывает руду рядом. Вентилятор поднимает вверх. Пила режет брёвна на 6 досок. Электропечь плавит руду, песок, булыжник и жарит еду без угля. Сборщик собирает вещи вокруг и кладёт в сундук рядом.'
    },
    'm-energy': {
      blocks: ['windmill', 'solar_panel', 'wire', 'lamp'],
      hello: 'Ветряки и электричество: блоки в творческом инвентаре («Конструкции» или поиск «Ветряк», «Провод», «Электролампа»). Ветряк или солнечная панель → провода → лампы.',
      how: 'Где взять: творческий инвентарь, раздел «Конструкции», или поиск «Ветряк», «Солнечная панель», «Провод», «Электролампа». В выживании — верстак: ветряк = 4 палки + 3 бумаги + железо; солнечная панель = 3 стекла + 2 лазурита + железо + редстоун; провода ×8 = медь + нить; электролампа = 2 светопыли + стекло + медь. Ставить можно на доски, камень и любые блоки, кроме земли и листвы. Как собрать: ветряк ставь высоко (55+ блоков) под открытым небом, панель — под небом днём. От них тяни провода вплотную друг к другу до ламп. Если поставить рядом и мод «Шестерёнки и моторы», провода крутят и машины.'
    }
  };
  MM.MODS = MODS;
  AD.ext = AD.ext || {};
  for (const id in MODS) {
    const m = MODS[id];
    AD.ext[id] = { parts: () => [engine()].concat(m.blocks.map(blockPart)).map(p => Object.assign(p, { hello: m.hello })), how: m.how };
  }
})();
