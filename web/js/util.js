'use strict';
// MC HUB — общие помощники: случайные числа, zip, uuid, цвета, иконки, логотип, фон.
const MC = window.MC = {};
MC.VERSION = '2.0.15';
MC.SITE = 'https://vamshopkz.github.io/mc-hub/';
MC.REPO = 'https://github.com/vamshopkz/mc-hub';
MC.APK = 'https://github.com/vamshopkz/mc-hub/releases/latest/download/MCHub.apk';
MC.native = window.MCHubNative || null; // есть только внутри Android-приложения
MC.isApp = !!MC.native;

MC.hash = function (str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
MC.rng = function (seed) {
  let a = (typeof seed === 'string' ? MC.hash(seed) : seed) >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
// плавный шум 2D
MC.noise = function (seed) {
  const r = MC.rng(seed + '#n'); const g = new Float32Array(512);
  for (let i = 0; i < 512; i++) g[i] = r();
  const h = (a, b) => g[(((a * 73856093) ^ (b * 19349663)) >>> 0) & 511];
  const s = t => t * t * (3 - 2 * t);
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
};
MC.fbm = function (n, x, y, oct = 4) {
  let v = 0, a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { v += n(x * f, y * f) * a; s += a; a *= 0.5; f *= 2; }
  return v / s;
};

// ---------- zip (без сжатия) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
MC.crc32 = function (u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
MC.zip = function (files) {
  const enc = new TextEncoder(); const parts = [], central = []; let offset = 0;
  const d = new Date();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = MC.crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    parts.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((s, a) => s + a.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  const all = parts.concat(central, [new Uint8Array(end.buffer)]);
  const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
};
MC.uuid = function (key) {
  const r = MC.rng(key + '#uuid'); const b = [];
  for (let i = 0; i < 16; i++) b.push(Math.floor(r() * 256));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map(x => x.toString(16).padStart(2, '0')).join('');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
};
MC.b64 = function (u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
MC.unb64 = function (b) { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
MC.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
MC.canvasPNG = c => MC.unb64(c.toDataURL('image/png').split(',')[1]);

MC.store = {
  get(k, d) { try { const v = localStorage.getItem('mchub.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mchub.' + k, JSON.stringify(v)); } catch (e) { } }
};
MC.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
MC.fmtMB = function (mb) { const v = Math.round(mb * 10) / 10; return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)) + ' MB'; };
MC.fmtCount = function (n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
};

// ---------- цвета ----------
MC.hex = function (h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
MC.toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
MC.shade = function (hex, f) {
  const [r, g, b] = MC.hex(hex);
  return f >= 0 ? MC.toHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f) : MC.toHex(r * (1 + f), g * (1 + f), b * (1 + f));
};
MC.hsv2rgb = function (h, s, v) {
  const i = Math.floor(h * 6) % 6, f = h * 6 - Math.floor(h * 6), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  return m.map(x => Math.round(x * 255));
};
MC.rgb2hsv = function (r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; if (h < 0) h += 1; }
  return [h, mx ? d / mx : 0, mx];
};

// ---------- иконки (SVG) ----------
const IC = {
  search: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15.5 15.5l5 5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  download: '<path d="M12 3.5v11m0 0l-4.5-4.5M12 14.5l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 16.5v2.2c0 1 .8 1.8 1.8 1.8h11.4c1 0 1.8-.8 1.8-1.8v-2.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  user: '<circle cx="12" cy="8.2" r="4.3" fill="currentColor"/><path d="M3.8 20.5c.6-4.2 4-6.6 8.2-6.6s7.6 2.4 8.2 6.6c.1.6-.4 1-1 1H4.8c-.6 0-1.1-.4-1-1z" fill="currentColor"/>',
  pause: '<rect x="5.5" y="3.5" width="4.6" height="17" rx="2.3" fill="currentColor"/><rect x="13.9" y="3.5" width="4.6" height="17" rx="2.3" fill="currentColor"/>',
  play: '<path d="M7 4.3v15.4c0 .9 1 1.4 1.7.9l11.2-7.7c.6-.4.6-1.3 0-1.7L8.7 3.4C8 2.9 7 3.4 7 4.3z" fill="currentColor"/>',
  check: '<circle cx="12" cy="12" r="9.3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7.6 12.3l3 3 5.8-6.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  share: '<circle cx="18" cy="5.5" r="2.8" fill="currentColor"/><circle cx="6" cy="12" r="2.8" fill="currentColor"/><circle cx="18" cy="18.5" r="2.8" fill="currentColor"/><path d="M8.4 10.7l7.2-3.9M8.4 13.3l7.2 3.9" stroke="currentColor" stroke-width="2.2"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  back: '<path d="M15 4.5L7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  brush: '<path d="M19.6 3.6c.6.6.6 1.5 0 2.1l-7.4 8.1-2.1-2.1 8.1-7.4c.6-.6 1.5-.6 1.4-.7z" fill="currentColor"/><path d="M9.1 12.8l2.2 2.2c-.3 2.6-2.2 4.9-6.8 5 1.2-1.3 1-2.6 1.3-3.8.4-1.7 1.8-3.1 3.3-3.4z" fill="currentColor"/>',
  eraser: '<path d="M14.6 3.9l5.5 5.5c.7.7.7 1.8 0 2.5l-7.6 7.6H8.1l-4.2-4.2c-.7-.7-.7-1.8 0-2.5l8.2-8.9c.7-.7 1.8-.7 2.5 0z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.6 9.6l5.8 5.8M12 19.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  fill: '<path d="M10.5 3.5l8 8-6.7 6.7c-.8.8-2 .8-2.8 0L3.8 13c-.8-.8-.8-2 0-2.8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 12.2h13.6" stroke="currentColor" stroke-width="2"/><path d="M20 14.5c1 1.5 1.6 2.6 1.6 3.4a1.6 1.6 0 01-3.2 0c0-.8.6-1.9 1.6-3.4z" fill="currentColor"/>',
  picker: '<path d="M17.8 3.2a2.4 2.4 0 013.4 3.4l-2.6 2.6.9.9-1.7 1.7-5.8-5.8 1.7-1.7.9.9z" fill="currentColor"/><path d="M12.3 8.4l3.3 3.3-7.6 7.6-3.9.9.9-3.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  undo: '<path d="M8.5 6.5L4.5 10.5l4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 10.5h9a5 5 0 010 10h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  redo: '<path d="M15.5 6.5l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 10.5h-9a5 5 0 000 10h3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.2-1.6-1.2-2.8 0-1 .8-1.6 1.8-1.6h2.3A4.3 4.3 0 0021 10.6C21 6.4 17 3 12 3z" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="7.5" cy="11" r="1.6" fill="currentColor"/><circle cx="10" cy="7" r="1.6" fill="currentColor"/><circle cx="14.5" cy="7" r="1.6" fill="currentColor"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M6.5 6.5l.8 12.2c.1 1 .9 1.8 1.9 1.8h5.6c1 0 1.8-.8 1.9-1.8l.8-12.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  edit: '<path d="M15.2 4.3l4.5 4.5L9 19.5l-5.1.9.9-5.1z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M13 6.5l4.5 4.5" stroke="currentColor" stroke-width="2.2"/>',
  link: '<path d="M10 14a4.2 4.2 0 006 0l3-3a4.2 4.2 0 00-6-6l-1.2 1.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M14 10a4.2 4.2 0 00-6 0l-3 3a4.2 4.2 0 006 6l1.2-1.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 5.5V5a1.5 1.5 0 00-1.5-1.5H5A1.5 1.5 0 003.5 5v9A1.5 1.5 0 005 15.5h.5" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  whatsapp: '<path d="M12 2.8a9.1 9.1 0 00-7.9 13.7L2.9 21l4.6-1.2A9.1 9.1 0 1012 2.8z" fill="currentColor"/><path d="M8.6 7.3c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.2.3 0 .6.8 1.4 1.9 2.4 3.3 3 .3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.4.4 0 .7-.3 1.4-.9 1.8-.7.5-1.6.6-2.6.3-3.2-1-5.6-3.4-6.6-6.4-.3-1.1-.1-2.1.4-2.8z" fill="#1fa855"/>',
  telegram: '<path d="M20.6 4.3L3.4 11c-.9.4-.9 1.6.1 1.9l4.3 1.4 1.7 5.2c.2.7 1.1.9 1.6.4l2.4-2.2 4.4 3.3c.6.5 1.5.1 1.7-.7l2.9-14.2c.2-.9-.7-1.6-1.6-1.3z" fill="currentColor"/><path d="M8.3 14.1l9-6.7-6.9 7.9-.4 3.5z" fill="#1d7fc2"/>',
  more: '<circle cx="5.5" cy="12" r="2.2" fill="currentColor"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="18.5" cy="12" r="2.2" fill="currentColor"/>',
  layers: '<path d="M12 3.5l8.5 4.6L12 12.7 3.5 8.1z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M3.5 12l8.5 4.6 8.5-4.6M3.5 15.9l8.5 4.6 8.5-4.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>',
  save: '<path d="M5 3.5h11.5l3.5 3.5v11.5c0 1.1-.9 2-2 2H5c-1.1 0-2-.9-2-2v-13c0-1.1.9-2 2-2z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M7.5 3.5v5h8v-5M7 20.5v-6.5h10v6.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="9" cy="9.5" r="1.8" fill="currentColor"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>',
  cube: '<path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3.8 7.4L12 12l8.2-4.6M12 12v9.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 10.8v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.4" fill="currentColor"/>',
  android: '<path d="M6.5 9.5h11v8c0 .8-.7 1.5-1.5 1.5H8c-.8 0-1.5-.7-1.5-1.5z" fill="currentColor"/><path d="M6.5 8.5a5.5 5.5 0 0111 0z" fill="currentColor"/><path d="M8.5 3.5l1.2 2M15.5 3.5l-1.2 2M4 10v5M20 10v5M9.5 19v2.5M14.5 19v2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  github: '<path d="M12 2.8a9.3 9.3 0 00-2.9 18.1c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.1-1.2-3.1-1.2-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.4 2.2 1 2.7.8.1-.6.3-1 .6-1.2-2.1-.2-4.2-1-4.2-4.6 0-1 .4-1.9 1-2.5-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a8.8 8.8 0 014.7 0c1.8-1.2 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.5 0 3.6-2.2 4.4-4.2 4.6.3.3.6.9.6 1.8v2.6c0 .3.2.6.6.5A9.3 9.3 0 0012 2.8z" fill="currentColor"/>',
  rotate: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M19.5 4.5v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  mic: '<rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5v4M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  sparkle: '<path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" fill="currentColor"/>',
  hand: '<path d="M8.5 11V5.3a1.5 1.5 0 013 0V10m0-.5V4a1.5 1.5 0 013 0v6m0-.5V5.5a1.5 1.5 0 013 0v8c0 4-2.6 7-6.5 7-2.7 0-4.2-1.3-5.6-3.4L4.1 13a1.6 1.6 0 012.6-1.8l1.8 2.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
};
MC.icon = function (name, size = 24, cls = '') {
  return '<svg class="ic ' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[name] || '') + '</svg>';
};

// ---------- логотип «MC HUB»: объёмные неоновые буквы из блоков ----------
MC.logo = function (hCss) {
  const L = {
    M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'],
    C: ['XXXX', 'X...', 'X...', 'X...', 'XXXX'],
    H: ['X..X', 'X..X', 'XXXX', 'X..X', 'X..X'],
    U: ['X..X', 'X..X', 'X..X', 'X..X', 'XXXX'],
    B: ['XXX.', 'X..X', 'XXXX', 'X..X', 'XXX.']
  };
  const cells = new Set(); let cx = 0;
  for (const ch of ['M', 'C', ' ', 'H', 'U', 'B']) {
    if (ch === ' ') { cx += 1; continue; }
    const g = L[ch];
    for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === 'X') cells.add((cx + x) + ',' + y);
    cx += g[0].length + 1;
  }
  const gw = cx - 1, gh = 5, dpr = 3;
  const cs = hCss * dpr / (gh + 2.1);
  const ex = cs * 0.62, ey = cs * 0.5, pad = cs * 0.8;
  const W = Math.ceil(gw * cs + ex + pad * 2), H = Math.ceil(gh * cs + ey + pad * 2);
  const c = MC.canvas(W, H), x = c.getContext('2d');
  const ox = pad + ex, oy = pad;
  const list = [...cells].map(k => k.split(',').map(Number));
  const segs = [];
  for (const [i, j] of list) {
    if (!cells.has(i + ',' + (j - 1))) segs.push([i, j, i + 1, j]);
    if (!cells.has(i + ',' + (j + 1))) segs.push([i, j + 1, i + 1, j + 1]);
    if (!cells.has((i - 1) + ',' + j)) segs.push([i, j, i, j + 1]);
    if (!cells.has((i + 1) + ',' + j)) segs.push([i + 1, j, i + 1, j + 1]);
  }
  const vh = new Map();
  for (const s of segs) for (const p of [[s[0], s[1]], [s[2], s[3]]]) {
    const k = p[0] + ',' + p[1]; const o = vh.get(k) || { h: 0, v: 0 };
    if (s[1] === s[3]) o.h++; else o.v++; vh.set(k, o);
  }
  const corners = [...vh.entries()].filter(([, o]) => o.h && o.v).map(([k]) => k.split(',').map(Number));
  const P = (i, j, dx = 0, dy = 0) => [ox + i * cs + dx, oy + j * cs + dy];
  const path = (dx, dy) => { x.beginPath(); for (const s of segs) { const a = P(s[0], s[1], dx, dy), b = P(s[2], s[3], dx, dy); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } };
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let t = 1; t >= 0.05; t -= 0.05) {
    x.fillStyle = t > 0.95 ? '#1a0731' : '#22093d';
    for (const [i, j] of list) { const p = P(i, j, -ex * t, ey * t); x.fillRect(p[0], p[1], cs + 0.6, cs + 0.6); }
  }
  x.shadowColor = '#b44dff'; x.shadowBlur = cs * 0.5; x.strokeStyle = '#9a45f0'; x.lineWidth = cs * 0.085;
  path(-ex, ey); x.stroke();
  x.beginPath(); for (const [i, j] of corners) { const a = P(i, j), b = P(i, j, -ex, ey); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke();
  x.shadowBlur = 0; x.fillStyle = '#2b0b4d';
  for (const [i, j] of list) { const p = P(i, j); x.fillRect(p[0] - 0.3, p[1] - 0.3, cs + 0.6, cs + 0.6); }
  x.shadowColor = '#c25cff'; x.shadowBlur = cs * 0.9; x.strokeStyle = '#cf7dff'; x.lineWidth = cs * 0.17; path(0, 0); x.stroke();
  x.shadowBlur = cs * 0.25; x.strokeStyle = '#fff0ff'; x.lineWidth = cs * 0.075; path(0, 0); x.stroke();
  return { url: c.toDataURL(), w: W / dpr, h: H / dpr };
};

// ---------- космический фон с пиксельной туманностью ----------
MC.drawBG = function (canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(320, window.innerWidth), H = Math.max(480, window.innerHeight);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const cw = canvas.width, chh = canvas.height, x = canvas.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, chh);
  g.addColorStop(0, '#0a0517'); g.addColorStop(0.55, '#130a29'); g.addColorStop(1, '#0a0716');
  x.fillStyle = g; x.fillRect(0, 0, cw, chh);
  const glow = (gx, gy, r, col) => { const rg = x.createRadialGradient(gx, gy, 0, gx, gy, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, cw, chh); };
  glow(cw * 0.78, chh * 0.32, Math.max(cw, chh) * 0.42, 'rgba(125,40,200,.30)');
  glow(cw * 0.12, chh * 0.68, Math.max(cw, chh) * 0.38, 'rgba(50,60,200,.24)');
  const pw = 72, ph = Math.max(40, Math.round(72 * H / W));
  const lc = MC.canvas(pw, ph), lx = lc.getContext('2d'), im = lx.createImageData(pw, ph), n = MC.noise('nebula');
  const clouds = [[0.74, 0.33, 0.33, [150, 70, 230]], [0.18, 0.66, 0.3, [70, 80, 220]], [0.55, 0.85, 0.22, [120, 50, 200]]];
  for (let y = 0; y < ph; y++) for (let xx = 0; xx < pw; xx++) {
    const u = xx / pw, v = y / ph * (ph / pw);
    let best = 0, col = null;
    for (const [cxx, cyy, rr, cc] of clouds) {
      const dx = u - cxx, dy = (y / ph - cyy) * (ph / pw);
      const fall = Math.max(0, 1 - Math.hypot(dx, dy) / rr);
      const val = fall * (0.35 + 0.9 * MC.fbm(n, u * 5 + cxx * 9, v * 5 + cyy * 7, 4));
      if (val > best) { best = val; col = cc; }
    }
    const a = best > 0.42 ? Math.min(0.55, Math.round((best - 0.42) * 6) * 0.09 + 0.08) : 0;
    const i = (y * pw + xx) * 4;
    if (a > 0) { im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = a * 255; }
  }
  lx.putImageData(im, 0, 0);
  x.imageSmoothingEnabled = false; x.drawImage(lc, 0, 0, cw, chh);
  const r = MC.rng('stars'), s = Math.max(1, Math.round(dpr * 1.4));
  for (let i = 0; i < W * H / 1500; i++) {
    x.fillStyle = 'rgba(' + (200 + Math.floor(r() * 55)) + ',' + (200 + Math.floor(r() * 55)) + ',255,' + (0.18 + r() * 0.6).toFixed(2) + ')';
    const sz = s * (r() < 0.1 ? 2 : 1);
    x.fillRect(Math.floor(r() * cw / sz) * sz, Math.floor(r() * chh / sz) * sz, sz, sz);
  }
};
