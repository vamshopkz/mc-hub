'use strict';
// Живые превью шейдеров: физика песка/воды/лавы, волны, слизь и мёд, ветер, небо, дождь, факелы, снег.
(function () {
  const D = MC.demos = {};
  const PI = Math.PI;

  class Base {
    constructor(cv, p) { this.cv = cv; this.ctx = cv.getContext('2d'); this.p = p; this.W = cv.width; this.H = cv.height; this.t = 0; this.run = false; }
    start() {
      if (this.run) return; this.run = true; let last = performance.now();
      const loop = (now) => { if (!this.run) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; this.t += dt; this.step(dt); this.draw(); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop); this.bind();
    }
    stop() { this.run = false; cancelAnimationFrame(this.raf); if (this.unbind) this.unbind(); }
    bind() {
      const cv = this.cv;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; };
      const d = e => { this.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { } const p = pos(e); if (this.touch) this.touch(p[0], p[1], true); e.preventDefault(); };
      const m = e => { if (!this.down) return; const p = pos(e); if (this.touch) this.touch(p[0], p[1], false); e.preventDefault(); };
      const u = () => { if (this.down && this.release) this.release(); this.down = false; };
      cv.addEventListener('pointerdown', d); cv.addEventListener('pointermove', m); window.addEventListener('pointerup', u); window.addEventListener('pointercancel', u);
      this.unbind = () => { cv.removeEventListener('pointerdown', d); cv.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); window.removeEventListener('pointercancel', u); };
    }
    set() { }
    hint(text) {
      if (this.t > 4 || !text) return;
      const c = this.ctx, a = Math.min(1, (4 - this.t) / 1.2), s = Math.max(12, this.W * 0.04);
      c.globalAlpha = a; c.font = '800 ' + s + 'px system-ui,Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(text).width + s * 1.6; c.fillStyle = 'rgba(15,8,30,.72)';
      c.beginPath(); if (c.roundRect) c.roundRect(this.W / 2 - w / 2, s * 0.6, w, s * 2, s); else c.rect(this.W / 2 - w / 2, s * 0.6, w, s * 2); c.fill();
      c.fillStyle = '#fff'; c.fillText(text, this.W / 2, s * 1.6); c.globalAlpha = 1;
    }
  }

  // ================= ПЕСОК / ВОДА / ЛАВА =================
  const E = 0, SAND = 1, WATER = 2, LAVA = 3, STONE = 4, WET = 5, OBS = 6, STEAM = 7, GLASS = 8;
  class Sand extends Base {
    constructor(cv, p) {
      super(cv, p);
      this.gw = 120; this.gh = Math.max(40, Math.round(this.gw * this.H / this.W));
      const n = this.gw * this.gh;
      this.c = new Uint8Array(n); this.v = new Uint8Array(n); this.st = new Uint8Array(n); this.stamp = 1;
      this.off = MC.canvas(this.gw, this.gh); this.octx = this.off.getContext('2d'); this.img = this.octx.createImageData(this.gw, this.gh);
      this.r = MC.rng('sand-' + p); this.tool = p === 'lava' ? 'water' : p === 'mix' ? 'sand' : 'sand';
      this.bgc = new Float32Array(this.gh * 3);
      for (let y = 0; y < this.gh; y++) { const k = y / this.gh; this.bgc[y * 3] = 22 + 30 * k; this.bgc[y * 3 + 1] = 16 + 10 * k; this.bgc[y * 3 + 2] = 48 + 30 * k; }
      this.reset();
    }
    reset() {
      const gw = this.gw, gh = this.gh, c = this.c, p = this.p, n = MC.noise('ter-' + p);
      c.fill(0); this.v.fill(0); this.emit = [];
      const put = (x, y, t) => { if (x < 0 || y < 0 || x >= gw || y >= gh) return; const i = y * gw + x; c[i] = t; this.v[i] = Math.floor(this.r() * 256); };
      for (let x = 0; x < gw; x++) {
        let top;
        if (p === 'lava') top = gh - 5 - Math.floor((gw - x) / 16) * 5 - Math.floor(n(x / 9, 1) * 2);
        else top = gh - 6 - Math.floor(n(x / 16, 0) * 8);
        for (let y = top; y < gh; y++) put(x, y, STONE);
      }
      if (p === 'sand') {
        for (let x = Math.floor(gw * 0.4); x < gw * 0.62; x++) for (let y = Math.floor(gh * 0.5); y < gh * 0.5 + 3; y++) put(x, y, STONE);
        this.emit = [{ x: 0.24, t: SAND, w: 3, rate: 0.55 }, { x: 0.52, t: SAND, w: 2, rate: 0.45 }, { x: 0.8, t: SAND, w: 2, rate: 0.35 }];
      } else if (p === 'mix') {
        const x0 = Math.floor(gw * 0.42), x1 = Math.floor(gw * 0.94), yb = gh - 4;
        for (let x = x0; x < x1; x++) for (let y = Math.floor(gh * 0.55); y < yb; y++) { const i = y * gw + x; c[i] = (x === x0 || x === x1 - 1) ? STONE : (y > gh * 0.62 ? WATER : E); this.v[i] = Math.floor(this.r() * 256); }
        for (let x = x0; x < x1; x++) put(x, yb, STONE);
        this.emit = [{ x: 0.6, t: SAND, w: 3, rate: 0.5 }, { x: 0.2, t: SAND, w: 2, rate: 0.3 }, { x: 0.82, t: WATER, w: 2, rate: 0.3, every: 6 }];
      } else if (p === 'lava') {
        this.emit = [{ x: 0.08, t: LAVA, w: 4, rate: 0.6 }, { x: 0.86, t: WATER, w: 2, rate: 0.35, every: 5 }];
      } else {
        for (let x = Math.floor(gw * 0.15); x < gw * 0.35; x++) put(x, Math.floor(gh * 0.45), STONE);
        for (let x = Math.floor(gw * 0.6); x < gw * 0.85; x++) put(x, Math.floor(gh * 0.38), STONE);
        this.emit = [{ x: 0.22, t: SAND, w: 3, rate: 0.5 }, { x: 0.5, t: WATER, w: 3, rate: 0.45 }, { x: 0.74, t: LAVA, w: 3, rate: 0.4, every: 4 }];
      }
      this.count = 0; this.frame = 0;
    }
    set(k, v) { if (k === 'tool') this.tool = v; if (k === 'reset') this.reset(); }
    mv(i, j) { const c = this.c, v = this.v; const a = c[i]; c[i] = c[j]; c[j] = a; const b = v[i]; v[i] = v[j]; v[j] = b; this.st[j] = this.stamp; this.st[i] = this.stamp; }
    tick() {
      const gw = this.gw, gh = this.gh, c = this.c, st = this.st, r = this.r;
      this.stamp = (this.stamp % 250) + 1; const s = this.stamp; this.frame++;
      if (this.frame % 30 === 0) { let k = 0; for (let i = 0; i < c.length; i++) if (c[i] && c[i] !== STONE) k++; this.count = k; }
      if (this.count < c.length * 0.36) for (const e of this.emit) {
        if (e.every && Math.floor(this.t / e.every) % 2 === 1) continue;
        const x0 = Math.floor(e.x * gw);
        for (let dx = -e.w; dx <= e.w; dx++) { const i = gw + x0 + dx; if (c[i] === E && r() < e.rate * 0.5) { c[i] = e.t; this.v[i] = Math.floor(r() * 256); } }
      }
      for (let y = gh - 2; y >= 0; y--) {
        const ltr = ((y + s) & 1) === 0;
        for (let k = 0; k < gw; k++) {
          const x = ltr ? k : gw - 1 - k, i = y * gw + x, t = c[i];
          if (t === E || t === STONE || t === OBS || t === GLASS || t === STEAM || st[i] === s) continue;
          if (t === SAND || t === WET) this.powder(i, x, t);
          else if (t === WATER) this.liquid(i, x, 5);
          else if (t === LAVA) { if (this.lavaReact(i, x)) continue; if (r() < 0.22) this.liquid(i, x, 1); }
        }
      }
      for (let y = 1; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; if (c[i] === STEAM && st[i] !== s) this.steam(i, x, y); }
    }
    powder(i, x, t) {
      const gw = this.gw, c = this.c, r = this.r, b = i + gw, tb = c[b];
      if (tb === E || tb === STEAM) { this.mv(i, b); return; }
      if (tb === WATER || tb === LAVA) {
        if (r() < (tb === LAVA ? 0.12 : 0.45)) { if (tb === WATER && t === SAND) c[i] = WET; if (tb === LAVA) { if (t === SAND && r() < 0.35) c[i] = GLASS; else if (t === WET) { c[i] = SAND; } } this.mv(i, b); }
        return;
      }
      if (t === WET && r() < 0.72) return;
      const d = r() < 0.5 ? -1 : 1;
      for (const dd of [d, -d]) {
        const nx = x + dd; if (nx < 0 || nx >= this.gw) continue;
        const j = b + dd, tj = c[j], side = c[i + dd];
        if ((tj === E || tj === STEAM) && (side === E || side === WATER || side === STEAM)) { this.mv(i, j); return; }
        if (tj === WATER && side !== STONE && r() < 0.3) { if (t === SAND) c[i] = WET; this.mv(i, j); return; }
      }
      if (t === SAND) for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, i - gw]) if (j >= 0 && c[j] === WATER && r() < 0.05) { c[i] = WET; if (r() < 0.5) c[j] = E; break; }
    }
    liquid(i, x, disp) {
      const gw = this.gw, c = this.c, r = this.r, b = i + gw;
      if (c[b] === E || c[b] === STEAM) { this.mv(i, b); return; }
      const d = r() < 0.5 ? -1 : 1;
      for (const dd of [d, -d]) { const nx = x + dd; if (nx < 0 || nx >= gw) continue; if ((c[b + dd] === E || c[b + dd] === STEAM) && c[i + dd] === E) { this.mv(i, b + dd); return; } }
      for (const dd of [d, -d]) {
        let j = i, moved = 0;
        for (let k = 1; k <= disp; k++) { const nx = x + dd * k; if (nx < 0 || nx >= gw) break; const q = i + dd * k; if (c[q] !== E) break; j = q; moved = k; if (c[q + gw] === E) break; }
        if (moved) { this.mv(i, j); return; }
      }
    }
    lavaReact(i, x) {
      const gw = this.gw, c = this.c, r = this.r;
      for (const j of [i - gw, i + gw, x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1]) {
        if (j < 0 || j >= c.length) continue;
        if (c[j] === WATER) { c[i] = r() < 0.6 ? OBS : STONE; this.v[i] = Math.floor(r() * 256); c[j] = STEAM; this.v[j] = 0; return true; }
        if (c[j] === WET && r() < 0.05) { c[j] = SAND; if (j - gw >= 0 && c[j - gw] === E) { c[j - gw] = STEAM; this.v[j - gw] = 0; } }
      }
      return false;
    }
    steam(i, x, y) {
      const gw = this.gw, c = this.c, r = this.r;
      this.v[i] = Math.min(255, this.v[i] + 1);
      if (this.v[i] > 150 + (i % 50) || r() < 0.003) { c[i] = r() < 0.12 ? WATER : E; this.v[i] = Math.floor(r() * 256); return; }
      if (c[i - gw] === E && r() < 0.8) { this.mv(i, i - gw); return; }
      const d = r() < 0.5 ? -1 : 1, nx = x + d;
      if (nx >= 0 && nx < gw && c[i + d] === E) this.mv(i, i + d);
    }
    touch(px, py) {
      const gx = Math.floor(px / this.W * this.gw), gy = Math.floor(py / this.H * this.gh), rad = 3;
      const T = { sand: SAND, water: WATER, lava: LAVA, stone: STONE }[this.tool];
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > rad * rad) continue;
        const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= this.gw || y >= this.gh) continue;
        const i = y * this.gw + x;
        if (this.tool === 'erase') { this.c[i] = E; continue; }
        if (T === STONE) { this.c[i] = STONE; this.v[i] = Math.floor(this.r() * 256); continue; }
        if (this.c[i] === E && this.r() < 0.5) { this.c[i] = T; this.v[i] = Math.floor(this.r() * 256); }
      }
    }
    step() { this.tick(); this.tick(); }
    draw() {
      const d = this.img.data, c = this.c, v = this.v, gw = this.gw, tm = this.t, bg = this.bgc;
      for (let i = 0; i < c.length; i++) {
        const o = i * 4, t = c[i]; let r, g, b;
        if (t === E) { const y = (i / gw) | 0; r = bg[y * 3]; g = bg[y * 3 + 1]; b = bg[y * 3 + 2]; }
        else if (t === SAND) { const k = (v[i] & 31) - 16; r = 224 + k; g = 202 + k; b = 130 + k * 0.6; }
        else if (t === WATER) { const x = i % gw, y = (i / gw) | 0; const w = Math.sin(tm * 3 + x * 0.35 + y * 0.25) * 12; const k = (v[i] & 15) - 8; r = 44 + k; g = 110 + w + k; b = 228 + w * 0.4; }
        else if (t === LAVA) { const x = i % gw; const f = Math.sin(tm * 1.8 + x * 0.25 + (v[i] & 63) * 0.2) * 30; r = 250; g = 105 + f + (v[i] & 31); b = 20 + (f > 18 ? 30 : 0); }
        else if (t === STONE) { const k = (v[i] & 31) - 16; r = 108 + k; g = 108 + k; b = 116 + k; }
        else if (t === WET) { const k = (v[i] & 31) - 16; r = 146 + k; g = 120 + k; b = 76 + k * 0.6; }
        else if (t === OBS) { const k = (v[i] & 15) - 8; r = 34 + k; g = 18 + k; b = 54 + k * 1.5; }
        else if (t === STEAM) { const y = (i / gw) | 0; const a = Math.max(0, 1 - v[i] / 200) * 0.75; r = bg[y * 3] * (1 - a) + 235 * a; g = bg[y * 3 + 1] * (1 - a) + 235 * a; b = bg[y * 3 + 2] * (1 - a) + 245 * a; }
        else { const k = v[i] & 15; r = 190 + k; g = 228 + k; b = 242; }
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
      this.octx.putImageData(this.img, 0, 0);
      this.ctx.imageSmoothingEnabled = false; this.ctx.drawImage(this.off, 0, 0, this.W, this.H);
      this.hint('Рисуй пальцем!');
    }
    warm() { for (let i = 0; i < 260; i++) { this.t += 1 / 60; this.tick(); } }
  }

  // ================= ВОЛНЫ НА ВОДЕ =================
  class Water extends Base {
    constructor(cv, p) {
      super(cv, p);
      this.gw = 150; this.gh = Math.max(50, Math.round(this.gw * this.H / this.W));
      const n = this.gw * this.gh;
      this.a = new Float32Array(n); this.b = new Float32Array(n);
      this.off = MC.canvas(this.gw, this.gh); this.octx = this.off.getContext('2d'); this.img = this.octx.createImageData(this.gw, this.gh);
      this.r = MC.rng('water-' + p); this.next = 0;
      if (p && p.color) { const c = MC.hex(p.color), mx = Math.max(c[0], c[1], c[2], 1); this.ctint = c.map(v => 0.35 + v / mx * 0.85); }
      this.bottom = new Uint8ClampedArray(n * 4); this.makeBottom(); this.work = new Uint8ClampedArray(n * 4);
      this.fish = p === 'reef' ? [0, 1, 2, 3, 4].map(i => ({ x: this.r() * this.gw, y: 10 + this.r() * (this.gh - 20), s: 6 + this.r() * 8, sp: 8 + this.r() * 10, col: [[255, 140, 40], [40, 210, 255], [255, 220, 40], [255, 80, 170], [120, 255, 120]][i] })) : [];
    }
    makeBottom() {
      const gw = this.gw, gh = this.gh, B = this.bottom, r = MC.rng('bot' + this.p), n = MC.noise('bot' + this.p);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = (y * gw + x) * 4; let col;
        if (this.p === 'reef' || this.p === 'tropic') {
          const v = MC.fbm(n, x / 14, y / 14, 3), k = (r() - 0.5) * 14;
          col = [222 + k - v * 40, 205 + k - v * 40, 150 + k - v * 30];
          const c2 = n(x / 9 + 40, y / 9);
          if (c2 > 0.72) col = [240, 110 + v * 60, 150]; else if (c2 < 0.2) col = [60 + v * 30, 150 + v * 40, 80];
        } else {
          const tx = x % 12, ty = y % 12, grout = tx === 0 || ty === 0, k = (r() - 0.5) * 8;
          col = grout ? [70, 150, 180] : [120 + k, 205 + k, 230 + k];
          const deep = 1 - y / gh * 0.5; col = col.map(c => c * (0.7 + 0.3 * (1 - deep)));
        }
        B[i] = col[0]; B[i + 1] = col[1]; B[i + 2] = col[2]; B[i + 3] = 255;
      }
    }
    drop(x, y, rad, str) {
      const gw = this.gw, gh = this.gh;
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.hypot(dx, dy); if (d > rad) continue;
        const xx = Math.round(x + dx), yy = Math.round(y + dy); if (xx < 1 || yy < 1 || xx >= gw - 1 || yy >= gh - 1) continue;
        this.a[yy * gw + xx] += str * (1 - d / rad);
      }
    }
    wave() {
      const gw = this.gw, gh = this.gh, a = this.a, b = this.b;
      for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; b[i] = ((a[i - 1] + a[i + 1] + a[i - gw] + a[i + gw]) * 0.5 - b[i]) * 0.985; }
      this.a = b; this.b = a;
    }
    step(dt) {
      this.next -= dt;
      if (this.next <= 0) { this.drop(this.r() * this.gw, this.r() * this.gh, 2.5, 260 + this.r() * 200); this.next = 0.35 + this.r() * 0.8; }
      this.wave(); this.wave();
      for (const f of this.fish) { f.x += f.sp * dt; if (f.x > this.gw + 10) { f.x = -10; f.y = 10 + this.r() * (this.gh - 20); } }
    }
    touch(x, y) { this.drop(x / this.W * this.gw, y / this.H * this.gh, 3, 420); }
    draw() {
      const gw = this.gw, gh = this.gh, a = this.a, src = this.work, d = this.img.data;
      src.set(this.bottom);
      for (const f of this.fish) {
        for (let k = 0; k < f.s; k++) for (let j = -2; j <= 2; j++) {
          const xx = Math.round(f.x - k), yy = Math.round(f.y + j + Math.sin(this.t * 4 + f.x * 0.2) * 1.2);
          if (Math.abs(j) > 2 - (k < 2 ? 1 : 0) || xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
          const i = (yy * gw + xx) * 4, shade = k > f.s - 3 ? 0.7 : 1; src[i] = f.col[0] * shade; src[i + 1] = f.col[1] * shade; src[i + 2] = f.col[2] * shade;
        }
      }
      const reef = this.p === 'reef' || this.p === 'tropic';
      for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
        const i = y * gw + x, dx = a[i - 1] - a[i + 1], dy = a[i - gw] - a[i + gw];
        let sx = Math.round(x + dx * 0.04), sy = Math.round(y + dy * 0.04);
        sx = sx < 0 ? 0 : sx >= gw ? gw - 1 : sx; sy = sy < 0 ? 0 : sy >= gh ? gh - 1 : sy;
        const s = (sy * gw + sx) * 4, o = i * 4;
        const lap = (a[i - 1] + a[i + 1] + a[i - gw] + a[i + gw] - 4 * a[i]);
        const light = (dx + dy) * 0.25, caust = Math.max(0, -lap) * 0.07;
        const tint = this.ctint || (this.p === 'tropic' ? [0.55, 1.08, 1.0] : this.p === 'pink' ? [1.12, 0.72, 0.95] : reef ? [0.78, 0.95, 1.05] : [0.8, 0.98, 1.08]);
        d[o] = src[s] * tint[0] + light + caust; d[o + 1] = src[s + 1] * tint[1] + light + caust; d[o + 2] = src[s + 2] * tint[2] + light * 1.1 + caust;
        if (light > 18) { d[o] += 40; d[o + 1] += 40; d[o + 2] += 40; }
        d[o + 3] = 255;
      }
      this.octx.putImageData(this.img, 0, 0);
      const c = this.ctx; c.imageSmoothingEnabled = true; c.drawImage(this.off, 1, 1, gw - 2, gh - 2, 0, 0, this.W, this.H);
      const g = c.createRadialGradient(this.W * 0.85, this.H * 0.1, 0, this.W * 0.85, this.H * 0.1, this.W * 0.6);
      g.addColorStop(0, 'rgba(255,255,240,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
      this.hint('Нажми на воду!');
    }
    warm() { for (let i = 0; i < 6; i++) this.drop(this.r() * this.gw, this.r() * this.gh, 3, 400); for (let i = 0; i < 40; i++) this.wave(); }
  }

  // ================= СЛИЗЬ И МЁД =================
  class Squish extends Base {
    constructor(cv, p) {
      super(cv, p);
      this.honey = p === 'honey';
      this.bs = this.H / 4.7; this.gy = this.H - this.bs * 1.05; this.ps = this.bs / 16;
      this.skin = MC.art.skin(this.honey ? 'girl' : 'nubik'); this.dark = MC.tex.shaded(this.skin, 0.3);
      const n = this.honey ? 3 : 1, w = this.bs;
      this.blocks = []; for (let k = 0; k < n; k++) this.blocks.push({ x: this.W / 2 - n * w / 2 + k * w, s: 1, vs: 0 });
      this.ch = { x: this.W * 0.12, y: this.gy, vy: 0, on: null, walk: 0, bounces: 0 };
      this.drips = []; this.r = MC.rng('sq');
    }
    blockAt(x) { for (const b of this.blocks) if (x > b.x + 2 && x < b.x + this.bs - 2) return b; return null; }
    top(b) { return this.gy - this.bs * b.s; }
    jump(v) { const c = this.ch; if (c.y >= (c.on ? this.top(c.on) : this.gy) - 1) { c.vy = -v; c.on = null; c.contact = false; } }
    touch(x, y, first) { if (first) this.jump(this.bs * (this.honey ? 6 : 9)); }
    set(k) { if (k === 'jump') this.touch(0, 0, true); }
    step(dt) {
      const c = this.ch, bs = this.bs, g = bs * 26, K = this.honey ? 22 : 170, C = this.honey ? 9 : 5;
      for (const b of this.blocks) {
        const load = c.contact && c.on === b ? (this.honey ? 0.22 : 0) : 0;
        const acc = -K * (b.s - (1 - load)) - C * b.vs; b.vs += acc * dt; b.s += b.vs * dt; b.s = Math.max(0.42, Math.min(1.25, b.s));
      }
      const speed = (c.on && this.honey) ? bs * 0.35 : bs * 1.3;
      if (!(c.contact && !this.honey)) c.x += speed * dt;
      c.walk += dt * (c.on && this.honey ? 4 : 9);
      if (c.x > this.W + bs) { c.x = -bs; c.bounces = 0; }
      const under = this.blockAt(c.x);
      if (!c.contact) {
        c.vy += g * dt; c.y += c.vy * dt;
        if (under && c.vy > 0 && c.y >= this.top(under) && c.y - c.vy * dt <= this.top(under) + 4) {
          c.contact = true; c.on = under; c.land = c.vy; under.vs = -c.vy / bs * (this.honey ? 0.45 : 0.32); c.vy = 0;
        } else if (c.y >= this.gy) { c.y = this.gy; c.vy = 0; c.on = null; }
        if (!under && !c.on && c.y >= this.gy - 1) { const ahead = this.blockAt(c.x + bs * 0.55); if (ahead) this.jump(bs * 7.6); }
      } else {
        const b = c.on; c.y = this.top(b);
        if (!this.honey) {
          if (b.vs >= 0 && b.s < 0.99) { c.contact = false; c.on = null; c.bounces++; c.vy = -Math.min(bs * 13, Math.max(Math.abs(c.land) * 1.08, bs * 10)); }
        } else {
          if (!under) { c.contact = false; c.on = null; } else if (under !== b) { c.on = under; }
          if (this.r() < dt * 2.5) this.drips.push({ x: b.x + this.r() * bs, y: this.gy, vy: 0, life: 1.4 });
        }
      }
      for (const d of this.drips) { d.vy += bs * 2 * dt; d.y += d.vy * dt; d.life -= dt; }
      this.drips = this.drips.filter(d => d.life > 0);
    }
    drawChar() {
      const c = this.ctx, ch = this.ch, ps = this.ps, sk = this.skin, dk = this.dark, R = MC.skins.rect;
      const crawl = this.honey && ch.on;
      const sw = ch.contact && !this.honey ? 0 : Math.sin(ch.walk) * (crawl ? 0.35 : 0.6);
      const air = !ch.contact && ch.y < this.gy - 2 && !ch.on;
      c.save(); c.translate(ch.x, ch.y);
      if (crawl) { c.scale(1, 0.78); }
      const lim = (src, part, over, ang, px, py, w, h, ox, oy) => {
        c.save(); c.translate(px * ps, py * ps); c.rotate(ang);
        const [sx, sy] = R(part, 'right'); c.drawImage(src, sx, sy, w, h, ox * ps, oy * ps, w * ps, h * ps);
        const [qx, qy] = R(over, 'right'); c.drawImage(src, qx, qy, w, h, ox * ps, oy * ps, w * ps, h * ps);
        c.restore();
      };
      const legA = air ? 0.5 : sw, armA = air ? -2.4 : -sw;
      lim(dk, 'rleg', 'rpants', -legA, 0, -12, 4, 12, -2, 0);
      lim(dk, 'rarm', 'rsleeve', -armA, 0, -22, 4, 12, -2, -2);
      c.save(); if (crawl) { c.translate(0, -12 * ps); c.rotate(0.45); c.translate(0, 12 * ps); }
      const [bx, by] = R('body', 'right'); c.drawImage(sk, bx, by, 4, 12, -2 * ps, -24 * ps, 4 * ps, 12 * ps);
      const [jx, jy] = R('jacket', 'right'); c.drawImage(sk, jx, jy, 4, 12, -2 * ps, -24 * ps, 4 * ps, 12 * ps);
      const [hx, hy] = R('head', 'right'); c.drawImage(sk, hx, hy, 8, 8, -4 * ps, -32 * ps, 8 * ps, 8 * ps);
      const [tx, ty] = R('hat', 'right'); c.drawImage(sk, tx, ty, 8, 8, -4.5 * ps, -32.5 * ps, 9 * ps, 9 * ps);
      lim(sk, 'rarm', 'rsleeve', armA, 0, -22, 4, 12, -2, -2);
      c.restore();
      lim(sk, 'rleg', 'rpants', legA, 0, -12, 4, 12, -2, 0);
      c.restore();
    }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, bs = this.bs;
      c.imageSmoothingEnabled = false;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6fb4ff'); g.addColorStop(1, '#d8eeff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.85)'; const u = bs / 5;
      for (let i = 0; i < 3; i++) { const x = ((i * W * 0.4 + this.t * 12) % (W + 8 * u)) - 4 * u; c.fillRect(x, H * 0.12 + i * u * 3, u * 8, u * 2); c.fillRect(x + u * 2, H * 0.12 + i * u * 3 - u, u * 4, u); }
      c.fillStyle = '#7fb06a'; for (let x = 0; x < W; x += u * 4) { const h = (Math.sin(x * 0.013) * 0.5 + 0.8) * bs; c.fillRect(x, this.gy - h, u * 4 + 1, h); }
      const gt = MC.tex.get('grass_side'), dt = MC.tex.get('dirt');
      for (let x = 0; x < W + bs; x += bs) { c.drawImage(gt, x, this.gy, bs, bs); c.drawImage(dt, x, this.gy + bs, bs, bs); }
      const tex = MC.tex.get(this.honey ? 'honey' : 'slime');
      for (const b of this.blocks) {
        const h = bs * b.s, w = bs / Math.sqrt(b.s), x = b.x + bs / 2 - w / 2;
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 2, this.gy - 3, w, 3);
        c.drawImage(tex, x, this.gy - h, w, h);
        if (this.honey && b.s < 0.97) { c.fillStyle = 'rgba(240,160,30,.85)'; const bulge = (1 - b.s) * bs * 0.5; c.fillRect(x - bulge * 0.4, this.gy - bulge, bulge * 0.4, bulge); c.fillRect(x + w, this.gy - bulge, bulge * 0.4, bulge); }
      }
      for (const d of this.drips) { c.fillStyle = 'rgba(240,160,30,' + Math.min(1, d.life) + ')'; c.fillRect(d.x, d.y - 4, 3, 6); }
      this.drawChar();
      this.hint(this.honey ? 'Ползём по мёду. Нажми — прыжок' : 'Нажми, чтобы прыгнуть!');
    }
    warm() { for (let i = 0; i < 70; i++) { this.t += 1 / 60; this.step(1 / 60); } }
  }

  // ================= ВЕТЕР =================
  class Wind extends Base {
    constructor(cv, p) {
      super(cv, p);
      this.w = typeof p === 'number' ? p : (p && p.w) || 0.45; this.kind = (p && p.leaf) || null; this.bs = this.H / 9; this.gy = this.H - this.bs * 1.4; this.r = MC.rng('wind');
      const bs = this.bs, cols = Math.ceil(this.W / bs);
      const LF = this.kind === 'petal' ? 'leaves_cherry' : this.kind === 'autumn' ? 'leaves_autumn' : null;
      this.trees = [[0.16, 5, LF || 'leaves'], [0.5, 6, LF || 'leaves'], [0.83, 4, LF || 'leaves_autumn']].map(([fx, h, lf], k) => ({ x: Math.round(fx * cols) * bs, h, leaf: lf, ph: k * 1.7, cells: [] }));
      for (const t of this.trees) { for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) { if (Math.abs(dx) === 2 && Math.abs(dy) === 1) continue; t.cells.push([dx, dy]); } t.cells.push([-1, 2], [0, 2], [1, 2]); }
      this.leaves = []; this.drops = [];
    }
    set(k, v) { if (k === 'wind') this.w = v; }
    gust() { const w = this.w; return w * (0.78 + 0.22 * Math.sin(this.t * 0.9) + 0.12 * Math.sin(this.t * 2.6 + 1)); }
    step(dt) {
      const g = this.gust(), bs = this.bs;
      if (this.w > 0.15 && this.r() < dt * (2 + this.w * 26)) { const t = this.trees[Math.floor(this.r() * 3)]; this.leaves.push({ x: t.x + (this.r() * 4 - 2) * bs, y: this.gy - (t.h + 0.5 + this.r() * 2) * bs, a: this.r() * 6, col: t.leaf === 'leaves_cherry' ? (this.r() < 0.5 ? '#ffb3d1' : '#ff8fbf') : t.leaf === 'leaves_autumn' ? (this.r() < 0.5 ? '#d9772a' : '#f2a23b') : '#4f9a35' }); }
      for (const l of this.leaves) { l.x += (bs * 0.4 + g * bs * 5) * dt; l.y += (bs * 0.5 + Math.sin(this.t * 4 + l.a) * bs * 0.6) * dt; l.a += dt * (3 + g * 6); }
      this.leaves = this.leaves.filter(l => l.x < this.W + 20 && l.y < this.gy + 10);
      if (this.w > 0.72) { for (let i = 0; i < 6; i++) this.drops.push({ x: this.r() * (this.W + 200) - 200, y: -10, v: this.H * (1.6 + this.r()) }); }
      for (const d of this.drops) { d.y += d.v * dt; d.x += g * this.H * 0.9 * dt; }
      this.drops = this.drops.filter(d => d.y < this.gy);
      if (this.w > 0.85 && this.r() < dt * 0.25) this.flash = 1;
      if (this.flash) this.flash = Math.max(0, this.flash - dt * 2.5);
    }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, bs = this.bs, g = this.gust(), t = this.t, storm = Math.max(0, (this.w - 0.6) / 0.4);
      c.imageSmoothingEnabled = false;
      const top = [111 - storm * 70, 180 - storm * 110, 255 - storm * 140], bot = [216 - storm * 110, 238 - storm * 120, 255 - storm * 120];
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgb(' + top.map(Math.round) + ')'); gr.addColorStop(1, 'rgb(' + bot.map(Math.round) + ')'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const u = bs / 4; c.fillStyle = storm > 0.3 ? 'rgba(90,95,110,.9)' : 'rgba(255,255,255,.9)';
      for (let i = 0; i < 4; i++) { const sp = 8 + 90 * g; const x = ((i * W * 0.33 + t * sp) % (W + 10 * u)) - 5 * u; const y = H * 0.08 + (i % 2) * u * 4; c.fillRect(x, y, u * 10, u * 2.4); c.fillRect(x + u * 2, y - u * 1.4, u * 6, u * 1.6); }
      const gs = MC.tex.get('grass_side'), dt = MC.tex.get('dirt');
      for (let x = 0; x < W + bs; x += bs) { c.drawImage(gs, x, this.gy, bs, bs); c.drawImage(dt, x, this.gy + bs, bs, bs); }
      c.fillStyle = '#4c9a30';
      for (let x = 0; x < W; x += Math.max(3, bs / 6)) { const sway = Math.sin(t * 3 + x * 0.08) * (0.3 + g) * bs * 0.12 + g * bs * 0.18; c.beginPath(); c.moveTo(x, this.gy + 1); c.lineTo(x + 2.5, this.gy + 1); c.lineTo(x + 1.2 + sway, this.gy - bs * 0.28); c.fill(); }
      const log = MC.tex.get('log');
      for (const tr of this.trees) {
        const bend = k => bs * 1.25 * Math.pow(g, 1.6) * Math.pow(k / tr.h, 2);
        for (let k = 0; k < tr.h; k++) { const x0 = bend(k), x1 = bend(k + 1); c.save(); c.translate(tr.x + bs / 2 + (x0 + x1) / 2, this.gy - (k + 0.5) * bs); c.rotate(Math.atan2(x1 - x0, bs)); c.drawImage(log, -bs / 2, -bs / 2, bs, bs + 1); c.restore(); }
        const lf = MC.tex.get(tr.leaf), sway = Math.sin(t * 2.2 + tr.ph) * bs * 0.1 * (0.3 + g), base = bend(tr.h) + sway;
        tr.cells.forEach(([dx, dy], i) => {
          const j = Math.sin(t * 5.5 + i * 1.7 + tr.ph) * bs * 0.06 * (0.2 + g), rot = Math.sin(t * 4 + i) * 0.07 * (0.2 + g);
          const x = tr.x + dx * bs + base + j * (1 + dy * 0.5) + (dy + 1) * g * bs * 0.08, y = this.gy - (tr.h + dy) * bs;
          c.save(); c.translate(x + bs / 2, y + bs / 2); c.rotate(rot); c.drawImage(lf, -bs / 2 - 0.5, -bs / 2 - 0.5, bs + 1, bs + 1);
          c.fillStyle = 'rgba(255,255,220,' + (0.08 + 0.08 * Math.sin(t * 7 + i)) * (0.3 + g) + ')'; c.fillRect(-bs / 2, -bs / 2, bs, bs * 0.3); c.restore();
        });
      }
      for (const l of this.leaves) { c.save(); c.translate(l.x, l.y); c.rotate(l.a); c.fillStyle = l.col; c.fillRect(-bs * 0.09, -bs * 0.05, bs * 0.18, bs * 0.1); c.restore(); }
      if (this.drops.length) { c.strokeStyle = 'rgba(200,220,255,.55)'; c.lineWidth = 1.5; c.beginPath(); for (const d of this.drops) { c.moveTo(d.x, d.y); c.lineTo(d.x - g * 14, d.y - 18); } c.stroke(); }
      if (storm > 0) { c.fillStyle = 'rgba(20,25,45,' + storm * 0.25 + ')'; c.fillRect(0, 0, W, H); }
      if (this.flash) { c.fillStyle = 'rgba(255,255,255,' + this.flash * 0.6 + ')'; c.fillRect(0, 0, W, H); }
    }
    warm() { for (let i = 0; i < 90; i++) { this.t += 1 / 30; this.step(1 / 30); } }
  }

  // ================= УЛЬТРА РЕАЛИЗМ (сравнение) =================
  class HD extends Base {
    constructor(cv, p) {
      super(cv, p); this.pos = 0.5; this.auto = 0;
      const build = () => {
        const S = MC.r3d.scene();
        for (let x = 0; x < 9; x++) for (let z = 0; z < 7; z++) S.block(x, 0, z, (x > 5 && z > 3) ? 'water' : 'grass');
        for (let x = 0; x < 9; x++) for (let z = 0; z < 7; z++) if (x === 8 || z === 6) { S.block(x, -1, z, 'dirt'); S.block(x, -2, z, (x + z) % 3 ? 'stone' : 'ore_diamond'); }
        for (let i = 0; i < 4; i++) S.block(1, 1 + i, 1, 'log');
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 4; dy++) if (!(dx === 0 && dz === 0 && dy < 4) && !(Math.abs(dx) === 2 && Math.abs(dz) === 2)) S.block(1 + dx, 1 + dy, 1 + dz, 'leaves');
        S.block(1, 6, 1, 'leaves');
        for (const [x, z] of [[4, 1], [5, 1], [4, 2]]) S.block(x, 1, z, 'cobble'); S.block(4, 2, 1, 'cobble');
        S.block(3, 1, 5, 'sand'); S.block(4, 1, 5, 'sand'); S.block(2, 1, 4, 'planks');
        return S;
      };
      const W = this.W, H = this.H;
      this.a = MC.canvas(W, H); this.b = MC.canvas(W, H);
      const bgA = (c) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#78b8ff'); g.addColorStop(1, '#cfe8ff'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
      const bgB = (c) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3f8ff0'); g.addColorStop(0.6, '#ffd9a8'); g.addColorStop(1, '#ffb27a'); c.fillStyle = g; c.fillRect(0, 0, W, H); MC.art.glow(c, W * 0.82, H * 0.2, W * 0.3, 'rgba(255,240,200,.8)'); };
      build().render(this.a.getContext('2d'), W, H, { pad: W * 0.05, bg: bgA });
      const bc = this.b.getContext('2d');
      build().render(bc, W, H, { pad: W * 0.05, bg: bgB, hd: true, smooth: true });
      const g2 = bc.createLinearGradient(W, 0, 0, H); g2.addColorStop(0, 'rgba(255,200,120,.28)'); g2.addColorStop(0.5, 'rgba(255,200,120,0)'); g2.addColorStop(1, 'rgba(40,20,80,.25)'); bc.fillStyle = g2; bc.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) { bc.save(); bc.translate(W * 0.82, H * 0.2); bc.rotate(2.0 + i * 0.13); bc.fillStyle = 'rgba(255,240,200,.07)'; bc.fillRect(0, -W * 0.02, W * 1.3, W * 0.04); bc.restore(); }
      const vg = bc.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); bc.fillStyle = vg; bc.fillRect(0, 0, W, H);
    }
    touch(x) { this.pos = Math.max(0.03, Math.min(0.97, x / this.W)); this.auto = 3; }
    step(dt) { if (this.auto > 0) this.auto -= dt; else this.pos += (0.5 + 0.32 * Math.sin(this.t * 0.9) - this.pos) * Math.min(1, dt * 3); }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, x = this.pos * W;
      c.drawImage(this.a, 0, 0); c.save(); c.beginPath(); c.rect(x, 0, W - x, H); c.clip(); c.drawImage(this.b, 0, 0); c.restore();
      c.fillStyle = '#fff'; c.fillRect(x - 1.5, 0, 3, H);
      const r = Math.max(14, W * 0.045); c.beginPath(); c.arc(x, H / 2, r, 0, PI * 2); c.fillStyle = '#8f2cff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - r * 0.55, H / 2); c.lineTo(x - r * 0.15, H / 2 - r * 0.35); c.lineTo(x - r * 0.15, H / 2 + r * 0.35); c.fill(); c.beginPath(); c.moveTo(x + r * 0.55, H / 2); c.lineTo(x + r * 0.15, H / 2 - r * 0.35); c.lineTo(x + r * 0.15, H / 2 + r * 0.35); c.fill();
      MC.art.label(c, 'ОБЫЧНО', W * 0.03, H * 0.08, W * 0.045, '#ffffff');
      MC.art.label(c, 'УЛЬТРА', W * 0.97, H * 0.08, W * 0.045, '#ffd27a', 'right');
    }
    warm() { }
  }

  // ================= НЕБО: сияние и закат =================
  class Sky extends Base {
    constructor(cv, p) {
      super(cv, p); this.r = MC.rng('sky' + p); this.stars = [];
      for (let i = 0; i < 90; i++) this.stars.push([this.r() * this.W, this.r() * this.H * 0.6, this.r() * 6, this.r() < 0.15 ? 2 : 1]);
      this.shoot = null;
      const bs = this.W / 22; this.bs = bs;
      const n = MC.noise('mount' + p); this.mount = []; for (let x = 0; x < this.W / bs + 1; x++) this.mount.push(Math.round(3 + n(x / 5, 0) * 5 + n(x / 2, 3) * 1.5));
    }
    step(dt) { if (!this.shoot && this.r() < dt * 0.25) this.shoot = { x: this.r() * this.W * 0.7, y: this.r() * this.H * 0.3, l: 0 }; if (this.shoot) { this.shoot.l += dt; if (this.shoot.l > 0.9) this.shoot = null; } }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, t = this.t, bs = this.bs, horizon = H * 0.66, M = this.p, sunset = M === 'sunset' || M === 'mist', night = !sunset, aur = M === 'aurora' || M === 'stars';
      const g = c.createLinearGradient(0, 0, 0, horizon);
      if (M === 'mist') { g.addColorStop(0, '#9fc2e8'); g.addColorStop(1, '#f4e6d0'); } else if (sunset) { g.addColorStop(0, '#3a2a8a'); g.addColorStop(0.45, '#ff5a7a'); g.addColorStop(1, '#ffb347'); } else if (M === 'neon') { g.addColorStop(0, '#12002a'); g.addColorStop(1, '#4a0f7a'); } else { g.addColorStop(0, '#020615'); g.addColorStop(1, '#0d1f45'); }
      c.fillStyle = g; c.fillRect(0, 0, W, horizon + 1);
      if (night) {
        for (const s of this.stars) { c.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + s[2]))) + ')'; c.fillRect(s[0], s[1], s[3] * 2, s[3] * 2); }
        c.globalCompositeOperation = 'lighter';
        if (aur) for (let b = 0; b < 3; b++) for (let x = 0; x < W; x += 4) {
          const y0 = H * (0.12 + 0.07 * b) + Math.sin(x * 0.012 + t * 0.6 + b * 2) * H * 0.06 + Math.sin(x * 0.031 - t * 0.9) * H * 0.02;
          const h = H * (0.16 + 0.07 * Math.sin(x * 0.02 + t * 0.8 + b));
          const gg = c.createLinearGradient(0, y0, 0, y0 + h); const col = b === 1 ? '160,90,255' : '60,255,170';
          gg.addColorStop(0, 'rgba(' + col + ',0)'); gg.addColorStop(0.7, 'rgba(' + col + ',' + (0.13 + 0.08 * Math.sin(x * 0.05 + t * 2 + b)) + ')'); gg.addColorStop(1, 'rgba(' + col + ',0)');
          c.fillStyle = gg; c.fillRect(x, y0, 4, h);
        }
        c.globalCompositeOperation = 'source-over';
        if (this.shoot) { const s = this.shoot, k = s.l / 0.9; c.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x + k * W * 0.3, s.y + k * H * 0.12); c.lineTo(s.x + k * W * 0.3 - W * 0.08, s.y + k * H * 0.12 - H * 0.03); c.stroke(); }
      } else {
        const sx = W * 0.62, sy = horizon - H * 0.08, sr = W * 0.07;
        c.save(); c.translate(sx, sy); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 14; i++) { c.rotate(PI * 2 / 14); c.fillStyle = 'rgba(255,220,150,' + (0.05 + 0.03 * Math.sin(t * 1.2 + i)) + ')'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, -W * 0.06); c.lineTo(W, W * 0.06); c.fill(); }
        c.restore(); c.globalCompositeOperation = 'source-over';
        MC.art.glow(c, sx, sy, sr * 4, 'rgba(255,200,120,.7)'); c.fillStyle = '#ffe9a0'; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        const u = bs / 3;
        for (let i = 0; i < 5; i++) { const x = ((i * W * 0.27 + t * (10 + i * 3)) % (W + 14 * u)) - 7 * u, y = H * (0.1 + i * 0.08); c.fillStyle = 'rgba(255,170,150,.9)'; c.fillRect(x, y, u * 12, u * 2); c.fillStyle = 'rgba(255,120,120,.85)'; c.fillRect(x + u, y + u * 2, u * 10, u); c.fillStyle = 'rgba(255,220,190,.9)'; c.fillRect(x + u * 3, y - u, u * 6, u); }
      }
      c.fillStyle = sunset ? '#2a1438' : '#050a18';
      this.mount.forEach((h, i) => c.fillRect(i * bs, horizon - h * bs * 0.6, bs + 1, h * bs * 0.6 + 1));
      c.fillStyle = sunset ? '#1c0d26' : '#03060f';
      for (const tx of [0.12, 0.3, 0.86]) { const x = Math.round(W * tx / bs) * bs; c.fillRect(x + bs * 0.35, horizon - bs * 2.2, bs * 0.3, bs * 2.2); c.fillRect(x - bs * 0.4, horizon - bs * 3.2, bs * 1.8, bs * 1.3); }
      for (let y = horizon; y < H; y += 3) {
        const k = (y - horizon) / (H - horizon), sy = horizon - (y - horizon) * 1.6 - 2, off = Math.sin(y * 0.4 + t * 3) * (2 + k * 6);
        if (sy < 0) continue;
        c.globalAlpha = 0.55 - k * 0.3; c.drawImage(this.cv, 0, Math.max(0, sy), W, 3, off, y, W, 3);
      }
      c.globalAlpha = 1;
      if (M === 'fireflies' || M === 'neon') {
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) { const fx = (i * 97.3 % W + Math.sin(t * 0.7 + i) * W * 0.05 + W) % W, fy = horizon - H * 0.03 - (i * 37 % 100) / 100 * H * 0.25 + Math.sin(t * 1.3 + i * 2) * H * 0.02, a = 0.5 + 0.5 * Math.sin(t * 3 + i); MC.art.glow(c, fx, fy, W * 0.025, M === 'neon' ? 'rgba(190,90,255,' + a + ')' : 'rgba(210,255,90,' + a + ')'); }
        c.globalCompositeOperation = 'source-over';
        if (M === 'neon') { c.fillStyle = 'rgba(120,30,200,.18)'; c.fillRect(0, 0, W, H); }
      }
      if (M === 'mist') for (let i = 0; i < 4; i++) { const y = horizon - H * (0.05 + i * 0.07), x = ((t * (8 + i * 4)) % W); const g2 = c.createLinearGradient(0, y - H * 0.12, 0, y + H * 0.12); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,.45)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(x - W, y - H * 0.12, W * 2.2, H * 0.24); }
      c.fillStyle = sunset ? 'rgba(40,10,60,.35)' : 'rgba(0,10,30,.45)'; c.fillRect(0, horizon, W, H - horizon);
    }
    warm() { this.t = 2.3; }
  }

  // ================= ДОЖДЬ =================
  class Rain extends Base {
    constructor(cv, p) {
      super(cv, p); this.r = MC.rng('rain'); this.bs = this.W / 14; this.gy = this.H - this.bs * 1.3;
      this.drops = []; for (let i = 0; i < 220; i++) this.drops.push(this.newDrop(true));
      this.splash = []; this.rip = []; this.flash = 0; this.bolt = null; this.nextBolt = 3;
      this.puddles = [[0.2, 0.18], [0.55, 0.12], [0.82, 0.2]].map(([x, w]) => [x * this.W, w * this.W]);
    }
    newDrop(any) { return { x: this.r() * (this.W + 60) - 30, y: any ? this.r() * this.H : -20 - this.r() * 50, v: this.H * (1.4 + this.r() * 0.6) }; }
    strike() { this.flash = 1; const x0 = this.r() * this.W; const pts = [[x0, 0]]; let x = x0; for (let y = 0; y < this.gy; y += this.H / 10) { x += (this.r() - 0.5) * this.W * 0.12; pts.push([x, y]); } pts.push([x, this.gy]); this.bolt = { pts, life: 0.35 }; }
    touch(x, y, first) { if (first) this.strike(); }
    set(k) { if (k === 'bolt') this.strike(); }
    step(dt) {
      for (const d of this.drops) { d.y += d.v * dt; d.x -= d.v * dt * 0.12; if (d.y > this.gy + this.r() * this.bs * 0.3) { const inP = this.puddles.find(([px, pw]) => Math.abs(d.x - px) < pw / 2); if (inP && this.r() < 0.5) this.rip.push({ x: d.x, y: this.gy + this.bs * 0.12, r: 1, l: 1 }); else this.splash.push({ x: d.x, y: this.gy, vx: (this.r() - 0.5) * 60, vy: -40 - this.r() * 50, l: 0.3 }); Object.assign(d, this.newDrop()); } }
      for (const s of this.splash) { s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; }
      this.splash = this.splash.filter(s => s.l > 0);
      for (const r of this.rip) { r.r += dt * this.bs * 1.2; r.l -= dt * 1.4; }
      this.rip = this.rip.filter(r => r.l > 0);
      this.nextBolt -= dt; if (this.nextBolt < 0) { this.strike(); this.nextBolt = 4 + this.r() * 6; }
      this.flash = Math.max(0, this.flash - dt * 3); if (this.bolt) { this.bolt.life -= dt; if (this.bolt.life <= 0) this.bolt = null; }
    }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, bs = this.bs, gy = this.gy;
      c.imageSmoothingEnabled = false;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c2433'); g.addColorStop(1, '#4a566a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(40,46,60,.95)'; const u = bs / 3;
      for (let i = 0; i < 5; i++) { const x = ((i * W * 0.25 + this.t * 15) % (W + 16 * u)) - 8 * u; c.fillRect(x, H * 0.04 + (i % 2) * u * 3, u * 14, u * 3); }
      const hx = W * 0.6, hw = bs * 4;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) c.drawImage(MC.tex.get((i === 0 || i === 3) ? 'log' : (j === 1 && (i === 1 || i === 2)) ? 'n:#ffcf7a' : 'planks'), hx + i * bs, gy - (j + 1) * bs, bs, bs);
      c.fillStyle = '#4a3020'; for (let s = 0; s < 3; s++) c.fillRect(hx - bs * 0.4 + s * bs * 0.5, gy - (4 + s * 0.5) * bs, hw + bs * 0.8 - s * bs, bs * 0.5);
      const lf = MC.tex.get('leaves_dark'), lg = MC.tex.get('log');
      for (let k = 0; k < 4; k++) c.drawImage(lg, bs * 2, gy - (k + 1) * bs, bs, bs);
      for (let dy = 3; dy <= 5; dy++) for (let dx = -1; dx <= 1; dx++) c.drawImage(lf, bs * (2 + dx), gy - (dy + 1) * bs, bs, bs);
      const gs = MC.tex.get('grass_side'), dt = MC.tex.get('dirt');
      for (let x = 0; x < W + bs; x += bs) { c.drawImage(gs, x, gy, bs, bs); c.drawImage(dt, x, gy + bs, bs, bs); }
      c.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < W; x += bs) c.fillRect(x + bs * 0.1, gy + 1, bs * 0.6, 2);
      for (const [px, pw] of this.puddles) { c.fillStyle = 'rgba(40,60,110,.75)'; c.beginPath(); c.ellipse(px, gy + bs * 0.12, pw / 2, bs * 0.12, 0, 0, PI * 2); c.fill(); c.fillStyle = 'rgba(200,220,255,.15)'; c.beginPath(); c.ellipse(px - pw * 0.1, gy + bs * 0.08, pw * 0.25, bs * 0.04, 0, 0, PI * 2); c.fill(); }
      c.strokeStyle = 'rgba(200,220,255,.7)'; c.lineWidth = 1.2; for (const r of this.rip) { c.globalAlpha = r.l; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, PI * 2); c.stroke(); } c.globalAlpha = 1;
      c.strokeStyle = 'rgba(190,210,240,.55)'; c.lineWidth = 1.4; c.beginPath(); for (const d of this.drops) { c.moveTo(d.x, d.y); c.lineTo(d.x + 3, d.y - 16); } c.stroke();
      c.fillStyle = 'rgba(210,225,255,.8)'; for (const s of this.splash) c.fillRect(s.x, s.y, 2, 2);
      if (this.bolt) { c.strokeStyle = '#fff'; c.shadowColor = '#bcd4ff'; c.shadowBlur = 16; c.lineWidth = 3; c.beginPath(); this.bolt.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.shadowBlur = 0; }
      if (this.flash) { c.fillStyle = 'rgba(230,240,255,' + this.flash * 0.55 + ')'; c.fillRect(0, 0, W, H); }
      this.hint('Нажми — ударит молния!');
    }
    warm() { for (let i = 0; i < 30; i++) this.step(1 / 30); }
  }

  // ================= ФАКЕЛЫ =================
  class Torch extends Base {
    constructor(cv, p) {
      super(cv, p); this.bs = this.W / 12; this.r = MC.rng('torch');
      const bs = this.bs; this.gy = this.H - bs * 1.2;
      this.torches = p === 'spores' ? [] : [[bs * 2.5, this.gy - bs * 2.2], [bs * 8.5, this.gy - bs * 1.6]];
      this.spores = p === 'spores' ? Array.from({ length: 22 }, (_, i) => ({ x: this.r() * this.W, y: this.r() * this.gy, ph: this.r() * 6 })) : [];
      this.dark = MC.canvas(this.W, this.H); this.dctx = this.dark.getContext('2d');
      this.ores = []; const ot = ['ore_diamond', 'ore_gold', 'ore_iron', 'ore_redstone', 'ore_emerald', 'ore_coal'];
      for (let i = 0; i < 9; i++) this.ores.push([Math.floor(this.r() * 12), Math.floor(this.r() * (this.gy / bs)), ot[i % ot.length]]);
    }
    touch(x, y, first) { if (!first) return; if (this.torches.length >= 9) this.torches.shift(); this.torches.push([x, Math.min(y, this.gy - this.bs * 0.6)]); }
    set(k) { if (k === 'clear') this.torches = []; }
    step() { }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, bs = this.bs, t = this.t;
      c.imageSmoothingEnabled = false;
      const st = MC.tex.get('stone'), cb = MC.tex.get('cobble');
      for (let y = 0; y < this.gy; y += bs) for (let x = 0; x < W; x += bs) c.drawImage(st, x, y, bs, bs);
      for (const [ox, oy, o] of this.ores) c.drawImage(MC.tex.get(o), ox * bs, oy * bs, bs, bs);
      for (let x = 0; x < W; x += bs) { c.drawImage(cb, x, this.gy, bs, bs); c.drawImage(cb, x, this.gy + bs, bs, bs); }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, W, this.gy);
      const d = this.dctx; d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = 'rgba(2,2,10,.94)'; d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      this.torches.forEach(([x, y], i) => { const rr = bs * 3.4 * (1 + 0.06 * Math.sin(t * 13 + i * 2) + 0.04 * Math.sin(t * 29 + i)); const g = d.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - rr, y - rr, rr * 2, rr * 2); });
      const SP = this.spores.map((q, i) => [(q.x + Math.sin(t * 0.4 + q.ph) * bs) % W, (q.y + Math.cos(t * 0.3 + q.ph) * bs * 0.6), i]);
      SP.forEach(([x, y]) => { const rr = bs * 1.3; const g = d.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - rr, y - rr, rr * 2, rr * 2); });
      c.drawImage(this.dark, 0, 0);
      c.globalCompositeOperation = 'lighter';
      SP.forEach(([x, y, i]) => MC.art.glow(c, x, y, bs * 0.5, 'rgba(90,255,220,' + (0.55 + 0.4 * Math.sin(t * 2 + i)) + ')'));
      this.torches.forEach(([x, y], i) => { const rr = bs * 2.6 * (1 + 0.05 * Math.sin(t * 11 + i)); const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,150,50,.32)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); });
      c.globalCompositeOperation = 'source-over';
      for (const [ox, oy, o] of this.ores) { const cx = (ox + 0.5) * bs, cy = (oy + 0.5) * bs; const near = this.torches.some(([x, y]) => Math.hypot(x - cx, y - cy) < bs * 3); if (near && Math.sin(t * 5 + ox * 3 + oy) > 0.7) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(cx - 2, cy - 2, 4, 4); c.fillRect(cx - 6, cy - 0.5, 12, 1); c.fillRect(cx - 0.5, cy - 6, 1, 12); } }
      this.torches.forEach(([x, y], i) => { const s = bs / 8; c.fillStyle = '#6b4a2a'; c.fillRect(x - s, y, s * 2, s * 6); const f = Math.sin(t * 17 + i) * s * 0.5; c.fillStyle = '#ff9a1f'; c.fillRect(x - s * 1.4, y - s * 2.6 + f * 0.3, s * 2.8, s * 2.6); c.fillStyle = '#ffe14d'; c.fillRect(x - s * 0.7, y - s * 2 + f * 0.5, s * 1.4, s * 1.6); });
      this.hint(this.p === 'spores' ? 'Светящиеся споры в пещере' : 'Нажми, чтобы поставить факел');
    }
    warm() { this.t = 1.1; }
  }

  // ================= СНЕГ =================
  class Snow extends Base {
    constructor(cv, p) {
      super(cv, p); this.r = MC.rng('snow'); this.bs = this.W / 14; const bs = this.bs; this.gy = this.H - bs * 1.3;
      this.scene = MC.canvas(this.W, this.H); const s = this.scene.getContext('2d'); s.imageSmoothingEnabled = false;
      const lg = MC.tex.get('log'), lf = MC.tex.get('leaves_snow'), pl = MC.tex.get('planks');
      const tree = (tx, h) => { for (let k = 0; k < h; k++) s.drawImage(lg, tx * bs, this.gy - (k + 1) * bs, bs, bs); for (let dy = h - 1; dy <= h + 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!(dy === h + 1 && dx !== 0)) s.drawImage(lf, (tx + dx) * bs, this.gy - (dy + 1) * bs, bs, bs); };
      tree(2, 4); tree(11, 5);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) s.drawImage(((i === 1 || i === 2) && j === 1 ? MC.tex.get('n:#ffcf7a') : pl), (5.5 + i) * bs, this.gy - (j + 1) * bs, bs, bs);
      s.fillStyle = '#5a3d22'; for (let k = 0; k < 3; k++) s.fillRect((5.2 + k * 0.5) * bs, this.gy - (2.5 + k * 0.5) * bs, (4.6 - k) * bs, bs * 0.5);
      const gs = MC.tex.get('snow_side'), dt = MC.tex.get('dirt');
      for (let x = 0; x < this.W + bs; x += bs) { s.drawImage(gs, x, this.gy, bs, bs); s.drawImage(dt, x, this.gy + bs, bs, bs); }
      const id = s.getImageData(0, 0, this.W, this.H).data; this.cw = 2; const n = Math.ceil(this.W / this.cw);
      this.surf = new Float32Array(n); this.h = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = Math.min(this.W - 1, i * this.cw); let y = 0; while (y < this.H && id[(y * this.W + x) * 4 + 3] < 10) y++; this.surf[i] = y; }
      this.flakes = []; for (let i = 0; i < 170; i++) this.flakes.push(this.newFlake(true)); this.gustT = 0;
    }
    newFlake(any) { return { x: this.r() * this.W, y: any ? this.r() * this.H : -5, v: 25 + this.r() * 40, s: 1 + Math.floor(this.r() * 3), ph: this.r() * 6 }; }
    touch(x, y, first) { if (first) this.gustT = 1.5; }
    step(dt) {
      this.gustT = Math.max(0, this.gustT - dt);
      for (const f of this.flakes) {
        f.y += f.v * dt * (this.W / 400); f.x += (Math.sin(this.t * 1.5 + f.ph) * 15 + this.gustT * 120) * dt;
        if (f.x < 0) f.x += this.W; if (f.x >= this.W) f.x -= this.W;
        const i = Math.floor(f.x / this.cw);
        if (f.y >= this.surf[i] - this.h[i]) { if (this.h[i] < this.bs * 0.55) { this.h[i] += 0.5; if (i > 0 && this.h[i - 1] < this.h[i] - 2) this.h[i - 1] += 0.3; if (i < this.h.length - 1 && this.h[i + 1] < this.h[i] - 2) this.h[i + 1] += 0.3; } Object.assign(f, this.newFlake()); }
      }
    }
    draw() {
      const c = this.ctx, W = this.W, H = this.H;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8aa4c8'); g.addColorStop(1, '#dfe8f4'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.drawImage(this.scene, 0, 0);
      c.fillStyle = '#f6f9ff'; for (let i = 0; i < this.h.length; i++) if (this.h[i] > 0.3) c.fillRect(i * this.cw, this.surf[i] - this.h[i], this.cw, this.h[i] + 1);
      c.fillStyle = '#ffffff'; for (const f of this.flakes) c.fillRect(f.x, f.y, f.s * 1.5, f.s * 1.5);
      this.hint('Нажми — подует ветер');
    }
    warm() { for (let i = 0; i < this.h.length; i++) this.h[i] = 2 + this.r() * 3; for (let i = 0; i < 60; i++) this.step(1 / 30); }
  }


  // ================= ЛОДКА НА ВОЛНАХ В ДОЖДЬ =================
  class Boat extends Base {
    constructor(cv, p) {
      super(cv, p); this.r = MC.rng('boat'); this.drops = []; for (let i = 0; i < 200; i++) this.drops.push(this.nd(true));
      this.rings = []; this.spray = []; this.flash = 0; this.next = 4; this.skin = MC.art.skin('kompot');
    }
    nd(any) { return { x: this.r() * (this.W + 80) - 40, y: any ? this.r() * this.H : -20 - this.r() * 40, v: this.H * (1.3 + this.r() * 0.5) }; }
    wy(x) { const H = this.H, t = this.t; return H * 0.56 + Math.sin(x * 0.016 + t * 1.5) * H * 0.04 + Math.sin(x * 0.043 - t * 2.2) * H * 0.018 + Math.sin(x * 0.11 + t * 3.3) * H * 0.007; }
    touch(x, y, first) { if (first) this.flash = 1; }
    set(k) { if (k === 'bolt') this.flash = 1; }
    step(dt) {
      for (const d of this.drops) { d.y += d.v * dt; d.x -= d.v * dt * 0.15; if (d.y > this.wy(d.x)) { if (this.r() < 0.4) this.rings.push({ x: d.x, y: this.wy(d.x), r: 1, l: 1 }); Object.assign(d, this.nd()); } }
      for (const r of this.rings) { r.r += dt * this.W * 0.05; r.l -= dt * 1.6; } this.rings = this.rings.filter(r => r.l > 0);
      const bx = this.W * 0.5, by = this.wy(bx), sl = this.wy(bx + 4) - this.wy(bx - 4);
      if (Math.abs(sl) > 1.2 && this.r() < 0.5) for (let i = 0; i < 3; i++) this.spray.push({ x: bx + (this.r() - 0.5) * this.W * 0.12, y: by, vx: (this.r() - 0.5) * 60, vy: -40 - this.r() * 60, l: 0.6 });
      for (const s of this.spray) { s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; } this.spray = this.spray.filter(s => s.l > 0);
      this.next -= dt; if (this.next < 0) { this.flash = 1; this.next = 5 + this.r() * 5; }
      this.flash = Math.max(0, this.flash - dt * 2.5);
    }
    draw() {
      const c = this.ctx, W = this.W, H = this.H, t = this.t;
      c.imageSmoothingEnabled = false;
      const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, '#141b2a'); g.addColorStop(1, '#3d4a60'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const u = W / 60; c.fillStyle = 'rgba(30,36,50,.95)';
      for (let i = 0; i < 6; i++) { const x = ((i * W * 0.22 + t * 12) % (W + 16 * u)) - 8 * u; c.fillRect(x, H * 0.05 + (i % 3) * u * 3, u * 14, u * 3); }
      c.fillStyle = '#1d2533'; c.fillRect(W * 0.05, H * 0.5, W * 0.18, H * 0.06); c.fillRect(W * 0.09, H * 0.46, W * 0.08, H * 0.05); c.fillRect(W * 0.78, H * 0.49, W * 0.2, H * 0.07);
      c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, this.wy(x)); c.lineTo(W, H); c.closePath();
      const sg = c.createLinearGradient(0, H * 0.5, 0, H); sg.addColorStop(0, '#2d6a9a'); sg.addColorStop(1, '#0b2138'); c.fillStyle = sg; c.fill();
      c.strokeStyle = 'rgba(210,235,255,.55)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 4) { const y = this.wy(x), y2 = this.wy(x + 4); if (y2 < y - 0.4) { c.moveTo(x, y); c.lineTo(x + 4, y2); } } c.stroke();
      for (let k = 1; k < 5; k++) { c.strokeStyle = 'rgba(160,210,255,' + (0.18 - k * 0.03) + ')'; c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = this.wy(x * 0.9 + k * 40) + k * H * 0.07; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.strokeStyle = 'rgba(220,240,255,.6)'; c.lineWidth = 1.2; for (const r of this.rings) { c.globalAlpha = r.l; c.beginPath(); c.ellipse(r.x, r.y + 2, r.r, r.r * 0.28, 0, 0, PI * 2); c.stroke(); } c.globalAlpha = 1;
      const bx = W * 0.5, by = this.wy(bx), ang = Math.atan2(this.wy(bx + 10) - this.wy(bx - 10), 20), s = W / 64;
      c.save(); c.translate(bx, by - s * 1.5); c.rotate(ang);
      const R = MC.skins.rect, sk = this.skin;
      const [hx, hy] = R('head', 'front'); c.drawImage(sk, hx, hy, 8, 8, -s * 4, -s * 16, s * 8, s * 8); const [tx, ty] = R('hat', 'front'); c.drawImage(sk, tx, ty, 8, 8, -s * 4.5, -s * 16.5, s * 9, s * 9);
      const [bx2, by2] = R('body', 'front'); c.drawImage(sk, bx2, by2, 8, 12, -s * 4, -s * 8, s * 8, s * 8);
      c.fillStyle = '#7a5230'; c.fillRect(-s * 12, -s * 2, s * 24, s * 2.5); c.fillStyle = '#5e3e22'; c.fillRect(-s * 10, s * 0.5, s * 20, s * 2); c.fillStyle = '#8f6238'; c.fillRect(-s * 13, -s * 3, s * 3, s * 2); c.fillRect(s * 10, -s * 3, s * 3, s * 2);
      c.fillStyle = '#6b4a2a'; c.fillRect(s * 2, -s * 6, s * 1, s * 10); c.fillRect(s * 2, s * 3, s * 6, s * 1.2);
      c.restore();
      c.fillStyle = 'rgba(225,240,255,.85)'; for (const p of this.spray) c.fillRect(p.x, p.y, 3, 3);
      c.strokeStyle = 'rgba(190,210,240,.5)'; c.lineWidth = 1.3; c.beginPath(); for (const d of this.drops) { c.moveTo(d.x, d.y); c.lineTo(d.x + 4, d.y - 16); } c.stroke();
      if (this.flash) { c.fillStyle = 'rgba(230,240,255,' + this.flash * 0.5 + ')'; c.fillRect(0, 0, W, H); }
      this.hint('Волны в дождь — как в жизни!');
    }
    warm() { for (let i = 0; i < 40; i++) { this.t += 1 / 30; this.step(1 / 30); } }
  }

  const KIND = { boat: Boat, sand: Sand, water: Water, squish: Squish, wind: Wind, hd: HD, sky: Sky, rain: Rain, torch: Torch, snow: Snow };
  D.create = (cv, spec) => new (KIND[spec.t] || Sand)(cv, spec.p);
  D.thumb = function (cv, spec) { const d = D.create(cv, spec); d.warm(); d.t = Math.max(d.t, 5); d.draw(); };
  D.controls = function (spec) {
    if (spec.t === 'sand') return { tools: [['sand', 'Песок', '#dccf94'], ['water', 'Вода', '#3a7bff'], ['lava', 'Лава', '#ff7a1f'], ['stone', 'Камень', '#8a8a8a'], ['erase', 'Ластик', '#f0f0f0']], reset: true, def: spec.p === 'lava' ? 'water' : 'sand' };
    if (spec.t === 'wind') return { slider: { key: 'wind', label: 'Сила ветра', v: typeof spec.p === 'number' ? spec.p : (spec.p && spec.p.w) || 0.45, marks: ['Штиль', 'Ветер', 'Буря'] } };
    if (spec.t === 'squish') return { buttons: [['jump', 'Прыгнуть']] };
    if (spec.t === 'rain' || spec.t === 'boat') return { buttons: [['bolt', 'Молния']] };
    if (spec.t === 'torch') return { buttons: [['clear', 'Убрать факелы']] };
    return {};
  };
})();
