'use strict';
// Скины 64×64: разметка частей тела, рисование скина по описанию, 3D-фигурка, виды для редактора.
(function () {
  const SK = MC.skins = {};
  const R = MC.r3d;
  SK.PARTS = {
    head: { u: 0, v: 0, w: 8, h: 8, d: 8 }, body: { u: 16, v: 16, w: 8, h: 12, d: 4 },
    rarm: { u: 40, v: 16, w: 4, h: 12, d: 4 }, larm: { u: 32, v: 48, w: 4, h: 12, d: 4 },
    rleg: { u: 0, v: 16, w: 4, h: 12, d: 4 }, lleg: { u: 16, v: 48, w: 4, h: 12, d: 4 },
    hat: { u: 32, v: 0, w: 8, h: 8, d: 8 }, jacket: { u: 16, v: 32, w: 8, h: 12, d: 4 },
    rsleeve: { u: 40, v: 32, w: 4, h: 12, d: 4 }, lsleeve: { u: 48, v: 48, w: 4, h: 12, d: 4 },
    rpants: { u: 0, v: 32, w: 4, h: 12, d: 4 }, lpants: { u: 0, v: 48, w: 4, h: 12, d: 4 }
  };
  SK.BASE = ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg'];
  SK.OVER = { head: 'hat', body: 'jacket', rarm: 'rsleeve', larm: 'lsleeve', rleg: 'rpants', lleg: 'lpants' };
  SK.rect = function (part, face) {
    const { u, v, w, h, d } = SK.PARTS[part];
    switch (face) {
      case 'top': return [u + d, v, w, d];
      case 'bottom': return [u + d + w, v, w, d];
      case 'right': return [u, v + d, d, h];
      case 'front': return [u + d, v + d, w, h];
      case 'left': return [u + d + w, v + d, d, h];
      case 'back': return [u + 2 * d + w, v + d, w, h];
    }
  };
  const F2 = { pz: 'front', nz: 'back', nx: 'right', px: 'left', py: 'top', ny: 'bottom' };
  const SIDES = ['front', 'back', 'left', 'right'];

  class Painter {
    constructor(seed) { this.c = MC.canvas(64, 64); this.x = this.c.getContext('2d'); this.im = this.x.createImageData(64, 64); this.d = this.im.data; this.r = MC.rng(seed || 'skin'); }
    set(x, y, col, a = 255) {
      if (x < 0 || y < 0 || x >= 64 || y >= 64) return;
      const i = (y * 64 + x) * 4;
      if (col == null) { this.d[i + 3] = 0; return; }
      const c = typeof col === 'string' ? MC.hex(col) : col;
      this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a;
    }
    pf(part, face, lx, ly, col, noise = 0) {
      const [u, v, w, h] = SK.rect(part, face);
      if (lx < 0 || ly < 0 || lx >= w || ly >= h) return;
      if (col == null) { this.set(u + lx, v + ly, null); return; }
      let c = typeof col === 'string' ? MC.hex(col) : col;
      if (noise) { const k = (this.r() * 2 - 1) * noise; c = [c[0] + k, c[1] + k, c[2] + k]; }
      this.set(u + lx, v + ly, c);
    }
    face(part, face, col, noise = 5, fn) {
      const [, , w, h] = SK.rect(part, face);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cc = fn ? fn(x, y, w, h) : col; if (cc == null) continue; this.pf(part, face, x, y, cc, noise); }
    }
    part(part, col, noise = 5) { for (const f of ['top', 'bottom', 'right', 'front', 'left', 'back']) this.face(part, f, col, noise); }
    band(part, y0, y1, col, noise = 5) { for (const f of SIDES) { const [, , w, h] = SK.rect(part, f); for (let y = y0; y <= y1 && y < h; y++) for (let x = 0; x < w; x++) this.pf(part, f, x, y, col, noise); } }
    done() { this.x.putImageData(this.im, 0, 0); this.c._ver = (this.c._ver || 0) + 1; return this.c; }
  }
  SK.Painter = Painter;

  const PIX = {
    heart: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
    star: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.X.X.'],
    bolt: ['..XX.', '.XX..', 'XXXX.', '..XX.', '.XX..'],
    diamond: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'],
    skull: ['.XXX.', 'X.X.X', 'XXXXX', '.X.X.', '.....'],
    k: ['X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.'],
    d: ['XXX..', 'X..X.', 'X..X.', 'X..X.', 'XXX..'],
    t: ['XXXXX', '..X..', '..X..', '..X..', '..X..'],
    fire: ['..X..', '.XX..', '.XXX.', 'XXXXX', '.XXX.'],
    gear: ['.X.X.', 'XXXXX', 'XX.XX', 'XXXXX', '.X.X.'],
    paw: ['X.X.X', '.....', '.XXX.', 'XXXXX', '.XXX.'],
    smile: ['XXXXX', 'X.X.X', 'XXXXX', 'X...X', '.XXX.'],
    note: ['..XXX', '..X.X', '..X..', 'XXX..', 'XXX..'],
    crown: ['X.X.X', 'XXXXX', 'XXXXX', '.....', '.....'],
    x: ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X']
  };

  // Скин по описанию: skin, hair, hairStyle, eyes, top{style,color,color2,logo,logoColor}, pants, shoes, extras[]
  SK.make = function (s) {
    const L = MC.skinlib;
    if (s && s.lib && L) { const c = L.make(s); if (c) return c; }
    if (s && s.real && MC.REAL_SKINS && MC.REAL_SKINS[s.real]) { const c = SK.fromPal(MC.REAL_SKINS[s.real]); return s.mat && L ? L.material(c, s.mat, s.real) : c; }
    const P = new Painter(s.seed || JSON.stringify(s).slice(0, 60));
    const sk = s.skin || '#e8b892';
    const top = Object.assign({ style: 'tshirt', color: '#3a7bd5' }, s.top || {});
    const pants = s.pants || '#2c3e66', shoes = s.shoes || '#3a3a3a';
    const hair = s.hair || '#3b2414', hs = s.hairStyle || 'short';
    const ex = new Set(s.extras || []);
    // кожа везде
    for (const p of SK.BASE) P.part(p, sk, 4);
    // штаны и обувь
    for (const p of ['rleg', 'lleg']) { P.part(p, pants, 6); P.band(p, 10, 11, shoes, 4); P.face(p, 'bottom', shoes, 4); }
    if (s.pantsStripe) for (const p of ['rleg', 'lleg']) for (let y = 0; y < 10; y++) { P.pf(p, p === 'rleg' ? 'right' : 'left', 1, y, s.pantsStripe); P.pf(p, p === 'rleg' ? 'right' : 'left', 2, y, s.pantsStripe); }
    // верх
    const tc = top.color, t2 = top.color2 || MC.shade(tc, -0.25);
    P.part('body', tc, 6);
    const sleeve = { tshirt: 4, tank: 0, long: 11, hoodie: 11, jacket: 11, suit: 11, armor: 12, robe: 12, dress: 3, ribs: 0, kigu: 12, robot: 12 }[top.style];
    for (const p of ['rarm', 'larm']) {
      if (sleeve >= 12) P.part(p, tc, 6);
      else if (sleeve > 0) { P.band(p, 0, sleeve - 1, tc, 6); P.face(p, 'top', tc, 6); }
      if (sleeve === 11) P.band(p, 11, 11, sk, 3);
    }
    if (top.style === 'hoodie') {
      for (let x = 1; x < 7; x++) for (let y = 7; y < 10; y++) P.pf('body', 'front', x, y, MC.shade(tc, -0.18), 3);
      P.pf('body', 'front', 2, 0, '#f2f2f2'); P.pf('body', 'front', 2, 1, '#f2f2f2'); P.pf('body', 'front', 2, 2, '#f2f2f2');
      P.pf('body', 'front', 5, 0, '#f2f2f2'); P.pf('body', 'front', 5, 1, '#f2f2f2'); P.pf('body', 'front', 5, 2, '#f2f2f2');
      if (hs !== 'hood') for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) P.pf('body', 'back', x, y, MC.shade(tc, -0.2), 3);
      for (const p of ['rarm', 'larm']) P.band(p, 10, 10, MC.shade(tc, -0.2), 3);
    }
    if (top.style === 'jacket' || top.style === 'suit') {
      for (let y = 0; y < 12; y++) for (const x of [3, 4]) P.pf('body', 'front', x, y, top.inner || '#f0f0f0', 3);
      if (top.style === 'suit') { for (let y = 0; y < 8; y++) { P.pf('body', 'front', 3, y, t2); P.pf('body', 'front', 4, y, t2); } P.pf('body', 'front', 3, 8, t2); }
      P.pf('body', 'front', 2, 0, MC.shade(tc, 0.2)); P.pf('body', 'front', 5, 0, MC.shade(tc, 0.2));
    }
    if (top.style === 'armor') {
      for (const p of ['body', 'rarm', 'larm']) for (const f of SIDES) { const [, , w, h] = SK.rect(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x === 0 || y === 0 || x === w - 1 || y === h - 1) P.pf(p, f, x, y, MC.shade(tc, -0.28)); }
      for (let x = 2; x < 6; x++) for (let y = 2; y < 6; y++) P.pf('body', 'front', x, y, t2, 4);
      for (const p of ['rleg', 'lleg']) { P.band(p, 0, 9, MC.shade(tc, -0.1), 6); }
      for (const p of ['rsleeve', 'lsleeve']) { P.band(p, 0, 3, MC.shade(tc, 0.12), 4); P.face(p, 'top', MC.shade(tc, 0.12), 4); }
    }
    if (top.style === 'robe' || top.style === 'dress') {
      const len = top.style === 'robe' ? 11 : 6;
      for (const p of ['rpants', 'lpants']) P.band(p, 0, len, top.style === 'dress' ? t2 : tc, 6);
      if (top.style === 'robe') for (let y = 0; y < 12; y++) P.pf('body', 'front', 3, y, t2);
    }
    if (top.style === 'ribs') {
      P.part('body', '#1c1c1c', 3);
      for (const y of [1, 3, 5, 7]) for (let x = 1; x < 7; x++) P.pf('body', 'front', x, y, sk, 3);
      for (let y = 0; y < 10; y++) P.pf('body', 'front', 3, y, sk, 3), P.pf('body', 'front', 4, y, sk, 3);
    }
    if (top.style === 'kigu') {
      for (let x = 2; x < 6; x++) for (let y = 2; y < 10; y++) P.pf('body', 'front', x, y, t2, 4);
      for (const p of ['rleg', 'lleg']) { P.part(p, tc, 6); P.band(p, 10, 11, t2, 4); }
      for (const p of ['rarm', 'larm']) P.band(p, 10, 11, t2, 4);
    }
    if (top.stripes) for (const y of [2, 5, 8]) for (const f of SIDES) { const [, , w] = SK.rect('body', f); for (let x = 0; x < w; x++) P.pf('body', f, x, y, top.stripes, 3); }
    if (top.logo && PIX[top.logo]) { const g = PIX[top.logo]; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (g[y][x] === 'X') P.pf('body', 'front', 1 + x + (top.logoDx || 0), 2 + y, top.logoColor || '#ffffff', 2); }
    if (s.belt) for (const f of SIDES) { const [, , w] = SK.rect('body', f); for (let x = 0; x < w; x++) P.pf('body', f, x, 11, s.belt, 3); }
    if (top.cape) for (let x = 0; x < 8; x++) for (let y = 0; y < 12; y++) P.pf('jacket', 'back', x, y, top.cape, 4);
    if (s.gloves) for (const p of ['rarm', 'larm']) P.band(p, 9, 11, s.gloves, 4);
    if (top.sleeveColor) for (const p of ['rarm', 'larm']) { P.band(p, 0, sleeve >= 12 ? 11 : Math.max(0, sleeve - 1), top.sleeveColor, 5); P.face(p, 'top', top.sleeveColor, 5); if (sleeve === 11) P.band(p, 10, 10, tc, 4); }
    if (top.zip) for (let y = 0; y < 12; y += 2) { P.pf('body', 'front', 3, y, top.zip); P.pf('body', 'front', 4, y + 1, top.zip); }
    if (s.strap) for (let y = 0; y < 12; y++) { const x = Math.round(y * 7 / 11); P.pf('body', 'front', x, y, s.strap); if (x + 1 < 8) P.pf('body', 'front', x + 1, y, s.strap); P.pf('body', 'back', 7 - x, y, s.strap); }
    if (s.necklace) { for (const [x, y] of [[1, 0], [2, 1], [3, 2], [4, 2], [5, 1], [6, 0]]) P.pf('body', 'front', x, y, s.necklace); if (s.pendant) { P.pf('body', 'front', 3, 3, s.pendant); P.pf('body', 'front', 4, 3, s.pendant); P.pf('body', 'front', 3, 4, MC.shade(s.pendant, 0.3)); P.pf('body', 'front', 4, 4, MC.shade(s.pendant, 0.3)); } }

    // голова: волосы
    const hd = MC.shade(hair, -0.15);
    const hairFace = (f, rows) => { const [, , w] = SK.rect('head', f); for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) P.pf('head', f, x, y, hair, 7); };
    if (hs !== 'bald' && hs !== 'helmet') {
      P.face('head', 'top', hair, 7);
      if (hs === 'mohawk') { P.face('head', 'top', sk, 3); for (let y = 0; y < 8; y++) { P.pf('head', 'top', 3, y, hair); P.pf('head', 'top', 4, y, hair); } for (let y = 0; y < 8; y++) { P.pf('hat', 'top', 3, y, hair); P.pf('hat', 'top', 4, y, hair); } P.pf('hat', 'front', 3, 0, hair); P.pf('hat', 'front', 4, 0, hair); }
      else {
        hairFace('front', 2);
        for (let x = 0; x < 8; x++) if (P.r() < 0.5) P.pf('head', 'front', x, 2, hd);
        hairFace('back', hs === 'long' || hs === 'ponytail' || hs === 'bun' ? 8 : 6);
        for (const f of ['left', 'right']) {
          hairFace(f, hs === 'long' ? 8 : 3);
          const backCol = f === 'right' ? 0 : 7, back2 = f === 'right' ? 1 : 6;
          for (let y = 3; y < 6; y++) { P.pf('head', f, backCol, y, hair, 6); P.pf('head', f, back2, y, hair, 6); }
        }
        if (hs === 'long') for (let y = 2; y < 8; y++) { P.pf('head', 'front', 0, y, hair, 6); P.pf('head', 'front', 7, y, hair, 6); }
        if (hs === 'long') for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) P.pf('jacket', 'back', x, y, hair, 6);
        if (hs === 'spiky') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) P.pf('hat', 'top', x, y, hd); for (let x = 0; x < 8; x += 2) P.pf('hat', 'front', x, 0, hair); for (let x = 1; x < 8; x += 2) P.pf('hat', 'back', x, 0, hair); }
        if (hs === 'curly') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (P.r() < 0.6) P.pf('hat', 'top', x, y, P.r() < 0.5 ? hair : hd); for (const f of SIDES) for (let x = 0; x < 8; x++) if (P.r() < 0.55) P.pf('hat', f, x, 0, hair); }
        if (hs === 'bun') { for (let y = 0; y < 3; y++) for (let x = 2; x < 6; x++) P.pf('hat', 'back', x, y + 1, hd, 5); }
        if (hs === 'ponytail') { for (let y = 2; y < 8; y++) { P.pf('hat', 'back', 3, y, hair, 5); P.pf('hat', 'back', 4, y, hair, 5); } }
        if (hs === 'fringe') for (let x = 0; x < 6; x++) P.pf('head', 'front', x, 2, hair, 5), P.pf('head', 'front', x, 3, x < 3 ? hair : null, 5);
      }
    }
    // лицо
    const eye = s.eyes || '#3a6ad0', white = s.eyeWhite || '#ffffff';
    if (s.eyeStyle === 'glow' || s.eyeStyle === 'dark') {
      for (const x of [1, 2, 5, 6]) P.pf('head', 'front', x, 4, eye);
    } else if (s.eyeStyle !== 'none') {
      P.pf('head', 'front', 1, 4, white); P.pf('head', 'front', 2, 4, eye); P.pf('head', 'front', 5, 4, eye); P.pf('head', 'front', 6, 4, white);
    }
    if (s.brows !== false && hs !== 'bald') for (const x of [1, 2, 5, 6]) P.pf('head', 'front', x, 3, hd);
    const nose = MC.shade(sk, -0.12);
    if (s.nose !== false) { P.pf('head', 'front', 3, 5, nose); P.pf('head', 'front', 4, 5, nose); }
    const mc = s.mouthColor || MC.shade(sk, -0.38);
    if (s.mouth === 'smile') { P.pf('head', 'front', 3, 6, mc); P.pf('head', 'front', 4, 6, mc); P.pf('head', 'front', 2, 5, mc); P.pf('head', 'front', 5, 5, mc); }
    else if (s.mouth === 'open') { P.pf('head', 'front', 3, 6, '#5a1a1a'); P.pf('head', 'front', 4, 6, '#5a1a1a'); P.pf('head', 'front', 3, 7, '#8a2a2a'); P.pf('head', 'front', 4, 7, '#8a2a2a'); }
    else if (s.mouth === 'teeth') { for (let x = 2; x < 6; x++) P.pf('head', 'front', x, 6, x % 2 ? '#f0f0f0' : '#202020'); }
    else if (s.mouth !== 'none') { P.pf('head', 'front', 3, 6, mc); P.pf('head', 'front', 4, 6, mc); }
    if (s.blush) { P.pf('head', 'front', 1, 5, s.blush); P.pf('head', 'front', 6, 5, s.blush); }
    if (s.face === 'derp') {
      for (const [x, y, c] of [[1, 3, '#ffffff'], [2, 3, '#ffffff'], [1, 4, '#ffffff'], [2, 4, '#111111'], [5, 4, '#ffffff'], [6, 4, '#ffffff'], [5, 5, '#ffffff'], [6, 5, '#111111']]) P.pf('head', 'front', x, y, c);
      for (let x = 2; x < 6; x++) { P.pf('head', 'front', x, 6, '#5a1010'); P.pf('head', 'front', x, 7, x === 3 || x === 4 ? '#e8607a' : '#7a1a1a'); }
    }
    if (ex.has('visorband')) { const vc = s.visorband || '#3fd0ef'; for (let x = 0; x < 8; x++) { P.pf('hat', 'front', x, 3, vc); P.pf('hat', 'front', x, 4, MC.shade(vc, -0.15)); } for (let x = 0; x < 4; x++) { P.pf('hat', 'left', x, 3, vc); P.pf('hat', 'right', 7 - x, 3, vc); } }
    // аксессуары
    if (ex.has('beard')) { for (let x = 1; x < 7; x++) for (let y = 6; y < 8; y++) P.pf('head', 'front', x, y, hair, 6); P.pf('head', 'front', 3, 6, MC.shade(hair, -0.3)); P.pf('head', 'front', 4, 6, MC.shade(hair, -0.3)); for (const f of ['left', 'right']) for (let y = 4; y < 8; y++) P.pf('head', f, f === 'right' ? 7 : 0, y, hair, 5); }
    if (ex.has('glasses')) { for (let x = 0; x < 8; x++) P.pf('hat', 'front', x, 4, '#1e1e1e'); for (const x of [1, 2, 5, 6]) P.pf('hat', 'front', x, 4, [170, 210, 255], 0); for (const x of [1, 2, 5, 6]) P.set(SK.rect('hat', 'front')[0] + x, SK.rect('hat', 'front')[1] + 4, [190, 225, 255], 140); for (let x = 0; x < 3; x++) { P.pf('hat', 'left', x, 4, '#1e1e1e'); P.pf('hat', 'right', 7 - x, 4, '#1e1e1e'); } }
    if (ex.has('sunglasses')) { for (let x = 0; x < 8; x++) P.pf('hat', 'front', x, 4, x === 3 || x === 4 ? '#333' : '#111'); P.pf('hat', 'front', 1, 4, '#4a4a4a'); P.pf('hat', 'front', 5, 4, '#4a4a4a'); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) if ((f === 'left' && x < 3) || (f === 'right' && x > 4)) P.pf('hat', f, x, 4, '#111'); }
    if (ex.has('headphones')) {
      const hc = s.headphones || '#e23b5a';
      for (let x = 0; x < 8; x++) { P.pf('hat', 'top', x, 3, '#222'); P.pf('hat', 'top', x, 4, '#222'); }
      for (const f of ['left', 'right']) { for (let y = 0; y < 3; y++) { P.pf('hat', f, 3, y, '#222'); P.pf('hat', f, 4, y, '#222'); } for (let y = 3; y < 7; y++) for (let x = 2; x < 6; x++) P.pf('hat', f, x, y, (x === 2 || x === 5 || y === 3 || y === 6) ? '#222' : hc); }
    }
    if (ex.has('cap')) {
      const cc = s.cap || '#d33';
      P.face('hat', 'top', cc, 4);
      for (const f of SIDES) for (let x = 0; x < 8; x++) { P.pf('hat', f, x, 0, cc, 4); P.pf('hat', f, x, 1, cc, 4); }
      for (let x = 0; x < 8; x++) P.pf('hat', 'front', x, 2, MC.shade(cc, -0.25));
      if (s.capLogo) { P.pf('hat', 'front', 3, 1, s.capLogo); P.pf('hat', 'front', 4, 1, s.capLogo); }
    }
    if (ex.has('beanie')) { const cc = s.beanie || '#3a5bd9'; P.face('hat', 'top', cc, 6); for (const f of SIDES) for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) P.pf('hat', f, x, y, y === 2 ? MC.shade(cc, -0.25) : cc, 5); }
    if (ex.has('hood')) {
      const cc = s.hood || tc;
      P.face('hat', 'top', cc, 5); P.face('hat', 'back', cc, 5);
      for (const f of ['left', 'right']) P.face('hat', f, cc, 5);
      for (let x = 0; x < 8; x++) P.pf('hat', 'front', x, 0, cc, 5);
      for (let y = 0; y < 8; y++) { P.pf('hat', 'front', 0, y, cc, 5); P.pf('hat', 'front', 7, y, cc, 5); }
      if (s.hoodShadow) for (let x = 1; x < 7; x++) P.pf('head', 'front', x, 1, MC.shade(sk, -0.45)), P.pf('head', 'front', x, 2, MC.shade(sk, -0.3));
    }
    if (ex.has('crown')) { const g = '#f5c542'; for (const f of SIDES) for (let x = 0; x < 8; x++) { P.pf('hat', f, x, 1, g); if (x % 3 === 0) P.pf('hat', f, x, 0, g); } P.pf('hat', 'front', 3, 1, '#e0244a'); P.pf('hat', 'front', 4, 1, '#3a7bff'); }
    if (ex.has('mask')) { const mcol = s.mask || '#222'; for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) P.pf('hat', 'front', x, y, mcol, 3); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) if ((f === 'left' && x < 4) || (f === 'right' && x > 3)) P.pf('hat', f, x, y, mcol, 3); }
    if (ex.has('ninja')) { const mcol = s.mask || '#1a1a1a'; for (const f of ['top', 'back', 'left', 'right']) P.face('hat', f, mcol, 3); for (let x = 0; x < 8; x++) { for (const y of [0, 1, 2, 5, 6, 7]) P.pf('hat', 'front', x, y, mcol, 3); } P.pf('hat', 'front', 0, 3, mcol); P.pf('hat', 'front', 7, 3, mcol); P.pf('hat', 'front', 0, 4, mcol); P.pf('hat', 'front', 7, 4, mcol); }
    if (ex.has('catears')) { const ec = s.ears || hair; for (const x of [0, 1, 6, 7]) P.pf('hat', 'front', x, 0, ec); P.pf('hat', 'front', 1, 0, '#ff9ab8'); P.pf('hat', 'front', 6, 0, '#ff9ab8'); for (const x of [0, 1, 6, 7]) P.pf('hat', 'top', x, 7, ec), P.pf('hat', 'top', x, 6, ec); }
    if (ex.has('horns')) { for (const x of [0, 7]) { P.pf('hat', 'front', x, 0, '#e8e0d0'); P.pf('hat', 'front', x, 1, '#c8bca8'); P.pf('hat', 'top', x, 6, '#e8e0d0'); P.pf('hat', 'top', x, 7, '#e8e0d0'); } }
    if (ex.has('helmet')) { const hc = s.helmet || '#e6e6e6'; for (const f of ['top', 'back', 'left', 'right']) P.face('hat', f, hc, 3); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { const vis = x > 0 && x < 7 && y > 1 && y < 6; P.pf('hat', 'front', x, y, vis ? null : hc, 3); } for (let x = 1; x < 7; x++) for (let y = 2; y < 6; y++) { const [u, v] = SK.rect('hat', 'front'); P.set(u + x, v + y, s.visor ? MC.hex(s.visor) : [120, 190, 255], 120); } }
    if (ex.has('santa')) { P.face('hat', 'top', '#d42a2a', 4); for (const f of SIDES) for (let x = 0; x < 8; x++) { P.pf('hat', f, x, 0, '#d42a2a', 4); P.pf('hat', f, x, 1, '#d42a2a', 4); P.pf('hat', f, x, 2, '#f4f4f4', 3); } P.pf('hat', 'back', 6, 3, '#f4f4f4'); P.pf('hat', 'back', 7, 4, '#f4f4f4'); }
    if (ex.has('bandana')) { const bc = s.bandana || '#c62828'; for (const f of SIDES) for (let x = 0; x < 8; x++) P.pf('hat', f, x, 1, bc, 4); P.pf('hat', 'back', 3, 2, bc); P.pf('hat', 'back', 4, 2, bc); P.pf('hat', 'back', 4, 3, bc); }
    if (ex.has('goggles')) { for (const f of SIDES) for (let x = 0; x < 8; x++) P.pf('hat', f, x, 2, '#3a2a1a'); for (const x of [1, 2, 5, 6]) P.pf('hat', 'front', x, 2, '#7fd3ff'); }
    if (ex.has('scar')) { P.pf('head', 'front', 5, 3, '#a03030'); P.pf('head', 'front', 6, 4, '#a03030'); P.pf('head', 'front', 6, 5, '#a03030'); }
    if (ex.has('scarf')) { const c2 = s.scarf || '#d33'; for (const f of SIDES) for (let x = 0; x < 8; x++) P.pf('jacket', f, x, 0, c2, 4); for (let y = 1; y < 5; y++) P.pf('jacket', 'front', 2, y, c2, 4); }
    if (ex.has('tie')) { for (let y = 0; y < 7; y++) P.pf('body', 'front', 3, y, s.tie || '#c62828'); for (let y = 1; y < 6; y++) P.pf('body', 'front', 4, y, s.tie || '#c62828'); }
    if (ex.has('chain')) { for (let x = 1; x < 7; x++) P.pf('jacket', 'front', x, Math.abs(x - 3.5) < 1.5 ? 3 : 2, '#f5c542'); P.pf('jacket', 'front', 3, 4, '#f5c542'); P.pf('jacket', 'front', 4, 4, '#f5c542'); }
    if (ex.has('backpack')) { for (let x = 1; x < 7; x++) for (let y = 1; y < 10; y++) P.pf('jacket', 'back', x, y, s.backpack || '#d98b2b', 5); }
    if (ex.has('wings')) { for (let y = 0; y < 8; y++) for (const x of [0, 1, 6, 7]) P.pf('jacket', 'back', x, y, s.wings || '#ffffff', 3); }
    if (ex.has('robot')) {
      for (const f of SIDES) { const [, , w, h] = SK.rect('body', f); for (let x = 0; x < w; x++) P.pf('body', f, x, 6, '#5d6670'); }
      for (let x = 2; x < 6; x++) for (let y = 2; y < 5; y++) P.pf('body', 'front', x, y, (x + y) % 2 ? '#38d6ff' : '#1d8fb5');
      P.pf('hat', 'top', 3, 3, '#888'); P.pf('hat', 'top', 3, 4, '#888');
      for (let x = 1; x < 7; x++) P.pf('head', 'front', x, 6, '#4a525c');
    }
    if (s.patches) for (const [p, f, x, y, c] of s.patches) P.pf(p, f, x, y, c);
    if (ex.has('pandaface')) { for (const [x, y] of [[1, 3], [2, 3], [1, 4], [2, 5], [5, 3], [6, 3], [6, 4], [5, 5]]) P.pf('head', 'front', x, y, '#1a1a1a'); P.pf('head', 'front', 2, 4, '#ffffff'); P.pf('head', 'front', 5, 4, '#ffffff'); P.pf('head', 'front', 3, 5, '#1a1a1a'); P.pf('head', 'front', 4, 5, '#1a1a1a'); }
    if (ex.has('tigerstripes')) { for (const p of SK.BASE) for (const f of SIDES) { const [, , w, h] = SK.rect(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y * 2) % 5 === 0 && P.r() < 0.6) P.pf(p, f, x, y, '#1a1a1a'); } }
    // светотень по граням (свет сверху, тень снизу) и «материал» (золотой, алмазный…) — из skinlib.js
    const out = P.done(); if (L) L.polish(out);
    return s.mat && L ? L.material(out, s.mat, JSON.stringify(s).slice(0, 40)) : out;
  };

  // ---------- 3D-фигурка из скина ----------
  const DEFS = {
    head: { x: -4, y: 24, z: -4 }, body: { x: -4, y: 12, z: -2 },
    rarm: { x: -8, y: 12, z: -2, pv: [-6, 22, 0], k: 'ra' }, larm: { x: 4, y: 12, z: -2, pv: [6, 22, 0], k: 'la' },
    rleg: { x: -4, y: 0, z: -2, pv: [-2, 12, 0], k: 'rl' }, lleg: { x: 0, y: 0, z: -2, pv: [2, 12, 0], k: 'll' }
  };
  function mats(skin, part) { const m = {}; for (const f in F2) { const [sx, sy, sw, sh] = SK.rect(part, F2[f]); m[f] = { img: skin, sx, sy, sw, sh }; } return m; }
  SK.figure = function (skin, pose = {}) {
    const out = [];
    for (const p of SK.BASE) {
      const P = SK.PARTS[p], D = DEFS[p];
      let pre = R.I;
      if (D.k && (pose[D.k] || pose[D.k + 'z'])) pre = R.about(D.pv[0], D.pv[1], D.pv[2], R.mul(R.RZ(pose[D.k + 'z'] || 0), R.RX(pose[D.k] || 0)));
      if (p === 'head' && (pose.hy || pose.hp)) pre = R.about(0, 24, 0, R.mul(R.RY(pose.hy || 0), R.RX(pose.hp || 0)));
      const bi = out.length;
      out.push({ x: D.x, y: D.y, z: D.z, w: P.w, h: P.h, d: P.d, mat: mats(skin, p), pre });
      if (pose.noOverlay) continue;
      const inf = p === 'head' ? 0.5 : 0.25;
      out.push({ x: D.x - inf, y: D.y - inf, z: D.z - inf, w: P.w + 2 * inf, h: P.h + 2 * inf, d: P.d + 2 * inf, mat: mats(skin, SK.OVER[p]), pre, layer: 1, refIdx: bi });
    }
    return out;
  };
  // поставить фигурку в сцену (размер: 1 блок = 16 пикселей скина)
  SK.place = function (scene, skin, x, y, z, yaw = 0, pose, size = 1) {
    return scene.model(SK.figure(skin, pose), R.mul(R.T(x, y, z), R.RY(yaw), R.S(size / 16)));
  };

  // картинка для карточки скина: спереди и сзади
  SK.card = function (canvas, skin) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    const S = R.scene();
    S.model(SK.figure(skin), R.mul(R.T(-10.5, 0, 0), R.RY(-0.38)));
    S.model(SK.figure(skin), R.mul(R.T(10.5, 0, 0), R.RY(Math.PI + 0.38)));
    S.render(ctx, W, H, {
      yaw: 0, pitch: 0.16, pad: W * 0.06, dy: H * 0.02,
      bg: (c) => {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c2541'); g.addColorStop(1, '#1b1729'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const rg = c.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, W * 0.75); rg.addColorStop(0, 'rgba(150,80,255,.32)'); rg.addColorStop(1, 'rgba(150,80,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
      },
      under: (c, w, h, sc) => {
        for (const xx of [-10.5, 10.5]) {
          const p = sc.project(xx, 0, 0);
          const rg = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], W * 0.2);
          rg.addColorStop(0, 'rgba(170,110,255,.55)'); rg.addColorStop(1, 'rgba(170,110,255,0)');
          c.fillStyle = rg; c.save(); c.translate(p[0], p[1]); c.scale(1, 0.28); c.translate(-p[0], -p[1]); c.beginPath(); c.arc(p[0], p[1], W * 0.2, 0, Math.PI * 2); c.fill(); c.restore();
        }
      }
    });
  };

  // 3D-вид скина (для карточки детали и редактора)
  SK.render3d = function (canvas, skin, yaw, o = {}) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    const S = R.scene();
    S.model(SK.figure(skin, o.pose || {}), R.RY(yaw));
    const pts = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pts.push([Math.cos(a) * 9.5, -0.5, Math.sin(a) * 9.5], [Math.cos(a) * 9.5, 32.8, Math.sin(a) * 9.5]); }
    S.render(ctx, W, H, { yaw: 0, pitch: o.pitch != null ? o.pitch : 0.18, pad: o.pad != null ? o.pad : W * 0.08, fitPts: pts, bg: o.bg });
  };

  // голова для аватара
  SK.head = function (canvas, skin) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
    const [fx, fy] = SK.rect('head', 'front'), [hx, hy] = SK.rect('hat', 'front');
    ctx.drawImage(skin, fx, fy, 8, 8, 0, 0, W, H);
    ctx.drawImage(skin, hx, hy, 8, 8, 0, 0, W, H);
  };

  // виды для редактора: прямоугольники [x,y,часть,грань] на плоской картинке
  SK.VIEWS = {
    front: { w: 16, h: 32, r: [[4, 0, 'head', 'front'], [4, 8, 'body', 'front'], [0, 8, 'rarm', 'front'], [12, 8, 'larm', 'front'], [4, 20, 'rleg', 'front'], [8, 20, 'lleg', 'front']] },
    back: { w: 16, h: 32, r: [[4, 0, 'head', 'back'], [4, 8, 'body', 'back'], [0, 8, 'larm', 'back'], [12, 8, 'rarm', 'back'], [4, 20, 'lleg', 'back'], [8, 20, 'rleg', 'back']] },
    right: { w: 8, h: 32, r: [[0, 0, 'head', 'right'], [2, 8, 'rarm', 'right'], [2, 20, 'rleg', 'right']] },
    left: { w: 8, h: 32, r: [[0, 0, 'head', 'left'], [2, 8, 'larm', 'left'], [2, 20, 'lleg', 'left']] },
    top: { w: 8, h: 8, r: [[0, 0, 'head', 'top']] }
  };
  // для слоя «одежда» — те же места, но части второго слоя
  SK.viewRects = function (view, over) {
    return SK.VIEWS[view].r.map(([x, y, p, f]) => { const part = over ? SK.OVER[p] : p; const [u, v, w, h] = SK.rect(part, f); return { x, y, w, h, u, v }; });
  };
  SK.toRGBA = c => MC.b64(new Uint8Array(c.getContext('2d').getImageData(0, 0, 64, 64).data.buffer));
  SK.fromRGBA = function (b64) {
    const c = MC.canvas(64, 64), x = c.getContext('2d'), im = x.createImageData(64, 64);
    try { im.data.set(MC.unb64(b64).subarray(0, 64 * 64 * 4)); } catch (e) { }
    x.putImageData(im, 0, 0); return c;
  };
  // настоящий скин из realskins.js: n, палитра RGBA, индексы (1 или 2 байта)
  SK.fromPal = function (b64) {
    const c = MC.canvas(64, 64), x = c.getContext('2d'), im = x.createImageData(64, 64);
    try {
      const b = MC.unb64(b64), n = (b[0] << 8) | b[1], o = 2 + n * 4, two = n > 256;
      for (let i = 0; i < 4096; i++) {
        const j = two ? (b[o + i * 2] << 8) | b[o + i * 2 + 1] : b[o + i], q = 2 + j * 4;
        im.data[i * 4] = b[q]; im.data[i * 4 + 1] = b[q + 1]; im.data[i * 4 + 2] = b[q + 2]; im.data[i * 4 + 3] = b[q + 3];
      }
    } catch (e) { }
    x.putImageData(im, 0, 0); return c;
  };
  // любой скин → золотой, алмазный, ледяной, огненный, радужный… (список: Object.keys(MC.skinlib.MATS))
  SK.material = (canvas, kind) => MC.skinlib ? MC.skinlib.material(canvas, kind) : canvas;
  SK.clone = function (src) { const c = MC.canvas(64, 64); c.getContext('2d').drawImage(src, 0, 0); return c; };
})();
