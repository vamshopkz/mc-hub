'use strict';
// MC HUB — экраны и окна приложения.
(function () {
  const app = MC.app = {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const I = MC.icon, E = MC.esc;
  const root = document.getElementById('app');
  const state = { tab: MC.store.get('tab', 'mods') };
  let LOGO = null;

  // ---------- данные ----------
  const mySkins = () => MC.store.get('myskins', []);
  app.mySkins = mySkins;
  const myItems = () => mySkins().map(s => ({ id: 'my-' + s.id, cat: 'skins', name: s.name, size: 0.1, dl: 0, mine: true, ver: String(s.ver || ''), desc: 'Твой скин из редактора MC HUB. Его можно скачать в Minecraft, изменить или отправить другу ссылкой.', feats: ['Скин-пак для Minecraft', 'Можно изменить в редакторе', 'Можно отправить другу ссылкой'], tags: ['мой', 'свой'] }));
  app.items = () => myItems().concat(MC.catalog);
  app.byId = id => app.items().find(i => i.id === id) || (app.temp && app.temp.id === id ? app.temp : null);
  const skinCache = new Map();
  app.skinOf = function (item) {
    const key = item.id + '|' + (item.ver || '');
    let c = skinCache.get(key); if (c) return c;
    if (item.canvas) c = item.canvas;
    else if (item.mine) { const s = mySkins().find(x => 'my-' + x.id === item.id); c = MC.skins.fromRGBA(s ? s.rgba : ''); }
    else c = MC.skins.make(item.skin);
    skinCache.set(key, c); return c;
  };
  app.saveMySkin = function (o) {
    const list = mySkins(); const ver = Date.now();
    let s = o.id ? list.find(x => x.id === o.id) : null;
    if (!s) { s = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36) }; list.unshift(s); }
    s.name = (o.name || 'Мой скин').slice(0, 40); s.rgba = MC.skins.toRGBA(o.canvas); s.ver = ver;
    MC.store.set('myskins', list);
    if (state.tab === 'skins') refreshGrid();
    return 'my-' + s.id;
  };
  app.deleteMySkin = function (id) { MC.store.set('myskins', mySkins().filter(s => 'my-' + s.id !== id)); MC.dl.remove(id); refreshGrid(); };

  // ---------- картинки карточек ----------
  const thumbs = new Map();
  const tkey = item => item.id + '|' + (item.ver || '');
  app.drawArt = function (item, cv) {
    if (item.cat === 'skins') MC.skins.card(cv, app.skinOf(item));
    else if (item.cat === 'shaders') MC.demos.thumb(cv, item.demo);
    else MC.art.draw(cv, item.art, item.id);
  };
  function thumbURL(item) {
    const k = tkey(item); let u = thumbs.get(k); if (u) return u;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(180 * dpr), h = item.cat === 'skins' ? Math.round(w * 1.25) : Math.round(w * 0.625);
    const cv = MC.canvas(w, h);
    try { app.drawArt(item, cv); } catch (e) { console.error('art', item.id, e); }
    u = cv.toDataURL('image/jpeg', 0.86); thumbs.set(k, u); return u;
  }
  const queue = []; let pumping = false;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); pump(); } }, { rootMargin: '400px 0px' }) : null;
  function setImg(img, u) { img.src = u; const p = img.parentElement; if (p) p.classList.add('ready'); }
  function watch(img) {
    const item = app.byId(img.dataset.id); if (!item) return;
    const u = thumbs.get(tkey(item)); if (u) { setImg(img, u); return; }
    if (io) io.observe(img); else { queue.push(img); pump(); }
  }
  function pump() {
    if (pumping) return; pumping = true;
    const step = () => {
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 14) { const img = queue.shift(); if (!img.isConnected) continue; const item = app.byId(img.dataset.id); if (item) setImg(img, thumbURL(item)); }
      if (queue.length) setTimeout(step, 8); else pumping = false;
    };
    setTimeout(step, 0);
  }
  app.flush = () => { document.querySelectorAll('img[data-id]').forEach(img => { if (!img.getAttribute('src')) queue.push(img); }); while (queue.length) { const img = queue.shift(); if (!img.isConnected) continue; const item = app.byId(img.dataset.id); if (item) setImg(img, thumbURL(item)); } };
  app.watchImgs = el => $$('img[data-id]', el).forEach(watch);

  // ---------- навигация (кнопка «назад» телефона закрывает окна) ----------
  const stack = []; let skip = 0; const waiters = [];
  function push(el, onClose) {
    root.appendChild(el); stack.push({ el, onClose });
    history.pushState({ mc: stack.length }, '');
    document.body.classList.add('lock');
    void el.offsetWidth; setTimeout(() => el.classList.add('in'), 20);
    return el;
  }
  function closeTop() {
    const top = stack.pop(); if (!top) return;
    top.el.classList.remove('in'); top.el.classList.add('out');
    setTimeout(() => top.el.remove(), 280);
    if (top.onClose) try { top.onClose(); } catch (e) { console.error(e); }
    if (!stack.length) document.body.classList.remove('lock');
  }
  app.close = function () {
    if (!stack.length) return Promise.resolve();
    closeTop(); skip++;
    return new Promise(res => {
      waiters.push(res); history.back();
      setTimeout(() => { const i = waiters.indexOf(res); if (i >= 0) { waiters.splice(i, 1); skip = Math.max(0, skip - 1); res(); } }, 450);
    });
  };
  app.closeAll = async function () { while (stack.length) await app.close(); };
  window.addEventListener('popstate', () => { if (skip > 0) { skip--; const r = waiters.shift(); if (r) r(); return; } closeTop(); });
  MC.onBack = function () { if (stack.length) { app.close(); return true; } return false; };
  app.push = push;

  function sheet(html, cls, onClose) {
    const w = document.createElement('div'); w.className = 'layer sheet-layer ' + (cls || '');
    w.innerHTML = '<div class="backdrop"></div><div class="sheet"><div class="grab"><i></i></div><button class="sx" aria-label="Закрыть">' + I('close', 20) + '</button>' + html + '</div>';
    $('.backdrop', w).onclick = () => app.close(); $('.sx', w).onclick = () => app.close();
    const sh = $('.sheet', w); let y0 = null, dy = 0;
    $('.grab', w).addEventListener('pointerdown', e => { y0 = e.clientY; sh.style.transition = 'none'; });
    window.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; });
    window.addEventListener('pointerup', () => { if (y0 == null) return; sh.style.transition = ''; sh.style.transform = ''; if (dy > 90) app.close(); y0 = null; dy = 0; });
    return push(w, onClose);
  }
  app.sheet = sheet;
  function page(html, cls, onClose) { const el = document.createElement('div'); el.className = 'layer page ' + (cls || ''); el.innerHTML = html; return push(el, onClose); }
  app.page = page;
  function dialog(o) {
    const w = document.createElement('div'); w.className = 'layer dlg-layer';
    w.innerHTML = '<div class="backdrop"></div><div class="dlg">' + (o.icon || '') + '<div class="dlg-t">' + o.title + '</div>' + (o.text ? '<div class="dlg-x">' + o.text + '</div>' : '') + '<div class="dlg-b"><button class="btn ghost no">' + (o.no || 'НЕТ') + '</button><button class="btn grad yes">' + (o.yes || 'ДА') + '</button></div></div>';
    $('.backdrop', w).onclick = () => app.close();
    $('.no', w).onclick = () => app.close().then(() => o.onNo && o.onNo());
    $('.yes', w).onclick = () => app.close().then(() => o.onYes && o.onYes());
    return push(w);
  }
  app.dialog = dialog;
  let toastT = null;
  app.toast = function (msg, act) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.innerHTML = '<span>' + E(msg) + '</span>' + (act ? '<button>' + E(act.label) + '</button>' : '');
    if (act) $('button', t).onclick = () => { t.classList.remove('show'); act.fn(); };
    t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), act ? 4200 : 2600);
  };

  // ---------- карточки ----------
  function dlBadge(item) {
    const d = MC.dl.get(item.id); if (!d) return '';
    if (MC.dl.done(d)) return '<span class="cbadge ok">' + I('check', 16) + '</span>';
    return '<span class="cbadge">' + Math.floor(d.done / d.total * 100) + '%</span>';
  }
  function cardHTML(item) {
    return '<div class="card' + (item.cat === 'skins' ? ' skin' : '') + '" data-id="' + E(item.id) + '"><div class="cimg"><img data-id="' + E(item.id) + '" alt=""><span class="dots"><i></i><i></i><i></i></span>' + (item.mine ? '<span class="cmy">МОЙ</span>' : '') + (item.cat !== 'skins' && MC.packs.real(item) ? '<span class="creal">' + I('check', 12) + 'в игре</span>' : '') + dlBadge(item) + '</div><div class="ctitle">' + E(item.name) + '</div><div class="cmeta"><span>' + (item.mine ? I('edit', 12) + ' мой скин' : I('download', 12) + ' ' + MC.fmtCount(item.dl)) + '</span><span>' + MC.fmtMB(item.size) + '</span></div></div>';
  }
  function fillGrid(grid, items, empty) {
    grid.innerHTML = items.length ? items.map(cardHTML).join('') : '<div class="empty">' + (empty || 'Ничего не найдено') + '</div>';
    app.watchImgs(grid);
  }
  function gridClicks(grid, fn) { grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) (fn || openItem)(c.dataset.id); }); }

  // ---------- главный экран ----------
  let main = null;
  function avatarHTML() {
    const id = MC.store.get('avatar', null), item = id && app.byId(id);
    if (!item) return '<span class="ava-ic">' + I('user', 24) + '</span>';
    const c = MC.canvas(48, 48); MC.skins.head(c, app.skinOf(item));
    return '<img class="ava-img" src="' + c.toDataURL() + '" alt="">';
  }
  function header(extra) {
    return '<header class="hdr"><img class="logo" src="' + LOGO.url + '" alt="MC HUB" width="' + Math.round(LOGO.w) + '" height="' + Math.round(LOGO.h) + '">' + (extra || '') + '<div class="hbtns"><button class="hb" data-a="search" aria-label="Поиск">' + I('search', 22) + '</button><button class="hb" data-a="dls" aria-label="Загрузки">' + I('download', 22) + '<span class="hbadge"></span></button><button class="hb ava" data-a="profile" aria-label="Профиль">' + avatarHTML() + '</button></div></header>';
  }
  function headerClicks(el) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'search') openSearch(); else if (a === 'dls') openDownloads(); else if (a === 'profile') openProfile();
    });
  }
  function updateBadges() {
    const n = MC.dl.active();
    $$('.hbadge').forEach(b => { b.textContent = n ? String(n) : ''; b.classList.toggle('on', n > 0); });
  }
  app.updateAvatars = () => $$('.hb.ava').forEach(b => { b.innerHTML = avatarHTML(); });
  function buildMain() {
    main = document.createElement('div'); main.className = 'screen main';
    main.innerHTML = header() + '<nav class="tabs" role="tablist">' + MC.CATS.map(c => '<button class="tab' + (c.id === state.tab ? ' on' : '') + '" data-tab="' + c.id + '">' + c.name + '</button>').join('') + '</nav><div class="grid"></div><button class="fab" aria-label="Создать скин">' + I('plus', 32) + '</button>';
    root.appendChild(main);
    headerClicks($('.hdr', main));
    $('.tabs', main).addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.tab); });
    gridClicks($('.grid', main));
    $('.fab', main).onclick = openCreate;
    let sx = null, sy = 0;
    $('.grid', main).addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    $('.grid', main).addEventListener('touchend', e => {
      if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) { const i = MC.CATS.findIndex(c => c.id === state.tab); const j = i + (dx < 0 ? 1 : -1); if (j >= 0 && j < MC.CATS.length) setTab(MC.CATS[j].id); }
    }, { passive: true });
    refreshGrid(); updateBadges();
  }
  function setTab(t) {
    if (t === state.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    state.tab = t; MC.store.set('tab', t);
    $$('.tab', main).forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    const tb = $('.tab.on', main); if (tb && tb.scrollIntoView) tb.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    window.scrollTo(0, 0); refreshGrid();
  }
  function refreshGrid() {
    if (!main) return;
    const items = state.tab === 'skins' ? app.items().filter(i => i.cat === 'skins') : MC.catalog.filter(i => i.cat === state.tab);
    fillGrid($('.grid', main), items);
    main.classList.toggle('skins', state.tab === 'skins');
  }
  app.refreshGrid = refreshGrid;
  function refreshBadgesInGrids() {
    $$('.card').forEach(c => {
      const item = app.byId(c.dataset.id); if (!item) return; const box = $('.cimg', c), old = $('.cbadge', box), html = dlBadge(item);
      if (!html) { if (old) old.remove(); return; }
      const tmp = document.createElement('div'); tmp.innerHTML = html; const nb = tmp.firstChild;
      if (old) { if (old.outerHTML !== nb.outerHTML) old.replaceWith(nb); } else box.appendChild(nb);
    });
  }

  // ---------- карточка предмета ----------
  function previewSize(el, ratio) { const w = Math.min(560, window.innerWidth) - 32; return [w, Math.round(w * ratio)]; }
  function openItem(id) {
    const item = app.byId(id); if (!item) return;
    const sk = item.cat === 'skins', sh = item.cat === 'shaders';
    const real = MC.packs.real(item);
    const note = real ? I('check', 16) + ' Работает в Minecraft!' : I('info', 16) + ' Превью-версия: в Minecraft сейчас добавится пак с картинкой и описанием. ' + (sh ? 'Живой эффект можно потрогать прямо здесь.' : 'Сам ' + (item.cat === 'mods' ? 'мод' : 'чит') + ' появится в следующих версиях MC HUB.');
    let how = '';
    if (sk) how = '<li>Нажми «Скачать», потом «Открыть» → «Открыть в Minecraft».</li><li>В Minecraft открой «Гардероб» → «Классические скины» → пак «MC HUB: ' + E(item.name) + '».</li><li>Ещё можно нажать «Сохранить картинку скина» и загрузить её в гардеробе.</li>';
    else if (real) how = '<li>Нажми «Скачать», потом «Открыть» → «Открыть в Minecraft».</li><li>В Minecraft открой настройки мира → «Наборы параметров поведения» → «MC HUB: ' + E(item.name) + '» → «Активировать». Включать читы не нужно.</li><li>' + E(MC.addons.how(item)) + '</li>';
    const howHTML = how ? '<div class="dhow"><b>Как включить</b><ol>' + how + '</ol></div>' : '';
    let demo = null, raf = 0, unsub = null;
    const w = sheet('<div class="dprev' + (sk ? ' skin' : '') + '"><canvas class="dcv"></canvas>' + (sk ? '<div class="dhint">' + I('rotate', 15) + ' крути пальцем</div>' : '') + '</div><div class="dctl"></div>' +
      '<div class="dhead"><div class="dhl"><div class="dcat">' + MC.catName[item.cat] + (item.mine ? ' · мой' : '') + '</div><h2 class="dtitle">' + E(item.name) + '</h2></div><button class="ibtn shr" aria-label="Поделиться">' + I('share', 22) + '</button></div>' +
      '<div class="dstats">' + (item.mine || item.shared ? '' : '<span>' + I('download', 15) + MC.fmtCount(item.dl) + '</span>') + '<span>' + I('cube', 15) + MC.fmtMB(item.size) + '</span><span>Minecraft PE 1.20+</span></div>' +
      '<p class="ddesc">' + E(item.desc) + '</p>' +
      (item.feats.length ? '<ul class="dfeats">' + item.feats.map(f => '<li>' + I('sparkle', 13) + E(f) + '</li>').join('') + '</ul>' : '') +
      '<div class="dnote' + (real ? ' ok' : '') + '">' + note + '</div>' + howHTML + '<div class="dact"></div>', 'detail', () => { if (demo) demo.stop(); cancelAnimationFrame(raf); if (unsub) unsub(); });
    const cv = $('.dcv', w), dpr = Math.min(2, window.devicePixelRatio || 1);
    const [cw, ch] = previewSize(w, sk ? 0.82 : 0.625);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    if (sh) {
      demo = MC.demos.create(cv, item.demo); demo.warm(); demo.start();
      const ctl = MC.demos.controls(item.demo), box = $('.dctl', w);
      if (ctl.tools) {
        box.innerHTML = '<div class="tools">' + ctl.tools.map(([k, n, col]) => '<button class="tchip' + (k === ctl.def ? ' on' : '') + '" data-k="' + k + '"><i style="background:' + col + '"></i>' + n + '</button>').join('') + '<button class="tchip reset">' + I('rotate', 16) + 'Сброс</button></div>';
        box.onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; if (b.classList.contains('reset')) { demo.set('reset'); return; } $$('.tchip', box).forEach(x => x.classList.toggle('on', x === b)); demo.set('tool', b.dataset.k); };
        demo.set('tool', ctl.def);
      } else if (ctl.slider) {
        const s = ctl.slider;
        box.innerHTML = '<div class="slider"><div class="sl-top"><b>' + s.label + '</b><span class="sl-v"></span></div><input type="range" min="0" max="100" value="' + Math.round(s.v * 100) + '"><div class="sl-marks">' + s.marks.map(m => '<span>' + m + '</span>').join('') + '</div></div>';
        const inp = $('input', box), lab = $('.sl-v', box);
        const upd = () => { const v = inp.value / 100; demo.set(s.key, v); lab.textContent = v < 0.25 ? s.marks[0] : v < 0.7 ? s.marks[1] : s.marks[2]; };
        inp.oninput = upd; upd();
      } else if (ctl.buttons) {
        box.innerHTML = '<div class="tools">' + ctl.buttons.map(([k, n]) => '<button class="tchip big" data-k="' + k + '">' + n + '</button>').join('') + '</div>';
        box.onclick = e => { const b = e.target.closest('.tchip'); if (b) demo.set(b.dataset.k); };
      }
    } else if (sk) {
      const skin = app.skinOf(item); let yaw = -0.5, drag = null, last = performance.now(), idle = 0;
      const loop = (t) => { const dt = (t - last) / 1000; last = t; if (drag == null) { idle += dt; if (idle > 1.2) yaw += dt * 0.7; } MC.skins.render3d(cv, skin, yaw, { pad: cv.width * 0.1 }); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      cv.addEventListener('pointerdown', e => { drag = e.clientX; idle = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
      cv.addEventListener('pointermove', e => { if (drag == null) return; yaw += (e.clientX - drag) * 0.012; drag = e.clientX; });
      const up = () => { drag = null; idle = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    } else {
      setTimeout(() => { try { MC.art.draw(cv, item.art, item.id); } catch (e) { console.error(e); } }, 30);
    }
    $('.shr', w).onclick = () => shareItem(item);
    const act = $('.dact', w);
    const render = () => {
      const d = MC.dl.get(item.id);
      let h = '';
      if (item.shared) h = '<button class="btn grad big save">' + I('save', 22) + ' СОХРАНИТЬ В МОИ СКИНЫ</button>';
      else if (!d) h = '<button class="btn grad big get">' + I('download', 22) + ' СКАЧАТЬ</button>';
      else if (MC.dl.done(d)) h = '<button class="btn grad big open">' + I('cube', 22) + ' ОТКРЫТЬ</button>';
      else { const p = Math.floor(d.done / d.total * 100); h = '<div class="dprog"><div class="bar"><i style="width:' + p + '%"></i></div><div class="dinfo">' + p + '% • ' + MC.fmtMB(d.done) + ' / ' + MC.fmtMB(d.total) + (d.paused ? ' • пауза' : '') + '</div></div><div class="row2"><button class="btn ghost pz">' + I(d.paused ? 'play' : 'pause', 18) + (d.paused ? ' Дальше' : ' Пауза') + '</button><button class="btn ghost todl">' + I('download', 18) + ' Загрузки</button></div>'; }
      h += '<div class="row2"><button class="btn ghost shr2">' + I('share', 18) + ' Поделиться</button>' + (sk ? '<button class="btn ghost edit">' + I('edit', 18) + ' Изменить</button>' : '') + '</div>';
      if (item.mine) h += '<button class="btn link delskin">' + I('trash', 16) + ' Удалить скин</button>';
      if (act._h !== h) { act._h = h; act.innerHTML = h; }
    };
    act.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('get')) askDownload(item);
      else if (b.classList.contains('open')) openInMC(item);
      else if (b.classList.contains('pz')) { const d = MC.dl.get(item.id); if (d) d.paused ? MC.dl.resume(item.id) : MC.dl.pause(item.id); }
      else if (b.classList.contains('todl')) openDownloads();
      else if (b.classList.contains('shr2')) shareItem(item);
      else if (b.classList.contains('edit')) editSkin(item);
      else if (b.classList.contains('save')) { const nid = app.saveMySkin({ canvas: app.skinOf(item), name: item.name }); app.close().then(() => { setTab('skins'); app.toast('Скин сохранён в «Мои скины»'); openItem(nid); }); }
      else if (b.classList.contains('delskin')) dialog({ title: 'Удалить скин «' + E(item.name) + '»?', text: 'Его нельзя будет вернуть.', yes: 'УДАЛИТЬ', onYes: () => { app.deleteMySkin(item.id); app.close(); app.toast('Скин удалён'); } });
    });
    render(); unsub = MC.dl.on(render);
  }
  app.openItem = openItem;

  function askDownload(item) {
    dialog({
      icon: '<div class="dlg-ic">' + I('download', 30) + '</div>', title: 'Скачать?', text: '<b>' + E(item.name) + '</b><br>' + MC.fmtMB(item.size),
      yes: 'ДА', no: 'НЕТ',
      onYes: () => { MC.dl.start(item); app.toast('Скачивается: ' + item.name, { label: 'Загрузки', fn: openDownloads }); }
    });
  }
  MC.dl.onFinish = d => { const it = app.byId(d.id); if (it) app.toast('Скачано: ' + it.name, { label: 'Открыть', fn: () => openInMC(it) }); };

  // ---------- открыть в Minecraft ----------
  function openInMC(item) {
    const w = sheet('<div class="osheet"><div class="othumb' + (item.cat === 'skins' ? ' skin' : '') + '"><img data-id="' + E(item.id) + '" alt=""></div><h3>' + E(item.name) + '</h3><p class="muted">' + I('check', 15) + ' Скачано и готово</p><div class="ostage"></div></div>', 'open');
    app.watchImgs(w);
    const st = $('.ostage', w);
    const first = () => {
      st.innerHTML = '<button class="btn grad big go">' + I('cube', 22) + ' ОТКРЫТЬ В MINECRAFT</button>' + (item.cat === 'skins' ? '<button class="btn ghost png">' + I('image', 20) + ' Сохранить картинку скина</button>' : '') + '<div class="row2"><button class="btn ghost shr">' + I('share', 18) + ' Поделиться</button><button class="btn ghost del">' + I('trash', 18) + ' Удалить</button></div>';
    };
    const choose = () => {
      let apps = [];
      if (MC.native) { try { apps = JSON.parse(MC.native.apps() || '[]'); } catch (e) { apps = []; } }
      let h = '<h4 class="otitle">Какой Minecraft открыть?</h4><div class="olist">';
      if (MC.native) {
        if (!apps.length) h += '<div class="onone">' + I('info', 18) + ' На телефоне не нашёлся Minecraft. Можно выбрать приложение вручную.</div>';
        for (const a of apps) h += '<button class="oapp" data-pkg="' + E(a.pkg) + '"><span class="oic' + (a.orig ? ' orig' : '') + '">' + I('cube', 24) + '</span><span class="otx"><b>' + E(a.label) + '</b><small>' + (a.orig ? 'Оригинальный Minecraft' : 'Другая версия Minecraft') + '</small></span>' + I('back', 18, 'flip') + '</button>';
        h += '<button class="oapp" data-pkg=""><span class="oic other">' + I('more', 24) + '</span><span class="otx"><b>Другое приложение…</b><small>Выбрать из всех приложений</small></span>' + I('back', 18, 'flip') + '</button>';
      } else {
        h += '<button class="oapp" data-pkg="com.mojang.minecraftpe"><span class="oic orig">' + I('cube', 24) + '</span><span class="otx"><b>Minecraft</b><small>Оригинальный Minecraft</small></span>' + I('back', 18, 'flip') + '</button>';
        h += '<button class="oapp" data-pkg="other"><span class="oic other">' + I('cube', 24) + '</span><span class="otx"><b>Другая версия Minecraft</b><small>Если у тебя не оригинал</small></span>' + I('back', 18, 'flip') + '</button>';
        h += '<div class="onone small">' + I('info', 16) + ' В браузере файл скачается. Открой его из загрузок телефона и выбери свой Minecraft.</div>';
      }
      h += '</div><button class="btn link backto">' + I('back', 16) + ' Назад</button>';
      st.innerHTML = h;
    };
    st.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('go')) choose();
      else if (b.classList.contains('backto')) first();
      else if (b.classList.contains('png')) { const r = MC.packs.savePNG(item); app.toast(r === 'error' ? 'Не получилось сохранить' : 'Картинка скина сохранена в «Загрузки»'); }
      else if (b.classList.contains('shr')) shareItem(item);
      else if (b.classList.contains('del')) dialog({ title: 'Удалить из загрузок?', text: E(item.name), yes: 'УДАЛИТЬ', onYes: () => { MC.dl.remove(item.id); app.close(); app.toast('Удалено из загрузок'); } });
      else if (b.classList.contains('oapp')) {
        const pkg = b.dataset.pkg === 'other' ? '' : b.dataset.pkg;
        const r = MC.packs.open(item, pkg);
        if (r === 'saved') app.toast('Файл скачан. Открой его и выбери Minecraft');
        else if (r && r !== 'ok') { app.toast('Эта версия не открыла файл — выбери приложение'); MC.packs.open(item, ''); }
        else app.toast('Открываем в Minecraft…');
      }
    });
    first();
  }
  app.openInMC = openInMC;

  // ---------- поделиться ----------
  const b64url = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  app.shareURL = function (item) {
    if (item.mine || item.shared) {
      const png = MC.skins.clone(app.skinOf(item)).toDataURL('image/png').split(',')[1];
      return MC.SITE + '#s=' + b64url(png) + '&n=' + encodeURIComponent(item.name);
    }
    return MC.SITE + '#i=' + encodeURIComponent(item.id);
  };
  function openURL(u) { if (MC.native) MC.native.openUrl(u); else window.open(u, '_blank', 'noopener'); }
  async function copyText(t) {
    if (MC.native) { MC.native.copy(t); return true; }
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } ta.remove(); return ok;
    }
  }
  function shareItem(item) {
    const url = app.shareURL(item), what = { mods: 'мод', shaders: 'шейдер', skins: 'скин', cheats: 'чит' }[item.cat];
    const text = (item.mine ? 'Смотри мой скин «' + item.name + '» для Minecraft!' : 'Смотри ' + what + ' «' + item.name + '» для Minecraft в MC HUB!');
    const canNative = MC.native || navigator.share;
    const w = sheet('<div class="share"><h3>Поделиться</h3><div class="sh-item"><div class="sh-th' + (item.cat === 'skins' ? ' skin' : '') + '"><img data-id="' + E(item.id) + '" alt=""></div><div><b>' + E(item.name) + '</b><small>' + MC.catName[item.cat] + ' для Minecraft</small></div></div>' +
      '<div class="sh-grid"><button data-s="wa"><span class="sh-ic wa">' + I('whatsapp', 30) + '</span>WhatsApp</button><button data-s="tg"><span class="sh-ic tg">' + I('telegram', 30) + '</span>Telegram</button>' + (canNative ? '<button data-s="more"><span class="sh-ic mx">' + I('share', 26) + '</span>Макс и другие</button>' : '') + '<button data-s="copy"><span class="sh-ic cp">' + I('link', 26) + '</span>Копировать ссылку</button></div>' +
      '<div class="sh-link"><span>' + E(url.length > 60 ? url.slice(0, 57) + '…' : url) + '</span><button data-s="copy">' + I('copy', 18) + '</button></div></div>', 'sharesh');
    app.watchImgs(w);
    $('.share', w).addEventListener('click', async e => {
      const b = e.target.closest('[data-s]'); if (!b) return; const s = b.dataset.s;
      if (s === 'wa') openURL('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url));
      else if (s === 'tg') openURL('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text));
      else if (s === 'more') { if (MC.native) MC.native.share(text + '\n' + url); else { try { await navigator.share({ title: item.name, text, url }); } catch (x) { } } }
      else if (s === 'copy') { const ok = await copyText(url); app.toast(ok ? 'Ссылка скопирована — отправь её другу' : 'Не получилось скопировать'); }
    });
  }
  app.shareItem = shareItem;

  // ---------- загрузки ----------
  function openDownloads() {
    if (stack.some(s => s.el.classList.contains('dls'))) { while (stack.length && !stack[stack.length - 1].el.classList.contains('dls')) app.close(); return; }
    let unsub = null;
    const el = page(header() + '<div class="ptitle-row"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><h1 class="ptitle">ЗАГРУЗКИ</h1></div><div class="dl-list"></div>', 'dls', () => unsub && unsub());
    headerClicks($('.hdr', el)); $('.back', el).onclick = () => app.close();
    const box = $('.dl-list', el);
    const rowHTML = (d, it) => {
      const done = MC.dl.done(d), p = Math.floor(d.done / d.total * 100);
      return '<div class="dl-row" data-id="' + E(d.id) + '"><div class="dthumb' + (it.cat === 'skins' ? ' skin' : '') + '"><img data-id="' + E(it.id) + '" alt=""><span class="dots"><i></i><i></i><i></i></span></div><div class="dmid"><div class="dname">' + E(it.name) + '</div>' +
        (done ? '<div class="ddone">Завершено</div><div class="dinfo">' + MC.fmtMB(d.total) + '</div>' : '<div class="bar"><i style="width:' + p + '%"></i></div><div class="dinfo">' + p + '% • ' + MC.fmtMB(d.done) + ' / ' + MC.fmtMB(d.total) + '</div>') +
        '</div><div class="dright">' + (done ? '<span class="okic">' + I('check', 34) + '</span><button class="obtn">ОТКРЫТЬ</button>' : '<button class="pbtn">' + I(d.paused ? 'play' : 'pause', 30) + '<span>' + (d.paused ? 'Дальше' : 'Пауза') + '</span></button>') + '</div></div>';
    };
    let sig = '';
    const render = () => {
      const rows = MC.dl.list().map(d => ({ d, it: app.byId(d.id) })).filter(x => x.it);
      rows.sort((a, b) => (MC.dl.done(a.d) - MC.dl.done(b.d)) || ((b.d.t1 || b.d.t0) - (a.d.t1 || a.d.t0)));
      const s = rows.map(x => x.d.id + (MC.dl.done(x.d) ? 'D' : x.d.paused ? 'P' : 'A')).join(',');
      if (!rows.length) { box.innerHTML = '<div class="empty big">' + I('download', 44) + '<b>Пока ничего не скачано</b><span>Открой мод, шейдер, скин или чит и нажми «Скачать».</span><button class="btn grad tomain">К МОДАМ</button></div>'; $('.tomain', box).onclick = () => app.close(); sig = ''; return; }
      if (s !== sig) { sig = s; box.innerHTML = rows.map(x => rowHTML(x.d, x.it)).join(''); app.watchImgs(box); return; }
      for (const { d } of rows) {
        if (MC.dl.done(d)) continue; const r = box.querySelector('.dl-row[data-id="' + CSS.escape(d.id) + '"]'); if (!r) continue;
        const p = Math.floor(d.done / d.total * 100); $('.bar i', r).style.width = p + '%'; $('.dinfo', r).textContent = p + '% • ' + MC.fmtMB(d.done) + ' / ' + MC.fmtMB(d.total);
      }
    };
    box.addEventListener('click', e => {
      const row = e.target.closest('.dl-row'); if (!row) return; const id = row.dataset.id, it = app.byId(id);
      if (e.target.closest('.pbtn')) { const d = MC.dl.get(id); d.paused ? MC.dl.resume(id) : MC.dl.pause(id); }
      else if (e.target.closest('.obtn')) openInMC(it);
      else if (e.target.closest('.dthumb, .dname')) openItem(id);
    });
    render(); unsub = MC.dl.on(render);
  }
  app.openDownloads = openDownloads;

  // ---------- поиск ----------
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е');
  function openSearch() {
    let filter = 'all';
    const el = page('<div class="sbar"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><div class="sinput">' + I('search', 20) + '<input type="search" placeholder="Название мода, шейдера, скина, чита…" autocomplete="off"><button class="sclear" aria-label="Очистить">' + I('close', 18) + '</button></div></div><div class="schips">' + [['all', 'Всё']].concat(MC.CATS.map(c => [c.id, c.name[0] + c.name.slice(1).toLowerCase()])).map(([k, n]) => '<button class="tchip' + (k === 'all' ? ' on' : '') + '" data-f="' + k + '">' + n + '</button>').join('') + '</div><div class="slabel"></div><div class="grid"></div>', 'search');
    const inp = $('input', el), grid = $('.grid', el), lab = $('.slabel', el);
    $('.back', el).onclick = () => app.close();
    $('.sclear', el).onclick = () => { inp.value = ''; run(); inp.focus(); };
    $('.schips', el).onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; filter = b.dataset.f; $$('.tchip', el).forEach(x => x.classList.toggle('on', x === b)); run(); };
    gridClicks(grid);
    const run = () => {
      const q = norm(inp.value.trim());
      let items = app.items().filter(i => filter === 'all' || i.cat === filter);
      if (q) {
        const words = q.split(/\s+/);
        items = items.map(i => { const n = norm(i.name), t = norm(i.tags.join(' ')), d = norm(i.desc); let sc = 0; for (const w of words) { if (n.startsWith(w)) sc += 5; else if (n.includes(w)) sc += 3; else if (t.includes(w)) sc += 2; else if (d.includes(w)) sc += 1; else { sc = -1; break; } } return [sc, i]; }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || b[1].dl - a[1].dl).map(x => x[1]);
        lab.textContent = items.length ? 'Найдено: ' + items.length : '';
      } else { items = items.slice().sort((a, b) => b.dl - a.dl).slice(0, 12); lab.textContent = 'Популярное'; }
      fillGrid(grid, items, 'Ничего не нашли. Попробуй другое слово');
    };
    inp.oninput = run; run();
    setTimeout(() => inp.focus(), 320);
  }
  app.openSearch = openSearch;

  // ---------- профиль ----------
  function openProfile() {
    const nick = MC.store.get('nick', ''), done = MC.dl.list().filter(d => MC.dl.done(d)).length;
    const w = sheet('<div class="prof"><div class="pava">' + avatarHTML() + '</div><input class="pnick" maxlength="20" placeholder="Твой ник" value="' + E(nick) + '"><div class="pstats"><div><b>' + done + '</b><span>скачано</span></div><div><b>' + mySkins().length + '</b><span>моих скинов</span></div><div><b>' + MC.catalog.length + '</b><span>в каталоге</span></div></div>' +
      '<div class="plist"><button data-p="dls">' + I('download', 22) + 'Загрузки</button><button data-p="my">' + I('edit', 22) + 'Мои скины</button><button data-p="ava">' + I('user', 22) + 'Выбрать аватар</button>' +
      (MC.isApp ? '<button data-p="upd">' + I('rotate', 22) + 'Проверить обновление<span class="pupd"></span></button>' : '<button data-p="apk">' + I('android', 22) + 'Скачать приложение для Android</button>') +
      '<button data-p="gh">' + I('github', 22) + 'MC HUB на GitHub</button></div><p class="pfoot">MC HUB ' + MC.VERSION + ' · фанатское приложение, не связано с Mojang и Microsoft. Minecraft — товарный знак Mojang.</p></div>', 'profile');
    $('.pnick', w).oninput = e => MC.store.set('nick', e.target.value);
    $('.plist', w).onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p;
      if (p === 'dls') app.close().then(openDownloads);
      else if (p === 'my') app.close().then(() => { setTab('skins'); if (!mySkins().length) app.toast('Своих скинов пока нет — нажми «+»'); });
      else if (p === 'ava') pickSkin('Выбери аватар', id => { MC.store.set('avatar', id); app.updateAvatars(); app.toast('Аватар обновлён'); });
      else if (p === 'apk') openURL(MC.APK);
      else if (p === 'gh') openURL(MC.REPO);
      else if (p === 'upd') checkUpdate(true);
    };
  }

  // ---------- выбор скина / создание ----------
  function pickSkin(title, cb) {
    const el = page('<div class="ptitle-row"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><h1 class="ptitle sm">' + E(title) + '</h1></div><div class="grid"></div>', 'pick');
    $('.back', el).onclick = () => app.close();
    fillGrid($('.grid', el), app.items().filter(i => i.cat === 'skins'));
    gridClicks($('.grid', el), id => app.close().then(() => cb(id)));
  }
  function openCreate() {
    const w = sheet('<div class="create"><h3>Новый скин</h3><p class="muted">Нарисуй свой скин с нуля или возьми любой из каталога и измени его.</p><button class="cbtn blank"><span class="cbi">' + I('brush', 30) + '</span><span><b>Нарисовать свой</b><small>Начать с простого человечка</small></span></button><button class="cbtn from"><span class="cbi">' + I('layers', 30) + '</span><span><b>Взять скин из каталога</b><small>Выбрать и изменить</small></span></button></div>', 'createsh');
    $('.blank', w).onclick = () => app.close().then(() => MC.editor.open({ canvas: MC.skins.make({ skin: '#e8b892', hair: '#4a2a14', eyes: '#3a6ad0', mouth: 'smile', top: { style: 'tshirt', color: '#7a3fe4' }, pants: '#2c3e66', shoes: '#444' }), name: 'Мой скин' }));
    $('.from', w).onclick = () => app.close().then(() => pickSkin('Какой скин изменить?', id => editSkin(app.byId(id))));
  }
  app.openCreate = openCreate;
  function editSkin(item) {
    if (!item) return;
    const clone = MC.skins.clone(app.skinOf(item));
    MC.editor.open({ canvas: clone, name: item.mine ? item.name : item.name + ' (мой)', id: item.mine ? item.id.slice(3) : null });
  }
  app.editSkin = editSkin;

  // ---------- заставка ----------
  function splash(next) {
    const big = MC.logo(110);
    const s = document.createElement('div'); s.className = 'splash';
    s.innerHTML = '<canvas class="sbg"></canvas><img class="slogo" src="' + big.url + '" alt="MC HUB"><button class="start">НАЧАТЬ</button><div class="swelcome"><b>ДОБРО ПОЖАЛОВАТЬ!!</b><span>Всё для Minecraft в одном месте</span></div>';
    root.appendChild(s);
    try { MC.drawBG($('.sbg', s)); } catch (e) { }
    $('.start', s).onclick = () => { s.classList.add('out'); setTimeout(() => s.remove(), 450); next && next(); };
  }

  // ---------- ссылки от друзей ----------
  function handleLink() {
    const h = location.hash.slice(1); if (!h) return false;
    const p = new URLSearchParams(h); history.replaceState(null, '', location.pathname + location.search);
    if (p.get('i')) { const it = app.byId(p.get('i')); if (it) { setTab(it.cat); setTimeout(() => openItem(it.id), 60); return true; } return false; }
    if (p.get('s')) {
      const b = p.get('s').replace(/-/g, '+').replace(/_/g, '/'), img = new Image();
      img.onload = () => {
        const c = MC.canvas(64, 64); c.getContext('2d').drawImage(img, 0, 0);
        app.temp = { id: 'shared-skin', cat: 'skins', name: (p.get('n') || 'Скин друга').slice(0, 40), canvas: c, size: 0.1, dl: 0, shared: true, desc: 'С тобой поделились скином! Сохрани его в «Мои скины» — потом его можно скачать в Minecraft или изменить.', feats: ['Скин от друга', 'Можно сохранить и изменить'], tags: [] };
        setTab('skins'); openItem('shared-skin');
      };
      img.src = 'data:image/png;base64,' + b; return true;
    }
    return false;
  }

  // ---------- обновления (в Android-приложении) ----------
  function newer(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; }
  async function checkUpdate(manual) {
    try {
      const r = await fetch(MC.SITE + 'version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json();
      if (j.version && newer(j.version, MC.VERSION)) app.toast('Есть новая версия ' + j.version, { label: 'Обновить', fn: () => openURL(MC.APK) });
      else if (manual) app.toast('У тебя самая новая версия');
    } catch (e) { if (manual) app.toast('Нет интернета — не получилось проверить'); }
  }

  // ---------- запуск ----------
  app.init = function () {
    const bg = document.getElementById('bg'); MC.drawBG(bg);
    let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => MC.drawBG(bg), 300); });
    LOGO = MC.logo(34);
    buildMain();
    MC.dl.on(() => { updateBadges(); refreshBadgesInGrids(); });
    if (!handleLink()) splash();
    window.addEventListener('hashchange', () => { if (location.hash.length > 2) handleLink(); });
    if (MC.isApp) setTimeout(() => checkUpdate(false), 2500);
  };
})();
