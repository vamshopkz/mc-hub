'use strict';
// Картинки для модов и читов: маленькие 3D-сцены из блоков, всё рисуется кодом.
(function () {
  const A = MC.art = {};
  const R = MC.r3d, SK = MC.skins, PI = Math.PI;
  const B = (x, y, z, w, h, d, mat, o) => Object.assign({ x, y, z, w, h, d, mat }, o || {});
  const put = (S, list, x, y, z, yaw = 0, s = 1, extra) => S.model(list, R.mul(R.T(x, y, z), R.RY(yaw), extra || R.I, R.S(s)));

  // ---------- фоны и эффекты ----------
  const sky = (top, bottom, fn) => (c, W, H, S) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, W, H); if (fn) fn(c, W, H, S); };
  const DAY = () => sky('#6fb4ff', '#cfe8ff', (c, W, H) => clouds(c, W, H, 'd'));
  function stars(c, W, H, seed, n = 50, maxY = 0.75) { const r = MC.rng(seed); const s = Math.max(1, Math.round(W / 180)); for (let i = 0; i < n; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.7).toFixed(2) + ')'; const z = r() < 0.15 ? 2 * s : s; c.fillRect(Math.floor(r() * W), Math.floor(r() * H * maxY), z, z); } }
  function glow(c, x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  function moon(c, x, y, r, col, gl) { glow(c, x, y, r * 3, gl || 'rgba(255,250,220,.35)'); c.fillStyle = col || '#f4f0d8'; c.fillRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2)); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.4), Math.round(r * 0.5), Math.round(r * 0.5)); c.fillRect(Math.round(x + r * 0.2), Math.round(y + r * 0.2), Math.round(r * 0.4), Math.round(r * 0.4)); }
  function clouds(c, W, H, seed, col = 'rgba(255,255,255,.85)', n = 4) { const r = MC.rng('cl' + seed); const u = Math.max(2, Math.round(W / 60)); c.fillStyle = col; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * 0.35, w = (3 + Math.floor(r() * 5)) * u * 2; c.fillRect(Math.round(x), Math.round(y), w, u * 2); c.fillRect(Math.round(x + u * 2), Math.round(y - u * 1.5), w - u * 4, u * 1.6); } }
  function tint(c, W, H, col) { c.fillStyle = col; c.fillRect(0, 0, W, H); }
  function vignette(c, W, H, a = 0.5) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function fogBottom(c, W, H, col, a) { const g = c.createLinearGradient(0, H * 0.35, 0, H); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + a + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function particles(c, W, H, seed, n, cols, x0, y0, rad, sz) { const r = MC.rng(seed); for (let i = 0; i < n; i++) { const a = r() * PI * 2, d = Math.sqrt(r()) * rad; c.fillStyle = cols[i % cols.length]; const s = sz * (0.6 + r() * 0.8); c.fillRect(Math.round(x0 + Math.cos(a) * d - s / 2), Math.round(y0 + Math.sin(a) * d * 0.8 - s / 2), Math.ceil(s), Math.ceil(s)); } }
  function label(c, txt, x, y, size, col, align = 'left') { c.font = '800 ' + Math.round(size) + 'px system-ui,-apple-system,Roboto,sans-serif'; c.textAlign = align; c.textBaseline = 'middle'; c.lineWidth = Math.max(2, size / 5); c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); }
  const PX = {
    heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    diamond: ['..XXX..', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    pick: ['.XXXXX.', 'X..Y..X', '...Y...', '...Y...', '...Y...', '...Y...'],
    drum: ['..XX', '.XXX', 'XXX.', 'YX..', 'Y...'],
    note: ['..XXX', '..X.X', '..X..', 'XXX..', 'XXX..'],
    house: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.X.X.X.', '.X.XXX.', '.XXXXX.'],
    q: ['.XXX.', 'X...X', '...X.', '..X..', '.....', '..X..']
  };
  function pix(c, name, x, y, s, col, col2) { const g = PX[name]; for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) { const ch = g[j][i]; if (ch === '.') continue; c.fillStyle = ch === 'Y' ? (col2 || '#7a5230') : col; c.fillRect(Math.round(x + i * s), Math.round(y + j * s), Math.ceil(s), Math.ceil(s)); } }
  A.pix = pix; A.glow = glow; A.label = label;

  // ---------- скины для сцен ----------
  const skinCache = {};
  const EXTRA_SKINS = {
    zed: { skin: '#6f9a5a', hairStyle: 'bald', eyes: '#d61f2f', eyeStyle: 'glow', brows: false, mouth: 'open', top: { style: 'tshirt', color: '#3a6e8a' }, pants: '#3a3f7a', shoes: '#3a3a3a' },
    zedred: { skin: '#6f9a5a', hairStyle: 'bald', eyes: '#ff2b2b', eyeStyle: 'glow', brows: false, mouth: 'open', top: { style: 'tshirt', color: '#5a2a2a' }, pants: '#2a2a3a', shoes: '#222' },
    ghost: { skin: '#eef2ff', hairStyle: 'bald', eyes: '#1a1a2a', eyeStyle: 'dark', brows: false, mouth: 'open', top: { style: 'long', color: '#dfe6ff' }, pants: '#dfe6ff', shoes: '#dfe6ff', extras: ['helmet'], helmet: '#d8d06a', visor: '#fff' },
    wizard: { skin: '#f0c19c', hair: '#e6e6e6', eyes: '#3a7bd5', top: { style: 'robe', color: '#4b2a9e', color2: '#f5c542' }, pants: '#4b2a9e', shoes: '#2a1a5e', extras: ['beard', 'hood'], hood: '#4b2a9e' },
    farmer: { skin: '#e8b48e', hair: '#6b3a1e', mouth: 'smile', top: { style: 'tshirt', color: '#d84a3a' }, pants: '#3a5bb0', shoes: '#5a3a1e', extras: ['cap'], cap: '#f2d16b' },
    guest: { skin: '#3a3a44', hairStyle: 'bald', eyes: '#ff2020', eyeStyle: 'glow', brows: false, nose: false, mouth: 'none', top: { style: 'suit', color: '#16161c', color2: '#2a0a0a' }, pants: '#16161c', shoes: '#0a0a0a', extras: ['hood'], hood: '#101014' }
  };
  A.skin = function (key) {
    if (skinCache[key]) return skinCache[key];
    let spec = EXTRA_SKINS[key];
    if (!spec) { const it = MC.catalog.find(i => i.id === 's-' + key); spec = it ? it.skin : EXTRA_SKINS.farmer; }
    return (skinCache[key] = SK.make(spec));
  };
  const fig = (S, key, x, y, z, yaw = PI / 4, pose, size = 1, o) => S.model(SK.figure(A.skin(key), pose || {}), R.mul(R.T(x, y, z), R.RY(yaw), R.S(size / 16)), o);
  // точка на фигурке (в пикселях скина) → мир
  const figPt = (x, y, z, yaw, size, lx, ly, lz) => { const k = size / 16, c = Math.cos(yaw), s = Math.sin(yaw); return [x + (c * lx + s * lz) * k, y + ly * k, z + (-s * lx + c * lz) * k]; };
  function eyes(c, S, x, y, z, yaw, size, col, r) { for (const lx of [-2, 2]) { const p = figPt(x, y, z, yaw, size, lx, 27.5, 4.6); const q = S.project(p[0], p[1], p[2]); glow(c, q[0], q[1], r * 3, col); c.fillStyle = '#fff'; c.fillRect(q[0] - r / 2, q[1] - r / 2, r, r); } }

  // ---------- строительные помощники ----------
  function island(S, n, m, top = 'grass', o = {}) {
    for (let x = 0; x < n; x++) for (let z = 0; z < m; z++) S.block(x, 0, z, (o.pick && o.pick(x, z)) || top);
    const depth = o.depth != null ? o.depth : 2;
    for (let d = 1; d <= depth; d++) for (let x = 0; x < n; x++) for (let z = 0; z < m; z++) if (x === n - 1 || z === m - 1) S.block(x, -d, z, d === 1 ? (o.sub || 'dirt') : (o.deep || 'stone'));
  }
  function tree(S, x, y, z, h = 4, leaf = 'leaves', log = 'log', r = 2) {
    for (let i = 0; i < h; i++) S.block(x, y + i, z, log);
    for (let dy = h - 2; dy <= h; dy++) {
      const rr = dy === h ? 1 : r;
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
        if (Math.abs(dx) === rr && Math.abs(dz) === rr && rr > 1) continue;
        if (dx === 0 && dz === 0 && dy < h) continue;
        S.block(x + dx, y + dy, z + dz, leaf);
      }
    }
    S.block(x, y + h + 1, z, leaf);
  }
  function room(S, w, d, floor, wall, h = 3) {
    S.box(0, -1, 0, w, 1, d, floor);
    S.box(-1, -1, -1, 1, h + 1, d + 1, wall);
    S.box(0, -1, -1, w, h + 1, 1, wall);
  }
  function house(S, x, y, z, w = 5, d = 4, o = {}) {
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let j = 0; j < 3; j++) {
      const edge = i === 0 || k === 0 || i === w - 1 || k === d - 1; if (!edge) continue;
      const corner = (i === 0 || i === w - 1) && (k === 0 || k === d - 1);
      let m = corner ? 'log' : (o.wall || 'planks');
      if (j === 1 && !corner && ((k === d - 1 && (i === 1 || i === w - 2)) || (i === w - 1 && k === 1))) m = o.lit ? 'n:#ffd27a' : 'glass';
      if (k === d - 1 && i === Math.floor(w / 2) && j < 2) m = j === 0 ? 'c:#6b4a2a' : 'c:#5a3d22';
      S.block(x + i, y + j, z + k, m);
    }
    for (let s = 0; s < Math.ceil(d / 2) + 1; s++) S.box(x - 0.3, y + 3 + s * 0.5, z - 0.3 + s * 0.5, w + 0.6, 0.5, Math.max(0.5, d + 0.6 - s), o.roof || 'dark_planks');
  }

  // ---------- модели ----------
  const MOD = A.MOD = {};
  MOD.chicken = () => [B(-.25, .25, -.3, .5, .45, .6, '#f4f4f4'), B(-.16, .6, .12, .32, .38, .26, '#fafafa'), B(-.08, .74, .38, .16, .08, .14, '#f2a51e'), B(-.05, .62, .38, .1, .12, .06, '#d62828'), B(-.14, 0, -.03, .07, .26, .07, '#f2a51e'), B(.07, 0, -.03, .07, .26, .07, '#f2a51e'), B(-.31, .35, -.2, .06, .3, .4, '#e6e6e6'), B(.25, .35, -.2, .06, .3, .4, '#e6e6e6'), B(-.17, .86, .25, .04, .07, .07, '#111'), B(.13, .86, .25, .04, .07, .07, '#111')];
  MOD.pig = () => [B(-.32, .3, -.5, .64, .55, 1, '#f2a3a8'), B(-.28, .38, .42, .56, .5, .5, '#f5b1b5'), B(-.13, .45, .9, .26, .18, .06, '#e48b92'), B(-.22, .72, .88, .08, .08, .04, '#111'), B(.14, .72, .88, .08, .08, .04, '#111'), ...[[-.3, -.42], [.16, -.42], [-.3, .28], [.16, .28]].map(([x, z]) => B(x, 0, z, .14, .3, .14, '#e48b92'))];
  MOD.dog = (col = '#b07a3e') => [B(-.22, .35, -.45, .44, .4, .9, col), B(-.2, .6, .35, .4, .4, .38, col), B(-.1, .6, .7, .2, .18, .18, MC.shade(col, .2)), B(-.04, .72, .86, .08, .07, .03, '#111'), B(-.22, .92, .38, .1, .16, .12, MC.shade(col, -.35)), B(.12, .92, .38, .1, .16, .12, MC.shade(col, -.35)), B(-.13, .78, .7, .06, .06, .02, '#111'), B(.07, .78, .7, .06, .06, .02, '#111'), B(-.05, .62, -.62, .1, .1, .22, col, { pre: R.about(0, .62, -.45, R.RX(-.7)) }), ...[[-.2, -.4], [.08, -.4], [-.2, .24], [.08, .24]].map(([x, z]) => B(x, 0, z, .12, .36, .12, MC.shade(col, -.1)))];
  MOD.cat = (col = '#f0a040') => [B(-.16, .25, -.35, .32, .3, .7, col), B(-.17, .45, .28, .34, .3, .3, col), B(-.15, .75, .3, .08, .1, .08, col), B(.07, .75, .3, .08, .1, .08, col), B(-.1, .6, .58, .07, .06, .02, '#2a9d4a'), B(.03, .6, .58, .07, .06, .02, '#2a9d4a'), B(-.04, .5, .58, .08, .05, .02, '#f48fb1'), B(-.04, .4, -.5, .08, .5, .08, col), ...[[-.14, -.3], [.06, -.3], [-.14, .2], [.06, .2]].map(([x, z]) => B(x, 0, z, .08, .26, .08, MC.shade(col, -.08))), B(-.16, .3, -.35, .32, .06, .7, MC.shade(col, -.18))];
  MOD.fish = (col = '#ff8a2a') => [B(-.08, -.12, -.25, .16, .24, .5, col), B(-.03, -.1, -.45, .06, .2, .2, MC.shade(col, -.2)), B(-.09, .02, .12, .02, .05, .05, '#111'), B(.07, .02, .12, .02, .05, .05, '#111'), B(-.08, -.02, -.1, .16, .04, .1, '#fff')];
  MOD.robot = () => [B(-.35, 0, -.15, .25, .7, .3, 'metal'), B(.1, 0, -.15, .25, .7, .3, 'metal'), B(-.45, .7, -.25, .9, .8, .5, 'metal'), B(-.25, .9, .26, .5, .35, .02, 'screen', { emissive: true }), B(-.7, .75, -.12, .25, .7, .25, 'metal'), B(.45, .75, -.12, .25, .7, .25, 'metal'), B(-.3, 1.5, -.25, .6, .5, .5, 'iron_block'), B(-.2, 1.68, .26, .12, .1, .02, 'n:#38d6ff', { emissive: true }), B(.08, 1.68, .26, .12, .1, .02, 'n:#38d6ff', { emissive: true }), B(-.03, 2, -.03, .06, .25, .06, '#555'), B(-.07, 2.25, -.07, .14, .14, .14, 'n:#ff3b3b', { emissive: true })];
  MOD.chair = (col = '#8a5a2b', seat) => [...[[-.3, -.3], [.22, -.3], [-.3, .22], [.22, .22]].map(([x, z]) => B(x, 0, z, .08, .45, .08, col)), B(-.32, .45, -.32, .64, .08, .64, seat || col), B(-.32, .53, -.32, .64, .55, .08, col)];
  MOD.table = (col = '#8a5a2b', w = 1.4, d = .9, h = .75, top) => [B(-w / 2, h - .1, -d / 2, w, .1, d, top || col), ...[[-w / 2 + .05, -d / 2 + .05], [w / 2 - .15, -d / 2 + .05], [-w / 2 + .05, d / 2 - .15], [w / 2 - .15, d / 2 - .15]].map(([x, z]) => B(x, 0, z, .1, h - .1, .1, col))];
  MOD.sofa = (col = '#c0392b') => [B(-1, 0, -.45, 2, .1, .9, '#3a2a1a'), B(-1, .1, -.45, 2, .35, .9, col), B(-.95, .45, -.35, .92, .14, .75, MC.shade(col, .15)), B(.03, .45, -.35, .92, .14, .75, MC.shade(col, .15)), B(-1, .45, -.45, 2, .55, .22, col), B(-1.15, .1, -.45, .2, .6, .9, MC.shade(col, -.1)), B(.95, .1, -.45, .2, .6, .9, MC.shade(col, -.1))];
  MOD.tv = () => [B(-.6, 0, -.2, 1.2, .45, .4, 'dark_planks'), B(-.75, .55, -.06, 1.5, .9, .08, { pz: 'screen', side: '#1a1a1a' }, { emissive: false }), B(-.08, .45, -.04, .16, .12, .06, '#222')];
  MOD.lamp = (col = '#ffe7a8') => [B(-.15, 0, -.15, .3, .06, .3, '#333'), B(-.03, .06, -.03, .06, 1.1, .06, '#555'), B(-.22, 1.1, -.22, .44, .36, .44, 'n:' + col, { emissive: true })];
  MOD.plant = () => [B(-.18, 0, -.18, .36, .32, .36, 'c:#a0522d'), B(-.28, .32, -.28, .56, .5, .56, 'leaves'), B(-.15, .82, -.15, .3, .25, .3, 'leaves')];
  MOD.bed = (col = '#2f6bd1') => [B(-.5, 0, -1, 1, .3, 2, 'planks'), B(-.46, .3, -.96, .92, .18, 1.9, '#f2f2f2'), B(-.47, .3, -.4, .94, .22, 1.3, col), B(-.36, .48, -.9, .72, .14, .38, '#ffffff'), B(-.5, .3, -1.05, 1, .7, .12, 'planks')];
  MOD.fridge = () => [B(-.4, 0, -.35, .8, 1.9, .7, 'c:#e9ebee'), B(-.4, 1.2, .35, .8, .02, .01, '#9aa0a8'), B(.25, 1.35, .35, .05, .4, .05, '#888'), B(.25, .55, .35, .05, .4, .05, '#888')];
  MOD.stove = () => [B(-.45, 0, -.35, .9, .9, .7, 'c:#cfd3d8'), B(-.3, .9, -.2, .22, .03, .22, '#222'), B(.08, .9, -.2, .22, .03, .22, '#222'), B(-.3, .9, .08, .22, .03, .22, 'n:#ff5a2a', { emissive: true }), B(-.35, .2, .35, .7, .45, .02, '#333')];
  MOD.counter = (top = 'quartz') => [B(-.5, 0, -.35, 1, .85, .7, 'planks'), B(-.52, .85, -.37, 1.04, .08, .74, top)];
  MOD.pc = () => [...MOD.table('#2a2a2e', 1.6, .8, .75), B(-.5, .75, -.25, 1, .62, .06, { pz: 'screen', side: '#111' }), B(-.08, .75, -.15, .16, .1, .1, '#222'), B(-.4, .75, .05, .7, .03, .22, '#333'), B(.86, 0, -.3, .32, .7, .6, '#18181c'), B(.86, .05, .3, .32, .6, .02, 'n:#a24dff', { emissive: true })];
  MOD.gchair = () => [B(-.3, 0, -.3, .6, .08, .6, '#111'), B(-.05, .08, -.05, .1, .35, .1, '#333'), B(-.32, .43, -.32, .64, .12, .64, '#7a2cf0'), B(-.32, .55, -.34, .64, .85, .12, '#18181c'), B(-.22, .7, -.33, .44, .55, .02, '#7a2cf0'), B(-.38, .55, -.3, .08, .25, .5, '#18181c'), B(.3, .55, -.3, .08, .25, .5, '#18181c')];
  MOD.car = (col = '#d62828', police) => {
    const l = [B(-1, .25, -.5, 2, .45, 1, 'c:' + col), B(-.55, .7, -.45, 1.05, .45, .9, { side: 'glass', top: 'c:' + col }), B(-.62, .7, -.47, .08, .45, .94, 'c:' + col), B(.48, .7, -.47, .08, .45, .94, 'c:' + col), B(.95, .38, -.4, .06, .14, .22, 'n:#fff6c8', { emissive: true }), B(.95, .38, .18, .06, .14, .22, 'n:#fff6c8', { emissive: true }), B(-1.02, .4, -.4, .06, .12, .2, 'n:#ff3030', { emissive: true }), B(-1.02, .4, .2, .06, .12, .2, 'n:#ff3030', { emissive: true })];
    for (const [x, z] of [[-.75, -.6], [.45, -.6], [-.75, .4], [.45, .4]]) l.push(B(x, 0, z, .36, .36, .2, '#1a1a1a'), B(x + .1, .1, z + (z > 0 ? .2 : -.01), .16, .16, .01, '#888'));
    if (police) l.push(B(-.3, 1.15, -.35, .3, .14, .7, 'n:#ff2b2b', { emissive: true }), B(0, 1.15, -.35, .3, .14, .7, 'n:#2b6bff', { emissive: true }));
    return l;
  };
  MOD.plane = () => [B(-1.8, -.3, -.3, 3.6, .6, .6, 'c:#f2f2f2'), B(1.8, -.22, -.22, .35, .44, .44, 'c:#d62828'), B(2.15, -.05, -.05, .1, .1, .1, '#333'), B(2.2, -.6, -.06, .04, 1.2, .12, '#444'), B(-.3, -.05, -2, .9, .1, 4, 'c:#e6e6e6'), B(-.25, .04, -2, .8, .02, .3, 'c:#d62828'), B(-.25, .04, 1.7, .8, .02, .3, 'c:#d62828'), B(-1.8, .3, -.05, .6, .7, .1, 'c:#d62828'), B(-1.8, .0, -.9, .5, .08, 1.8, 'c:#e6e6e6'), B(.6, .12, -.31, .9, .2, .02, 'glass'), B(.6, .12, .29, .9, .2, .02, 'glass')];
  MOD.rocket = () => {
    const l = [B(-.6, 1, -.6, 1.2, 4, 1.2, 'c:#f4f4f4'), B(-.62, 2.2, -.62, 1.24, .35, 1.24, 'c:#d62828'), B(-.62, 4, -.62, 1.24, .2, 1.24, 'c:#d62828'), B(-.45, 5, -.45, .9, .6, .9, 'c:#d62828'), B(-.28, 5.6, -.28, .56, .45, .56, 'c:#d62828'), B(-.12, 6.05, -.12, .24, .35, .24, 'c:#f4f4f4'), B(-.25, 3.3, .6, .5, .5, .03, 'glass'), B(-.31, 3.24, .59, .62, .62, .02, '#888')];
    l.push(B(-1.1, 1, -.1, .5, 1.3, .2, 'c:#d62828'), B(.6, 1, -.1, .5, 1.3, .2, 'c:#d62828'), B(-.1, 1, -1.1, .2, 1.3, .5, 'c:#d62828'), B(-.1, 1, .6, .2, 1.3, .5, 'c:#d62828'));
    l.push(B(-.45, .45, -.45, .9, .55, .9, 'n:#ff9a1f', { emissive: true }), B(-.3, -.1, -.3, .6, .55, .6, 'n:#ffe14d', { emissive: true }), B(-.15, -.6, -.15, .3, .5, .3, 'n:#fff3b0', { emissive: true }));
    return l;
  };
  MOD.gear = (r, teeth, col = 'metal', depth = .3) => {
    const l = [];
    for (let k = 0; k < 3; k++) l.push(B(-r * .8, -r * .8, 0, r * 1.6, r * 1.6, depth, col, { pre: R.RZ(k * PI / 6) }));
    for (let t = 0; t < teeth; t++) l.push(B(-r * .12, r * .7, 0, r * .24, r * .38, depth, col, { pre: R.RZ(t / teeth * PI * 2) }));
    l.push(B(-r * .22, -r * .22, -.05, r * .44, r * .44, depth + .1, '#3a3a3a'));
    return l;
  };
  MOD.windmill = (blade = 0.3) => {
    const l = [B(-.5, 0, -.5, 1, 4, 1, 'stone_brick'), B(-.6, 4, -.6, 1.2, .5, 1.2, 'dark_planks'), B(-.15, 4.05, .5, .3, .3, .3, '#444')];
    for (let k = 0; k < 4; k++) l.push(B(-.12, .2, 0, .24, 1.9, .06, 'c:#f2f2f2', { pre: R.mul(R.T(0, 4.2, .82), R.RZ(blade + k * PI / 2)) }));
    return l;
  };
  MOD.crystal = (col, s = 1) => [B(-.12 * s, 0, -.12 * s, .24 * s, 1 * s, .24 * s, 'n:' + col, { emissive: true }), B(-.1 * s, 0, -.1 * s, .2 * s, .7 * s, .2 * s, 'n:' + MC.shade(col, .2), { emissive: true, pre: R.mul(R.T(.2 * s, 0, .05), R.RZ(-.5)) }), B(-.08 * s, 0, -.08 * s, .16 * s, .55 * s, .16 * s, 'n:' + MC.shade(col, -.1), { emissive: true, pre: R.mul(R.T(-.15 * s, 0, .1 * s), R.RZ(.6)) }), B(-.08 * s, 0, -.08 * s, .16 * s, .5 * s, .16 * s, 'n:' + col, { emissive: true, pre: R.mul(R.T(0, 0, -.2 * s), R.RX(-.6)) })];
  MOD.sword = (blade, glowCol) => [B(-.07, .5, -.03, .14, 1.5, .06, glowCol ? 'n:' + blade : 'c:' + blade, { emissive: !!glowCol }), B(-.04, 2, -.03, .08, .12, .06, 'c:' + blade), B(-.3, .42, -.06, .6, .1, .12, 'c:#f5c542'), B(-.05, 0, -.05, .1, .42, .1, 'c:#5a3a1e'), B(-.07, -.08, -.07, .14, .1, .14, 'c:#f5c542')];
  MOD.burger = () => [B(-.45, 0, -.45, .9, .18, .9, 'c:#d99a4a'), B(-.48, .18, -.48, .96, .14, .96, 'c:#5a3218'), B(-.5, .32, -.5, 1, .05, 1, 'c:#f5c542'), B(-.47, .37, -.47, .94, .06, .94, 'c:#5fbf3a'), B(-.4, .43, -.4, .8, .06, .8, 'c:#d63a2a'), B(-.46, .49, -.46, .92, .18, .92, 'c:#e0a352'), B(-.36, .67, -.36, .72, .1, .72, 'c:#e0a352'), B(-.2, .77, -.1, .06, .02, .06, '#fff'), B(.1, .77, .1, .06, .02, .06, '#fff')];
  MOD.pizza = () => { const l = []; for (let k = 0; k < 3; k++) l.push(B(-.6, 0, -.6, 1.2, .08, 1.2, 'c:#e8b04a', { pre: R.RY(k * PI / 6) })); for (let k = 0; k < 3; k++) l.push(B(-.5, .08, -.5, 1, .03, 1, 'c:#d8452a', { pre: R.RY(k * PI / 6) })); for (const [x, z] of [[-.3, -.2], [.2, -.3], [0, .1], [-.25, .3], [.3, .25]]) l.push(B(x - .08, .11, z - .08, .16, .03, .16, 'c:#a8231a')); return l; };
  MOD.fries = () => [B(-.2, 0, -.15, .4, .45, .3, 'c:#d62828'), ...[[-.15, -.1], [-.05, 0], [.05, -.08], [.12, .02], [-.1, .05], [0, -.05]].map(([x, z], i) => B(x, .3, z, .06, .3 + (i % 3) * .07, .06, 'c:#f5c542'))];
  MOD.cup = (col = '#d62828') => [B(-.14, 0, -.14, .28, .5, .28, 'c:#f4f4f4'), B(-.15, .15, -.15, .3, .16, .3, 'c:' + col), B(-.15, .5, -.15, .3, .04, .3, 'c:#ffffff'), B(0, .54, 0, .04, .3, .04, 'c:#ff4fa8')];
  MOD.dragon = (col = '#7a3fe4', wing = 0.5) => [
    B(-.6, 1, -1.2, 1.2, 1, 2.2, 'c:' + col), B(-.35, 1.6, .9, .7, .7, .9, 'c:' + col), B(-.4, 2, 1.6, .8, .7, 1, 'c:' + col), B(-.3, 1.9, 2.5, .6, .4, .6, 'c:' + MC.shade(col, -.1)), B(-.35, 2.7, 1.7, .12, .4, .12, 'c:#f4ecd0'), B(.23, 2.7, 1.7, .12, .4, .12, 'c:#f4ecd0'), B(-.42, 2.4, 2.3, .06, .14, .14, 'n:#ffe14d', { emissive: true }), B(.36, 2.4, 2.3, .06, .14, .14, 'n:#ffe14d', { emissive: true }),
    B(-.25, 1.2, -2.2, .5, .5, 1.1, 'c:' + col), B(-.15, 1.35, -3.1, .3, .3, 1, 'c:' + col), B(-.4, 1.4, -3.5, .8, .1, .5, 'c:' + MC.shade(col, -.25)),
    B(-3.2, 0, -.8, 2.7, .08, 1.6, 'c:' + MC.shade(col, .2), { pre: R.about(-.6, 2, 0, R.RZ(-wing)) }), B(.5, 0, -.8, 2.7, .08, 1.6, 'c:' + MC.shade(col, .2), { pre: R.about(.6, 2, 0, R.RZ(wing)) }),
    B(-.6, .3, .3, .3, .7, .3, 'c:' + col), B(.3, .3, .3, .3, .7, .3, 'c:' + col), B(-.6, .3, -1, .3, .7, .3, 'c:' + col), B(.3, .3, -1, .3, .7, .3, 'c:' + col),
    B(-.5, 1, -1, 1, .1, 2, 'c:' + MC.shade(col, .35))];
  MOD.trex = () => [B(-.5, 1.2, -1, 1, 1.1, 1.6, 'c:#4f8a3a'), B(-.4, 1.9, .5, .8, .8, 1.2, 'c:#4f8a3a'), B(-.38, 1.7, .8, .76, .25, .9, 'c:#3e7030'), B(-.42, 2.45, .9, .1, .1, .1, '#ffe14d'), B(.32, 2.45, .9, .1, .1, .1, '#ffe14d'), B(-.3, 1.95, 1.65, .6, .05, .05, '#fff'), B(-.35, 0, -.5, .3, 1.3, .4, 'c:#4f8a3a'), B(.05, 0, -.5, .3, 1.3, .4, 'c:#4f8a3a'), B(-.25, 1.3, -2.4, .5, .5, 1.5, 'c:#4f8a3a'), B(-.15, 1.4, -3.3, .3, .3, 1, 'c:#4f8a3a'), B(-.45, 1.5, .55, .12, .35, .12, 'c:#3e7030'), B(.33, 1.5, .55, .12, .35, .12, 'c:#3e7030'), B(-.5, 1.6, -1, 1, .15, 1.6, 'c:#6aa850')];
  MOD.longneck = () => [B(-.6, 1.2, -1.2, 1.2, 1, 2.2, 'c:#a8763e'), ...[0, 1, 2, 3].map(i => B(-.2, 2 + i * .7, .8 + i * .2, .4, .8, .4, 'c:#a8763e')), B(-.25, 4.8, 1.4, .5, .4, .7, 'c:#a8763e'), B(-.27, 5.05, 1.9, .06, .08, .08, '#111'), B(.21, 5.05, 1.9, .06, .08, .08, '#111'), ...[[-.6, -1.1], [.3, -1.1], [-.6, .5], [.3, .5]].map(([x, z]) => B(x, 0, z, .3, 1.2, .35, 'c:#946834')), B(-.2, 1.4, -2.6, .4, .4, 1.4, 'c:#a8763e'), B(-.1, 1.5, -3.5, .2, .2, 1, 'c:#a8763e')];
  MOD.sub = () => [B(-1.2, -.4, -.45, 2.4, .9, .9, 'c:#f5c542'), B(1.2, -.3, -.35, .3, .7, .7, 'c:#f5c542'), B(-1.5, -.25, -.3, .3, .6, .6, 'c:#e0a820'), B(-.3, .5, -.25, .7, .45, .5, 'c:#f5c542'), B(-.2, .95, -.03, .06, .4, .06, '#555'), B(.3, -.05, .44, .3, .3, .03, 'glass'), B(-.3, -.05, .44, .3, .3, .03, 'glass'), B(-1.65, -.45, -.05, .1, .9, .1, '#555'), B(-1.65, -.05, -.45, .1, .1, .9, '#555')];
  MOD.stand = (s) => [B(-.5, 0, -.5, 1, .1, 1, 'stone_brick'), B(-.05, .1, -.05, .1, 1.6, .1, 'planks')];
  MOD.portal = () => { const l = []; for (let y = 0; y < 5; y++) for (const x of [0, 3]) l.push(B(x, y, 0, 1, 1, 1, 'obsidian')); for (const x of [1, 2]) { l.push(B(x, 0, 0, 1, 1, 1, 'obsidian'), B(x, 4, 0, 1, 1, 1, 'obsidian')); } l.push(B(1, 1, .4, 2, 3, .2, 'portal', { emissive: true, alpha: .85 })); return l; };
  MOD.chest = (open) => open ? [B(-.45, 0, -.45, .9, .55, .9, 'chest'), B(-.45, .55, -.5, .9, .3, .14, 'c:#8a5f25', { pre: R.about(0, .55, -.45, R.RX(-1.1)) })] : [B(-.45, 0, -.45, .9, .85, .9, 'chest')];
  MOD.gazebo = () => [...[[-1.4, -1.4], [1.2, -1.4], [-1.4, 1.2], [1.2, 1.2]].map(([x, z]) => B(x, 0, z, .2, 2.2, .2, 'c:#f4f4f4')), B(-1.7, 2.2, -1.7, 3.4, .25, 3.4, 'c:#b3242b'), B(-1.2, 2.45, -1.2, 2.4, .25, 2.4, 'c:#b3242b'), B(-.6, 2.7, -.6, 1.2, .25, 1.2, 'c:#b3242b'), B(-1.5, 0, -1.5, 3, .1, 3, 'planks')];
  MOD.bench = () => [B(-.8, .4, -.25, 1.6, .08, .5, 'planks'), B(-.8, .48, -.27, 1.6, .45, .06, 'planks'), B(-.75, 0, -.2, .08, .4, .4, '#333'), B(.67, 0, -.2, .08, .4, .4, '#333')];
  MOD.lantern = () => [B(-.05, 0, -.05, .1, 1.3, .1, '#2a2a2a'), B(-.15, 1.3, -.15, .3, .35, .3, 'n:#ffd27a', { emissive: true }), B(-.18, 1.65, -.18, .36, .06, .36, '#2a2a2a')];
  MOD.throne = () => [B(-.6, 0, -.5, 1.2, .5, 1, 'gold_block'), B(-.5, .5, -.4, 1, .12, .85, 'c:#b3242b'), B(-.6, .5, -.55, 1.2, 1.7, .2, 'gold_block'), B(-.4, .7, -.36, .8, 1.3, .02, 'c:#b3242b'), B(-.7, .5, -.5, .14, .45, 1, 'gold_block'), B(.56, .5, -.5, .14, .45, 1, 'gold_block'), B(-.1, 2.2, -.55, .2, .2, .2, 'n:#3a7bff', { emissive: true })];
  MOD.banner = (col = '#b3242b') => [B(-.5, 0, 0, 1, 2, .06, 'c:' + col), B(-.5, 1.6, .01, 1, .1, .06, 'c:#f5c542'), B(-.15, .7, .02, .3, .3, .06, 'c:#f5c542'), B(-.55, 2, -.02, 1.1, .08, .1, '#5a3a1e')];
  MOD.bath = () => [B(-.9, 0, -.4, 1.8, .6, .8, 'c:#f4f4f4'), B(-.8, .4, -.3, 1.6, .15, .6, 'water', { alpha: .9 }), B(.75, .6, -.05, .1, .35, .1, '#aaa')];
  MOD.sink = () => [B(-.4, 0, -.3, .8, .8, .6, 'c:#f4f4f4'), B(-.3, .72, -.2, .6, .1, .4, 'c:#cfe3f0'), B(-.04, .8, -.28, .08, .3, .08, '#aaa')];
  MOD.armorStand = () => [B(-.5, 0, -.5, 1, .12, 1, 'stone_brick')];

  // ---------- сцены ----------
  const SC = A.scenes = {};
  A.h = { island: (...a) => island(...a), tree: (...a) => tree(...a), fig: (...a) => fig(...a), DAY: () => DAY(), night: (...a) => NIGHT(...a) }; // для сцен модов из своих файлов
  const NIGHT = (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05040f'); g.addColorStop(1, '#141433'); c.fillStyle = g; c.fillRect(0, 0, W, H); stars(c, W, H, 'n' + W, 60); };

  SC.horrorFog = (S) => {
    island(S, 9, 8, 'grass');
    tree(S, 1, 1, 1, 5, 'leaves_dark'); tree(S, 6, 1, 1, 4, 'leaves_dark'); tree(S, 2, 1, 6, 4, 'leaves_dark');
    S.block(7, 1, 6, 'stone');
    fig(S, 'shadow', 5, 1, 5, PI / 4, {}, 1.6);
    return { bg: (c, W, H) => { NIGHT(c, W, H); moon(c, W * 0.82, H * 0.17, W * 0.05); }, post: (c, W, H, S) => { tint(c, W, H, 'rgba(10,8,35,.5)'); fogBottom(c, W, H, '200,205,230', 0.55); eyes(c, S, 5, 1, 5, PI / 4, 1.6, 'rgba(255,255,255,.9)', W * 0.012); vignette(c, W, H, 0.6); } };
  };
  SC.horrorGuest = (S) => {
    island(S, 9, 8, 'grass'); house(S, 1, 1, 1, 5, 4, { lit: true });
    for (let x = 0; x < 9; x++) S.block(x, 1, 7, x % 2 ? 'c:#5a3d22' : 'c:#6b4a2a');
    fig(S, 'guest', 3.5, 1, 6, PI * 0.05, { ra: -0.4 }, 1.15);
    return { bg: (c, W, H) => { NIGHT(c, W, H); moon(c, W * 0.15, H * 0.15, W * 0.045); }, post: (c, W, H, S) => { tint(c, W, H, 'rgba(12,8,30,.5)'); const p = S.project(3, 2, 5.1); glow(c, p[0], p[1], W * 0.2, 'rgba(255,200,110,.35)'); eyes(c, S, 3.5, 1, 6, PI * 0.05, 1.15, 'rgba(255,30,30,.9)', W * 0.01); vignette(c, W, H, 0.55); } };
  };
  SC.horrorHalls = (S) => {
    // те же блоки, что в паке (halls.js): мокрый ковёр, обои с плинтусом, гудящие лампы, дверь «ВЫХОД», записка и Охотник
    const H = MC.halls && MC.halls.models;
    for (let x = 0; x < 10; x++) for (let z = 0; z < 10; z++) S.block(x, -1, z, 'halls_carpet');
    const wall = (x, z) => { S.block(x, 0, z, 'halls_baseboard'); S.block(x, 1, z, 'halls_wallpaper'); S.block(x, 2, z, 'halls_wallpaper'); };
    for (let i = 0; i < 10; i++) { wall(i, 0); wall(0, i); }
    for (const [x, z] of [[4, 1], [4, 2], [4, 3], [4, 5], [4, 6], [5, 6], [6, 6], [8, 6], [9, 6], [7, 3], [7, 2]]) wall(x, z);
    if (H) {
      for (const [x, z, on] of [[2, 2, 1], [2, 6, 1], [6, 2, 1], [6, 4, 0], [2, 8.5, 1]]) put(S, H.lamp(!!on), x + .5, 2, z + .5, 0, 1);
      put(S, H.exit(), 1.5, 0, 4.5, PI / 2, 1);
      put(S, H.note(), 4.5, 1, 4 + .5, 0, 1);
      put(S, H.box(true), 3.4, 0, 8.4, .3, 1);
      S.model(MC.skins.figure(MC.halls.hunterSkin(), { ra: -1.5, la: -1.45, rl: .3, ll: -.3 }), R.mul(R.T(7.2, 0, 8.6), R.RY(PI * 0.8), R.S(1.15 / 16)));
    }
    return {
      pitch: 0.85, bg: sky('#2a2610', '#151308'),
      post: (c, W, H2, S2) => {
        tint(c, W, H2, 'rgba(70,60,10,.10)');
        for (const [x, z] of [[2, 2], [2, 6], [6, 2], [2, 8.5]]) { const p = S2.project(x + .5, 2.9, z + .5); glow(c, p[0], p[1], W * 0.12, 'rgba(255,248,200,.35)'); }
        const e = S2.project(1.6, 1.7, 4.5); glow(c, e[0], e[1], W * 0.07, 'rgba(40,255,110,.45)');
        vignette(c, W, H2, 0.75);
      }
    };
  };
  SC.horrorMiner = (S) => {
    room(S, 8, 7, 'stone', 'stone', 4);
    for (const [x, y, z, o] of [[-1, 1, 2, 'ore_diamond'], [-1, 2, 5, 'ore_gold'], [3, 1, -1, 'ore_iron'], [6, 2, -1, 'ore_redstone'], [-1, 0, 4, 'ore_coal']]) S.block(x, y, z, o);
    for (let x = 0; x < 8; x++) { S.box(x, 0, 2.9, 1, .06, .1, '#6b4a2a'); S.box(x, 0, 4.1, 1, .06, .1, '#6b4a2a'); S.box(x + .1, 0, 2.8, .2, .04, 1.4, '#5a3d22'); }
    put(S, [B(-.6, .1, -.5, 1.2, .7, 1, 'metal'), B(-.5, .8, -.4, 1, .1, .8, 'ore_gold')], 5.5, 0, 3.5, 0);
    fig(S, 'ghost', 2.5, 0, 3.5, PI / 3, { ra: -1.2 }, 1, { alpha: .6 });
    S.groups[S.groups.length - 1].boxes.forEach(b => b.alpha = 0.55);
    S.box(0.5, 2.2, -0.2, .12, .5, .12, 'n:#ffcc55', { emissive: true });
    return { bg: sky('#0b0b10', '#1a1a22'), post: (c, W, H, S) => { tint(c, W, H, 'rgba(5,5,15,.45)'); const p = S.project(.56, 2.7, -.1); glow(c, p[0], p[1], W * 0.25, 'rgba(255,190,90,.45)'); const g = S.project(2.5, 1.2, 3.5); glow(c, g[0], g[1], W * 0.18, 'rgba(200,220,255,.25)'); vignette(c, W, H, 0.6); } };
  };
  SC.horrorMoon = (S) => {
    island(S, 10, 8, 'grass'); tree(S, 1, 1, 1, 4, 'leaves_dark');
    const pose = { ra: -PI / 2, la: -PI / 2 };
    fig(S, 'zedred', 4, 1, 4, PI / 4, pose); fig(S, 'zedred', 6.5, 1, 3, PI / 3, { ra: -PI / 2, la: -1.3, rl: .4, ll: -.4 }); fig(S, 'zedred', 7, 1, 6, PI / 5, pose); fig(S, 'zedred', 3, 1, 7, PI / 2.5, { ra: -1.4, la: -PI / 2, rl: -.3, ll: .3 });
    return { bg: (c, W, H) => { sky('#2a0408', '#6a0d12')(c, W, H); stars(c, W, H, 'rm', 30); moon(c, W * 0.8, H * 0.2, W * 0.08, '#ff3b30', 'rgba(255,40,30,.5)'); }, post: (c, W, H, S) => { tint(c, W, H, 'rgba(120,0,0,.22)'); for (const [x, z, y] of [[4, 4], [6.5, 3], [7, 6], [3, 7]]) eyes(c, S, x, 1, z, PI / 4, 1, 'rgba(255,30,30,.8)', W * 0.007); vignette(c, W, H, 0.6); } };
  };
  SC.horrorEyes = (S) => {
    island(S, 10, 9, 'grass');
    const r = MC.rng('eyesforest');
    for (const [x, z] of [[1, 1], [4, 1], [7, 1], [2, 4], [6, 4], [1, 7], [4, 7], [8, 6]]) tree(S, x, 1, z, 4 + Math.floor(r() * 3), 'leaves_dark', 'log', 1);
    return { bg: NIGHT, post: (c, W, H, S) => { tint(c, W, H, 'rgba(3,3,12,.66)'); const rr = MC.rng('eyes'); for (let i = 0; i < 14; i++) { const x = rr() * 9, z = rr() * 8, y = 1.5 + rr() * 2.5; const p = S.project(x, y, z); const s = W * 0.007; const col = ['rgba(255,240,120,.95)', 'rgba(255,60,60,.9)', 'rgba(120,255,140,.9)'][i % 3]; glow(c, p[0], p[1], s * 5, col, 0.6); c.fillStyle = col; c.fillRect(p[0] - s * 1.6, p[1], s, s); c.fillRect(p[0] + s * 0.6, p[1], s, s); } vignette(c, W, H, 0.6); } };
  };
  SC.horrorHospital = (S) => {
    room(S, 8, 7, 'tile_white', 'tile_blue', 3);
    put(S, [...MOD.bed('#9ec8e0')], 2, 0, 3, PI / 2);
    put(S, [B(-.05, 0, -.05, .1, 1.6, .1, '#aaa'), B(-.2, 1.5, -.05, .4, .08, .1, '#aaa'), B(.1, 1.1, -.05, .18, .3, .06, 'c:#cfe9ff')], 3.6, 0, 1.6);
    put(S, MOD.table('#9aa0a8', 1, .6, .8), 6, 0, 1);
    fig(S, 'ghost', 6, 0, 5, PI * 0.6, { ra: -1.3, la: -1.3 }, 1);
    S.groups[S.groups.length - 1].boxes.forEach(b => b.alpha = 0.6);
    return { bg: sky('#0c120f', '#18221c'), post: (c, W, H) => { tint(c, W, H, 'rgba(20,60,40,.28)'); glow(c, W * 0.45, H * 0.15, W * 0.4, 'rgba(220,255,230,.18)'); vignette(c, W, H, 0.7); } };
  };
  SC.funTnt = (S) => {
    island(S, 8, 7, 'grass'); S.block(2, 1, 2, 'tnt'); S.block(5, 1, 4, 'tnt'); S.block(2, 1, 5, 'tnt');
    fig(S, 'nubik', 6, 1, 1.5, PI / 3, { ra: -2.6, la: -2.4 });
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(5.5, 2.4, 4.5); glow(c, p[0], p[1], W * 0.22, 'rgba(255,240,180,.8)'); particles(c, W, H, 'conf', 90, ['#ff3b6b', '#ffd21f', '#2ad1ff', '#6bff5a', '#b06bff', '#ffffff'], p[0], p[1], W * 0.28, W * 0.018); } };
  };
  SC.funDance = (S) => {
    const cols = ['n:#ff3b9a', 'n:#2ad1ff', 'n:#ffd21f', 'n:#7cff5a', 'n:#a24dff'];
    for (let x = 0; x < 7; x++) for (let z = 0; z < 7; z++) S.block(x, 0, z, cols[(x * 3 + z * 2) % 5]);
    S.box(3, 4.2, 3, 1, 1, 1, 'iron_block'); S.box(3.45, 5.2, 3.45, .1, 1, .1, '#555');
    put(S, MOD.chicken(), 1.5, 1, 2, PI / 4, 1.3, R.RZ(.3)); put(S, MOD.pig(), 4.5, 1, 1.5, PI / 3, 1, R.RZ(-.2));
    put(S, MOD.chicken(), 5.5, 1, 5, PI / 4, 1.3, R.RZ(-.35));
    fig(S, 'zed', 2.5, 1, 5, PI / 4, { ra: -2.8, la: -.3, rl: .4, ll: -.3 });
    return { bg: sky('#12052a', '#2a0d4a'), post: (c, W, H, S) => { const p = S.project(3.5, 4.7, 3.5); for (let i = 0; i < 8; i++) { c.strokeStyle = ['rgba(255,60,160,.35)', 'rgba(40,210,255,.35)', 'rgba(255,210,30,.35)'][i % 3]; c.lineWidth = W * 0.02; c.beginPath(); c.moveTo(p[0], p[1]); const a = PI * 0.15 + i * PI * 0.1; c.lineTo(p[0] + Math.cos(a) * W, p[1] + Math.sin(a) * W); c.stroke(); } glow(c, p[0], p[1], W * 0.1, 'rgba(255,255,255,.7)'); const s = W * 0.012; pix(c, 'note', W * 0.12, H * 0.2, s, '#ffd21f'); pix(c, 'note', W * 0.8, H * 0.3, s, '#2ad1ff'); pix(c, 'note', W * 0.7, H * 0.1, s * 0.8, '#ff3b9a'); } };
  };
  SC.funChicken = (S) => {
    island(S, 12, 9, 'grass'); house(S, 7, 1, 1, 4, 3); tree(S, 10, 1, 6, 4);
    put(S, MOD.chicken(), 4, 1, 4.5, PI / 4, 6);
    fig(S, 'nubik', 9, 1, 6.5, PI / 4, { ra: -2.5 }, 1);
    return { bg: DAY() };
  };
  SC.funFake = (S) => {
    room(S, 7, 6, 'stone', 'stone', 3);
    for (const [y, z] of [[0, 1], [1, 2], [0, 4], [2, 3]]) S.block(-1, y, z, 'ore_diamond');
    S.block(3, 1, -1, 'ore_diamond'); S.block(4, 0, -1, 'ore_diamond');
    fig(S, 'nubik', 3, 0, 3, -PI / 5, { ra: -1.6 });
    put(S, [B(0, 0, 0, .6, .6, .6, 'grass')], 1.2, 1.6, 2.2, .4); put(S, MOD.chicken(), 1.5, .9, 4.2, PI / 2, 1);
    return { bg: sky('#0d0d14', '#1c1c26'), post: (c, W, H, S) => { tint(c, W, H, 'rgba(10,10,25,.25)'); const p = S.project(-0.5, 2.6, 2.5); pix(c, 'q', p[0] - W * 0.03, p[1] - W * 0.08, W * 0.013, '#ffd21f'); const q = S.project(3.5, 2.2, -0.5); glow(c, q[0], q[1], W * 0.12, 'rgba(100,255,240,.35)'); label(c, 'ХА-ХА!', W * 0.72, H * 0.14, W * 0.07, '#ffd21f', 'center'); } };
  };
  SC.funCat = (S) => {
    room(S, 7, 6, 'planks', 'wallpaper', 3);
    put(S, MOD.table('#8a5a2b', 2, 1.1, .8), 3, 0, 2.5);
    put(S, MOD.cat(), 2.8, .8, 2.5, PI / 2.5, 1.1);
    put(S, [B(-.15, 0, -.15, .3, .3, .3, 'c:#a0522d'), B(-.22, .3, -.22, .44, .35, .44, 'leaves')], 4.6, 1.1, 3.4, 0, 1, R.RZ(-.8));
    put(S, MOD.cup('#2a7bff'), 4.4, .2, 4.4, 0, 1, R.RX(1.4));
    put(S, MOD.bed('#d63a6a'), 6, 0, 4.5, 0);
    return { bg: sky('#2a2030', '#151018'), post: (c, W, H) => { label(c, 'МЯУ!', W * 0.22, H * 0.16, W * 0.075, '#ffb347', 'center'); } };
  };
  SC.funUpside = (S) => {
    island(S, 7, 6, 'grass', { depth: 3 }); tree(S, 2, 1, 2, 4); S.block(5, 1, 4, 'pumpkin'); S.block(4, 1, 1, 'c:#d63a6a');
    return { yaw: PI / 4, bg: (c, W, H) => sky('#cfe8ff', '#6fb4ff')(c, W, H), flip: true, post: (c, W, H) => clouds(c, W, H, 'up', 'rgba(255,255,255,.9)', 5) };
  };
  SC.mechElevator = (S) => {
    island(S, 10, 8, 'grass', { depth: 1 });
    for (let y = 1; y <= 7; y++) for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) { const edge = x === 1 || z === 1 || x === 4 || z === 4; if (!edge) continue; S.block(x, y, z, (y % 3 === 0) ? 'stone_brick' : ((x === 4 || z === 4) && x !== 1 && z !== 1 && (x + z) % 2 ? 'glass' : 'stone_brick')); }
    for (let y = 1; y <= 8; y++) for (const [x, z] of [[6, 4], [7, 4], [6, 5], [7, 5]]) if (y < 8) S.block(x, y, z, 'glass');
    S.box(6, 4, 4, 2, .2, 2, 'metal'); fig(S, 'gamer', 7, 4.2, 5, PI / 4, {}, .9);
    S.box(5.7, 2, 5.3, .1, .3, .2, 'n:#ff3b3b', { emissive: true });
    return { bg: DAY() };
  };
  SC.mechConveyor = (S) => {
    S.box(0, -1, 0, 10, 1, 7, 'concrete');
    put(S, [B(0, 0, 0, 7, .35, 1, 'c:#2b2b2b'), B(0, .35, -.05, 7, .1, .1, 'metal'), B(0, .35, .95, 7, .1, .1, 'metal')], 0.5, 0, 2);
    put(S, [B(0, 0, 0, 1, .35, 4, 'c:#2b2b2b'), B(-.05, .35, 0, .1, .1, 4, 'metal'), B(.95, .35, 0, .1, .1, 4, 'metal')], 7.5, 0, 2);
    for (let i = 0; i < 6; i++) S.box(0.8 + i * 1.1, 0.36, 2.15, .5, .02, .7, 'n:#f5c542', { emissive: true, alpha: .45 });
    for (const [x, m] of [[1.2, 'ore_iron'], [3.1, 'gold_block'], [5.2, 'diamond_block'], [7.75, 'emerald_block']]) S.box(x, .45, 2.25, .5, .5, .5, m);
    S.box(7.3, 0, 5.8, 1.4, 1.6, 1.2, 'metal'); S.box(7.6, 1, 7, .8, .4, .02, 'screen', { emissive: true });
    S.box(0, 0, 0, 1.4, 2, 1.4, 'metal'); S.box(.2, .8, 1.4, 1, .6, .02, 'screen', { emissive: true });
    return { bg: sky('#2a3140', '#151a24') };
  };
  // механизмы: те же 3D-модели и картинки, что в паке для Minecraft (machines.js)
  const FKM = { north: 'nz', south: 'pz', east: 'px', west: 'nx', up: 'py', down: 'ny' };
  const mblk = (S, x, y, z, k, on, o = {}) => {
    const m = MC.mach.model(k, on, o.f, o.conn), lit = on && MC.mach.BL[k].light;
    for (const q of m.cubes) {
      let [ox, oy, oz] = q.o, [w, h, d] = q.s;
      if (o.rot) { const nx = -(oz + d), nz = ox; ox = nx; oz = nz; const t = w; w = d; d = t; }
      const col = q.c == null ? '#59616d' : MC.mach.PAL[q.c], spec = {};
      for (const fc in FKM) { const mt = typeof q.f === 'string' ? q.f : q.f && q.f[fc]; spec[FKM[fc]] = mt ? 'mach_' + m.mats[mt] : col; }
      S.box(x + 0.5 + ox / 16, y + oy / 16, z + 0.5 + oz / 16, w / 16, h / 16, d / 16, spec, lit && q.f === 'bulb' ? { emissive: true } : {});
    }
  };
  const wires = (S, list, others) => {
    const set = new Set(list.concat(others).map(p => p.join(',')));
    for (const [x, z] of list) { let c = 0; [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]].forEach(([a, e, b]) => { if (set.has((x + a) + ',' + (z + e))) c |= b; }); mblk(S, x, 1, z, 'wire', true, { conn: c }); }
  };
  SC.mechGears = (S) => {
    island(S, 7, 6, 'grass', { depth: 1, pick: (x, z) => x >= 1 && x <= 5 && z >= 1 && z <= 4 ? 'planks' : null });
    mblk(S, 1, 1, 2, 'motor', true, { rot: 1 }); S.box(1.3, 1, 3.1, .4, .12, .3, 'cobblestone'); S.box(1.45, 1.1, 3.15, .1, .45, .1, 'planks'); S.box(1.43, 1.5, 3.13, .14, .1, .14, 'c:#c0392b');
    mblk(S, 2, 1, 2, 'gear', true); mblk(S, 3, 1, 2, 'gear', true, { f: 1 }); mblk(S, 3, 1, 3, 'gear', true, { rot: 1 });
    mblk(S, 4, 1, 2, 'crusher', true); S.box(4.25, 1.9, 2.3, .3, .3, .3, 'cobblestone'); S.box(4.5, 1.9, 2.5, .25, .25, .25, 'c:#d8af93');
    S.box(5.15, 1, 2.3, .3, .3, .3, 'gravel'); S.box(5.3, 1, 1.85, .25, .25, .25, 'c:#e8e8e8');
    mblk(S, 2, 1, 1, 'drill', true); mblk(S, 4, 1, 3, 'smelter', true); mblk(S, 2, 1, 3, 'saw', true, { rot: 1 }); S.box(2.1, 1.75, 3.3, .8, .25, .25, 'log');
    mblk(S, 3, 1, 4, 'fan', true); fig(S, 'nubik', 3.5, 2.3, 4.5, PI / 4, { ra: -2.8, la: -2.8 }, 0.8);
    return { zoom: 1.08, fitPts: [[0, 0.6, 0], [7, 0.6, 0], [0, 0.6, 6], [7, 0.6, 6], [0, -0.6, 6], [7, -0.6, 6], [3.5, 3.6, 4.5], [1, 2.2, 2]], bg: DAY(), post: (c, W, H, S) => { for (let k = 0; k < 3; k++) { const p = S.project(3.5, 1.6 + k * .3, 4.5); glow(c, p[0], p[1], W * 0.02, 'rgba(255,255,255,.55)'); } const q = S.project(4.5, 1.9, 3.5); glow(c, q[0], q[1], W * 0.06, 'rgba(255,140,40,.45)'); } };
  };
  SC.mechFarm = (S) => {
    island(S, 10, 8, 'grass');
    for (let x = 1; x < 8; x++) for (let z = 1; z < 6; z++) S.block(x, 0, z, z === 3 ? 'water' : 'farmland');
    for (let x = 1; x < 8; x++) for (const z of [1, 2, 4, 5]) S.box(x + .1, 1, z + .1, .8, .7, .8, 'wheat');
    put(S, MOD.robot(), 8.5, 1, 4, -PI / 3, .8); S.block(8, 1, 1, 'chest'); S.block(8, 2, 1, 'hay');
    return { bg: DAY() };
  };
  SC.mechRocket = (S) => {
    // та же ракета, что в паке (rocket.js): площадка, двигатель, бак, кабина, нос — и огонь при взлёте
    const RKm = MC.rocket && MC.rocket.models;
    island(S, 9, 7, 'grass');
    if (RKm) {
      put(S, RKm.pad(), 4, 1, 3, PI / 4, 1.6);
      put(S, RKm.rocket().concat(RKm.flame()), 4, 2.6, 3, PI / 4, 1.1);
      put(S, RKm.engine(), 7.2, 1, 5.6, PI / 4, 0.8); put(S, RKm.cabin(), 7.4, 1, 4.4, PI / 4, 0.8); put(S, RKm.nose(), 6.4, 1, 6.3, PI / 4, 0.8);
    } else put(S, MOD.rocket(), 4, 1, 3, 0, 1);
    S.box(1, 1, 5.4, .3, 4, .3, 'c:#d62828'); S.box(1.3, 4.4, 5.4, 1.6, .2, .2, 'c:#d62828');
    fig(S, 'astro', 2.2, 1, 6.2, PI / 4, { ra: -2.6 });
    return {
      zoom: 1.05, fitPts: [[0, -2, 7], [9, -2, 7], [9, 0, 0], [0, 0, 0], [4, 9.5, 3]],
      bg: (c, W, H) => { sky('#050818', '#16204a')(c, W, H); stars(c, W, H, 'rk', 90); const x = W * 0.84, y = H * 0.16, r = W * 0.05; glow(c, x, y, r * 2.5, 'rgba(230,230,255,.25)'); c.fillStyle = '#dcdce4'; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); c.fillStyle = '#b8b8c4'; for (const [a, b, rr] of [[-.3, -.2, .25], [.35, .15, .2], [-.05, .4, .14]]) { c.beginPath(); c.arc(x + a * r, y + b * r, rr * r, 0, PI * 2); c.fill(); } },
      post: (c, W, H, S2) => { const p = S2.project(4, 1.8, 3); glow(c, p[0], p[1], W * 0.2, 'rgba(255,170,60,.55)'); particles(c, W, H, 'smoke', 34, ['rgba(230,230,240,.45)', 'rgba(200,200,210,.35)'], p[0], p[1] + W * 0.05, W * 0.15, W * 0.028); }
    };
  };
  SC.mechRobot = (S) => {
    island(S, 9, 7, 'grass'); tree(S, 7, 1, 1, 4);
    put(S, MOD.robot(), 3.5, 1, 3.5, PI / 4, 1.5); fig(S, 'gamer', 6, 1, 5, PI / 3, { ra: -2.6 });
    S.block(1, 1, 5, 'chest');
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(3.5, 4.5, 3.5); glow(c, p[0], p[1], W * 0.08, 'rgba(255,60,60,.6)'); } };
  };
  SC.mechWind = (S) => {
    island(S, 10, 6, 'grass', { depth: 1, pick: (x, z) => (z >= 1 && z <= 4 && x >= 1 && x <= 8) ? (z === 3 ? 'cobblestone' : 'planks') : null });
    mblk(S, 1, 1, 2, 'windmill', true, { rot: 1 });
    for (const x of [6, 7]) mblk(S, x, 1, 1, 'solar_panel', true);
    const lamps = [[4, 4], [6, 4], [8, 4], [2, 1]];
    wires(S, [[2, 2], [3, 2], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [7, 2], [8, 3]], lamps.concat([[1, 2], [6, 1], [7, 1]]));
    for (const [x, z] of lamps) mblk(S, x, 1, z, 'lamp', true);
    return { zoom: 1.08, fitPts: [[0, 0.6, 0], [10, 0.6, 0], [0, 0.6, 6], [10, 0.6, 6], [0, -0.6, 6], [10, -0.6, 6], [1.5, 2.9, 2.5]], bg: sky('#ff9a5a', '#5a3aa0'), post: (c, W, H, S) => { for (const [x, z] of lamps) { const p = S.project(x + .5, 1.45, z + .5); glow(c, p[0], p[1], W * 0.07, 'rgba(255,220,120,.5)'); } } };
  };
  SC.furnHome = (S) => {
    room(S, 7, 6, 'planks', 'wallpaper', 3);
    S.box(1, 0, 1.4, 4, .04, 3, 'c:#d9c08a');
    put(S, MOD.sofa('#c0392b'), 3, 0, 1, 0); put(S, MOD.table('#5a3a1e', 1.4, .8, .45), 3, 0, 3); put(S, MOD.tv(), 3, 0, 5.3, PI);
    put(S, MOD.lamp(), 5.8, 0, .8); put(S, MOD.plant(), .6, 0, .6); put(S, MOD.plant(), 6.3, 0, 5.3);
    S.box(-0.05, 1.2, 2.2, .1, .8, 1.4, 'c:#2a7bff');
    return { bg: sky('#2a2030', '#151018'), post: (c, W, H, S) => { const p = S.project(5.8, 1.3, .8); glow(c, p[0], p[1], W * 0.18, 'rgba(255,220,140,.35)'); } };
  };
  SC.furnKitchen = (S) => {
    room(S, 7, 6, 'tile_white', 'quartz', 3);
    put(S, MOD.fridge(), .6, 0, .5, 0); put(S, MOD.counter(), 1.8, 0, .4); put(S, MOD.stove(), 2.8, 0, .4); put(S, MOD.counter(), 3.8, 0, .4); put(S, MOD.sink(), 4.8, 0, .4);
    put(S, MOD.table('#8a5a2b', 1.6, 1, .75), 3.5, 0, 3.6); put(S, MOD.chair(), 2.4, 0, 3.6, PI / 2); put(S, MOD.chair(), 4.6, 0, 3.6, -PI / 2);
    put(S, MOD.pizza(), 3.5, .75, 3.6, 0, .5);
    return { bg: sky('#2a2030', '#151018') };
  };
  SC.furnGaming = (S) => {
    room(S, 7, 6, 'neon_floor', 'c:#1b1430', 3);
    put(S, MOD.pc(), 2.5, 0, .7, 0); put(S, MOD.gchair(), 2.4, 0, 2.2, PI);
    S.box(-.04, 2.6, 0, .08, .08, 6, 'n:#ff4fd8', { emissive: true }); S.box(0, 2.6, -.04, 7, .08, .08, 'n:#2ad1ff', { emissive: true });
    S.box(-.03, 1, 3, .06, 1.2, .9, 'c:#ff4fa8'); S.box(-.03, 1.1, 4.3, .06, 1, .8, 'c:#2ad1ff'); S.box(4.6, 1, -.03, 1.1, 1.2, .06, 'c:#ffd21f');
    put(S, MOD.bed('#7a2cf0'), 5.5, 0, 3.8, 0);
    return { bg: sky('#0d0a1a', '#1b1430'), post: (c, W, H, S) => { const p = S.project(2.5, 1.1, .8); glow(c, p[0], p[1], W * 0.22, 'rgba(120,80,255,.35)'); vignette(c, W, H, 0.4); } };
  };
  SC.furnBath = (S) => {
    room(S, 6, 5, 'tile_white', 'tile_blue', 3);
    put(S, MOD.bath(), 1.4, 0, .6); put(S, MOD.sink(), 4.2, 0, .4); S.box(3.85, 1.2, -.02, .7, .9, .04, 'glass');
    S.box(-.05, 1, 2.5, .1, .9, .5, 'c:#f06aa8'); put(S, MOD.plant(), 5.4, 0, 4.4);
    S.box(2.2, 0, 3, 1.2, .03, .8, 'c:#7fb8e6');
    return { bg: sky('#203040', '#101820') };
  };
  SC.furnGarden = (S) => {
    island(S, 11, 9, 'grass');
    put(S, MOD.gazebo(), 3, 1, 3, 0);
    for (const [x, z] of [[8, 1], [9, 1], [8, 2]]) S.block(x, 0, z, 'water');
    const fl = ['#ff4f7a', '#ffd21f', '#b06bff', '#ff8a2a'];
    for (let i = 0; i < 9; i++) S.box(.4 + i, 1, 7.3, .3, .35, .3, 'c:' + fl[i % 4]);
    put(S, MOD.bench(), 8, 1, 5.5, -PI / 2); put(S, MOD.lantern(), 6.2, 1, 7); put(S, MOD.lantern(), 1, 1, 7);
    tree(S, 9, 1, 7, 4, 'leaves_cherry');
    return { bg: DAY() };
  };
  SC.furnCastle = (S) => {
    room(S, 8, 7, 'stone_brick', 'stone_brick', 4);
    S.box(2.5, 0, 0, 2, .05, 7, 'red_carpet');
    put(S, MOD.throne(), 3.5, 0, .9, 0);
    put(S, MOD.banner(), 1.3, 1.4, -.02); put(S, MOD.banner('#2a5bd7'), 5.7, 1.4, -.02);
    put(S, [B(-.8, 0, -.8, 1.6, .1, 1.6, 'gold_block'), ...[[-.7, -.7], [.6, -.7], [-.7, .6], [.6, .6]].map(([x, z]) => B(x, .1, z, .1, .25, .1, 'n:#ffe08a', { emissive: true }))], 3.5, 3.3, 3.5);
    return { bg: sky('#1a1410', '#0d0a08'), post: (c, W, H, S) => { const p = S.project(3.5, 3.5, 3.5); glow(c, p[0], p[1], W * 0.25, 'rgba(255,210,120,.35)'); vignette(c, W, H, 0.4); } };
  };
  SC.otherCars = (S) => {
    island(S, 11, 8, 'grass', { pick: (x, z) => (z === 3 || z === 4) ? 'road' : null });
    put(S, MOD.car('#d62828'), 3, 1, 3.5, 0); put(S, MOD.car('#2f5fd8', true), 7.5, 1, 4.5, PI);
    tree(S, 1, 1, 6, 4); house(S, 6, 1, 0, 4, 2);
    return { bg: DAY() };
  };
  SC.otherPlanes = (S) => {
    // те же модели, что в паке (planes.js): кукурузник на полосе, спортивный с цветным дымом, лайнер в небе, вышка и ветроуказатель
    const PM = MC.planes && MC.planes.models, BM = MC.planes && MC.planes.blockModels;
    island(S, 14, 10, 'grass', { depth: 1, pick: (x, z) => z >= 3 && z <= 5 ? (z === 4 && x % 3 === 1 ? 'c:#e8e8e2' : 'c:#3c3c42') : null });
    tree(S, 0, 1, 6, 3, 'leaves', 'log', 1); tree(S, 1, 1, 0, 3, 'leaves', 'log', 1);
    for (let y = 1; y <= 4; y++) S.block(12, y, 0, 'c:#f2f2f2');
    S.box(11.6, 5, -.4, 1.8, .9, 1.8, 'glass', { alpha: .6 }); S.box(11.5, 5.9, -.5, 2, .15, 2, 'c:#6a6a72');
    if (PM) {
      put(S, PM.corn(), 4.2, 1, 4.5, PI / 2 - 0.15, .5);
      put(S, BM.windsock(), 2.5, 1, 7.5, PI / 2, 1.2); put(S, BM.pump(), 9.5, 1, 1.4, 0, 1.1); put(S, BM.console(), 11.5, 1, 1.6, 0, .9);
      for (let x = 0; x < 14; x += 3) { put(S, BM.light('#fff6d8'), x + .5, 1, 2.6, 0, 1.4); put(S, BM.light('#fff6d8'), x + .5, 1, 6.4, 0, 1.4); }
      put(S, PM.sport(), 3, 5.2, 8.6, PI / 2 - 0.45, .42, R.RZ(-.35));
      put(S, PM.liner(), 10, 8, 3, -PI / 2 + 0.4, .3, R.RZ(.12));
    }
    return {
      pitch: 0.62, bg: (c, W, H) => { sky('#3f8fff', '#cfe8ff')(c, W, H); clouds(c, W, H, 'pl', 'rgba(255,255,255,.95)', 6); },
      post: (c, W, H, S2) => {
        const COL = ['255,70,60', '255,160,40', '255,230,60', '80,230,90', '70,140,255', '180,90,255'];
        for (let i = 0; i < 26; i++) { const t = i / 25, k = .9 + t * 7, p = S2.project(3 - Math.sin(PI / 2 - .45) * k, 5.6 + Math.sin(t * 5) * .3 - t * .5, 8.6 - Math.cos(PI / 2 - .45) * k), r = W * (0.012 + t * 0.03); c.globalAlpha = 0.75 - t * 0.5; c.fillStyle = 'rgb(' + COL[Math.floor(t * 5.99)] + ')'; c.beginPath(); c.arc(p[0], p[1], r, 0, PI * 2); c.fill(); }
        c.globalAlpha = 1; clouds(c, W, H, 'pl2', 'rgba(255,255,255,.55)', 2);
      }
    };
  };
  SC.otherPets = (S) => {
    island(S, 9, 8, 'grass');
    put(S, MOD.dog(), 3, 1, 4, PI / 4, 1.2); put(S, MOD.cat(), 5.5, 1, 3, PI / 3, 1.2); put(S, MOD.dog('#f2f2f2'), 6.5, 1, 6, PI / 5, .8);
    S.box(1, 1, 1, 1.4, .3, 1, 'c:#d84a3a'); S.box(1.1, 1.3, 1.1, 1.2, .1, .8, 'c:#f4f4f4');
    S.box(4, 1, 6.5, .4, .15, .4, 'c:#2a7bff'); S.box(7, 1.0, 1.5, .3, .3, .3, 'c:#ffd21f');
    house(S, 6, 1, 0.3, 3, 2, { wall: 'c:#d84a3a' });
    return { bg: DAY() };
  };
  SC.otherDragons = (S) => {
    island(S, 9, 8, 'stone', { sub: 'stone' });
    for (let x = 0; x < 5; x++) for (let z = 0; z < 4; z++) for (let y = 1; y <= 4 - Math.max(x, z) + 1; y++) S.block(x, y, z, y >= 3 ? 'snow' : 'stone');
    put(S, MOD.dragon('#7a3fe4', 0.5), 5, 4, 5, PI / 3, 1);
    return { bg: (c, W, H) => { sky('#ff8a5a', '#6a3aa0')(c, W, H); clouds(c, W, H, 'dr', 'rgba(255,220,240,.6)', 4); }, post: (c, W, H, S) => { const p = S.project(7.2, 6.3, 7.3); particles(c, W, H, 'fire', 40, ['#ffd21f', '#ff8a2a', '#ff3b1f'], p[0] + W * 0.05, p[1] + W * 0.02, W * 0.08, W * 0.02); } };
  };
  SC.otherDinos = (S) => {
    island(S, 11, 9, 'grass', { pick: (x, z) => (x + z) % 5 === 0 ? 'moss' : null });
    tree(S, 1, 1, 1, 6, 'leaves', 'log', 2); tree(S, 9, 1, 2, 5, 'leaves', 'log', 1);
    put(S, MOD.trex(), 4, 1, 5, PI / 3, 1); put(S, MOD.longneck(), 7.5, 1, 4, -PI / 6, .9);
    return { bg: sky('#8fd0ff', '#e8f6d0') };
  };
  SC.otherFood = (S) => {
    room(S, 6, 5, 'tile_white', 'c:#d84a3a', 3);
    put(S, MOD.table('#f4f4f4', 3, 1.6, .8), 3, 0, 2.2);
    put(S, MOD.burger(), 2.2, .8, 2, 0, .8); put(S, MOD.pizza(), 3.6, .8, 2.5, 0, .7); put(S, MOD.fries(), 4.3, .8, 1.8, 0, .9); put(S, MOD.cup(), 2.6, .8, 2.8, 0, .9);
    return { bg: sky('#2a1a14', '#140c0a') };
  };
  // новые руды: те же текстуры, 3D-кристаллы и броня, что в паке для Minecraft (ores.js)
  const armored = (key, k) => {
    const O = MC.ores, base = A.skin(key), c = MC.canvas(64, 64), x = c.getContext('2d'), a1 = O.armorTex(k, 1), a2 = O.armorTex(k, 2);
    x.drawImage(base, 0, 0);
    const cp = (img, sx, sy, w, h, dx, dy) => { x.clearRect(dx, dy, w, h); x.drawImage(img, sx, sy, w, h, dx, dy, w, h); };
    cp(a1, 0, 0, 32, 16, 32, 0); cp(a1, 16, 16, 24, 16, 16, 32); cp(a1, 40, 16, 16, 16, 40, 32); cp(a1, 40, 16, 16, 16, 48, 48);
    const lg = MC.canvas(16, 16), lx = lg.getContext('2d'); lx.drawImage(a2, 0, 16, 16, 16, 0, 0, 16, 16); lx.drawImage(a1, 0, 16, 16, 16, 0, 0, 16, 16);
    cp(lg, 0, 0, 16, 16, 0, 32); cp(lg, 0, 0, 16, 16, 0, 48);
    return c;
  };
  SC.otherOres = (S) => {
    const O = MC.ores, ORE = { r: 'ore_ruby', s: 'ore_sapphire', a: 'ore_amethyst', R: 'ore_ruby_deep', S: 'ore_sapphire_deep', A: 'ore_amethyst_deep' };
    // стены пещеры: снизу глубинный сланец, сверху камень, в них жилы самоцветов
    const wallX = ['..r.....', '.rr..s..', '...S.ss.', 'A....SA.'], wallZ = ['......', '..r...', 'R..aa.', 'RR..A.'];
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 7; z++) { const c = wallX[3 - y][z]; S.block(-1, y, z, ORE[c] || (y < 2 ? 'deepslate' : 'stone')); }
      for (let x = 0; x < 6; x++) { const c = wallZ[3 - y][x]; S.block(x, y, -1, ORE[c] || (y < 2 ? 'deepslate' : 'stone')); }
    }
    for (let x = -1; x < 6; x++) for (let z = -1; z < 7; z++) S.block(x, -1, z, (x * 7 + z * 3) % 11 === 0 ? 'ore_ruby_deep' : (x * 5 + z) % 13 === 0 ? 'ore_amethyst_deep' : 'deepslate');
    S.block(0, 0, 0, 'gem_block_ruby'); S.block(1, 0, 0, 'gem_block_sapphire'); S.block(0, 0, 1, 'gem_block_amethyst');
    const CR = [['ruby', 2.6, 1.2, 0.4, 1.5], ['amethyst', 0.9, 3.6, -0.5, 1.7], ['sapphire', 4.6, 2.3, 0.9, 1.3], ['ruby', 0.7, 5.6, 0.2, 1.1], ['amethyst', 4.8, 5.4, 1.4, 1]];
    for (const [k, x, z, yaw, s] of CR) put(S, O.crystalModel(k), x, 0, z, yaw, s);
    S.model(SK.figure(armored('nubik', 'ruby'), { ra: -1.9, la: 0.3 }), R.mul(R.T(3.3, 0, 4.6), R.RY(PI / 4), R.S(1.35 / 16)));
    const GL = { ruby: 'rgba(255,50,100,.5)', sapphire: 'rgba(70,130,255,.5)', amethyst: 'rgba(180,100,255,.55)' };
    return {
      zoom: 1.22, fitPts: [[-1, -1, -1], [6, -1, -1], [-1, -1, 7], [6, -1, 7], [-1, 4, -1], [6, 4, -1], [-1, 4, 7], [3.3, 2.8, 4.6]],
      bg: sky('#0b0b14', '#191326'),
      post: (c, W, H, S) => { tint(c, W, H, 'rgba(8,4,22,.2)'); for (const [k, x, z, , s] of CR) { const p = S.project(x, 0.45 * s, z); glow(c, p[0], p[1], W * 0.11 * s, GL[k]); } }
    };
  };
  SC.otherMagic = (S) => {
    island(S, 9, 8, 'grass'); tree(S, 7, 1, 1, 5, 'leaves_cherry');
    fig(S, 'wizard', 4, 1, 4, PI / 4, { ra: -2.4 });
    const st = figPt(4, 1, 4, PI / 4, 1, -6, 6, 6);
    S.box(st[0] - .05, st[1], st[2] - .05, .1, 2.3, .1, 'c:#5a3a1e'); S.box(st[0] - .15, st[1] + 2.3, st[2] - .15, .3, .3, .3, 'n:#5ad8ff', { emissive: true });
    return { bg: (c, W, H) => { sky('#1a0a3a', '#4a2a8a')(c, W, H); stars(c, W, H, 'mg', 50); }, post: (c, W, H, S) => { const ctr = S.project(4, 1.05, 4); c.save(); c.translate(ctr[0], ctr[1]); c.scale(1, 0.5); c.strokeStyle = 'rgba(120,220,255,.9)'; c.shadowColor = '#5ad8ff'; c.shadowBlur = W * 0.03; c.lineWidth = W * 0.008; for (const rr of [0.22, 0.17]) { c.beginPath(); c.arc(0, 0, W * rr, 0, PI * 2); c.stroke(); } for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * W * .17, Math.sin(a) * W * .17); c.lineTo(Math.cos(a + PI * 2 / 3) * W * .17, Math.sin(a + PI * 2 / 3) * W * .17); c.stroke(); } c.restore(); const o = S.project(st[0], st[1] + 2.45, st[2]); glow(c, o[0], o[1], W * 0.12, 'rgba(90,216,255,.8)'); particles(c, W, H, 'mag', 40, ['#9ff', '#c9f', '#fff'], o[0], o[1], W * 0.16, W * 0.012); } };
  };
  SC.otherSpace = (S) => {
    // те же 3D-модели, что в паке для Minecraft (space.js): купол базы, портал, станция, кристаллы, сыр, флаг, луноход
    const SPm = MC.space && MC.space.models;
    const crater = (x, z) => Math.hypot(x - 8, z - 6) < 1.5;
    for (let x = 0; x < 10; x++) for (let z = 0; z < 8; z++) { if (crater(x, z)) { S.block(x, -1, z, 'moon_basalt'); continue; } S.block(x, 0, z, x < 5 && z < 5 ? 'base_floor' : (x * 7 + z * 3) % 11 === 0 ? 'moon_rock' : 'moon_dust'); }
    for (let d = 1; d <= 2; d++) for (let x = 0; x < 10; x++) for (let z = 0; z < 8; z++) if (x === 9 || z === 7) S.block(x, -d, z, 'moon_rock');
    S.block(5, 1, 1, 'moon_rock');
    // лунная база: металлический пол и купол из стекла — как в игре
    for (let x = -3; x <= 3; x++) for (let y = 0; y <= 3; y++) for (let z = -3; z <= 3; z++) { const r = Math.hypot(x, y * 1.1, z); if (Math.abs(r - 2.55) < 0.5 && !(z === 3 && x === 0 && y < 2)) S.block(2 + x, 1 + y, 2 + z, 'glass'); }
    if (SPm) {
      put(S, SPm.portal(), 2.5, 1, 1.9, PI / 4, 0.9);
      put(S, SPm.station(), 1.3, 1, 2.9, PI / 4, 0.85);
      put(S, SPm.rover(), 7.3, 1, 2.0, PI * 0.55, 1.1);
      put(S, SPm.flag(), 1.4, 1, 6.5, PI / 4, 1.15);
      put(S, SPm.cheese(true), 4.3, 1, 6.5, PI / 4, 0.95);
      for (const [x, z, s] of [[7.9, 5.8, 1], [8.5, 6.4, 0.8], [7.4, 6.6, 0.7]]) put(S, SPm.crystal(), x, 0, z, PI / 4 + x, s);
    }
    fig(S, 'astro', 6.4, 1, 5.0, PI / 4, { ra: -2.6, la: 0.3 }, 1.15);
    const earth = MC.space && MC.space.earth();
    return {
      zoom: 1.12, fitPts: [[0, -2, 7.5], [10, -2, 7.5], [10, 0, 0], [0, 0, 0], [0, 4.5, 0], [5, 4, 0]],
      bg: (c, W, H) => {
        sky('#000004', '#07071a')(c, W, H); stars(c, W, H, 'sp', 140, 1);
        const x = W * 0.82, y = H * 0.2, r = W * 0.1; glow(c, x, y, r * 2.2, 'rgba(80,150,255,.35)');
        if (earth) { c.imageSmoothingEnabled = true; c.drawImage(earth, x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); }
      },
      post: (c, W, H, S2) => {
        for (const [x, z] of [[7.9, 5.8], [8.5, 6.4], [7.4, 6.6]]) { const q = S2.project(x, 0.4, z); glow(c, q[0], q[1], W * 0.05, 'rgba(150,230,255,.55)'); }
        const q = S2.project(2.5, 1.6, 1.9); glow(c, q[0], q[1], W * 0.05, 'rgba(90,200,255,.45)');
      }
    };
  };
  // подводный мир: те же 3D-модели рыб, лодки, кораллов и сундука, что в паке для Minecraft (sea.js)
  const diver = key => {
    const SE = MC.sea, c = MC.canvas(64, 64), x = c.getContext('2d'), m = SE.maskTex(), f = SE.finsTex();
    x.drawImage(A.skin(key), 0, 0);
    const cp = (img, sx, sy, w, h, dx, dy) => { x.clearRect(dx, dy, w, h); x.drawImage(img, sx, sy, w, h, dx, dy, w, h); };
    cp(m, 0, 0, 32, 16, 32, 0); cp(f, 0, 16, 16, 16, 0, 32); cp(f, 0, 16, 16, 16, 0, 48);
    return c;
  };
  SC.otherOcean = (S) => {
    const SE = MC.sea;
    if (!SE) { island(S, 10, 8, 'sand', { sub: 'sand' }); put(S, MOD.sub(), 5, 3.5, 4, PI / 5, 1.1); return { bg: sky('#0a4a7a', '#0a2a4a') }; }
    island(S, 8, 6, 'sand', { sub: 'sand' });
    for (const [x, z, h, m] of [[0, 0, 2, 'c:#3a8ad8'], [1, 0, 1, 'c:#ff6aa8'], [0, 1, 1, 'c:#ffb347'], [6, 0, 1, 'c:#ffd21f'], [7, 0, 2, 'c:#a04ad8'], [7, 1, 1, 'c:#3a8ad8']]) for (let y = 1; y <= h; y++) S.block(x, y, z, m);
    for (const [x, z, h] of [[3, 0, 4], [5, 0, 3], [0, 3, 4], [0, 5, 2]]) { S.box(x + .42, 1, z + .42, .16, h, .16, 'c:#2f8a3a'); S.box(x + .3, 1 + h * .5, z + .45, .14, .5, .1, 'c:#3aa04a'); S.box(x + .5, 1 + h * .3, z + .4, .14, .4, .1, 'c:#3aa04a'); }
    for (const [k, x, y, z] of [['purple', 0, 3, 0], ['orange', 1, 2, 0], ['pink', 0, 2, 1], ['cyan', 2, 1, 0], ['pink', 2, 1, 1], ['cyan', 7, 3, 0], ['orange', 6, 2, 0], ['pink', 7, 2, 1], ['purple', 6, 1, 1], ['cyan', 0, 1, 2], ['orange', 7, 1, 2], ['purple', 4, 1, 0], ['pink', 7, 1, 4]]) put(S, SE.coralModel(k), x + .5, y, z + .5);
    const RT = 3 * PI / 4, LT = -PI / 4; // боком к камере: нос вправо / влево
    put(S, SE.chestModel(true), 1.7, 1, 4.6, PI / 4, 1.3);
    put(S, SE.clamModel(true), 6.4, 1, 5.0, PI / 4, 1.25);
    put(S, SE.sharkModel(), 2.6, 4.9, 1.0, RT, .85);
    put(S, SE.subModel(), 4.2, 2.3, 2.6, RT, 1.05);
    put(S, SE.jellyModel(), 7.3, 3.0, 2.8, 0, 1.15);
    put(S, SE.jellyModel(), 6.7, 4.4, 1.2, .5, .85);
    S.model(SK.figure(diver('nubik'), { ra: -2.9, la: -2.9, rl: .35, ll: -.35 }), R.mul(R.T(1.5, 3.9, 5.3), R.RY(RT), R.RX(1.2), R.S(1.15 / 16)));
    for (const [k, x, y, z, yaw, s] of [['clown', 3.0, 1.6, 5.0, RT, 2], ['blue_tang', 4.4, 1.9, 5.6, RT + .2, 1.8], ['emperor_angel', 6.6, 2.0, 3.6, LT, 1.8], ['yellow_tang', 7.2, 2.7, 4.8, LT + .2, 1.7], ['golden', 5.4, 1.4, 4.9, RT, 1.9], ['mandarin', 0.6, 1.5, 3.6, RT, 2.2], ['seahorse', 0.6, 1.8, 5.2, RT, 2.2], ['puffer', 6.0, 3.8, 4.4, LT, 1.7], ['lionfish', 1.2, 4.3, 1.2, RT, 1.6], ['butterfly', 7.4, 4.0, 3.4, LT - .3, 1.8], ['parrot', 0.9, 2.7, 4.2, RT - .2, 1.4], ['picasso', 4.6, 3.9, 5.0, RT + .3, 1.6]]) put(S, SE.fishModel(k), x, y, z, yaw, s);
    for (let i = 0; i < 6; i++) put(S, SE.fishModel('chromis'), 5.0 + i * .34, 5.0 + (i % 2) * .3, 3.0 - i * .25, RT + .2, 1.4);
    return {
      zoom: 1.18, fitPts: [[0, 0, 0], [8, 0, 0], [0, 0, 6], [8, 0, 6], [0, -2, 6], [8, -2, 6], [0, 5.2, 0], [8, 5.4, 0], [4.6, 5.8, 5]],
      bg: sky('#0a5a8a', '#06243e'),
      post: (c, W, H, S) => {
        tint(c, W, H, 'rgba(20,90,160,.14)');
        for (const [x, y, z, r, col] of [[1.7, 1.7, 4.6, .13, 'rgba(255,210,80,.55)'], [6.4, 1.35, 5.0, .07, 'rgba(200,240,255,.6)'], [5.6, 2.8, 1.3, .08, 'rgba(255,250,200,.5)'], [7.3, 3.6, 2.8, .09, 'rgba(255,120,220,.45)'], [5.4, 1.4, 4.9, .06, 'rgba(255,200,60,.5)']]) { const p = S.project(x, y, z); glow(c, p[0], p[1], W * r, col); }
        c.globalAlpha = .12; c.fillStyle = '#bff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(W * (0.1 + i * 0.2), 0); c.lineTo(W * (0.16 + i * 0.2), 0); c.lineTo(W * (0.05 + i * 0.22), H); c.lineTo(W * (0.0 + i * 0.22), H); c.fill(); } c.globalAlpha = 1;
        particles(c, W, H, 'bub', 22, ['rgba(255,255,255,.55)'], W * 0.4, H * 0.35, W * 0.38, W * 0.01);
      }
    };
  };
  SC.otherArmor = (S) => {
    S.box(0, -1, 0, 9, 1, 5, 'stone_brick'); S.box(0, 0, 0, 9, 4, .5, 'stone_brick');
    for (const [x, k] of [[1.7, 'knight'], [4.5, 'diamond'], [7.3, 'hero']]) { put(S, MOD.armorStand(), x, 0, 2.5); fig(S, k, x, .12, 2.5, PI / 6); }
    return { yaw: 0.5, pitch: 0.35, bg: sky('#1a1830', '#0d0c18'), post: (c, W, H, S) => { for (const [x, col] of [[1.7, 'rgba(255,255,255,.2)'], [4.5, 'rgba(80,255,240,.35)'], [7.3, 'rgba(255,220,40,.3)']]) { const p = S.project(x, 1.2, 2.5); glow(c, p[0], p[1], W * 0.14, col); } } };
  };
  SC.otherSwords = (S) => {
    S.box(0, -1, 0, 8, 1, 4, 'dark_planks'); S.box(0, 0, 0, 8, 4, .4, 'stone_brick');
    put(S, MOD.sword('#ff6a1f', true), 2, .6, 1.2, 0, 1, R.RZ(.25)); put(S, MOD.sword('#7fe3ff', true), 4, .6, 1.2, 0, 1.1); put(S, MOD.sword('#ffe14d', true), 6, .6, 1.2, 0, 1, R.RZ(-.25));
    S.box(1, 0, 1, 6, .6, .5, 'stone_brick');
    return { yaw: 0.4, pitch: 0.3, bg: sky('#140c1e', '#0a0610'), post: (c, W, H, S) => { for (const [x, col] of [[2, 'rgba(255,110,40,.45)'], [4, 'rgba(120,230,255,.45)'], [6, 'rgba(255,230,80,.45)']]) { const p = S.project(x, 1.8, 1.3); glow(c, p[0], p[1], W * 0.13, col); } particles(c, W, H, 'sw', 30, ['#ffb070', '#bff', '#ffe680'], W / 2, H * 0.35, W * 0.4, W * 0.01); } };
  };

  // ---------- читы ----------
  SC.cheatXray = (S) => {
    const r = MC.rng('xray');
    const ores = ['ore_diamond', 'ore_gold', 'ore_iron', 'ore_diamond', 'ore_emerald', 'ore_redstone', 'ore_lapis'];
    for (let x = 0; x < 7; x++) for (let y = -5; y < 0; y++) for (let z = 0; z < 7; z++) { const edge = x === 6 || z === 6 || y === -1; if (r() < 0.09) S.block(x, y, z, ores[Math.floor(r() * ores.length)]); else if (edge) S.block(x, y, z, 'glass'); }
    for (let x = 0; x < 7; x++) for (let z = 0; z < 7; z++) S.block(x, 0, z, 'grass', { alpha: .35, trans: true });
    fig(S, 'gamer', 3.5, 1, 3.5, PI / 4);
    return { bg: sky('#0c0820', '#1a1040'), post: (c, W, H, S) => { for (const [k, v] of S.cells) { if (!/^ore_(diamond|gold|emerald)/.test(v.name)) continue; const [x, y, z] = k.split(',').map(Number); const p = S.project(x + .5, y + .5, z + .5); glow(c, p[0], p[1], W * 0.06, v.name === 'ore_diamond' ? 'rgba(90,255,240,.55)' : v.name === 'ore_gold' ? 'rgba(255,220,60,.5)' : 'rgba(60,255,120,.5)'); } label(c, 'X-RAY', W * 0.05, H * 0.1, W * 0.07, '#5ee3da'); } };
  };
  SC.cheatRadar = (S) => {
    island(S, 9, 8, 'grass', { depth: 3 }); tree(S, 1, 1, 1, 4); tree(S, 7, 1, 2, 3, 'leaves', 'log', 1);
    S.block(8, -2, 7, 'ore_diamond'); S.block(8, -3, 7, 'ore_diamond'); S.block(8, -2, 6, 'ore_diamond');
    fig(S, 'nubik', 4, 1, 4, PI / 4);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(8.5, -2, 7.5); glow(c, p[0], p[1], W * 0.12, 'rgba(90,255,240,.7)'); const cx = W * 0.84, cy = H * 0.2, rr = W * 0.1; c.fillStyle = 'rgba(10,10,30,.75)'; c.beginPath(); c.arc(cx, cy, rr, 0, PI * 2); c.fill(); c.strokeStyle = '#5ee3da'; c.lineWidth = W * 0.008; c.stroke(); c.save(); c.translate(cx, cy); c.rotate(0.7); c.fillStyle = '#5ee3da'; c.beginPath(); c.moveTo(0, -rr * .75); c.lineTo(rr * .3, rr * .3); c.lineTo(0, rr * .1); c.lineTo(-rr * .3, rr * .3); c.fill(); c.restore(); pix(c, 'diamond', W * 0.04, H * 0.06, W * 0.012, '#5ee3da'); label(c, '12 блоков', W * 0.15, H * 0.1, W * 0.06, '#ffffff'); } };
  };
  SC.cheatFly = (S) => {
    island(S, 6, 5, 'grass', { depth: 2 }); tree(S, 1, 1, 1, 3, 'leaves', 'log', 1); S.block(4, 1, 3, 'c:#d63a6a');
    fig(S, 'hero', 4, 6, 5, PI / 4, { ra: -2.8, la: -2.8, rl: .3, ll: .1 }, 1, {});
    return { bg: (c, W, H) => { sky('#4a9cff', '#cfe8ff')(c, W, H); clouds(c, W, H, 'fl', 'rgba(255,255,255,.9)', 5); }, post: (c, W, H, S) => { const p = S.project(4, 7, 5); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = W * 0.006; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(p[0] - W * 0.08 - i * W * 0.02, p[1] + W * 0.05 + i * W * 0.025); c.lineTo(p[0] - W * 0.28 - i * W * 0.03, p[1] + W * 0.14 + i * W * 0.025); c.stroke(); } } };
  };
  SC.cheatJetpack = (S) => {
    island(S, 8, 7, 'grass'); house(S, 1, 1, 1, 4, 3);
    const x = 5.5, y = 5, z = 4.5, yaw = PI / 4;
    fig(S, 'astro', x, y, z, yaw, { ra: -.5, la: -.5, rl: .2, ll: -.2 });
    const bp = figPt(x, y, z, yaw, 1, 0, 14, -3.5);
    S.box(bp[0] - .3, bp[1], bp[2] - .3, .6, .8, .4, 'metal');
    return { bg: (c, W, H) => { sky('#4a9cff', '#cfe8ff')(c, W, H); clouds(c, W, H, 'jp'); }, post: (c, W, H, S) => { const p = S.project(bp[0], bp[1] - .2, bp[2] - .2); glow(c, p[0], p[1] + W * 0.05, W * 0.12, 'rgba(255,170,40,.9)'); particles(c, W, H, 'jet', 40, ['#ffd21f', '#ff8a2a', '#fff3b0'], p[0], p[1] + W * 0.09, W * 0.06, W * 0.02); particles(c, W, H, 'jet2', 30, ['rgba(220,220,230,.6)'], p[0], p[1] + W * 0.22, W * 0.1, W * 0.035); } };
  };
  SC.cheatGod = (S) => {
    island(S, 8, 7, 'grass', { pick: (x, z) => (x === 2 || x === 5) && z > 1 && z < 6 ? 'lava' : null });
    fig(S, 'diamond', 3.5, 1, 3.5, PI / 4);
    return { bg: sky('#3a1a0a', '#a04a1a'), post: (c, W, H, S) => { const p = S.project(3.5, 2, 3.5); glow(c, p[0], p[1], W * 0.3, 'rgba(255,215,60,.6)'); for (let i = 0; i < 10; i++) pix(c, 'heart', W * 0.04 + i * W * 0.085, H * 0.06, W * 0.009, '#ff2b4b'); } };
  };
  SC.cheatFood = (S) => {
    island(S, 8, 7, 'grass'); fig(S, 'chef', 3.5, 1, 3.5, PI / 4, { ra: -1.4 });
    put(S, MOD.burger(), 6, 2.5, 2, .4, .7); put(S, MOD.pizza(), 1.5, 3, 5, 0, .6, R.RX(.8)); put(S, MOD.cup(), 6, 2, 6, 0, 1);
    return { bg: DAY(), post: (c, W, H) => { for (let i = 0; i < 10; i++) pix(c, 'drum', W * 0.06 + i * W * 0.085, H * 0.06, W * 0.011, '#c8742a', '#f4e8d8'); } };
  };
  SC.cheatNight = (S) => {
    room(S, 9, 6, 'stone', 'stone', 4);
    for (const [x, y, z, o] of [[-1, 1, 2, 'ore_diamond'], [-1, 2, 4, 'ore_gold'], [3, 1, -1, 'ore_iron'], [6, 2, -1, 'ore_emerald'], [7, 0, -1, 'ore_redstone']]) S.block(x, y, z, o);
    fig(S, 'nubik', 4.5, 0, 3, PI / 4);
    return { bg: sky('#101018', '#181820'), post: (c, W, H) => { c.fillStyle = 'rgba(0,0,8,.82)'; c.fillRect(0, 0, W * 0.5, H); c.fillStyle = '#ffffff'; c.fillRect(W * 0.5 - 1, 0, 2, H); label(c, 'ДО', W * 0.25, H * 0.1, W * 0.06, '#8a8aa0', 'center'); label(c, 'ПОСЛЕ', W * 0.75, H * 0.1, W * 0.06, '#7cff5a', 'center'); } };
  };
  SC.cheatSpeed = (S) => {
    island(S, 12, 6, 'grass', { pick: (x, z) => z === 3 ? 'path' : null }); tree(S, 2, 1, 1, 4); tree(S, 9, 1, 1, 3, 'leaves', 'log', 1);
    fig(S, 'gamer', 7, 1, 3.5, PI / 2 - 0.2, { ra: 1.1, la: -1.1, rl: -1, ll: .9 });
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(7, 2, 3.5); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { c.lineWidth = W * (0.004 + (i % 3) * 0.002); const y = p[1] - W * 0.08 + i * W * 0.03; c.beginPath(); c.moveTo(p[0] - W * 0.08, y); c.lineTo(p[0] - W * (0.3 + (i % 3) * 0.08), y + W * 0.06); c.stroke(); } label(c, '>>>', W * 0.86, H * 0.12, W * 0.08, '#ffd21f', 'center'); } };
  };
  SC.cheatJump = (S) => {
    island(S, 10, 7, 'grass'); house(S, 3, 1, 1, 4, 3);
    fig(S, 'nubik', 6, 7, 4.5, PI / 4, { ra: -2.9, la: -2.9, rl: .5, ll: -.5 });
    return { bg: DAY(), post: (c, W, H, S) => { const a = S.project(1, 1, 5), b = S.project(6, 7, 4.5), d = S.project(9, 1, 5); c.setLineDash([W * 0.015, W * 0.015]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = W * 0.006; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0] - W * 0.1, b[1] - W * 0.25, b[0], b[1] + W * 0.1); c.stroke(); c.setLineDash([]); } };
  };
  SC.cheatMap = (S) => {
    island(S, 11, 9, 'grass', { pick: (x, z) => (x > 6 && z > 4) ? 'water' : (x + z * 2) % 7 === 0 ? 'path' : null });
    tree(S, 2, 1, 2, 4); house(S, 4, 1, 4, 3, 3); fig(S, 'farmer', 6, 1, 2, PI / 4);
    return { bg: DAY(), post: (c, W, H) => { const s = W * 0.26, x0 = W - s - W * 0.04, y0 = W * 0.04; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x0 - 4, y0 - 4, s + 8, s + 8); const r = MC.rng('map'), n = 12, cs = s / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = r(); c.fillStyle = (i > 7 && j > 6) ? '#2f62d4' : v < 0.15 ? '#2b6a1f' : v < 0.2 ? '#9b8a52' : '#5ea83b'; c.fillRect(x0 + i * cs, y0 + j * cs, Math.ceil(cs), Math.ceil(cs)); } c.fillStyle = '#ff3b3b'; c.fillRect(x0 + s / 2 - cs / 2, y0 + s / 2 - cs / 2, cs, cs); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x0, y0, s, s); label(c, 'X: 128  Y: 64  Z: -305', W * 0.04, H * 0.92, W * 0.05, '#ffffff'); } };
  };
  SC.cheatTimber = (S) => {
    island(S, 10, 7, 'grass'); S.block(3, 1, 3, 'log');
    const t = []; for (let i = 0; i < 4; i++) t.push(B(-.5, i, -.5, 1, 1, 1, 'log')); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 3; dy <= 4; dy++) if (dx || dz || dy === 4) t.push(B(dx - .5, dy, dz - .5, 1, 1, 1, 'leaves'));
    put(S, t, 3.5, 2, 3.5, 0, 1, R.RZ(-0.75));
    fig(S, 'farmer', 2, 1, 5.5, PI / 3, { ra: -2.2 });
    for (const [x, z] of [[7, 2], [8, 4], [6.5, 5]]) S.box(x, 1, z, .4, .4, .4, 'log');
    return { bg: DAY(), post: (c, W, H) => label(c, 'ТРЕСК!', W * 0.76, H * 0.15, W * 0.075, '#ffd21f', 'center') };
  };
  SC.cheatVein = (S) => {
    S.box(0, -1, 0, 8, 1, 6, 'stone');
    for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) { if (x >= 3 && x <= 5 && y >= 1 && y <= 3) continue; S.block(x, y, 0, x === 1 && y === 3 ? 'ore_diamond' : x === 6 && y === 1 ? 'ore_gold' : 'stone'); }
    for (let x = 3; x <= 5; x++) for (let y = 1; y <= 3; y++) S.block(x, y, -1, 'stone');
    fig(S, 'nubik', 4.5, 0, 3, PI * 0.9, { ra: -2.2 });
    for (const [x, y, z, m] of [[3.4, 1.4, 1.6, 'ore_iron'], [5.2, 2.2, 1.8, 'ore_diamond'], [4.2, 2.9, 1.4, 'ore_gold'], [2.8, .6, 2.2, 'cobble']]) S.box(x, y, z, .35, .35, .35, m);
    return { yaw: 0.6, pitch: 0.4, bg: sky('#16161e', '#22222c'), post: (c, W, H) => label(c, '3×3', W * 0.86, H * 0.12, W * 0.09, '#ffd21f', 'center') };
  };
  SC.cheatHome = (S) => {
    island(S, 11, 8, 'grass'); house(S, 6, 1, 1, 4, 3);
    put(S, MOD.portal(), 0.5, 1, 4.5, 0);
    fig(S, 'nubik', 3.2, 1, 5.2, PI / 4);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(2.5, 3.5, 4.9); glow(c, p[0], p[1], W * 0.2, 'rgba(160,80,255,.55)'); particles(c, W, H, 'pt', 30, ['#c79bff', '#ffffff'], p[0], p[1], W * 0.14, W * 0.012); } };
  };
  SC.cheatMagnet = (S) => {
    island(S, 9, 8, 'grass'); fig(S, 'gamer', 4.5, 1, 4, PI / 4, { ra: -1.5, la: -1.5 });
    const items = [[1.5, 2.5, 1.5, 'ore_diamond'], [7.5, 3, 2, 'gold_block'], [2, 3.5, 6.5, 'emerald_block'], [7, 2, 6.5, 'log'], [1, 1.8, 4, 'cobble'], [6.5, 4, 4.5, 'iron_block']];
    for (const [x, y, z, m] of items) S.box(x, y, z, .45, .45, .45, m);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(4.5, 2.2, 4); for (const [x, y, z] of items) { const q = S.project(x + .2, y + .2, z + .2); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = W * 0.005; c.setLineDash([W * 0.012, W * 0.012]); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + (p[0] - q[0]) * .5, q[1] + (p[1] - q[1]) * .5); c.stroke(); } c.setLineDash([]); glow(c, p[0], p[1], W * 0.15, 'rgba(255,80,120,.35)'); } };
  };
  SC.cheatDay = (S) => {
    island(S, 10, 8, 'grass'); house(S, 1, 1, 1, 4, 3); tree(S, 7, 1, 2, 4); tree(S, 8, 1, 6, 3, 'leaves', 'log', 1);
    fig(S, 'girl', 5, 1, 5, PI / 4);
    return { bg: (c, W, H) => { sky('#4ab0ff', '#d8f0ff')(c, W, H); const x = W * 0.82, y = H * 0.18, r = W * 0.07; for (let i = 0; i < 12; i++) { c.save(); c.translate(x, y); c.rotate(i / 12 * PI * 2); c.fillStyle = 'rgba(255,240,150,.35)'; c.fillRect(-r * 0.15, r * 1.2, r * 0.3, r * 0.9); c.restore(); } glow(c, x, y, r * 3, 'rgba(255,240,160,.6)'); c.fillStyle = '#ffe14d'; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = '#fff3a0'; c.fillRect(x - r * .6, y - r * .6, r * 1.2, r * 1.2); } };
  };
  SC.cheatChest = (S) => {
    island(S, 8, 7, 'grass'); put(S, MOD.chest(true), 3.5, 1, 3.5, PI / 4, 1.6);
    const r = MC.rng('chest'), ms = ['ore_diamond', 'gold_block', 'emerald_block', 'tnt', 'glass', 'log', 'brick', 'diamond_block', 'lapis_block', 'pumpkin', 'cobble', 'sand'];
    const fly = []; for (let i = 0; i < 14; i++) { const a = r() * PI * 2, d = 0.6 + r() * 2.2; fly.push([3.5 + Math.cos(a) * d, 2.4 + r() * 3, 3.5 + Math.sin(a) * d, ms[i % ms.length]]); }
    for (const [x, y, z, m] of fly) S.box(x, y, z, .5, .5, .5, m);
    return { bg: sky('#2a1060', '#7a3fe4'), post: (c, W, H, S) => { const p = S.project(3.5, 2.5, 3.5); glow(c, p[0], p[1], W * 0.3, 'rgba(255,230,120,.55)'); particles(c, W, H, 'ch', 40, ['#fff', '#ffe14d'], p[0], p[1] - W * 0.1, W * 0.3, W * 0.01); } };
  };

  SC.cheatLightning = (S) => {
    island(S, 9, 8, 'grass'); house(S, 5, 1, 1, 3, 3); fig(S, 'gamer', 2, 1, 5, PI / 3, { ra: -2.6 });
    return { bg: sky('#1a2030', '#3d4a60'), post: (c, W, H, S) => { const a = S.project(6.5, 9, 2.5), b = S.project(6.5, 4, 2.5); c.strokeStyle = '#fff'; c.shadowColor = '#9ecbff'; c.shadowBlur = W * 0.04; c.lineWidth = W * 0.012; c.beginPath(); c.moveTo(a[0], 0); let x = a[0]; for (let y = 0; y < b[1]; y += H * 0.08) { x += (Math.sin(y) * W * 0.04); c.lineTo(x, y); } c.lineTo(b[0], b[1]); c.stroke(); c.shadowBlur = 0; glow(c, b[0], b[1], W * 0.2, 'rgba(200,225,255,.7)'); } };
  };
  SC.cheatBlink = (S) => {
    island(S, 11, 7, 'grass'); tree(S, 9, 1, 2, 4); fig(S, 'gamer', 1.5, 1, 4, PI / 2, {}, 1, { alpha: .4 }); S.groups[S.groups.length - 1].boxes.forEach(b => b.alpha = 0.35); fig(S, 'gamer', 7.5, 1, 4.5, PI / 2);
    return { bg: DAY(), post: (c, W, H, S) => { const a = S.project(1.5, 2, 4), b = S.project(7.5, 2, 4.5); c.setLineDash([W * 0.02, W * 0.015]); c.strokeStyle = 'rgba(200,120,255,.9)'; c.lineWidth = W * 0.008; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); particles(c, W, H, 'bl', 30, ['#c79bff', '#fff'], b[0], b[1], W * 0.1, W * 0.012); } };
  };
  SC.cheatWaterwalk = (S) => {
    island(S, 10, 8, 'water', { sub: 'sand' }); for (let x = 1; x < 6; x++) S.block(x, 0, 4, 'ice'); fig(S, 'girl', 5.5, 1, 4.5, PI / 2);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(5.5, 1.1, 4.5); particles(c, W, H, 'ww', 18, ['#e8f6ff', '#bfe6ff'], p[0], p[1], W * 0.08, W * 0.012); } };
  };
  SC.cheatLavawalk = (S) => {
    island(S, 10, 8, 'lava', { sub: 'netherrack', deep: 'netherrack' }); for (let x = 1; x < 6; x++) S.block(x, 0, 4, 'c:#8a3a1a'); fig(S, 'knight', 5.5, 1, 4.5, PI / 2);
    return { bg: sky('#3a0d06', '#a03a12'), post: (c, W, H, S) => { const p = S.project(5.5, 1.5, 4.5); glow(c, p[0], p[1], W * 0.25, 'rgba(255,120,30,.45)'); particles(c, W, H, 'lw', 25, ['#ffb070', '#ffd21f'], p[0], p[1], W * 0.2, W * 0.01); } };
  };
  SC.cheatInvis = (S) => {
    island(S, 9, 7, 'grass'); tree(S, 7, 1, 1, 4); fig(S, 'zed', 6, 1, 5, -PI / 4); fig(S, 'gamer', 3, 1, 4, PI / 4); S.groups[S.groups.length - 1].boxes.forEach(b => b.alpha = 0.18);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(6, 3.2, 5); label(c, '?', p[0], p[1], W * 0.1, '#ffd21f', 'center'); } };
  };
  SC.cheatStrength = (S) => {
    island(S, 9, 7, 'grass'); fig(S, 'hero', 3, 1, 4, PI / 4, { ra: -1.6 }); fig(S, 'zed', 6, 1.5, 4.5, -PI / 2, { ra: -2, la: -2 }, 1, R.RZ(0.8));
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(5, 2.5, 4.3); particles(c, W, H, 'st', 26, ['#fff', '#ffd21f', '#ff5a2a'], p[0], p[1], W * 0.08, W * 0.015); label(c, 'БАМ!', p[0], p[1] - W * 0.12, W * 0.07, '#ffd21f', 'center'); } };
  };
  SC.cheatHaste = (S) => {
    room(S, 8, 6, 'stone', 'stone', 3); for (let y = 0; y < 3; y++) for (let x = 2; x < 6; x++) if ((x + y) % 2) S.block(x, y, -1, 'ore_iron');
    fig(S, 'nubik', 4, 0, 2.5, PI, { ra: -2.4 });
    return { bg: sky('#16161e', '#22222c'), post: (c, W, H, S) => { const p = S.project(4, 2, 0); particles(c, W, H, 'hs', 40, ['#cfcfcf', '#8a8a8a', '#d8af93'], p[0], p[1], W * 0.15, W * 0.016); label(c, '>>>', W * 0.86, H * 0.12, W * 0.08, '#ffd21f', 'center'); } };
  };
  SC.cheatWater = (S) => {
    island(S, 10, 8, 'sand', { sub: 'sand' }); for (const [x, z] of [[2, 2], [7, 2], [4, 6]]) S.block(x, 1, z, 'coral');
    fig(S, 'astro', 5, 2.2, 4, PI / 2, { ra: -2.6, rl: 0.5, ll: -0.5 }, 1, R.RZ(-1.2));
    for (const [x, y, z, col] of [[2.5, 3, 5, '#ff8a2a'], [7.5, 2.5, 6, '#2ad1ff']]) put(S, MOD.fish(col), x, y, z, PI / 2, 1.2);
    return { bg: sky('#0a4a7a', '#0a2a4a'), post: (c, W, H) => { tint(c, W, H, 'rgba(20,90,160,.3)'); particles(c, W, H, 'wb', 22, ['rgba(255,255,255,.7)'], W * 0.5, H * 0.35, W * 0.3, W * 0.012); } };
  };
  SC.cheatNofall = (S) => {
    island(S, 6, 5, 'grass', { depth: 3 }); fig(S, 'gamer', 3, 7, 3, PI / 4, { ra: -2.9, la: -2.9 });
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(3, 9.2, 3); c.fillStyle = '#ff4fa8'; c.beginPath(); c.ellipse(p[0], p[1], W * 0.12, W * 0.05, 0, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; const q = S.project(3, 8.4, 3); c.beginPath(); c.moveTo(p[0] - W * 0.11, p[1]); c.lineTo(q[0], q[1]); c.moveTo(p[0] + W * 0.11, p[1]); c.lineTo(q[0], q[1]); c.stroke(); } };
  };
  SC.cheatKeepinv = (S) => {
    island(S, 8, 7, 'grass'); put(S, MOD.chest(true), 3.5, 1, 3.5, PI / 4, 1.3); fig(S, 'nubik', 6, 1, 5, PI / 4);
    for (const [x, y, z, m] of [[3, 3, 3, 'ore_diamond'], [4.2, 3.4, 3.6, 'gold_block'], [2.8, 3.8, 4.2, 'emerald_block']]) S.box(x, y, z, .45, .45, .45, m);
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(3.5, 3, 3.5); glow(c, p[0], p[1], W * 0.2, 'rgba(255,230,120,.5)'); } };
  };
  SC.cheatBridge = (S) => {
    for (let x = 0; x < 3; x++) for (let z = 0; z < 5; z++) S.block(x, 0, z, 'grass'); for (let x = 9; x < 12; x++) for (let z = 0; z < 5; z++) S.block(x, 0, z, 'grass');
    for (let x = 3; x < 7; x++) S.block(x, 0, 2, 'cobble'); fig(S, 'farmer', 6.5, 1, 2.5, PI / 2, { rl: 0.4, ll: -0.4 });
    return { bg: sky('#6fb4ff', '#cfe8ff'), post: (c, W, H) => clouds(c, W, H, 'br') };
  };
  SC.cheatItemrain = (S) => {
    island(S, 9, 8, 'grass'); fig(S, 'girl', 4, 1, 4, PI / 4, { ra: -2.8, la: -2.8 });
    const r = MC.rng('ir'), ms = ['ore_diamond', 'gold_block', 'emerald_block', 'diamond_block']; for (let i = 0; i < 14; i++) S.box(1 + r() * 7, 2.5 + r() * 5, 1 + r() * 6, .4, .4, .4, ms[i % 4]);
    return { bg: DAY() };
  };
  SC.cheatAutosmelt = (S) => {
    room(S, 7, 6, 'stone', 'stone', 3); S.block(2, 0, -1, 'ore_iron'); S.block(4, 1, -1, 'ore_gold'); fig(S, 'nubik', 3.5, 0, 2.5, PI, { ra: -2.2 });
    for (const [x, m] of [[2.2, 'iron_block'], [3.2, 'gold_block'], [4.2, 'iron_block']]) S.box(x, 0.3, 1, .4, .25, .25, m);
    return { bg: sky('#16161e', '#22222c'), post: (c, W, H, S) => { const p = S.project(3.2, 0.6, 1.1); glow(c, p[0], p[1], W * 0.15, 'rgba(255,150,50,.5)'); particles(c, W, H, 'as', 20, ['#ffb070', '#ffd21f'], p[0], p[1], W * 0.08, W * 0.01); } };
  };
  SC.cheatTnt = (S) => {
    island(S, 12, 7, 'grass'); fig(S, 'pro', 2, 1, 3.5, PI / 2, { ra: -1.6 }); S.block(9, 1, 3, 'stone'); S.block(9, 2, 3, 'stone');
    for (const [x, y] of [[4.5, 2.6], [6.2, 3]]) S.box(x, y, 3.3, .5, .5, .5, 'tnt');
    return { bg: DAY(), post: (c, W, H, S) => { const p = S.project(9.2, 2.2, 3.4); glow(c, p[0], p[1], W * 0.22, 'rgba(255,200,80,.8)'); particles(c, W, H, 'tn', 50, ['#ffd21f', '#ff6a1f', '#fff'], p[0], p[1], W * 0.14, W * 0.018); } };
  };

  SC.aiMob = (S, art) => {
    const m = art.mob || {}; island(S, 9, 8, m.under ? 'stone' : 'grass', m.under ? { sub: 'stone' } : {}); tree(S, 1, 1, 1, 4, m.night || m.hostile ? 'leaves_dark' : 'leaves');
    const sc = Math.min(2.2, m.scale || 1);
    if (m.base === 'humanoid' || !m.base) S.model(SK.figure(SK.make(m.skin || {}), m.hostile ? { ra: -PI / 2, la: -PI / 2 } : {}), R.mul(R.T(4.5, 1, 4.5), R.RY(PI / 4), R.S(sc / 16)));
    else { const M = MOD, col = m.color; const list = { dog: () => M.dog(col || '#b07a3e'), cat: () => M.cat(col || '#f0a040'), dragon: () => M.dragon(col || '#7a3fe4', 0.5), trex: () => M.trex(), longneck: () => M.longneck(), chicken: () => M.chicken(), car: () => M.car(col || '#d62828') }[m.base]; put(S, list ? list() : M.robot(), 4.5, m.fly ? 3 : 1, 4.5, PI / 3, sc * (m.base === 'chicken' ? 2 : 1)); }
    fig(S, 'nubik', 7.5, 1, 6.5, PI / 4, m.hostile ? { ra: -2.6, la: -2.6 } : {}, 0.8);
    return { bg: m.hostile || m.night ? NIGHT : DAY(), post: (c, W, H) => { if (m.hostile || m.night) { tint(c, W, H, 'rgba(10,8,35,.35)'); vignette(c, W, H, 0.5); } } };
  };
  SC.aiBlock = (S, art) => {
    const m = art.mob || {}; island(S, 8, 7, 'grass'); const col = m.color || '#7a3fe4';
    for (const [x, y, z] of [[2, 1, 2], [3, 1, 2], [2, 2, 2], [4, 1, 4], [5, 1, 4], [5, 2, 4], [5, 3, 4]]) S.block(x, y, z, (m.light ? 'n:' : 'c:') + col);
    fig(S, 'gamer', 6, 1, 2, PI / 4, { ra: -1.4 });
    return { bg: m.light ? NIGHT : DAY(), post: (c, W, H, S) => { if (m.light) { tint(c, W, H, 'rgba(10,8,35,.25)'); for (const [x, y, z] of [[2.5, 1.5, 2.5], [5.5, 2.5, 4.5]]) { const p = S.project(x, y, z); glow(c, p[0], p[1], W * 0.2, MC.toHex(...MC.hex(col)) + '88'); } } } };
  };

  // нарисовать картинку предмета
  A.draw = function (canvas, art, seed) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    const S = R.scene();
    const fn = SC[art.s] || SC.funChicken;
    const o = fn(S, art, MC.rng(seed || art.s)) || {};
    if (o.flip) {
      const off = MC.canvas(W, H), oc = off.getContext('2d');
      S.render(oc, W, H, { yaw: o.yaw, pitch: o.pitch, pad: W * 0.1 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (o.bg) o.bg(ctx, W, H, S);
      ctx.save(); ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(off, 0, 0); ctx.restore();
      if (o.post) o.post(ctx, W, H, S);
      return;
    }
    S.render(ctx, W, H, { yaw: o.yaw, pitch: o.pitch, pad: o.pad != null ? o.pad * W : W * 0.03, bg: o.bg, zoom: o.zoom || 1.25, fitPts: o.fitPts });
    if (o.post) { ctx.save(); o.post(ctx, W, H, S); ctx.restore(); }
  };
})();
