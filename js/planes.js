'use strict';
// Мод «Самолёты»: 6 настоящих 3D-самолётов (кукурузник, спортивный, гидроплан, истребитель, грузовой, лайнер) — летят туда, куда смотришь.
// Взлёт с разбега, посадка, топливо, прочность и аварии, ветер. Блок «Аэропорт» строит полосу с огнями, ангар с заправкой и вышку
// диспетчера. Парашют раскрывается сам, если выпрыгнуть из самолёта или быстро падать.
(function () {
  const AD = MC.addons, DECO = MC.deco, PL = MC.planes = {};
  const J = o => JSON.stringify(o, null, 2);
  const body = fn => { const s = fn.toString(); return s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n/, ''); };
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const r2 = v => Math.round(v * 100) / 100;
  const P = 'mchub:';
  const DK = 'c:#26262a', GL = 'c:#8fd0f0', GH = 'c:#d8f2ff', TI = 'c:#1c1c1c', ME = 'c:#b8bec6', WH = 'c:#f4f4f4';
  // зеркальная копия левых деталей на правую сторону (правое крыло к −x)
  const sym = list => list.concat(list.map(q => Object.assign({}, q, { x: -q.x - q.w })));
  const wheel = (x, z, r, tw) => [B(x, 0, z - r, tw, r * 2, r * 2, TI), B(x + (x < 0 ? -0.01 : tw - 0.01), r * 0.6, z - r * 0.4, 0.02, r * 0.8, r * 0.8, ME)];

  // ---------- модели (бруски в блоках, перед к +z, низ колёс на 0) ----------
  const MD = PL.models = {
    corn: () => {
      const G = 'c:#5f8f3e', GD = 'c:#46702c', CW = 'c:#3a3a40', YE = 'c:#f5c542';
      return [
        B(-.55, .95, -2.2, 1.1, 1.1, 4.6, G), B(-.45, 1.1, -3.3, .9, .85, 1.1, G), B(-.32, 1.25, -4.1, .64, .6, .8, G),
        B(-.62, .9, 2.4, 1.24, 1.24, .7, CW), B(-.5, 1.02, 3.1, 1, 1, .1, DK),
        B(-.7, 1.32, 2.55, .08, .4, .4, ME), B(.62, 1.32, 2.55, .08, .4, .4, ME), B(-.2, 2.14, 2.55, .4, .08, .4, ME), B(-.2, .82, 2.55, .4, .08, .4, ME),
        B(-.13, 1.39, 3.2, .26, .26, .28, 'c:#e8e8e8'),
        B(-.08, .38, 3.42, .16, 2.28, .05, DK, { bone: 'prop0' }), B(-.08, .38, 3.415, .16, .18, .06, YE, { bone: 'prop0' }), B(-.08, 2.48, 3.415, .16, .18, .06, YE, { bone: 'prop0' }),
        B(-.5, 2.05, 1.55, 1, .32, .75, GL), B(-.3, 2.3, 1.7, .2, .06, .3, GH), B(-.04, 2.05, 2.29, .08, .32, .02, DK), B(-.5, 2.37, 1.55, 1, .04, .75, G),
        B(.545, 1.0, -2.05, .02, .95, .5, GD),
        B(-4.7, 2.62, .45, 9.4, .13, 1.55, G), B(-4.7, 2.75, .45, 9.4, .01, .35, GD), B(-4.9, 2.62, .5, .2, .13, 1.45, YE), B(4.7, 2.62, .5, .2, .13, 1.45, YE),
        B(-3.4, .95, .65, 6.8, .12, 1.35, G), B(-3.6, .95, .7, .2, .12, 1.25, YE), B(3.4, .95, .7, .2, .12, 1.25, YE),
        B(-1.75, 1.5, -4, 3.5, .1, .85, G), B(-1.75, 1.505, -4.1, 3.5, .09, .12, GD),
        B(-.06, 1.85, -4.15, .12, 1.25, .95, G), B(-.06, 1.85, -4.35, .12, 1.1, .2, GD), B(-.06, 3.1, -3.95, .12, .12, .55, G),
        B(.6, .98, 1.9, .12, .12, .55, 'c:#55555c'),
        ...sym([
          ...[-1.7, -1.05, -.4, .25].map(z => B(-.565, 1.5, z, .02, .3, .4, GL)),
          B(-.565, 1.3, -3.3, .01, .07, 5.6, WH),
          B(-2.95, 1.07, .75, .08, 1.55, .08, DK), B(-2.95, 1.07, 1.75, .08, 1.55, .08, DK),
          B(-.5, 2.05, .9, .07, .57, .07, DK), B(-.5, 2.05, 1.7, .07, .57, .07, DK),
          B(-1.0, .3, 1.55, .1, .75, .1, DK), B(-1.0, .95, 1.55, .5, .08, .1, DK), ...wheel(-1.18, 1.6, .3, .24)
        ]),
        B(-.08, 0, -3.8, .16, .3, .3, TI), B(-.04, .3, -3.7, .08, .9, .08, DK)
      ];
    },
    sport: () => {
      const R = 'c:#d62828';
      return [
        B(-.45, .72, -1.6, .9, .86, 3.4, R), B(-.42, .75, 1.8, .84, .8, .55, R), B(-.36, .8, 2.35, .72, .7, .2, 'c:#2a2a2e'),
        B(-.13, 1.02, 2.5, .26, .26, .26, WH),
        B(-.07, .24, 2.76, .14, 1.82, .05, DK, { bone: 'prop0' }), B(-.07, .24, 2.755, .14, .16, .06, WH, { bone: 'prop0' }), B(-.07, 1.9, 2.755, .14, .16, .06, WH, { bone: 'prop0' }),
        B(-.34, .88, -2.6, .68, .6, 1, R), B(-.22, .98, -3.25, .44, .4, .65, R),
        B(-.3, 1.58, -.7, .6, .36, 1.35, GL), B(-.22, 1.94, -.5, .44, .07, .95, GL), B(-.2, 1.9, .1, .12, .06, .3, GH), B(-.31, 1.58, .62, .62, .06, .05, DK),
        B(-3.2, .74, -.25, 6.4, .12, 1.45, WH),
        B(-1.3, 1.15, -3.2, 2.6, .08, .62, WH),
        B(-.05, 1.25, -3.35, .1, 1.05, .85, R), B(-.055, 1.62, -3.3, .11, .15, .7, WH),
        B(-.08, .92, -3.3, .16, .14, .08, 'c:#55555c'),
        ...sym([
          B(-.455, 1.1, -3, .01, .12, 5.3, WH),
          B(-3.4, .74, -.2, .2, .12, 1.35, R), B(-2.4, .865, -.25, .35, .01, 1.45, R), B(-1.4, .865, -.25, .35, .01, 1.45, R),
          B(-1.42, 1.15, -3.15, .12, .08, .52, R),
          B(-1.0, .5, .6, .1, .3, .1, DK), B(-1.08, .08, .4, .24, .48, .62, R), ...wheel(-1.06, .71, .19, .2)
        ]),
        B(-.06, 0, -2.9, .12, .2, .2, TI)
      ];
    },
    hydro: () => {
      const Y = 'c:#f2c230', YD = 'c:#d9a81e', RS = 'c:#d62828', BL = 'c:#2a5bd7';
      return [
        B(-.5, 1.2, -1.5, 1, 1, 3.5, Y), B(-.36, 1.38, -2.8, .72, .66, 1.3, Y), B(-.22, 1.55, -3.55, .44, .42, .75, Y),
        B(-.46, 1.22, 2, .92, .92, .5, Y), B(-.4, 1.28, 2.5, .8, .8, .08, DK), B(-.12, 1.56, 2.58, .24, .24, .22, WH),
        B(-.07, .86, 2.82, .14, 1.64, .05, DK, { bone: 'prop0' }), B(-.07, .86, 2.815, .14, .14, .06, RS, { bone: 'prop0' }), B(-.07, 2.36, 2.815, .14, .14, .06, RS, { bone: 'prop0' }),
        B(-.45, 1.85, 1.45, .9, .33, .55, GL), B(-.3, 2.05, 1.6, .2, .06, .25, GH),
        B(-4, 2.2, .15, 8, .14, 1.45, Y), B(-4, 2.34, .15, 8, .01, .3, YD),
        B(-1.45, 1.7, -3.5, 2.9, .08, .62, Y), B(-.05, 1.8, -3.65, .1, 1, .85, Y), B(-.055, 2.2, -3.6, .11, .15, .7, BL),
        ...sym([
          B(-1.28, 0, -1.9, .5, .45, 4.1, WH), B(-1.23, .08, 2.2, .4, .32, .45, WH), B(-1.18, .14, 2.65, .3, .2, .2, WH), B(-1.285, .28, -1.9, .01, .07, 4.5, RS),
          B(-1.07, .45, 1.1, .08, .78, .08, DK), B(-1.07, .45, -.6, .08, .78, .08, DK), B(-1.07, 1.15, 1.1, .6, .08, .08, DK), B(-1.07, 1.15, -.6, .6, .08, .08, DK),
          B(-.505, 1.5, -3, .01, .1, 5.5, BL), B(-.505, 1.6, .4, .01, .35, .9, GL), B(-.505, 1.25, -.5, .01, .6, .6, YD),
          ...[0, 1, 2, 3].map(i => B(-.85 - .35 * i, 1.3 + .225 * i, .75, .35, .25, .07, DK)),
          B(-4.2, 2.2, .2, .2, .14, 1.35, RS)
        ])
      ];
    },
    jet: () => {
      const Gr = 'c:#8a96a3', GD = 'c:#6b7682';
      return [
        B(-.55, .9, -3.4, 1.1, .92, 5.4, Gr), B(-.42, .98, 2, .84, .74, 1, Gr), B(-.28, 1.08, 3, .56, .52, .8, Gr), B(-.14, 1.17, 3.8, .28, .3, .6, 'c:#3a3a40'), B(-.04, 1.25, 4.4, .08, .1, .35, 'c:#55555c'),
        B(-.3, 1.82, -3, .6, .18, 3.3, Gr),
        B(-.3, 1.82, .4, .6, .36, 1.7, GL), B(-.22, 2.18, .6, .44, .07, 1.2, GL), B(-.31, 1.82, 1, .62, .42, .04, DK), B(-.18, 2.2, .9, .1, .06, .4, GH),
        B(-.42, .98, -3.72, .84, .76, .32, 'c:#4a4a50'), B(-.3, 1.08, -3.74, .6, .56, .03, DK),
        B(-.26, 1.1, -4.6, .52, .52, .86, 'n:#ff9a2a', { bone: 'flame' }), B(-.13, 1.23, -5.2, .26, .26, .6, 'n:#fff0a0', { bone: 'flame' }), B(-.2, 1.16, -4.1, .4, .4, .36, 'n:#6ad8ff', { bone: 'flame' }),
        B(-.05, .35, 2.4, .1, .6, .1, DK), B(-.1, 0, 2.25, .2, .38, .38, TI),
        ...sym([
          B(-.88, .95, .3, .33, .65, 1.5, Gr), B(-.86, 1, 1.79, .29, .55, .03, DK),
          B(-1.35, 1.05, -1.9, .8, .1, 2.7, Gr), B(-2.15, 1.05, -2.1, .8, .1, 1.9, Gr), B(-2.95, 1.05, -2.3, .8, .1, 1.1, Gr), B(-3.25, 1, -2.4, .3, .18, .7, GD),
          B(-1.4, 1.05, -3.6, .85, .08, 1, Gr), B(-1.95, 1.05, -3.7, .55, .08, .6, Gr),
          B(-.62, 1.82, -3.5, .1, .7, 1.3, Gr), B(-.62, 2.52, -3.75, .1, .55, .95, Gr), B(-.62, 3.07, -3.95, .1, .2, .55, GD),
          B(-.555, 1.2, -2.5, .01, .02, 4.4, GD),
          B(-.95, .3, -1, .1, .75, .1, DK), ...wheel(-1.02, -.79, .21, .22)
        ])
      ];
    },
    cargo: () => {
      const C = 'c:#7a8a66', CD = 'c:#5f6d4e';
      const l = [
        B(-1.1, .65, -3, 2.2, 2, 6.5, C), B(-1, .6, -2.8, 2, .05, 6.1, CD),
        B(-1, .75, 3.5, 2, 1.75, 1, C), B(-.8, .85, 4.5, 1.6, 1.35, .6, C), B(-.55, .95, 5.1, 1.1, 1, .3, C), B(-.7, 1.9, 5.08, 1.4, .28, .03, GL),
        B(-.95, 1.15, -4.6, 1.9, 1.45, 1.6, C), B(-.65, 1.65, -5.8, 1.3, .95, 1.2, C), B(-.35, 2.1, -6.5, .7, .5, .7, C),
        B(-6.6, 2.65, -.1, 13.2, .2, 2.1, C), B(-6.6, 2.85, -.1, 13.2, .01, .4, CD),
        B(-.09, 2.6, -6.3, .18, 2.3, 1.4, C), B(-2.5, 4.85, -6.5, 5, .14, 1.1, C),
        B(-.1, 0, 4.2, .2, .42, .42, TI), B(-.05, .42, 4.32, .1, .4, .1, DK)
      ];
      [-4.5, -2.3, 2.3, 4.5].forEach((x, i) => {
        l.push(B(x - .38, 2.1, .8, .76, .62, 2, C), B(x - .3, 2.18, 2.8, .6, .48, .08, DK), B(x - .1, 2.31, 2.88, .2, .2, .2, 'c:#d8d8d8'));
        l.push(B(x - .06, 1.36, 3.1, .12, 2.1, .05, DK, { bone: 'prop' + i }), B(x - .06, 1.36, 3.095, .12, .14, .06, 'c:#f5c542', { bone: 'prop' + i }), B(x - .06, 3.32, 3.095, .12, .14, .06, 'c:#f5c542', { bone: 'prop' + i }));
      });
      return l.concat(sym([
        B(-1.005, 1.9, 4, .01, .3, .8, GL), B(-1.105, .9, 1.5, .01, 1.2, .8, CD),
        B(-1.4, .25, -1.3, .32, .75, 2.4, CD), ...wheel(-1.5, -.9, .26, .3), ...wheel(-1.5, .16, .26, .3)
      ]));
    },
    liner: () => {
      const W = 'c:#f4f6f8', BL = 'c:#2a5bd7', BE = 'c:#c8ccd2', WI = 'c:#2a3340';
      const l = [
        B(-1.1, 1.4, -5.5, 2.2, 2.2, 11, W), B(-1, 1.36, -5.3, 2, .05, 10.6, BE),
        B(-1, 1.48, 5.5, 2, 2, .8, W), B(-.8, 1.58, 6.3, 1.6, 1.7, .6, W), B(-.55, 1.68, 6.9, 1.1, 1.3, .4, W), B(-.3, 1.8, 7.3, .6, .9, .2, W),
        B(-.75, 2.8, 6.88, 1.5, .26, .03, WI),
        B(-.9, 1.75, -6.8, 1.8, 1.75, 1.3, W), B(-.6, 2.1, -7.8, 1.2, 1.3, 1, W), B(-.3, 2.5, -8.5, .6, .7, .7, W),
        B(-.1, 3.2, -8.1, .2, 2.2, 1.7, BL), B(-.1, 5, -8.6, .2, 1, 1.3, BL), B(-.11, 4, -7.5, .22, .45, .45, W),
        B(-2.9, 2.5, -8.2, 5.8, .12, 1.1, W),
        B(-.06, .45, 5.2, .12, .95, .12, ME), B(-.2, 0, 5.05, .18, .45, .45, TI), B(.02, 0, 5.05, .18, .45, .45, TI)
      ];
      [-3.4, 3.4].forEach((x, i) => {
        l.push(B(x - .58, .72, -.4, 1.16, 1.12, 2.5, 'c:#dde1e6'), B(x - .6, .7, 2.1, 1.2, 1.16, .12, ME), B(x - .46, .84, 2.21, .92, .9, .02, DK), B(x - .35, .9, -.8, .7, .75, .4, 'c:#9aa0a8'));
        l.push(B(x - .42, 1.24, 2.23, .84, .1, .02, ME, { bone: 'fan' + i }), B(x - .05, .87, 2.23, .1, .84, .02, ME, { bone: 'fan' + i }), B(x - .1, 1.19, 2.24, .2, .2, .08, 'c:#e8e8e8', { bone: 'fan' + i }));
      });
      const side = [
        B(-.805, 2.8, 6.4, .01, .25, .45, WI), B(-1.11, 2.42, -6.4, .01, .14, 12.6, BL), B(-1.11, 2.36, -6.4, .01, .04, 12.6, 'c:#e03a3a'),
        B(-1.106, 1.7, 4.2, .01, 1.25, .55, BE), B(-1.106, 1.7, -4.6, .01, 1.25, .55, BE),
        B(-3, 1.55, -2.4, 1.9, .16, 3.5, W), B(-5, 1.6, -2.8, 2, .14, 2.6, W), B(-6.8, 1.65, -3.2, 1.8, .12, 1.6, W), B(-7, 1.65, -3.3, .2, .95, 1, BL),
        B(-1.45, .45, -1, .12, 1, .12, ME), ...wheel(-1.7, -1, .25, .2), ...wheel(-1.42, -1, .25, .2)
      ];
      for (let z = -4.6; z <= 4.7; z += .62) side.push(B(-1.105, 2.72, z, .01, .22, .26, WI));
      return l.concat(sym(side));
    },
    chute: () => {
      const l = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const d2 = (i - 2) * (i - 2) + (j - 2) * (j - 2); l.push(B(-1.5 + i * .6, 3.05 - d2 * .07, -1.5 + j * .6, .6, .14, .6, (i + j) % 2 ? 'c:#e53935' : WH)); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) { const t = k / 4; l.push(B(sx * (1.15 - .95 * t) - .02, 2.55 - 1.05 * t - .28, sz * (1.15 - 1 * t) - .02, .04, .3, .04, 'c:#e8e8e8')); }
      l.push(B(-.25, 1.05, -.42, .5, .55, .16, 'c:#3a5a2a'), B(-.2, 1.5, -.4, .4, .06, .12, 'c:#2a3a1a'));
      return l;
    }
  };
  // характеристики: скорость (блоков за тик), скорость отрыва, разгон, поворот (градусов за тик), расход топлива (% за тик)
  const PLANES = [
    { k: 'corn', n: 'Кукурузник', vmax: .7, vto: .3, acc: .012, turn: 3.4, fuel: .02, size: [2, 2], vb: [11, 5, 1.5], seats: [[0, 1.05, 1.75], [0, .85, -.9]], piv: { prop0: [0, 1.52, 3.445] }, dust: true, egg: ['#5f8f3e', '#f5c542'], rec: [['minecraft:iron_ingot', 3], ['minecraft:white_wool', 2], ['minecraft:green_dye', 1], ['minecraft:redstone', 1], ['minecraft:stick', 2]] },
    { k: 'sport', n: 'Спортивный самолёт', vmax: 1.05, vto: .45, acc: .016, turn: 5.5, fuel: .028, size: [1.6, 1.4], vb: [8, 4, 1], seats: [[0, .62, -.05]], piv: { prop0: [0, 1.15, 2.785] }, smoke: true, egg: ['#d62828', '#f4f4f4'], rec: [['minecraft:iron_ingot', 4], ['minecraft:red_dye', 1], ['minecraft:white_dye', 1], ['minecraft:glass', 1], ['minecraft:redstone', 1]] },
    { k: 'hydro', n: 'Гидроплан', vmax: .85, vto: .4, acc: .013, turn: 3.6, fuel: .022, size: [2, 2.1], vb: [10, 5, 1.6], seats: [[0, 1, 1.25], [0, 1, .1]], piv: { prop0: [0, 1.68, 2.845] }, water: true, egg: ['#f2c230', '#2a5bd7'], rec: [['minecraft:iron_ingot', 4], ['minecraft:yellow_dye', 1], ['minecraft:glass', 1], ['minecraft:redstone', 1], ['minecraft:oak_boat', 1]] },
    { k: 'jet', n: 'Истребитель', vmax: 1.9, vto: .75, acc: .02, turn: 4.6, fuel: .04, size: [1.8, 1.8], vb: [12, 5, 1.4], seats: [[0, 1, 1.15]], piv: {}, flame: true, jet: true, egg: ['#8a96a3', '#ff9a2a'], rec: [['minecraft:iron_block', 2], ['minecraft:iron_ingot', 2], ['minecraft:redstone', 2], ['minecraft:diamond', 1], ['minecraft:gunpowder', 1]] },
    { k: 'cargo', n: 'Грузовой самолёт', vmax: .8, vto: .42, acc: .01, turn: 2.4, fuel: .016, size: [2.8, 2.7], vb: [16, 7, 2.6], seats: [[.45, 1, 4.3], [-.45, 1, 4.3], [.5, .75, 0], [-.5, .75, -1.5]], piv: { prop0: [-4.5, 2.41, 3.125], prop1: [-2.3, 2.41, 3.125], prop2: [2.3, 2.41, 3.125], prop3: [4.5, 2.41, 3.125] }, cargo: true, egg: ['#7a8a66', '#f5c542'], rec: [['minecraft:iron_block', 3], ['minecraft:iron_ingot', 2], ['minecraft:redstone', 2], ['minecraft:chest', 1], ['minecraft:lead', 1]] },
    { k: 'liner', n: 'Лайнер', vmax: 1.35, vto: .6, acc: .012, turn: 2, fuel: .014, size: [3, 3.6], vb: [20, 9, 2.5], seats: [[.35, 1.6, 6.1], [-.35, 1.6, 6.1], [.5, 1.55, 3], [-.5, 1.55, 1], [.5, 1.55, -1], [-.5, 1.55, -3]], piv: { fan0: [-3.4, 1.29, 2.24], fan1: [3.4, 1.29, 2.24] }, liner: true, egg: ['#f4f6f8', '#2a5bd7'], rec: [['minecraft:iron_block', 3], ['minecraft:glass', 2], ['minecraft:redstone', 2], ['minecraft:diamond', 1], ['minecraft:white_dye', 1]] }
  ];
  PL.PLANES = PLANES;

  // ---------- геометрия с костями: корпус наклоняется, винты крутятся, форсаж виден только с мотором ----------
  const FACE = { pz: 'north', nz: 'south', px: 'east', nx: 'west', py: 'up', ny: 'down' };
  function boneGeo(id, list, at, vb, piv) {
    const bones = { root: { name: 'root', pivot: [0, r2(vb[2] * 16), 0], cubes: [] } }, order = ['root'];
    for (const b of list) {
      const bn = b.bone || 'root';
      if (!bones[bn]) { const q = (piv && piv[bn]) || [0, vb[2], 0]; bones[bn] = { name: bn, parent: 'root', pivot: [r2(q[0] * 16), r2(q[1] * 16), r2(-q[2] * 16)], cubes: [] }; order.push(bn); }
      const f = MC.r3d.faces(b.mat), uv = {};
      for (const k in FACE) { const u = at.uv(f[k]); if (u) uv[FACE[k]] = u; }
      bones[bn].cubes.push({ origin: [r2(b.x * 16), r2(b.y * 16), r2(-(b.z + b.d) * 16)], size: [r2(Math.max(0.05, b.w * 16)), r2(Math.max(0.05, b.h * 16)), r2(Math.max(0.05, b.d * 16))], uv });
    }
    return { description: { identifier: 'geometry.' + id, texture_width: at.n, texture_height: at.n, visible_bounds_width: vb[0], visible_bounds_height: vb[1], visible_bounds_offset: [0, vb[1] / 2 - 0.5, 0] }, bones: order.map(k => bones[k]) };
  }
  const shapeless = (id, ing, out, n) => J({ format_version: '1.12.0', 'minecraft:recipe_shapeless': { description: { identifier: id }, tags: ['crafting_table'], ingredients: ing.map(([it, c]) => ({ item: it, count: c })), result: { item: out, count: n || 1 } } });

  // ---------- самолёт-сущность ----------
  function planePart(pl) {
    const at = DECO.atlas(), bp = {}, rp = {}, id = P + 'plane_' + pl.k, key = 'mchub_plane_' + pl.k, list = MD[pl.k]();
    const geo = boneGeo(key, list, at, pl.vb, pl.piv);
    const N = pl.seats.length;
    bp['entities/' + key + '.json'] = J({ format_version: '1.20.0', 'minecraft:entity': {
      description: { identifier: id, is_spawnable: true, is_summonable: true, is_experimental: false, properties: {
        'mchub:pitch': { type: 'float', range: [-90, 90], default: 0, client_sync: true }, 'mchub:roll': { type: 'float', range: [-90, 90], default: 0, client_sync: true }, 'mchub:eng': { type: 'bool', default: false, client_sync: true } } },
      components: {
        'minecraft:type_family': { family: ['mchub_plane', 'inanimate'] }, 'minecraft:collision_box': { width: pl.size[0], height: pl.size[1] },
        'minecraft:physics': { has_gravity: false, has_collision: true }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 100, max: 100 }, 'minecraft:knockback_resistance': { value: 1 }, 'minecraft:fire_immune': {},
        'minecraft:persistent': {}, 'minecraft:nameable': {},
        'minecraft:rideable': { seat_count: N, family_types: ['player'], interact_text: 'action.interact.ride.boat', pull_in_entities: false, seats: pl.seats.map(s => ({ min_rider_count: 0, max_rider_count: N, position: s })) }
      }
    } });
    bp['recipes/' + key + '_egg.json'] = shapeless(id + '_egg_recipe', pl.rec, id + '_spawn_egg');
    const bonesAnim = { root: { rotation: ["q.property('mchub:pitch')", 0, "q.property('mchub:roll')"] } };
    for (const b in pl.piv) bonesAnim[b] = { rotation: [0, 0, "q.property('mchub:eng') ? q.life_time * " + (/fan/.test(b) ? 1100 : 1500) + " : 0"] };
    rp['animations/' + key + '.animation.json'] = J({ format_version: '1.8.0', animations: { ['animation.' + key + '.fly']: { loop: true, bones: bonesAnim } } });
    const rc = pl.flame ? 'controller.render.' + key : 'controller.render.default';
    if (pl.flame) rp['render_controllers/' + key + '.render_controllers.json'] = J({ format_version: '1.8.0', render_controllers: { [rc]: { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'], part_visibility: [{ '*': true }, { flame: "q.property('mchub:eng')" }] } } });
    const EGP = MC.eggs.part(id, MC.eggs.model(list));
    Object.assign(rp, EGP.rp);
    rp['entity/' + key + '.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: id, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/plane_' + pl.k }, geometry: { default: 'geometry.' + key }, animations: { fly: 'animation.' + key + '.fly' }, scripts: { animate: ['fly'] }, render_controllers: [rc], spawn_egg: { texture: EGP.name } } } });
    rp['models/entity/' + key + '.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': [geo] });
    rp['textures/entity/mchub/plane_' + pl.k + '.png'] = MC.canvasPNG(at.cv);
    return { id: 'planes:' + pl.k, bp, rp, itex: EGP.itex, lang: ['entity.' + id + '.name=' + pl.n, 'item.spawn_egg.entity.' + id + '.name=' + pl.n] };
  }
  // парашют-сущность: игрок висит под куполом
  function chutePart() {
    const at = DECO.atlas(), bp = {}, rp = {}, id = P + 'chute', key = 'mchub_chute';
    const geo = boneGeo(key, MD.chute(), at, [4, 4, 1]);
    bp['entities/' + key + '.json'] = J({ format_version: '1.20.0', 'minecraft:entity': {
      description: { identifier: id, is_spawnable: false, is_summonable: true, is_experimental: false },
      components: {
        'minecraft:type_family': { family: ['mchub_chute', 'inanimate'] }, 'minecraft:collision_box': { width: 0.6, height: 0.6 },
        'minecraft:physics': { has_gravity: false, has_collision: true }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: false } }, 'minecraft:health': { value: 20, max: 20 }, 'minecraft:fire_immune': {},
        'minecraft:rideable': { seat_count: 1, family_types: ['player'], interact_text: 'action.interact.ride.horse', pull_in_entities: false, seats: [{ position: [0, 0.1, 0] }] }
      }
    } });
    rp['entity/' + key + '.entity.json'] = J({ format_version: '1.10.0', 'minecraft:client_entity': { description: { identifier: id, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/mchub/parachute' }, geometry: { default: 'geometry.' + key }, render_controllers: ['controller.render.default'] } } });
    rp['models/entity/' + key + '.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': [geo] });
    rp['textures/entity/mchub/parachute.png'] = MC.canvasPNG(at.cv);
    return { id: 'planes:chute', bp, rp, lang: ['entity.' + id + '.name=Парашют'] };
  }
  // цветной дым спортивного самолёта и белый след истребителя
  function smokePart() {
    const rp = { 'textures/particle/mchub_particles.png': MC.fx.atlasPNG() }, S = MC.fx.SPR.puff;
    const COL = [[1, .25, .2], [1, .6, .15], [1, .9, .2], [.3, .9, .35], [.25, .55, 1], [.7, .35, 1]];
    const smoke = (id, rgb, life, size) => J({ format_version: '1.10.0', particle_effect: { description: { identifier: id, basic_render_parameters: { material: 'particles_blend', texture: 'textures/particle/mchub_particles' } }, components: {
      'minecraft:emitter_shape_point': { offset: [0, 0, 0], direction: [0, 1, 0] }, 'minecraft:emitter_rate_instant': { num_particles: 2 }, 'minecraft:emitter_lifetime_once': { active_time: 0.05 },
      'minecraft:particle_lifetime_expression': { max_lifetime: life }, 'minecraft:particle_initial_speed': 0.2, 'minecraft:particle_motion_dynamic': { linear_acceleration: [0, 0.15, 0], linear_drag_coefficient: 0.6 },
      'minecraft:particle_appearance_billboard': { size: [size + ' + variable.particle_age * 0.5', size + ' + variable.particle_age * 0.5'], facing_camera_mode: 'rotate_xyz', uv: { texture_width: 64, texture_height: 64, uv: [S[0], S[1]], uv_size: [S[2], S[3]] } },
      'minecraft:particle_appearance_tinting': { color: { interpolant: 'variable.particle_age / variable.particle_lifetime', gradient: { '0.0': rgb.concat(0.95), '0.7': rgb.concat(0.7), '1.0': rgb.concat(0) } } }
    } } });
    COL.forEach((c, i) => { rp['particles/mchub_pl_smoke' + i + '.json'] = smoke(P + 'pl_smoke' + i, c, 5, 0.5); });
    rp['particles/mchub_pl_trail.json'] = smoke(P + 'pl_trail', [1, 1, 1], 3, 0.3);
    return { id: 'planes:smoke', rp };
  }

  // ---------- блоки аэропорта ----------
  const BM = PL.blockModels = {
    light: col => [B(-.18, 0, -.18, .36, .07, .36, 'c:#3a3a40'), B(-.12, .07, -.12, .24, .04, .24, 'c:#55555c'), B(-.09, .11, -.09, .18, .13, .18, 'n:' + col), B(-.06, .24, -.06, .12, .04, .12, 'n:#ffffff')],
    windsock: () => [B(-.15, 0, -.15, .3, .06, .3, 'c:#9a9aa4'), B(-.04, .06, -.04, .08, 1.58, .08, 'c:#dcdcdc'), B(-.13, 1.36, -.03, .26, .26, .06, 'c:#c8c8d0'),
      B(-.12, 1.37, .03, .24, .24, .2, 'c:#ff6a1a'), B(-.1, 1.39, .23, .2, .2, .18, WH), B(-.085, 1.405, .41, .17, .17, .16, 'c:#ff6a1a'), B(-.07, 1.42, .57, .14, .14, .14, WH), B(-.055, 1.435, .71, .11, .11, .12, 'c:#ff6a1a')],
    pump: () => [B(-.36, 0, -.26, .72, .08, .52, 'c:#5a5a64'), B(-.3, .08, -.2, .6, 1.2, .4, 'c:#d62828'), B(-.31, .9, -.21, .62, .08, .42, WH), B(-.2, .98, .2, .4, .2, .02, 'n:#3aff7a'), B(-.16, 1.02, .21, .08, .05, .01, 'c:#0a3a1a'),
      B(-.2, .5, .2, .4, .3, .02, 'c:#2a2a30'), B(-.12, .62, .21, .08, .08, .01, 'n:#f5c542'), B(.02, .62, .21, .08, .08, .01, 'n:#f5c542'),
      B(.3, .45, -.06, .08, .32, .12, 'c:#222226'), B(.31, .25, -.03, .05, .22, .05, 'c:#111'), B(-.32, 1.28, -.22, .64, .2, .44, WH), B(-.33, 1.33, -.23, .66, .06, .46, 'c:#d62828')],
    console: () => [B(-.5, 0, -.3, 1, .68, .6, 'c:#4a4a54'), B(-.48, .68, -.28, .96, .08, .56, 'c:#2a2a30'), B(-.45, .76, -.1, .9, .32, .08, 'c:#3a3a42'),
      B(-.4, .8, -.03, .26, .24, .02, 'n:#1a4a2a'), B(-.32, .86, -.02, .1, .1, .01, 'n:#3aff7a'), B(-.08, .8, -.03, .16, .24, .02, 'n:#1a3a5a'), B(.12, .8, -.03, .28, .24, .02, 'n:#1a4a2a'), B(.18, .9, -.02, .16, .02, .01, 'n:#3aff7a'),
      ...[-.36, -.2, -.04, .12, .28].map((x, i) => B(x, .76, .12, .07, .03, .07, 'n:' + ['#ff4040', '#f5c542', '#3aff7a', '#3ad1ff', '#ff4040'][i])),
      B(.3, .76, .02, .03, .3, .03, '#888888'), B(.27, 1.05, .0, .09, .06, .09, 'c:#222')],
    kit: () => [B(-.5, 0, -.5, 1, .1, 1, 'c:#4f9a3e'), B(-.16, .1, -.5, .32, .02, 1, 'c:#3a3a40'), ...[-.4, -.15, .1, .35].map(z => B(-.02, .12, z, .04, .005, .12, WH)),
      B(.24, .1, -.32, .12, .5, .12, WH), B(.2, .6, -.36, .2, .12, .2, GL), B(.19, .72, -.37, .22, .03, .22, 'c:#555'),
      B(-.46, .1, -.05, .26, .22, .38, 'c:#c8ccd2'), B(-.47, .32, -.06, .28, .04, .4, 'c:#8a8f96'),
      B(-.03, .14, -.05, .06, .06, .34, 'c:#d62828'), B(-.18, .17, .02, .36, .02, .08, 'c:#d62828'), B(-.08, .17, -.04, .16, .02, .04, 'c:#d62828'), B(-.01, .2, -.05, .02, .08, .06, 'c:#d62828'),
      B(.3, .1, .3, .02, .3, .02, '#999'), B(.32, .34, .3, .1, .05, .05, 'c:#ff6a1a')]
  };
  const PTEX = PL.TEX = {
    asphalt: () => { const c = MC.canvas(16, 16), x = c.getContext('2d'), r = MC.rng('pl-asph'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const k = Math.floor(r() * 16) - 8 + (r() < 0.08 ? 14 : 0) - (r() < 0.06 ? 10 : 0); x.fillStyle = 'rgb(' + (58 + k) + ',' + (58 + k) + ',' + (63 + k) + ')'; x.fillRect(i, j, 1, 1); } return c; },
    mark: () => { const c = PTEX.asphalt(), x = c.getContext('2d'), r = MC.rng('pl-mark'); for (let j = 0; j < 16; j++) for (let i = 5; i < 11; i++) { const k = Math.floor(r() * 18) - (r() < 0.1 ? 40 : 0); x.fillStyle = 'rgb(' + (232 + k) + ',' + (232 + k) + ',' + (226 + k) + ')'; x.fillRect(i, j, 1, 1); } return c; }
  };
  const LCOL = ['#fff6d8', '#3aff7a', '#ff3a3a', '#3a8aff'];
  function blocksPart() {
    const at = DECO.atlas(), bp = {}, rp = {}, terrain = {}, blocks = {}, lang = [], descs = [], ATL = 'mchub_planes';
    const mat = { '*': { texture: ATL, render_method: 'alpha_test', ambient_occlusion: false } };
    const ROT = [['north', 0], ['west', 90], ['south', 180], ['east', -90]].map(([d, a]) => ({ condition: "q.block_state('minecraft:cardinal_direction') == '" + d + "'", components: { 'minecraft:transformation': { rotation: [0, a, 0] } } }));
    const TRAIT = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'], y_rotation_offset: 180 } };
    const block = (k, name, comps, o) => {
      o = o || {}; const id = P + k, desc = Object.assign({ identifier: id, menu_category: { category: o.cat || 'construction' } }, o.desc || {});
      const B0 = { description: desc, components: Object.assign({ 'minecraft:destructible_by_mining': { seconds_to_destroy: o.hard || 1 }, 'minecraft:destructible_by_explosion': { explosion_resistance: 6 } }, comps) };
      if (o.perms) B0.permutations = o.perms;
      bp['blocks/mchub_pl_' + k + '.json'] = J({ format_version: '1.21.60', 'minecraft:block': B0 }); blocks[id] = { sound: o.sound || 'stone' }; lang.push('tile.' + id + '.name=' + name);
      bp['recipes/mchub_pl_' + k + '.json'] = shapeless(id + '_recipe', o.rec, id, o.n);
    };
    const tex = (n, cv) => { const t = 'mchub_pl_' + n; rp['textures/blocks/' + t + '.png'] = MC.canvasPNG(cv); terrain[t] = { textures: 'textures/blocks/' + t }; return t; };
    const ta = tex('asphalt', PTEX.asphalt()), tm = tex('mark', PTEX.mark());
    block('runway', 'Асфальт взлётной полосы', { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: ta, render_method: 'opaque' } }, 'minecraft:map_color': '#3a3a40' },
      { hard: 1.5, rec: [['minecraft:stone', 4], ['minecraft:coal', 1]], n: 4 });
    block('runway_mark', 'Разметка полосы', { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: ta, render_method: 'opaque' }, up: { texture: tm, render_method: 'opaque' } }, 'minecraft:map_color': '#e8e8e2' },
      { hard: 1.5, desc: { traits: TRAIT }, perms: ROT, rec: [[P + 'runway', 1], ['minecraft:white_dye', 1]] });
    const g3 = (k, model, max) => { descs.push(DECO.geo('mchub_pl_' + k, DECO.fitModel(model, max || 1.8), at)); return 'geometry.mchub_pl_' + k; };
    const gl = LCOL.map((c, i) => g3('light' + i, BM.light(c)));
    block('runway_light', 'Огонь взлётной полосы', {
      'minecraft:geometry': gl[0], 'minecraft:material_instances': mat, 'minecraft:light_emission': 12, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': false, 'minecraft:selection_box': { origin: [-4, 0, -4], size: [8, 5, 8] }, 'minecraft:map_color': '#fff6d8'
    }, { desc: { states: { 'mchub:color': [0, 1, 2, 3] } }, perms: [1, 2, 3].map(i => ({ condition: "q.block_state('mchub:color') == " + i, components: { 'minecraft:geometry': gl[i] } })), hard: 0.4, sound: 'glass', rec: [['minecraft:glass', 1], ['minecraft:glowstone_dust', 1], ['minecraft:iron_nugget', 1]], n: 2 });
    block('windsock', 'Ветроуказатель', {
      'minecraft:geometry': g3('windsock', BM.windsock()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-2, 0, -2], size: [4, 16, 4] }, 'minecraft:selection_box': { origin: [-3, 0, -3], size: [6, 16, 6] }, 'minecraft:map_color': '#ff6a1a'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 0.8, sound: 'metal', rec: [['minecraft:stick', 3], ['minecraft:orange_wool', 1], ['minecraft:white_wool', 1]] });
    block('fuel_pump', 'Топливная колонка', {
      'minecraft:geometry': g3('fuel_pump', BM.pump()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 5, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-6, 0, -5], size: [12, 16, 10] }, 'minecraft:selection_box': { origin: [-6, 0, -5], size: [12, 16, 10] }, 'minecraft:map_color': '#d62828'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 2, sound: 'metal', rec: [['minecraft:iron_ingot', 4], ['minecraft:bucket', 1], ['minecraft:redstone', 1], ['minecraft:red_dye', 1]] });
    block('atc_console', 'Пульт диспетчера', {
      'minecraft:geometry': g3('atc_console', BM.console()), 'minecraft:material_instances': mat, 'minecraft:light_emission': 6, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-8, 0, -5], size: [16, 12, 10] }, 'minecraft:selection_box': { origin: [-8, 0, -5], size: [16, 16, 10] }, 'minecraft:map_color': '#4a4a54'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 2, sound: 'metal', rec: [['minecraft:iron_ingot', 3], ['minecraft:redstone', 2], ['minecraft:glass_pane', 1], ['minecraft:compass', 1]] });
    block('airport_kit', 'Аэропорт (строится сам)', {
      'minecraft:geometry': g3('airport_kit', BM.kit()), 'minecraft:material_instances': mat, 'minecraft:light_dampening': 0,
      'minecraft:collision_box': { origin: [-8, 0, -8], size: [16, 4, 16] }, 'minecraft:selection_box': { origin: [-8, 0, -8], size: [16, 12, 16] }, 'minecraft:map_color': '#4f9a3e'
    }, { desc: { traits: TRAIT }, perms: ROT, hard: 1, sound: 'stone', rec: [[P + 'runway', 4], [P + 'runway_light', 2], ['minecraft:iron_block', 1], ['minecraft:glass', 1], ['minecraft:compass', 1]] });
    rp['models/blocks/mchub_planes.geo.json'] = JSON.stringify({ format_version: '1.12.0', 'minecraft:geometry': descs });
    rp['textures/blocks/' + ATL + '.png'] = MC.canvasPNG(at.cv); terrain[ATL] = { textures: 'textures/blocks/' + ATL };
    return { id: 'planes:blocks', bp, rp, terrain, blocks, lang };
  }

  // ---------- предметы: авиатопливо и парашют ----------
  const pix = (rows, pal, dy) => { const c = MC.canvas(16, 16), x = c.getContext('2d'); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y + (dy || 0), 1, 1); } }); return c; };
  PL.icons = {
    jet_fuel: () => pix(['.........oo.....', '........oggo....', '..oooooooggo....', '.obbbbbbbbbbo...', '.obllbbbbbbbo...', '.oblbbbbbbbbo...', '.obbbyyyyybbo...', '.obbbykkkybbo...', '.obbbyyyyybbo...', '.obbbbbbbbbbo...', '.obbbbbbbbbbo...', '.obbbbbbbbbbo...', '..oooooooooo....'], { o: '#10182a', g: '#8a8a94', b: '#2a5bd7', l: '#8ab4ff', y: '#f5c542', k: '#2a2a2a' }, 2),
    parachute: () => pix(['....oooooooo....', '..oorwwrrwwroo..', '.orrwwrrwwrrwwo.', 'orrwwrrwwrrwwrro', 'oooooooooooooooo', '.s............s.', '..s..........s..', '...s........s...', '....s......s....', '.....s.hh.s.....', '......shhs......', '.......bb.......', '......bbbb......', '.......bb.......', '.......gg.......'], { o: '#7a1a1a', r: '#e53935', w: '#f4f4f4', s: '#d8d8d8', h: '#e8b48e', b: '#2a5bd7', g: '#3a3a3a' }, 0)
  };
  function itemsPart() {
    const bp = {}, rp = {}, itex = {};
    const item = (k, name, cat, comps, rec, n) => {
      const t = 'mchub_pl_i_' + k; rp['textures/items/' + t + '.png'] = MC.canvasPNG(PL.icons[k]()); itex[t] = { textures: 'textures/items/' + t };
      bp['items/mchub_pl_' + k + '.json'] = J({ format_version: '1.20.80', 'minecraft:item': { description: { identifier: P + k, menu_category: { category: cat } }, components: Object.assign({ 'minecraft:icon': t, 'minecraft:display_name': { value: name } }, comps) } });
      bp['recipes/mchub_pl_' + k + '.json'] = shapeless(P + k + '_recipe', rec, P + k, n);
    };
    item('jet_fuel', 'Авиатопливо', 'items', { 'minecraft:max_stack_size': 16, 'minecraft:use_modifiers': { use_duration: 0.1 } }, [['minecraft:coal', 2], ['minecraft:bucket', 1], ['minecraft:sugar', 1]]);
    item('parachute', 'Парашют', 'equipment', { 'minecraft:max_stack_size': 1, 'minecraft:use_modifiers': { use_duration: 0.1 } }, [['minecraft:white_wool', 3], ['minecraft:string', 3], ['minecraft:leather', 1]]);
    return { id: 'planes:items', bp, rp, itex };
  }

  // ================= скрипт: полёт, аэропорт, парашют =================
  function PLANES_SCRIPT() {
    const P = 'mchub:', RAD = Math.PI / 180;
    const SPEC = __SPEC__;
    const LEAD = sole('planes');
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
    const fwd = (yaw, pitch) => { const cp = Math.cos(pitch * RAD); return { x: -Math.sin(yaw * RAD) * cp, y: -Math.sin(pitch * RAD), z: Math.cos(yaw * RAD) * cp }; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const valid = e => safe(() => (typeof e.isValid === 'function' ? e.isValid() : e.isValid), false);
    const creative = p => safe(() => /creative/i.test(String(p.getGameMode())), false);
    const riders = e => safe(() => e.getComponent('minecraft:rideable').getRiders(), []) || [];
    const ridingOn = p => safe(() => p.getComponent('minecraft:riding').entityRidingOn);
    const NOSOLID = /^minecraft:(air|short_grass|tall_grass|grass|fern|large_fern|.*flower.*|poppy|dandelion|.*tulip|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|torch|.*_torch|.*sapling|snow_layer|vine|.*carpet|.*sign|.*button|lever|.*rail|wheat|carrots|potatoes|beetroot|reeds|sugar_cane|brown_mushroom|red_mushroom|deadbush|dead_bush|seagrass|kelp|ladder|web|fire|.*pressure_plate|tripwire|redstone_wire|structure_void|light_block.*|.*banner|.*_crop|.*_stem|sweet_berry_bush)$|^mchub:runway_light$/;
    const solid = b => !!b && !isAir(b) && !b.isLiquid && !NOSOLID.test(b.typeId);
    const wet = b => !!b && /water/.test(b.typeId);
    // что под самолётом: земля, вода или пусто (un — мир ещё не прогрузился)
    function under(d, L) {
      const b = blockAt(d, L.x, L.y - 0.08, L.z);
      if (b === undefined) return { un: true };
      if (solid(b)) return { solid: true, b, gy: Math.floor(L.y - 0.08) + 1 };
      let w = wet(b) ? b : null; if (!w) { const b2 = blockAt(d, L.x, L.y + 0.3, L.z); if (wet(b2)) w = b2; }
      if (w) { let top = Math.floor(w.location.y); for (let k = 0; k < 4; k++) { if (!wet(blockAt(d, L.x, top + 1, L.z))) break; top++; } return { water: true, wy: top + 0.88 }; }
      return {};
    }
    function heightAbove(d, L, max) { for (let k = 0; k <= max; k++) { const b = blockAt(d, L.x, L.y - k - 0.01, L.z); if (b === undefined) return max; if (solid(b) || wet(b)) return k; } return max; }
    const fuelOf = e => { const v = safe(() => e.getDynamicProperty('fuel')); return typeof v === 'number' ? v : 100; };
    const setFuel = (e, v) => safe(() => e.setDynamicProperty('fuel', Math.max(0, Math.min(100, v))));
    const hpOf = e => { const v = safe(() => e.getDynamicProperty('hp')); return typeof v === 'number' ? v : 3; };
    const setProp = (e, k, v) => safe(() => e.setProperty(k, v));
    const inv = p => safe(() => p.getComponent('minecraft:inventory').container);
    function count(p, id) { const c = inv(p); if (!c) return 0; let n = 0; for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === id) n += it.amount; } return n; }
    function take(p, id) { const c = inv(p); if (!c) return false; for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === id) { if (it.amount > 1) { it.amount--; c.setItem(i, it); } else c.setItem(i, undefined); return true; } } return false; }
    function takeHeld(p) { try { const c = inv(p), s = p.selectedSlotIndex, it = c.getItem(s); if (!it) return; if (it.amount > 1) { it.amount--; c.setItem(s, it); } else c.setItem(s, undefined); } catch (e) { } }
    function give(p, id, n) { const c = inv(p), st2 = new ItemStack(id, n || 1); let left = st2; try { if (c) left = c.addItem(st2); } catch (e) { left = st2; } if (left) safe(() => p.dimension.spawnItem(left, p.location)); }
    // ветер: меняется каждые 5 минут, в дождь сильнее
    const hs = n => { let h = (n * 374761393 + 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const CARD = { 0: 'south', 90: 'west', 180: 'north', 270: 'east' }, WDIR = { 0: 'юг', 90: 'запад', 180: 'север', 270: 'восток' }, WSTR = ['штиль', 'слабый', 'умеренный', 'сильный'];
    const CARDV = { south: { x: 0, z: 1 }, west: { x: -1, z: 0 }, north: { x: 0, z: -1 }, east: { x: 1, z: 0 } }, CARDN = { south: 'юг', west: 'запад', north: 'север', east: 'восток' };
    function wind() { const t = Math.floor(safe(() => world.getAbsoluteTime(), system.currentTick) / 6000); const a = Math.floor(hs(t) * 4) * 90; let str = Math.floor(hs(t + 77) * 3.2); if (raining()) str = Math.min(3, str + 1); return { a, str, x: -Math.sin(a * RAD), z: Math.cos(a * RAD) }; }
    const yawCard = yaw => ({ 0: 'south', 1: 'west', 2: 'north', '-2': 'north', '-1': 'east' })[Math.round(wrap(yaw) / 90)];
    function where(yaw, dx, dz) { const n = Math.round(wrap(Math.atan2(-dx, dz) / RAD - yaw) / 45); return ['сзади', 'сзади слева', 'слева', 'впереди слева', 'впереди', 'впереди справа', 'справа', 'сзади справа', 'сзади'][n + 4]; }
    const airports = () => { try { const v = JSON.parse(world.getDynamicProperty('mchub_airports') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    function nearestAirport(d, L) { let best = null, bd = 1e9; for (const a of airports()) { if (a.d !== d.id) continue; const dd = Math.hypot(a.x - L.x, a.z - L.z); if (dd < bd) { bd = dd; best = a; } } return best ? { a: best, dist: bd } : null; }
    const blk = n => { n = Math.round(n); const a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? 'блок' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'блока' : 'блоков'); };
    const cabin = (e, t) => { for (const r of riders(e)) if (r.typeId === 'minecraft:player') say(r, '§b[Капитан] §f' + t); };

    // ---------- полёт ----------
    const ST = new Map();
    const st = e => { let s = ST.get(e.id); if (!s) { const r = safe(() => e.getRotation(), { x: 0, y: 0 }); s = { yaw: r.y || 0, pitch: 0, roll: 0, v: 0, air: false, fy: 0, lastL: null, lastV: null, seen: -9, touch: T, hud: 0, eng: null, pr: 0, rl: 0, boom: false, said: {} }; ST.set(e.id, s); } s.touch = T; return s; };
    function boarded(p, e, s, sp) {
      const u = under(e.dimension, e.location); s.air = !(u.solid || u.water || u.un); s.v = s.air ? sp.vto : 0; s.fy = 0; s.lastL = null; s.lastV = null; s.pitch = 0; s.said = {};
      const r = safe(() => e.getRotation()); if (r) s.yaw = r.y;
      snd(p, 'random.door_open', 0.8);
      if (!safe(() => p.getDynamicProperty('mchub_pl_seen'))) {
        safe(() => p.setDynamicProperty('mchub_pl_seen', true));
        say(p, '§b' + sp.n + '! §fКак летать: смотри вверх — разгон и взлёт. В воздухе самолёт летит туда, куда ты смотришь. Смотри прямо — едешь по земле, вниз — тормоз. Присядь — выйти (в воздухе раскроется парашют). Держи парашют в подарок!');
        if (count(p, P + 'parachute') < 1) give(p, P + 'parachute', 1);
      } else bar(p, '§f' + sp.n + ': смотри вверх — разгон и взлёт');
    }
    function blocked(d, L, v, sp) {
      const n = Math.hypot(v.x, v.y, v.z) || 1, ux = v.x / n, uy = v.y / n, uz = v.z / n, r = sp.w / 2 + 0.5;
      for (const k of [r - 0.6, r, r + 0.8]) for (const hy of [0.3, sp.h * 0.6]) if (solid(blockAt(d, L.x + ux * k, L.y + hy + uy * k, L.z + uz * k))) return true;
      return uy < -0.3 && solid(blockAt(d, L.x + ux, L.y - 0.4, L.z + uz));
    }
    function stepUp(d, gy, L, h, sp) { const r = sp.w / 2 + 0.35, x = L.x + h.x * r, z = L.z + h.z * r; return solid(blockAt(d, x, gy + 0.2, z)) && !solid(blockAt(d, x, gy + 1.2, z)) && !solid(blockAt(d, x, gy + sp.h + 0.6, z)); }
    function land(p, e, s, sp, water) {
      s.air = false; s.fy = 0;
      if (T - (s.landT || -999) < 60) return; s.landT = T;
      if (water && !sp.water) { snd(p, 'random.splash', 1); bar(p, '§eПлюх! Этот самолёт плавает, но взлететь с воды может только Гидроплан. Плыви к берегу.'); return; }
      const soft = s.pitch < 25; snd(p, soft ? 'random.levelup' : 'random.anvil_land', soft ? 1.4 : 1.2);
      bar(p, soft ? '§aМягкая посадка! Смотри вниз — тормоз.' : '§eЖёсткая посадка! В следующий раз снижайся плавнее.');
      if (sp.liner) cabin(e, 'Мы приземлились. Спасибо, что летите с нами!');
    }
    function crash(p, e, s, sp, rs) {
      const d = e.dimension, L = e.location, hp = hpOf(e) - 1;
      for (let i = 0; i < 6; i++) ptc(d, 'minecraft:large_explosion', { x: L.x + (Math.random() - .5) * 3, y: L.y + 1 + Math.random(), z: L.z + (Math.random() - .5) * 3 });
      safe(() => e.getComponent('minecraft:rideable').ejectRiders());
      for (const r of rs) if (r.typeId === 'minecraft:player') { fx(r, 'resistance', 80, 4); fx(r, 'slow_falling', 120, 0); snd(r, 'random.explode', 1); }
      s.v = 0; s.air = false; s.fy = 0; s.lastL = null; s.lastV = null; s.seen = -9;
      safe(() => e.clearVelocity());
      if (hp <= 0) { safe(() => d.spawnItem(new ItemStack('minecraft:iron_ingot', 3), L)); safe(() => e.remove()); ST.delete(e.id); say(p, '§cСамолёт разбился вдребезги! Остались железки — скрафти новый.'); }
      else { safe(() => e.setDynamicProperty('hp', hp)); say(p, '§eАвария! Прочность самолёта: ' + hp + ' из 3. Почини: нажми на самолёт с железным слитком.'); }
    }
    const CROPS = /^minecraft:(wheat|carrots|potatoes|beetroot|melon_stem|pumpkin_stem)$/;
    function dust(p, d, L) {
      let n = 0;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let k = 1; k <= 10; k++) {
        const b = blockAt(d, L.x + dx, L.y - k, L.z + dz); if (!b) break; if (isAir(b)) continue;
        if (CROPS.test(b.typeId)) { const g = safe(() => b.permutation.getState('growth')); if (typeof g === 'number' && g < 7) { safe(() => b.setPermutation(b.permutation.withState('growth', Math.min(7, g + 2)))); n++; ptc(d, 'minecraft:villager_happy', { x: b.location.x + .5, y: b.location.y + .6, z: b.location.z + .5 }); } }
        break;
      }
      for (let i = 0; i < 4; i++) ptc(d, 'minecraft:water_splash_particle', { x: L.x + (Math.random() - .5) * 4, y: L.y - 0.3, z: L.z + (Math.random() - .5) * 4 });
      if (n) bar(p, '§aПолил поле: подросло растений — ' + n + '!');
    }
    function extras(p, e, s, sp, L, d) {
      s.hud++;
      const b = fwd(s.yaw, s.pitch);
      if (sp.dust && s.air && s.hud % 10 === 0 && heightAbove(d, L, 9) <= 8) dust(p, d, L);
      if (sp.smoke && s.air && s.hud % 2 === 0) ptc(d, P + 'pl_smoke' + (Math.floor(T / 30) % 6), { x: L.x - b.x * 3.5, y: L.y + 1 - b.y * 3.5, z: L.z - b.z * 3.5 });
      if (sp.jet && s.air && s.hud % 2 === 0) ptc(d, P + 'pl_trail', { x: L.x - b.x * 5.4, y: L.y + 1.3 - b.y * 5.4, z: L.z - b.z * 5.4 });
      if (sp.jet) { if (s.v > 1.6 && !s.boom) { s.boom = true; snd(p, 'random.explode', 0.5); ptc(d, 'minecraft:sonic_explosion', { x: L.x - b.x * 4, y: L.y + 1.2, z: L.z - b.z * 4 }); bar(p, '§b§lЗвуковой барьер!'); } if (s.v < 1.4) s.boom = false; }
      if (sp.liner && s.air && L.y > 140 && !s.said.high) { s.said.high = true; cabin(e, 'Мы набрали высоту. Можно смотреть в окна!'); }
      if (!s.air) s.said.high = false;
      if (s.eng && s.hud % 16 === 0) snd(p, sp.jet ? 'mob.blaze.breathe' : 'minecart.base', sp.jet ? 0.5 : 0.6 + s.v * 0.6);
      if (s.air && s.v > 0.9 && s.hud % 30 === 0) snd(p, 'elytra.loop', 1);
    }
    function hud(p, e, s, sp, fuel, L, d) {
      if (s.hud % 10 !== 1) return;
      const hp = hpOf(e);
      const l1 = '§f' + sp.n + ' §7| §e' + Math.round(s.v * 260) + ' км/ч §7| §bвысота ' + Math.round(L.y) + ' §7| ' + (fuel < 15 ? '§c' : '§a') + 'топливо ' + Math.ceil(fuel) + '% §7| ' + (hp < 2 ? '§c' : '§f') + 'прочность ' + hp + '/3';
      let l2;
      if (!s.air && s.wet && !sp.water) l2 = '§eС воды взлетает только Гидроплан — плыви к берегу';
      else if (!s.air) l2 = fuel <= 0 ? '§cНет топлива: нажми на самолёт канистрой или подкати к колонке' : '§7Смотри вверх — разгон и взлёт, прямо — ехать, вниз — тормоз';
      else if (s.v < sp.vto * 0.8) l2 = '§cСваливание! Опусти нос вниз';
      else if (fuel <= 0) l2 = '§cМотор заглох — плавно снижайся и садись';
      else { const a = nearestAirport(d, L); l2 = a && a.dist > 30 ? '§7Аэропорт: ' + where(s.yaw, a.a.x - L.x, a.a.z - L.z) + ', ' + blk(a.dist) : '§7Летишь туда, куда смотришь. Присядь — прыгнуть с парашютом'; }
      bar(p, l1 + '\n' + l2);
      if (fuel < 15 && fuel > 0 && s.hud % 60 === 1) snd(p, 'note.pling', 0.5);
    }
    function fly(p, e, rs) {
      const sp = SPEC[e.typeId], d = e.dimension, L = e.location, s = st(e);
      if (s.seen < T - 2) boarded(p, e, s, sp);
      s.seen = T;
      let fuel = fuelOf(e); const eng = fuel > 0;
      const look = clamp(pitchOf(p), -89, 89), ly = yawOf(p);
      let thr = 1; const mv = safe(() => p.inputInfo.getMovementVector()); if (mv && typeof mv.y === 'number') { if (mv.y > 0.3) thr = 1.15; else if (mv.y < -0.3) thr = 0.55; }
      // упёрлись в блок: быстро — авария, медленно — толчок
      if (s.lastL && s.lastV) {
        const exp = Math.hypot(s.lastV.x, s.lastV.y, s.lastV.z), mov = Math.hypot(L.x - s.lastL.x, L.y - s.lastL.y, L.z - s.lastL.z);
        if (exp > 0.25 && mov < exp * 0.35 && blocked(d, L, s.lastV, sp)) { if (exp > Math.max(0.5, sp.vto * 1.1)) { crash(p, e, s, sp, rs); return; } s.v *= 0.3; }
      }
      const u = under(d, L);
      if (u.un) { s.lastL = null; safe(() => e.clearVelocity()); return; }
      s.wet = !!u.water;
      const dy = wrap(ly - s.yaw), mt = s.air ? sp.turn : 3.2, turn = clamp(dy, -mt, mt);
      s.yaw = wrap(s.yaw + turn);
      let vel;
      if (s.air) {
        let tp = clamp(look, -35, 45); if (!eng) tp = Math.max(tp, 8);
        const stall = s.v < sp.vto * 0.8; if (stall) tp = Math.max(tp, 30);
        s.pitch += clamp(tp - s.pitch, -2.5, 2.5);
        const sn = Math.sin(s.pitch * RAD), tgt = clamp(eng ? sp.vmax * (thr + 0.6 * sn) : sp.vmax * (0.45 + 0.9 * sn), 0, sp.vmax * 1.3);
        s.v += (tgt - s.v) * 0.03;
        const f = fwd(s.yaw, s.pitch); vel = { x: f.x * s.v, y: f.y * s.v, z: f.z * s.v };
        if (stall) vel.y -= 0.18;
        const w = wind(); vel.x += w.x * 0.012 * w.str; vel.z += w.z * 0.012 * w.str;
        if (L.y > 310 && vel.y > 0) vel.y = 0;
        s.roll += (clamp(turn * 10, -55, 55) - s.roll) * 0.15;
        if (u.solid && vel.y <= 0.02) land(p, e, s, sp, false); else if (u.water && vel.y <= 0.02) land(p, e, s, sp, true);
      } else {
        s.roll *= 0.8; s.pitch += clamp(-s.pitch, -3, 3);
        const onRun = !!(u.solid && /^mchub:runway/.test(u.b.typeId)), stuck = !!u.water && !sp.water;
        if (look < -6 && eng && !stuck) s.v = Math.min(sp.vmax * 0.95, s.v + sp.acc * (onRun ? 1.8 : 1) * thr);
        else if (look > 35) s.v = Math.max(0, s.v - (onRun ? 0.05 : 0.03));
        else s.v += clamp((eng ? (stuck ? 0.08 : 0.16) : 0) - s.v, -0.015, 0.008);
        if (stuck) s.v = Math.min(s.v, 0.1);
        if (s.v < 0) s.v = 0;
        const h = fwd(s.yaw, 0); vel = { x: h.x * s.v, y: 0, z: h.z * s.v };
        if (u.solid) { vel.y = clamp((u.gy - L.y) * 0.5, -0.2, 0.2); s.fy = 0; if (s.v > 0.03 && stepUp(d, u.gy, L, h, sp)) vel.y = 1.05; }
        else if (u.water) { vel.y = clamp((u.wy - 0.12 - L.y) * 0.3, -0.15, 0.15); s.fy = 0; }
        else { s.fy = Math.max(-1.2, s.fy - 0.06); vel.y = s.fy; if (s.v >= sp.vto && eng && look < 30) { s.air = true; s.fy = 0; } }
        if (look < -6 && eng && s.v >= sp.vto && !stuck && !s.air) {
          s.air = true; s.pitch = -6; vel.y = 0.15; snd(p, 'random.orb', 0.6); bar(p, '§bВзлёт! Теперь смотри, куда хочешь лететь.');
          if (sp.liner) cabin(e, 'Уважаемые пассажиры, мы взлетаем. Пристегните ремни!');
        }
      }
      safe(() => e.clearVelocity()); safe(() => e.applyImpulse(vel));
      safe(() => e.setRotation({ x: 0, y: s.yaw }));
      s.lastL = { x: L.x, y: L.y, z: L.z }; s.lastV = vel;
      if (eng) {
        fuel = Math.max(0, fuel - sp.fuel * (s.air ? thr : (s.v > 0.02 ? 0.4 : 0.15))); setFuel(e, fuel);
        if (fuel <= 0) { snd(p, 'random.fizz', 0.6); bar(p, '§cТопливо кончилось! Мотор заглох — плавно снижайся и садись.'); }
      }
      const pr = Math.round(s.pitch), rl = Math.round(s.roll), on = fuel > 0;
      if (pr !== s.pr) { s.pr = pr; setProp(e, 'mchub:pitch', pr); }
      if (rl !== s.rl) { s.rl = rl; setProp(e, 'mchub:roll', rl); }
      if (s.eng !== on) { s.eng = on; setProp(e, 'mchub:eng', on); }
      extras(p, e, s, sp, L, d);
      hud(p, e, s, sp, fuel, L, d);
    }
    function passenger(p, e) { if (T % 20) return; const s = ST.get(e.id); bar(p, '§fТы пассажир. ' + (s && s.air ? 'Высота ' + Math.round(e.location.y) + ', скорость ' + Math.round(s.v * 260) + ' км/ч' : 'Ждём взлёта') + '. Присядь — выйти'); }

    // ---------- парашют ----------
    const CH = new Map(), LASTRIDE = new Map();
    function openChute(p, auto) {
      const cr = creative(p);
      if (!cr && !take(p, P + 'parachute')) return false;
      const L = p.location, d = p.dimension;
      const c = safe(() => d.spawnEntity(P + 'chute', { x: L.x, y: L.y, z: L.z }));
      if (!c) { if (!cr) give(p, P + 'parachute', 1); return false; }
      safe(() => c.setRotation({ x: 0, y: yawOf(p) }));
      if (!safe(() => c.getComponent('minecraft:rideable').addRider(p), false)) { safe(() => c.remove()); if (!cr) give(p, P + 'parachute', 1); return false; }
      CH.set(c.id, { c, p: p.id, t: 0, cr });
      snd(p, 'armor.equip_leather', 0.6);
      bar(p, '§a' + (auto ? 'Парашют раскрылся сам! ' : 'Парашют раскрыт! ') + '§fСмотри, куда лететь. Присядь — отцепиться.');
      return true;
    }
    function chutes() {
      for (const [id, o] of CH) {
        const c = o.c; if (!valid(c)) { CH.delete(id); continue; }
        o.t++;
        const r = riders(c)[0], owner = r || players().find(q => q.id === o.p);
        const L = c.location, d = c.dimension, bl = blockAt(d, L.x, L.y - 0.15, L.z);
        const ground = solid(bl) || wet(bl) || wet(blockAt(d, L.x, L.y + 0.1, L.z));
        if (!r || ground || o.t > 2400) {
          safe(() => c.getComponent('minecraft:rideable').ejectRiders()); safe(() => c.remove()); CH.delete(id);
          if (owner) { fx(owner, 'slow_falling', 30, 0); if (!o.cr) give(owner, P + 'parachute', 1); if (r) { snd(owner, 'random.levelup', 1.6); bar(owner, '§aМягкая посадка! Парашют сложен обратно в рюкзак.'); } else bar(owner, '§eОтцепился! Парашют вернулся в рюкзак.'); }
          continue;
        }
        const y = yawOf(r), f = fwd(y, 0), w = wind();
        safe(() => c.clearVelocity()); safe(() => c.applyImpulse({ x: f.x * 0.13 + w.x * 0.025 * w.str, y: -0.12, z: f.z * 0.13 + w.z * 0.025 * w.str }));
        safe(() => c.setRotation({ x: 0, y }));
        if (o.t % 20 === 0) bar(r, '§fПарашют: до земли ' + blk(heightAbove(d, L, 64)) + '. Смотри, куда лететь.');
      }
    }
    function onFoot(p) {
      const lr = LASTRIDE.get(p.id);
      if (lr && T - lr.t <= 3) {
        LASTRIDE.delete(p.id);
        if (lr.air && heightAbove(p.dimension, p.location, 6) >= 5 && !openChute(p, true)) say(p, '§eБез парашюта! Скрафти парашют: 3 белой шерсти, 3 нитки и кожа.');
        return;
      }
      if (T % 2 || creative(p)) return;
      const v = safe(() => p.getVelocity()); if (!v || v.y > -0.85) return;
      if (safe(() => p.isGliding, false) || safe(() => p.isInWater, false)) return;
      if (count(p, P + 'parachute') < 1 || heightAbove(p.dimension, p.location, 8) < 6) return;
      openChute(p, true);
    }

    // каждый тик: пилоты, пассажиры, парашюты
    system.runInterval(() => {
      if (!LEAD()) return;
      for (const p of players()) {
        const e = ridingOn(p);
        if (e && SPEC[e.typeId]) {
          const rs = riders(e), pilot = rs.find(r => r.typeId === 'minecraft:player');
          LASTRIDE.set(p.id, { t: T, air: !!(ST.get(e.id) || {}).air });
          if (pilot && pilot.id === p.id) fly(p, e, rs); else passenger(p, e);
          continue;
        }
        if (e && e.typeId === P + 'chute') continue;
        onFoot(p);
      }
      chutes();
    }, 1);
    // самолёты без пилота: стоят, плавают или падают; брошенные парашюты убираем
    system.runInterval(() => {
      if (!LEAD()) return;
      const done = new Set();
      for (const p of players()) {
        for (const c of safe(() => p.dimension.getEntities({ families: ['mchub_chute'], location: p.location, maxDistance: 96 }), []) || []) if (!CH.has(c.id) && !riders(c).length) safe(() => c.remove());
        for (const e of safe(() => p.dimension.getEntities({ families: ['mchub_plane'], location: p.location, maxDistance: 160 }), []) || []) {
          if (done.has(e.id)) continue; done.add(e.id);
          const s = st(e); if (s.seen >= T - 2) continue;
          const L = e.location, u = under(e.dimension, L); if (u.un) continue;
          if (s.eng) { s.eng = false; setProp(e, 'mchub:eng', false); }
          if (s.pr || s.rl) { s.pr = 0; s.rl = 0; s.pitch = 0; s.roll = 0; setProp(e, 'mchub:pitch', 0); setProp(e, 'mchub:roll', 0); }
          if (u.solid) { if (s.fy || s.v) { s.fy = 0; s.v = 0; s.air = false; safe(() => e.clearVelocity()); } }
          else if (u.water) { s.fy = 0; s.v = 0; s.air = false; safe(() => e.clearVelocity()); safe(() => e.applyImpulse({ x: 0, y: clamp((u.wy - 0.12 - L.y) * 0.3, -0.15, 0.15), z: 0 })); }
          else { s.fy = Math.max(-1.6, s.fy - 0.24); s.v = 0; safe(() => e.clearVelocity()); safe(() => e.applyImpulse({ x: 0, y: s.fy, z: 0 })); }
        }
      }
      if (T % 1200 < 4) for (const [id, s] of ST) if (T - s.touch > 2400) ST.delete(id);
    }, 4);

    // ---------- нажатия на самолёт: канистра, железо (починка), поводок (животные в грузовой) ----------
    const ANIMALS = /^minecraft:(cow|sheep|pig|chicken|goat|rabbit|mooshroom|frog|turtle|panda|fox|armadillo|llama|camel|polar_bear|sniffer|donkey|horse|mule|cat|wolf|parrot|ocelot|axolotl)$/;
    const RU = { cow: 'корова', sheep: 'овца', pig: 'свинья', chicken: 'курица', goat: 'коза', rabbit: 'кролик', mooshroom: 'грибная корова', frog: 'лягушка', turtle: 'черепаха', panda: 'панда', fox: 'лиса', armadillo: 'броненосец', llama: 'лама', camel: 'верблюд', polar_bear: 'белый медведь', sniffer: 'нюхач', donkey: 'осёл', horse: 'лошадь', mule: 'мул', cat: 'кошка', wolf: 'волк', parrot: 'попугай', ocelot: 'оцелот', axolotl: 'аксолотль' };
    const cargoOf = e => { try { const v = JSON.parse(e.getDynamicProperty('cargo') || '[]'); return Array.isArray(v) ? v : []; } catch (x) { return []; } };
    function unload(e) { const L = e.location, d = e.dimension, l = cargoOf(e); for (const a of l) { const m = safe(() => d.spawnEntity(a.t, { x: L.x + (Math.random() - .5) * 3, y: L.y + 0.2, z: L.z + (Math.random() - .5) * 3 })); if (m && a.n) safe(() => { m.nameTag = a.n; }); } safe(() => e.setDynamicProperty('cargo', '[]')); return l.length; }
    function cargo(p, e) {
      if (cargoOf(e).length) { if ((ST.get(e.id) || {}).air) { bar(p, '§eВыгружать животных можно только на земле.'); return; } const n = unload(e); snd(p, 'random.pop', 0.7); bar(p, '§aВыгрузил животных: ' + n); return; }
      const d = e.dimension, L = e.location, load = [], cnt = {};
      for (const m of safe(() => d.getEntities({ location: L, maxDistance: 8 }), []) || []) {
        if (load.length >= 6) break;
        if (!ANIMALS.test(m.typeId) || safe(() => m.getComponent('minecraft:is_tamed')) || ridingOn(m)) continue;
        load.push({ t: m.typeId, n: m.nameTag || '' }); const k = m.typeId.split(':')[1]; cnt[k] = (cnt[k] || 0) + 1;
        ptc(d, 'minecraft:villager_happy', m.location); safe(() => m.remove());
      }
      if (!load.length) { bar(p, '§eРядом нет животных (до 8 блоков). Подведи их поближе к самолёту.'); return; }
      safe(() => e.setDynamicProperty('cargo', JSON.stringify(load))); snd(p, 'random.pop', 0.8);
      say(p, '§aЗагрузил в самолёт: ' + Object.keys(cnt).map(k => RU[k] + ' — ' + cnt[k]).join(', ') + '. §fПрилетишь — нажми на самолёт поводком ещё раз, и они выйдут.');
    }
    const wants = (e, id) => id === P + 'jet_fuel' || (id === 'minecraft:iron_ingot' && hpOf(e) < 3) || (id === 'minecraft:lead' && SPEC[e.typeId].cargo);
    function useOnPlane(p, e, id) {
      if (!valid(e)) return;
      if (id === P + 'jet_fuel') { let f = fuelOf(e); if (f >= 100) { bar(p, '§aБак и так полный — садись и лети!'); return; } f = Math.min(100, f + 50); setFuel(e, f); if (!creative(p)) takeHeld(p); snd(p, 'bucket.fill_lava', 1.3); bar(p, '§6Заправлено: ' + Math.round(f) + '%'); return; }
      if (id === 'minecraft:iron_ingot') { const h = hpOf(e); if (h >= 3) return; safe(() => e.setDynamicProperty('hp', h + 1)); if (!creative(p)) takeHeld(p); snd(p, 'random.anvil_use', 1.3); bar(p, '§aПочинил! Прочность ' + (h + 1) + ' из 3.'); return; }
      if (id === 'minecraft:lead') cargo(p, e);
    }
    let beforeOK = false;
    try { world.beforeEvents.playerInteractWithEntity.subscribe(ev => { if (!LEAD()) return; const e = ev.target, it = ev.itemStack; if (!e || !SPEC[e.typeId] || !it || !wants(e, it.typeId)) return; ev.cancel = true; const p = ev.player, id = it.typeId; system.run(() => useOnPlane(p, e, id)); }); beforeOK = true; } catch (x) { }
    try { world.afterEvents.playerInteractWithEntity.subscribe(ev => { if (beforeOK || !LEAD()) return; const e = ev.target, p = ev.player, it = held(p); if (!e || !SPEC[e.typeId] || !it || !wants(e, it.typeId)) return; useOnPlane(p, e, it.typeId); }); } catch (x) { }
    // 3 удара — самолёт складывается обратно в предмет
    const HITS = new Map();
    try {
      world.afterEvents.entityHitEntity.subscribe(ev => {
        if (!LEAD()) return; const p = ev.damagingEntity, e = ev.hitEntity;
        if (!p || p.typeId !== 'minecraft:player' || !e || !SPEC[e.typeId]) return;
        if (riders(e).length) { bar(p, '§eВ самолёте кто-то сидит.'); return; }
        const h = HITS.get(e.id) || { n: 0, t: 0 }; h.n = T - h.t < 40 ? h.n + 1 : 1; h.t = T; HITS.set(e.id, h);
        if (h.n < 3) { bar(p, '§7Ударь ещё ' + (3 - h.n) + ' раз — самолёт сложится в предмет'); return; }
        HITS.delete(e.id); unload(e);
        if (!creative(p)) safe(() => e.dimension.spawnItem(new ItemStack(e.typeId + '_spawn_egg', 1), e.location));
        safe(() => e.remove()); ST.delete(e.id); snd(p, 'random.pop', 0.8);
      });
    } catch (x) { }
    // предметы в руке: парашют и канистра
    try {
      world.afterEvents.itemUse.subscribe(ev => {
        if (!LEAD()) return; const p = ev.source, it = ev.itemStack; if (!p || !it) return;
        const e = ridingOn(p);
        if (it.typeId === P + 'parachute') {
          if (e && SPEC[e.typeId]) {
            if (!(ST.get(e.id) || {}).air || heightAbove(e.dimension, e.location, 5) < 4) { bar(p, '§eПарашют нужен в воздухе. На земле просто присядь, чтобы выйти.'); return; }
            safe(() => e.getComponent('minecraft:rideable').ejectRider(p)); LASTRIDE.delete(p.id); system.runTimeout(() => openChute(p, false), 2); return;
          }
          if (e && e.typeId === P + 'chute') return;
          if (!safe(() => p.isOnGround, false) && heightAbove(p.dimension, p.location, 5) >= 4) openChute(p, false);
          else bar(p, '§eПрыгай с высоты: парашют раскроется сам, когда быстро падаешь. Или нажми «использовать» в полёте.');
          return;
        }
        if (it.typeId === P + 'jet_fuel') { if (e && SPEC[e.typeId]) useOnPlane(p, e, it.typeId); else bar(p, '§eНажми канистрой на самолёт — заправишь его на 50%.'); }
      });
    } catch (x) { }

    // ---------- блоки аэропорта ----------
    const socks = () => { try { const v = JSON.parse(world.getDynamicProperty('mchub_windsocks') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    function remember(b) { const l = socks(), k = b.dimension.id + '|' + b.location.x + '|' + b.location.y + '|' + b.location.z; if (l.indexOf(k) < 0) { l.push(k); while (l.length > 64) l.shift(); safe(() => world.setDynamicProperty('mchub_windsocks', JSON.stringify(l))); } }
    const turnSock = (b, w) => safe(() => b.setPermutation(b.permutation.withState('minecraft:cardinal_direction', CARD[w.a])));
    let lastA = null;
    system.runInterval(() => {
      if (!LEAD()) return; const w = wind(); if (w.a === lastA) return; lastA = w.a;
      for (const k of socks()) { const q = k.split('|'), d = safe(() => world.getDimension(q[0])); const b = d && blockAt(d, +q[1], +q[2], +q[3]); if (b && b.typeId === P + 'windsock') turnSock(b, w); }
    }, 100);
    try { world.afterEvents.playerPlaceBlock.subscribe(ev => { const b = ev.block; if (!LEAD() || !b || b.typeId !== P + 'windsock') return; remember(b); turnSock(b, wind()); }); } catch (x) { }
    const windText = w => w.str ? 'дует на ' + WDIR[w.a] + ', ' + WSTR[w.str] : 'штиль — ветра нет';
    function pump(p, b) {
      const it = held(p);
      if (it && it.typeId === 'minecraft:bucket') { if (!creative(p)) takeHeld(p); give(p, P + 'jet_fuel', 1); snd(p, 'bucket.fill_lava', 1.2); bar(p, '§6Налил канистру авиатоплива!'); return; }
      const L = b.location, list = safe(() => b.dimension.getEntities({ families: ['mchub_plane'], location: { x: L.x + .5, y: L.y, z: L.z + .5 }, maxDistance: 12 }), []) || [];
      if (!list.length) { bar(p, '§eПодкати самолёт к колонке (до 12 блоков) и нажми ещё раз. С пустым ведром в руке — нальёшь канистру.'); return; }
      for (const e of list) setFuel(e, 100);
      snd(p, 'bucket.fill_lava', 1); ptc(b.dimension, 'minecraft:villager_happy', { x: L.x + .5, y: L.y + 1.3, z: L.z + .5 });
      bar(p, '§6Заправлено до 100%: ' + list.map(e => SPEC[e.typeId].n).join(', '));
    }
    function desk(p, b) {
      const d = b.dimension, L = b.location, yaw = yawOf(p), all = safe(() => d.getEntities({ families: ['mchub_plane'], location: L, maxDistance: 200 }), []) || [];
      if (p.isSneaking) {
        const free = all.filter(e => !riders(e).length && dist(e.location, L) > 7).sort((a, c) => dist(a.location, L) - dist(c.location, L));
        if (!free.length) { bar(p, '§eСвободных самолётов поблизости нет (до 200 блоков).'); return; }
        const e = free[0], f = CARDV[safe(() => b.permutation.getState('minecraft:cardinal_direction'), 'south')] || CARDV.south;
        safe(() => e.teleport({ x: L.x + .5 + f.x * 5, y: L.y, z: L.z + .5 + f.z * 5 }, { dimension: d })); ST.delete(e.id);
        snd(p, 'random.orb', 0.8); bar(p, '§a[Диспетчер] ' + SPEC[e.typeId].n + ' подогнан к вышке!'); return;
      }
      let m = '§b[Диспетчер] §fВетер: ' + windText(wind()) + (raining() ? ', идёт дождь' : '') + '.';
      m += all.length ? '\n§fСамолёты рядом: ' + all.slice(0, 6).map(e => SPEC[e.typeId].n + ' — ' + Math.round(dist(e.location, L)) + ' бл. ' + where(yaw, e.location.x - L.x, e.location.z - L.z) + ', топливо ' + Math.round(fuelOf(e)) + '%, прочность ' + hpOf(e) + '/3').join('; ') + '.' : '\n§fСамолётов поблизости нет.';
      const ap = airports().filter(a => a.d === d.id).map(a => ({ a, dd: Math.hypot(a.x - L.x, a.z - L.z) })).filter(o => o.dd > 60).sort((x, y) => x.dd - y.dd)[0];
      if (ap) m += '\n§fДругой аэропорт: ' + blk(ap.dd) + ', ' + where(yaw, ap.a.x - L.x, ap.a.z - L.z) + '.';
      m += '\n§7Присядь и нажми на пульт — вызвать свободный самолёт к вышке.';
      say(p, m); snd(p, 'random.click', 1);
    }
    // аэропорт: полоса 48 блоков туда, куда смотришь, ангар с колонкой справа, вышка с пультом, огни и ветроуказатель
    const KIT = new Map();
    function build(p, b, f) {
      const d = b.dimension, X = b.location.x, Y = b.location.y, Z = b.location.z, F = CARDV[f], R = { x: -F.z, z: F.x };
      const W = (a, c) => ({ x: X + F.x * a + R.x * c, z: Z + F.z * a + R.z * c });
      const box = (a1, c1, y1, a2, c2, y2, blk, rep) => { const p1 = W(a1, c1), p2 = W(a2, c2); return 'fill ' + p1.x + ' ' + (Y + y1) + ' ' + p1.z + ' ' + p2.x + ' ' + (Y + y2) + ' ' + p2.z + ' ' + blk + (rep ? ' replace ' + rep : ''); };
      const put = (a, c, y, blk) => { const q = W(a, c); return 'setblock ' + q.x + ' ' + (Y + y) + ' ' + q.z + ' ' + blk; };
      const along = ' ["minecraft:cardinal_direction"="' + f + '"]', toRun = ' ["minecraft:cardinal_direction"="' + yawCard(Math.atan2(R.x, -R.z) / RAD) + '"]';
      const C = [box(0, -7, 0, 47, 18, 14, 'air')];
      for (const r of ['air', 'water', 'flowing_water', 'lava', 'flowing_lava']) C.push(box(0, -7, -4, 47, 18, -1, 'stone', r));
      C.push(box(0, -7, -1, 47, 18, -1, 'grass_block'), box(0, -4, -1, 47, 4, -1, 'mchub:runway'));
      for (let a = 5; a <= 41; a += 6) C.push(box(a, 0, -1, a + 2, 0, -1, 'mchub:runway_mark' + along));
      for (const a0 of [1, 43]) for (const c of [-3, -1, 1, 3]) C.push(box(a0, c, -1, a0 + 3, c, -1, 'mchub:runway_mark' + along));
      for (let a = 0; a <= 47; a += 4) C.push(put(a, -5, 0, 'mchub:runway_light'), put(a, 5, 0, 'mchub:runway_light'));
      for (const c of [-4, -3, 3, 4]) C.push(put(0, c, 0, 'mchub:runway_light ["mchub:color"=1]'), put(47, c, 0, 'mchub:runway_light ["mchub:color"=2]'));
      // перрон и ангар
      C.push(box(4, 5, -1, 19, 18, -1, 'mchub:runway'));
      for (let a = 4; a <= 19; a += 3) C.push(put(a, 8, 0, 'mchub:runway_light ["mchub:color"=3]'));
      C.push(box(6, 18, 0, 17, 18, 5, 'light_gray_concrete'), box(6, 9, 0, 6, 17, 5, 'light_gray_concrete'), box(17, 9, 0, 17, 17, 5, 'light_gray_concrete'));
      C.push(box(6, 9, 5, 17, 9, 5, 'yellow_concrete'), box(5, 8, 6, 18, 19, 6, 'gray_concrete'), box(8, 18, 3, 15, 18, 3, 'glass'), put(11, 13, 6, 'sea_lantern'), put(12, 13, 6, 'sea_lantern'));
      C.push(put(8, 16, 0, 'mchub:fuel_pump' + toRun));
      // вышка
      C.push(box(25, 11, 0, 27, 13, 8, 'white_concrete'), box(24, 10, 9, 28, 14, 9, 'white_concrete'), box(24, 10, 10, 28, 14, 11, 'glass'), box(24, 10, 12, 28, 14, 12, 'gray_concrete'));
      C.push(put(26, 12, 13, 'mchub:runway_light ["mchub:color"=2]'), put(26, 9, 0, 'mchub:atc_console' + toRun));
      C.push(put(2, -7, 0, 'mchub:windsock ["minecraft:cardinal_direction"="' + CARD[wind().a] + '"]'));
      say(p, '§b[Аэропорт] §fСтрою…'); snd(p, 'random.anvil_use', 0.8);
      let i = 0;
      const job = system.runInterval(() => {
        for (let k = 0; k < 6 && i < C.length; k++, i++) run(d, C[i]);
        if (i < C.length) return;
        system.clearRun(job);
        const mid = W(24, 0), l = airports(); l.push({ d: d.id, x: mid.x, z: mid.z, y: Y }); while (l.length > 30) l.shift();
        safe(() => world.setDynamicProperty('mchub_airports', JSON.stringify(l)));
        const s0 = W(2, -7), sb = blockAt(d, s0.x, Y, s0.z); if (sb) remember(sb);
        for (let k = 0; k < 10; k++) { const q = W(k * 5, 0); ptc(d, 'minecraft:villager_happy', { x: q.x + .5, y: Y + .5, z: q.z + .5 }); }
        snd(p, 'random.levelup', 1); say(p, '§a[Аэропорт] Готово! Аэропорт №' + l.length + ': полоса на ' + CARDN[f] + ', ангар с колонкой справа, вышка с пультом диспетчера. Ставь самолёт в начало полосы и взлетай!');
      }, 1);
    }
    function kitUse(p, b) {
      const k = b.dimension.id + b.location.x + ',' + b.location.y + ',' + b.location.z, prev = KIT.get(k), f = yawCard(yawOf(p));
      if (prev === undefined || T - prev > 200) { KIT.set(k, T); snd(p, 'random.click', 1); say(p, '§b[Аэропорт] §fПострою аэропорт: взлётную полосу на 48 блоков туда, куда ты смотришь (на ' + CARDN[f] + '), ангар с заправкой справа, вышку с пультом диспетчера, огни и ветроуказатель. Всё, что мешает (деревья, трава, вода), уберу. §eНажми ещё раз, чтобы построить.'); return; }
      KIT.delete(k); build(p, b, f);
    }
    onUse((p, b) => {
      if (!LEAD()) return;
      const id = b.typeId, h = held(p), placing = h && /^mchub:(runway|windsock|airport)/.test(h.typeId);
      if (id === P + 'airport_kit') kitUse(p, b);
      else if (id === P + 'runway_light' && !placing) { const c = ((safe(() => b.permutation.getState('mchub:color'), 0) || 0) + 1) % 4; safe(() => b.setPermutation(b.permutation.withState('mchub:color', c))); snd(p, 'random.click', 1.2); bar(p, '§fОгонь полосы: ' + ['белый', 'зелёный', 'красный', 'синий'][c]); }
      else if (id === P + 'windsock' && !placing) { const w = wind(); turnSock(b, w); remember(b); say(p, '§bВетер: ' + windText(w) + '. §f' + (w.str >= 2 ? 'Самолёт будет сносить — держи курс!' : 'Хорошая погода для полёта!')); }
      else if (id === P + 'fuel_pump') pump(p, b);
      else if (id === P + 'atc_console') desk(p, b);
    });
  }

  const HELLO = 'Самолёты: 6 настоящих самолётов. Садись, смотри вверх — разгон и взлёт, а в воздухе самолёт летит туда, куда смотришь. Блок «Аэропорт» построит полосу с огнями, ангар и вышку.';
  const HOW = 'Самолёты лежат в творческом в разделе яиц (поиск «самолёт») и крафтятся на верстаке: Кукурузник — 3 железа, 2 белой шерсти, зелёный краситель, редстоун, 2 палки; Спортивный — 4 железа, красный и белый красители, стекло, редстоун; Гидроплан — 4 железа, жёлтый краситель, стекло, редстоун, лодка; Истребитель — 2 железных блока, 2 железа, 2 редстоуна, алмаз, порох; Грузовой — 3 железных блока, 2 железа, 2 редстоуна, сундук, поводок; Лайнер — 3 железных блока, 2 стекла, 2 редстоуна, алмаз, белый краситель. Поставь самолёт и нажми на него — сядешь за штурвал. Смотри вверх — разгон и взлёт (на асфальте полосы разгон быстрее). В воздухе самолёт летит туда, куда ты смотришь: вверх — набор высоты, вниз — снижение. На земле смотри прямо — едешь, вниз — тормоз. Посадка: плавно снижайся носом чуть вниз. Если врежешься на скорости — авария: прочность падает (3 удара — самолёт разбит), почини железным слитком. Топливо тратится в полёте: канистра «Авиатопливо» (2 угля, ведро и сахар) даёт 50%, топливная колонка заправляет все самолёты рядом до 100% (а с пустым ведром наливает канистру). Присядь — выйти; в воздухе сам раскроется парашют (в первый полёт его подарят; рецепт — 3 белой шерсти, 3 нитки и кожа). Особенности: кукурузник поливает поля — растения под ним подрастают; спортивный оставляет цветной дым; гидроплан взлетает и садится на воду; истребитель самый быстрый и пробивает звуковой барьер; в грузовой можно загрузить до 6 животных — нажми на него поводком; в лайнере 6 мест и капитан говорит с пассажирами. Блок «Аэропорт» (4 асфальта, 2 огня, железный блок, стекло, компас): поставь, посмотри, куда тянуть полосу, и нажми два раза — построится полоса 48 блоков с разметкой и огнями, ангар с топливной колонкой, вышка с пультом диспетчера и ветроуказатель. Пульт диспетчера показывает ветер, самолёты рядом и другие аэропорты, а если присесть и нажать — подгонит свободный самолёт к вышке. Ветроуказатель показывает, куда дует ветер: ветер сносит самолёты и парашюты. Ударь самолёт 3 раза — он сложится обратно в предмет.';
  const INFO = {
    'mchub:runway': 'Асфальт взлётной полосы: на нём самолёты разгоняются почти в 2 раза быстрее и лучше тормозят.',
    'mchub:runway_mark': 'Белая разметка полосы — тоже асфальт для разгона. Полоса смотрит туда, куда ты смотришь, когда ставишь.',
    'mchub:runway_light': 'Огонь полосы светится ночью. Нажми — сменишь цвет: белый, зелёный, красный, синий.',
    'mchub:windsock': 'Ветроуказатель: полосатый рукав показывает, куда дует ветер. Нажми — скажет силу ветра.',
    'mchub:fuel_pump': 'Топливная колонка: нажми — заправит все самолёты рядом до 100%. С пустым ведром — нальёт канистру.',
    'mchub:atc_console': 'Пульт диспетчера: ветер, самолёты рядом и другие аэропорты. Присядь и нажми — вызовет свободный самолёт к вышке.',
    'mchub:airport_kit': 'Аэропорт: поставь и нажми два раза — построится полоса с огнями, ангар с заправкой, вышка и ветроуказатель.',
    'mchub:jet_fuel': 'Авиатопливо: нажми канистрой на самолёт — +50% топлива. Можно и прямо в полёте.',
    'mchub:parachute': 'Парашют: раскрывается сам, если выпрыгнуть из самолёта или быстро падать. Можно раскрыть кнопкой «использовать» в воздухе.'
  };
  const EGGTXT = {
    corn: 'Кукурузник: медленный, взлетает с маленькой полянки, 2 места. Летит низко над полем — растения подрастают.',
    sport: 'Спортивный самолёт: вёрткий и быстрый, оставляет в небе цветной дым.',
    hydro: 'Гидроплан на поплавках: взлетает и садится на воду, 2 места.',
    jet: 'Истребитель: самый быстрый, с огнём форсажа, пробивает звуковой барьер.',
    cargo: 'Грузовой самолёт с 4 винтами: 4 места, нажми поводком — загрузит до 6 животных рядом.',
    liner: 'Лайнер: большой пассажирский самолёт на 6 мест, капитан говорит с пассажирами.'
  };
  for (const pl of PLANES) { INFO[P + 'plane_' + pl.k + '_spawn_egg'] = EGGTXT[pl.k]; if (MC.eggs) MC.eggs.INFO[P + 'plane_' + pl.k] = EGGTXT[pl.k]; }
  const SCRIPT_SPEC = {}; for (const pl of PLANES) SCRIPT_SPEC[P + 'plane_' + pl.k] = { n: pl.n, vmax: pl.vmax, vto: pl.vto, acc: pl.acc, turn: pl.turn, fuel: pl.fuel, w: pl.size[0], h: pl.size[1], dust: !!pl.dust, smoke: !!pl.smoke, water: !!pl.water, jet: !!pl.jet, cargo: !!pl.cargo, liner: !!pl.liner };
  AD.ext['m-planes'] = {
    parts: () => [{ id: 'planes:script', script: body(PLANES_SCRIPT).replace('__SPEC__', JSON.stringify(SCRIPT_SPEC)) }, blocksPart(), itemsPart(), chutePart(), smokePart()].concat(PLANES.map(planePart)).map(p => Object.assign(p, { hello: HELLO })),
    how: HOW,
    info: INFO
  };
  PL.HELLO = HELLO;
})();
