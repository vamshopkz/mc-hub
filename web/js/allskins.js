'use strict';
// «Все скины картинкой»: прямо на телефоне рисует один большой плакат — свои скины (нарисованные и от ИИ),
// скины, которые опубликовали игроки, и все скины приложения по подборкам. Картинку можно сохранить в Галерею или отправить.
(function () {
  const AS = MC.allSkins = {};
  const E = MC.esc, I = MC.icon;
  const FIRST = ['blog', 'memes', 'ny', 'winter', 'spring', 'summer', 'autumn'];
  const FONT = 'system-ui, Roboto, sans-serif';
  const skinW = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'скин' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'скина' : 'скинов'; };

  // разделы плаката: сначала свои и от игроков (крупно, с автором), потом подборки приложения; скин рисуется один раз
  function sections() {
    const app = MC.app, L = MC.skinlib;
    const user = app.items().filter(i => i.cat === 'skins' && (i.mine || i.aiMine || i.community));
    const mine = user.filter(i => !i.community), com = user.filter(i => i.community);
    const ORDER = FIRST.concat(L.COLLS.map(c => c.id).filter(id => FIRST.indexOf(id) < 0));
    const NAME = {}; L.COLLS.forEach(c => { NAME[c.id] = c.name; });
    const groups = {}; ORDER.forEach(k => { groups[k] = []; }); const other = [];
    for (const it of app.skinOrder()) { const cs = it.cols || [], k = ORDER.find(o => cs.indexOf(o) >= 0); (k ? groups[k] : other).push(it); }
    for (const k of ORDER) if (groups[k].length && groups[k].length < 6) { other.push(...groups[k]); groups[k] = []; }
    const out = [];
    if (mine.length) out.push({ name: 'Мои скины', list: mine, big: true, col: '#ffb02e', who: it => it.mine ? 'нарисовал я' : 'сделал ИИ' });
    out.push({ name: 'Добавили игроки', list: com, big: true, col: '#3cc878', who: it => 'от: ' + (it.by || 'игрок'), empty: 'Пока никто не опубликовал свой скин. Сделай скин и нажми «Опубликовать» — он появится здесь у всех.' });
    for (const k of ORDER) if (groups[k].length) out.push({ name: NAME[k], list: groups[k] });
    if (other.length) out.push({ name: 'Разные', list: other });
    return out;
  }
  AS.sections = sections;

  const yieldUI = () => new Promise(r => setTimeout(r, 0));
  // большой холст на слабом телефоне может не создаться — тогда рисуем мельче
  function bigCanvas(w, h) {
    for (const s of [1, 0.75, 0.55, 0.4]) {
      const c = MC.canvas(Math.round(w * s), Math.round(h * s)), x = c.getContext('2d');
      if (!x) continue;
      try { x.fillStyle = '#ff00ff'; x.fillRect(c.width - 1, c.height - 1, 1, 1); if (x.getImageData(c.width - 1, c.height - 1, 1, 1).data[3] === 255) return { c, x, s }; } catch (e) { }
      c.width = c.height = 1;
    }
    throw new Error('нет памяти для картинки');
  }

  // нарисовать плакат; prog(готово, всего)
  AS.draw = async function (prog) {
    const secs = sections(), total = secs.reduce((a, s) => a + s.list.length, 0), catN = MC.app.skinOrder().length, userN = total - catN;
    const comN = (secs.find(s => s.name === 'Добавили игроки') || { list: [] }).list.length, mineN = userN - comN;
    const COLS = 30, TW = 64, TH = 108, FH = 80, PAD = 30, HEAD = 196, SH = 62, BW = 160, BH = 250, NOTE = 50;
    const BCOLS = Math.floor(COLS * TW / BW), W = PAD * 2 + COLS * TW;
    let H = HEAD + 30;
    for (const s of secs) H += SH + (s.big ? (s.list.length ? Math.ceil(s.list.length / BCOLS) * BH : NOTE) + 8 : Math.ceil(s.list.length / COLS) * TH);
    const { c, x, s: S } = bigCanvas(W, H);
    x.scale(S, S);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#14082a'); g.addColorStop(1, '#08050f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textBaseline = 'middle';
    x.fillStyle = '#fff'; x.font = '900 80px ' + FONT; x.fillText('Все скины MC HUB', PAD, 84);
    x.fillStyle = '#b47aff'; x.font = '800 36px ' + FONT;
    x.fillText(catN + ' ' + skinW(catN) + ' в приложении' + (comN ? ' · ' + comN + ' от игроков' : '') + (mineN ? ' · ' + mineN + ' моих' : '') + ' · ' + new Date().toLocaleDateString('ru-RU'), PAD, 152);
    const small = MC.canvas(TW * 2, FH * 2), big = MC.canvas((BW - 24) * 2, (BH - 84) * 2);
    const fig = (cv, it, pad) => { const f = cv.getContext('2d'); f.clearRect(0, 0, cv.width, cv.height); try { MC.skins.render3d(cv, MC.app.skinOf(it), -0.5, { pad, pitch: 0.12 }); } catch (e) { } return cv; };
    const lines = (t, maxW, max) => {
      const words = String(t || '').split(' '), out = []; let cur = '';
      for (const w of words) { const s = cur ? cur + ' ' + w : w; if (x.measureText(s).width <= maxW || !cur) cur = s; else { out.push(cur); cur = w; } }
      if (cur) out.push(cur);
      if (out.length > max) { out.length = max; out[max - 1] += '…'; }
      return out.map(l => { while (x.measureText(l).width > maxW && l.length > 2) l = l.slice(0, -2) + '…'; return l; });
    };
    const head = (y, s) => {
      x.fillStyle = s.col ? 'rgba(255,255,255,.08)' : 'rgba(143,34,255,.22)'; x.fillRect(PAD - 8, y + 9, W - 2 * PAD + 16, SH - 16);
      x.fillStyle = s.col || '#a24dff'; x.fillRect(PAD - 8, y + 9, 8, SH - 16);
      x.fillStyle = '#fff'; x.font = '900 34px ' + FONT; x.fillText(s.name, PAD + 14, y + SH / 2);
      const tw = x.measureText(s.name).width; x.fillStyle = '#c9b6ff'; x.font = '800 26px ' + FONT; x.fillText(s.list.length + ' шт.', PAD + 32 + tw, y + SH / 2 + 1);
    };
    let y = HEAD + 10, n = 0;
    for (const s of secs) {
      head(y, s); y += SH;
      if (s.big) {
        if (!s.list.length) { x.fillStyle = '#b9e8cc'; x.font = '600 24px ' + FONT; x.fillText(s.empty || '', PAD + 4, y + NOTE / 2 - 4); y += NOTE + 8; continue; }
        s.list.forEach((it, i) => {
          const cx = PAD + (i % BCOLS) * BW, cy = y + Math.floor(i / BCOLS) * BH;
          x.fillStyle = 'rgba(255,255,255,.06)'; x.strokeStyle = s.col; x.globalAlpha = 1; x.lineWidth = 2;
          x.beginPath(); if (x.roundRect) x.roundRect(cx + 5, cy + 4, BW - 10, BH - 12, 14); else x.rect(cx + 5, cy + 4, BW - 10, BH - 12); x.fill(); x.stroke();
          x.drawImage(fig(big, it, 12), cx + 12, cy + 10, BW - 24, BH - 84);
          x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '800 15px ' + FONT;
          lines(it.name, BW - 20, 2).forEach((l, j) => x.fillText(l, cx + BW / 2, cy + BH - 66 + j * 18));
          x.fillStyle = s.col; x.font = '700 13px ' + FONT; x.fillText(lines(s.who(it), BW - 20, 1)[0], cx + BW / 2, cy + BH - 24);
          x.textAlign = 'left';
        });
        n += s.list.length; y += Math.ceil(s.list.length / BCOLS) * BH + 8; continue;
      }
      for (let i = 0; i < s.list.length; i++) {
        const it = s.list[i], cx = PAD + (i % COLS) * TW, cy = y + Math.floor(i / COLS) * TH;
        x.drawImage(fig(small, it, 5), cx, cy + 2, TW, FH);
        x.fillStyle = '#e8e0ff'; x.font = '700 10px ' + FONT; x.textAlign = 'center';
        lines(it.name, TW - 4, 2).forEach((l, j) => x.fillText(l, cx + TW / 2, cy + FH + 9 + j * 11));
        x.textAlign = 'left';
        if (++n % 30 === 0) { if (prog) prog(n, total); await yieldUI(); }
      }
      y += Math.ceil(s.list.length / COLS) * TH;
    }
    if (prog) prog(total, total);
    return { canvas: c, total, comN, mineN, scale: S };
  };

  const toBlob = c => new Promise((res, rej) => { try { c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', 0.86); } catch (e) { rej(e); } });
  const blobB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });

  // окно: рисует, показывает, «Сохранить в галерею» и «Отправить»
  AS.open = function () {
    const app = MC.app;
    let alive = true, url = null, blob = null;
    const w = app.sheet('<div class="asx"><h2 class="dtitle">Все скины одной картинкой</h2><p class="asx-t">Рисую большую картинку: твои скины, скины от игроков и все скины приложения.</p>' +
      '<div class="asx-bar"><i></i></div><div class="asx-n">Готовлю…</div><div class="asx-img"></div><div class="asx-act"></div></div>', 'allskins', () => { alive = false; if (url) URL.revokeObjectURL(url); });
    const $ = s => w.querySelector(s), bar = $('.asx-bar i'), num = $('.asx-n');
    const name = 'MCHub_vse_skiny_' + new Date().toISOString().slice(0, 10) + '.jpg';
    setTimeout(async () => {
      let r;
      try { r = await AS.draw((k, t) => { if (!alive) throw new Error('closed'); bar.style.width = Math.round(k / t * 100) + '%'; num.textContent = 'Рисую скины: ' + k + ' из ' + t; }); }
      catch (e) { if (alive) { num.textContent = 'Не получилось нарисовать картинку. Закрой другие приложения и попробуй ещё раз.'; console.error(e); } return; }
      if (!alive) return;
      num.textContent = 'Собираю картинку…';
      try { blob = await toBlob(r.canvas); } catch (e) { num.textContent = 'Не получилось собрать картинку.'; return; }
      r.canvas.width = r.canvas.height = 1; // освободить память
      if (!alive) return;
      url = URL.createObjectURL(blob);
      $('.asx-bar').remove(); $('.asx-t').remove();
      num.innerHTML = 'Готово: <b>' + r.total + ' ' + skinW(r.total) + '</b>' + (r.comN ? ', от игроков — ' + r.comN : '') + (r.mineN ? ', твоих — ' + r.mineN : '') + '. Нажми на картинку, чтобы увеличить.';
      $('.asx-img').innerHTML = '<img src="' + url + '" alt="Все скины MC HUB">';
      const img = $('.asx-img img'); img.onclick = () => $('.asx-img').classList.toggle('zoom');
      const testFile = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
      const canShare = !!(MC.native && MC.native.shareImage) || (!MC.native && testFile && navigator.canShare && navigator.canShare({ files: [testFile] }));
      $('.asx-act').innerHTML = '<button class="btn grad as-save">' + I('save', 18) + 'Сохранить в галерею</button>' + (canShare ? '<button class="btn ghost as-share">' + I('share', 18) + 'Отправить друзьям</button>' : '');
      $('.as-save').onclick = async () => {
        if (MC.native && (MC.native.saveImage || MC.native.saveFile)) {
          const b64 = await blobB64(blob); let res = 'error';
          try { res = MC.native.saveImage ? MC.native.saveImage(name, b64, 'image/jpeg') : MC.native.saveFile(name, b64, 'image/jpeg'); } catch (e) { }
          app.toast(res === 'ok' ? (MC.native.saveImage ? 'Сохранено в Галерею, папка «MC HUB»' : 'Сохранено в «Загрузки / MC HUB»') : 'Не получилось сохранить');
          return;
        }
        const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
        app.toast('Картинка скачана');
      };
      const sh = $('.as-share');
      if (sh) sh.onclick = async () => {
        if (MC.native && MC.native.shareImage) { const b64 = await blobB64(blob); let res = 'error'; try { res = MC.native.shareImage(name, b64, 'image/jpeg', 'Все скины MC HUB'); } catch (e) { } if (res !== 'ok') app.toast('Не получилось отправить'); return; }
        try { await navigator.share({ files: [testFile], title: 'Все скины MC HUB' }); } catch (e) { }
      };
    }, 60);
    return w;
  };

  // стили окна
  const css = document.createElement('style');
  css.textContent = '.asx{display:flex;flex-direction:column;gap:12px;padding-bottom:8px}.asx-t{margin:0;color:var(--muted);font-size:14.5px;line-height:1.4}' +
    '.asx-bar{height:12px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;border:1px solid var(--line-soft)}.asx-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#a12cff,#4f5bff);transition:width .2s}' +
    '.asx-n{font-size:15px;color:#e8e0ff;line-height:1.4}.asx-img{border-radius:14px;overflow:auto;max-height:62vh;background:#08050f;border:1.5px solid var(--line-soft);-webkit-overflow-scrolling:touch}.asx-img:empty{display:none}' +
    '.asx-img img{display:block;width:100%;height:auto;cursor:zoom-in}.asx-img.zoom img{width:320%;max-width:none;cursor:zoom-out}' +
    '.asx-act{display:flex;flex-direction:column;gap:10px}.asx-act:empty{display:none}.asx-act .btn{display:flex;align-items:center;justify-content:center;gap:9px;height:52px;font-size:16px}' +
    '.cimg.sp.p{background:radial-gradient(circle at 50% 45%,rgba(60,200,120,.5),rgba(20,40,40,.85))}.cimg.sp.p .spic{background:linear-gradient(135deg,#2fc27a,#2f6bd1);box-shadow:0 0 20px rgba(60,200,120,.7)}';
  document.head.appendChild(css);
})();
