'use strict';
// Проработанные скины, часть 1 — «кисти»: палитры-переходы (тёплый свет, холодная тень), свет сверху и тень снизу на каждой
// грани, материалы (ткань, вязка, джинса, мех, кожа, металл, золото, кристалл, слизь, камень, снег, огонь, радуга, космос…),
// лица, причёски, шапки и одежда. Из них в skinlib2.js собираются «породы» персонажей и ~1000 скинов каталога.
// Скин рисуется только тогда, когда его показывают (app.skinOf кеширует картинку).
(function () {
  const SK = MC.skins, L = MC.skinlib = {};
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- цвета ----------
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    if (!s) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  L.rgb2hsl = rgb2hsl; L.hsl2rgb = hsl2rgb;
  const toRGB = c => Array.isArray(c) ? c : MC.hex(c);
  const toHex = c => MC.toHex(c[0], c[1], c[2]);
  L.toRGB = toRGB; L.toHex = toHex;
  const RC = new Map(), DL = [0.38, 0.22, 0.1, 0, -0.14, -0.28, -0.46];
  // 7 тонов: 0 — блик, 3 — сам цвет, 6 — самая глубокая тень. Свет чуть тёплый, тень чуть синяя — как у художников.
  L.ramp = function (col) {
    const key = Array.isArray(col) ? col.join(',') : col; let r = RC.get(key); if (r) return r;
    const c = toRGB(col), [h, s, l] = rgb2hsl(c[0], c[1], c[2]);
    r = DL.map(d => {
      if (!d) return c;
      const warm = d > 0, ad = Math.abs(d), dh = (((warm ? 52 : 232) - h + 540) % 360) - 180;
      const h2 = h + dh * ad * 0.3, s2 = clamp(warm ? s * (1 - ad * 0.3) : s * (1 + ad * 0.2), 0, 1);
      const l2 = clamp(warm ? l + (1 - l) * d * 1.05 : l * (1 + d * 1.08), 0, 1);
      return hsl2rgb(h2, s2, l2);
    });
    if (RC.size > 4000) RC.clear();
    RC.set(key, r); return r;
  };
  L.mix = (a, b, t) => { a = toRGB(a); b = toRGB(b); return [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)); };
  L.hsv = (h, s, v) => toHex(MC.hsv2rgb((((h % 1) + 1) % 1), s, v));
  L.dk = (c, k) => L.mix(c, [18, 16, 46], clamp(k, 0, 1));
  L.lt = (c, k) => L.mix(c, [255, 250, 225], clamp(k, 0, 1));
  L.hue = function (c, dh, ds, dl) { const [r, g, b] = toRGB(c), [h, s, l] = rgb2hsl(r, g, b); return toHex(hsl2rgb(h + (dh || 0), clamp(s + (ds || 0), 0, 1), clamp(l + (dl || 0), 0, 1))); };

  // детерминированный шум: одинаковый скин при каждом рисовании
  const nz = (seed, a, b, c) => { let h = (seed ^ Math.imul(a + 7, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 3, 1274126177)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  L.nz = nz;

  const SIDES = ['front', 'right', 'back', 'left'], ALL = ['top', 'bottom', 'front', 'back', 'right', 'left'];
  const BASE_OF = { hat: 'head', jacket: 'body', rsleeve: 'rarm', lsleeve: 'larm', rpants: 'rleg', lpants: 'lleg' };
  const INNER = { rarm: 'left', larm: 'right', rleg: 'left', lleg: 'right' };
  const GY = { head: 0, body: 8, rarm: 8, larm: 8, rleg: 20, lleg: 20 };
  const FC = { top: 0, bottom: 1, front: 2, back: 3, right: 4, left: 5 };
  const PC = { head: 1, body: 2, rarm: 3, larm: 4, rleg: 5, lleg: 6, hat: 7, jacket: 8, rsleeve: 9, lsleeve: 10, rpants: 11, lpants: 12 };
  L.SIDES = SIDES; L.ALL = ALL; L.BASE_OF = BASE_OF;
  const base = p => BASE_OF[p] || p;

  // свет и тень по месту на фигуре: сверху светлее, снизу и с внутренней стороны рук/ног темнее, по краям тела — объём
  function shadeT(part, face, x, y, w, h) {
    const b = base(part);
    if (face === 'top') return -1;
    if (face === 'bottom') return 2;
    let t = 0;
    if (b === 'head') { if (face === 'back') t = 1; else if (face !== 'front') t = y === 0 ? 0 : 1; if (face !== 'front' && y >= h - 1) t++; return t; }
    if (face === 'back') t = 1; else if (face === 'right' || face === 'left') t = INNER[b] === face ? 2 : 1;
    if (y === 0 && b !== 'rleg' && b !== 'lleg') t--;
    if (y >= h - 2) t++;
    if (face === 'front' || face === 'back') {
      if (b === 'body') { if (y > 0 && (x === 0 || x === w - 1)) t++; }
      else if (INNER[b]) { const inner = (face === 'front') === (b[0] === 'r') ? w - 1 : 0; if (x === inner) t++; }
    }
    return t;
  }
  L.shadeT = shadeT;

  const FIRE = ['#6a1006', '#b8240a', '#e8500f', '#ff8a1c', '#ffc23a', '#fff1a8'];
  function matCol(P, m, part, face, x, y, w, h) {
    let t = 3 + (m.flat ? 0 : shadeT(part, face, x, y, w, h)) + (m.dt || 0);
    const s = P.seed + (m.salt || 0), f = FC[face], pc = PC[part] || 0, q = nz(s, x + f * 17 + pc * 131, y, 1);
    const gy = (GY[base(part)] || 0) + y;
    let R = m.r;
    switch (m.k) {
      case 'cloth': if (q < 0.035) t++; else if (q > 0.978) t--; break;
      case 'suit': if (q < 0.012) t++; break;
      case 'knit': if (y % 2 === 1 && x % 2 === 0) t++; if (q < 0.03) t++; break;
      case 'denim': if ((x + y) % 4 === 0) t++; if (q > 0.965) t--; break;
      case 'fur': { const cj = nz(s, x + f * 9 + pc * 37, 3, 2); if (cj < 0.18) t++; else if (cj > 0.9) t--; if (cj > 0.5 && (y + Math.floor(cj * 7)) % 5 === 0) t++; if (q < 0.02) t--; break; }
      case 'skin': if (q < 0.025) t++; break;
      case 'leather': if (face !== 'top' && face !== 'bottom' && x === 1) t--; if (q < 0.05) t++; break;
      case 'metal': case 'gold': {
        if (face !== 'top' && face !== 'bottom') { if (x === 1) t -= 2; else if (x === w - 2 && w > 3) t++; if (h >= 8 && y % 4 === 3 && b0(part) !== 'head') t++; }
        if (q < (m.k === 'gold' ? 0.05 : 0.025)) t = 0; break;
      }
      case 'crystal': { const k = (x * 2 + y + f) % 5; if (k === 0) t -= 2; else if (k === 3) t++; if (q < 0.04) t = 0; break; }
      case 'slime': { if (x === 0 || y === 0 || x === w - 1 || y === h - 1) t++; const b2 = nz(s, (x >> 1) + f * 5 + pc * 7, y >> 1, 4); if (b2 < 0.22) t--; if (q < 0.022) t = 1; break; }
      case 'stone': { const b2 = nz(s, (x >> 1) + f * 5 + pc * 3, y >> 1, 5); if (b2 < 0.3) t++; else if (b2 > 0.78) t--; if (q < 0.04) t += 2; break; }
      case 'wood': if (y % 3 === 0 && nz(s, (x >> 2) + pc, y + f, 6) < 0.7) t++; break;
      case 'scales': if ((x + (y % 2) * 2) % 4 === 3) t++; else if (y % 2 === 0 && q < 0.3) t--; break;
      case 'snow': if (q < 0.14) t++; else if (q > 0.965) t = 0; break;
      case 'plaid': { const a = x % 4 === 0, b2 = y % 4 === 0; if ((a || b2) && m.r2) R = m.r2; if (a && b2) t++; break; }
      case 'stripes': if (m.r2 && Math.floor(gy / (m.w || 2)) % 2 === 1) R = m.r2; if (q < 0.03) t++; break;
      case 'vstripes': if (m.r2 && Math.floor(x / (m.w || 1)) % 2 === 1) R = m.r2; break;
      case 'dots': if (m.r2 && y % 3 === 1 && (x + (Math.floor(y / 3) % 2) * 2) % 4 === 1) R = m.r2; break;
      case 'camo': { const b2 = nz(s, (x >> 1) + f * 3 + pc * 11, gy >> 1, 7); R = b2 < 0.36 ? m.r : b2 < 0.7 ? (m.r2 || m.r) : (m.r3 || m.r); break; }
      case 'grad': if (m.r2) { const k = clamp((gy - (m.y0 || 0)) / ((m.y1 || 31) - (m.y0 || 0)), 0, 1); R = L.ramp(toHex(L.mix(m.r[3], m.r2[3], Math.round(k * 8) / 8))); } break;
      case 'rainbow': { const hu = Math.round(((gy + x * 0.5) / 30 + (m.h0 || 0)) * 12) / 12; R = L.ramp(L.hsv(hu, 0.72, 0.96)); break; }
      case 'fire': { const v = clamp((h - 1 - y) / Math.max(1, h - 1) * 0.62 + nz(s, x + f * 7 + pc * 5, y, 8) * 0.5 - 0.06, 0, 0.999); const C = m.cols || FIRE; return toRGB(C[Math.floor(v * C.length)]); }
      case 'lava': { const cr = nz(s, x + f * 7 + pc * 13, y, 9); if (cr < 0.16) return toRGB(cr < 0.06 ? '#ffd23a' : '#ff6a12'); break; }
      case 'galaxy': if (q < 0.05) return toRGB(q < 0.02 ? '#ffffff' : '#c8b8ff'); { const b2 = nz(s, (x >> 1) + f + pc * 5, gy >> 1, 10); if (b2 < 0.25 && m.r2) R = m.r2; } break;
      case 'glow': return m.r[clamp(3 + (m.dt || 0), 0, 6)];
      case 'bark': if (x % 2 === 0 && nz(s, x + pc * 9, y >> 1, 11) < 0.6) t++; if (q < 0.04) t += 2; break;
      case 'leaf': { const b2 = nz(s, x + f * 3 + pc * 7, y, 12); if (b2 < 0.3) t++; else if (b2 > 0.8) t -= 2; break; }
      default: break;
    }
    return R[clamp(t, 0, 6)];
  }
  const b0 = base;
  L.matCol = matCol;

  // материал: L.m('cloth', '#3a7bd5', { c2, c3, dt, w, flat })
  L.m = function (k, c, o) {
    const m = Object.assign({ k, c }, o || {}); m.r = L.ramp(c);
    if (m.c2) m.r2 = L.ramp(m.c2); if (m.c3) m.r3 = L.ramp(m.c3);
    return m;
  };

  // ---------- холст скина ----------
  class Pix {
    constructor(seed) { this.seed = typeof seed === 'number' ? seed >>> 0 : MC.hash(String(seed || 'skin')); this.d = new Uint8ClampedArray(64 * 64 * 4); this.r = MC.rng(this.seed); }
    size(part, face) { const R = SK.rect(part, face); return [R[2], R[3]]; }
    idx(part, face, x, y) { const R = SK.rect(part, face); if (x < 0 || y < 0 || x >= R[2] || y >= R[3]) return -1; return ((R[1] + y) * 64 + R[0] + x) * 4; }
    put(part, face, x, y, c, a) {
      const i = this.idx(part, face, x, y); if (i < 0) return this;
      if (c == null) { this.d[i + 3] = 0; return this; }
      c = toRGB(c); this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a == null ? 255 : a; return this;
    }
    get(part, face, x, y) { const i = this.idx(part, face, x, y); return i < 0 || !this.d[i + 3] ? null : [this.d[i], this.d[i + 1], this.d[i + 2]]; }
    // покрасить материалом. faces: 'all' | 'sides' | [..]; y0..y1 — только эти ряды боковых граней (верх/низ — если ряды касаются края)
    paint(part, m, faces, y0, y1, keep) {
      if (typeof m === 'string') m = L.m('cloth', m);
      const list = !faces || faces === 'all' ? ALL : faces === 'sides' ? SIDES : faces, H = SK.PARTS[part].h;
      const a0 = y0 || 0, a1 = y1 == null ? H - 1 : y1;
      for (const f of list) {
        const [w, h] = this.size(part, f), tb = f === 'top' || f === 'bottom';
        if (tb && (f === 'top' ? a0 > 0 : a1 < H - 1)) continue;
        const ya = tb ? 0 : a0, yb = tb ? h - 1 : Math.min(h - 1, a1);
        for (let y = ya; y <= yb; y++) for (let x = 0; x < w; x++) { if (keep && keep(x, y, f, w, h) === false) continue; this.put(part, f, x, y, matCol(this, m, part, f, x, y, w, h)); }
      }
      return this;
    }
    // рисунок буквами: '.' или ' ' — пропустить, '_' — сделать прозрачным
    tpl(part, face, rows, pal, ox, oy, mirror) {
      ox = ox || 0; oy = oy || 0;
      for (let y = 0; y < rows.length; y++) {
        const row = rows[y];
        for (let i = 0; i < row.length; i++) {
          const ch = row[i]; if (ch === '.' || ch === ' ') continue;
          const x = ox + (mirror ? row.length - 1 - i : i), yy = oy + y;
          if (ch === '_') { this.put(part, face, x, yy, null); continue; }
          let c = pal[ch]; if (c == null) continue; if (typeof c === 'function') c = c(x, yy); if (c == null) continue;
          this.put(part, face, x, yy, c);
        }
      }
      return this;
    }
    each(part, face, fn) { const [w, h] = this.size(part, face); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y, w, h); if (c !== undefined) this.put(part, face, x, y, c); } return this; }
    // сдвинуть тон уже нарисованного пикселя (+ темнее, − светлее)
    tone(part, face, x, y, dt) { const c = this.get(part, face, x, y); if (!c) return this; return this.put(part, face, x, y, dt > 0 ? L.dk(c, dt * 0.16) : L.lt(c, -dt * 0.2)); }
    // кольцо вокруг руки/ноги/тела на ряду y
    ring(part, y, c, faces) { for (const f of faces || SIDES) { const [w] = this.size(part, f); for (let x = 0; x < w; x++) this.put(part, f, x, y, typeof c === 'function' ? c(x, f, w) : c); } return this; }
    clear(part, faces) { for (const f of faces || ALL) { const [w, h] = this.size(part, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.put(part, f, x, y, null); } return this; }
    done(canvas) { const c = canvas || MC.canvas(64, 64), x = c.getContext('2d'), im = x.createImageData(64, 64); im.data.set(this.d); x.putImageData(im, 0, 0); c._ver = (c._ver || 0) + 1; return c; }
  }
  L.Pix = Pix;

  // ---------- маленькие картинки 5×5 / 3×5 ----------
  const ICON = {
    heart: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'], star: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.X.X.'],
    bolt: ['..XX.', '.XX..', 'XXXX.', '..XX.', '.XX..'], diamond: ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'],
    skull: ['.XXX.', 'X.X.X', 'XXXXX', '.X.X.', '.....'], fire: ['..X..', '.XX..', '.XXX.', 'XXXXX', '.XXX.'],
    gear: ['.X.X.', 'XXXXX', 'XX.XX', 'XXXXX', '.X.X.'], paw: ['X.X.X', '.....', '.XXX.', 'XXXXX', '.XXX.'],
    smile: ['XXXXX', 'X.X.X', 'XXXXX', 'X...X', '.XXX.'], note: ['..XXX', '..X.X', '..X..', 'XXX..', 'XXX..'],
    crown: ['X.X.X', 'XXXXX', 'XXXXX', '.....', '.....'], x: ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
    snow: ['X.X.X', '.XXX.', 'XX.XX', '.XXX.', 'X.X.X'], leaf: ['..XXX', '.XXXX', 'XXXX.', 'XXX..', 'X....'],
    wave: ['.....', '.XX..', 'X..XX', '.....', 'XXXXX'], moon: ['.XXX.', 'XX...', 'XX...', 'XX...', '.XXX.'],
    tree: ['..X..', '.XXX.', '..X..', '.XXX.', 'XXXXX'], plus: ['..X..', '..X..', 'XXXXX', '..X..', '..X..'],
    drop: ['..X..', '.XXX.', '.XXX.', 'XXXXX', '.XXX.'], eye: ['.....', '.XXX.', 'XX.XX', '.XXX.', '.....'],
    shield: ['XXXXX', 'X.X.X', 'XXXXX', '.XXX.', '..X..'], sun: ['X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X'],
    flower: ['.X.X.', 'XX.XX', '..X..', 'XX.XX', '.X.X.'], gift: ['.X.X.', 'XXXXX', 'X.X.X', 'XXXXX', 'X.X.X'],
    rocket: ['..X..', '.XXX.', '.XXX.', '.XXX.', 'X.X.X'], ball: ['.XXX.', 'X.X.X', 'XXXXX', 'X.X.X', '.XXX.'],
    cross: ['.XXX.', '.XXX.', 'XXXXX', '.XXX.', '.XXX.'], spider: ['X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X'],
    claw: ['X.X.X', 'X.X.X', 'X.X.X', '.....', '.....'], bat: ['X...X', 'XX.XX', 'XXXXX', '.X.X.', '.....']
  };
  L.ICON = ICON;
  const DIG = ['XXX X.X X.X X.X XXX', '.X. XX. .X. .X. XXX', 'XXX ..X XXX X.. XXX', 'XXX ..X .XX ..X XXX', 'X.X X.X XXX ..X ..X', 'XXX X.. XXX ..X XXX', 'XXX X.. XXX X.X XXX', 'XXX ..X .X. .X. .X.', 'XXX X.X XXX X.X XXX', 'XXX X.X XXX ..X XXX'].map(s => s.split(' '));
  L.icon = function (P, part, face, name, c, ox, oy, c2) {
    const g = ICON[name]; if (!g) return P;
    const R = L.ramp(c);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (g[y][x] === 'X') P.put(part, face, ox + x, oy + y, y < 2 ? R[2] : y > 3 ? R[4] : R[3]);
    return P;
  };
  L.digits = function (P, part, face, n, c, ox, oy) {
    const s = String(n); let x = ox;
    for (const ch of s) { const g = DIG[+ch]; if (!g) continue; for (let y = 0; y < 5; y++) for (let i = 0; i < 3; i++) if (g[y][i] === 'X') P.put(part, face, x + i, oy + y, c); x += 4; }
    return P;
  };

  // ---------- лицо ----------
  // глаза на ряду row (обычно 4). Виды: normal, big, cute, lash, sleepy, happy, wink, glow, dot, wide, angry, sad, robot, cyclops, star, heart, x, none, blank, spiral
  L.eyes = function (P, kind, iris, o) {
    o = o || {}; const y = o.row == null ? 4 : o.row, part = o.part || 'head', F = 'front';
    const W = o.white || '#f4f6fb', R = L.ramp(iris || '#3a6ad0'), D = o.pupil || R[6], I = R[3], H = R[1];
    const pt = (x, yy, c) => P.put(part, F, x, yy, c);
    const skin = o.skin ? L.ramp(o.skin) : null;
    switch (kind || 'normal') {
      case 'none': break;
      case 'big': pt(1, y - 1, W); pt(2, y - 1, D); pt(1, y, I); pt(2, y, D); pt(6, y - 1, W); pt(5, y - 1, D); pt(6, y, I); pt(5, y, D); break;
      case 'cute': pt(1, y - 1, D); pt(2, y - 1, D); pt(1, y, W); pt(2, y, I); pt(5, y - 1, D); pt(6, y - 1, D); pt(5, y, I); pt(6, y, W); break;
      case 'lash': { const LS = o.lash || '#2a1a1a'; pt(1, y - 1, LS); pt(2, y - 1, R[5]); pt(1, y, W); pt(2, y, I); pt(6, y - 1, LS); pt(5, y - 1, R[5]); pt(6, y, W); pt(5, y, I); break; }
      case 'sleepy': { const lid = skin ? skin[4] : '#8a5a40'; pt(1, y, lid); pt(2, y, R[5]); pt(5, y, R[5]); pt(6, y, lid); break; }
      case 'happy': { const c = o.lineColor || '#2a1a14'; pt(1, y, c); pt(2, y - 1, c); pt(5, y - 1, c); pt(6, y, c); break; }
      case 'wink': pt(1, y, W); pt(2, y, I); pt(5, y, o.lineColor || '#2a1a14'); pt(6, y, o.lineColor || '#2a1a14'); break;
      case 'glow': pt(1, y, R[1]); pt(2, y, R[0]); pt(5, y, R[0]); pt(6, y, R[1]); break;
      case 'glow2': pt(1, y, R[2]); pt(2, y, R[0]); pt(5, y, R[0]); pt(6, y, R[2]); pt(1, y - 1, R[4]); pt(2, y - 1, R[3]); pt(5, y - 1, R[3]); pt(6, y - 1, R[4]); break;
      case 'dot': pt(2, y, D); pt(5, y, D); if (o.shine) { pt(2, y - 1, R[1]); pt(5, y - 1, R[1]); } break;
      case 'dot2': pt(1, y, D); pt(2, y, D); pt(5, y, D); pt(6, y, D); pt(1, y - 1, D); pt(2, y - 1, W); pt(5, y - 1, W); pt(6, y - 1, D); break;
      case 'wide': pt(1, y - 1, W); pt(2, y - 1, W); pt(1, y, W); pt(2, y, D); pt(5, y - 1, W); pt(6, y - 1, W); pt(5, y, D); pt(6, y, W); break;
      case 'angry': pt(1, y, W); pt(2, y, I); pt(5, y, I); pt(6, y, W); pt(1, y - 1, o.brow || '#2a1a14'); pt(2, y - 1, o.brow || '#2a1a14'); pt(5, y - 1, o.brow || '#2a1a14'); pt(6, y - 1, o.brow || '#2a1a14'); pt(2, y - 2, null); break;
      case 'sad': pt(1, y, W); pt(2, y, I); pt(5, y, I); pt(6, y, W); break;
      case 'robot': for (let x = 1; x < 7; x++) pt(x, y, x === 1 || x === 6 ? R[4] : (x === 2 || x === 5) ? R[0] : R[2]); break;
      case 'visor': for (let x = 0; x < 8; x++) { pt(x, y, x === 0 || x === 7 ? R[5] : R[3]); pt(x, y - 1, x === 0 || x === 7 ? R[6] : x < 3 ? R[1] : R[4]); } break;
      case 'cyclops': pt(3, y - 1, W); pt(4, y - 1, W); pt(3, y, D); pt(4, y, I); pt(2, y, W); pt(5, y, W); break;
      case 'star': pt(1, y, H); pt(2, y, R[0]); pt(5, y, R[0]); pt(6, y, H); pt(2, y - 1, H); pt(5, y - 1, H); break;
      case 'heart': pt(1, y - 1, R[2]); pt(2, y - 1, R[2]); pt(1, y, R[3]); pt(2, y, R[4]); pt(5, y - 1, R[2]); pt(6, y - 1, R[2]); pt(5, y, R[4]); pt(6, y, R[3]); break;
      case 'x': pt(1, y - 1, D); pt(2, y, D); pt(2, y - 1, null); pt(5, y, D); pt(6, y - 1, D); break;
      case 'blank': pt(1, y, W); pt(2, y, W); pt(5, y, W); pt(6, y, W); break;
      case 'spiral': pt(1, y - 1, D); pt(2, y - 1, W); pt(1, y, W); pt(2, y, D); pt(5, y - 1, W); pt(6, y - 1, D); pt(5, y, D); pt(6, y, W); break;
      default: pt(1, y, W); pt(2, y, I); pt(5, y, I); pt(6, y, W); if (o.shine !== false && I) { pt(2, y - 1, null); }
    }
    return P;
  };
  // брови/ресницы над глазами
  L.brows = function (P, c, kind, row) {
    const y = row == null ? 3 : row; if (!c || kind === 'none') return P;
    if (kind === 'angry') { P.put('head', 'front', 2, y, c); P.put('head', 'front', 5, y, c); P.put('head', 'front', 1, y - 1, c); P.put('head', 'front', 6, y - 1, c); }
    else if (kind === 'sad') { P.put('head', 'front', 1, y, c); P.put('head', 'front', 6, y, c); P.put('head', 'front', 2, y - 1, c); P.put('head', 'front', 5, y - 1, c); }
    else if (kind === 'thin') { P.put('head', 'front', 2, y, c); P.put('head', 'front', 5, y, c); }
    else for (const x of [1, 2, 5, 6]) P.put('head', 'front', x, y, c);
    return P;
  };
  // рот на ряду 6. Виды: smile, grin, open, small, frown, fangs, tongue, o, cat, lips, beardless, teeth, smirk, zip, stitch, none
  L.mouth = function (P, kind, o) {
    o = o || {}; const y = o.row == null ? 6 : o.row, sk = L.ramp(o.skin || '#e8b892'), D = o.dark || L.mix(sk[5], [92, 36, 40], 0.42), pt = (x, yy, c) => P.put('head', 'front', x, yy, c);
    switch (kind || 'smile') {
      case 'none': break;
      case 'smile': pt(3, y, D); pt(4, y, D); pt(2, y - 1, L.mix(sk[3], sk[4], 0.4)); pt(5, y - 1, L.mix(sk[3], sk[4], 0.4)); break;
      case 'grin': pt(2, y, D); pt(3, y, '#f6f2ea'); pt(4, y, '#f6f2ea'); pt(5, y, D); pt(3, y + 1, sk[5]); pt(4, y + 1, sk[5]); break;
      case 'open': pt(3, y, '#3a0c10'); pt(4, y, '#3a0c10'); pt(3, y + 1, '#c4405a'); pt(4, y + 1, '#a83048'); pt(2, y, sk[5]); pt(5, y, sk[5]); break;
      case 'small': pt(3, y, o.lip || sk[5]); pt(4, y, o.lip || sk[5]); break;
      case 'lips': pt(3, y, L.mix(o.lip || '#d0546a', sk[3], 0.25)); pt(4, y, L.mix(L.dk(o.lip || '#d0546a', 0.12), sk[3], 0.25)); break;
      case 'frown': pt(3, y, D); pt(4, y, D); pt(2, y + 1, sk[5]); pt(5, y + 1, sk[5]); break;
      case 'fangs': for (let x = 2; x < 6; x++) pt(x, y, D); pt(2, y + 1, '#f6f2ea'); pt(5, y + 1, '#f6f2ea'); break;
      case 'tongue': pt(2, y, sk[4]); pt(3, y, D); pt(4, y, D); pt(5, y, sk[4]); pt(4, y + 1, '#e0607a'); break;
      case 'o': pt(3, y, D); pt(4, y, D); pt(3, y + 1, D); pt(4, y + 1, '#5a1a22'); break;
      case 'cat': pt(2, y, D); pt(3, y + 1, D); pt(4, y + 1, D); pt(5, y, D); pt(3, y, sk[4]); pt(4, y, sk[4]); break;
      case 'teeth': for (let x = 1; x < 7; x++) pt(x, y, x % 2 ? '#f0ece0' : '#1a1210'); for (let x = 1; x < 7; x++) pt(x, y + 1, x % 2 ? '#1a1210' : '#d8d2c4'); break;
      case 'smirk': pt(3, y, D); pt(4, y, D); pt(5, y - 1, sk[5]); break;
      case 'zip': for (let x = 1; x < 7; x++) pt(x, y, x % 2 ? '#c8c8d0' : '#5a5a66'); break;
      case 'stitch': for (let x = 1; x < 7; x++) { pt(x, y, '#2a1a1a'); if (x % 2) pt(x, y - 1, '#2a1a1a'); } break;
      case 'wide': for (let x = 1; x < 7; x++) pt(x, y, D); for (let x = 2; x < 6; x++) pt(x, y + 1, x === 3 || x === 4 ? '#c4405a' : '#3a0c10'); break;
      default: pt(3, y, D); pt(4, y, D);
    }
    return P;
  };
  L.nose = function (P, skin, kind) {
    const sk = L.ramp(skin);
    if (kind === 'none') return P;
    if (kind === 'big') { P.put('head', 'front', 3, 4, sk[4]); P.put('head', 'front', 4, 4, sk[4]); P.put('head', 'front', 3, 5, sk[5]); P.put('head', 'front', 4, 5, sk[5]); P.put('head', 'front', 3, 6, sk[5]); P.put('head', 'front', 4, 6, sk[6]); return P; }
    if (kind === 'pig') { P.put('head', 'front', 2, 5, sk[2]); P.put('head', 'front', 3, 5, sk[5]); P.put('head', 'front', 4, 5, sk[5]); P.put('head', 'front', 5, 5, sk[2]); P.put('head', 'front', 2, 6, sk[3]); P.put('head', 'front', 3, 6, sk[2]); P.put('head', 'front', 4, 6, sk[2]); P.put('head', 'front', 5, 6, sk[3]); return P; }
    P.put('head', 'front', 3, 5, L.mix(sk[3], sk[4], 0.55)); P.put('head', 'front', 4, 5, L.mix(sk[3], sk[4], 0.8));
    return P;
  };
  L.blush = (P, c) => { P.put('head', 'front', 1, 5, L.mix(c, P.get('head', 'front', 1, 5) || c, 0.45)); P.put('head', 'front', 6, 5, L.mix(c, P.get('head', 'front', 6, 5) || c, 0.45)); return P; };
  L.freckles = (P, skin) => { const d = L.ramp(skin)[5]; for (const [x, y] of [[1, 5], [2, 6], [5, 6], [6, 5]]) P.put('head', 'front', x, y, d); return P; };

  // ---------- волосы ----------
  // depth — сколько рядов волос спереди над каждым столбиком (0..7)
  const FRONT = {
    short: [2, 2, 3, 2, 2, 2, 3, 2], buzz: [1, 1, 1, 1, 1, 1, 1, 1], side: [3, 2, 2, 2, 2, 3, 3, 4], fringe: [3, 3, 3, 3, 3, 3, 3, 3],
    emo: [5, 5, 4, 4, 3, 2, 2, 2], spiky: [2, 3, 2, 3, 2, 3, 2, 3], long: [8, 2, 2, 2, 2, 2, 2, 8], bob: [7, 3, 3, 3, 3, 3, 3, 7],
    ponytail: [2, 2, 2, 2, 2, 2, 2, 2], bun: [2, 2, 2, 2, 2, 2, 2, 2], pigtails: [6, 3, 2, 2, 2, 2, 3, 6], curly: [3, 2, 3, 2, 3, 2, 3, 2],
    afro: [3, 2, 2, 2, 2, 2, 2, 3], mohawk: [1, 0, 0, 2, 2, 0, 0, 1], wavy: [8, 3, 2, 2, 3, 2, 3, 8], parted: [3, 3, 2, 1, 1, 2, 3, 3], bald: [0, 0, 0, 0, 0, 0, 0, 0]
  };
  L.HAIRS = Object.keys(FRONT).filter(k => k !== 'bald');
  L.hair = function (P, style, col, o) {
    o = o || {}; style = style || 'short'; if (style === 'bald') return P;
    const R = L.ramp(col), dep = FRONT[style] || FRONT.short;
    const longS = /long|wavy|bob|pigtails/.test(style), sideRows = longS ? (style === 'bob' ? 7 : 8) : style === 'buzz' ? 1 : style === 'mohawk' ? 0 : 3;
    const backRows = longS || /ponytail|bun|afro/.test(style) ? 8 : style === 'buzz' ? 2 : style === 'mohawk' ? 1 : 6;
    const hc = (face, x, y, last) => {
      const n = nz(P.seed, x + FC[face] * 11, y >> 1, 21); let t = face === 'top' ? 2 : 3;
      if ((x + Math.floor(n * 3)) % 3 === 0) t++;
      if (last) t++;
      if (face === 'top' && ((x * 3 + y) % 7 === 0)) t--;
      if ((face === 'front' || face === 'right' || face === 'left') && y === 0 && (x + y) % 3 === 1) t -= 2;
      if (o.streak && (x === 2 || x === 3) && face !== 'back') return toRGB(o.streak);
      return R[clamp(t, 0, 6)];
    };
    if (style === 'mohawk') {
      P.paint('head', L.m('skin', L.hue(o.skin || '#e8b892', 0, -0.05, -0.04)), ['top']);
      for (let y = 0; y < 8; y++) for (const x of [3, 4]) { P.put('head', 'top', x, y, hc('top', x, y)); P.put('hat', 'top', x, y, hc('top', x + 1, y)); }
      for (const f of ['front', 'back']) for (const x of [3, 4]) { P.put('hat', f, x, 0, hc(f, x, 0)); P.put('head', f, x, 0, hc(f, x, 0)); P.put('head', f, x, 1, hc(f, x, 1, true)); }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (x !== 3 && x !== 4 && nz(P.seed, x, y, 22) < 0.35) P.put('head', 'top', x, y, R[5]);
      return P;
    }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) P.put('head', 'top', x, y, style === 'buzz' && nz(P.seed, x, y, 23) < 0.35 ? R[4] : hc('top', x, y));
    for (let x = 0; x < 8; x++) { const d = dep[x]; for (let y = 0; y < d; y++) P.put('head', 'front', x, y, hc('front', x, y, y === d - 1)); if (d < 5 && d > 0) P.tone('head', 'front', x, d, 1); }
    for (let y = 0; y < backRows; y++) for (let x = 0; x < 8; x++) { if (y === backRows - 1 && backRows < 8 && nz(P.seed, x, y, 24) < 0.4) continue; P.put('head', 'back', x, y, hc('back', x, y, y === backRows - 1)); }
    for (const f of ['right', 'left']) {
      const backX = f === 'right' ? [0, 1, 2] : [5, 6, 7], frontX = f === 'right' ? 7 : 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        let on = y < sideRows; if (!on && backRows >= 6 && y < backRows && backX.includes(x)) on = true;
        if (!on && style !== 'buzz' && x === frontX && y < sideRows + 2 && !longS) on = y < 5;
        if (on) P.put('head', f, x, y, hc(f, x, y, y === Math.max(sideRows, 3) - 1));
      }
    }
    // объём вторым слоем
    const hat = (f, x, y, c) => P.put('hat', f, x, y, c || hc(f, x, y));
    if (style === 'spiky') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 3 === 0) hat('top', x, y, R[(x + y) % 2 ? 2 : 3]); for (let x = 0; x < 8; x += 2) hat('front', x, 0, R[2]); for (const f of ['back', 'left', 'right']) for (let x = 1; x < 8; x += 2) hat(f, x, 0, R[4]); }
    if (style === 'curly' || style === 'afro') {
      const n = style === 'afro' ? 0.9 : 0.55;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (nz(P.seed, x, y, 25) < n) hat('top', x, y, R[nz(P.seed, x, y, 26) < 0.5 ? 2 : 4]);
      for (const f of ['back', 'left', 'right', 'front']) for (let y = 0; y < (style === 'afro' ? (f === 'front' ? 1 : 6) : 1); y++) for (let x = 0; x < 8; x++) if (nz(P.seed, x + FC[f] * 9, y, 27) < (style === 'afro' ? 0.85 : 0.6)) hat(f, x, y, R[nz(P.seed, x, y + 9, 28) < 0.5 ? 3 : 5]);
    }
    if (style === 'ponytail') { for (let y = 2; y < 8; y++) { hat('back', 3, y, R[y % 2 ? 3 : 4]); hat('back', 4, y, R[y % 2 ? 4 : 5]); } hat('back', 3, 1, o.tie || R[6]); hat('back', 4, 1, o.tie || R[6]); for (let y = 0; y < 4; y++) { P.put('jacket', 'back', 3, y, R[4]); P.put('jacket', 'back', 4, y, R[5]); } }
    if (style === 'bun') { for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) hat('top', x, y, R[(x + y) % 3 ? 3 : 2]); for (let y = 0; y < 3; y++) for (let x = 2; x < 6; x++) hat('back', x, y, R[y === 2 ? 5 : 4]); }
    if (style === 'pigtails') { for (const f of ['right', 'left']) { const xs = f === 'right' ? [1, 2] : [5, 6]; for (let y = 3; y < 8; y++) for (const x of xs) hat(f, x, y, R[y > 5 ? 4 : 3]); for (const x of xs) hat(f, x, 3, o.tie || '#e0406a'); } }
    if (style === 'long' || style === 'wavy') { for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) P.put('jacket', 'back', x, y, R[y === 4 ? 5 : (x + y) % 3 ? 4 : 3]); for (let y = 0; y < 3; y++) { P.put('jacket', 'right', 0, y, R[4]); P.put('jacket', 'left', 3, y, R[4]); } if (style === 'wavy') for (const f of ['right', 'left', 'back']) for (let y = 3; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 4 === 0) hat(f, x, y, R[2]); }
    if (style === 'bob') { for (const f of ['right', 'left']) for (let x = 0; x < 8; x++) hat(f, x, 6, R[4]); for (let x = 0; x < 8; x++) hat('back', x, 7, R[4]); }
    if (style === 'emo') for (let y = 0; y < 3; y++) for (let x = 0; x < 3 - y; x++) hat('front', x, y + 2, R[3 + (y > 1 ? 1 : 0)]);
    if (style === 'side' || style === 'parted' || style === 'short' || style === 'fringe') for (let x = 0; x < 8; x++) if (nz(P.seed, x, 1, 29) < 0.4) hat('top', x, 7, R[2]);
    return P;
  };

  // ---------- шапки и всё на голове (второй слой) ----------
  L.hat = function (P, kind, o) {
    o = o || {}; const c = o.c || '#d42a2a', R = L.ramp(c);
    const H = (f, x, y, col) => P.put('hat', f, x, y, col);
    const fillHat = (faces, y0, y1, m) => P.paint('hat', m || L.m('cloth', c), faces, y0, y1);
    switch (kind) {
      case 'santa': {
        P.paint('hat', L.m('cloth', c), ['top']); for (const f of SIDES) for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) H(f, x, y, matCol(P, L.m('cloth', c), 'hat', f, x, y, 8, 8));
        const fur = L.m('snow', o.fur || '#f6f6f8'); for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 2, matCol(P, fur, 'hat', f, x, 2, 8, 3));
        for (let y = 0; y < 8; y++) H('top', 0, y, R[4]);
        H('right', 2, 3, R[4]); H('right', 1, 3, R[5]); H('right', 1, 4, R[5]); H('right', 0, 5, '#ffffff'); H('right', 1, 5, '#e6e8f0'); H('right', 0, 6, '#d8dae6'); H('back', 7, 3, R[4]); H('back', 7, 4, R[5]);
        break;
      }
      case 'beanie': {
        const m = L.m('knit', c); for (const f of ['top']) P.paint('hat', m, [f]); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, y === 2 ? R[(x % 2) ? 4 : 5] : matCol(P, m, 'hat', f, x, y, 8, 8));
        if (o.c2) for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 1, L.ramp(o.c2)[x % 2 ? 3 : 4]);
        if (o.pom !== false) { const pr = L.ramp(o.pom || o.c2 || '#f4f4f4'); for (const [x, y, t] of [[3, 3, 2], [4, 3, 3], [3, 4, 3], [4, 4, 4]]) H('top', x, y, pr[t]); }
        break;
      }
      case 'cap': {
        P.paint('hat', L.m('cloth', c), ['top']); for (const f of SIDES) for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) H(f, x, y, matCol(P, L.m('cloth', c), 'hat', f, x, y, 8, 8));
        const br = L.ramp(o.c2 || c); for (let x = 0; x < 8; x++) H('front', x, 2, br[x === 0 || x === 7 ? 5 : 4]); H('top', 3, 3, R[1]);
        if (o.logo) L.icon(P, 'hat', 'front', o.logo, o.logoC || '#ffffff', 2, -3);
        if (o.back) for (let x = 2; x < 6; x++) H('back', x, 2, R[5]);
        break;
      }
      case 'crown': {
        const g = L.ramp(o.c || '#f5c542');
        for (const f of SIDES) for (let x = 0; x < 8; x++) { H(f, x, 1, g[x % 2 ? 3 : 2]); H(f, x, 2, g[4]); if (x % 3 === 0) H(f, x, 0, g[1]); }
        H('front', 3, 1, o.gem || '#e0244a'); H('front', 4, 1, L.dk(o.gem || '#e0244a', 0.3)); H('right', 4, 1, '#2a7bff'); H('left', 3, 1, '#2a7bff'); H('back', 3, 1, '#2ad17a');
        break;
      }
      case 'tiara': { const g = L.ramp(o.c || '#e8e8f0'); for (let x = 1; x < 7; x++) H('front', x, 1, g[x % 2 ? 2 : 3]); H('front', 3, 0, '#7ad0ff'); H('front', 4, 0, '#c8f0ff'); for (const f of ['right', 'left']) for (let x = 0; x < 8; x++) H(f, x, 1, g[4]); break; }
      case 'helmet_space': {
        const m = L.m('cloth', o.c || '#f2f3f6'); for (const f of ['top', 'back', 'right', 'left']) P.paint('hat', m, [f]);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const vis = x > 0 && x < 7 && y > 1 && y < 7; H('front', x, y, vis ? null : matCol(P, m, 'hat', 'front', x, y, 8, 8)); }
        const rim = L.ramp(o.rim || '#9aa3b4'); for (let x = 0; x < 8; x++) { H('front', x, 1, rim[x % 2 ? 4 : 3]); H('front', x, 7, rim[5]); } for (let y = 1; y < 8; y++) { H('front', 0, y, rim[4]); H('front', 7, y, rim[5]); }
        if (o.gold) { const gv = L.ramp('#e0a030'); for (let y = 2; y < 7; y++) for (let x = 1; x < 7; x++) H('front', x, y, gv[clamp(2 + (y - 2) + (x > 4 ? 1 : 0), 0, 6)]); }
        H('front', 1, 2, '#ffffff'); H('front', 2, 2, '#e8f4ff'); H('front', 1, 3, '#e8f4ff'); H('front', 6, 6, '#cfe6ff');
        for (const f of ['right', 'left']) { H(f, 3, 4, rim[2]); H(f, 4, 4, rim[2]); H(f, 3, 5, rim[4]); H(f, 4, 5, rim[4]); }
        H('top', 2, 2, '#ffffff'); if (o.light !== false) { H('top', 6, 6, '#ff4a3a'); }
        break;
      }
      case 'helmet_knight': {
        const m = L.m(o.mat || 'metal', o.c || '#b9c0c8'); P.paint('hat', m, ['top', 'back', 'right', 'left', 'front']);
        const mr = L.ramp(o.c || '#b9c0c8');
        for (let x = 1; x < 7; x++) H('front', x, 4, '#14141a'); H('front', 3, 4, mr[5]); H('front', 4, 4, mr[5]);
        for (let y = 5; y < 8; y++) for (const x of [2, 5]) H('front', x, y, '#1a1a20');
        for (let y = 0; y < 8; y++) { H('front', 3, y, y === 4 ? '#14141a' : mr[1]); }
        if (o.plume) { const pl = L.ramp(o.plume); for (let y = 0; y < 8; y++) { H('top', 3, y, pl[2 + (y % 2)]); H('top', 4, y, pl[3 + (y % 2)]); } H('back', 3, 0, pl[3]); H('back', 4, 0, pl[4]); }
        if (o.gold) for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 7, L.ramp('#f5c542')[x % 2 ? 2 : 4]);
        break;
      }
      case 'viking': { const mr = L.ramp(o.c || '#9aa0a8'); P.paint('hat', L.m('metal', o.c || '#9aa0a8'), ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, mr[y === 2 ? 5 : 3 - (x === 1 ? 2 : 0)]); for (let y = 0; y < 3; y++) H('front', 3, y + 2, mr[2]); for (const f of ['right', 'left']) { const hx = f === 'right' ? [3, 4] : [3, 4]; for (const x of hx) { H(f, x, 0, '#f0e6cc'); H(f, x, 1, '#e0d2b0'); } } H('top', 0, 3, '#f0e6cc'); H('top', 7, 3, '#f0e6cc'); H('top', 0, 4, '#e0d2b0'); H('top', 7, 4, '#e0d2b0'); break; }
      case 'wizard': { const m = L.m('cloth', c); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, matCol(P, m, 'hat', f, x, y, 8, 8)); for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 2, L.ramp(o.c2 || '#f5c542')[x % 2 ? 3 : 4]); H('front', 3, 0, '#ffe680'); H('front', 2, 1, '#ffe680'); H('front', 3, 1, '#ffffff'); H('front', 4, 1, '#ffe680'); H('left', 5, 0, '#ffe680'); H('right', 2, 1, '#ffe680'); for (let i = 0; i < 4; i++) H('top', 2 + i, 2 + i, R[1]); break; }
      case 'witch': { L.hat(P, 'wizard', Object.assign({}, o, { c: o.c || '#2a1e3a', c2: o.c2 || '#8a3ad8' })); H('front', 3, 0, null); H('front', 2, 1, null); H('front', 3, 1, L.ramp(o.c || '#2a1e3a')[3]); H('front', 4, 1, null); H('front', 3, 1, '#7ad83a'); break; }
      case 'tophat': { const m = L.m('cloth', o.c || '#1e1e24'); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, y === 1 ? L.ramp(o.c2 || '#c62828')[3] : matCol(P, m, 'hat', f, x, y, 8, 8)); H('top', 2, 2, L.ramp(o.c || '#1e1e24')[1]); break; }
      case 'cowboy': { const m = L.m('leather', o.c || '#8a5a2b'); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, y === 2 ? L.ramp(o.c || '#8a5a2b')[5] : y === 1 ? L.ramp(o.c2 || '#3a2414')[3] : matCol(P, m, 'hat', f, x, y, 8, 8)); for (let x = 2; x < 6; x++) H('top', x, 3, L.ramp(o.c || '#8a5a2b')[4]); break; }
      case 'party': { const a = L.ramp(o.c || '#ff4fa8'), b = L.ramp(o.c2 || '#ffd21f'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); if (d < 3.6) H('top', x, y, ((x + y) % 4 < 2 ? a : b)[d < 1.6 ? 2 : 3]); } for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 0, ((x) % 4 < 2 ? a : b)[3]); H('top', 3, 3, '#ffffff'); H('top', 4, 4, '#f0f0f0'); break; }
      case 'elf': { const m = L.m('cloth', o.c || '#2e9e4a'); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, y === 2 ? L.ramp(o.c2 || '#d42a2a')[x % 2 ? 3 : 4] : matCol(P, m, 'hat', f, x, y, 8, 8)); H('left', 6, 3, L.ramp(o.c || '#2e9e4a')[4]); H('left', 7, 4, L.ramp(o.c || '#2e9e4a')[5]); H('left', 7, 5, '#f5c542'); break; }
      case 'chef': { const m = L.m('cloth', '#f6f6f6'); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, matCol(P, m, 'hat', f, x, y, 8, 8)); for (const f of SIDES) for (let x = 0; x < 8; x++) if (x % 3 === 1) H(f, x, 0, '#dcdce4'); break; }
      case 'pirate': { const m = L.m('cloth', o.c || '#1e1a1e'); P.paint('hat', m, ['top']); for (const f of SIDES) for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) H(f, x, y, y === 2 ? L.ramp('#d4a640')[x % 2 ? 2 : 4] : matCol(P, m, 'hat', f, x, y, 8, 8)); L.icon(P, 'hat', 'front', 'skull', '#f2f0e8', 2, -3); H('front', 2, 0, '#f2f0e8'); H('front', 3, 0, '#f2f0e8'); H('front', 4, 0, '#f2f0e8'); H('front', 3, 1, '#1e1a1e'); break; }
      case 'bandana': { const b = L.ramp(c); for (const f of SIDES) for (let x = 0; x < 8; x++) { H(f, x, 1, b[x % 3 === 0 ? 2 : 3]); H(f, x, 2, b[4]); } H('back', 3, 3, b[3]); H('back', 4, 3, b[4]); H('back', 4, 4, b[4]); H('back', 3, 5, b[5]); if (o.dots) for (const f of SIDES) for (let x = 1; x < 8; x += 3) H(f, x, 1, '#f4f4f4'); break; }
      case 'headband': { const b = L.ramp(c); for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 2, b[x % 2 ? 3 : 4]); if (o.logo) H('front', 3, 2, o.logoC || '#fff'), H('front', 4, 2, o.logoC || '#fff'); break; }
      case 'headphones': { const hc = L.ramp(c), band = L.ramp(o.c2 || '#26262c'); for (let x = 0; x < 8; x++) { H('top', x, 3, band[x % 3 ? 3 : 2]); H('top', x, 4, band[4]); } for (const f of ['left', 'right']) { for (let y = 0; y < 3; y++) { H(f, 3, y, band[3]); H(f, 4, y, band[4]); } for (let y = 3; y < 7; y++) for (let x = 2; x < 6; x++) H(f, x, y, (x === 2 || x === 5 || y === 3 || y === 6) ? band[4] : hc[(x + y) % 3 ? 3 : 2]); } break; }
      case 'catears': case 'foxears': case 'bearears': case 'bunnyears': case 'mouseears': {
        const ec = L.ramp(o.c || '#f2a23b'), inn = o.inner || '#ffb0c8';
        if (kind === 'bunnyears') { for (const x of [1, 2, 5, 6]) for (let y = 0; y < 8; y++) H('top', x, y, null); for (const x of [1, 2, 5, 6]) { H('front', x, 0, ec[2]); H('back', x, 0, ec[4]); } H('front', 1, 0, ec[2]); H('top', 1, 6, ec[2]); H('top', 2, 6, inn); H('top', 5, 6, inn); H('top', 6, 6, ec[2]); H('top', 1, 7, ec[3]); H('top', 2, 7, ec[3]); H('top', 5, 7, ec[3]); H('top', 6, 7, ec[3]); break; }
        const xs = kind === 'bearears' || kind === 'mouseears' ? [[0, 1], [6, 7]] : [[0, 1], [6, 7]];
        for (const [a, b] of xs) { H('front', a, 0, ec[3]); H('front', b, 0, ec[3]); H('back', a, 0, ec[4]); H('back', b, 0, ec[4]); H('top', a, 7, ec[2]); H('top', b, 7, ec[2]); H('top', a, 6, ec[3]); H('top', b, 6, ec[3]); }
        H('front', 1, 0, kind === 'bearears' ? ec[5] : inn); H('front', 6, 0, kind === 'bearears' ? ec[5] : inn);
        if (kind === 'foxears') { H('front', 0, 0, ec[2]); H('front', 7, 0, ec[2]); H('top', 0, 5, ec[3]); H('top', 7, 5, ec[3]); }
        break;
      }
      case 'horns': { const hr = L.ramp(o.c || '#e8e0d0'); for (const x of [0, 7]) { H('front', x, 0, hr[2]); H('front', x, 1, hr[4]); H('top', x, 6, hr[1]); H('top', x, 7, hr[3]); } if (o.big) { H('right', 6, 0, hr[3]); H('left', 1, 0, hr[3]); } break; }
      case 'antlers': {
        const ar = L.ramp(o.c || '#8a5a2b');
        for (const f of ['right', 'left']) { const xs = f === 'right' ? [3, 4, 5] : [2, 3, 4]; H(f, xs[1], 0, ar[2]); H(f, xs[0], 0, ar[3]); H(f, xs[2], 0, ar[3]); H(f, xs[1], 1, ar[4]); }
        for (const x of [0, 1, 6, 7]) { H('top', x, 4, ar[2]); } H('top', 0, 3, ar[3]); H('top', 7, 3, ar[3]); H('top', 1, 5, ar[3]); H('top', 6, 5, ar[3]); H('top', 0, 2, ar[1]); H('top', 7, 2, ar[1]);
        if (o.nose) { P.put('hat', 'front', 3, 5, '#e8282a'); P.put('hat', 'front', 4, 5, '#c41a20'); P.put('hat', 'front', 3, 4, null); }
        break;
      }
      case 'halo': { const g = L.ramp('#ffe680'); for (let x = 1; x < 7; x++) { H('top', x, 1, g[1]); H('top', x, 6, g[2]); } for (let y = 1; y < 7; y++) { H('top', 1, y, g[1]); H('top', 6, y, g[2]); } break; }
      case 'flowers': { const cs = o.cs || ['#ff6fb5', '#ffd21f', '#7ad0ff', '#ffffff']; const lf = L.ramp('#3a9d3a'); for (const f of SIDES) for (let x = 0; x < 8; x++) { H(f, x, 1, lf[x % 2 ? 3 : 4]); if ((x + FC[f]) % 3 === 0) { H(f, x, 0, cs[(x + FC[f]) % cs.length]); H(f, x, 1, L.ramp(cs[(x + FC[f]) % cs.length])[4]); } } break; }
      case 'bow': { const b = L.ramp(c); for (const [x, y, t] of [[0, 1, 3], [1, 1, 2], [2, 1, 4], [0, 2, 4], [1, 2, 3], [2, 2, 5], [3, 1, 5], [3, 2, 5], [4, 1, 4], [5, 1, 2], [6, 1, 3], [4, 2, 5], [5, 2, 3], [6, 2, 4]]) H(o.side || 'top', x + 1, y + (o.side ? -1 : 1), b[t]); break; }
      case 'glasses': { const fr = o.c || '#1e1e1e'; for (let x = 0; x < 8; x++) H('front', x, o.row || 4, (x === 0 || x === 3 || x === 4 || x === 7) ? fr : null); for (const x of [1, 2, 5, 6]) H('front', x, (o.row || 4) - 1, fr); for (let x = 0; x < 3; x++) { H('left', x, o.row || 4, fr); H('right', 7 - x, o.row || 4, fr); } if (o.lens) for (const x of [1, 2, 5, 6]) H('front', x, o.row || 4, o.lens); break; }
      case 'sunglasses': { const lr = L.ramp(o.c || '#16161c'); for (let x = 0; x < 8; x++) H('front', x, 4, x === 3 || x === 4 ? lr[2] : lr[3]); H('front', 1, 4, lr[1]); H('front', 5, 4, lr[1]); for (const x of [1, 2, 5, 6]) H('front', x, 5, lr[4]); H('front', 3, 5, null); H('front', 4, 5, null); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) if ((f === 'left' && x < 4) || (f === 'right' && x > 3)) H(f, x, 4, lr[4]); break; }
      case 'goggles': { const gr = L.ramp(o.c || '#5a3a22'), lens = L.ramp(o.lens || '#7fd3ff'); for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, o.row || 1, gr[x % 2 ? 3 : 4]); for (const x of [1, 2, 5, 6]) { H('front', x, o.row || 1, lens[x === 1 || x === 5 ? 1 : 3]); } H('front', 0, o.row || 1, gr[2]); H('front', 3, o.row || 1, gr[2]); H('front', 4, o.row || 1, gr[2]); H('front', 7, o.row || 1, gr[2]); break; }
      case 'eyepatch': { for (let x = 0; x < 8; x++) H('front', x, 2 + Math.round(x * 0.4), '#1a1a1a'); H('front', 1, 4, '#1a1a1a'); H('front', 2, 4, '#1a1a1a'); H('front', 1, 5, '#121212'); H('front', 2, 5, '#121212'); for (let x = 0; x < 8; x++) H('right', x, 2, '#1a1a1a'); for (let x = 0; x < 8; x++) H('left', x, 4, '#1a1a1a'); break; }
      case 'mask': { const mr = L.ramp(c); for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) H('front', x, y, mr[(y === 5 ? 2 : y === 7 ? 4 : 3) + (x === 0 || x === 7 ? 1 : 0)]); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) if ((f === 'left' && x < 4) || (f === 'right' && x > 3)) H(f, x, y, mr[4]); if (o.mouth) for (let x = 2; x < 6; x++) H('front', x, 6, mr[5]); break; }
      case 'heromask': { const mr = L.ramp(c); for (let x = 0; x < 8; x++) H('front', x, 4, mr[x === 1 || x === 6 ? 2 : 3]); for (let x = 0; x < 8; x++) H('front', x, 3, mr[4]); for (const x of [1, 2, 5, 6]) H('front', x, 4, x === 2 || x === 5 ? '#f4f6fb' : '#f4f6fb'); H('front', 2, 4, '#1a1a1a'); H('front', 5, 4, '#1a1a1a'); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) { H(f, x, 3, mr[4]); H(f, x, 4, mr[4]); } for (let x = 2; x < 6; x++) { H('back', x, 4, mr[4]); } H('back', 3, 5, mr[5]); H('back', 4, 6, mr[5]); break; }
      case 'ninja': { const mr = L.ramp(c); for (const f of ['top', 'back', 'left', 'right']) P.paint('hat', L.m('cloth', c), [f]); for (let x = 0; x < 8; x++) for (const y of [0, 1, 2, 5, 6, 7]) H('front', x, y, mr[(y < 2 ? 3 : 4) + ((x + y) % 5 === 0 ? 1 : 0)]); for (const y of [3, 4]) { H('front', 0, y, mr[4]); H('front', 7, y, mr[4]); } if (o.band) for (const f of SIDES) for (let x = 0; x < 8; x++) H(f, x, 2, L.ramp(o.band)[x % 2 ? 3 : 4]); if (o.band) { H('back', 3, 3, L.ramp(o.band)[3]); H('back', 4, 4, L.ramp(o.band)[4]); H('back', 3, 5, L.ramp(o.band)[5]); } break; }
      case 'hood': { const m = L.m(o.mat || 'cloth', c); P.paint('hat', m, ['top', 'back', 'left', 'right']); for (let x = 0; x < 8; x++) H('front', x, 0, matCol(P, m, 'hat', 'front', x, 0, 8, 8)); for (let y = 0; y < 8; y++) { H('front', 0, y, R[4]); H('front', 7, y, R[4]); } if (o.shadow) { for (let x = 1; x < 7; x++) P.tone('head', 'front', x, 1, 2), P.tone('head', 'front', x, 2, 1); } if (o.ears) { H('front', 1, 0, R[2]); H('front', 6, 0, R[2]); H('top', 1, 7, R[2]); H('top', 6, 7, R[2]); } break; }
      case 'pumpkin': { const pr = L.ramp('#e8861a'); for (const f of ALL) { const [w, h] = P.size('hat', f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H(f, x, y, pr[(f === 'top' ? 2 : 3) + (x % 3 === 0 ? 1 : 0) + (y === h - 1 && f !== 'top' ? 1 : 0)]); } P.tpl('hat', 'front', ['........', '........', '.YY..YY.', '.YY..YY.', '........', '.Y.YY.Y.', '.YYYYYY.', '........'], { Y: '#ffd23a' }); H('top', 3, 3, '#3a6a1a'); H('top', 4, 3, '#2a5a12'); H('top', 3, 4, '#2a5a12'); break; }
      case 'mustache': { const mr = L.ramp(c); for (const [x, t] of [[1, 4], [2, 3], [3, 3], [4, 3], [5, 3], [6, 4]]) H('front', x, 5, mr[t]); H('front', 1, 6, mr[5]); H('front', 6, 6, mr[5]); break; }
      case 'beard': { const br = L.ramp(c); for (let y = 5; y < 8; y++) for (let x = 0; x < 8; x++) if (!(y === 6 && (x === 3 || x === 4) && !o.full)) H('front', x, y, br[(y === 5 ? 3 : 4) + ((x + y) % 3 === 0 ? 1 : 0) - (x === 1 ? 1 : 0)]); for (const f of ['left', 'right']) for (let y = 4; y < 8; y++) for (let x = 0; x < 8; x++) if ((f === 'left' && x < 3) || (f === 'right' && x > 4)) H(f, x, y, br[4]); if (o.long) for (let y = 0; y < 3; y++) for (let x = 2; x < 6; x++) P.put('jacket', 'front', x, y, br[3 + y]); break; }
      case 'scarf': { const sr = L.ramp(c), s2 = o.c2 ? L.ramp(o.c2) : null; for (const f of SIDES) for (let x = 0; x < 8; x++) P.put('jacket', f, x, 0, (s2 && x % 4 < 2 ? s2 : sr)[x % 2 ? 3 : 4]); for (let y = 1; y < 6; y++) { P.put('jacket', 'front', 1, y, (s2 && y % 2 ? s2 : sr)[3]); P.put('jacket', 'front', 2, y, (s2 && y % 2 ? s2 : sr)[4]); } P.put('jacket', 'front', 1, 6, sr[5]); P.put('jacket', 'front', 2, 6, sr[5]); break; }
      case 'chain': { const g = L.ramp(o.c || '#f5c542'); for (let x = 1; x < 7; x++) P.put('jacket', 'front', x, Math.abs(x - 3.5) < 1.5 ? 3 : 2, g[x % 2 ? 2 : 3]); P.put('jacket', 'front', 3, 4, g[1]); P.put('jacket', 'front', 4, 4, g[3]); P.put('jacket', 'front', 3, 5, g[4]); P.put('jacket', 'front', 4, 5, g[4]); break; }
      case 'collar': { const sr = L.ramp(c); for (const f of SIDES) for (let x = 0; x < 8; x++) P.put('jacket', f, x, 0, sr[x % 2 ? 3 : 4]); P.put('jacket', 'front', 3, 1, o.tag || '#f5c542'); P.put('jacket', 'front', 4, 1, L.dk(o.tag || '#f5c542', 0.3)); break; }
      default: break;
    }
    return P;
  };

  // ---------- одежда ----------
  // верх: tee, long, hoodie, zip, jacket, suit, sweater, dress, overalls, robe, labcoat, tank, jersey, pajama, kimono, vest, uniform, puffer, armor
  L.top = function (P, kind, o) {
    o = o || {}; const c = o.c || '#3a7bd5', R = L.ramp(c), mt = o.mat || (kind === 'sweater' ? 'knit' : 'cloth');
    const m = L.m(mt, c, { c2: o.p2, w: o.pw, salt: 3 });
    const skin = o.skin || '#e8b892';
    const sleeve = { tee: 4, tank: 0, jersey: 4, dress: 3, vest: 0 }[kind]; const sl = sleeve == null ? 12 : sleeve;
    P.paint('body', m);
    for (const a of ['rarm', 'larm']) { if (sl >= 12) P.paint(a, m, 'all', 0, o.hands === false ? 11 : 10); else if (sl > 0) P.paint(a, m, 'all', 0, sl - 1); }
    for (const a of ['rarm', 'larm']) { if (sl > 0 && sl < 12) P.ring(a, sl - 1, R[5]); if (sl >= 12 && o.cuff !== false) P.ring(a, 10, x => R[x % 2 ? 4 : 5]); }
    if (sl > 0 && sl < 12) for (const a of ['rarm', 'larm']) for (const f of ['front', 'back']) P.tone(a, f, 1, sl - 2 < 0 ? 0 : sl - 2, 1);
    // вырез у шеи и складки
    const neck = kind === 'tee' || kind === 'tank' || kind === 'jersey' || kind === 'dress' || kind === 'pajama';
    if (neck) { P.put('body', 'front', 3, 0, L.ramp(skin)[4]); P.put('body', 'front', 4, 0, L.ramp(skin)[4]); P.put('body', 'front', 2, 0, R[5]); P.put('body', 'front', 5, 0, R[5]); if (kind !== 'tank') { P.put('body', 'front', 3, 1, R[5]); P.put('body', 'front', 4, 1, R[5]); } }
    if (kind === 'tank') { for (const x of [0, 1, 6, 7]) P.put('body', 'front', x, 0, L.ramp(skin)[3]); for (const x of [0, 1, 6, 7]) P.put('body', 'back', x, 0, L.ramp(skin)[4]); }
    for (const [x, y] of [[1, 8], [2, 9], [6, 7], [5, 9]]) P.tone('body', 'front', x, y, 1);
    if (o.logo) L.icon(P, 'body', 'front', o.logo, o.logoC || '#ffffff', 1 + (o.logoDx || 0), 2 + (o.logoDy || 0));
    if (o.stripes) { const sr = L.ramp(o.stripes); for (const y of o.stripeRows || [3, 6]) for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, y, sr[f === 'front' ? 3 : 4]); } }
    if (o.sleeveC) { const sm = L.m('cloth', o.sleeveC); for (const a of ['rarm', 'larm']) P.paint(a, sm, 'all', 0, sl >= 12 ? 9 : Math.max(0, sl - 1)); }
    switch (kind) {
      case 'hoodie': case 'zip': {
        for (let x = 1; x < 7; x++) for (let y = 7; y < 10; y++) P.put('body', 'front', x, y, R[y === 7 ? 5 : 4]);
        for (let x = 2; x < 6; x++) P.put('body', 'front', x, 8, R[(x === 2 || x === 5) ? 5 : 4]);
        for (const x of [1, 6]) P.put('body', 'front', x, 8, R[3]);
        for (let x = 0; x < 8; x++) P.put('body', 'front', x, 11, R[x % 2 ? 4 : 5]);
        for (const f of ['back', 'right', 'left']) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 11, R[x % 2 ? 5 : 4]); }
        if (kind === 'zip') { const z = L.ramp(o.zip || '#c8ccd6'); for (let y = 0; y < 11; y++) { P.put('body', 'front', 3, y, y % 2 ? z[2] : z[4]); P.put('body', 'front', 4, y, R[5]); } }
        else { const sc = o.strings || '#f2f2f2'; for (const x of [2, 5]) { P.put('body', 'front', x, 0, L.ramp(sc)[3]); P.put('body', 'front', x, 1, L.ramp(sc)[4]); P.put('body', 'front', x, 2, L.ramp(sc)[2]); } P.put('body', 'front', 3, 0, R[6]); P.put('body', 'front', 4, 0, R[6]); }
        if (o.hoodUp !== true) for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) P.put('jacket', 'back', x, y, R[y === 2 ? 5 : (x === 0 || x === 7 ? 4 : 3)]);
        break;
      }
      case 'jacket': case 'puffer': {
        const inn = L.ramp(o.inner || '#f0f0f0');
        for (let y = 0; y < 12; y++) { P.put('body', 'front', 3, y, inn[y < 1 ? 2 : 3]); P.put('body', 'front', 4, y, inn[4]); }
        for (let y = 0; y < 12; y++) { P.put('body', 'front', 2, y, R[2]); P.put('body', 'front', 5, y, R[4]); }
        for (const [x, y] of [[1, 0], [2, 0], [5, 0], [6, 0], [2, 1], [5, 1]]) P.put('jacket', 'front', x, y, R[1]);
        for (const f of SIDES) for (let x = 0; x < 8; x++) P.put('jacket', f, x, 0, f === 'front' && (x === 3 || x === 4) ? null : R[f === 'front' ? 2 : 3]);
        for (const x of [1, 6]) { P.put('body', 'front', x, 8, R[5]); P.put('body', 'front', x === 1 ? 2 : 5, 8, R[5]); }
        if (o.zip) for (let y = 0; y < 12; y += 2) P.put('body', 'front', 2, y, L.ramp(o.zip)[2]);
        if (kind === 'puffer') for (const p of ['body', 'rarm', 'larm']) for (const f of SIDES) { const [w, h] = P.size(p, f); for (let y = 2; y < h; y += 3) for (let x = 0; x < w; x++) if (!(p === 'body' && f === 'front' && (x === 3 || x === 4))) P.put(p, f, x, y, R[5]); }
        break;
      }
      case 'suit': {
        const sh = L.ramp(o.inner || '#f4f4f6'), tie = L.ramp(o.tie || '#c62828');
        for (let y = 0; y < 7; y++) { const half = Math.max(0, 3 - Math.floor(y / 2)); for (let x = 3 - half; x <= 4 + half; x++) if (x >= 1 && x <= 6) P.put('body', 'front', x, y, sh[x === 3 ? 3 : 4]); }
        for (let y = 0; y < 6; y++) { P.put('body', 'front', 3, y, tie[y === 0 ? 2 : 3]); P.put('body', 'front', 4, y, tie[y === 0 ? 3 : 4]); }
        P.put('body', 'front', 3, 6, tie[4]); P.put('body', 'front', 4, 6, tie[5]);
        for (let y = 0; y < 7; y++) { const e = 3 - Math.max(0, 3 - Math.floor(y / 2)); P.put('body', 'front', Math.max(0, 2 - e + 0), y, R[1]); }
        for (const y of [8, 10]) { P.put('body', 'front', 3, y, R[6]); P.put('body', 'front', 4, y, R[5]); }
        for (const a of ['rarm', 'larm']) { P.ring(a, 10, sh[3]); }
        if (o.pocket !== false) { P.put('body', 'front', 1, 3, '#f4f4f6'); P.put('body', 'front', 1, 4, R[5]); }
        break;
      }
      case 'sweater': {
        const p2 = L.ramp(o.c2 || '#f4f4f4');
        const pat = o.pattern || 'snow';
        for (const f of ['front', 'back']) {
          for (let x = 0; x < 8; x++) { P.put('body', f, x, 3, p2[4]); P.put('body', f, x, 8, p2[4]); }
          if (pat === 'snow') for (const x of [1, 4, 7]) { if (x < 8) { P.put('body', f, x - 1 < 0 ? 0 : x - 1, 5, p2[3]); P.put('body', f, x, 4, p2[3]); P.put('body', f, x, 5, p2[2]); P.put('body', f, x, 6, p2[3]); P.put('body', f, Math.min(7, x + 1), 5, p2[3]); } }
          if (pat === 'deer' && f === 'front') P.tpl('body', 'front', ['X.X.....', '.XX.....', '.XXXXXX.', '.X....X.'], { X: p2[3] }, 0, 4);
          if (pat === 'zig') for (let x = 0; x < 8; x++) { P.put('body', f, x, 5 + (x % 4 < 2 ? 0 : 1), p2[3]); }
          if (pat === 'tree' && f === 'front') { P.tpl('body', 'front', ['...X....', '..XXX...', '.XXXXX..', '...X....'], { X: L.ramp('#2e9e4a')[3] }, 1, 4); P.put('body', 'front', 4, 4, '#ffd21f'); P.put('body', 'front', 3, 6, '#ff3a3a'); P.put('body', 'front', 5, 6, '#3a8aff'); }
          if (pat === 'heart' && f === 'front') L.icon(P, 'body', 'front', 'heart', o.c2 || '#ff4f7a', 1, 3);
        }
        for (const a of ['rarm', 'larm']) { P.ring(a, 3, p2[4]); P.ring(a, 5, p2[4]); }
        for (let x = 0; x < 8; x++) { P.put('body', 'front', x, 0, R[5]); }
        for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 11, R[x % 2 ? 4 : 5]); }
        break;
      }
      case 'dress': {
        const s2 = L.ramp(o.c2 || L.hue(c, 0, 0, 0.08)), sm = L.m('cloth', o.c2 || L.hue(c, 0, 0, 0.08), { salt: 5 });
        for (const lp of ['rpants', 'lpants']) P.paint(lp, sm, 'sides', 0, o.len || 5);
        for (const lp of ['rleg', 'lleg']) P.paint(lp, sm, 'sides', 0, Math.min(3, o.len || 5));
        for (const lp of ['rpants', 'lpants']) for (const f of SIDES) for (let x = 0; x < 4; x++) { P.put(lp, f, x, o.len || 5, s2[x % 2 ? 4 : 5]); if (x % 2 === 0) P.tone(lp, f, x, 2, 1); }
        for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 7, L.ramp(o.belt || o.c2 || '#ffffff')[f === 'front' ? 3 : 4]); }
        if (o.bowC) { P.put('body', 'front', 3, 7, o.bowC); P.put('body', 'front', 4, 7, o.bowC); P.put('body', 'front', 2, 6, L.dk(o.bowC, .2)); P.put('body', 'front', 5, 6, L.dk(o.bowC, .2)); }
        for (const a of ['rsleeve', 'lsleeve']) for (const f of SIDES) for (let x = 0; x < 4; x++) P.put(a, f, x, 0, R[2]), P.put(a, f, x, 1, R[3]), P.put(a, f, x, 2, R[4]);
        break;
      }
      case 'overalls': {
        const den = L.m('denim', o.c2 || '#3a5a9a', { salt: 7 }), dr = L.ramp(o.c2 || '#3a5a9a');
        for (let y = 4; y < 12; y++) for (let x = 1; x < 7; x++) P.put('body', 'front', x, y, matCol(P, den, 'body', 'front', x, y, 8, 12));
        for (let y = 6; y < 12; y++) { P.put('body', 'front', 0, y, matCol(P, den, 'body', 'front', 0, y, 8, 12)); P.put('body', 'front', 7, y, matCol(P, den, 'body', 'front', 7, y, 8, 12)); }
        for (const f of ['back', 'right', 'left']) { const [w] = P.size('body', f); for (let y = 7; y < 12; y++) for (let x = 0; x < w; x++) P.put('body', f, x, y, matCol(P, den, 'body', f, x, y, w, 12)); }
        for (let y = 0; y < 4; y++) { P.put('body', 'front', 1, y, dr[3]); P.put('body', 'front', 6, y, dr[3]); P.put('body', 'back', 1, y, dr[4]); P.put('body', 'back', 6, y, dr[4]); }
        P.put('body', 'front', 1, 4, '#f5c542'); P.put('body', 'front', 6, 4, '#f5c542');
        for (let x = 2; x < 6; x++) P.put('body', 'front', x, 6, dr[5]); for (let y = 6; y < 9; y++) { P.put('body', 'front', 2, y, dr[5]); P.put('body', 'front', 5, y, dr[5]); }
        for (const lg of ['rleg', 'lleg']) P.paint(lg, den, 'all', 0, 11);
        break;
      }
      case 'robe': case 'kimono': {
        const tr = L.ramp(o.c2 || '#f5c542');
        for (const lp of ['rpants', 'lpants']) P.paint(lp, m, 'sides', 0, o.len || 10);
        for (const lg of ['rleg', 'lleg']) P.paint(lg, m, 'sides', 0, o.len || 10);
        for (let y = 0; y < 12; y++) { P.put('body', 'front', kind === 'kimono' ? 2 + Math.min(2, Math.floor(y / 3)) : 3, y, tr[3]); }
        if (kind === 'kimono') for (let y = 0; y < 3; y++) { P.put('body', 'front', 4 - y, y, tr[3]); }
        for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, kind === 'kimono' ? 7 : 8, L.ramp(o.belt || o.c2 || '#f5c542')[f === 'front' ? 3 : 4]); }
        for (const lp of ['rpants', 'lpants']) for (const f of SIDES) for (let x = 0; x < 4; x++) P.put(lp, f, x, o.len || 10, tr[4]);
        for (const a of ['rarm', 'larm']) P.ring(a, 10, tr[3]);
        if (o.stars) for (const [p, f, x, y] of [['body', 'front', 1, 2], ['body', 'front', 6, 5], ['body', 'back', 2, 3], ['body', 'back', 5, 8], ['rarm', 'front', 1, 4], ['larm', 'front', 2, 6], ['rpants', 'front', 1, 3], ['lpants', 'front', 2, 6]]) P.put(p, f, x, y, o.stars);
        break;
      }
      case 'labcoat': {
        const wr = L.ramp(o.coat || '#f4f6f8'), wm = L.m('cloth', o.coat || '#f4f6f8', { salt: 9 });
        P.paint('body', wm, ['back', 'right', 'left', 'top']);
        for (let y = 0; y < 12; y++) for (const x of [0, 1, 2, 5, 6, 7]) P.put('body', 'front', x, y, matCol(P, wm, 'body', 'front', x, y, 8, 12));
        for (const a of ['rarm', 'larm']) P.paint(a, wm, 'all', 0, 10);
        for (const lp of ['rpants', 'lpants']) P.paint(lp, wm, 'sides', 0, 5);
        for (const lp of ['rpants', 'lpants']) for (const f of SIDES) for (let x = 0; x < 4; x++) P.put(lp, f, x, 5, wr[4]);
        for (const lp of ['rpants', 'lpants']) for (let y = 0; y < 6; y++) P.put(lp, 'front', lp === 'rpants' ? 3 : 0, y, null);
        P.put('body', 'front', 1, 7, wr[5]); P.put('body', 'front', 6, 7, wr[5]); P.put('body', 'front', 6, 2, o.pen || '#2a5ad8'); P.put('body', 'front', 6, 3, wr[5]);
        for (let y = 0; y < 3; y++) { P.put('body', 'front', 2, y, wr[2]); P.put('body', 'front', 5, y, wr[4]); }
        break;
      }
      case 'jersey': {
        const nr = L.ramp(o.numC || '#ffffff'); const n = o.num == null ? 7 : o.num;
        L.digits(P, 'body', 'back', n, nr[3], n > 9 ? 0 : 2, 3);
        L.digits(P, 'body', 'front', n, nr[3], n > 9 ? 0 : 2, 4);
        for (const a of ['rarm', 'larm']) P.ring(a, 2, L.ramp(o.trim || '#ffffff')[3]);
        for (let x = 0; x < 8; x++) P.put('body', 'front', x, 0, x > 1 && x < 6 ? L.ramp(o.trim || '#ffffff')[3] : R[4]);
        break;
      }
      case 'pajama': { break; }
      case 'vest': { const vr = L.ramp(o.c2 || '#f0f0f0'); for (let y = 0; y < 12; y++) for (const x of [3, 4]) P.put('body', 'front', x, y, vr[3]); for (const y of [3, 6, 9]) P.put('body', 'front', 2, y, '#d4b040'); break; }
      case 'uniform': {
        const tr = L.ramp(o.c2 || '#f5c542');
        for (let y = 1; y < 12; y += 3) { P.put('body', 'front', 3, y, tr[2]); }
        for (let y = 0; y < 12; y++) P.put('body', 'front', 4, y, R[5]);
        P.put('body', 'front', 1, 2, tr[2]); P.put('body', 'front', 2, 2, tr[3]); P.put('body', 'front', 1, 3, tr[4]); P.put('body', 'front', 2, 3, tr[4]);
        for (const a of ['rarm', 'larm']) { P.put(a, a === 'rarm' ? 'right' : 'left', 1, 2, tr[3]); P.put(a, a === 'rarm' ? 'right' : 'left', 2, 2, tr[3]); P.put(a, 'top', 1, 1, tr[2]); P.put(a, 'top', 2, 1, tr[2]); }
        if (o.badge) L.icon(P, 'body', 'front', o.badge, o.badgeC || '#f5c542', 2, 3);
        break;
      }
      case 'armor': {
        const mm = L.m(o.armat || 'metal', c, { salt: 11 }), mr = L.ramp(c);
        P.paint('body', mm); for (const a of ['rarm', 'larm']) P.paint(a, mm, 'all', 0, 11);
        for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) { P.put('body', f, x, 0, mr[2]); P.put('body', f, x, 11, mr[5]); } }
        if (o.emblem) L.icon(P, 'body', 'front', o.emblem, o.emblemC || '#d62828', 1, 3);
        for (const [x, y] of [[0, 1], [7, 1], [0, 10], [7, 10]]) P.put('body', 'front', x, y, mr[0]);
        for (const a of ['rsleeve', 'lsleeve']) { for (const f of SIDES) for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) P.put(a, f, x, y, mr[y === 3 ? 5 : y === 0 ? 1 : 2 + (x === 1 ? -1 : 0)]); P.paint(a, L.m(o.armat || 'metal', c), ['top']); }
        for (const a of ['rarm', 'larm']) { P.ring(a, 7, mr[5]); for (let y = 8; y < 12; y++) P.ring(a, y, L.ramp(o.glove || '#4a3a2a')[3 + (y === 11 ? 1 : 0)]); }
        if (o.trim) { const t = L.ramp(o.trim); for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) { P.put('body', f, x, 0, t[2]); P.put('body', f, x, 11, t[4]); } } for (const a of ['rsleeve', 'lsleeve']) P.ring(a, 3, t[3]); }
        break;
      }
      default: break;
    }
    // кисти рук — кожа (если не перчатки)
    if (sl >= 12 && o.hands !== false) for (const a of ['rarm', 'larm']) P.paint(a, L.m('skin', skin), 'all', 11, 11);
    if (o.gloves) { const gm = L.m('leather', o.gloves); for (const a of ['rarm', 'larm']) P.paint(a, gm, 'all', 9, 11); for (const a of ['rarm', 'larm']) P.ring(a, 9, L.ramp(o.gloves)[2]); }
    if (o.belt) { const br = L.ramp(o.belt); for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 11, br[f === 'front' ? 3 : 4]); } P.put('body', 'front', 3, 11, o.buckle || '#e8c860'); P.put('body', 'front', 4, 11, L.dk(o.buckle || '#e8c860', 0.3)); }
    if (o.cape) { const cm = L.m('cloth', o.cape, { salt: 13 }), cr = L.ramp(o.cape); for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) P.put('jacket', 'back', x, y, matCol(P, cm, 'jacket', 'back', x, y, 8, 12)); for (let y = 0; y < 12; y += 1) { P.put('jacket', 'back', 2, y, cr[4]); P.put('jacket', 'back', 5, y, cr[4]); } for (let x = 0; x < 8; x++) P.put('jacket', 'back', x, 11, cr[5]); for (const x of [1, 6]) P.put('jacket', 'front', x, 0, o.clasp || '#f5c542'); for (let x = 0; x < 8; x++) P.put('jacket', 'top', x, 3, cr[2]); }
    if (o.backpack) { const bm = L.ramp(o.backpack); for (let y = 2; y < 10; y++) for (let x = 1; x < 7; x++) P.put('jacket', 'back', x, y, bm[(y === 2 ? 2 : y === 9 ? 5 : 3) + (x === 1 || x === 6 ? 1 : 0)]); for (let x = 2; x < 6; x++) P.put('jacket', 'back', x, 6, bm[5]); P.put('jacket', 'back', 3, 6, '#c8ccd6'); for (let y = 0; y < 8; y++) { P.put('jacket', 'front', 1, y, bm[4]); P.put('jacket', 'front', 6, y, bm[4]); } }
    if (o.wings) { const wr = L.ramp(o.wings); for (let y = 0; y < 10; y++) for (const x of [0, 1, 6, 7]) if (y < 8 - (x === 0 || x === 7 ? 2 : 0) + 2) P.put('jacket', 'back', x, y, wr[(y % 3 === 2 ? 4 : 2) + (x === 0 || x === 7 ? 1 : 0)]); }
    return P;
  };
  // низ: jeans, pants, shorts, skirt, leggings, sweat, cargo, kilt
  L.bottom = function (P, kind, o) {
    o = o || {}; const c = o.c || '#2c3e66', R = L.ramp(c);
    const skin = o.skin || '#e8b892';
    const mat = kind === 'jeans' ? 'denim' : o.mat || 'cloth', m = L.m(mat, c, { salt: 17, c2: o.p2 });
    const len = kind === 'shorts' ? 5 : kind === 'skirt' ? 0 : 11;
    for (const lg of ['rleg', 'lleg']) {
      if (kind === 'skirt') P.paint(lg, L.m('skin', skin), 'all');
      else { P.paint(lg, m, 'all', 0, len); if (len < 11) P.paint(lg, L.m('skin', skin), 'all', len + 1, 11); }
    }
    if (kind !== 'skirt') {
      for (const lg of ['rleg', 'lleg']) { P.tone(lg, 'front', 1, 4, 1); P.tone(lg, 'front', 2, 5, 1); }
      for (const f of SIDES) for (const lg of ['rleg', 'lleg']) for (let x = 0; x < 4; x++) P.put(lg, f, x, 0, R[f === 'front' ? 4 : 5]);
      if (kind === 'jeans') for (const lg of ['rleg', 'lleg']) { const of = lg === 'rleg' ? 'right' : 'left'; for (let y = 1; y < len; y += 2) P.put(lg, of, 2, y, L.lt(R[3], 0.35)); P.put(lg, 'front', lg === 'rleg' ? 1 : 2, 1, R[5]); }
      if (kind === 'sweat' || o.stripe) { const sr = L.ramp(o.stripe || '#f4f4f4'); for (const lg of ['rleg', 'lleg']) { const of = lg === 'rleg' ? 'right' : 'left'; for (let y = 0; y <= len; y++) { P.put(lg, of, 1, y, sr[3]); P.put(lg, of, 2, y, sr[4]); } } }
      if (kind === 'cargo') for (const lg of ['rleg', 'lleg']) { const of = lg === 'rleg' ? 'right' : 'left'; for (let y = 4; y < 7; y++) for (let x = 1; x < 3; x++) P.put(lg, of, x, y, R[y === 4 ? 2 : 4]); }
      if (kind === 'shorts') for (const lg of ['rleg', 'lleg']) P.ring(lg, len, R[5]);
      if (kind === 'leggings') for (const lg of ['rleg', 'lleg']) for (let y = 0; y < 12; y += 3) P.tone(lg, 'front', 1, y, -1);
    }
    if (kind === 'skirt' || kind === 'kilt') {
      const sm = L.m(kind === 'kilt' ? 'plaid' : 'cloth', c, { c2: o.p2 || L.hue(c, 0, 0, -0.15), salt: 19 }), sl = o.len || 4;
      for (const lp of ['rpants', 'lpants']) { P.paint(lp, sm, 'sides', 0, sl); for (const f of SIDES) for (let x = 0; x < 4; x++) { P.put(lp, f, x, sl, R[5]); if (x % 2 === 1) P.tone(lp, f, x, sl - 1, 1); } }
      for (const lg of ['rleg', 'lleg']) P.paint(lg, sm, 'sides', 0, Math.min(sl, 3));
    }
    if (o.socks) for (const lg of ['rleg', 'lleg']) { const sr = L.ramp(o.socks); for (let y = 6; y < 10; y++) P.ring(lg, y, (x, f) => sr[(f === 'front' ? 3 : 4) + (y === 6 ? -1 : 0)]); }
    if (o.belt) { const br = L.ramp(o.belt); for (const f of SIDES) { const [w] = P.size('body', f); for (let x = 0; x < w; x++) P.put('body', f, x, 11, br[f === 'front' ? 3 : 4]); } P.put('body', 'front', 3, 11, o.buckle || '#d8dce4'); P.put('body', 'front', 4, 11, L.dk(o.buckle || '#d8dce4', 0.3)); }
    return P;
  };
  // обувь: sneakers, boots, shoes, sandals, rubber, heels, slippers, skates, socks, none
  L.shoes = function (P, kind, o) {
    o = o || {}; kind = kind || 'sneakers'; if (kind === 'none') return P;
    const c = o.c || '#3a3a3a', R = L.ramp(c), sole = L.ramp(o.sole || (kind === 'sneakers' ? '#f2f2f2' : '#2a2220'));
    for (const lg of ['rleg', 'lleg']) {
      if (kind === 'sneakers' || kind === 'skates') {
        P.paint(lg, L.m('cloth', c, { salt: 23 }), 'all', 10, 11); P.ring(lg, 11, (x, f) => sole[f === 'front' ? 2 : 3]); P.paint(lg, L.m('cloth', o.sole || '#f2f2f2'), ['bottom']);
        P.put(lg, 'front', 1, 10, L.ramp(o.lace || '#f8f8f8')[2]); P.put(lg, 'front', 2, 10, L.ramp(o.lace || '#f8f8f8')[3]);
        if (o.c2) { const s2 = L.ramp(o.c2); const of = lg === 'rleg' ? 'right' : 'left'; P.put(lg, of, 1, 10, s2[3]); P.put(lg, of, 2, 10, s2[2]); }
        if (kind === 'skates') { P.ring(lg, 11, '#c8ccd6'); P.paint(lg, L.m('metal', '#c8ccd6'), ['bottom']); }
      } else if (kind === 'boots' || kind === 'rubber') {
        const bm = L.m(kind === 'rubber' ? 'cloth' : 'leather', c, { salt: 29 }); P.paint(lg, bm, 'all', 8, 11); P.ring(lg, 11, (x, f) => sole[f === 'front' ? 3 : 4]);
        P.ring(lg, 8, (x, f) => R[f === 'front' ? 2 : 3]); if (o.cuff) { const cr = L.ramp(o.cuff); P.ring(lg.replace('leg', 'pants'), 8, (x, f) => cr[(x + 8) % 2 ? 2 : 3]); }
        if (o.laces) for (const y of [9, 10]) P.put(lg, 'front', 1, y, L.ramp(o.laces)[3]), P.put(lg, 'front', 2, y, L.ramp(o.laces)[4]);
        if (o.buckle) P.put(lg, 'front', 1, 9, o.buckle), P.put(lg, 'front', 2, 9, L.dk(o.buckle, 0.3));
      } else if (kind === 'shoes' || kind === 'heels') {
        P.paint(lg, L.m('leather', c, { salt: 31 }), 'all', 10, 11); P.ring(lg, 11, (x, f) => sole[f === 'front' ? 4 : 5]); P.put(lg, 'front', 1, 10, R[1]);
        if (kind === 'heels') { P.put(lg, 'back', 1, 11, R[5]); P.put(lg, 'back', 2, 11, R[5]); }
      } else if (kind === 'sandals') {
        P.ring(lg, 11, (x, f) => sole[3]); P.ring(lg, 10, (x, f) => x % 2 ? R[3] : null);
      } else if (kind === 'slippers') {
        P.paint(lg, L.m('fur', c, { salt: 37 }), 'all', 9, 11); P.put(lg, 'front', 1, 9, '#1a1a1a'); P.put(lg, 'front', 2, 9, '#1a1a1a');
      } else if (kind === 'socks') { P.paint(lg, L.m('knit', c), 'all', 8, 11); }
    }
    return P;
  };

  // ---------- кожа головы и лица целиком ----------
  // базовый человек: голова и руки цвета кожи
  L.body = function (P, skin, o) {
    o = o || {}; const m = L.m('skin', skin);
    for (const p of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) P.paint(p, m);
    // подбородок и шея
    const sr = L.ramp(skin); for (let x = 1; x < 7; x++) P.put('head', 'bottom', x, 1, sr[5]);
    P.put('body', 'front', 3, 0, sr[4]); P.put('body', 'front', 4, 0, sr[4]);
    return P;
  };
  L.face = function (P, o) {
    o = o || {}; const skin = o.skin || '#e8b892';
    if (o.nose !== false) L.nose(P, skin, o.noseKind);
    L.eyes(P, o.eyeKind || 'normal', o.eyes || '#3a6ad0', { skin, white: o.white, row: o.eyeRow });
    if (o.brows !== false && !/big|cute|lash|angry/.test(o.eyeKind || '')) L.brows(P, o.browC || L.ramp(o.hair || '#3b2414')[4], o.browKind);
    if (o.eyeKind === 'angry') L.brows(P, o.browC || L.ramp(o.hair || '#3b2414')[5], 'angry');
    L.mouth(P, o.mouth || 'smile', { skin, lip: o.lip });
    if (o.blush) L.blush(P, o.blush === true ? '#f49aa8' : o.blush);
    if (o.freckles) L.freckles(P, skin);
    return P;
  };

  // ---------- «материал» поверх готового скина: золотой, алмазный, ледяной, огненный, радужный… ----------
  // Работает с любым скином (и с настоящими): сохраняет светотень, меняет цвет и добавляет блики. Нужен ИИ («золотой Домер»).
  const MATS = {
    gold: { c: ['#5a3a08', '#8a5a10', '#c08a1a', '#f0b82a', '#ffd84a', '#fff0a0', '#ffffff'], spark: 0.05 },
    diamond: { c: ['#0a4a5a', '#127a8a', '#1fb4c4', '#4ae0e8', '#8af4f4', '#d0fcfc', '#ffffff'], spark: 0.06, facet: true },
    emerald: { c: ['#063a1a', '#0a6a2a', '#12a040', '#2ad060', '#6af090', '#c0ffd0', '#ffffff'], spark: 0.05, facet: true },
    ruby: { c: ['#3a040e', '#6a0a1a', '#a8122a', '#e0243e', '#ff6a7a', '#ffc0c8', '#ffffff'], spark: 0.05, facet: true },
    amethyst: { c: ['#2a0a4a', '#4a1a7a', '#7a3ab8', '#a86ae0', '#d0a0ff', '#ecd8ff', '#ffffff'], spark: 0.05, facet: true },
    ice: { c: ['#2a5a8a', '#4a86b8', '#7ab4e0', '#a8d8f4', '#d0ecfc', '#f0faff', '#ffffff'], spark: 0.06, crack: true },
    fire: { fire: true },
    lava: { c: ['#140808', '#2a1010', '#401812', '#5a2216', '#7a2e1a', '#a04020', '#c85a2a'], lava: true },
    iron: { c: ['#2a2e34', '#4a5058', '#6e7680', '#9aa2ac', '#c4cad2', '#e6eaee', '#ffffff'], spark: 0.03 },
    netherite: { c: ['#120e10', '#221c20', '#342a30', '#4a3e44', '#62545a', '#7e6e74', '#a8969c'], spark: 0.02 },
    obsidian: { c: ['#06040c', '#100a1e', '#1c1030', '#2a1846', '#3e2462', '#6a3aa0', '#b07aff'], spark: 0.03 },
    copper: { c: ['#3a1608', '#6a2a10', '#a8461e', '#d8683a', '#f09060', '#ffc0a0', '#ffffff'], spark: 0.03 },
    rainbow: { rainbow: true },
    galaxy: { c: ['#06041a', '#100a30', '#1e1450', '#2e1e72', '#4a2e9a', '#7a5ad0', '#c8b8ff'], stars: true },
    shadow: { c: ['#000000', '#08080c', '#121218', '#1c1c24', '#282832', '#363642', '#4a4a5a'], glowEyes: '#b04aff' },
    ghost: { c: ['#8a96b0', '#a8b4cc', '#c4cee0', '#dce4f0', '#eef2f8', '#f8faff', '#ffffff'], alpha: true },
    chocolate: { c: ['#1e0c04', '#3a1a0a', '#5a2c14', '#7a4020', '#9a5a32', '#c08050', '#e0b090'] },
    candy: { c: ['#7a1a4a', '#b02a6a', '#e04a90', '#ff7ab0', '#ffa8cc', '#ffd8e8', '#ffffff'], stripes: true },
    slime: { c: ['#1a4a10', '#2a7020', '#3a9a2e', '#5ac048', '#86dc70', '#bff0a8', '#ffffff'], spark: 0.04 },
    neon: { c: ['#001a1a', '#003a3a', '#006a6a', '#00a8a8', '#00e0e0', '#7affff', '#ffffff'], spark: 0.02 },
    zombie: { tint: '#5a8a3a', k: 0.55 }, frozen: { tint: '#9ad0f0', k: 0.45, spark: 0.05 }, toxic: { tint: '#7aff3a', k: 0.5 }
  };
  L.MATS = MATS;
  L.material = function (src, kind, seed) {
    const M = MATS[kind]; if (!M) return src;
    const c = MC.canvas(64, 64), x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, 64, 64), d = im.data, s = MC.hash(String(seed || kind)) >>> 0;
    const pal = M.c ? M.c.map(toRGB) : null;
    for (let i = 0; i < 4096; i++) {
      const k = i * 4; if (!d[k + 3]) continue;
      const px = i % 64, py = (i / 64) | 0;
      let lum = (0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]) / 255;
      let col;
      if (M.fire) { const v = clamp(lum * 0.8 + nz(s, px, py >> 1, 41) * 0.35, 0, 0.999); col = toRGB(FIRE[Math.floor(v * FIRE.length)]); }
      else if (M.rainbow) { const hu = ((py % 32) / 32 + px / 128) % 1; col = MC.hsv2rgb(Math.round(hu * 12) / 12, 0.7, 0.5 + lum * 0.5); }
      else if (M.tint) { col = L.mix([d[k], d[k + 1], d[k + 2]], L.mix(M.tint, [lum * 255, lum * 255, lum * 255], 0.4), M.k); }
      else {
        let t = 0.35 + lum * 5; if (M.facet) t += (((px + py * 2) % 5) === 0 ? 1 : 0) - (((px + py) % 7) === 3 ? 0.8 : 0);
        col = pal[clamp(Math.round(t), 0, 6)];
        if (M.lava && nz(s, px, py, 42) < 0.1) col = toRGB(nz(s, px, py, 43) < 0.4 ? '#ffd23a' : '#ff6a12');
        if (M.stars && nz(s, px, py, 44) < 0.05) col = toRGB('#ffffff');
        if (M.stripes && (px + py) % 6 < 2) col = L.lt(col, 0.5);
        if (M.crack && nz(s, px >> 1, py, 45) < 0.06) col = toRGB('#ffffff');
      }
      if (M.spark && nz(s, px, py, 46) < M.spark) col = L.lt(col, 0.75);
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2];
    }
    if (M.glowEyes) { const [u, v] = SK.rect('head', 'front'); for (const [ex, ey] of [[1, 4], [2, 4], [5, 4], [6, 4]]) { const k = ((v + ey) * 64 + u + ex) * 4; const g = toRGB(M.glowEyes); d[k] = g[0]; d[k + 1] = g[1]; d[k + 2] = g[2]; d[k + 3] = 255; } }
    x.putImageData(im, 0, 0); return c;
  };
  L.MAT_NAMES = { gold: 'Золотой', diamond: 'Алмазный', emerald: 'Изумрудный', ruby: 'Рубиновый', amethyst: 'Аметистовый', ice: 'Ледяной', fire: 'Огненный', lava: 'Лавовый', iron: 'Железный', netherite: 'Незеритовый', obsidian: 'Обсидиановый', copper: 'Медный', rainbow: 'Радужный', galaxy: 'Космический', shadow: 'Теневой', ghost: 'Призрачный', chocolate: 'Шоколадный', candy: 'Конфетный', slime: 'Слизневый', neon: 'Неоновый', zombie: 'Зомби', frozen: 'Замёрзший', toxic: 'Ядовитый' };

  // ---------- «полировка» старых скинов SK.make: та же светотень по граням поверх готовой картинки ----------
  L.polish = function (canvas) {
    const x = canvas.getContext('2d'), im = x.getImageData(0, 0, 64, 64), d = im.data;
    for (const part of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of ALL) {
      const [u, v, w, h] = SK.rect(part, f);
      for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
        const k = ((v + y) * 64 + u + xx) * 4; if (!d[k + 3]) continue;
        let t = shadeT(part, f, xx, y, w, h); if (part === 'head' && f === 'front') t = 0;
        if (!t) continue;
        const c = t > 0 ? L.dk([d[k], d[k + 1], d[k + 2]], t * 0.13) : L.lt([d[k], d[k + 1], d[k + 2]], -t * 0.12);
        d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
      }
    }
    x.putImageData(im, 0, 0); return canvas;
  };

  // ---------- общий вход: скин по описанию породы ----------
  L.BREEDS = {};
  L.make = function (spec) {
    const fn = L.BREEDS[spec.lib]; if (!fn) return null;
    const P = new Pix(spec.seed || (spec.lib + JSON.stringify(spec.v || {})));
    try { fn(P, spec.v || {}, spec); } catch (e) { console.error('skin', spec.lib, e); }
    // нижний слой скина в Minecraft должен быть без дырок: пустые пиксели берут цвет соседа
    for (const part of ['head', 'body', 'rarm', 'larm', 'rleg', 'lleg']) for (const f of ALL) { const [w, h] = P.size(part, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!P.get(part, f, x, y)) P.put(part, f, x, y, P.get(part, f, x - 1, y) || P.get(part, f, x, y - 1) || P.get(part, f, x + 1, y) || P.get(part, f, x, y + 1) || '#2a2a30'); }
    let c = P.done();
    if (spec.mat) c = L.material(c, spec.mat, spec.lib);
    return c;
  };
})();
