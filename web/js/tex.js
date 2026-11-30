'use strict';
// Свои пиксельные текстуры блоков 16×16 (рисуются кодом, без чужих файлов).
(function () {
  const T = MC.tex = {};
  const S = 16;
  const cache = new Map();
  const rgb = h => MC.hex(h);

  class Px {
    constructor(seed) { this.d = new Uint8ClampedArray(S * S * 4); this.r = MC.rng(seed); }
    set(x, y, c, a) {
      if (x < 0 || y < 0 || x >= S || y >= S) return;
      const i = (y * S + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a == null ? 255 : a;
    }
    n(c, amt) { const k = (this.r() * 2 - 1) * amt; return [c[0] + k, c[1] + k, c[2] + k]; }
    fill(hex, amt = 8, a) { const c = rgb(hex); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) this.set(x, y, this.n(c, amt), a); }
    speck(hex, p, amt = 6, a) { const c = rgb(hex); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (this.r() < p) this.set(x, y, this.n(c, amt), a); }
    canvas() { const c = MC.canvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S); im.data.set(this.d); x.putImageData(im, 0, 0); return c; }
  }

  const G = {};
  G.dirt = p => { p.fill('#7b5638', 12); p.speck('#5d3e27', 0.16); p.speck('#98714f', 0.1); };
  G.grass_top = p => { p.fill('#5ea83b', 12); p.speck('#4b8f2d', 0.28); p.speck('#79c24e', 0.14); };
  G.grass_side = p => {
    G.dirt(p); const g = rgb('#5ea83b');
    for (let x = 0; x < S; x++) { const h = 3 + (p.r() < 0.45 ? 1 : 0) + (p.r() < 0.15 ? 1 : 0); for (let y = 0; y < h; y++) p.set(x, y, p.n(g, 12)); }
  };
  G.snow_side = p => {
    G.dirt(p); const g = rgb('#f3f7fd');
    for (let x = 0; x < S; x++) { const h = 3 + (p.r() < 0.5 ? 1 : 0); for (let y = 0; y < h; y++) p.set(x, y, p.n(g, 5)); }
  };
  G.stone = p => {
    p.fill('#8a8a8a', 9);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(p.r() * S), y = Math.floor(p.r() * S), l = 2 + Math.floor(p.r() * 4), c = rgb(p.r() < 0.6 ? '#727272' : '#9e9e9e');
      for (let j = 0; j < l; j++) p.set((x + j) % S, y, c);
    }
  };
  G.deepslate = p => { p.fill('#4d4d55', 8); for (let y = 0; y < S; y += 3) for (let x = 0; x < S; x++) if (p.r() < 0.5) p.set(x, y, rgb('#3c3c44')); };
  G.cobble = p => {
    const pts = []; const cols = ['#8f8f8f', '#7b7b7b', '#9c9c9c', '#6f6f6f', '#858585'];
    for (let i = 0; i < 10; i++) pts.push([p.r() * S, p.r() * S, cols[i % 5]]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9, c = null;
      for (const q of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const d = Math.hypot(x + 0.5 - q[0] - ox, y + 0.5 - q[1] - oy);
        if (d < d1) { d2 = d1; d1 = d; c = q[2]; } else if (d < d2) d2 = d;
      }
      p.set(x, y, d2 - d1 < 1.1 ? p.n([78, 78, 78], 6) : p.n(rgb(c), 7));
    }
  };
  G.sand = p => { p.fill('#dccf94', 7); p.speck('#c8b879', 0.2); p.speck('#ece1ac', 0.1); };
  G.red_sand = p => { p.fill('#c4672c', 8); p.speck('#a9541f', 0.2); };
  G.gravel = p => {
    const cs = ['#857f7c', '#6a6362', '#9b9390', '#5b5453', '#aaa199'];
    for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { const c = rgb(cs[Math.floor(p.r() * cs.length)]); for (let j = 0; j < 4; j++) p.set(x + (j & 1), y + (j >> 1), p.n(c, 8)); }
  };
  G.log = p => { const cs = ['#6c5030', '#5a4226', '#7a5c38']; for (let x = 0; x < S; x++) { const c = rgb(cs[(x % 4 === 0) ? 1 : (x % 3 === 0 ? 2 : 0)]); for (let y = 0; y < S; y++) p.set(x, y, p.n(c, 9)); } };
  G.birch = p => { p.fill('#e6e2d6', 6); for (let i = 0; i < 7; i++) { const x = Math.floor(p.r() * 13), y = Math.floor(p.r() * S); for (let j = 0; j < 3; j++) p.set(x + j, y, rgb('#2e2b28')); } };
  G.log_top = p => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      p.set(x, y, p.n(rgb(d > 6.5 ? '#5a4226' : (Math.floor(d) % 2 ? '#a8844f' : '#b8935c')), 7));
    }
  };
  G.planks = p => {
    const base = rgb('#a8834e');
    for (let y = 0; y < S; y++) {
      const band = Math.floor(y / 4), bo = [0, -10, 6, -4][band], seam = (band * 7 + 3) % 16;
      for (let x = 0; x < S; x++) { let k = bo + (p.r() * 2 - 1) * 6; if (y % 4 === 3) k -= 38; else if (x === seam) k -= 30; p.set(x, y, [base[0] + k, base[1] + k * 0.9, base[2] + k * 0.7]); }
    }
  };
  G.dark_planks = p => {
    const base = rgb('#5a3d22');
    for (let y = 0; y < S; y++) { const band = Math.floor(y / 4), bo = [0, -6, 5, -3][band]; for (let x = 0; x < S; x++) { let k = bo + (p.r() * 2 - 1) * 5; if (y % 4 === 3) k -= 22; p.set(x, y, [base[0] + k, base[1] + k, base[2] + k]); } }
  };
  const leaf = (p, a, b, c) => { p.fill(a, 12); p.speck(b, 0.32, 8); p.speck(c, 0.14, 8); };
  G.leaves = p => leaf(p, '#3f8b2d', '#2b6a1f', '#5aa83e');
  G.leaves_dark = p => leaf(p, '#23502a', '#16361a', '#2f6a35');
  G.leaves_cherry = p => leaf(p, '#f1a7c9', '#d9809f', '#ffc8de');
  G.leaves_autumn = p => leaf(p, '#d9772a', '#b2521b', '#f2a23b');
  G.leaves_snow = p => { leaf(p, '#3c7a33', '#2a5c25', '#4d8f40'); for (let x = 0; x < S; x++) for (let y = 0; y < 4 + (p.r() < 0.5 ? 1 : 0); y++) p.set(x, y, p.n([240, 245, 252], 5)); };
  G.water = p => { p.fill('#2f62d4', 7, 200); const l = rgb('#5a8cf0'); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (((x + Math.floor(y * 2.3) + Math.floor(p.r() * 2)) % 9) < 2) p.set(x, y, l, 205); };
  G.lava = p => {
    const n = MC.noise('lava');
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = n(x / 4, y / 4) * 0.7 + n(x / 2, y / 2) * 0.3;
      p.set(x, y, p.n(rgb(v > 0.68 ? '#ffe14d' : v > 0.5 ? '#ffa22a' : v > 0.32 ? '#ea5f19' : '#b8340e'), 7));
    }
  };
  G.glass = p => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const edge = x === 0 || y === 0 || x === 15 || y === 15;
      if (edge) p.set(x, y, rgb('#d7eef7'), 255);
      else if ((x - y >= 2 && x - y <= 3 && x < 10) || (x - y === -1 && x > 4 && x < 8)) p.set(x, y, [255, 255, 255], 150);
      else p.set(x, y, rgb('#bfe3f0'), 45);
    }
  };
  const ore = (color, hl, dark, base) => p => {
    (G[base] || G.stone)(p); const c = rgb(color), h = rgb(hl), d = rgb(dark);
    for (let i = 0; i < 4; i++) {
      const cx = 2 + Math.floor(p.r() * 11), cy = 2 + Math.floor(p.r() * 11);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) if (p.r() < 0.8) p.set(cx + dx, cy + dy, c);
      p.set(cx, cy, h); p.set(cx + 1, cy + 1, d);
    }
  };
  G.ore_diamond = ore('#5ee3da', '#c8fffb', '#2a9c95');
  G.ore_gold = ore('#f5d240', '#fff3a6', '#c99a1c');
  G.ore_iron = ore('#d8af93', '#f4dccb', '#a47a5e');
  G.ore_emerald = ore('#2fd06a', '#a6ffc4', '#16893e');
  G.ore_redstone = ore('#e0261a', '#ff8a7a', '#8f1008');
  G.ore_coal = ore('#2a2a2a', '#555555', '#111111');
  G.ore_lapis = ore('#2c55c8', '#7ea0ff', '#16307a');
  G.ore_ruby = ore('#e8285a', '#ff9ab4', '#9a0f33');
  G.ore_sapphire = ore('#2f6bff', '#a9c4ff', '#1236a0');
  G.ore_amethyst = ore('#a45cf0', '#e2c4ff', '#6430a8');
  G.ore_diamond_deep = ore('#5ee3da', '#c8fffb', '#2a9c95', 'deepslate');
  G.obsidian = p => { p.fill('#150a20', 5); p.speck('#3b1d5c', 0.18, 6); p.speck('#25123a', 0.25, 4); };
  G.snow = p => { p.fill('#f3f7fd', 4); p.speck('#dde7f4', 0.18, 4); };
  G.ice = p => {
    p.fill('#9fc5f7', 7, 225); const l = rgb('#cfe3ff');
    for (let i = 0; i < 5; i++) { let x = Math.floor(p.r() * S), y = Math.floor(p.r() * S); for (let j = 0; j < 5; j++) { p.set(x, y, l, 235); x++; y += p.r() < 0.5 ? 1 : 0; } }
  };
  G.brick = p => {
    const m = rgb('#b9ada3'), cs = ['#9b4a3a', '#8b3f31', '#a85645'];
    for (let y = 0; y < S; y++) { const row = Math.floor(y / 4), off = (row % 2) * 4; for (let x = 0; x < S; x++) { if (y % 4 === 3 || ((x + off) % 8 === 7)) p.set(x, y, p.n(m, 5)); else p.set(x, y, p.n(rgb(cs[(Math.floor((x + off) / 8) + row) % 3]), 9)); } }
  };
  G.stone_brick = p => {
    const m = rgb('#5e5e5e');
    for (let y = 0; y < S; y++) { const row = Math.floor(y / 8), off = (row % 2) * 8; for (let x = 0; x < S; x++) { if (y % 8 === 7 || ((x + off) % 16 === 15)) p.set(x, y, p.n(m, 5)); else p.set(x, y, p.n(rgb('#8c8c8c'), 8)); } }
  };
  G.netherrack = p => { p.fill('#6d2a2a', 14); p.speck('#8b3a34', 0.2); p.speck('#4c1b1b', 0.2); };
  G.glowstone = p => { p.fill('#c48d40', 10); p.speck('#ffe08a', 0.35, 10); p.speck('#fff4c8', 0.12, 6); };
  G.slime = p => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const e = Math.min(x, y, 15 - x, 15 - y);
      if (e === 0) p.set(x, y, rgb('#5fa847'), 240);
      else if (e < 3) p.set(x, y, rgb('#8ad66c'), 165);
      else if (e === 3) p.set(x, y, rgb('#4f9139'), 235);
      else p.set(x, y, p.n(rgb('#6fbd55'), 5), 220);
    }
    p.set(2, 2, [235, 255, 225], 210); p.set(3, 2, [215, 255, 205], 180); p.set(2, 3, [215, 255, 205], 180);
  };
  G.honey = p => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = Math.min(x, y, 15 - x, 15 - y); p.set(x, y, p.n(rgb(e === 0 ? '#c97a10' : e === 1 ? '#f6b232' : '#f2a525'), 7), e === 0 ? 245 : 220); }
    for (let i = 0; i < 6; i++) p.set(2 + Math.floor(p.r() * 12), 2 + Math.floor(p.r() * 12), rgb('#ffd56e'), 235);
    p.set(2, 2, [255, 240, 190], 230); p.set(3, 2, [255, 230, 160], 220);
  };
  G.metal = p => {
    p.fill('#aab1b9', 4);
    for (let i = 0; i < S; i++) { p.set(i, 0, rgb('#7e858d')); p.set(i, 15, rgb('#6e757d')); p.set(0, i, rgb('#7e858d')); p.set(15, i, rgb('#6e757d')); p.set(i, 8, rgb('#8f969e')); }
    for (const [x, y] of [[2, 2], [13, 2], [2, 12], [13, 12]]) { p.set(x, y, rgb('#e4e8ec')); p.set(x + 1, y + 1, rgb('#6a7078')); }
  };
  const shiny = (base, hl, dark) => p => {
    p.fill(base, 5); const h = rgb(hl), d = rgb(dark);
    for (let i = 0; i < S; i++) { p.set(i, 0, h); p.set(0, i, h); p.set(i, 15, d); p.set(15, i, d); }
    for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) if (Math.abs(x - y) < 2 && x < 10) p.set(x, y, h);
  };
  G.gold_block = shiny('#f2c83a', '#fff09a', '#c99a1c');
  G.diamond_block = shiny('#5fdcd4', '#c6fffb', '#2a9c95');
  G.iron_block = shiny('#d9d9d9', '#ffffff', '#a9a9a9');
  G.emerald_block = shiny('#38cc6a', '#a8ffc6', '#178a40');
  G.redstone_block = shiny('#c4231a', '#ff7a6a', '#7e0e08');
  G.lapis_block = shiny('#2c52c2', '#7e9fff', '#16307a');
  G.amethyst_block = shiny('#9d5ae8', '#dcc0ff', '#5f2ea0');
  G.ruby_block = shiny('#d81e50', '#ff9ab4', '#8a0a2c');
  G.tnt = p => {
    const red = rgb('#d63a2a'), dr = rgb('#a92a1e'), w = rgb('#ece6dc'), bk = rgb('#2a2a2a');
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) p.set(x, y, (y >= 5 && y <= 10) ? w : ((x % 4 === 0) ? dr : red));
    const L = [[1, 6], [2, 6], [3, 6], [2, 7], [2, 8], [2, 9], [5, 6], [5, 7], [5, 8], [5, 9], [6, 7], [7, 8], [8, 6], [8, 7], [8, 8], [8, 9], [10, 6], [11, 6], [12, 6], [11, 7], [11, 8], [11, 9]];
    for (const [x, y] of L) p.set(x + 1, y, bk);
  };
  G.tnt_top = p => { p.fill('#c8392b', 7); for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) p.set(x, y, rgb('#8c8c8c')); for (let y = 7; y < 9; y++) for (let x = 7; x < 9; x++) p.set(x, y, rgb('#333333')); };
  G.quartz = p => { p.fill('#ece5dc', 3); for (let i = 0; i < S; i++) { p.set(i, 0, rgb('#d8d0c4')); p.set(0, i, rgb('#d8d0c4')); } };
  G.bookshelf = p => {
    G.planks(p); const cs = ['#a33a2c', '#2f5d9e', '#3e8a3a', '#c9a33a', '#6a3a8e', '#2a7d7d'];
    for (const y0 of [1, 9]) {
      let x = 1;
      while (x < 15) {
        const w = 1 + (p.r() < 0.4 ? 1 : 0), c = rgb(cs[Math.floor(p.r() * cs.length)]), h = 5 + (p.r() < 0.5 ? 1 : 0);
        for (let xx = x; xx < Math.min(15, x + w); xx++) for (let y = y0 + 6 - h; y < y0 + 6; y++) p.set(xx, y, y === y0 + 6 - h ? [c[0] + 40, c[1] + 40, c[2] + 40] : c);
        x += w;
      }
    }
  };
  G.pumpkin = p => { p.fill('#dc8420', 8); for (let y = 0; y < S; y++) for (const x of [0, 4, 8, 12]) p.set(x, y, rgb('#b5661a')); };
  G.jack = p => { G.pumpkin(p); const g = rgb('#ffe066'); for (const [x, y] of [[3, 4], [4, 4], [4, 5], [11, 4], [12, 4], [11, 5], [4, 10], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11], [11, 10]]) p.set(x, y, g); };
  G.mud = p => { p.fill('#4a3b34', 9); p.speck('#3a2d28', 0.25); };
  G.moss = p => { p.fill('#5b7c2b', 12); p.speck('#46651f', 0.3); };
  G.path = p => { p.fill('#9b8a52', 9); p.speck('#86764a', 0.25); };
  G.farmland = p => { p.fill('#5b3a22', 9); for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x++) p.set(x, y, rgb('#45291a')); };
  G.screen = p => { p.fill('#111a28', 3); const c = ['#3fd0ff', '#8a5cff', '#ff4fa8', '#4dff9a']; for (let y = 2; y < 14; y += 2) for (let x = 2; x < 14; x++) if (p.r() < 0.5) p.set(x, y, rgb(c[(x + y) % 4])); };
  G.tile_white = p => { p.fill('#e9ecef', 3); const l = rgb('#c6cbd1'); for (let i = 0; i < S; i++) { p.set(i, 7, l); p.set(7, i, l); p.set(i, 15, l); p.set(15, i, l); } };
  G.tile_blue = p => { p.fill('#7fb8e6', 4); const l = rgb('#5b93c4'); for (let i = 0; i < S; i++) { p.set(i, 7, l); p.set(7, i, l); p.set(i, 15, l); p.set(15, i, l); } };
  G.wall_yellow = p => { p.fill('#cdbb6a', 5); for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x++) if ((x + y) % 8 < 1) p.set(x, y, rgb('#b9a75a')); };
  G.carpet_yellow = p => { p.fill('#b5a256', 9); };
  G.red_carpet = p => { p.fill('#b3242b', 7); for (let i = 0; i < S; i++) { p.set(i, 0, rgb('#e0b84a')); p.set(i, 15, rgb('#e0b84a')); } };
  G.portal = p => { p.fill('#7a2cf0', 26, 215); p.speck('#c79bff', 0.2, 10, 225); };
  G.road = p => { p.fill('#3b3d42', 5); for (let x = 1; x < 15; x++) if (x % 6 < 3) p.set(x, 8, rgb('#f2d04a')); };
  G.concrete = p => { p.fill('#9ea3a8', 4); };
  G.wallpaper = p => { p.fill('#e8d9c2', 3); for (let x = 0; x < S; x += 4) for (let y = 0; y < S; y++) p.set(x, y, rgb('#d9c4a4')); };
  G.neon_floor = p => { p.fill('#1b1430', 4); for (let i = 0; i < S; i++) { p.set(i, 0, rgb('#a24dff')); p.set(0, i, rgb('#a24dff')); } };
  G.coral = p => { p.fill('#e86aa0', 18); p.speck('#ff9ac4', 0.25); };
  G.prismarine = p => { p.fill('#5fa89a', 14); p.speck('#3e8476', 0.3); p.speck('#8fd1c2', 0.12); };
  G.end_stone = p => { p.fill('#dfe0a4', 8); p.speck('#c8c88c', 0.25); };
  G.moon_rock = p => { p.fill('#a7a7ad', 9); p.speck('#8a8a92', 0.25); for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(p.r() * 11), y = 2 + Math.floor(p.r() * 11); p.set(x, y, rgb('#7a7a82')); p.set(x + 1, y, rgb('#7a7a82')); p.set(x, y + 1, rgb('#c4c4ca')); } };
  G.hay = p => { p.fill('#c9a53a', 10); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((x + y * 3) % 5 === 0) p.set(x, y, rgb('#a8862a')); for (let x = 0; x < S; x++) { p.set(x, 4, rgb('#8a5a2a')); p.set(x, 11, rgb('#8a5a2a')); } };
  G.wheat = p => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) p.set(x, y, [0, 0, 0], 0); for (let x = 1; x < S; x += 3) { const h = 9 + Math.floor(p.r() * 5); for (let y = S - h; y < S; y++) p.set(x, y, y < S - h + 3 ? rgb('#e0c048') : rgb('#7aa63a')); } };
  G.cloud = p => { p.fill('#ffffff', 3, 235); };
  G.chest = p => { p.fill('#a5742f', 7); for (let i = 0; i < S; i++) { p.set(i, 0, rgb('#4a3014')); p.set(i, 15, rgb('#4a3014')); p.set(0, i, rgb('#4a3014')); p.set(15, i, rgb('#4a3014')); p.set(i, 5, rgb('#4a3014')); } for (let y = 4; y < 8; y++) for (let x = 7; x < 9; x++) p.set(x, y, rgb('#d8d8d8')); };

  // 'c:#hex' — блок цвета с шумом, 'f:#hex' — ровный цвет, 'n:#hex' — светящийся
  T.get = function (name) {
    let c = cache.get(name); if (c) return c;
    const p = new Px(name);
    if (name.startsWith('c:')) p.fill(name.slice(2), 9);
    else if (name.startsWith('f:') || name.startsWith('n:')) p.fill(name.slice(2), 2);
    else (G[name] || G.stone)(p);
    c = p.canvas(); cache.set(name, c); return c;
  };
  T.put = (name, canvas) => cache.set(name, canvas); // готовая картинка (блоки механизмов)
  T.has = name => !!G[name] || /^[cfn]:/.test(name);
  const TRANS = /^(water|glass|slime|honey|ice|portal|cloud|wheat)$/;
  T.isTrans = name => TRANS.test(name);
  T.emissive = name => /^n:/.test(name) || /^(lava|glowstone|jack|screen|portal)$/.test(name);

  // «реалистичная» версия текстуры 64×64 для шейдера Ультра-реализм
  T.hd = function (name) {
    const key = 'hd:' + name; let c = cache.get(key); if (c) return c;
    const src = T.get(name); c = MC.canvas(64, 64); const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, 64, 64);
    const im = x.getImageData(0, 0, 64, 64), d = im.data, r = MC.rng(key), n = MC.noise(key);
    for (let y = 0; y < 64; y++) for (let xx = 0; xx < 64; xx++) {
      const i = (y * 64 + xx) * 4, e = Math.min(xx, y, 63 - xx, 63 - y);
      const ao = e < 4 ? (4 - e) * 0.045 : 0, hl = (xx < 3 || y < 3) ? 0.07 : 0;
      const g = (MC.fbm(n, xx / 7, y / 7, 3) - 0.5) * 34 + (r() - 0.5) * 12;
      for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - ao + hl) + g;
    }
    x.putImageData(im, 0, 0); cache.set(key, c); return c;
  };

  // затемнённые копии (свет на гранях) — кэш по уровням
  const shadeCache = new WeakMap();
  T.shaded = function (src, dark) {
    if (dark <= 0.015) return src;
    const lv = Math.min(16, Math.round(dark * 20));
    let m = shadeCache.get(src);
    if (!m || m.ver !== (src._ver || 0)) { m = { ver: src._ver || 0, lv: {} }; shadeCache.set(src, m); }
    let c = m.lv[lv]; if (c) return c;
    c = MC.canvas(src.width, src.height); const x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(0,0,0,' + (lv / 20) + ')'; x.fillRect(0, 0, c.width, c.height);
    m.lv[lv] = c; return c;
  };
})();
