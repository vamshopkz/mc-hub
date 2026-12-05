'use strict';
// Маленький 3D-рисовальщик блоков и фигурок (ортографическая камера, грани с текстурами).
(function () {
  const R = MC.r3d = {};
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  R.I = I;
  function mul(a, b) {
    const r = new Array(12);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j];
      r[i * 4 + 3] = a[i * 4] * b[3] + a[i * 4 + 1] * b[7] + a[i * 4 + 2] * b[11] + a[i * 4 + 3];
    }
    return r;
  }
  R.T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  R.S = (s, sy, sz) => [s, 0, 0, 0, 0, sy == null ? s : sy, 0, 0, 0, 0, sz == null ? s : sz, 0];
  R.RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
  R.RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
  R.RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  R.mul = function () { let m = I; for (let i = 0; i < arguments.length; i++) m = mul(m, arguments[i]); return m; };
  R.about = (px, py, pz, m) => R.mul(R.T(px, py, pz), m, R.T(-px, -py, -pz));
  const ap = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  const apv = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z];
  R.ap = ap;

  // грани: [левый-верх, правый-верх, левый-низ] текстуры → точки коробки w×h×d
  const FACES = {
    pz: (w, h, d) => [[0, h, d], [w, h, d], [0, 0, d]],
    nz: (w, h, d) => [[w, h, 0], [0, h, 0], [w, 0, 0]],
    nx: (w, h, d) => [[0, h, 0], [0, h, d], [0, 0, 0]],
    px: (w, h, d) => [[w, h, d], [w, h, 0], [w, 0, d]],
    py: (w, h, d) => [[0, h, 0], [w, h, 0], [0, h, d]],
    ny: (w, h, d) => [[0, 0, d], [w, 0, d], [0, 0, 0]]
  };
  const FSIZE = { pz: (w, h) => [w, h], nz: (w, h) => [w, h], nx: (w, h, d) => [d, h], px: (w, h, d) => [d, h], py: (w, h, d) => [w, d], ny: (w, h, d) => [w, d] };
  const NB = { pz: [0, 0, 1], nz: [0, 0, -1], nx: [-1, 0, 0], px: [1, 0, 0], py: [0, 1, 0], ny: [0, -1, 0] };
  const FK = Object.keys(NB);
  const LIGHT = (() => { const v = [0.35, 1, 0.55], l = Math.hypot(...v); return v.map(x => x / l); })();

  const SPECIAL = {
    grass: { py: 'grass_top', ny: 'dirt', side: 'grass_side' },
    snowgrass: { py: 'snow', ny: 'dirt', side: 'snow_side' },
    log: { py: 'log_top', ny: 'log_top', side: 'log' },
    birchlog: { py: 'log_top', ny: 'log_top', side: 'birch' },
    tnt: { py: 'tnt_top', ny: 'tnt_top', side: 'tnt' },
    bookshelf: { py: 'planks', ny: 'planks', side: 'bookshelf' },
    jack: { pz: 'jack', side: 'pumpkin' },
    hay: { side: 'hay', py: 'hay', ny: 'hay' },
    chest: { side: 'chest', py: 'c:#a5742f', ny: 'c:#a5742f' }
  };
  R.blockMat = function (name) {
    const s = SPECIAL[name]; const m = {};
    for (const f of FK) m[f] = s ? (s[f] || s.side) : name;
    return m;
  };
  function resolve(m) {
    if (m == null) return null;
    if (typeof m === 'string') return m[0] === '#' ? { color: m } : { tex: m };
    return m;
  }
  function faces(spec) {
    const o = {};
    if (spec == null) return o;
    if (typeof spec === 'string') {
      const bm = spec[0] === '#' ? null : R.blockMat(spec);
      for (const f of FK) o[f] = resolve(bm ? bm[f] : spec);
      return o;
    }
    if (spec.img || spec.color || spec.tex) { for (const f of FK) o[f] = spec; return o; }
    for (const f of FK) {
      let v = spec[f];
      if (v === undefined) v = (f === 'py' ? spec.top : f === 'ny' ? spec.bottom : undefined);
      if (v === undefined) v = spec.side !== undefined ? spec.side : spec.all;
      o[f] = resolve(v);
    }
    return o;
  }
  R.faces = faces;

  class Scene {
    constructor() { this.groups = []; this.cells = new Map(); this.post = []; }
    _g(boxes, o) { const g = { boxes, o: o || {} }; this.groups.push(g); return g; }
    box(x, y, z, w, h, d, mat, o = {}) {
      return this._g([{ m: R.T(x, y, z), w, h, d, f: faces(mat), alpha: o.alpha, emissive: o.emissive }], o);
    }
    block(x, y, z, name, o = {}) {
      const k = x + ',' + y + ',' + z; if (this.cells.has(k)) return null;
      this.cells.set(k, { name, trans: MC.tex.isTrans(name) || !!o.trans });
      return this._g([{ m: R.T(x, y, z), w: 1, h: 1, d: 1, f: faces(name), cell: [x, y, z], name, alpha: o.alpha, emissive: o.emissive != null ? o.emissive : MC.tex.emissive(name) }], o);
    }
    fill(x0, y0, z0, x1, y1, z1, name, o) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.block(x, y, z, name, o); }
    has(x, y, z) { return this.cells.has(x + ',' + y + ',' + z); }
    // boxes: [{x,y,z,w,h,d,mat,pre,alpha,emissive,layer,refIdx}] в своих координатах
    model(list, m, o) {
      const bs = list.map(b => ({ m: R.mul(m || I, b.pre || I, R.T(b.x || 0, b.y || 0, b.z || 0)), w: b.w, h: b.h, d: b.d, f: faces(b.mat), alpha: b.alpha, emissive: b.emissive, layer: b.layer || 0 }));
      list.forEach((b, i) => { if (b.refIdx != null) bs[i].ref = bs[b.refIdx]; });
      return this._g(bs, o);
    }
    onPost(fn) { this.post.push(fn); }
    render(ctx, W, H, o = {}) {
      const yaw = o.yaw != null ? o.yaw : Math.PI / 4, pitch = o.pitch != null ? o.pitch : 0.6;
      const V = R.mul(R.RX(pitch), R.RY(-yaw));
      const cam = [V[8], V[9], V[10]];
      let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
      const fitPt = (p) => { const v = ap(V, p[0], p[1], p[2]); if (v[0] < minx) minx = v[0]; if (v[0] > maxx) maxx = v[0]; if (v[1] < miny) miny = v[1]; if (v[1] > maxy) maxy = v[1]; };
      for (const g of this.groups) {
        const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (const b of g.boxes) {
          for (let i = 0; i < 8; i++) {
            const p = ap(b.m, (i & 1) ? b.w : 0, (i & 2) ? b.h : 0, (i & 4) ? b.d : 0);
            for (let k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; }
            if (!o.fitPts && !g.o.noFit) fitPt(p);
          }
          const c = ap(b.m, b.w / 2, b.h / 2, b.d / 2); b._depth = ap(V, c[0], c[1], c[2])[2];
        }
        g._min = mn; g._max = mx;
        let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
        for (let i = 0; i < 8; i++) {
          const v = ap(V, (i & 1) ? mx[0] : mn[0], (i & 2) ? mx[1] : mn[1], (i & 4) ? mx[2] : mn[2]);
          if (v[0] < sx0) sx0 = v[0]; if (v[0] > sx1) sx1 = v[0]; if (v[1] < sy0) sy0 = v[1]; if (v[1] > sy1) sy1 = v[1];
        }
        g._sb = [sx0, sx1, sy0, sy1];
        g._depth = ap(V, (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2)[2];
      }
      if (o.fitPts) o.fitPts.forEach(fitPt);
      let sc, cx, cy;
      if (o.fixed) { sc = o.fixed.sc; cx = o.fixed.cx; cy = o.fixed.cy; }
      else {
        const pad = o.pad != null ? o.pad : 8;
        const bw = Math.max(1e-6, maxx - minx), bh = Math.max(1e-6, maxy - miny);
        sc = Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh) * (o.zoom || 1);
        if (o.maxScale) sc = Math.min(sc, o.maxScale);
        cx = W / 2 - (minx + maxx) / 2 * sc + (o.dx || 0);
        cy = H / 2 + (miny + maxy) / 2 * sc + (o.dy || 0);
      }
      this.view = { sc, cx, cy };
      const proj = p => { const v = ap(V, p[0], p[1], p[2]); return [cx + v[0] * sc, cy - v[1] * sc, v[2]]; };
      this.project = (x, y, z) => proj([x, y, z]);
      this.scale = sc;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (o.bg) { ctx.save(); o.bg(ctx, W, H, this); ctx.restore(); }
      if (o.under) { ctx.save(); o.under(ctx, W, H, this); ctx.restore(); }
      ctx.save();
      ctx.imageSmoothingEnabled = !!o.smooth;
      const order = sortGroups(this.groups, cam);
      for (const g of order) drawGroup(ctx, g, V, proj, this, o);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const fn of this.post) { ctx.save(); fn(ctx, W, H, this); ctx.restore(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  R.scene = () => new Scene();

  function frontOf(A, B, c) {
    const e = 1e-4;
    for (let k = 0; k < 3; k++) {
      if (c[k] > e) { if (A._min[k] >= B._max[k] - e) return 1; if (B._min[k] >= A._max[k] - e) return -1; }
      else if (c[k] < -e) { if (A._max[k] <= B._min[k] + e) return 1; if (B._max[k] <= A._min[k] + e) return -1; }
    }
    return 0;
  }
  function sortGroups(gs, cam) {
    const n = gs.length;
    const idx = gs.map((g, i) => i).sort((a, b) => gs[a]._depth - gs[b]._depth);
    if (n > 1400) return idx.map(i => gs[i]);
    const indeg = new Int32Array(n), adj = Array.from({ length: n }, () => []);
    for (let a = 0; a < n; a++) {
      const A = gs[a], sa = A._sb;
      for (let b = a + 1; b < n; b++) {
        const B = gs[b], sb = B._sb;
        if (sa[1] <= sb[0] + 1e-3 || sb[1] <= sa[0] + 1e-3 || sa[3] <= sb[2] + 1e-3 || sb[3] <= sa[2] + 1e-3) continue;
        const f = frontOf(A, B, cam);
        if (f > 0) { adj[b].push(a); indeg[a]++; } else if (f < 0) { adj[a].push(b); indeg[b]++; }
      }
    }
    const out = [], done = new Uint8Array(n), avail = [];
    for (const i of idx) if (indeg[i] === 0) avail.push(i);
    let left = n, scan = 0;
    while (left > 0) {
      let pick = -1;
      while (avail.length && pick < 0) {
        let bi = 0; for (let k = 1; k < avail.length; k++) if (gs[avail[k]]._depth < gs[avail[bi]]._depth) bi = k;
        const c = avail[bi]; avail.splice(bi, 1); if (!done[c]) pick = c;
      }
      if (pick < 0) { while (scan < n && done[idx[scan]]) scan++; if (scan >= n) break; pick = idx[scan]; }
      done[pick] = 1; left--; out.push(gs[pick]);
      for (const j of adj[pick]) if (--indeg[j] === 0 && !done[j]) avail.push(j);
    }
    return out;
  }

  function drawGroup(ctx, g, V, proj, scene, o) {
    const list = [];
    for (const b of g.boxes) {
      for (const f of FK) {
        const mat = b.f[f]; if (!mat) continue;
        if (b.cell) {
          const n = NB[f], nb = scene.cells.get((b.cell[0] + n[0]) + ',' + (b.cell[1] + n[1]) + ',' + (b.cell[2] + n[2]));
          if (nb && (!nb.trans || nb.name === b.name)) continue;
        }
        const nw = apv(b.m, NB[f][0], NB[f][1], NB[f][2]), len = Math.hypot(nw[0], nw[1], nw[2]) || 1;
        const nv = apv(V, nw[0] / len, nw[1] / len, nw[2] / len);
        if (nv[2] <= 1e-4) continue;
        const pts = FACES[f](b.w, b.h, b.d).map(p => proj(ap(b.m, p[0], p[1], p[2])));
        const lit = (b.emissive || o.flat) ? 1 : 0.52 + 0.48 * Math.max(0, (nw[0] * LIGHT[0] + nw[1] * LIGHT[1] + nw[2] * LIGHT[2]) / len);
        list.push({ b, pts, fs: FSIZE[f](b.w, b.h, b.d), mat, dark: 1 - lit, key: b.ref ? b.ref._depth : b._depth, layer: b.layer || 0 });
      }
    }
    if (g.boxes.length > 1) list.sort((a, b) => (a.key - b.key) || (a.layer - b.layer));
    for (const F of list) drawFace(ctx, F, o);
  }

  function drawFace(ctx, F, o) {
    let P0 = F.pts[0]; const P1 = F.pts[1], P2 = F.pts[2], mat = F.mat;
    const alpha = F.b.alpha != null ? F.b.alpha : 1;
    let ux = P1[0] - P0[0], uy = P1[1] - P0[1], vx = P2[0] - P0[0], vy = P2[1] - P0[1];
    if (Math.abs(ux * vy - uy * vx) < 0.05) return;
    if (alpha >= 1 && !F.b.layer && !o.noExpand) {
      const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1, e = 0.45;
      const ex = ux / lu * e, ey = uy / lu * e, fx = vx / lv * e, fy = vy / lv * e;
      P0 = [P0[0] - ex - fx, P0[1] - ey - fy]; ux += 2 * ex; uy += 2 * ey; vx += 2 * fx; vy += 2 * fy;
    }
    ctx.globalAlpha = alpha;
    if (mat.color) {
      ctx.setTransform(ux, uy, vx, vy, P0[0], P0[1]);
      ctx.fillStyle = F.dark > 0.01 ? MC.shade(mat.color, -F.dark) : mat.color;
      ctx.fillRect(0, 0, 1, 1);
    } else if (mat.img) {
      const src = MC.tex.shaded(mat.img, F.dark);
      ctx.setTransform(ux / mat.sw, uy / mat.sw, vx / mat.sh, vy / mat.sh, P0[0], P0[1]);
      ctx.drawImage(src, mat.sx, mat.sy, mat.sw, mat.sh, 0, 0, mat.sw, mat.sh);
    } else if (mat.tex) {
      const base = o.hd ? MC.tex.hd(mat.tex) : MC.tex.get(mat.tex);
      const src = MC.tex.shaded(base, F.dark), px = base.width, tw = F.fs[0] * px, th = F.fs[1] * px;
      ctx.setTransform(ux / tw, uy / tw, vx / th, vy / th, P0[0], P0[1]);
      if (Math.abs(F.fs[0] - 1) < 1e-6 && Math.abs(F.fs[1] - 1) < 1e-6) ctx.drawImage(src, 0, 0);
      else { ctx.fillStyle = ctx.createPattern(src, 'repeat'); ctx.fillRect(0, 0, tw, th); }
    }
    ctx.globalAlpha = 1;
  }
})();
