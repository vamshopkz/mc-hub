'use strict';
// «ИИ MC HUB» — умные скины (без интернета). Разбирает фразу на «кто» (блогер, моб Minecraft, скин из каталога, профессия)
// + «из чего / какой» (золото, алмаз, лёд, огонь, радуга, цвет…) + «с чем» (шапка, корона, очки, меч…) + «во что одет».
// Настоящие скины блогеров берёт пиксель в пиксель и перекрашивает по яркости каждого пикселя — тени и блики остаются,
// глаза остаются узнаваемыми. Мобов рисует сам, по пикселям. Ничего не добавляет, о чём не просили.
(function () {
  const AI = MC.ai, SK = MC.skins;
  if (!AI || !SK) return;
  const MAKE = SK.make;
  const FACES = ['top', 'bottom', 'right', 'front', 'left', 'back'], SIDES = ['front', 'back', 'left', 'right'];
  const OVER = p => SK.OVER[p];
  const ALLP = SK.BASE.concat(SK.BASE.map(p => SK.OVER[p]));
  const ISOVER = new Set(SK.BASE.map(p => SK.OVER[p]));
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
  const HX = c => typeof c === 'string' ? MC.hex(c) : c;
  const lum = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const WHITE = [255, 255, 255];
  const hh = (u, v, s) => { let h = Math.imul(u + 1, 374761393) ^ Math.imul(v + 7, 668265263) ^ Math.imul((s | 0) + 3, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const ntext = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  function ramp(stops, t) { t = t < 0 ? 0 : t > 1 ? 1 : t; const n = stops.length - 1, p = t * n, i = Math.min(n - 1, Math.floor(p)); return mix(HX(stops[i]), HX(stops[i + 1]), p - i); }

  // ---------- рисование прямо в пикселях ----------
  function G(im) {
    const d = im.data;
    const g = {
      d,
      get: (u, v) => { const i = (v * 64 + u) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; },
      set(u, v, c, a) {
        if (u < 0 || v < 0 || u > 63 || v > 63) return; const i = (v * 64 + u) * 4;
        if (c == null) { d[i + 3] = 0; return; }
        c = HX(c); d[i] = cl(c[0]); d[i + 1] = cl(c[1]); d[i + 2] = cl(c[2]); d[i + 3] = a == null ? 255 : a;
      },
      at(p, f, x, y) { const r = SK.rect(p, f); return x < 0 || y < 0 || x >= r[2] || y >= r[3] ? null : [r[0] + x, r[1] + y]; },
      pf(p, f, x, y, c, a) { const q = g.at(p, f, x, y); if (q) g.set(q[0], q[1], c, a); },
      gf(p, f, x, y) { const q = g.at(p, f, x, y); return q ? g.get(q[0], q[1]) : null; },
      face(p, f, fn) {
        const [u, v, w, h] = SK.rect(p, f);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const c = fn(x, y, w, h, u + x, v + y); if (c === undefined) continue;
          if (c === null) g.set(u + x, v + y, null); else g.set(u + x, v + y, c, Array.isArray(c) && c.length === 4 ? c[3] : undefined);
        }
      },
      part(p, fn) { for (const f of FACES) g.face(p, f, (x, y, w, h, U, V) => fn(f, x, y, w, h, U, V)); },
      band(p, y0, y1, c) {
        for (const f of SIDES) { const [, , w, h] = SK.rect(p, f); for (let y = y0; y <= y1 && y < h; y++) for (let x = 0; x < w; x++) { const cc = typeof c === 'function' ? c(f, x, y, w) : c; if (cc !== undefined) g.pf(p, f, x, y, cc, Array.isArray(cc) && cc.length === 4 ? cc[3] : undefined); } }
      },
      map(p, f, rows, pal, x0, y0, eyes, eyeChars) {
        rows.forEach((row, y) => {
          for (let x = 0; x < row.length; x++) {
            const ch = row[x]; if (ch === '.' || pal[ch] === undefined) continue;
            const q = g.at(p, f, (x0 || 0) + x, (y0 || 0) + y); if (!q) continue;
            g.set(q[0], q[1], pal[ch]);
            if (eyes && eyeChars && eyeChars.indexOf(ch) >= 0) eyes.add(q[0] + q[1] * 64);
          }
        });
      }
    };
    return g;
  }
  function img(src) { const c = MC.canvas(64, 64), x = c.getContext('2d'); if (src) x.drawImage(src, 0, 0); const im = x.getImageData(0, 0, 64, 64); return { c, x, im, g: G(im) }; }
  function eachPx(g, fn, parts) {
    for (const p of parts || ALLP) for (const f of FACES) {
      const [u, v, w, h] = SK.rect(p, f), over = ISOVER.has(p);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = g.get(u + x, v + y); if (c[3]) fn(u + x, v + y, c, p, f, x, y, w, h, over); }
    }
  }
  const KF = { top: 1.1, bottom: 0.76, front: 1, back: 0.9, left: 0.95, right: 0.95 };
  const shadeAt = (c, f, x, y, w, h) => { let k = KF[f]; if (f !== 'top' && f !== 'bottom') k *= 1.05 - 0.13 * (h > 1 ? y / (h - 1) : 0); if (x === 0 || x === w - 1) k *= 0.96; return mul(c, k); };
  function shadeBase(g, keep) {
    for (const p of SK.BASE) for (const f of FACES) g.face(p, f, (x, y, w, h, U, V) => {
      if (keep && keep.has(U + V * 64)) return undefined;
      const c = g.get(U, V); if (!c[3]) return undefined;
      return shadeAt(c, f, x, y, w, h);
    });
  }
  const nzF = (hex, n, r) => { const c = HX(hex); return () => { const k = (r() * 2 - 1) * n; return [c[0] + k, c[1] + k, c[2] + k]; }; };
  const nz3 = (c, r, n) => { c = HX(c); const k = (r() * 2 - 1) * (n || 6); return [c[0] + k, c[1] + k, c[2] + k]; };
  const camoF = (pal, w, r) => () => { const q = r(); let a = 0; for (let i = 0; i < pal.length; i++) { a += w[i]; if (q < a) return HX(pal[i]); } return HX(pal[pal.length - 1]); };

  // ---------- мобы Minecraft: каждый нарисован по пикселям ----------
  const MOBP = {
    creeper(g, r, E) {
      const c = camoF(['#0e8a0e', '#17b017', '#52cf47', '#0a6a0a', '#86de7c', '#2e9a29'], [0.25, 0.25, 0.16, 0.14, 0.06, 0.14], r);
      for (const p of SK.BASE) g.part(p, c);
      for (const p of ['rleg', 'lleg']) g.band(p, 11, 11, () => mul(c(), 0.7));
      g.map('head', 'front', ['........', '........', '.KK..KK.', '.Kk..kK.', '...KK...', '..KkkK..', '..KkkK..', '..K..K..'], { K: '#0b0b0b', k: '#203520' }, 0, 0, E, 'Kk');
    },
    zombie(g, r, E, NZ, o) {
      o = Object.assign({ skin: '#4c8a3a', hair: '#2e5a22', shirt: '#00a0a4', pants: '#3d3a9e', shoes: '#4a4a4a', eye: '#111611', mouth: '#24401c' }, o || {});
      const sk = nzF(o.skin, 9, r), sh = nzF(o.shirt, 8, r), pa = nzF(o.pants, 8, r), hr = nzF(o.hair, 8, r), so = nzF(o.shoes, 6, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', sh);
      for (const p of ['rarm', 'larm']) { g.band(p, 0, 3, sh); g.face(p, 'top', sh); }
      for (const p of ['rleg', 'lleg']) { g.part(p, pa); g.band(p, 10, 11, so); g.face(p, 'bottom', so); }
      for (const f of SIDES) { const w = SK.rect('body', f)[2]; for (let x = 0; x < w; x++) if (r() < 0.4) g.pf('body', f, x, 11, sk()); }
      for (let i = 0; i < 7; i++) g.pf('body', r() < 0.5 ? 'front' : 'back', Math.floor(r() * 8), 2 + Math.floor(r() * 8), mul(sh(), 0.7));
      g.face('head', 'top', hr);
      for (const f of SIDES) for (let x = 0; x < 8; x++) { g.pf('head', f, x, 0, hr()); if (f !== 'front' && r() < 0.6) g.pf('head', f, x, 1, hr()); }
      g.map('head', 'front', ['........', '........', '........', '.dd..dd.', '.KK..KK.', '...nn...', '..mmmm..', '........'], { K: o.eye, d: MC.shade(o.skin, -0.18), n: MC.shade(o.skin, -0.1), m: o.mouth }, 0, 0, E, 'K');
    },
    husk(g, r, E, NZ) { MOBP.zombie(g, r, E, NZ, { skin: '#b89c6a', hair: '#8a7448', shirt: '#7a5a3a', pants: '#5a4a2e', shoes: '#4a3a24', eye: '#2a1e10', mouth: '#5a4628' }); },
    drowned(g, r, E, NZ) { MOBP.zombie(g, r, E, NZ, { skin: '#4a9e9a', hair: '#2f6a5a', shirt: '#2f7f86', pants: '#3a5a7a', shoes: '#4a9e9a', eye: '#8af6ff', mouth: '#245a58' }); },
    drowned_over(g, r) { const k1 = [61, 125, 46], k2 = [46, 106, 34]; g.part('hat', (f, x, y) => f === 'top' ? (r() < 0.7 ? (r() < 0.5 ? k1 : k2) : undefined) : f === 'bottom' || f === 'front' ? undefined : y < 7 && r() < 0.55 ? (r() < 0.5 ? k1 : k2) : undefined); },
    skeleton(g, r, E, NZ, o) {
      o = o || {};
      const dk = !!o.dark, bone = nzF(o.bone || (dk ? '#2e2e2e' : '#c8c8c8'), 6, r), gap = nzF(o.gap || (dk ? '#0e0e0e' : '#3a3a3a'), 4, r);
      for (const p of SK.BASE) g.part(p, bone);
      g.face('body', 'front', (x, y) => (y % 2 === 1 && y < 9 && x > 0 && x < 7) || x === 3 || x === 4 || y >= 10 ? bone() : gap());
      g.face('body', 'back', (x, y) => x === 3 || x === 4 || (y % 3 === 1 && y < 9 && x > 1 && x < 6) || y >= 10 ? bone() : gap());
      for (const f of ['left', 'right']) g.face('body', f, (x, y) => (y % 2 === 1 && y < 9) || y >= 10 ? bone() : gap());
      for (const p of ['rarm', 'larm', 'rleg', 'lleg']) for (const f of SIDES) g.face(p, f, x => x === 1 || x === 2 ? bone() : gap());
      g.map('head', 'front', ['........', '........', '........', '.KK..KK.', '.KK..KK.', '...kk...', '.tTtTtT.', '........'], { K: dk ? '#050505' : '#262626', k: dk ? '#141414' : '#5a5a5a', t: dk ? '#1a1a1a' : '#8a8a8a', T: dk ? '#3a3a3a' : '#e2e2e2' }, 0, 0, E, 'K');
    },
    wither_skeleton(g, r, E, NZ) { MOBP.skeleton(g, r, E, NZ, { dark: true }); },
    stray(g, r, E, NZ) { MOBP.skeleton(g, r, E, NZ, { bone: '#a9b4b8', gap: '#3a4448' }); },
    stray_over(g, r) {
      const c1 = [95, 110, 114];
      for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) g.part(OVER(p), (f) => f !== 'top' && f !== 'bottom' && r() < 0.45 ? mul(c1, 0.85 + r() * 0.3) : undefined);
      g.part('hat', (f, x, y) => (f === 'top' || (f !== 'bottom' && f !== 'front' && y < 3)) && r() < 0.7 ? mul(c1, 0.85 + r() * 0.3) : undefined);
    },
    wither(g, r, E, NZ) {
      MOBP.skeleton(g, r, E, NZ, { dark: true, bone: '#2c2c2c', gap: '#101010' }); E.clear();
      g.map('head', 'front', ['........', '........', '........', '.KK..KK.', '.Kw..wK.', '........', '.tTtTtT.', '........'], { K: '#050505', w: '#dcdcdc', t: '#121212', T: '#3a3a3a' }, 0, 0, E, 'Kw');
    },
    enderman(g, r, E) {
      const bl = () => { const v = 14 + r() * 12; return r() < 0.05 ? [v + 16, v, v + 24] : [v, v, v + 3]; };
      for (const p of SK.BASE) g.part(p, bl);
      g.map('head', 'front', ['........', '........', '........', '.q....q.', 'pPp..pPp', '.q....q.', '........', '........'], { P: '#f0a0ff', p: '#c000f0', q: '#3a0c44' }, 0, 0, E, 'Pp');
    },
    pig(g, r, E) {
      const pk = nzF('#f0a2a2', 7, r); for (const p of SK.BASE) g.part(p, pk);
      const hoof = nzF('#b06868', 5, r);
      for (const p of ['rleg', 'lleg', 'rarm', 'larm']) g.band(p, 10, 11, hoof);
      for (const p of ['rleg', 'lleg']) g.face(p, 'bottom', hoof);
      const belly = nzF('#f6b8b8', 5, r); g.face('body', 'front', (x, y) => x > 1 && x < 6 && y > 3 ? belly() : undefined);
      g.map('head', 'front', ['........', '........', '........', '.WK..KW.', '..SSSS..', '..nSSn..', '..SSSS..', '........'], { W: '#ffffff', K: '#1a1010', S: '#f9c8c8', n: '#8a4a4a' }, 0, 0, E, 'WK');
    },
    slime(g, r, E) {
      const in1 = nzF('#4aa63c', 7, r); for (const p of SK.BASE) g.part(p, in1);
      const core = nzF('#37862c', 5, r); g.face('body', 'front', (x, y) => x > 1 && x < 6 && y > 2 && y < 9 ? core() : undefined);
      g.map('head', 'front', ['........', '........', '.DD..DD.', '.DL..DL.', '........', '........', '....D...', '........'], { D: '#173a12', L: '#c8ffb8' }, 0, 0, E, 'DL');
    },
    slime_over(g, r) {
      for (const p of SK.BASE) g.part(OVER(p), (f, x, y) => {
        if (p === 'head' && f === 'front' && y >= 2 && y <= 3 && (x === 1 || x === 2 || x === 5 || x === 6)) return undefined;
        const edge = x === 0 || y === 0, c = edge ? [196, 248, 176] : [118, 214, 96];
        return [c[0] + (r() * 2 - 1) * 6, c[1] + (r() * 2 - 1) * 6, c[2], edge ? 200 : 140];
      });
    },
    villager(g, r, E, NZ, o) {
      o = Object.assign({ skin: '#bd8b72', robe: '#6b4a2f', eye: '#2a8a3a', brow: '#3b2414' }, o || {});
      const sk = nzF(o.skin, 6, r), rb = nzF(o.robe, 7, r), sh = nzF('#3e2a1a', 5, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', rb);
      for (const p of ['rarm', 'larm']) { g.band(p, 0, 9, rb); g.face(p, 'top', rb); }
      for (const p of ['rleg', 'lleg']) { g.part(p, rb); g.band(p, 10, 11, sh); g.face(p, 'bottom', sh); }
      g.face('body', 'front', (x, y) => y === 0 && x > 1 && x < 6 ? mul(rb(), 0.75) : x === 3 && y > 0 ? mul(rb(), 0.85) : undefined);
      g.map('head', 'front', ['........', '........', '........', '.bbbbbb.', '.WG..GW.', '...NN...', '...NN...', '...nn...'], { b: o.brow, W: '#ffffff', G: o.eye, N: MC.shade(o.skin, -0.12), n: MC.shade(o.skin, -0.25) }, 0, 0, E, 'WG');
    },
    witch(g, r, E, NZ) {
      MOBP.villager(g, r, E, NZ, { skin: '#b4a07e', robe: '#4b2a5e', eye: '#7a2a9a', brow: '#2a1a1a' }); E.clear();
      g.map('head', 'front', ['........', '........', '........', '.bbbbbb.', '.WP..PW.', '...NN...', '...Ng...', '...NN...'], { b: '#2a1a1a', W: '#ffffff', P: '#7a2a9a', N: '#9a8466', g: '#4a8a2a' }, 0, 0, E, 'WP');
    },
    witch_over(g, r) { const hc = nzF('#2b1d33', 5, r); g.part('hat', (f, x, y) => f === 'top' ? hc() : f === 'bottom' ? undefined : y < 2 ? hc() : y === 2 ? [59, 138, 59] : undefined); g.pf('hat', 'front', 3, 2, '#d8b030'); g.pf('hat', 'front', 4, 2, '#d8b030'); },
    pillager(g, r, E, NZ, o) {
      o = o || {};
      const sk = nzF('#999c9c', 5, r), clo = nzF(o.robe || '#3a3a3e', 6, r), hr = nzF('#1e1e1e', 4, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', clo);
      for (const p of ['rarm', 'larm']) g.band(p, 0, 9, clo);
      for (const p of ['rleg', 'lleg']) { g.part(p, o.robe ? clo : nzF('#5a4232', 6, r)); g.band(p, 10, 11, nzF('#2a2a2a', 4, r)); }
      if (o.trim) { for (let y = 0; y < 12; y++) g.pf('body', 'front', 3, y, o.trim); for (const p of ['rleg', 'lleg']) for (let y = 0; y < 10; y++) g.pf(p, 'front', p === 'rleg' ? 3 : 0, y, o.trim); }
      g.face('head', 'top', hr); for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('head', f, x, 0, hr());
      g.map('head', 'front', ['........', '........', '........', '.bbbbbb.', '.WB..BW.', '...NN...', '...NN...', '...NN...'], { b: '#1e1e1e', W: '#ffffff', B: '#2f5f7a', N: '#878a8a' }, 0, 0, E, 'WB');
    },
    evoker(g, r, E, NZ) { MOBP.pillager(g, r, E, NZ, { robe: '#1e1e22', trim: '#d8a830' }); },
    snowgolem(g, r, E) {
      const sn = nzF('#f2f6f9', 5, r); for (const p of SK.BASE) g.part(p, sn);
      const pa = nzF('#e48d1e', 7, r), pb = nzF('#bd6a0c', 6, r), pt = nzF('#d27c14', 6, r);
      g.part('head', (f, x) => f === 'top' || f === 'bottom' ? pt() : x % 3 === 0 ? pb() : pa());
      for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) g.pf('head', 'top', x, y, '#4d5a1c');
      g.map('head', 'front', ['........', '........', '.KK..KK.', '.KY..YK.', '........', '.KKKKKK.', '.K.KK.K.', '........'], { K: '#2a1404', Y: '#f8d040' }, 0, 0, E, 'KY');
      const st = nzF('#6b4a26', 6, r), kn = nzF('#4e3418', 4, r);
      for (const p of ['rarm', 'larm']) g.part(p, (f, x, y) => y % 4 === 0 && f !== 'top' && f !== 'bottom' ? kn() : st());
      for (const y of [2, 5, 8]) { g.pf('body', 'front', 3, y, '#222222'); g.pf('body', 'front', 4, y, '#222222'); }
    },
    irongolem(g, r, E, NZ) {
      const ir = nzF('#d6d0c4', 7, r); for (const p of SK.BASE) g.part(p, ir);
      const v1 = nzF('#4c8c2c', 5, r), v2 = nzF('#3a7020', 5, r);
      for (const p of ['body', 'rleg', 'lleg', 'rarm']) g.part(p, (f, x, y, w, h, U, V) => NZ(U / 2.2, V / 2.2) > 0.68 && f !== 'top' && f !== 'bottom' ? (r() < 0.5 ? v1() : v2()) : undefined);
      g.face('body', 'front', (x, y) => (x === 2 && y > 2 && y < 6) || (x === 3 && y === 6) ? '#9a948a' : undefined);
      g.map('head', 'front', ['........', '........', '.bbbbbb.', '.RK..KR.', '...NN...', '...NN...', '...NN...', '........'], { b: '#a8a196', R: '#c81e1e', K: '#3a0a0a', N: '#b8b0a2' }, 0, 0, E, 'RK');
    },
    spider(g, r, E) {
      const fur = () => { const v = 40 + r() * 22; return [v + 8, v, v - 4]; }; for (const p of SK.BASE) g.part(p, fur);
      for (const p of ['rarm', 'larm', 'rleg', 'lleg']) g.band(p, 0, 11, (f, x, y) => y % 3 === 2 ? [28, 22, 20] : undefined);
      g.map('head', 'front', ['........', '........', '..r..r..', '.RR..RR.', '........', '.r....r.', '........', '........'], { R: '#d61818', r: '#8a0c0c' }, 0, 0, E, 'Rr');
    },
    cow(g, r, E, NZ) {
      const wt = nzF('#f2f2f2', 5, r), br = nzF('#3b2a1e', 6, r);
      for (const p of SK.BASE) g.part(p, (f, x, y, w, h, U, V) => NZ(U / 3.2, V / 3.2) > 0.55 ? wt() : br());
      for (const p of ['rleg', 'lleg', 'rarm', 'larm']) g.band(p, 10, 11, nzF('#3a3a3a', 5, r));
      g.map('head', 'front', ['h......h', '........', '........', '.WK..KW.', '........', '..SSSS..', '..nSSn..', '..SSSS..'], { h: '#d8d0c0', W: '#ffffff', K: '#101010', S: '#c9a99a', n: '#5a3a32' }, 0, 0, E, 'WK');
    },
    cow_over(g) { for (const x of [0, 7]) { g.pf('hat', 'front', x, 0, '#e8e0d0'); g.pf('hat', 'front', x, 1, '#c8bca8'); g.pf('hat', 'top', x, 7, '#e8e0d0'); } },
    sheep(g, r, E) {
      const wb = nzF('#d8d2ca', 5, r); for (const p of SK.BASE) g.part(p, wb);
      g.map('head', 'front', ['........', '........', '.ssssss.', '.WKssKW.', '.ssssss.', '.ssppss.', '.ssssss.', '..ssss..'], { s: '#e2c6ae', W: '#ffffff', K: '#121212', p: '#e89a9a' }, 0, 0, E, 'WK');
      for (const p of ['rleg', 'lleg']) g.band(p, 6, 11, nzF('#e2c6ae', 5, r));
    },
    sheep_over(g, r) { const wl = () => { const v = 232 + r() * 18; return [v, v, v - 4]; }; for (const p of SK.BASE) g.part(OVER(p), (f, x, y) => { if (p === 'head' && f === 'front' && x > 0 && x < 7 && y > 1) return undefined; if ((p === 'rleg' || p === 'lleg') && f !== 'top' && y > 5) return undefined; return wl(); }); },
    chicken(g, r, E) {
      const wt = nzF('#f6f6f6', 5, r); for (const p of SK.BASE) g.part(p, wt);
      for (const p of ['rarm', 'larm']) g.part(p, nzF('#e2e2e2', 5, r));
      for (const p of ['rleg', 'lleg']) { g.band(p, 6, 11, (f, x) => x === 1 || x === 2 ? [232, 160, 32] : undefined); g.band(p, 11, 11, [214, 140, 24]); }
      g.map('head', 'front', ['........', '........', '........', '.K....K.', '...BB...', '...BB...', '...RR...', '...RR...'], { K: '#101010', B: '#f2a81c', R: '#d82020' }, 0, 0, E, 'K');
    },
    blaze(g, r, E, NZ) {
      const a = nzF('#fff07a', 6, r), b = nzF('#f8c020', 8, r), c = nzF('#e08a10', 8, r);
      for (const p of SK.BASE) g.part(p, (f, x, y, w, h, U, V) => { const n = NZ(U / 2.5, V / 2.5); return n > 0.66 ? a() : n > 0.4 ? b() : c(); });
      for (const p of ['body', 'rarm', 'larm', 'rleg', 'lleg']) g.band(p, 0, 11, (f, x, y) => y % 4 === 3 ? [122, 62, 8] : undefined);
      g.map('head', 'front', ['........', '........', '........', '.KK..KK.', '........', '..kkkk..', '........', '........'], { K: '#2a1406', k: '#6a3008' }, 0, 0, E, 'K');
    },
    ghast(g, r, E) {
      const wt = nzF('#f0f0f0', 4, r); for (const p of SK.BASE) g.part(p, wt);
      for (const p of ['rarm', 'larm', 'rleg', 'lleg']) g.band(p, 0, 11, (f, x) => x % 2 ? [214, 214, 214] : undefined);
      g.map('head', 'front', ['........', '........', '........', '.KK..KK.', '.t....t.', '.t.KK.t.', '...KK...', '........'], { K: '#2a2a2a', t: '#a8b6c0' }, 0, 0, E, 'K');
    },
    piglin(g, r, E) {
      const sk = nzF('#e89c8a', 7, r), le = nzF('#6e4222', 6, r), lp = nzF('#5c3a1e', 6, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', le); g.band('body', 10, 11, nzF('#f2c230', 6, r));
      for (const p of ['rarm', 'larm']) g.band(p, 0, 3, le);
      for (const p of ['rleg', 'lleg']) { g.part(p, lp); g.band(p, 10, 11, nzF('#3a2414', 5, r)); }
      g.map('head', 'front', ['........', '........', '.bb..bb.', '.WK..KW.', '.SSSSSS.', '.SnSSnS.', '.SSSSSS.', '.t....t.'], { b: '#b86a5a', W: '#ffffff', K: '#1a0f0a', S: '#f2b4a2', n: '#6a3426', t: '#f4f0e0' }, 0, 0, E, 'WK');
    },
    piglin_over(g) { g.pf('hat', 'left', 2, 4, '#f5c542'); g.pf('hat', 'right', 5, 4, '#f5c542'); },
    warden(g, r, E) {
      const bs = nzF('#0f3237', 6, r); for (const p of SK.BASE) g.part(p, bs);
      g.map('body', 'front', ['........', '..cccc..', '.c.cc.c.', '.cccccc.', '.c.cc.c.', '..cccc..', '...cc...'], { c: '#2fd6d6' }, 0, 1, E, 'c');
      g.map('head', 'front', ['........', '........', '........', '........', '........', '.mmmmmm.', '.mMMMMm.', '........'], { m: '#0a1c1f', M: '#174448' });
      for (const p of ['rarm', 'larm', 'rleg', 'lleg']) g.band(p, 0, 11, (f, x, y) => y % 5 === 2 && x === 1 ? [23, 80, 84] : undefined);
    },
    warden_over(g) { for (const [x, y] of [[0, 0], [7, 0], [0, 1], [7, 1]]) g.pf('hat', 'front', x, y, '#2fd6d6'); for (const x of [0, 7]) { g.pf('hat', 'top', x, 7, '#2fd6d6'); g.pf('hat', 'top', x, 6, '#1fa8a8'); } },
    allay(g, r, E) {
      const b = nzF('#6ccdf5', 6, r); for (const p of SK.BASE) g.part(p, b);
      for (const p of ['rarm', 'larm']) g.part(p, nzF('#9adcfa', 5, r));
      g.map('head', 'front', ['........', '........', '........', '.KK..KK.', '.KW..WK.', '........', '...mm...', '........'], { K: '#14306a', W: '#cfeaff', m: '#2a5aa0' }, 0, 0, E, 'KW');
    },
    allay_over(g) { g.face('jacket', 'back', (x, y) => (x < 2 || x > 5) && y < 10 ? [230, 246, 255, 170] : undefined); },
    axolotl(g, r, E) {
      const pk = nzF('#f6a2c6', 6, r); for (const p of SK.BASE) g.part(p, pk);
      const be = nzF('#fbc8dc', 4, r); g.face('body', 'front', (x) => x > 1 && x < 6 ? be() : undefined);
      g.map('head', 'front', ['........', '........', '........', '.KP..PK.', '........', '..m..m..', '...mm...', '........'], { K: '#1a0a14', P: '#ffd0e4', m: '#c25a8a' }, 0, 0, E, 'KP');
    },
    axolotl_over(g) { for (const f of ['left', 'right']) for (let y = 1; y < 6; y++) for (const x of [0, 1, 6, 7]) if ((x + y) % 2 === 0) g.pf('hat', f, x, y, y % 2 ? '#e0408a' : '#b02a6a'); },
    fox(g, r, E) {
      const or = nzF('#e2762a', 7, r), wt = nzF('#f6efe6', 4, r), dk = nzF('#3a2a1e', 5, r);
      for (const p of SK.BASE) g.part(p, or);
      g.face('body', 'front', (x, y) => x > 1 && x < 6 && y < 9 ? wt() : undefined);
      for (const p of ['rarm', 'larm']) g.band(p, 9, 11, dk);
      for (const p of ['rleg', 'lleg']) g.band(p, 8, 11, dk);
      g.map('head', 'front', ['O......O', 'OO....OO', '........', '.WK..KW.', '.ssssss.', '.ssKKss.', '..ssss..', '........'], { O: '#3a2618', W: '#ffffff', K: '#101010', s: '#f6efe6' }, 0, 0, E, 'WK');
    },
    wolf(g, r, E) {
      const gr = nzF('#d6d4d0', 6, r), dk = nzF('#a8a49e', 6, r);
      for (const p of SK.BASE) g.part(p, gr);
      g.face('head', 'top', dk); g.face('body', 'back', dk); g.face('head', 'back', dk);
      g.band('body', 0, 0, nzF('#c42a2a', 4, r));
      g.map('head', 'front', ['........', '........', '........', '.WK..KW.', '..ssss..', '..sKKs..', '..sRRs..', '........'], { W: '#ffffff', K: '#141414', s: '#ecebe8', R: '#c84a4a' }, 0, 0, E, 'WK');
    },
    bee(g, r, E) {
      const ye = nzF('#f2c230', 6, r), bk = nzF('#2a2010', 4, r);
      for (const p of SK.BASE) g.part(p, ye);
      g.band('body', 0, 11, (f, x, y) => y % 4 < 2 ? bk() : undefined);
      for (const p of ['rleg', 'lleg']) g.part(p, bk);
      g.map('head', 'front', ['........', '........', '.KK..KK.', '.KW..WK.', '.KK..KK.', '........', '...mm...', '........'], { K: '#1a1208', W: '#6a6a6a', m: '#4a2a10' }, 0, 0, E, 'KW');
    },
    bee_over(g) { g.face('jacket', 'back', (x, y) => (x < 3 || x > 4) && y < 7 ? [216, 240, 255, 170] : undefined); for (const x of [2, 5]) { g.pf('hat', 'front', x, 0, '#1a1208'); g.pf('hat', 'top', x, 7, '#1a1208'); g.pf('hat', 'top', x, 6, '#1a1208'); } },
    frog(g, r, E) {
      const gr = nzF('#6a9a3a', 7, r); for (const p of SK.BASE) g.part(p, gr);
      const be = nzF('#d8d29a', 5, r); g.face('body', 'front', (x, y) => x > 1 && x < 6 && y > 1 ? be() : undefined);
      g.map('head', 'front', ['.EE..EE.', '.EK..KE.', '........', '........', 'mmmmmmmm', '........', '........', '........'], { E: '#f2ecc0', K: '#141414', m: '#3a5a22' }, 0, 0, E, 'EK');
    },
    steve(g, r, E, NZ, o) {
      o = o || {};
      const sk = nzF('#b98a6c', 5, r), hr = nzF('#3b2516', 5, r), sh = nzF('#00a6ad', 6, r), pa = nzF('#3f3a9a', 6, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', sh); for (const p of ['rarm', 'larm']) { g.band(p, 0, 3, sh); g.face(p, 'top', sh); }
      for (const p of ['rleg', 'lleg']) { g.part(p, pa); g.band(p, 10, 11, nzF('#5c5c5c', 4, r)); g.face(p, 'bottom', nzF('#4a4a4a', 4, r)); }
      g.face('head', 'top', hr); for (const f of SIDES) for (let x = 0; x < 8; x++) { g.pf('head', f, x, 0, hr()); if (f !== 'front') g.pf('head', f, x, 1, hr()); }
      for (let x = 0; x < 8; x++) for (let y = 2; y < 6; y++) g.pf('head', 'back', x, y, hr());
      g.map('head', 'front', ['HHHHHHHH', 'H......H', '........', '.WB..BW.', '...nn...', '..m..m..', '..mmmm..', '........'], { H: '#3b2516', W: o.white || '#ffffff', B: o.eye || '#4a3a96', n: '#8a5a40', m: '#5a3a26' }, 0, 0, E, 'WB');
    },
    herobrine(g, r, E, NZ) { MOBP.steve(g, r, E, NZ, { white: '#ffffff', eye: '#ffffff' }); },
    alex(g, r, E) {
      const sk = nzF('#f0c49e', 5, r), hr = nzF('#e2833a', 6, r), sh = nzF('#6aa84a', 6, r), pa = nzF('#6b4b2e', 6, r);
      for (const p of SK.BASE) g.part(p, sk);
      g.part('body', sh); for (const p of ['rarm', 'larm']) { g.band(p, 0, 3, sh); g.face(p, 'top', sh); }
      g.band('body', 0, 0, nzF('#4e8a34', 5, r));
      for (const p of ['rleg', 'lleg']) { g.part(p, pa); g.band(p, 10, 11, nzF('#4a3a2a', 4, r)); }
      g.face('head', 'top', hr); g.face('head', 'back', hr); for (const f of ['left', 'right']) g.face('head', f, hr);
      g.map('head', 'front', ['HHHHHHHH', 'HH....HH', 'H.......', '.WG..GW.', '........', '...mm...', '........', '........'], { H: '#e2833a', W: '#ffffff', G: '#3a8a3a', m: '#c8806a' }, 0, 0, E, 'WG');
    },
    alex_over(g) { for (let y = 2; y < 8; y++) for (const x of [3, 4]) g.pf('hat', 'back', x, y, '#d06e2a'); g.face('jacket', 'back', (x, y) => y < 3 && x > 1 && x < 6 ? [226, 131, 58] : undefined); },
    bear(g, r, E, NZ, o) {
      o = o || { c: '#6a4426', m: '#a8784a' };
      const c = HX(o.c), fu = (f, x) => { const k = (hh(x, 0, 5) * 2 - 1) * 10 + (r() * 2 - 1) * 6; return [c[0] + k, c[1] + k, c[2] + k]; };
      for (const p of SK.BASE) g.part(p, fu);
      g.map('head', 'front', ['e......e', '........', '........', '.KK..KK.', '..mmmm..', '..mKKm..', '..mmmm..', '........'], { e: MC.shade(o.c, -0.3), K: '#111111', m: o.m }, 0, 0, E, 'K');
    },
    polarbear(g, r, E, NZ) { MOBP.bear(g, r, E, NZ, { c: '#f0f0ec', m: '#dcdcd6' }); },
    ghost(g, r, E) {
      const s = nzF('#eef2f8', 4, r); for (const p of SK.BASE) g.part(p, s);
      for (const p of ['rleg', 'lleg']) g.band(p, 10, 11, (f, x, y) => (x + y) % 2 ? [200, 212, 228] : undefined);
      g.map('head', 'front', ['........', '........', '.KK..KK.', '.KK..KK.', '........', '...KK...', '...KK...', '........'], { K: '#14141c' }, 0, 0, E, 'K');
    },
    ghost_over(g) { for (const p of SK.BASE) g.part(OVER(p), (f) => p === 'head' && f === 'front' ? undefined : [255, 255, 255, 90]); },
    mummy(g, r, E) {
      const b1 = nzF('#d8ccb0', 6, r), b2 = nzF('#b8ab8e', 6, r);
      for (const p of SK.BASE) g.part(p, (f, x, y) => (y + (hh(x >> 1, y, 3) < 0.3 ? 1 : 0)) % 3 === 0 ? b2() : b1());
      g.map('head', 'front', ['........', '........', '........', '.KG..GK.', '........', '........', '........', '........'], { K: '#1a1a12', G: '#7aff7a' }, 0, 0, E, 'KG');
    }
  };
  function paintMob(key, seed) {
    const r = MC.rng('mob:' + key + ':' + (seed || '')), NZ = MC.noise('mob' + key), I = img(), E = new Set();
    MOBP[key](I.g, r, E, NZ);
    shadeBase(I.g, E);
    if (MOBP[key + '_over']) MOBP[key + '_over'](I.g, r, E, NZ);
    return { I, eyes: E };
  }

  // ---------- материалы: перекраска по яркости (светотень остаётся) ----------
  const MATS = {
    gold: { m: 'золотой', ins: 'золотым', stops: ['#4a2c04', '#7a4c08', '#b07a10', '#e0a820', '#f6cf48', '#fff0a0'], shine: 1, sparkle: 0.035, color: '#f5c542' },
    diamond: { m: 'алмазный', ins: 'алмазным', stops: ['#0a3a48', '#0f6a78', '#1fa8b8', '#4ad8e0', '#a0f4f4', '#ffffff'], shine: 1, sparkle: 0.05, color: '#4ad8e0' },
    emerald: { m: 'изумрудный', ins: 'изумрудным', stops: ['#033218', '#08602a', '#0e9a3e', '#22c85a', '#7af0a0', '#e0fff0'], shine: 1, sparkle: 0.04, color: '#22c85a' },
    iron: { m: 'железный', ins: 'железным', stops: ['#2e2e32', '#5a5a60', '#8a8a90', '#b8b8be', '#dcdce0', '#ffffff'], shine: 1, sparkle: 0.02, color: '#c8c8ce' },
    silver: { m: 'серебряный', ins: 'серебряным', stops: ['#3a3e46', '#6a707a', '#9aa2ac', '#c4ccd4', '#e4eaf0', '#ffffff'], shine: 1, sparkle: 0.03, color: '#c4ccd4' },
    netherite: { m: 'незеритовый', ins: 'незеритовым', stops: ['#141012', '#241e20', '#383032', '#4e4446', '#6a5e5e', '#8e807c'], shine: 1, sparkle: 0.01, color: '#4e4446' },
    obsidian: { m: 'обсидиановый', ins: 'обсидиановым', stops: ['#06040c', '#120c20', '#201634', '#30224c', '#4a3470', '#7a5aa8'], shine: 1, sparkle: 0.03, color: '#30224c' },
    redstone: { m: 'редстоуновый', ins: 'редстоуновым', stops: ['#3a0404', '#6a0808', '#a01010', '#d02020', '#f04a3a', '#ff9a8a'], shine: 1, sparkle: 0.03, color: '#d02020' },
    lapis: { m: 'лазуритовый', ins: 'лазуритовым', stops: ['#06123a', '#0c2266', '#163a9a', '#2456c8', '#4a7ae8', '#a0c0ff'], shine: 1, sparkle: 0.03, color: '#2456c8' },
    copper: { m: 'медный', ins: 'медным', stops: ['#4a200e', '#7a3a1c', '#a85a2e', '#d0784a', '#e8a070', '#ffd8b8'], shine: 1, sparkle: 0.02, color: '#d0784a' },
    amethyst: { m: 'аметистовый', ins: 'аметистовым', stops: ['#2a0e4a', '#4a1e7a', '#7036a8', '#9a5ad0', '#c490f0', '#f0d8ff'], shine: 1, sparkle: 0.04, color: '#9a5ad0' },
    ice: { m: 'ледяной', ins: 'ледяным', stops: ['#1a4a7a', '#3a7ab0', '#6aaad8', '#9ccef0', '#cceaff', '#ffffff'], shine: 1, fx: 'ice', color: '#9ccef0' },
    snow: { m: 'снежный', ins: 'снежным', stops: ['#8aa0b8', '#b4c4d4', '#d4e0ea', '#e8f0f6', '#f6fafd', '#ffffff'], color: '#f0f6fa' },
    fire: { m: 'огненный', ins: 'огненным', stops: ['#3a0600', '#801400', '#c83a00', '#f87810', '#ffbe30', '#fff4a0'], fx: 'fire', eyes: '#fff4a0', color: '#f87810' },
    lava: { m: 'лавовый', ins: 'лавовым', stops: ['#140604', '#3a1006', '#902404', '#e05008', '#ff9420', '#ffe060'], fx: 'lava', eyes: '#ffe060', color: '#e05008' },
    chocolate: { m: 'шоколадный', ins: 'шоколадным', stops: ['#1e0e06', '#38200e', '#552f16', '#734422', '#925c32', '#b47c4c'], shine: 1, color: '#734422' },
    stone: { m: 'каменный', ins: 'каменным', stops: ['#2e2e2e', '#4c4c4c', '#6a6a6a', '#888888', '#a6a6a6', '#c4c4c4'], fx: 'stone', color: '#888888' },
    wood: { m: 'деревянный', ins: 'деревянным', stops: ['#2a1a0a', '#4a2e14', '#6a4422', '#8a5c30', '#a87842', '#c89a5e'], fx: 'wood', color: '#8a5c30' },
    glass: { m: 'стеклянный', ins: 'стеклянным', stops: ['#6a9aa8', '#8ab8c4', '#a8d4dc', '#c4e8ee', '#e0f6f8', '#ffffff'], shine: 1, overAlpha: 120, color: '#c4e8ee' },
    slime: { m: 'слизневый', ins: 'слизневым', stops: ['#1e5a14', '#2e7a22', '#48a032', '#6ac44a', '#96e070', '#d0ffb0'], overAlpha: 160, color: '#6ac44a' },
    candy: { m: 'конфетный', ins: 'конфетным', stops: ['#7a1040', '#b02060', '#e04a8a', '#f07ab0', '#f8b0d0', '#ffffff'], fx: 'candy', color: '#f07ab0' },
    galaxy: { m: 'космический', ins: 'космическим', stops: ['#04040e', '#0a0a22', '#16123a', '#241a56', '#3a2a7a', '#5a4aa8'], fx: 'galaxy', eyes: '#a8f0ff', color: '#241a56' },
    shadow: { m: 'теневой', ins: 'теневым', stops: ['#040308', '#0a0712', '#120c1c', '#1c1428', '#281c36', '#362646'], eyes: '#d8a0ff', color: '#1c1428' },
    ghost: { m: 'призрачный', ins: 'призраком', stops: ['#5a6a7c', '#8898aa', '#b4c2d0', '#d6e0ea', '#eef3f8', '#ffffff'], eyes: '#14141c', overAlpha: 150, color: '#e6eef6', suffix: 'призрак', verb: 'сделал призраком' },
    neon: { m: 'неоновый', ins: 'неоновым', fx: 'neon', eyes: '#ffffff', color: '#39ff8a' },
    rainbow: { m: 'радужный', ins: 'радужным', fx: 'rainbow', color: '#ff4fa8' },
    zombie: { m: 'зомби', fx: 'zombie', color: '#4c8a3a', suffix: 'зомби', verb: 'превратил в зомби' },
    robot: { m: 'робот', stops: ['#2a2e34', '#4a5058', '#6e7680', '#959ea8', '#bcc4cc', '#e2e8ee'], fx: 'robot', shine: 1, eyes: '#38d6ff', color: '#959ea8', prefix: 'Робот', verb: 'превратил в робота' },
    mummy: { m: 'мумия', stops: ['#3a3226', '#6a5e48', '#9a8c70', '#c4b698', '#ddd2b6', '#f2ead6'], fx: 'mummy', eyes: '#7aff7a', color: '#d8ccb0', suffix: 'мумия', verb: 'замотал бинтами, как мумию' }
  };
  AI.MATS = MATS;
  function applyMat(g, key, info, seed, o) {
    const M = MATS[key]; if (!M) return;
    o = o || {};
    if (M.fx === 'zombie') return applyZombie(g, info, seed);
    const E = info.eyes, NZ = MC.noise('mat' + key + seed), src = new Uint8ClampedArray(g.d);
    const orig = (U, V) => { const i = (V * 64 + U) * 4; return [src[i], src[i + 1], src[i + 2], src[i + 3]]; };
    const Ls = []; eachPx(g, (U, V, c) => { if (!E.has(U + V * 64)) Ls.push(lum(c)); });
    Ls.sort((a, b) => a - b);
    const lo = Ls[Math.floor(Ls.length * 0.04)] || 0, hi = Ls[Math.floor(Ls.length * 0.96)] || 1, span = Math.max(0.18, hi - lo);
    const neon = HX(o.neon || M.color || '#39ff8a');
    eachPx(g, (U, V, c, p, f, x, y, w, h, over) => {
      if (E.has(U + V * 64)) { if (M.eyes) g.set(U, V, M.eyes, c[3]); return; }
      let t = Math.max(0, Math.min(1, (lum(c) - lo) / span)); t = 0.12 + t * 0.84;
      let col;
      if (M.fx === 'rainbow') {
        const off = { head: 0, hat: 0, body: 8, jacket: 8, rarm: 8, larm: 8, rsleeve: 8, lsleeve: 8 }[p], yy = (off == null ? 20 : off) + (f === 'top' ? 0 : f === 'bottom' ? h : y);
        col = MC.hsv2rgb(((yy / 32) * 0.9 + x * 0.012) % 1, 0.78, 0.42 + 0.58 * t);
      } else if (M.fx === 'neon') {
        const sm = (xx, yy) => { let a = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x2 = xx + i, y3 = yy + j; if (x2 < 0 || y3 < 0 || x2 >= w || y3 >= h) continue; const q = orig(U - x + x2, V - y + y3); if (q[3]) { a += lum(q); n++; } } return n ? a / n : 0; };
        let e = 0; const l0 = sm(x, y);
        for (const [dx, dy] of [[1, 0], [0, 1]]) { const xx = x + dx, y2 = y + dy; if (xx >= w || y2 >= h) continue; e = Math.max(e, Math.abs(sm(xx, y2) - l0)); }
        const rim = !over && f !== 'top' && f !== 'bottom' && (x === 0 || x === w - 1) || (!over && (f === 'top' || f === 'bottom') && (x === 0 || y === 0 || x === w - 1 || y === h - 1));
        col = e > 0.09 ? mix(neon, WHITE, 0.2 * t) : rim ? mul(neon, 0.8) : mix([10, 10, 22], mul(neon, 0.28), t * 0.6);
      } else if (M.fx === 'fire') col = ramp(M.stops, t + (hh(U, V, 4) - 0.5) * 0.25);
      else if (M.fx === 'lava') col = NZ(U / 2.4, V / 2.4) < 0.42 ? ramp(M.stops, t * 0.28) : ramp(M.stops, 0.45 + t * 0.55);
      else if (M.fx === 'stone') col = ramp(M.stops, t + (hh(U, V, 9) - 0.5) * 0.22);
      else if (M.fx === 'wood') col = ramp(M.stops, 0.2 + t * 0.55 + Math.sin((y + U * 0.35) * 1.9) * 0.1);
      else if (M.fx === 'candy') col = (x + y) % 4 < 2 ? ramp(M.stops, 0.35 + t * 0.4) : mix(ramp(M.stops, 0.9), WHITE, 0.5);
      else if (M.fx === 'mummy') col = ramp(M.stops, t * 0.4 + 0.45 + ((y + (hh(x >> 1, y, 3) < 0.3 ? 1 : 0)) % 3 === 0 ? -0.2 : 0));
      else col = ramp(M.stops, t);
      if (M.fx === 'galaxy' && hh(U, V, 21) < 0.06) col = [[255, 255, 255], [255, 236, 160], [160, 220, 255]][Math.floor(hh(V, U, 2) * 3)];
      if (M.fx === 'ice' && hh(U, V, 13) < 0.06) col = mix(col, WHITE, 0.7);
      if (M.fx === 'robot' && !over && y % 4 === 3) col = mul(col, 0.72);
      if (M.shine) { if (x === 0 || y === 0) col = mul(col, 1.12); else if (x === w - 1 || y === h - 1) col = mul(col, 0.88); }
      if (M.sparkle && hh(U, V, 77) < M.sparkle && t > 0.4) col = mix(col, WHITE, 0.7);
      g.set(U, V, col, over && M.overAlpha ? Math.min(c[3], M.overAlpha) : c[3]);
    });
    if (M.fx === 'robot') { g.pf('body', 'front', 3, 3, '#38d6ff'); g.pf('body', 'front', 4, 3, '#38d6ff'); g.pf('body', 'front', 2, 5, '#ff3a3a'); g.pf('body', 'front', 5, 5, '#3aff6a'); }
  }
  function applyZombie(g, info, seed) {
    const r = MC.rng('z' + seed), Z = ['#2a4a1e', '#3a6a2a', '#4c8a3a', '#62a04a', '#86c06a'];
    eachPx(g, (U, V, c, p, f, x, y, w, h, over) => {
      if (info.eyes.has(U + V * 64)) { g.set(U, V, lum(c) > 0.8 ? [36, 40, 32] : [16, 20, 14], c[3]); return; }
      if (info.skin && dist(c, info.skin) < 48) { g.set(U, V, ramp(Z, 0.15 + lum(c) * 0.8), c[3]); return; }
      const gr = lum(c) * 255; let col = mix(c, [gr, gr, gr], 0.35); col = mix(col, [70, 110, 50], info.mob ? 0.4 : 0.15); col = mul(col, 0.88);
      if (!over && p !== 'head' && r() < 0.07) col = mul(col, 0.55);
      g.set(U, V, col, c[3]);
    });
  }
  // перекраска выбранных пикселей в цвет с сохранением теней
  function tintPx(g, hex, test) {
    const tc = HX(hex), px = [];
    eachPx(g, (U, V, c, p, f, x, y, w, h, over) => { if (test(U, V, c, p, f, x, y, over)) px.push([U, V, c]); });
    if (!px.length) return 0;
    let m = 0; for (const q of px) m += lum(q[2]); m /= px.length;
    let sd = 0; for (const q of px) sd += (lum(q[2]) - m) ** 2; sd = Math.sqrt(sd / px.length);
    const stops = [mul(tc, 0.3), mul(tc, 0.55), mul(tc, 0.8), tc, mix(tc, WHITE, 0.35), mix(tc, WHITE, 0.7)];
    for (const [U, V, c] of px) { const t = 0.6 + (lum(c) - m) / (sd * 4 + 0.12); g.set(U, V, ramp(stops, Math.max(0.05, Math.min(0.97, t))), c[3]); }
    return px.length;
  }

  // ---------- что на скине: кожа, волосы, глаза ----------
  function modeColor(list) {
    const bins = new Map(); let best = null;
    for (const c of list) { const k = (c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4); const b = bins.get(k) || { n: 0, s: [0, 0, 0] }; b.n++; b.s[0] += c[0]; b.s[1] += c[1]; b.s[2] += c[2]; bins.set(k, b); if (!best || b.n > best.n) best = b; }
    return best ? { c: best.s.map(v => v / best.n), n: best.n } : null;
  }
  function analyze(g, eyes) {
    const info = { eyes: eyes || new Set(), skin: null, hair: null, mob: !!eyes, clothes: [] };
    if (eyes) return info;
    const sk = [], isSkin = c => { if (!c || c[3] < 250) return false; const [h, s, v] = MC.rgb2hsv(c[0], c[1], c[2]); return h >= 0.01 && h <= 0.15 && s >= 0.12 && s <= 0.78 && v >= 0.28; };
    for (let y = 3; y < 8; y++) for (let x = 0; x < 8; x++) { const c = g.gf('head', 'front', x, y); if (isSkin(c)) sk.push(c); }
    for (const p of ['rarm', 'larm']) for (let y = 9; y < 12; y++) for (let x = 0; x < 4; x++) { const c = g.gf(p, 'front', x, y); if (isSkin(c)) sk.push(c); }
    const ms = modeColor(sk); if (ms && ms.n >= 4) info.skin = ms.c;
    const top = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = g.gf('head', 'top', x, y); if (c && c[3] > 250) top.push(c); }
    const mh = modeColor(top); if (mh) info.hair = mh.c;
    if (info.hair && info.skin && dist(info.hair, info.skin) < 30) info.hair = null;
    const cand = [];
    for (let y = 3; y < 6; y++) for (let x = 0; x < 8; x++) {
      const q = g.at('head', 'front', x, y), c = g.get(q[0], q[1]); if (c[3] < 250) continue;
      if (info.skin && dist(c, info.skin) < 55) continue; if (info.hair && dist(c, info.hair) < 40) continue;
      cand.push([q[0] + q[1] * 64, y]);
    }
    for (const c of (cand.length > 12 ? cand.filter(q => q[1] === 3 || q[1] === 4).slice(0, 12) : cand)) info.eyes.add(c[0]);
    // главные цвета одежды (для капюшона и т. п. на голове)
    const cl0 = []; for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) { const c = g.gf('body', 'front', x, y); if (c && c[3] > 250 && !(info.skin && dist(c, info.skin) < 45)) cl0.push(c); }
    const mc = modeColor(cl0); if (mc) info.clothes.push(mc.c);
    return info;
  }

  // ---------- одежда поверх ----------
  const clearOver = (g, parts) => { for (const p of parts) g.part(p, () => null); };
  // открытая кожа под короткой одеждой (у людей): руки ниже рукава, ноги под юбкой
  function bare(g, parts, y0, y1, info, r) {
    if (!info || !info.skin) return;
    for (const p of parts) { g.part(p, (f, x, y, w, h) => f !== 'top' && f !== 'bottom' && y >= y0 && y <= y1 ? shadeAt(nz3(info.skin, r, 4), f, x, y, w, h) : f === 'bottom' && y1 >= h - 1 && /arm/.test(p) ? shadeAt(nz3(info.skin, r, 4), f, x, y, w, h) : undefined); g.part(OVER(p), (f, x, y) => f !== 'top' && f !== 'bottom' && y >= y0 && y <= y1 ? null : undefined); }
  }
  function cloth(g, p, rows, fn, r) {
    g.part(p, (f, x, y, w, h) => {
      if (f === 'bottom' && rows[1] < h - 1) return undefined;
      if (f === 'top' && rows[0] > 0) return undefined;
      if (f !== 'top' && f !== 'bottom' && (y < rows[0] || y > rows[1])) return undefined;
      const c = fn(f, x, y, w, h); if (c === undefined) return undefined;
      return shadeAt(nz3(c, r, 5), f, x, y, w, h);
    });
  }
  const WEARS = {
    suit: { acc: 'костюм', in: 'в костюме', c: '#24252c', paint(g, c, r) {
      const shirt = [242, 242, 242], tie = [178, 32, 42], lap = mul(c, 0.7), btn = [20, 20, 20];
      cloth(g, 'body', [0, 11], (f, x, y) => f !== 'front' ? c : (x === 3 || x === 4) && y < 8 ? (y === 0 || y === 7 ? shirt : tie) : (x === 2 || x === 5) && y < 5 ? lap : x === 3 && y === 9 ? btn : c, r);
      for (const p of ['rarm', 'larm']) { cloth(g, p, [0, 9], () => c, r); cloth(g, p, [10, 10], () => shirt, r); }
      for (const p of ['rleg', 'lleg']) { cloth(g, p, [0, 9], () => mul(c, 0.9), r); cloth(g, p, [10, 11], () => [22, 22, 24], r); }
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']);
    } },
    hoodie: { acc: 'худи', in: 'в худи', c: '#3a5bd9', soft: 1, paint(g, c, r) {
      const d = mul(c, 0.78), str = [240, 240, 240];
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' ? ((x === 2 || x === 5) && y < 3 ? str : y >= 7 && y <= 9 && x > 0 && x < 7 ? d : y === 11 ? d : c) : f === 'back' && y < 3 ? d : y === 11 ? d : c, r);
      for (const p of ['rarm', 'larm']) { cloth(g, p, [0, 9], () => c, r); cloth(g, p, [10, 10], () => d, r); }
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve']);
    } },
    tshirt: { acc: 'футболку', in: 'в футболке', c: '#e53935', soft: 1, paint(g, c, r, o, info) {
      bare(g, ['rarm', 'larm'], 4, 11, info, r);
      const d = mul(c, 0.8); cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' && y === 0 && x > 1 && x < 6 ? d : c, r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 3], (f, x, y) => y === 3 ? d : c, r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve']);
    } },
    jacket: { acc: 'куртку', in: 'в куртке', c: '#2f6bd1', soft: 1, paint(g, c, r) {
      const z = mix(c, WHITE, 0.45), d = mul(c, 0.75);
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' && (x === 3 || x === 4) ? (y % 2 ? z : d) : f === 'front' && y === 0 && (x === 2 || x === 5) ? mix(c, WHITE, 0.2) : c, r);
      for (const p of ['rarm', 'larm']) { cloth(g, p, [0, 9], () => c, r); cloth(g, p, [10, 10], () => d, r); }
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve']);
    } },
    sweater: { acc: 'свитер', in: 'в свитере', c: '#c62828', soft: 1, paint(g, c, r) {
      const d = mul(c, 0.82), wt = [240, 240, 240];
      cloth(g, 'body', [0, 11], (f, x, y) => y === 0 || y === 11 ? d : (y === 4 || y === 5) && f !== 'top' && f !== 'bottom' ? ((x + y) % 3 === 0 ? wt : d) : (x + y) % 2 ? c : mul(c, 0.94), r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 10], (f, x, y) => y === 10 ? d : (x + y) % 2 ? c : mul(c, 0.94), r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve']);
    } },
    armor: { acc: 'броню', in: 'в броне', c: '#b9c0c8', paint(g, c, r) {
      const e = mul(c, 0.68), lt = mix(c, WHITE, 0.3);
      const plate = (f, x, y, w, h) => x === 0 || x === w - 1 || y === 0 || y === h - 1 ? e : f === 'front' && x > 1 && x < w - 2 && y > 1 && y < 6 ? lt : c;
      cloth(g, 'body', [0, 11], plate, r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 10], plate, r);
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 11], (f, x, y, w, h) => y >= 10 ? e : plate(f, x, y, w, h), r);
      clearOver(g, ['jacket', 'rpants', 'lpants', 'rsleeve', 'lsleeve']);
      for (const p of ['rsleeve', 'lsleeve']) g.part(p, (f, x, y) => f === 'top' || (f !== 'bottom' && y < 3) ? shadeAt(y === 2 ? e : lt, f, x, y, 4, 12) : undefined);
    } },
    dress: { acc: 'платье', in: 'в платье', c: '#f06aa8', paint(g, c, r, o, info) {
      bare(g, ['rarm', 'larm'], 3, 11, info, r); bare(g, ['rleg', 'lleg'], 7, 9, info, r);
      const c2 = mix(c, WHITE, 0.25), d = mul(c, 0.8);
      cloth(g, 'body', [0, 11], (f, x, y) => y === 10 ? d : c, r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 2], () => c, r);
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 6], (f, x, y) => y === 6 ? d : c2, r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']);
      for (const p of ['rpants', 'lpants']) g.part(p, (f, x, y) => f !== 'top' && f !== 'bottom' && y < 7 ? shadeAt(y === 6 ? d : c2, f, x, y, 4, 12) : undefined);
    } },
    robe: { acc: 'мантию', in: 'в мантии', c: '#3a3aa0', paint(g, c, r, o) {
      const tr = HX((o && o.trim) || '#d8a830'), d = mul(c, 0.75);
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' && (x === 3 || x === 4) ? tr : y === 9 ? d : c, r);
      for (const p of ['rarm', 'larm']) { cloth(g, p, [0, 9], () => c, r); cloth(g, p, [10, 10], () => tr, r); }
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 11], (f, x, y) => y === 11 ? tr : (f === 'front' && x === (p === 'rleg' ? 3 : 0)) ? tr : c, r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']);
    } },
    overalls: { acc: 'комбинезон', in: 'в комбинезоне', c: '#3a5a9a', paint(g, c, r) {
      const gold = [232, 190, 60];
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' ? ((x === 1 || x === 6) && y < 4 ? c : y >= 4 && x > 0 && x < 7 ? ((x === 1 || x === 6) && y === 4 ? gold : c) : undefined) : f === 'back' ? ((x === 1 || x === 6) && y < 6 ? c : y >= 6 ? c : undefined) : y >= 6 ? c : undefined, r);
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 9], () => c, r);
      clearOver(g, ['rpants', 'lpants']);
    } },
    spacesuit: { acc: 'скафандр', in: 'в скафандре', c: '#eef0f2', paint(g, c, r) {
      const gr = [138, 146, 156];
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' && x > 1 && x < 6 && y > 1 && y < 6 ? (y === 3 && x === 2 ? [230, 60, 60] : y === 3 && x === 5 ? [60, 200, 90] : y === 4 && (x === 3 || x === 4) ? [60, 140, 230] : [190, 196, 204]) : y >= 9 && y <= 10 ? gr : c, r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 11], (f, x, y) => y >= 9 ? gr : c, r);
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 11], (f, x, y) => y >= 10 ? gr : c, r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']);
      g.face('jacket', 'back', (x, y) => x > 0 && x < 7 && y > 0 && y < 9 ? shadeAt([214, 218, 224], 'back', x, y, 8, 12) : undefined);
    } },
    kigu: { acc: 'пижаму', in: 'в пижаме', c: '#f2a23b', paint(g, c, r) {
      const b = mix(c, WHITE, 0.6);
      cloth(g, 'body', [0, 11], (f, x, y) => f === 'front' && x > 1 && x < 6 && y > 1 ? b : c, r);
      for (const p of ['rarm', 'larm']) cloth(g, p, [0, 10], () => c, r);
      for (const p of ['rleg', 'lleg']) cloth(g, p, [0, 11], (f, x, y) => y >= 10 ? b : c, r);
      clearOver(g, ['jacket', 'rsleeve', 'lsleeve', 'rpants', 'lpants']);
    } }
  };
  AI.WEARS = WEARS;

  // ---------- аксессуары (второй слой, на своих местах) ----------
  const hatSides = (g, rows, fn) => { for (const f of SIDES) for (let y = rows[0]; y <= rows[1]; y++) for (let x = 0; x < 8; x++) { const c = fn(f, x, y); if (c !== undefined) g.pf('hat', f, x, y, c === null ? null : shadeAt(HX(c), f, x, y, 8, 8)); } };
  const hatTop = (g, fn) => g.face('hat', 'top', (x, y) => { const c = fn(x, y); return c === undefined ? undefined : c === null ? null : mul(HX(c), 1.08); });
  const simpleHat = (g, c, r, rows, band, top) => { hatTop(g, (x, y) => top ? top(x, y) : nz3(c, r, 5)); hatSides(g, [0, rows], (f, x, y) => band && y === rows ? band : nz3(c, r, 5)); };
  const BLADE = {
    iron: ['#ffffff', '#d8d8d8', '#8a8a8a'], silver: ['#ffffff', '#dce4ec', '#8a929c'], diamond: ['#d8fffa', '#4ad8e0', '#1a8a90'], gold: ['#fff6b0', '#f6cf48', '#b07a10'], netherite: ['#8a7c7c', '#4e4446', '#2a2224'],
    emerald: ['#c8ffd8', '#2ad060', '#0e7a30'], fire: ['#fff0a0', '#ff9a20', '#c83a00'], lava: ['#fff0a0', '#ff9a20', '#c83a00'], ice: ['#ffffff', '#a8dcf8', '#5a9ad0'],
    wood: ['#c8a06a', '#9a7040', '#6a4824'], stone: ['#c4c4c4', '#8a8a8a', '#5a5a5a'], obsidian: ['#7a5aa8', '#30224c', '#120c20'], amethyst: ['#f0d8ff', '#9a5ad0', '#4a1e7a'],
    redstone: ['#ff9a8a', '#d02020', '#6a0808'], copper: ['#ffd8b8', '#d0784a', '#7a3a1c'], neon: ['#ffffff', '#39ff8a', '#0a8a3a']
  };
  const bladeOf = (mat, col) => col ? [mix(HX(col), WHITE, 0.6), HX(col), mul(HX(col), 0.55)] : (BLADE[mat] || BLADE.iron).map(HX);
  const backArt = (g, rows, pal, y0) => g.map('jacket', 'back', rows, pal, 0, y0 || 0);
  const ACCS = {
    santa: { ph: 'в новогодней шапке', verb: 'надел новогоднюю шапку', hat: 1, c: '#cf2a2a', paint(g, c, r) {
      const W = [244, 244, 244];
      hatTop(g, (x, y) => y < 2 && x > 4 ? W : nz3(c, r, 6));
      hatSides(g, [0, 2], (f, x, y) => y === 2 ? nz3(W, r, 4) : nz3(c, r, 6));
      for (const [x, y] of [[6, 3], [7, 3], [6, 4], [7, 4], [7, 5]]) g.pf('hat', 'back', x, y, shadeAt(W, 'back', x, y, 8, 8));
    } },
    crown: { ph: 'в короне', verb: 'надел корону', hat: 1, c: '#f5c542', paint(g, c) {
      const d = mul(c, 0.72), l = mix(c, WHITE, 0.35);
      hatSides(g, [0, 1], (f, x, y) => y === 1 ? (x % 2 ? c : l) : x % 3 === 0 ? l : undefined);
      g.pf('hat', 'front', 3, 1, '#e0244a'); g.pf('hat', 'front', 4, 1, '#3a7bff'); g.pf('hat', 'back', 3, 1, '#2ad060'); g.pf('hat', 'left', 3, 1, '#e0244a'); g.pf('hat', 'right', 4, 1, '#3a7bff');
      hatTop(g, (x, y) => x === 0 || x === 7 || y === 0 || y === 7 ? d : undefined);
    } },
    glasses: { ph: 'в очках', verb: 'надел очки', c: '#1e1e1e', paint(g, c) {
      for (const [x, y] of [[1, 3], [2, 3], [5, 3], [6, 3], [3, 3], [4, 3], [0, 4], [3, 4], [4, 4], [7, 4], [1, 5], [2, 5], [5, 5], [6, 5]]) g.pf('hat', 'front', x, y, c);
      for (const x of [1, 2, 5, 6]) g.pf('hat', 'front', x, 4, [190, 225, 255], 120);
      for (let x = 0; x < 3; x++) { g.pf('hat', 'left', x, 4, c); g.pf('hat', 'right', 7 - x, 4, c); }
    } },
    sunglasses: { ph: 'в тёмных очках', verb: 'надел тёмные очки', c: '#111111', paint(g, c) {
      for (let x = 0; x < 8; x++) g.pf('hat', 'front', x, 3, x === 3 || x === 4 ? mix(c, WHITE, 0.12) : c);
      for (const x of [1, 2, 5, 6]) g.pf('hat', 'front', x, 4, mix(c, WHITE, 0.04));
      g.pf('hat', 'front', 1, 3, '#5a5a5a'); g.pf('hat', 'front', 5, 3, '#5a5a5a');
      for (let x = 0; x < 3; x++) { g.pf('hat', 'left', x, 3, c); g.pf('hat', 'right', 7 - x, 3, c); }
    } },
    headphones: { ph: 'в наушниках', verb: 'надел наушники', c: '#e23b5a', paint(g, c) {
      for (let x = 0; x < 8; x++) { g.pf('hat', 'top', x, 3, '#222222'); g.pf('hat', 'top', x, 4, '#2c2c2c'); }
      for (const f of ['left', 'right']) { for (let y = 0; y < 3; y++) { g.pf('hat', f, 3, y, '#222222'); g.pf('hat', f, 4, y, '#222222'); } for (let y = 3; y < 7; y++) for (let x = 2; x < 6; x++) g.pf('hat', f, x, y, x === 2 || x === 5 || y === 3 || y === 6 ? '#222222' : shadeAt(c, f, x, y, 8, 8)); }
    } },
    cap: { ph: 'в кепке', verb: 'надел кепку', hat: 1, c: '#d33a3a', paint(g, c, r) { hatTop(g, () => nz3(c, r, 4)); hatSides(g, [0, 1], () => nz3(c, r, 4)); for (let x = 0; x < 8; x++) g.pf('hat', 'front', x, 2, mul(c, 0.7)); g.pf('hat', 'front', 3, 1, '#f2f2f2'); g.pf('hat', 'front', 4, 1, '#f2f2f2'); } },
    beanie: { ph: 'в шапке', verb: 'надел шапку', hat: 1, c: '#3a5bd9', paint(g, c, r) { const l = mix(c, WHITE, 0.6); hatTop(g, (x, y) => (x === 3 || x === 4) && (y === 3 || y === 4) ? l : nz3(c, r, 5)); hatSides(g, [0, 2], (f, x, y) => y === 2 ? mix(c, WHITE, 0.25) : x % 2 ? c : mul(c, 0.9)); } },
    hat: { ph: 'в шляпе', verb: 'надел шляпу', hat: 1, c: '#5a3a22', paint(g, c, r) { simpleHat(g, c, r, 2, [34, 22, 14]); } },
    cowboy: { ph: 'в ковбойской шляпе', verb: 'надел ковбойскую шляпу', hat: 1, c: '#8a5a30', paint(g, c, r) { simpleHat(g, c, r, 2, mix(c, WHITE, 0.25)); for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 1, shadeAt(mul(c, 0.6), f, x, 1, 8, 8)); } },
    tophat: { ph: 'в цилиндре', verb: 'надел цилиндр', hat: 1, c: '#1a1a1e', paint(g, c, r) { simpleHat(g, c, r, 2, [160, 26, 26]); } },
    witchhat: { ph: 'в шляпе ведьмы', verb: 'надел шляпу ведьмы', hat: 1, c: '#2b1d33', paint(g, c, r) { simpleHat(g, c, r, 2, [59, 138, 59]); g.pf('hat', 'front', 3, 2, '#d8b030'); g.pf('hat', 'front', 4, 2, '#d8b030'); } },
    wizardhat: { ph: 'в шляпе волшебника', verb: 'надел шляпу волшебника', hat: 1, c: '#3a3aa0', paint(g, c, r) { simpleHat(g, c, r, 2, null, (x, y) => hh(x, y, 8) < 0.15 ? [255, 226, 90] : nz3(c, r, 5)); for (const [f, x, y] of [['front', 2, 1], ['front', 6, 0], ['left', 3, 1], ['right', 5, 2], ['back', 1, 1]]) g.pf('hat', f, x, y, '#ffe25a'); } },
    chefhat: { ph: 'в колпаке повара', verb: 'надел поварской колпак', hat: 1, c: '#f8f8f8', paint(g, c) { hatTop(g, (x, y) => (x + y) % 3 ? c : [228, 228, 228]); hatSides(g, [0, 2], (f, x, y) => y === 2 ? [214, 214, 214] : (x + y) % 2 ? c : [236, 236, 236]); } },
    policecap: { ph: 'в фуражке', verb: 'надел фуражку', hat: 1, c: '#1e2a5a', paint(g, c, r) { simpleHat(g, c, r, 1); for (let x = 0; x < 8; x++) g.pf('hat', 'front', x, 2, '#111111'); for (const [x, y] of [[3, 1], [4, 1], [3, 0], [4, 0]]) g.pf('hat', 'front', x, y, '#f2c230'); } },
    hardhat: { ph: 'в каске', verb: 'надел каску', hat: 1, c: '#f2c21c', paint(g, c, r) { simpleHat(g, c, r, 1); for (let x = 0; x < 8; x++) g.pf('hat', 'front', x, 2, mul(c, 0.75)); for (let y = 0; y < 8; y++) g.pf('hat', 'top', 3, y, mix(c, WHITE, 0.3)); } },
    minerhat: { ph: 'в каске с фонариком', verb: 'надел каску с фонариком', hat: 1, c: '#f2c21c', paint(g, c, r) { ACCS.hardhat.paint(g, c, r); for (const [x, y] of [[3, 1], [4, 1]]) g.pf('hat', 'front', x, y, '#fff6b0'); g.pf('hat', 'front', 3, 0, '#8a8a8a'); g.pf('hat', 'front', 4, 0, '#8a8a8a'); } },
    firehelmet: { ph: 'в пожарном шлеме', verb: 'надел пожарный шлем', hat: 1, c: '#c8281e', paint(g, c, r) { simpleHat(g, c, r, 2); for (const [x, y] of [[3, 0], [4, 0], [3, 1], [4, 1], [2, 1], [5, 1]]) g.pf('hat', 'front', x, y, '#f2c230'); } },
    viking: { ph: 'в шлеме викинга', verb: 'надел шлем викинга с рогами', hat: 1, c: '#9aa0a8', paint(g, c, r) {
      simpleHat(g, c, r, 2); for (const f of SIDES) for (let x = 0; x < 8; x += 2) g.pf('hat', f, x, 1, mul(c, 0.7));
      for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) g.pf('hat', 'front', x, y, c);
      for (const x of [0, 7]) { g.pf('hat', 'front', x, 0, '#efe6d2'); g.pf('hat', 'top', x, 7, '#efe6d2'); g.pf('hat', 'top', x, 6, '#c8bca8'); }
    } },
    helmet: { ph: 'в шлеме', verb: 'надел рыцарский шлем', hat: 1, c: '#aeb5bd', paint(g, c, r) {
      hatTop(g, (x, y) => (x === 3 || x === 4) && y > 1 && y < 6 ? [200, 40, 40] : nz3(c, r, 4));
      for (const f of ['back', 'left', 'right']) g.face('hat', f, (x, y) => shadeAt(nz3(c, r, 4), f, x, y, 8, 8));
      g.face('hat', 'front', (x, y) => y === 3 && x > 0 && x < 7 ? [22, 22, 22] : y === 5 && (x === 2 || x === 5) ? [40, 40, 40] : shadeAt(nz3(c, r, 4), 'front', x, y, 8, 8));
    } },
    spacehelmet: { ph: 'в шлеме космонавта', verb: 'надел шлем космонавта', hat: 1, c: '#f2f2f2', paint(g, c, r) {
      hatTop(g, () => nz3(c, r, 3)); for (const f of ['back', 'left', 'right']) g.face('hat', f, (x, y) => shadeAt(nz3(c, r, 3), f, x, y, 8, 8));
      g.face('hat', 'front', (x, y) => x > 0 && x < 7 && y > 0 && y < 7 ? [255, 184, 77, 110] : shadeAt(nz3(c, r, 3), 'front', x, y, 8, 8));
      g.pf('hat', 'top', 6, 1, '#ff4040');
    } },
    armyhelmet: { ph: 'в каске', verb: 'надел военную каску', hat: 1, c: '#4a5a2a', paint(g, c, r) { simpleHat(g, c, r, 2, null, (x, y) => hh(x, y, 4) < 0.3 ? mul(c, 0.75) : nz3(c, r, 5)); } },
    gnomehat: { ph: 'в колпаке гнома', verb: 'надел колпак гнома', hat: 1, c: '#c62828', paint(g, c, r) { simpleHat(g, c, r, 2); for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) g.pf('hat', 'back', x, y, shadeAt(HX(c), 'back', x, y, 8, 8)); } },
    hood: { ph: 'в капюшоне', verb: 'надел капюшон', hat: 1, c: '#3a3a42', paint(g, c, r) {
      hatTop(g, () => nz3(c, r, 5)); g.face('hat', 'back', (x, y) => shadeAt(nz3(c, r, 5), 'back', x, y, 8, 8));
      for (const f of ['left', 'right']) g.face('hat', f, (x, y) => shadeAt(nz3(c, r, 5), f, x, y, 8, 8));
      g.face('hat', 'front', (x, y) => y === 0 || x === 0 || x === 7 ? shadeAt(nz3(c, r, 5), 'front', x, y, 8, 8) : undefined);
    } },
    mask: { ph: 'в маске', verb: 'надел маску', c: '#222222', paint(g, c, r) {
      for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) g.pf('hat', 'front', x, y, nz3(c, r, 3));
      for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) for (let y = 5; y < 8; y++) if ((f === 'left' && x < 4) || (f === 'right' && x > 3)) g.pf('hat', f, x, y, shadeAt(nz3(c, r, 3), f, x, y, 8, 8));
    } },
    medmask: { ph: 'в медицинской маске', verb: 'надел медицинскую маску', c: '#cfe8f0', paint(g, c, r) { ACCS.mask.paint(g, c, r); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 4, [240, 240, 240]); } },
    heromask: { ph: 'в маске героя', verb: 'надел маску супергероя', c: '#2a5bd7', paint(g, c) { for (let x = 0; x < 8; x++) for (const y of [3, 4]) if (!((x === 1 || x === 2 || x === 5 || x === 6) && y === 4)) g.pf('hat', 'front', x, y, c); for (const f of ['left', 'right']) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 3, c); } },
    ninjamask: { ph: 'в маске ниндзя', verb: 'надел маску ниндзя', hat: 1, c: '#1a1a1a', paint(g, c, r) {
      for (const f of ['top', 'back', 'left', 'right']) g.face('hat', f, (x, y) => shadeAt(nz3(c, r, 3), f, x, y, 8, 8));
      for (let x = 0; x < 8; x++) for (const y of [0, 1, 2, 5, 6, 7]) g.pf('hat', 'front', x, y, nz3(c, r, 3));
      for (const y of [3, 4]) { g.pf('hat', 'front', 0, y, c); g.pf('hat', 'front', 7, y, c); }
      for (const y of [3, 4]) g.pf('hat', 'back', 7, y + 2, '#c62828');
    } },
    bandana: { ph: 'в бандане', verb: 'надел бандану', c: '#c62828', paint(g, c) { for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 1, shadeAt(HX(c), f, x, 1, 8, 8)); for (const [x, y] of [[3, 2], [4, 2], [4, 3], [5, 3]]) g.pf('hat', 'back', x, y, c); g.pf('hat', 'front', 2, 1, '#f2f2f2'); g.pf('hat', 'front', 6, 1, '#f2f2f2'); } },
    eyepatch: { ph: 'с повязкой на глазу', verb: 'надел пиратскую повязку на глаз', c: '#151515', paint(g, c) { for (let x = 0; x < 8; x++) g.pf('hat', 'front', x, 3, c); for (const [x, y] of [[5, 4], [6, 4]]) g.pf('hat', 'front', x, y, c); for (const f of ['left', 'right', 'back']) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 3, c); } },
    beard: { ph: 'с бородой', verb: 'отрастил бороду', paint(g, c, r, info) {
      const b = c || (info.hair ? info.hair : [74, 42, 20]);
      for (let x = 1; x < 7; x++) for (let y = 5; y < 8; y++) if (!(y === 5 && x > 2 && x < 5)) g.pf('hat', 'front', x, y, nz3(b, r, 6));
      g.pf('hat', 'front', 3, 6, mul(b, 0.6)); g.pf('hat', 'front', 4, 6, mul(b, 0.6));
      for (const f of ['left', 'right']) for (let y = 4; y < 8; y++) g.pf('hat', f, f === 'right' ? 7 : 0, y, nz3(b, r, 5));
    } },
    whitebeard: { ph: 'с белой бородой', verb: 'отрастил белую бороду', paint(g, c, r, info) { ACCS.beard.paint(g, [240, 240, 240], r, info); } },
    mustache: { ph: 'с усами', verb: 'отрастил усы', paint(g, c, r, info) { const b = c || info.hair || [58, 36, 20]; for (let x = 1; x < 7; x++) g.pf('hat', 'front', x, 5, x === 3 || x === 4 ? b : mul(b, 0.85)); g.pf('hat', 'front', 1, 6, b); g.pf('hat', 'front', 6, 6, b); } },
    halo: { ph: 'с нимбом', verb: 'добавил золотой нимб', c: '#ffe680', paint(g, c) { hatTop(g, (x, y) => x === 0 || x === 7 || y === 0 || y === 7 ? c : undefined); hatSides(g, [0, 0], (f, x) => x % 2 ? [255, 242, 160, 150] : undefined); } },
    horns: { ph: 'с рогами', verb: 'добавил рога', c: '#e8e0d0', paint(g, c) { const d = mul(HX(c), 0.75); for (const x of [0, 7]) { g.pf('hat', 'front', x, 0, d); g.pf('hat', 'front', x, 1, c); g.pf('hat', 'top', x, 6, d); g.pf('hat', 'top', x, 7, c); } g.pf('hat', 'left', 0, 0, c); g.pf('hat', 'right', 7, 0, c); } },
    catears: { ph: 'с ушками', verb: 'добавил кошачьи ушки', paint(g, c, r, info) { const e = c || info.hair || [122, 82, 48]; for (const x of [0, 1, 6, 7]) { g.pf('hat', 'front', x, 0, e); g.pf('hat', 'top', x, 7, e); g.pf('hat', 'top', x, 6, e); } g.pf('hat', 'front', 1, 0, '#ff9ab8'); g.pf('hat', 'front', 6, 0, '#ff9ab8'); } },
    bunnyears: { ph: 'с заячьими ушками', verb: 'добавил заячьи ушки', c: '#f6f6f6', paint(g, c) { for (const x of [1, 2, 5, 6]) { g.pf('hat', 'front', x, 0, x === 2 || x === 5 ? '#ffb0c8' : c); g.pf('hat', 'top', x, 7, c); g.pf('hat', 'top', x, 6, c); g.pf('hat', 'top', x, 5, c); } } },
    scarf: { ph: 'в шарфе', verb: 'надел шарф', c: '#d33a3a', paint(g, c) { const s = mix(HX(c), WHITE, 0.7); for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('jacket', f, x, 0, shadeAt(x % 3 === 2 ? s : HX(c), f, x, 0, 8, 12)); for (let y = 1; y < 5; y++) g.pf('jacket', 'front', 2, y, y % 2 ? s : c); } },
    tie: { ph: 'в галстуке', verb: 'надел галстук', c: '#c62828', paint(g, c) { for (let y = 0; y < 7; y++) g.pf('jacket', 'front', 3, y, c); for (let y = 1; y < 6; y++) g.pf('jacket', 'front', 4, y, mul(HX(c), 0.85)); } },
    bowtie: { ph: 'с бабочкой', verb: 'надел галстук-бабочку', c: '#b3202a', paint(g, c) { for (let x = 2; x < 6; x++) g.pf('jacket', 'front', x, 0, x === 3 || x === 4 ? mul(HX(c), 0.7) : c); g.pf('jacket', 'front', 2, 1, c); g.pf('jacket', 'front', 5, 1, c); } },
    chain: { ph: 'с цепью', verb: 'повесил золотую цепь', c: '#f5c542', paint(g, c) { for (let x = 1; x < 7; x++) g.pf('jacket', 'front', x, Math.abs(x - 3.5) < 1.5 ? 3 : 2, c); g.pf('jacket', 'front', 3, 4, c); g.pf('jacket', 'front', 4, 4, c); g.pf('jacket', 'front', 3, 5, mul(HX(c), 0.8)); } },
    medal: { ph: 'с медалью', verb: 'повесил медаль', c: '#f5c542', paint(g, c) { g.pf('jacket', 'front', 3, 0, '#d62828'); g.pf('jacket', 'front', 4, 0, '#2f5fd8'); g.pf('jacket', 'front', 3, 1, '#d62828'); g.pf('jacket', 'front', 4, 1, '#2f5fd8'); for (const [x, y] of [[3, 2], [4, 2], [3, 3], [4, 3]]) g.pf('jacket', 'front', x, y, y === 2 && x === 3 ? mix(HX(c), WHITE, 0.4) : c); } },
    cape: { ph: 'в плаще', verb: 'надел плащ', c: '#d62828', paint(g, c) { g.face('jacket', 'back', (x, y) => shadeAt(x === 2 || x === 5 ? mul(HX(c), 0.82) : HX(c), 'back', x, y, 8, 12)); g.pf('jacket', 'front', 0, 0, '#f2c230'); g.pf('jacket', 'front', 7, 0, '#f2c230'); } },
    vampcape: { ph: 'в плаще вампира', verb: 'надел плащ вампира', c: '#141414', paint(g, c) { ACCS.cape.paint(g, c); for (const f of ['left', 'right']) g.face('jacket', f, (x, y) => (f === 'left' ? x > 1 : x < 2) ? shadeAt([150, 16, 32], f, x, y, 4, 12) : undefined); for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('jacket', f, x, 0, [150, 16, 32]); } },
    wings: { ph: 'с крыльями', verb: 'добавил крылья', c: '#f4f4f4', paint(g, c) { const cc = HX(c); g.face('jacket', 'back', (x, y) => (x < 3 || x > 4) && y < 11 ? shadeAt(y % 3 === 2 ? mul(cc, 0.82) : x === 2 || x === 5 ? mix(cc, WHITE, 0.3) : cc, 'back', x, y, 8, 12) : undefined); } },
    darkwings: { ph: 'с тёмными крыльями', verb: 'добавил тёмные крылья', c: '#2a1a30', paint(g, c) { ACCS.wings.paint(g, c); } },
    backpack: { ph: 'с рюкзаком', verb: 'надел рюкзак', c: '#d98b2b', paint(g, c) { const cc = HX(c); g.face('jacket', 'back', (x, y) => x > 0 && x < 7 && y > 0 && y < 10 ? shadeAt(y >= 6 && y <= 8 && x > 1 && x < 6 ? mul(cc, 0.8) : cc, 'back', x, y, 8, 12) : undefined); for (let y = 0; y < 7; y++) { g.pf('jacket', 'front', 1, y, mul(cc, 0.6)); g.pf('jacket', 'front', 6, y, mul(cc, 0.6)); } } },
    sword: { ph: 'с мечом', ins: 'мечом', insG: 'm', verb: 'повесил меч за спину (держать предмет в руке скин не умеет)', paint(g, c, r, info, mat) {
      const [L, B, D] = bladeOf(mat, c);
      backArt(g, ['.......L', '......LB', '.....LBD', '....LBD.', '...LBD..', '.G.BD...', '..G.....', '.H.G....', 'H.......'], { L, B, D, G: [90, 61, 30], H: [122, 82, 48] }, 1);
    } },
    shield: { ph: 'со щитом', verb: 'повесил щит за спину', paint(g, c) { const e = c ? HX(c) : [200, 40, 40]; backArt(g, ['.IIIIII.', '.IWWWWI.', '.IWeeWI.', '.IeeeeI.', '.IWeeWI.', '.IWWWWI.', '..IWWI..', '...II...'], { I: [150, 150, 158], W: [140, 98, 56], e }, 2); } },
    bow: { ph: 'с луком', verb: 'повесил лук за спину', paint(g) { backArt(g, ['..sB....', '..s.B...', '..s..B..', '..s..B..', '..s...B.', '..s...B.', '..s...B.', '..s...B.', '..s..B..', '..s..B..', '..s.B...', '..sB....'], { B: [122, 82, 48], s: [232, 232, 232] }); } },
    pickaxe: { ph: 'с киркой', ins: 'киркой', insG: 'f', verb: 'повесил кирку за спину', paint(g, c, r, info, mat) { const [L, B, D] = bladeOf(mat || 'diamond', c); backArt(g, ['..LBB...', '.L...B..', '......B.', '.....HD.', '....H..D', '...H....', '..H.....', '.H......', 'H.......'], { L, B, D, H: [122, 82, 48] }, 1); } },
    axe: { ph: 'с топором', ins: 'топором', insG: 'm', verb: 'повесил топор за спину', paint(g, c, r, info, mat) { const [L, B, D] = bladeOf(mat, c); backArt(g, ['....LB..', '...LBBD.', '...BHDD.', '....H...', '...H....', '..H.....', '.H......', 'H.......'], { L, B, D, H: [122, 82, 48] }, 2); } },
    trident: { ph: 'с трезубцем', verb: 'повесил трезубец за спину', paint(g) { backArt(g, ['.T.T.T..', '.T.T.T..', '.TTTTT..', '...T....', '...T....', '...T....', '...T....', '...T....', '...T....', '...T....'], { T: [70, 180, 170] }, 1); } },
    gloves: { ph: 'в перчатках', verb: 'надел перчатки', c: '#1a1a1a', paint(g, c) { for (const p of ['rsleeve', 'lsleeve']) { g.band(p, 9, 11, HX(c)); g.face(p, 'bottom', () => HX(c)); } } },
    rednose: { ph: 'с красным носом', verb: 'надел красный нос клоуна', c: '#e02020', paint(g, c) { g.pf('hat', 'front', 3, 5, c); g.pf('hat', 'front', 4, 5, mul(HX(c), 0.8)); g.pf('hat', 'front', 3, 4, '#ff8a8a'); } },
    fangs: { ph: 'с клыками', verb: 'добавил клыки', paint(g) { g.pf('hat', 'front', 2, 6, '#f8f8f8'); g.pf('hat', 'front', 5, 6, '#f8f8f8'); } },
    blush: { ph: 'с румянцем', verb: 'добавил румянец', paint(g) { g.pf('hat', 'front', 1, 5, [255, 140, 160, 200]); g.pf('hat', 'front', 6, 5, [255, 140, 160, 200]); } },
    freckles: { ph: 'с веснушками', verb: 'добавил веснушки', paint(g) { for (const [x, y] of [[1, 5], [2, 4], [6, 5], [5, 4], [1, 4]]) g.pf('hat', 'front', x, y, [150, 90, 50, 200]); } },
    scar: { ph: 'со шрамом', verb: 'добавил шрам', paint(g) { for (const [x, y] of [[5, 2], [6, 3], [6, 4], [5, 5]]) g.pf('hat', 'front', x, y, [160, 48, 48, 230]); } },
    flower: { ph: 'с цветком', verb: 'добавил цветок в волосы', c: '#ff6fb5', paint(g, c) { for (const [x, y] of [[0, 1], [1, 1], [0, 2], [2, 2], [1, 3]]) g.pf('hat', 'left', x, y, c); g.pf('hat', 'left', 1, 2, '#ffe14d'); } },
    goggles: { ph: 'в очках-гоглах', verb: 'надел очки-гоглы', paint(g) { for (const f of SIDES) for (let x = 0; x < 8; x++) g.pf('hat', f, x, 2, '#3a2a1a'); for (const x of [1, 2, 5, 6]) g.pf('hat', 'front', x, 2, '#7fd3ff'); } }
  };
  AI.ACCS = ACCS;
  const HATS = new Set(Object.keys(ACCS).filter(k => ACCS[k].hat));
  const WEAPON = new Set(['sword', 'axe', 'pickaxe']);
  const GLASSES = new Set(['glasses', 'sunglasses', 'goggles']);

  // ---------- словарь фраз ----------
  const FILL = new Set(('короче ну типа типо вот это эта этот эти давай давайте пожалуйста пж плиз плз можешь можно сделай сделайте сделать нарисуй нарисовать нарисуйте создай создать создайте хочу хочется хотел хотела мне мой моя мое моего мою нам нас чтобы чтоб был была было были быть будет такой такая такое такого такую просто очень ещё еще как там тут и а но или же бы ли вообще прям прямо слушай эй привет ии скин скины скина скинчик скином скину скинов скинчика персонаж персонажа персонажем облик внешность поставь дай покажи придумай сгенерируй новый новую новое новая нового какой какая какого какую нибудь нибуть самый самая самого лучший лучшая который которая которое которые которого цвет цвета цветом цвету цвете версия версию версии вариант стиль стиле стилем образ образе вид виде надо нужно нужен нужна пусть он она оно они его ее их теперь тоже также ага да ок окей хорошо круто супер класс').split(' '));
  const PREP = new Set('в во с со из на у к ко от до для под над по о об обо при через про за между около'.split(' '));
  const NEG = /^(убери|убрать|уберите|сними|снять|снимите|удали|удалить|без|не|нет)$/;
  const PLAIN = /^(обычн|нормальн|простой|прежн)/;
  const MATW = [
    ['gold', /^(золот|gold)/], ['diamond', /^(алмаз|бриллиант|брилиант|diamond)/], ['emerald', /^(изумруд|emerald)/], ['netherite', /^(незерит|незерайт|netherite)/],
    ['silver', /^серебр/], ['iron', /^(желез|стальн|сталь|стали$|металлическ|iron)/], ['obsidian', /^обсидиан/], ['redstone', /^редсто/], ['lapis', /^лазур/], ['copper', /^(медн|медь$|меди$)/], ['amethyst', /^аметист/],
    ['ice', /^(ледян|лед$|льда$|льдом$|ice$)/], ['snow', /^(снежн|снега$|снег$)/], ['fire', /^(огнен|огонь|огня|огнем|пламен|горящ|fire$)/], ['lava', /^лав(а|ы|у|ой|ов[а-я]*)$/],
    ['chocolate', /^шоколад/], ['stone', /^(камен|камн|камень)/], ['wood', /^(деревян|дерева$|дерево$)/], ['glass', /^стекл/], ['candy', /^(конфетн|леденц|карамел|сладк)/],
    ['galaxy', /^(галакт|космическ|звездн)/], ['shadow', /^(тенев|теней$|тень$)/], ['ghost', /^призрачн/], ['neon', /^неон/], ['rainbow', /^(радуж|радуг|разноцветн|rainbow)/],
    ['slime', /^(слизнев|слизист)/], ['mummy', /^(бинт|забинтован)/], ['robot', /^(роботизир|механическ)/]
  ];
  const ACCW = [
    ['santa', /^(новогодн|колпак)/], ['crown', /^корон/], ['glasses', /^(очк|очечк)/], ['headphones', /^наушник/], ['cap', /^(кепк|бейсболк)/], ['beanie', /^(шапк|шапоч)/],
    ['hat', /^шляп/], ['tophat', /^цилиндр/], ['helmet', /^шлем/], ['hardhat', /^каск/], ['hood', /^капюшон/], ['policecap', /^фуражк/], ['mask', /^маск/], ['bandana', /^(бандан|повязк)/],
    ['scarf', /^шарф/], ['tie', /^галстук/], ['bowtie', /^бабочк/], ['chain', /^(цеп|цепочк)/], ['medal', /^медал/], ['cape', /^(плащ|накидк)/], ['wings', /^крыл/],
    ['backpack', /^(рюкзак|ранец|ранц)/], ['sword', /^(меч(а|у|ом|и|ей|ами|ах)?|мечик[а-я]*|катан[а-я]*)$/], ['shield', /^щит/], ['bow', /^лук(ом|а|и)?$/], ['pickaxe', /^кирк/],
    ['axe', /^топор/], ['trident', /^трезуб/], ['horns', /^(рог(а|ами|и|ов|ом)?$|рожк)/], ['catears', /^(уш(и|ки|ками|ами|ко)$|ушк)/], ['halo', /^нимб/], ['beard', /^бород/],
    ['mustache', /^(ус(ы|ами|ов)$|усик)/], ['scar', /^шрам/], ['blush', /^румян/], ['freckles', /^веснушк/], ['fangs', /^клык/], ['gloves', /^перчатк/], ['goggles', /^(гогл|гоггл|окуляр)/],
    ['flower', /^цвет(ок|ком|очк[а-я]*|очек)$/]
  ];
  const WEARW = [['suit', /^(костюм|смокинг|пиджак|фрак)/], ['hoodie', /^(худи|толстовк|кофт|свитшот|худак)/], ['tshirt', /^(футболк|майк)/], ['jacket', /^(куртк|жилет|пуховик|ветровк|рубашк|китель)/],
    ['armor', /^(брон|доспех|латы|лат$)/], ['dress', /^(плать|сарафан|юбк)/], ['robe', /^(мантия|мантии|мантию|мантией|халат|роб[аеуы]$)/], ['sweater', /^(свитер|джемпер)/], ['overalls', /^комбинезон/],
    ['spacesuit', /^скафандр/], ['kigu', /^(пижам|кигуруми)/]];
  const PARTW = [['hair', /^(волос|прическ|челк)/], ['eyes', /^(глаз|зрачк)/], ['pants', /^(штан|джинс|брюк|шорт|брючк)/], ['shoes', /^(ботин|кроссовк|кросовк|обув|сапог|сапож|кед|туфл)/], ['skin', /^кож/], ['top', /^одежд/]];
  const HSW = [['bald', /^лыс/], ['long', /^длинн/], ['mohawk', /^ирокез/], ['curly', /^кудр/], ['spiky', /^(колюч|ежик)/], ['ponytail', /^хвост/], ['bun', /^пуч(ок|ком)$/]];
  const PHR = [
    [/^(шапк|колпак|шляп)\S* (деда мороза|деда мороз\S*|санты|санта клауса|деда)(?= |$)/, { t: 'acc', k: 'santa' }], [/^новогодн\S* (шапк|колпак|шляп)\S*/, { t: 'acc', k: 'santa' }],
    [/^(темн|солнечн|черн|крут)\S* очк\S*/, { t: 'acc', k: 'sunglasses' }], [/^ковбойск\S* шляп\S*/, { t: 'acc', k: 'cowboy' }],
    [/^(шляп|колпак)\S* (ведьм|колдунь)\S*/, { t: 'acc', k: 'witchhat' }], [/^(шляп|колпак)\S* (волшебник|мага|колдуна|чародея)\S*/, { t: 'acc', k: 'wizardhat' }],
    [/^(поварск\S* колпак|колпак\S* повара)\S*/, { t: 'acc', k: 'chefhat' }], [/^полицейск\S* (фуражк|шапк|кепк)\S*/, { t: 'acc', k: 'policecap' }],
    [/^(пожарн\S* (шлем|каск)|каск\S* пожарного)\S*/, { t: 'acc', k: 'firehelmet' }], [/^(шахтерск\S* (каск|шлем)|каск\S* шахтера|каск\S* с фонар)\S*/, { t: 'acc', k: 'minerhat' }],
    [/^(рогат\S* шлем|шлем\S* викинга)\S*/, { t: 'acc', k: 'viking' }], [/^(космическ\S* шлем|шлем\S* космонавта)\S*/, { t: 'acc', k: 'spacehelmet' }], [/^рыцарск\S* шлем\S*/, { t: 'acc', k: 'helmet' }],
    [/^(военн\S* (каск|шлем))\S*/, { t: 'acc', k: 'armyhelmet' }], [/^(заячь|кроличь|зайчач)\S* уш\S*/, { t: 'acc', k: 'bunnyears' }], [/^(кошач|кошечь|котов)\S* уш\S*/, { t: 'acc', k: 'catears' }],
    [/^повязк\S* на глаз\S*/, { t: 'acc', k: 'eyepatch' }], [/^галстук\S* бабочк\S*/, { t: 'acc', k: 'bowtie' }], [/^красн\S* нос\S*/, { t: 'acc', k: 'rednose' }],
    [/^маск\S* ниндзя/, { t: 'acc', k: 'ninjamask' }], [/^медицинск\S* маск\S*/, { t: 'acc', k: 'medmask' }], [/^(бел\S*|седой|седая|седую) бород\S*/, { t: 'acc', k: 'whitebeard' }],
    [/^(светящ|горящ|сияющ)\S* глаз\S*/, { t: 'glow' }], [/^глаз\S* (светятся|светящ\S*|горят)/, { t: 'glow' }]
  ];

  // кто: блогеры, мобы, профессии (с «костюмом» для смешивания: «слизень-дед-мороз»)
  const S = (k, n, g, gen, acc, re, o) => Object.assign({ k, n, g, gen, acc: acc || gen, re }, o || {});
  const SUBJ = [
    S('kompot', 'Компот', 'm', 'Компота', 'Компота', /^(компот|kompot)/, { real: 'kompot', proper: 1 }),
    S('domer', 'Домер', 'm', 'Домера', 'Домера', /^(домер|домир|дамер|domer)/, { real: 'domer', proper: 1, fz: 'домер' }),
    S('tumka', 'Тумка', 'm', 'Тумки', 'Тумку', /^(тумк|tumka)/, { real: 'tumka', proper: 1 }),
    S('lololoshka', 'Лололошка', 'm', 'Лололошки', 'Лололошку', /^(лол[оа]л[оа]ш|лолош|lololoshka)/, { real: 'lololoshka', proper: 1, fz: 'лололошк' }),
    S('nubik', 'Нубик', 'm', 'Нубика', 'Нубика', /^(нуб(ик|ика|ику|иком|ики|ок|а|у|ом|ы|ас|яра)?$|нубик|noob)/, { real: 'nubik', proper: 1 }),
    S('creeper', 'Крипер', 'm', 'Крипера', 0, /^(крип|creeper)/, { mob: 'creeper', fz: 'крипер' }),
    S('zombie', 'Зомби', 'm', 'Зомби', 0, /^(зомби|зомбак|zombie)/, { mob: 'zombie', asMat: 'zombie' }),
    S('wither_skeleton', 'Визер-скелет', 'm', 'Визер-скелета', 0, null, { mob: 'wither_skeleton' }),
    S('skeleton', 'Скелет', 'm', 'Скелета', 0, /^(скелет|skeleton)/, { mob: 'skeleton', fz: 'скелет' }),
    S('enderman', 'Эндермен', 'm', 'Эндермена', 0, /^(эндермен|эндермэн|эндэрмен|ендермен|эндер$|эндера$|эндеру$|enderman)/, { mob: 'enderman', fz: 'эндермен' }),
    S('pig', 'Свинья', 'f', 'Свиньи', 'свинью', /^(свин|хрюш|поросен|pig$)/, { mob: 'pig' }),
    S('slime', 'Слизень', 'm', 'Слизня', 0, /^(слизен|слизн|слайм|slime)/, { mob: 'slime', fz: 'слизень' }),
    S('villager', 'Житель', 'm', 'Жителя', 0, /^(жител|вилладжер|виладжер|деревенщин|крестьян|villager)/, { mob: 'villager' }),
    S('witch', 'Ведьма', 'f', 'Ведьмы', 'ведьму', /^(ведьм|witch)/, { mob: 'witch', costume: { ins: 'ведьмой', acc: ['witchhat'] } }),
    S('wither', 'Иссушитель', 'm', 'Иссушителя', 0, /^(иссушител|визер|wither)/, { mob: 'wither' }),
    S('snowgolem', 'Снеговик', 'm', 'Снеговика', 0, /^(снегови|snowman)/, { mob: 'snowgolem' }),
    S('irongolem', 'Железный голем', 'm', 'Железного голема', 0, /^голем/, { mob: 'irongolem' }),
    S('spider', 'Паук', 'm', 'Паука', 0, /^(паук|паучок|паучк|spider)/, { mob: 'spider' }),
    S('cow', 'Корова', 'f', 'Коровы', 'корову', /^(коров|буренк|cow$)/, { mob: 'cow' }),
    S('sheep', 'Овечка', 'f', 'Овечки', 'овечку', /^(овц|овеч|барашк|баран|sheep)/, { mob: 'sheep' }),
    S('chicken', 'Курица', 'f', 'Курицы', 'курицу', /^(куриц|курочк|цыпл|chicken)/, { mob: 'chicken' }),
    S('blaze', 'Ифрит', 'm', 'Ифрита', 0, /^(ифрит|блейз|блэйз|blaze)/, { mob: 'blaze' }),
    S('ghast', 'Гаст', 'm', 'Гаста', 0, /^(гаст(а|у|ом|ы)?$|ghast)/, { mob: 'ghast' }),
    S('piglin', 'Пиглин', 'm', 'Пиглина', 0, /^(пиглин|piglin)/, { mob: 'piglin' }),
    S('drowned', 'Утопленник', 'm', 'Утопленника', 0, /^(утопленн|drowned)/, { mob: 'drowned' }),
    S('husk', 'Кадавр', 'm', 'Кадавра', 0, /^(кадавр|хаск|husk)/, { mob: 'husk' }),
    S('stray', 'Зимогор', 'm', 'Зимогора', 0, /^(зимогор|страй|stray)/, { mob: 'stray' }),
    S('pillager', 'Разбойник', 'm', 'Разбойника', 0, /^(разбойн|пилладжер|пиллагер|pillager)/, { mob: 'pillager' }),
    S('evoker', 'Вызыватель', 'm', 'Вызывателя', 0, /^(вызывател|эвокер|evoker)/, { mob: 'evoker' }),
    S('warden', 'Варден', 'm', 'Вардена', 0, /^(варден|хранител|warden)/, { mob: 'warden' }),
    S('allay', 'Тихоня', 'f', 'Тихони', 'тихоню', /^(тихон|аллай|эллей|allay)/, { mob: 'allay' }),
    S('axolotl', 'Аксолотль', 'm', 'Аксолотля', 0, /^(аксолотл|axolotl)/, { mob: 'axolotl' }),
    S('fox', 'Лиса', 'f', 'Лисы', 'лису', /^(лис(а|у|ы|ой|ица|ицу|ичк[а-я]*|енок)?$|fox$)/, { mob: 'fox' }),
    S('wolf', 'Волк', 'm', 'Волка', 0, /^(волк|волч|wolf)/, { mob: 'wolf' }),
    S('bee', 'Пчела', 'f', 'Пчелы', 'пчелу', /^(пчел|bee$)/, { mob: 'bee' }),
    S('frog', 'Лягушка', 'f', 'Лягушки', 'лягушку', /^(лягуш|жаб|frog)/, { mob: 'frog' }),
    S('herobrine', 'Херобрин', 'm', 'Херобрина', 0, /^(херобрин|хиробрин|геробрин|herobrine)/, { mob: 'herobrine', proper: 1 }),
    S('steve', 'Стив', 'm', 'Стива', 0, /^(стив(а|у|ом|е)?$|steve)/, { mob: 'steve', proper: 1 }),
    S('alex', 'Алекс', 'f', 'Алекс', 'Алекс', /^(алекс(а|у|ом|е)?$|alex$)/, { mob: 'alex', proper: 1 }),
    S('polarbear', 'Белый медведь', 'm', 'Белого медведя', 0, null, { mob: 'polarbear' }),
    S('bear', 'Медведь', 'm', 'Медведя', 0, /^(медвед|мишк|мишутк)/, { mob: 'bear' }),
    S('ghost', 'Призрак', 'm', 'Призрака', 0, /^(призрак|привидени|ghost)/, { mob: 'ghost', asMat: 'ghost' }),
    S('mummy', 'Мумия', 'f', 'Мумии', 'мумию', /^муми/, { mob: 'mummy', asMat: 'mummy' }),
    S('robot', 'Робот', 'm', 'Робота', 0, /^(робот|киборг|андроид)/, { catId: 's-robot', asMat: 'robot', catRe: /^робот/ }),
    S('santa', 'Дед Мороз', 'm', 'Деда Мороза', 'Деда Мороза', null, { catId: 's-santa', proper: 1, catRe: /^мороз/, costume: { ins: 'Дедом Морозом', acc: ['santa', 'whitebeard'], wear: ['robe', '#c62828', '#f4f4f4'] } }),
    S('pirate', 'Пират', 'm', 'Пирата', 0, /^пират/, { catId: 's-pirate', costume: { ins: 'пиратом', acc: ['bandana', 'eyepatch'] } }),
    S('ninja', 'Ниндзя', 'm', 'Ниндзя', 'ниндзя', /^(ниндз|ninja)/, { catId: 's-ninja', costume: { ins: 'ниндзя', acc: ['ninjamask'] } }),
    S('knight', 'Рыцарь', 'm', 'Рыцаря', 0, /^(рыцар|knight)/, { catId: 's-knight', costume: { ins: 'рыцарем', acc: ['helmet'], wear: ['armor'] } }),
    S('astro', 'Космонавт', 'm', 'Космонавта', 0, /^(космонавт|астронавт|космонафт)/, { catId: 's-astro', costume: { ins: 'космонавтом', acc: ['spacehelmet'], wear: ['spacesuit'] } }),
    S('king', 'Король', 'm', 'Короля', 0, /^(король|короля|королю|королем|king)$/, { costume: { ins: 'королём', acc: ['crown', 'cape'] } }),
    S('queen', 'Королева', 'f', 'Королевы', 'королеву', /^королев/, { costume: { ins: 'королевой', acc: ['crown'] } }),
    S('princess', 'Принцесса', 'f', 'Принцессы', 'принцессу', /^принцесс/, { catId: 's-princess', costume: { ins: 'принцессой', acc: ['crown'], wear: ['dress', '#f06aa8'] } }),
    S('chef', 'Повар', 'm', 'Повара', 0, /^повар(?!ск)/, { catId: 's-chef', costume: { ins: 'поваром', acc: ['chefhat'], wear: ['jacket', '#f4f4f4'] } }),
    S('police', 'Полицейский', 'm', 'Полицейского', 0, /^(полиц|коп(ом|а)?$)/, { costume: { ins: 'полицейским', acc: ['policecap'], wear: ['jacket', '#1e2a5a'] } }),
    S('cowboy', 'Ковбой', 'm', 'Ковбоя', 0, /^ковбо/, { costume: { ins: 'ковбоем', acc: ['cowboy'] } }),
    S('wizard', 'Волшебник', 'm', 'Волшебника', 0, /^(маг(а|ом|у)?$|волшебн|колдун|чародей|wizard)/, { costume: { ins: 'волшебником', acc: ['wizardhat'], wear: ['robe', '#3a3aa0'] } }),
    S('angel', 'Ангел', 'm', 'Ангела', 0, /^ангел/, { costume: { ins: 'ангелом', acc: ['halo', 'wings'] } }),
    S('demon', 'Демон', 'm', 'Демона', 0, /^(демон|черт|чертик|дьявол|бес$)/, { costume: { ins: 'демоном', acc: ['horns', 'darkwings'], accCol: { horns: '#b81c1c' }, evil: 1 } }),
    S('vampire', 'Вампир', 'm', 'Вампира', 0, /^вампир/, { catId: 's-vampire', costume: { ins: 'вампиром', acc: ['vampcape', 'fangs'], evil: 1 } }),
    S('hero', 'Супергерой', 'm', 'Супергероя', 0, /^(супергеро|геро(й|я|ем|ю)$)/, { catId: 's-hero', costume: { ins: 'супергероем', acc: ['cape', 'heromask'] } }),
    S('bunny', 'Зайчик', 'm', 'Зайчика', 0, /^(зайч|заяц|зайц|кролик|крольч)/, { costume: { ins: 'зайчиком', acc: ['bunnyears'] } }),
    S('cat', 'Котик', 'm', 'Котика', 0, /^(кот|кота|коту|котом|коты|котов|котик[а-я]*|котен[а-я]*|кошк[а-я]*|кошеч[а-я]*)$/, { catId: 's-kitty', costume: { ins: 'котиком', acc: ['catears'] } }),
    S('clown', 'Клоун', 'm', 'Клоуна', 0, /^клоун/, { costume: { ins: 'клоуном', acc: ['rednose'] } }),
    S('viking', 'Викинг', 'm', 'Викинга', 0, /^викинг/, { costume: { ins: 'викингом', acc: ['viking', 'beard'] } }),
    S('firefighter', 'Пожарный', 'm', 'Пожарного', 0, /^пожарн/, { costume: { ins: 'пожарным', acc: ['firehelmet'], wear: ['jacket', '#c8281e'] } }),
    S('builder', 'Строитель', 'm', 'Строителя', 0, /^строител/, { costume: { ins: 'строителем', acc: ['hardhat'], wear: ['overalls'] } }),
    S('miner', 'Шахтёр', 'm', 'Шахтёра', 0, /^(шахтер|майнер)/, { costume: { ins: 'шахтёром', acc: ['minerhat'] } }),
    S('doctor', 'Доктор', 'm', 'Доктора', 0, /^(доктор|врач|медик)/, { costume: { ins: 'доктором', acc: ['medmask'], wear: ['jacket', '#f4f4f4'] } }),
    S('soldier', 'Солдат', 'm', 'Солдата', 0, /^(солдат|военн|армейск|спецназ)/, { costume: { ins: 'солдатом', acc: ['armyhelmet'], wear: ['jacket', '#4a5a2a'] } }),
    S('gnome', 'Гном', 'm', 'Гнома', 0, /^гном/, { costume: { ins: 'гномом', acc: ['gnomehat', 'whitebeard'] } }),
    S('hacker', 'Хакер', 'm', 'Хакера', 0, /^хакер/, { catId: 's-hacker', costume: { ins: 'хакером', acc: ['hood'], accCol: { hood: '#111318' }, glow: '#39ff8a' } }),
    S('girl', 'Девочка', 'f', 'Девочки', 'девочку', /^(девочк|девушк|девчонк|женщин|тетя|тетю|принцесочк)/, { catId: 's-girl', person: 'f', catRe: /^девочк/ }),
    S('boy', 'Парень', 'm', 'Парня', 0, /^(мальчик|мальчиш|парень|парня|пацан|чел$|человек|чувак|мужик|мужчин|дядя|дядю)/, { person: 'm' })
  ];
  const SUBJ_BY = {}; for (const s of SUBJ) SUBJ_BY[s.k] = s;
  PHR.push(
    [/^железн\S* голем\S*/, { t: 'subj', s: SUBJ_BY.irongolem }], [/^(снежн\S* голем\S*)/, { t: 'subj', s: SUBJ_BY.snowgolem }],
    [/^(визер\S* скелет\S*|скелет\S* (иссушител|визер)\S*|черн\S* скелет\S*)/, { t: 'subj', s: SUBJ_BY.wither_skeleton }],
    [/^(бел\S*|полярн\S*) медвед\S*/, { t: 'subj', s: SUBJ_BY.polarbear }], [/^(дед\S* мороз\S*|санта клаус\S*|санта|санты|санту)(?= |$)/, { t: 'subj', s: SUBJ_BY.santa }]
  );
  // новые «кто» из других файлов (ai_people.js): богач, Мистер Бист, няшка… — со своими готовыми скинами (looks)
  AI.SUBJ = SUBJ; AI.SUBJ_BY = SUBJ_BY;
  AI.addSubj = function (o, phrases) {
    const s = S(o.k, o.n, o.g || 'm', o.gen, o.acc || 0, o.re || null, o.opt || {});
    SUBJ.push(s); SUBJ_BY[s.k] = s;
    for (const re of phrases || []) PHR.push([re, { t: 'subj', s }]);
    return s;
  };

  // ---------- похожесть слов (опечатки, голосовой ввод) ----------
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i), cur = new Array(n + 1), pp = null;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
      }
      pp = prev.slice(); [prev, cur] = [cur, prev];
    }
    return prev[n];
  }
  function fuzzyStem(w, stem) {
    if (stem.length < 5 || w.length < stem.length) return false;
    const lim = stem.length >= 8 ? 2 : 1;
    return lev(w.slice(0, stem.length), stem) <= lim || lev(w.slice(0, stem.length + 1), stem) <= lim;
  }
  function wsim(a, b) {
    if (!a || !b) return 0; if (a === b) return 1;
    let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
    if (p >= 4 && p >= Math.min(a.length, b.length) - 2) return 0.92;
    if (a.length >= 4 && b.startsWith(a)) return 0.88;
    if (b.length >= 4 && a.startsWith(b) && a.length - b.length <= 3) return 0.88;
    if (Math.min(a.length, b.length) >= 5) return 1 - lev(a, b) / Math.max(a.length, b.length);
    return 0;
  }
  const ADJ_END = /(ый|ий|ой|ая|яя|ое|ее|ые|ие|ого|его|ому|ему|ым|им|ых|их|ую|юю)$/;
  const VERB_END = /(ть|ться|тся|ешь|ишь|ет|ит|ют|ат|ят|ал|ала|али|ил|ила|или|ул|ыл|ло|ете|ите)$/;
  const nounLike = w => w.length >= 4 && !ADJ_END.test(w) && !VERB_END.test(w);

  function classify(w) {
    if (FILL.has(w)) return { t: 'fill' };
    if (PREP.has(w)) return { t: 'prep', w };
    if (NEG.test(w)) return { t: 'neg' };
    if (PLAIN.test(w)) return { t: 'plain' };
    if (/^(светящ|светит|сияющ)/.test(w)) return { t: 'glowadj' };
    if (/^(зл(ой|ая|ое|ого|ую|ые|ым|ых)$|злющ|злобн|страшн|жутк|ужасн)/.test(w)) return { t: 'evil' };
    if (/^(улыб|весел|счастлив)/.test(w)) return { t: 'smile' };
    for (const [k, re] of MATW) if (re.test(w)) return { t: 'mat', k };
    if (/^темн/.test(w)) return { t: 'mat', k: 'shadow', dark: 1 };
    for (const [re, hex] of AI.COLORS) if (re.test(w)) return { t: 'col', hex };
    for (const [k, re] of ACCW) if (re.test(w)) return { t: 'acc', k };
    for (const [k, re] of WEARW) if (re.test(w)) return { t: 'wear', k };
    for (const [k, re] of PARTW) if (re.test(w)) return { t: 'part', k };
    for (const [k, re] of HSW) if (re.test(w)) return { t: 'hs', k };
    for (const s of SUBJ) if (s.re && s.re.test(w)) return { t: 'subj', s };
    for (const s of SUBJ) if (s.fz && fuzzyStem(w, s.fz)) return { t: 'subj', s, fuzzy: 1 };
    return { t: 'unk', w };
  }
  const catSkins = () => (MC.catalog || []).filter(i => i.cat === 'skins');
  const nameToks = it => ntext(it.name).split(' ').filter(w => w.length >= 3);
  // скин из каталога, где совпало больше всего слов (короче название — лучше)
  function catFind(words, tags) {
    let best = null, bs = 0;
    for (const it of catSkins()) {
      const nt = nameToks(it), tg = tags ? (it.tags || []).map(ntext) : [];
      let sc = 0;
      for (const w of words) { if (w.length < 3) continue; let m = 0; for (const x of nt) m = Math.max(m, wsim(w, x)); for (const x of tg) m = Math.max(m, wsim(w, x) * 0.86); if (m >= 0.8) sc += m; }
      if (!sc) continue;
      sc -= nt.length * 0.01;
      if (sc > bs + 1e-9 || (Math.abs(sc - bs) < 1e-9 && best && (it.dl || 0) > (best.dl || 0))) { bs = sc; best = it; }
    }
    return bs >= 0.78 ? best : null;
  }
  // скин каталога для профессии/наряда: сначала точное имя («Король»), потом самое короткое
  function catBest(re, n) {
    const nn = ntext(n); let best = null, bk = Infinity;
    for (const it of catSkins()) { const nt = nameToks(it); if (!nt.some(w => re.test(w))) continue; const k = ntext(it.name) === nn ? -Infinity : nt.length * 1e7 - (it.dl || 0); if (k < bk) { bk = k; best = it; } }
    return best;
  }
  function suggest(words) {
    const cand = [];
    for (const it of catSkins()) { let s = 0; for (const w of words) for (const x of nameToks(it).concat((it.tags || []).map(ntext))) s = Math.max(s, wsim(w, x), w.length >= 5 && x.length >= 5 ? 1 - lev(w, x) / Math.max(w.length, x.length) : 0); cand.push([s + (it.dl || 0) / 1e8, it.name]); }
    for (const sb of SUBJ) if (sb.mob || sb.real) { let s = 0; for (const w of words) s = Math.max(s, w.length >= 5 ? 1 - lev(w, ntext(sb.n)) / Math.max(w.length, sb.n.length) : 0); cand.push([s, sb.n]); }
    cand.sort((a, b) => b[0] - a[0]);
    const out = [];
    if (cand.length && cand[0][0] >= 0.7) for (const [sc, n] of cand) { if (sc < 0.7) break; if (out.indexOf(n) < 0) { out.push(n); if (out.length === 3) break; } }
    if (out.length < 3) for (const it of catSkins().slice().sort((a, b) => (b.dl || 0) - (a.dl || 0))) { if (out.indexOf(it.name) < 0) out.push(it.name); if (out.length === 3) break; }
    return out;
  }

  // ---------- разбор фразы ----------
  AI.parseSkin = function (raw) {
    const words = ntext(raw).split(' ').filter(Boolean), toks = [];
    for (let i = 0; i < words.length;) {
      const rest = words.slice(i).join(' ');
      let hit = null;
      for (const [re, tk] of PHR) { const m = rest.match(re); if (m) { hit = Object.assign({}, tk, { n: m[0].trim().split(' ').length }); break; } }
      if (hit) { toks.push(hit); i += hit.n; continue; }
      toks.push(Object.assign(classify(words[i]), { w: words[i] })); i++;
    }
    const P = { subjects: [], mat: null, matSet: false, tint: null, acc: [], accCol: {}, accMat: {}, wear: null, wearCol: null, parts: {}, hs: null, remove: [], glowEyes: null, evil: false, smile: false, unknown: [], adjs: [], plain: false, words, bodyFrom: null };
    const isNoun = q => q && (q.t === 'subj' || q.t === 'acc' || q.t === 'wear' || q.t === 'part');
    let neg = 0;
    toks.forEach((q, i) => {
      if (q.t === 'neg') { neg = 3; return; }
      const negated = neg > 0; if (neg > 0) neg--;
      if (q.t === 'subj') {
        // «в костюме крипера» → одежда = сам моб
        const prev = toks[i - 1];
        if (prev && prev.t === 'wear' && prev.k === 'suit' && !prev.used) { prev.used = 1; if (P.wear === 'suit') P.wear = null; q.asCostume = 1; }
        P.subjects.push(q); return;
      }
      if (q.t === 'acc') { if (negated) P.remove.push(q.k); else if (P.acc.indexOf(q.k) < 0) P.acc.push(q.k); return; }
      if (q.t === 'wear') { if (negated) P.remove.push('wear'); else P.wear = q.k; return; }
      if (q.t === 'hs') { P.hs = q.k; return; }
      if (q.t === 'glow') { P.glowEyes = P.glowEyes || '#fff6a0'; return; }
      if (q.t === 'smile') { P.smile = true; return; }
      if (q.t === 'plain') { P.plain = true; return; }
      if (q.t === 'unk') { P.unknown.push(q.w); return; }
      if (q.t === 'mat' || q.t === 'col' || q.t === 'evil' || q.t === 'glowadj') {
        let to = -1;
        for (let j = i + 1; j < Math.min(toks.length, i + 4); j++) { if (isNoun(toks[j])) { to = j; break; } if (toks[j].t === 'prep' || toks[j].t === 'neg') break; }
        if (to < 0) for (let j = i - 1; j >= Math.max(0, i - 3); j--) if (isNoun(toks[j])) { to = j; break; }
        const tg = to >= 0 ? toks[to] : null, col = q.t === 'col' ? q.hex : q.t === 'mat' ? (q.dark ? '#1a1a1a' : MATS[q.k].color) : null;
        if (q.t === 'evil') { if (!tg || tg.t === 'subj' || (tg.t === 'part' && tg.k === 'eyes')) P.evil = true; return; }
        if (q.t === 'glowadj') { if (tg && tg.t === 'part' && tg.k === 'eyes') P.glowEyes = P.glowEyes || '#fff6a0'; else if (!P.matSet) { P.mat = 'neon'; P.matSet = true; } return; }
        if (negated && q.t === 'mat') { P.remove.push('mat'); return; }
        if (!tg || tg.t === 'subj') {
          if (q.t === 'mat') { if (!P.matSet) { P.mat = q.k; P.matSet = true; } }
          else if (!P.tint) P.tint = col;
        } else if (tg.t === 'acc') { if (q.t === 'mat' && WEAPON.has(tg.k)) P.accMat[tg.k] = q.k; else P.accCol[tg.k] = col; }
        else if (tg.t === 'wear') P.wearCol = col;
        else if (tg.t === 'part') { if (tg.k === 'eyes' && q.t === 'mat' && /^(neon|fire|lava)$/.test(q.k)) P.glowEyes = col; else P.parts[tg.k] = col; }
      }
    });
    // кто главный
    const subs = P.subjects.map(q => q.s), plainSub = subs.filter(s => !s.costume && !s.asMat && !s.person);
    let base = null;
    const cost = P.subjects.find(q => q.asCostume && q.s.mob && !q.s.costume);
    if (cost && subs.length > 1) { P.bodyFrom = cost.s; base = subs.find(s => s !== cost.s) || null; }
    else if (cost && subs.length === 1) base = cost.s;
    if (!base) base = plainSub[0] || subs.find(s => s.person) || subs.find(s => s.costume) || subs[0] || null;
    for (const s of subs) {
      if (s === base || s === P.bodyFrom) continue;
      if (s.costume && !P.costume) P.costume = s.k;
      else if (s.asMat && !P.matSet) { P.mat = s.asMat; P.matSet = true; }
    }
    if (base && base.asMat && subs.length === 1 && !base.mob && !base.catRe) { P.mat = P.mat || base.asMat; base = null; }
    P.base = base;
    return P;
  };

  // ---------- фраза → рецепт скина ----------
  function personSpec(P, seed, female) {
    const r = MC.rng('p' + seed);
    const pickc = a => a[Math.floor(r() * a.length)];
    const st = { hoodie: 'hoodie', tshirt: 'tshirt', jacket: 'jacket', suit: 'suit', armor: 'armor', dress: 'dress', robe: 'robe', sweater: 'long', kigu: 'kigu' }[P.wear] || (female ? 'hoodie' : pickc(['tshirt', 'hoodie', 'jacket']));
    const spec = {
      skin: P.parts.skin || '#e8b892', hair: P.parts.hair || pickc(['#3b2414', '#5a3218', '#1a1a1a', '#8a5a2b', '#d8b04a']), hairStyle: P.hs || (female ? 'long' : 'short'),
      eyes: P.parts.eyes || pickc(['#3a6ad0', '#2a8a4a', '#6b3d1c']), mouth: P.smile || female ? 'smile' : 'smile', blush: female ? '#f4a0a8' : undefined,
      top: { style: st, color: P.wearCol || P.parts.top || P.tint || pickc(['#7a3fe4', '#2f6bd1', '#d62828', '#2a9d4a', '#f08a24']) }, pants: P.parts.pants || '#2c3e66', shoes: P.parts.shoes || '#444444', extras: [], seed: 'p' + seed
    };
    if (!spec.blush) delete spec.blush;
    return spec;
  }
  function compile(P, text) {
    const seed = MC.hash(ntext(text)).toString(36);
    const d = { v: 2, seed, base: null, who: null, mat: P.mat || null, tint: P.tint || null, acc: P.acc.slice(), accCol: Object.assign({}, P.accCol), accMat: Object.assign({}, P.accMat), wear: P.wear || null, wearCol: P.wearCol || null, parts: Object.assign({}, P.parts), glowEyes: P.glowEyes || null, evil: !!P.evil, costume: P.costume || null };
    const B = P.base;
    if (B && B.real) { d.base = { real: B.real }; d.real = B.real; d.who = { n: B.n, g: B.g, gen: B.gen, acc: B.acc, proper: 1, src: 'real' }; }
    else if (B && B.looks && B.looks.length) { d.base = { look: B.k, i: (P.lookI || 0) % B.looks.length }; d.who = { n: B.n, g: B.g, gen: B.gen, acc: B.acc, proper: B.proper ? 1 : 0, src: 'look' }; }
    else if (B && B.mob && MOBP[B.mob]) { d.base = { mob: B.mob }; d.who = { n: B.n, g: B.g, gen: B.gen, acc: B.acc, proper: B.proper ? 1 : 0, src: 'mob' }; }
    else if (B && (B.catRe || B.costume || B.person)) {
      const re = B.catRe || (B.person ? null : B.re), byId = B.catId && catSkins().find(i => i.id === B.catId), it = byId || (re ? catBest(re, B.n) : null);
      if (it) { d.base = { cat: it.id }; d.who = { n: it.name, g: ntext(it.name) === ntext(B.n) || B.catId === it.id ? B.g : AI.GEND(it.name), gen: '«' + it.name + '»', src: 'cat', proper: B.proper && B.catId === it.id ? 1 : 0 }; }
      else {
        d.base = { spec: personSpec(P, seed, B.person === 'f' || B.g === 'f') }; d.who = { n: B.n, g: B.g, gen: B.gen, acc: B.acc, proper: B.proper ? 1 : 0, src: 'spec' };
        if (B.costume && !d.costume) d.costume = B.k;
      }
    } else if (P.catItem) { const it = P.catItem; d.base = { cat: it.id }; d.who = { n: it.name, g: AI.GEND(it.name), gen: '«' + it.name + '»', src: 'cat' }; }
    else { d.base = { spec: personSpec(P, seed, false) }; d.who = { n: 'Герой', g: 'm', gen: 'героя', acc: 'героя', src: 'spec' }; }
    if (P.bodyFrom) d.bodyFrom = P.bodyFrom.mob;
    if (d.base.spec) { d.tint = null; d.parts = {}; if (WEARS[d.wear] && !/overalls|spacesuit/.test(d.wear)) d.wearDone = 1; }
    if (d.acc.indexOf('helmet') >= 0 && (d.wear === 'spacesuit' || d.costume === 'astro' || (B && B.k === 'astro'))) d.acc[d.acc.indexOf('helmet')] = 'spacehelmet';
    return d;
  }
  AI.skinCompile = compile;

  // ---------- рисуем по рецепту ----------
  const CACHE = new Map();
  AI.skinCanvas = function (d) {
    if (!d || d.v !== 2) return MAKE.call(SK, d || {});
    const key = JSON.stringify(d);
    let c = CACHE.get(key);
    if (!c) { try { c = render(d); } catch (e) { console.error('ai skin', e); c = MAKE.call(SK, (d.base && d.base.spec) || {}); } CACHE.set(key, c); if (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value); }
    return SK.clone(c);
  };
  function render(d) {
    const b = d.base || {}, seed = d.seed || 'x', r = MC.rng('acc' + seed);
    let I, mobEyes = null;
    if (b.real && MC.REAL_SKINS && MC.REAL_SKINS[b.real]) I = img(SK.fromPal(MC.REAL_SKINS[b.real]));
    else if (b.cat) { const it = (MC.catalog || []).find(i => i.id === b.cat); I = img(it ? (MC.app && MC.app.skinOf ? MC.app.skinOf(it) : MAKE.call(SK, it.skin)) : MAKE.call(SK, {})); }
    else if (b.mob && MOBP[b.mob]) { const m = paintMob(b.mob, seed); I = m.I; mobEyes = m.eyes; }
    else if (b.look && SUBJ_BY[b.look] && SUBJ_BY[b.look].looks) { const ls = SUBJ_BY[b.look].looks; I = img(MAKE.call(SK, ls[(b.i || 0) % ls.length])); }
    else I = img(MAKE.call(SK, b.spec || {}));
    let g = I.g;
    // «Домер в костюме крипера»: тело моба, голова — своя
    if (d.bodyFrom && MOBP[d.bodyFrom]) {
      const m = paintMob(d.bodyFrom, seed), mg = m.I.g;
      for (const p of ['head', 'hat']) for (const f of FACES) { const [u, v, w, h] = SK.rect(p, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = g.get(u + x, v + y); mg.set(u + x, v + y, c, c[3]); } }
      I = m.I; g = mg; mobEyes = null;
    }
    const info = analyze(g, mobEyes);
    const human = !info.mob;
    const cos = d.costume && SUBJ_BY[d.costume] && SUBJ_BY[d.costume].costume;
    // одежда
    let wear = d.wear, wearCol = d.wearCol, wearO = null;
    if (!wear && cos && cos.wear && human && !(b.spec && d.wearDone)) { wear = cos.wear[0]; wearCol = cos.wear[1] || null; wearO = cos.wear[2] ? { trim: cos.wear[2] } : null; }
    if (wear && WEARS[wear] && !(b.spec && d.wearDone && wear === d.wear)) {
      const W = WEARS[wear];
      if (W.soft && human && !b.spec && wearCol) { const ct = clothesTest(info, wear === 'hoodie'); tintPx(g, wearCol, (U, V, c, p, f, x, y, o) => /^(body|jacket|rarm|larm|rsleeve|lsleeve|hat)$/.test(p) && ct(U, V, c, p, f, x, y, o)); }
      else W.paint(g, HX(wearCol || W.c), r, wearO, human ? info : null);
    }
    // части
    const P = d.parts || {};
    if (P.hair && info.hair) tintPx(g, P.hair, (U, V, c, p) => (p === 'head' || p === 'hat') && !info.eyes.has(U + V * 64) && dist(c, info.hair) < 50);
    if (P.eyes) for (const k of info.eyes) { const U = k % 64, V = (k / 64) | 0, c = g.get(U, V); if (lum(c) < 0.85) g.set(U, V, lum(c) < 0.3 ? mul(HX(P.eyes), 0.75) : HX(P.eyes), c[3]); }
    if (P.pants) tintPx(g, P.pants, (U, V, c, p, f, x, y) => /leg|pants/.test(p) && (f === 'top' || y <= 9) && !(info.skin && dist(c, info.skin) < 45));
    if (P.shoes) tintPx(g, P.shoes, (U, V, c, p, f, x, y) => /leg|pants/.test(p) && (f === 'bottom' || y >= 10));
    if (P.top) tintPx(g, P.top, clothesTest(info, false));
    if (P.skin && info.skin) tintPx(g, P.skin, (U, V, c) => !info.eyes.has(U + V * 64) && dist(c, info.skin) < 45);
    // цвет целиком
    if (d.tint && d.mat !== 'neon') tintPx(g, d.tint, human ? clothesTest(info, true) : (U, V) => !info.eyes.has(U + V * 64));
    // материал
    if (d.mat) applyMat(g, d.mat, info, seed, { neon: d.mat === 'neon' ? d.tint : null });
    // глаза
    const glow = d.glowEyes || (cos && cos.glow) || null;
    if (glow || d.evil || (cos && cos.evil)) {
      const ec = HX(glow || '#ff2020');
      for (const k of info.eyes) { const U = k % 64, V = (k / 64) | 0, c = g.get(U, V); g.set(U, V, lum(c) > 0.75 ? mix(ec, WHITE, 0.55) : ec, 255); const q = U - 8 + 40, hv = g.get(q, V); if (V >= 8 && V < 16 && U >= 8 && U < 16 && !hv[3]) g.set(q, V, mix(ec, WHITE, 0.3), 110); }
      if ((d.evil || (cos && cos.evil)) && !glow) eachPx(g, (U, V, c) => { if (!info.eyes.has(U + V * 64)) g.set(U, V, mul(c, 0.86), c[3]); }, SK.BASE);
    }
    // аксессуары
    const accs = [];
    for (const a of ((cos && cos.acc) || []).concat(d.acc || [])) if (ACCS[a] && accs.indexOf(a) < 0) accs.push(a);
    const hatList = accs.filter(a => HATS.has(a)); // одна шапка: оставляем ту, что назвали последней
    for (const a of accs) {
      if (HATS.has(a) && hatList.length > 1 && a !== hatList[hatList.length - 1]) continue;
      const A = ACCS[a], col = (d.accCol && d.accCol[a]) || (cos && cos.accCol && cos.accCol[a]) || null;
      A.paint(g, col ? HX(col) : A.c ? HX(A.c) : null, r, info, d.accMat && d.accMat[a]);
    }
    I.x.putImageData(I.im, 0, 0); I.c._ver = (I.c._ver || 0) + 1;
    return I.c;
  }
  function clothesTest(info, withHat) {
    const main = info.clothes[0];
    return (U, V, c, p) => {
      if (info.eyes.has(U + V * 64)) return false;
      if (info.skin && dist(c, info.skin) < 45) return false;
      if (p === 'head') return false;
      if (p === 'hat') return withHat && !!main && dist(c, main) < 50 && !(info.hair && dist(c, info.hair) < 40);
      return true;
    };
  }
  // все, кто зовёт SK.make (карточки, моды, сцены), понимают новые рецепты
  SK.make = function (s) { return s && s.v === 2 ? AI.skinCanvas(s) : MAKE.apply(SK, arguments); };

  // ---------- название и объяснение ----------
  const joinRu = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1];
  const lcName = (w, n) => w.proper ? n : n[0].toLowerCase() + n.slice(1);
  const accPh = (d, a) => {
    const A = ACCS[a], m = d.accMat && d.accMat[a] && MATS[d.accMat[a]];
    if (m && A.ins && m.ins) return 'с ' + (A.insG === 'f' ? m.ins.replace(/ым$/, 'ой').replace(/им$/, 'ой') : m.ins) + ' ' + A.ins;
    const cn = d.accCol && d.accCol[a] && AI.colorName(d.accCol[a]);
    if (cn && /^в [а-яё]+$/.test(A.ph)) { // «в синей шапке», «в чёрной кепке», «в зелёном шарфе», «в розовых наушниках»
      const n = A.ph.slice(2), soft = /ий$/.test(cn), st = cn.replace(/(ый|ий|ой)$/, '');
      const end = /(ах|ях)$/.test(n) ? (soft ? 'их' : 'ых') : /(шарфе|шлеме|капюшоне|цилиндре|галстуке|колпаке|плаще)$/.test(n) ? (soft ? 'ем' : 'ом') : (soft ? 'ей' : 'ой');
      return 'в ' + st + end + ' ' + n;
    }
    return A.ph;
  };
  AI.skinTitle = function (d) {
    const w = d.who || { n: 'Герой', g: 'm' };
    let name = w.n;
    const extra = (d.wear || (d.acc || []).length) && w.src === 'cat';
    if (extra && / (в|с|со) /.test(name)) name = name.split(/ (в|с|со) /)[0];
    if (d.bodyFrom && SUBJ_BY[d.bodyFrom]) name += ' в костюме ' + SUBJ_BY[d.bodyFrom].gen.toLowerCase();
    if (d.costume && SUBJ_BY[d.costume] && SUBJ_BY[d.costume].n !== w.n) name += '-' + SUBJ_BY[d.costume].n;
    const M = d.mat && MATS[d.mat];
    if (M && M.suffix) name += '-' + M.suffix;
    else if (M && M.prefix) name = M.prefix + '-' + lcName(w, name);
    else if (M && d.mat === 'neon' && d.tint && AI.colorName(d.tint)) name = cap(AI.adjForm(M.m, w.g)) + ' ' + AI.adjForm(AI.colorName(d.tint), w.g) + ' ' + lcName(w, name);
    else if (M) name = cap(AI.adjForm(M.m, w.g)) + ' ' + lcName(w, name);
    else if (d.tint && AI.colorName(d.tint)) name = cap(AI.adjForm(AI.colorName(d.tint), w.g)) + ' ' + lcName(w, name);
    if (d.evil && !M && !d.tint) name = cap(AI.adjForm('злой', w.g)) + ' ' + lcName(w, name);
    const ph = [];
    const pl = hex => { const n = AI.colorName(hex); return n ? n.replace(/(ый|ой)$/, 'ыми').replace(/ий$/, 'ими') : ''; };
    if (d.glowEyes && !(d.acc || []).length) ph.push('со светящимися глазами');
    else if (d.parts && d.parts.eyes && pl(d.parts.eyes)) ph.push('с ' + pl(d.parts.eyes) + ' глазами');
    if (d.parts && d.parts.hair && pl(d.parts.hair) && ph.length < 2) ph.push('с ' + pl(d.parts.hair) + ' волосами');
    if (d.base && d.base.look && SUBJ_BY[d.base.look]) { const ls = SUBJ_BY[d.base.look].looks || [], lk = ls[(d.base.i || 0) % (ls.length || 1)]; if (lk && lk.t && ls.length > 1 && !(lk.t[0] === '(' && (d.mat || d.tint)) && !(d.wear && /^в /.test(lk.t))) { if (lk.t[0] === '(') name += ' ' + lk.t; else ph.push(lk.t); } }
    if (d.wear && WEARS[d.wear] && !d.bodyFrom) ph.push(WEARS[d.wear].in);
    for (const a of (d.acc || []).slice(0, 2)) if (ACCS[a]) ph.push(accPh(d, a));
    if (ph.length) name += ' ' + joinRu(ph.slice(0, 2));
    if (d.base && d.base.spec && d.who && d.who.src === 'spec' && /^Герой/.test(d.who.n) && !d.mat) {
      const c = AI.colorName(d.base.spec.top && d.base.spec.top.color);
      if (c) name += ' (' + c + ')';
    }
    return name.length > 56 ? name.slice(0, 55) + '…' : name;
  };
  AI.skinExplain = function (d) {
    const w = d.who || { n: 'Герой', g: 'm', src: 'spec' }, out = [], her = w.g === 'f' ? 'её' : 'его';
    if (w.src === 'real') out.push('взял настоящий скин ' + w.gen + ' пиксель в пиксель');
    else if (w.src === 'cat') out.push('взял скин ' + w.gen + ' из каталога');
    else if (w.src === 'mob' || w.src === 'look') out.push('нарисовал ' + (w.proper ? w.acc : String(w.acc).toLowerCase()) + ' по пикселям');
    else out.push('нарисовал ' + (w.n === 'Герой' ? 'персонажа' : w.proper ? w.acc : String(w.acc).toLowerCase()) + ' по описанию');
    if (d.bodyFrom && SUBJ_BY[d.bodyFrom]) out.push('одел в костюм ' + SUBJ_BY[d.bodyFrom].gen.toLowerCase());
    if (d.wear && WEARS[d.wear]) out.push('одел в ' + WEARS[d.wear].acc + (d.wearCol && AI.colorName(d.wearCol) ? ' (' + AI.colorName(d.wearCol) + ')' : ''));
    if (d.costume && SUBJ_BY[d.costume] && SUBJ_BY[d.costume].costume && w.n !== SUBJ_BY[d.costume].n) out.push('нарядил ' + SUBJ_BY[d.costume].costume.ins);
    if (d.tint && d.mat !== 'neon') out.push('перекрасил ' + (w.src === 'mob' ? '' : 'одежду ') + 'в ' + (AI.colorName(d.tint) || 'новый') + ' цвет');
    const P = d.parts || {};
    if (P.hair) out.push('покрасил волосы'); if (P.eyes) out.push('сделал глаза ' + (AI.colorName(P.eyes) ? AI.colorName(P.eyes).replace(/(ый|ой)$/, 'ыми').replace(/ий$/, 'ими') : 'другого цвета')); if (P.pants) out.push('перекрасил штаны'); if (P.shoes) out.push('перекрасил обувь');
    const M = d.mat && MATS[d.mat];
    if (M) out.push(M.verb || ('сделал ' + her + ' ' + (w.g === 'f' ? M.ins.replace(/ым$/, 'ой').replace(/им$/, 'ой') : M.ins) + (M.stops ? ' — тени и блики сохранил' : '')));
    if (d.glowEyes) out.push('глаза светятся'); else if (d.evil) out.push('сделал злые красные глаза');
    for (const a of d.acc || []) if (ACCS[a]) {
      let v = ACCS[a].verb; const m = d.accMat && d.accMat[a] && MATS[d.accMat[a]];
      if (m && ACCS[a].ins) v = v.replace(/^повесил (меч|топор|кирку)/, (s0, n) => 'повесил ' + (n === 'кирку' ? m.m.replace(/(ый|ой)$/, 'ую').replace(/ий$/, 'юю') : m.m) + ' ' + n);
      out.push(v);
    }
    const s = joinRu(out);
    return cap(s);
  };

  // ---------- главное: фраза → скин или вопрос ----------
  function catPhrase(text) {
    const nt = ' ' + ntext(text) + ' '; let hit = null, hn = '';
    for (const it of catSkins()) {
      const nm = ntext(it.name); if (nm.length < 3 || nt.indexOf(' ' + nm + ' ') < 0) continue;
      const ws = nm.split(' '); if (ws.length === 1 && classify(ws[0]).t === 'subj') continue;
      if (nm.length > hn.length) { hit = it; hn = nm; }
    }
    return hit ? { it: hit, rest: nt.replace(' ' + hn + ' ', ' ').trim() } : null;
  }
  AI.skinFrom = function (text, o) {
    o = o || {};
    if (AI.seasonWords) text = AI.seasonWords(text); // «летний Домер» → в очках и футболке
    let P = AI.parseSkin(text);
    // точное название скина из каталога важнее нарисованного «кто»: «Фея цветов» — это готовый скин
    if (P.base && P.base.looks) { const cp = catPhrase(text); if (cp && !cp.rest) { P = AI.parseSkin(''); P.catItem = cp.it; P.catExact = true; } }
    if (!P.base) { const cp = catPhrase(text); if (cp) { const P2 = AI.parseSkin(cp.rest); if (!P2.base) { P = P2; P.catItem = cp.it; P.catExact = !cp.rest; } } }
    if (!P.base && !P.catItem) {
      const unk = P.unknown.filter(w => w.length >= 3);
      const it = unk.length ? catFind(unk, true) || catFind(unk, false) : null;
      if (it) P.catItem = it;
      else {
        const nouns = unk.filter(nounLike);
        if (nouns.length && !o.noAsk) {
          const opts = suggest(nouns);
          const rest = P.words.filter(w => nouns.indexOf(w) < 0).join(' ');
          const who = nouns[0].length > 4 ? nouns[0].replace(/(ом|ем|ой|ей|ою|а|у|е|ы)$/, '') : nouns[0];
          return { ask: { text: 'Я пока не знаю, кто такой «' + MC.esc(cap(who)) + '» 🤔 Может, ты про кого-то из них? Нажми — и я сделаю ' + (P.mat || P.tint || P.acc.length ? 'с твоими пожеланиями' : 'скин') + '.', options: opts, rest } };
        }
      }
    }
    const d = compile(P, text);
    return { data: d, title: AI.skinTitle(d), explain: AI.skinExplain(d), parsed: P };
  };
  // правка уже готового скина: «сделай синим», «добавь корону», «убери шапку», «теперь алмазный»
  AI.isSkinEdit = function (text) {
    const P = AI.parseSkin(text);
    if (P.base) return false;
    return !!(P.mat || P.tint || P.acc.length || P.wear || P.remove.length || Object.keys(P.parts).length || P.glowEyes || P.evil || P.costume || P.plain);
  };
  AI.skinModify = function (old, text) {
    const P = AI.parseSkin(text), d = JSON.parse(JSON.stringify(old));
    d.acc = d.acc || []; d.accCol = d.accCol || {}; d.accMat = d.accMat || {}; d.parts = d.parts || {};
    if (P.plain) { d.mat = null; d.tint = null; }
    for (const a of P.remove) {
      if (a === 'wear') { d.wear = null; d.wearCol = null; }
      else if (a === 'mat') d.mat = null;
      else if (HATS.has(a)) { d.acc = d.acc.filter(x => !HATS.has(x)); if (d.costume) d.costume = null; }
      else if (GLASSES.has(a)) d.acc = d.acc.filter(x => !GLASSES.has(x));
      else d.acc = d.acc.filter(x => x !== a);
    }
    if (P.mat) { d.mat = P.mat; d.tint = null; }
    if (P.tint) { if (d.base && d.base.spec) { d.base.spec.top = Object.assign({}, d.base.spec.top, { color: P.tint }); } else { d.tint = P.tint; if (!P.mat) d.mat = null; } }
    for (const a of P.acc) { if (HATS.has(a)) d.acc = d.acc.filter(x => !HATS.has(x)); if (d.acc.indexOf(a) < 0) d.acc.push(a); }
    Object.assign(d.accCol, P.accCol); Object.assign(d.accMat, P.accMat);
    if (P.wear) { d.wear = P.wear; d.wearCol = P.wearCol; d.wearDone = 0; }
    if (d.base && d.base.spec) {
      const sp = d.base.spec;
      if (P.parts.hair) sp.hair = P.parts.hair; if (P.parts.eyes) sp.eyes = P.parts.eyes; if (P.parts.pants) sp.pants = P.parts.pants; if (P.parts.shoes) sp.shoes = P.parts.shoes; if (P.parts.skin) sp.skin = P.parts.skin;
      if (P.hs) sp.hairStyle = P.hs;
    } else Object.assign(d.parts, P.parts);
    if (P.glowEyes) d.glowEyes = P.glowEyes; if (P.evil) d.evil = true; if (P.costume) d.costume = P.costume;
    return { data: d, title: AI.skinTitle(d), explain: AI.skinExplain(d), parsed: P };
  };
  // старый рецепт (до умного ИИ) → новый, чтобы его можно было править
  AI.skinUpgrade = function (spec, name) {
    if (spec && spec.v === 2) return spec;
    name = String(name || 'Герой').replace(/\s*\([^)]*\)\s*$/, '');
    return { v: 2, seed: String(MC.hash(JSON.stringify(spec || {}))), base: { spec: spec || {} }, who: { n: name || 'Герой', g: AI.GEND(name || 'Герой'), gen: '«' + (name || 'героя') + '»', acc: '«' + (name || 'героя') + '»', src: 'spec', proper: 1 }, acc: [], accCol: {}, accMat: {}, parts: {} };
  };
  AI.skinMobs = Object.keys(MOBP).filter(k => !/_over$/.test(k));
})();
