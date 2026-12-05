'use strict';
// Ресурсы для настоящих шейдеров: свои частицы, анимированная вода, HD-текстуры, солнце, «сплющивание» блоков, цвета воды, туман.
(function () {
  const FX = MC.fx = {};
  const J = o => JSON.stringify(o, null, 2);
  FX.J = J;

  // ---------- атлас частиц 64×64 (белые формы, цвет задаёт сама частица) ----------
  FX.SPR = { ring: [0, 0, 16, 16], streak: [16, 0, 16, 4], dot: [32, 0, 8, 8], star: [40, 0, 8, 8], leaf: [48, 0, 8, 8], flake: [56, 0, 8, 8], square: [16, 8, 4, 4], eyes: [24, 8, 8, 4], puff: [0, 16, 16, 16], disc: [16, 16, 16, 16], curtain: [32, 16, 16, 32] };
  let atlas = null;
  FX.atlas = function () {
    if (atlas) return atlas;
    const c = MC.canvas(64, 64), x = c.getContext('2d'), id = x.createImageData(64, 64), d = id.data;
    const put = (px, py, a) => { if (px < 0 || py < 0 || px >= 64 || py >= 64 || a <= 0) return; const i = (py * 64 + px) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(d[i + 3], Math.min(255, Math.round(a))); };
    const S = FX.SPR;
    const shape = (r, f) => { for (let y = 0; y < r[3]; y++) for (let xx = 0; xx < r[2]; xx++) put(r[0] + xx, r[1] + y, f((xx + 0.5) / r[2], (y + 0.5) / r[3])); };
    shape(S.ring, (u, v) => { const dd = Math.hypot(u - 0.5, v - 0.5) * 2; return 255 * Math.max(0, 1 - Math.abs(dd - 0.82) / 0.12); });
    shape(S.streak, (u, v) => 255 * Math.max(0, 1 - Math.abs(v - 0.5) * 2.2) * Math.sin(Math.PI * u));
    shape(S.dot, (u, v) => 255 * Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 1.5);
    shape(S.star, (u, v) => { const a = Math.abs(u - 0.5), b = Math.abs(v - 0.5); return 255 * Math.max(Math.max(0, 1 - a * 9) * Math.max(0, 1 - b * 2.2), Math.max(0, 1 - b * 9) * Math.max(0, 1 - a * 2.2), Math.max(0, 1 - Math.hypot(a, b) * 4)); });
    shape(S.leaf, (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2; return (a * a / 0.35 + b * b < 1 && Math.abs(a + b * 0.2) < 0.95) ? 255 : 0; });
    shape(S.flake, (u, v) => { const a = u - 0.5, b = v - 0.5, r = Math.hypot(a, b), t = Math.atan2(b, a); return r < 0.45 && (Math.abs(Math.sin(t * 3)) < 0.25 || r < 0.12) ? 255 : 0; });
    shape(S.square, () => 255);
    shape(S.eyes, (u, v) => { const l = Math.hypot((u - 0.22) * 2, v - 0.5), r = Math.hypot((u - 0.78) * 2, v - 0.5); return (l < 0.4 || r < 0.4) ? 255 : 0; });
    shape(S.puff, (u, v) => 220 * Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 1.2);
    shape(S.disc, (u, v) => 255 * Math.min(1, Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) * 3));
    shape(S.curtain, (u, v) => 255 * Math.sin(Math.PI * u) * (v < 0.2 ? v / 0.2 : Math.max(0, 1 - (v - 0.2) / 0.8)) ** 1.1);
    x.putImageData(id, 0, 0);
    return (atlas = c);
  };
  FX.atlasPNG = () => MC.canvasPNG(FX.atlas());

  // ---------- частицы ----------
  const R = s => 'Math.random(' + s[0] + ', ' + s[1] + ')';
  const fade = (rgb, a, mid) => ({ interpolant: 'variable.particle_age / variable.particle_lifetime', gradient: mid ? { '0.0': rgb.concat(0), '0.2': rgb.concat(a), '0.75': rgb.concat(a), '1.0': rgb.concat(0) } : { '0.0': rgb.concat(a), '1.0': rgb.concat(0) } });
  const PDEF = {
    'mchub:ripple': { n: 1, life: 0.9, size: '0.1 + variable.particle_age * 0.8', face: 'emitter_transform_xz', spr: 'ring', color: fade([0.85, 0.93, 1], 0.8), mat: 'particles_blend' },
    'mchub:wave': { box: [4, 0, 4], n: 5, life: 2.4, dir: [1, 0, 0.35], speed: 0.7, drag: 0.4, size: ['1.2 + variable.particle_random_1', '0.18 + variable.particle_random_2 * 0.12'], face: 'emitter_transform_xz', spr: 'streak', color: fade([0.92, 0.97, 1], 0.75, true), mat: 'particles_blend' },
    'mchub:splash': { n: 4, dir: [R([-0.6, 0.6]), 1, R([-0.6, 0.6])], speed: 2.2, acc: [0, -12, 0], life: 0.45, size: 0.05, spr: 'square', color: [0.78, 0.88, 1, 0.9], mat: 'particles_blend' },
    'mchub:spray': { n: 10, dir: [R([-1, 1]), 0.8, R([-1, 1])], speed: 3, acc: [0, -10, 0], life: 0.6, size: 0.06, spr: 'square', color: [0.88, 0.95, 1, 0.9], mat: 'particles_blend' },
    'mchub:puddle': { n: 1, life: 7, size: '0.7 + variable.particle_random_1 * 0.9', face: 'emitter_transform_xz', spr: 'disc', color: { interpolant: 'variable.particle_age / variable.particle_lifetime', gradient: { '0.0': [0.2, 0.3, 0.5, 0], '0.1': [0.2, 0.3, 0.5, 0.5], '0.85': [0.2, 0.3, 0.5, 0.5], '1.0': [0.2, 0.3, 0.5, 0] } }, mat: 'particles_blend' },
    'mchub:sparkle': { box: [3, 0, 3], n: 3, life: 0.7, size: 0.1, spr: 'star', color: fade([1, 1, 0.92], 1, true), mat: 'particles_add' },
    'mchub:leaf': { n: 1, life: 7, dir: [R([-1, 1]), 0, R([-1, 1])], speed: 0.3, acc: [1.1, -0.7, 0.4], drag: 1.4, spin: R([-140, 140]), size: 0.09, spr: 'leaf', color: [0.33, 0.62, 0.22, 1], lit: true },
    'mchub:leaf_storm': { n: 1, life: 4, dir: [1, 0.3, 0.2], speed: 2, acc: [6, -0.5, 1.6], drag: 0.7, spin: R([-300, 300]), size: 0.09, spr: 'leaf', color: [0.33, 0.62, 0.22, 1], lit: true },
    'mchub:leaf_autumn': { n: 1, life: 7, dir: [R([-1, 1]), 0, R([-1, 1])], speed: 0.3, acc: [0.9, -0.7, 0.3], drag: 1.4, spin: R([-140, 140]), size: 0.1, spr: 'leaf', color: [0.9, 0.46, 0.14, 1], lit: true },
    'mchub:petal': { n: 1, life: 8, dir: [R([-1, 1]), 0, R([-1, 1])], speed: 0.3, acc: [0.7, -0.5, 0.3], drag: 1.5, spin: R([-160, 160]), size: 0.075, spr: 'leaf', color: [1, 0.7, 0.83, 1], lit: true },
    'mchub:snowflake': { box: [11, 0.5, 11], n: 26, life: 9, dir: [0, -1, 0], speed: 0.4, acc: [0.15, -0.35, 0.1], drag: 1.2, spin: R([-60, 60]), size: '0.05 + variable.particle_random_1 * 0.05', spr: 'flake', color: [1, 1, 1, 0.95] },
    'mchub:aurora_green': { n: 1, life: 3.6, size: ['3.2', '8'], face: 'lookat_y', acc: [0.25, 0, 0], spr: 'curtain', color: fade([0.3, 1, 0.62], 0.5, true), mat: 'particles_add' },
    'mchub:aurora_purple': { n: 1, life: 3.6, size: ['3.2', '7'], face: 'lookat_y', acc: [0.25, 0, 0], spr: 'curtain', color: fade([0.7, 0.4, 1], 0.45, true), mat: 'particles_add' },
    'mchub:firefly': { box: [7, 2, 7], n: 2, life: 4.5, dir: [R([-1, 1]), R([-0.3, 0.6]), R([-1, 1])], speed: 0.35, drag: 0.4, size: 0.08, spr: 'dot', color: fade([0.85, 1, 0.35], 1, true), mat: 'particles_add' },
    'mchub:steam': { n: 3, dir: [R([-0.3, 0.3]), 1, R([-0.3, 0.3])], speed: 0.8, acc: [0, 0.6, 0], drag: 1, life: 1.6, size: '0.15 + variable.particle_age * 0.5', spr: 'puff', color: fade([1, 1, 1], 0.7), mat: 'particles_blend' },
    'mchub:ember': { n: 2, dir: [R([-0.3, 0.3]), 1, R([-0.3, 0.3])], speed: 1, acc: [0, 0.8, 0], drag: 1.5, life: 1.2, size: 0.05, spr: 'dot', color: { interpolant: 'variable.particle_age / variable.particle_lifetime', gradient: { '0.0': [1, 0.75, 0.3, 1], '1.0': [1, 0.2, 0, 0] } }, mat: 'particles_add' },
    'mchub:sand_grain': { box: [0.45, 0.1, 0.45], n: 6, dir: [R([-0.5, 0.5]), -0.2, R([-0.5, 0.5])], speed: 0.6, acc: [0, -9, 0], life: 0.8, size: 0.035, spr: 'square', color: [0.86, 0.79, 0.55, 1], lit: true },
    'mchub:honey_drip': { n: 1, acc: [0, -6, 0], life: 0.9, size: 0.06, spr: 'dot', color: [0.95, 0.62, 0.1, 1] },
    'mchub:mote': { box: [6, 3, 6], n: 4, life: 5, dir: [R([-1, 1]), R([-1, 1]), R([-1, 1])], speed: 0.06, drag: 0.2, size: 0.05, spr: 'dot', color: fade([1, 0.82, 0.4], 0.9, true), mat: 'particles_add' },
    'mchub:twinkle': { box: [30, 4, 30], n: 6, life: 3, size: 0.35, spr: 'star', color: fade([1, 1, 1], 1, true), mat: 'particles_add' },
    'mchub:eyes': { n: 1, life: 3, size: ['0.36', '0.12'], face: 'lookat_xyz', spr: 'eyes', color: fade([1, 0.15, 0.1], 1, true), mat: 'particles_add' },
    'mchub:eyes_yellow': { n: 1, life: 3, size: ['0.36', '0.12'], face: 'lookat_xyz', spr: 'eyes', color: fade([1, 0.9, 0.3], 1, true), mat: 'particles_add' },
    'mchub:spore': { box: [6, 3, 6], n: 3, life: 6, dir: [R([-1, 1]), R([-1, 1]), R([-1, 1])], speed: 0.06, drag: 0.2, size: 0.05, spr: 'dot', color: fade([0.4, 1, 0.9], 0.9, true), mat: 'particles_add' },
    'mchub:neon': { box: [6, 3, 6], n: 3, life: 5, dir: [R([-1, 1]), R([-1, 1]), R([-1, 1])], speed: 0.08, drag: 0.2, size: 0.06, spr: 'dot', color: fade([0.75, 0.35, 1], 1, true), mat: 'particles_add' }
  };
  FX.particleIds = Object.keys(PDEF);
  FX.particle = function (id, tint) {
    const o = PDEF[id]; if (!o) return null;
    const c = {};
    if (o.box) c['minecraft:emitter_shape_box'] = { offset: [0, 0, 0], half_dimensions: o.box, direction: o.dir || [0, 0, 0] };
    else c['minecraft:emitter_shape_point'] = { offset: [0, 0, 0], direction: o.dir || [0, 0, 0] };
    c['minecraft:emitter_rate_instant'] = { num_particles: o.n || 1 };
    c['minecraft:emitter_lifetime_once'] = { active_time: 0.05 };
    c['minecraft:particle_lifetime_expression'] = { max_lifetime: o.life };
    if (o.speed) c['minecraft:particle_initial_speed'] = o.speed;
    c['minecraft:particle_motion_dynamic'] = { linear_acceleration: o.acc || [0, 0, 0], linear_drag_coefficient: o.drag || 0 };
    if (o.spin) c['minecraft:particle_initial_spin'] = { rotation: R([0, 360]), rotation_rate: o.spin };
    const s = FX.SPR[o.spr], size = Array.isArray(o.size) ? o.size : [o.size, o.size];
    c['minecraft:particle_appearance_billboard'] = { size, facing_camera_mode: o.face || 'rotate_xyz', uv: { texture_width: 64, texture_height: 64, uv: [s[0], s[1]], uv_size: [s[2], s[3]] } };
    let color = o.color;
    if (tint) color = Array.isArray(color) ? tint.concat(color[3]) : JSON.parse(JSON.stringify(color, (k, v) => Array.isArray(v) && v.length === 4 && typeof v[0] === 'number' ? tint.concat(v[3]) : v));
    c['minecraft:particle_appearance_tinting'] = { color };
    if (o.lit) c['minecraft:particle_appearance_lighting'] = {};
    return { format_version: '1.10.0', particle_effect: { description: { identifier: id, basic_render_parameters: { material: o.mat || 'particles_alpha', texture: 'textures/particle/mchub_particles' } }, components: c } };
  };

  // ---------- реалистичные текстуры 64×64 ----------
  const N = MC.noise('hd-tex');
  const fbm = (x, y, o) => MC.fbm(N, x, y, o || 4);
  function hdTex(name) {
    const S = 64, c = MC.canvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data, r = MC.rng('hd' + name);
    const set = (px, py, rgb, a) => { const i = (py * S + px) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a == null ? 255 : a; };
    const get = (px, py) => { const i = (((py + S) % S) * S + ((px + S) % S)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const H = MC.hex;
    const tile = (fn) => { for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) set(xx, y, fn(xx, y)); };
    const stoneBase = (xx, y, base) => { const n = fbm(xx / 9, y / 9, 5), f = (r() - 0.5) * 10, k = (n - 0.5) * 70 + f; return [base[0] + k, base[1] + k, base[2] + k * 1.05]; };
    const cracks = (n, col) => { for (let i = 0; i < n; i++) { let px = r() * S, py = r() * S, a = r() * Math.PI * 2; for (let j = 0; j < 10 + r() * 14; j++) { set(Math.floor((px + S) % S), Math.floor((py + S) % S), col); px += Math.cos(a); py += Math.sin(a); a += (r() - 0.5) * 0.9; } } };
    const voronoi = (cells, colFn, edge) => {
      const pts = []; for (let i = 0; i < cells; i++) pts.push([r() * S, r() * S, i]);
      for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
        let d1 = 1e9, d2 = 1e9, best = null, bp = null;
        for (const p of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const dd = Math.hypot(xx - p[0] - ox, y - p[1] - oy); if (dd < d1) { d2 = d1; d1 = dd; best = p; bp = [p[0] + ox, p[1] + oy]; } else if (dd < d2) d2 = dd; }
        const e = d2 - d1; const sh = ((xx - bp[0]) + (y - bp[1])) / 18;
        let col = colFn(best[2], xx, y); col = col.map(v => v * (1 - sh * 0.25));
        if (e < edge) col = mix(col, [40, 40, 42], 1 - e / edge);
        set(xx, y, col);
      }
    };
    const bevelRect = (x0, y0, w, h, col, k) => { for (let y = y0; y < y0 + h; y++) for (let xx = x0; xx < x0 + w; xx++) { const e = Math.min(xx - x0, y - y0, x0 + w - 1 - xx, y0 + h - 1 - y); const n = fbm(xx / 7, y / 7, 4), lt = (xx - x0 < 2 || y - y0 < 2) ? 22 : (x0 + w - 1 - xx < 2 || y0 + h - 1 - y < 2) ? -28 : 0; const v = (n - 0.5) * k + lt + (r() - 0.5) * 8; set(xx % S, y % S, [col[0] + v, col[1] + v, col[2] + v]); } };
    const mineral = (base, color, hl) => { tile((xx, y) => stoneBase(xx, y, base)); cracks(4, [96, 96, 100]); for (let k = 0; k < 7; k++) { const cx = 6 + r() * 52, cy = 6 + r() * 52, rad = 2.5 + r() * 3; for (let y = -6; y <= 6; y++) for (let xx = -6; xx <= 6; xx++) { const dd = Math.hypot(xx, y * 1.2); if (dd > rad + fbm(cx + xx, cy + y) * 2) continue; const t = 1 - dd / (rad + 1); const v = H(color).map(c => c * (0.7 + 0.5 * t)); set(Math.floor(cx + xx + S) % S, Math.floor(cy + y + S) % S, (xx < 0 && y < 0 && t > 0.5) ? H(hl) : v); } } };
    switch (name) {
      case 'stone': tile((xx, y) => stoneBase(xx, y, [128, 128, 130])); cracks(8, [92, 92, 96]); break;
      case 'cobblestone': voronoi(16, (i) => { const g = 110 + (i * 37 % 50); return [g, g, g + 3]; }, 2.2); break;
      case 'dirt': tile((xx, y) => { const n = fbm(xx / 7, y / 7, 5), k = (n - 0.5) * 60 + (r() - 0.5) * 14; return [122 + k, 86 + k * 0.8, 58 + k * 0.6]; }); for (let i = 0; i < 40; i++) { const px = Math.floor(r() * S), py = Math.floor(r() * S), g = r() < 0.5 ? [92, 64, 44] : [150, 116, 86]; set(px, py, g); set((px + 1) % S, py, g); } break;
      case 'sand': tile((xx, y) => { const n = fbm(xx / 5, y / 5, 3), rip = Math.sin((y + n * 8) * 0.7) * 5, k = (n - 0.5) * 22 + rip + (r() - 0.5) * 18; return [222 + k, 205 + k, 152 + k * 0.8]; }); break;
      case 'gravel': voronoi(60, (i) => { const g = 90 + (i * 53 % 70), w = (i % 3) * 8; return [g + w, g, g - w * 0.5]; }, 1.2); break;
      case 'planks_oak': for (let b = 0; b < 4; b++) { const off = r() * 30; for (let y = b * 16; y < b * 16 + 16; y++) for (let xx = 0; xx < S; xx++) { const grain = Math.sin((xx + off) * 0.25 + fbm(xx / 12, y / 3) * 9) * 0.5 + 0.5, k = grain * 26 - 13 + (r() - 0.5) * 8 + (b % 2 ? -8 : 4); const edge = y % 16 === 15 ? -55 : y % 16 === 0 ? 14 : 0; set(xx, y, [170 + k + edge, 131 + k * 0.9 + edge, 78 + k * 0.6 + edge * 0.8]); } const sx = Math.floor(r() * 64); for (let y = b * 16; y < b * 16 + 15; y++) set(sx, y, [96, 70, 40]); } break;
      case 'log_oak': tile((xx, y) => { const n = fbm(xx / 3, y / 18, 4), groove = Math.abs(Math.sin(xx * 0.55 + n * 5)), k = groove * 40 - 20 + (r() - 0.5) * 10; return [104 + k, 78 + k * 0.85, 46 + k * 0.6]; }); break;
      case 'log_oak_top': tile((xx, y) => { const dd = Math.max(Math.abs(xx - 31.5), Math.abs(y - 31.5)) + fbm(xx / 6, y / 6) * 3; if (dd > 28) return [92 + (r() - 0.5) * 20, 68, 40]; const ring = Math.sin(dd * 1.1) * 0.5 + 0.5, k = ring * 28 + (r() - 0.5) * 8; return [168 + k, 132 + k, 82 + k * 0.6]; }); break;
      case 'stonebrick': for (let row = 0; row < 4; row++) { const off = row % 2 ? 16 : 0; for (let b = -1; b < 2; b++) bevelRect(b * 32 + off + 1, row * 16 + 1, 30, 14, [124, 124, 127], 46); } for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const row = Math.floor(y / 16), off = row % 2 ? 16 : 0; if (y % 16 === 0 || (xx + off) % 32 === 0) set(xx, y, [70, 70, 72]); } break;
      case 'brick': for (let row = 0; row < 8; row++) { const off = row % 2 ? 8 : 0; for (let b = -1; b < 5; b++) { const t = r(); bevelRect(b * 16 + off + 1, row * 8 + 1, 14, 6, [150 + t * 30, 70 + t * 14, 54 + t * 10], 34); } } for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const row = Math.floor(y / 8), off = row % 2 ? 8 : 0; if (y % 8 === 0 || (xx + off) % 16 === 0) { const k = (r() - 0.5) * 16; set(xx, y, [190 + k, 182 + k, 170 + k]); } } break;
      case 'glass': for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const e = Math.min(xx, y, 63 - xx, 63 - y); if (e < 2) set(xx, y, [215, 236, 245], 255); else if (Math.abs(xx - y - 10) < 2 && xx < 40) set(xx, y, [255, 255, 255], 120); else set(xx, y, [205, 232, 244], 28); } break;
      case 'coal_ore': mineral([128, 128, 130], '#2a2a2c', '#5a5a5e'); break;
      case 'iron_ore': mineral([128, 128, 130], '#d8a98a', '#f6dcc8'); break;
      case 'gold_ore': mineral([128, 128, 130], '#f2cd3c', '#fff4a8'); break;
      case 'diamond_ore': mineral([128, 128, 130], '#4fe0d6', '#d6fffb'); break;
      case 'gold_block': case 'iron_block': case 'diamond_block': {
        const base = { gold_block: [236, 190, 52], iron_block: [214, 214, 218], diamond_block: [86, 214, 206] }[name];
        tile((xx, y) => { const brushed = fbm(xx / 30, y / 1.5, 3), hl = Math.max(0, 1 - Math.hypot(xx - 18, y - 18) / 40) * 40, e = Math.min(xx, y, 63 - xx, 63 - y), border = e < 3 ? -40 : 0; const k = (brushed - 0.5) * 30 + hl + border; return [base[0] + k, base[1] + k, base[2] + k]; }); break;
      }
      case 'bookshelf': { const c2 = hdTex('planks_oak'); const cx = c2.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < d.length; i++) d[i] = cx[i]; const cols = ['#9e3a2c', '#2f5d9e', '#3e8a3a', '#c9a33a', '#6a3a8e', '#2a7d7d', '#8a5a2b']; for (const y0 of [4, 36]) { let xx = 3; while (xx < 61) { const w = 3 + Math.floor(r() * 4), col = H(cols[Math.floor(r() * cols.length)]), h = 20 + Math.floor(r() * 6); for (let a = xx; a < Math.min(61, xx + w); a++) for (let y = y0 + 25 - h; y < y0 + 25; y++) { const sh = a === xx ? 0.75 : a === xx + w - 1 ? 0.8 : 1; set(a, y, col.map(v => v * sh + (y === y0 + 25 - h ? 40 : 0))); } xx += w + (r() < 0.3 ? 1 : 0); } } break; }
      case 'obsidian': tile((xx, y) => { const n = fbm(xx / 8, y / 8, 5), k = (n - 0.5) * 30; const gl = fbm(xx / 3 + 20, y / 3) > 0.72 ? 40 : 0; return [22 + k + gl * 0.6, 12 + k * 0.6 + gl * 0.3, 36 + k * 1.2 + gl]; }); break;
      default: { const src = MC.tex.get(name); x.imageSmoothingEnabled = true; x.drawImage(src, 0, 0, S, S); return c; }
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  FX.HD_LIST = ['stone', 'cobblestone', 'dirt', 'sand', 'gravel', 'planks_oak', 'log_oak', 'log_oak_top', 'stonebrick', 'brick', 'glass', 'coal_ore', 'iron_ore', 'gold_ore', 'diamond_ore', 'gold_block', 'iron_block', 'diamond_block', 'bookshelf', 'obsidian'];
  const hdCache = {};
  FX.hd = name => hdCache[name] || (hdCache[name] = hdTex(name));
  FX.heightmap = function (name) {
    const src = FX.hd(name), S = 64, c = MC.canvas(S, S), x = c.getContext('2d'), sd = src.getContext('2d').getImageData(0, 0, S, S).data, im = x.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const l = (sd[i * 4] * 0.3 + sd[i * 4 + 1] * 0.59 + sd[i * 4 + 2] * 0.11); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = l; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return c;
  };

  // карта нормалей (RGB) из яркости — для «Яркой графики» (Vibrant Visuals): блоки выглядят объёмными
  FX.normalmap = function (name, k) {
    const src = FX.hd(name), S = 64, c = MC.canvas(S, S), x = c.getContext('2d'), sd = src.getContext('2d').getImageData(0, 0, S, S).data, im = x.createImageData(S, S), K = k || 2.2;
    const h = (px, py) => { const i = ((((py + S) % S) * S) + ((px + S) % S)) * 4; return (sd[i] * 0.3 + sd[i + 1] * 0.59 + sd[i + 2] * 0.11) / 255; };
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
      const dx = (h(xx + 1, y) - h(xx - 1, y)) * K, dy = (h(xx, y + 1) - h(xx, y - 1)) * K, l = Math.hypot(dx, dy, 1), i = (y * S + xx) * 4;
      im.data[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); im.data[i + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255); im.data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); im.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  };

  // ---------- анимированная вода (серая — Minecraft сам красит её в цвет воды) ----------
  FX.water = function (kind) {
    const S = 32, F = 32, c = MC.canvas(S, S * F), x = c.getContext('2d'), im = x.createImageData(S, S * F), d = im.data;
    const amp = kind === 'storm' ? 1.4 : kind === 'clear' ? 0.6 : 1, alpha = kind === 'clear' ? 120 : kind === 'storm' ? 205 : 175;
    const W = [[1, 2, 1], [2, -1, 2], [-3, 1, 3], [1, -3, 2], [4, 1, 5]];
    for (let f = 0; f < F; f++) for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
      let v = 0; W.forEach(([kx, ky, w], i) => { v += Math.sin(2 * Math.PI * (kx * xx + ky * y) / S + 2 * Math.PI * w * f / F + i) / (i + 1.5); });
      v = v * amp * 0.6;
      let l = 176 + v * 42; if (v > 0.9) l = 240; if (kind === 'storm' && v > 1.15) l = 255;
      const i = ((f * S + y) * S + xx) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, l)); d[i + 3] = alpha + (v > 0.9 ? 30 : 0);
    }
    x.putImageData(im, 0, 0); return c;
  };

  // ---------- золотое солнце ----------
  FX.sun = function () {
    const S = 64, c = MC.canvas(S, S), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,215,1)'); g.addColorStop(0.28, 'rgba(255,214,110,1)'); g.addColorStop(0.42, 'rgba(255,170,60,0.75)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.fillStyle = 'rgba(255,240,180,1)'; x.fillRect(22, 22, 20, 20); x.fillStyle = 'rgba(255,255,235,1)'; x.fillRect(25, 25, 14, 14);
    return c;
  };

  // ---------- «живые» блоки слизи и мёда ----------
  FX.blockGeo = { format_version: '1.12.0', 'minecraft:geometry': [{ description: { identifier: 'geometry.mchub_block', texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [{ origin: [-8, 0, -8], size: [16, 16, 16], uv: ['north', 'south', 'east', 'west', 'up', 'down'].reduce((o, k) => (o[k] = { uv: [0, 0], uv_size: [16, 16] }, o), {}) }] }] }] };
  FX.squishAnim = { format_version: '1.8.0', animations: {
    'animation.mchub.squish': { animation_length: 0.45, bones: { root: { scale: { '0.0': [1, 1, 1], '0.05': [1.32, 0.5, 1.32], '0.15': [0.85, 1.26, 0.85], '0.27': [1.08, 0.9, 1.08], '0.37': [0.97, 1.04, 0.97], '0.45': [1, 1, 1] } } } },
    'animation.mchub.press': { loop: true, animation_length: 2, bones: { root: { scale: { '0.0': [1.12, 0.78, 1.12], '1.0': [1.15, 0.74, 1.15], '2.0': [1.12, 0.78, 1.12] } } } }
  } };
  FX.blockTex = function (name) { const c = MC.canvas(16, 16); c.getContext('2d').drawImage(MC.tex.get(name), 0, 0); return c; };

  // ---------- цвет воды по биомам ----------
  FX.BIOMES = ['default', 'ocean', 'deep_ocean', 'warm_ocean', 'deep_warm_ocean', 'lukewarm_ocean', 'deep_lukewarm_ocean', 'cold_ocean', 'deep_cold_ocean', 'frozen_ocean', 'deep_frozen_ocean', 'river', 'frozen_river', 'swampland', 'swampland_mutated', 'mangrove_swamp', 'beach', 'cold_beach', 'stone_beach', 'plains', 'sunflower_plains', 'forest', 'flower_forest', 'birch_forest', 'roofed_forest', 'taiga', 'cold_taiga', 'mega_taiga', 'jungle', 'bamboo_jungle', 'savanna', 'desert', 'mesa', 'extreme_hills', 'ice_plains', 'mushroom_island', 'cherry_grove', 'meadow', 'grove', 'snowy_slopes', 'jagged_peaks', 'frozen_peaks', 'stony_peaks', 'lush_caves', 'dripstone_caves'];
  FX.water_biomes = function (o) { const b = {}; for (const k of FX.BIOMES) b[k] = { water_surface_color: o.color, water_surface_transparency: o.transparency, water_fog_color: o.fog, water_fog_distance: o.distance }; return b; };
  FX.fog = (id, color, start, end, fixed) => ({ format_version: '1.16.100', 'minecraft:fog_settings': { description: { identifier: id }, distance: { air: { fog_start: start, fog_end: end, fog_color: color, render_distance_type: fixed ? 'fixed' : 'render' }, weather: { fog_start: start * 0.8, fog_end: end * 0.8, fog_color: color, render_distance_type: fixed ? 'fixed' : 'render' } } } });
})();
