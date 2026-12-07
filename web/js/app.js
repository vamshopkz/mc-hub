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
  const aiLocal = () => MC.store.get('aiItems', []);
  const builtAI = new Map();
  function aiItem(spec, extra) {
    const ver = String(MC.hash(JSON.stringify(spec))), k = spec.id + '|' + ver;
    let it = builtAI.get(k);
    if (!it) { try { it = MC.ai.build(spec); it.ver = ver; } catch (e) { console.error('ai item', e); return null; } builtAI.set(k, it); }
    return Object.assign(it, extra || {});
  }
  app.aiItems = () => {
    const mine = aiLocal().map(sp => aiItem(sp, { aiMine: true, by: MC.store.get('nick', '') || 'я' })).filter(Boolean), ids = new Set(mine.map(i => i.id));
    const com = (MC.net ? MC.net.items() : []).filter(o => !ids.has(o.spec.id)).sort((a, b) => b.ts - a.ts).map(o => aiItem(o.spec, { community: true, by: o.by })).filter(Boolean);
    return mine.concat(com);
  };
  app.saveAI = function (spec) { const list = aiLocal().filter(x => x.id !== spec.id); list.unshift(spec); MC.store.set('aiItems', list.slice(0, 60)); refreshGrid(); };
  app.deleteAI = function (id) { MC.store.set('aiItems', aiLocal().filter(x => x.id !== id)); if (MC.net) MC.net.unpublish(id); refreshGrid(); };
  app.isPublished = id => !!(MC.net && MC.net.items().some(o => o.spec.id === id));
  const photos = () => MC.store.get('photos', {});
  app.items = () => myItems().concat(app.aiItems(), MC.catalog);
  app.byId = id => app.items().find(i => i.id === id) || (/^gen-/.test(id) ? genById(id) : null) || (app.temp && app.temp.id === id ? app.temp : null);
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
    const ph = photos()[item.id]; if (ph) return ph;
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
    const real = item.cat === 'skins' || MC.packs.real(item), inB = buildSet().has(item.id);
    const tagL = item.mine || item.aiMine ? '<span class="cmy">МОЙ</span>' : item.community ? '<span class="cmy by">' + I('user', 11) + E(item.by || 'игрок') + '</span>' : '';
    const meta = item.gen ? I('sparkle', 12) + ' собран по запросу' : item.mine ? I('edit', 12) + ' мой скин' : item.aiMine ? I('sparkle', 12) + ' создано ИИ' : item.community ? I('sparkle', 12) + ' от игрока' : item.hero ? I('sparkle', 12) + ' наш герой' : I('download', 12) + ' ' + MC.fmtCount(item.dl);
    return '<div class="card' + (item.cat === 'skins' ? ' skin' : '') + (real ? '' : ' soon') + '" data-id="' + E(item.id) + '"><div class="cimg"><img data-id="' + E(item.id) + '" alt=""><span class="dots"><i></i><i></i><i></i></span>' + tagL + (item.cat !== 'skins' ? (real ? '<span class="creal">' + I('check', 12) + 'в игре</span>' : '<span class="creal soon">скоро</span>') : '') + (inB ? '<span class="cinb">' + I('layers', 13) + '</span>' : '') + dlBadge(item) + (item.cat === 'skins' && favSet().has(item.id) ? '<span class="cfav">' + HEART(17) + '</span>' : '') + '</div><div class="ctitle">' + E(item.name) + '</div><div class="cmeta"><span>' + meta + '</span><span>' + MC.fmtMB(item.size) + '</span></div></div>';
  }
  function fillGrid(grid, items, empty, pre) {
    grid.innerHTML = (pre || '') + (items.length ? items.map(cardHTML).join('') : '<div class="empty">' + (empty || 'Ничего не найдено') + '</div>');
    app.watchImgs(grid);
  }
  function gridClicks(grid, fn) { grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (!c) return; if (c.dataset.act === 'ai') return state.tab === 'skins' ? openCreate() : openAI(state.tab); if (c.dataset.act === 'build') return openBuild(); if (c.dataset.act === 'allpic') return MC.allSkins.open(); (fn || openItem)(c.dataset.id); }); }
  const WORD = { mods: 'мод', shaders: 'шейдер', skins: 'скин', cheats: 'чит' };
  function specialCards(tab) {
    const sk = tab === 'skins' ? ' skin' : '', n = buildSet().size;
    let h = '<div class="card special' + sk + '" data-act="ai"><div class="cimg sp"><span class="spic">' + I('plus', 40) + '</span><span class="spai">' + I('sparkle', 14) + 'ИИ</span></div><div class="ctitle">' + (tab === 'skins' ? 'Создать скин' : 'Создать с ИИ') + '</div><div class="cmeta"><span>свой ' + WORD[tab] + '</span></div></div>';
    if (tab === 'skins') h += '<div class="card special' + sk + '" data-act="allpic"><div class="cimg sp p"><span class="spic">' + I('image', 36) + '</span></div><div class="ctitle">Все скины</div><div class="cmeta"><span>одной картинкой</span></div></div>';
    if (tab !== 'skins') h += '<div class="card special build" data-act="build"><div class="cimg sp b"><span class="spic">' + I('layers', 38) + '</span>' + (n ? '<span class="spn">' + n + '</span>' : '') + '</div><div class="ctitle">Моя сборка</div><div class="cmeta"><span>всё в одном паке</span></div></div>';
    return h;
  }

  // ---------- скины: подборки, поиск, подгрузка порциями, избранное, «поставить всю подборку» ----------
  const HEART = (n) => '<svg class="ic" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6s-7.8-4.7-7.8-10.4a4.4 4.4 0 017.8-2.8 4.4 4.4 0 017.8 2.8c0 5.7-7.8 10.4-7.8 10.4z" fill="currentColor"/></svg>';
  const CLOCK = '<svg class="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const SKS = { col: MC.store.get('skinCol', 'all'), q: '' };
  let FAVS = null;
  const favSet = () => FAVS || (FAVS = new Set(MC.store.get('skinFav', [])));
  app.isFav = id => favSet().has(id);
  app.toggleFav = id => { const f = favSet(); if (f.has(id)) f.delete(id); else f.add(id); MC.store.set('skinFav', Array.from(f).slice(-400)); return f.has(id); };
  app.skinSeen = id => { const r = MC.store.get('skinRecent', []).filter(x => x !== id); r.unshift(id); MC.store.set('skinRecent', r.slice(0, 40)); };
  const normS = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const plural = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'скин' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'скина' : 'скинов'; };
  // порядок: сначала наши герои (Мурдо и друзья), потом проверенные, потом вперемешку по видам — чтобы рядом не стояли 20 одинаковых слизней
  let skOrder = null;
  function skinOrder() {
    if (skOrder) return skOrder;
    const all = MC.catalog.filter(i => i.cat === 'skins'), cat = all.filter(i => !i.hero);
    const first = all.filter(i => i.hero).concat(cat.filter(i => !/^s-g-/.test(i.id)).sort((a, b) => b.dl - a.dl));
    const groups = new Map();
    for (const it of cat.filter(i => /^s-g-/.test(i.id)).sort((a, b) => b.dl - a.dl)) { const k = (it.skin.lib || (it.skin.real ? 'real' : 'x')) + '|' + ((it.cols || [])[0] || ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
    const gs = Array.from(groups.values()), out = first;
    for (let i = 0; gs.some(g => i < g.length); i++) for (const g of gs) if (i < g.length) out.push(g[i]);
    return (skOrder = out);
  }
  app.skinOrder = skinOrder;
  const userSkins = () => app.items().filter(i => i.cat === 'skins' && (i.mine || i.aiMine || i.community));
  function skinList() {
    const c = SKS.col; let list;
    if (c === 'fav') { const f = favSet(); list = userSkins().concat(skinOrder()).filter(i => f.has(i.id)); }
    else if (c === 'recent') list = MC.store.get('skinRecent', []).map(id => app.byId(id)).filter(Boolean);
    else if (c === 'mine') list = userSkins().filter(i => !i.community);
    else if (c === 'all') list = userSkins().concat(skinOrder());
    else list = skinOrder().filter(i => (i.cols || []).includes(c));
    const S = skinQuery(SKS.q); SKS.S = S;
    if (S && (S.words.length || S.cols.length) && c !== 'fav' && c !== 'recent' && c !== 'mine') list = userSkins().concat(skinOrder()); // ищем по всем скинам, а не только в выбранной подборке
    if (S) {
      if (S.cols.length) list = skinOrder().filter(i => S.cols.every(x => (i.cols || []).includes(x))); // «летние» — сезон важнее выбранной подборки
      list = S.gen.concat(skinMatch(list, S.words));
    }
    return list;
  }
  // ---------- умный поиск скинов: «новогодние», «летние», «Домер в шапке», «богач», «Мистер Бист» ----------
  const SQ_STOP = /^(скин|скины|скинов|скина|скину|скинах|скинчик|скинчики|скинчиков|майнкрафт|майнкрафта|майна|minecraft|mcpe|мне|хочу|найди|найти|покажи|показать|все|всё|всех|самые|самый|какие|какой|есть|ли|пж|пожалуйста|плиз|бесплатно|бесплатные|скачать|новые|топ|лучшие|крутые|красивые|для)$/;
  const SQ_PREP = /^(в|во|с|со|из|на|у|к|от|до|под|над|по|о|об|при|про|за|без|и|а|или)$/;
  const SQ_COLS = [
    ['murdo', /(^| )(мурдо и друзья|друзья мурдо|мурдо и его друзья|наши герои|герои мурдо)(?= |$)/],
    ['ny', /(^| )(новогодн\S*|нов(ый|ого|ом|ому)? год\S*|рождеств\S*|праздничн\S*)(?= |$)/],
    ['winter', /(^| )(зимн\S*|зима|зиму|зимой|зимы)(?= |$)/], ['spring', /(^| )(весенн\S*|весна|весну|весной|весны)(?= |$)/],
    ['summer', /(^| )(летн\S*|лето|летом|лета)(?= |$)/], ['autumn', /(^| )(осенн\S*|осень|осенью|осени)(?= |$)/],
    ['horror', /(^| )(хоррор\S*|страшн\S*|жутк\S*|ужасн\S*)(?= |$)/], ['fun', /(^| )(смешн\S*|прикольн\S*|ржачн\S*|угарн\S*)(?= |$)/],
    ['girls', /(^| )(для девочек|девчач\S*|для девчонок|девочковые)(?= |$)/], ['boys', /(^| )(для мальчиков|для пацанов|пацанск\S*)(?= |$)/],
    ['slime', /(^| )(слизни|слизней|слаймы|слаймов)(?= |$)/], ['mobs', /(^| )(мобы|мобов)(?= |$)/], ['animals', /(^| )(животные|животных|зверушки|звери|зверей)(?= |$)/],
    ['blog', /(^| )(блогеры|блогеров|ютуберы|ютуберов)(?= |$)/], ['prof', /(^| )(профессии|профессий)(?= |$)/], ['fantasy', /(^| )(фэнтези|фентези|сказочные)(?= |$)/],
    ['space', /(^| )(космические|космос)(?= |$)/], ['robots', /(^| )(роботы|роботов)(?= |$)/], ['food', /(^| )(еда|съедобные)(?= |$)/], ['sport', /(^| )(спортивные|спорт)(?= |$)/],
    ['memes', /(^| )(мем|мемы|мемов|мемные|мемный|мемная|мемчики|брейнрот\S*|brainrot)(?= |$)/],
    ['heroes', /(^| )(герои|героев|супергерои|супергероев)(?= |$)/], ['mats', /(^| )(золотые|алмазные)(?= |$)/]
  ];
  const stemW = w => w.length <= 3 ? w : ((x => x.length >= 3 ? x : w)(w.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ых|их|ые|ие|ый|ий|ой|ая|яя|ое|ее|ую|юю|ов|ев|ей|ам|ям|ах|ях|ом|ем|ы|и|а|я|у|ю|е|о|ь)$/, '')));
  function lev2(a, b) { const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
  function wordHit(tok, w) {
    if (tok === w || tok.startsWith(w)) return true;
    const sw = stemW(w); if (sw.length < 3) return false;
    if (tok.startsWith(sw)) return true;
    const st = stemW(tok); if (st === sw || (st.length >= 4 && sw.startsWith(st) && sw.length - st.length <= 2)) return true;
    return sw.length >= 5 && st.length >= 5 && sw.slice(0, 4) === st.slice(0, 4) && lev2(sw.slice(0, 7), st.slice(0, 7)) <= 1;
  }
  const tokCache = new Map();
  const toksOf = i => { let t = tokCache.get(i.id); if (!t) { t = normS(i.name + ' ' + (i.tags || []).join(' ')).split(/[^a-zа-я0-9]+/).filter(Boolean); tokCache.set(i.id, t); } return t; };
  // сначала скины, где нашлись все слова; если их мало — ещё похожие (где есть главное слово)
  function skinMatch(list, words) {
    if (!words.length) return list;
    const sc = i => { const t = toksOf(i); let n = 0; for (const w of words) if (t.some(x => wordHit(x, w))) n++; return n; };
    const scored = list.map(i => [sc(i), i]), all = scored.filter(x => x[0] === words.length).map(x => x[1]);
    if (all.length >= 8 || words.length < 2) return all;
    const noun = words.find(w => !/(ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|ого|его|ым|им|ых|их)$/.test(w)) || words[0], main = noun.length >= 3 ? [noun] : [];
    const some = scored.filter(x => x[0] > 0 && x[0] < words.length && main.some(w => toksOf(x[1]).some(t => wordHit(t, w)))).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    return all.concat(some.slice(0, 60));
  }
  app.skinMatch = skinMatch;
  // скины, которых нет в каталоге: ИИ собирает их по запросу («Домер в шапке» → Домер в шапке, ещё цвета и новогодняя)
  const genCache = new Map();
  function genById(id) { for (const it of genCache.values()) if (it.id === id) return it; return null; }
  function genItem(d) {
    const key = JSON.stringify(d); let it = genCache.get(key); if (it) return it;
    const ex = MC.ai.skinExplain(d), id = 'gen-' + MC.hash(key).toString(36);
    const spec = { kind: 'skin', id, name: MC.ai.skinTitle(d) + (d.no ? ' №' + d.no : ''), data: d, explain: ex, desc: 'Этого скина не было — ИИ собрал его по твоему поиску: ' + ex[0].toLowerCase() + ex.slice(1) + '.', feats: ['Собран по запросу', 'Работает в Minecraft', 'Можно изменить в редакторе'] };
    try { it = MC.ai.build(spec); } catch (e) { console.error('gen skin', e); return null; }
    it.gen = true; it.genSpec = spec; it.ver = String(MC.hash(key)); it.dl = 0;
    genCache.set(key, it); if (genCache.size > 400) genCache.delete(genCache.keys().next().value);
    return it;
  }
  const HAT_COLS = { beanie: ['#d62828', '#3a9d3a'], cap: ['#2f5fd8', '#1a1a1a'], bandana: ['#2f5fd8', '#1a1a1a'], scarf: ['#2f5fd8', '#3a9d3a'], headphones: ['#ff6fb5', '#2f5fd8'], cape: ['#2f5fd8', '#1a1a1a'], hat: ['#1a1a1a', '#c62828'] };
  function genSkins(text) {
    if (!MC.ai || !MC.ai.skinFrom) return [];
    let r = null; try { r = MC.ai.skinFrom(text, { noAsk: true }); } catch (e) { console.error(e); }
    if (!r || !r.data) return [];
    const d = r.data, b = d.base || {}, P = r.parsed || {};
    const mods = !!(d.mat || d.tint || (d.acc || []).length || d.wear || d.costume || Object.keys(d.parts || {}).length || d.glowEyes || d.evil || d.bodyFrom);
    if (!b.look && !mods) return []; // просто «Домер», «зомби» — готовые есть в каталоге
    if (b.spec && !P.base) return []; // «в шапке» без «кого» — смотрим готовые скины
    if (b.cat && !P.base && !P.catItem) return [];
    const out = [d], cl = x => JSON.parse(JSON.stringify(x));
    if (b.look) { const S = MC.ai.SUBJ_BY[b.look]; for (let i = 1; i < ((S && S.looks) || []).length; i++) { const v = cl(d); v.base = { look: b.look, i }; out.push(v); } }
    const acc = d.acc || [];
    for (const a of acc) if (HAT_COLS[a] && !(d.accCol || {})[a]) { for (const c of HAT_COLS[a]) { const v = cl(d); v.accCol = Object.assign({}, v.accCol, { [a]: c }); out.push(v); } if (a === 'beanie') { const v = cl(d); v.acc = v.acc.map(x => x === 'beanie' ? 'santa' : x); out.push(v); } break; }
    const seen = {}; // одинаковые названия → «№2», «№3»
    return out.slice(0, 6).map(v => { const t = MC.ai.skinTitle(v), n = seen[t] = (seen[t] || 0) + 1; if (n > 1) v.no = n; return genItem(v); }).filter(Boolean);
  }
  const WRE = w => new RegExp('(^|[^a-zа-я0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  let SQ_NAMES = null;
  function skinQuery(raw) {
    let t = normS(raw).replace(/[^a-zа-я0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    const have = new Set((MC.skinlib ? MC.skinlib.COLLS : []).map(c => c.id)), cols = [];
    let rest = ' ' + t + ' ';
    for (const [id, re] of SQ_COLS) if (re.test(rest)) { if (have.has(id) && cols.indexOf(id) < 0) cols.push(id); rest = rest.replace(re, ' '); }
    const skinWord = /(^| )скин/.test(t);
    const words = rest.split(' ').filter(w => w && !SQ_STOP.test(w) && !SQ_PREP.test(w));
    const genText = t.split(' ').filter(w => !SQ_STOP.test(w)).join(' ');
    let catNames = SQ_NAMES; if (!catNames) { catNames = SQ_NAMES = new Set(skinOrder().map(i => normS(i.name))); }
    const gen = (words.length ? genSkins(genText) : []).filter(i => !catNames.has(normS(i.name))); // такой скин уже есть готовый — его и покажем
    return { cols, words, gen, skinWord, text: t };
  }
  app.skinQuery = skinQuery;
  function skinChips() {
    const n = id => skinOrder().filter(i => (i.cols || []).includes(id)).length;
    const ch = [['all', 'Все', skinOrder().length + userSkins().length]];
    if (favSet().size) ch.push(['fav', HEART(14) + 'Избранное']);
    if (MC.store.get('skinRecent', []).length) ch.push(['recent', CLOCK + 'Недавние']);
    const mineN = userSkins().filter(i => !i.community).length; if (mineN) ch.push(['mine', 'Мои', mineN]);
    for (const c of (MC.skinlib ? MC.skinlib.COLLS : [])) ch.push([c.id, c.name, n(c.id)]);
    return ch.map(([id, t, k]) => '<button class="tchip sm skc' + (id === SKS.col ? ' on' : '') + '" data-c="' + id + '">' + t + (k ? '<small>' + k + '</small>' : '') + '</button>').join('');
  }
  // список карточек порциями: следующие 48 подгружаются, когда долистал до конца (телефон не тормозит)
  const PAGE = 48, PACK_MAX = 60;
  const pageIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { pageIO.unobserve(e.target); const g = e.target.parentElement; if (g && g._list) pageMore(g); } }, { rootMargin: '800px 0px' }) : null;
  function pageMore(grid) {
    const list = grid._list, next = list.slice(grid._shown, grid._shown + PAGE); grid._shown += next.length;
    const old = $('.skmore', grid); if (old) old.remove();
    const tmp = document.createElement('div'); tmp.innerHTML = next.map(cardHTML).join('');
    for (const n of Array.from(tmp.children)) { grid.appendChild(n); app.watchImgs(n); }
    if (grid._shown < list.length) { const m = document.createElement('div'); m.className = 'skmore'; m.textContent = 'Ещё ' + (list.length - grid._shown) + '…'; grid.appendChild(m); if (pageIO) pageIO.observe(m); m.onclick = () => pageMore(grid); }
  }
  function pagedFill(grid, list, pre, empty) {
    grid._list = list; grid._shown = 0;
    grid.innerHTML = (pre || '') + (list.length ? '' : '<div class="empty">' + (empty || 'Ничего не найдено') + '</div>');
    if (list.length) pageMore(grid);
  }
  function skinBar() {
    let bar = $('.skbar', main);
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'skbar' + (SKS.q ? ' hasq' : '');
      bar.innerHTML = '<div class="sksearch">' + I('search', 19) + '<input type="search" enterkeyhint="search" autocomplete="off" placeholder="Найти скин: летние, Домер в шапке, богач…"><button class="skx" aria-label="Очистить">' + I('close', 16) + '</button></div><div class="skchips"></div>';
      $('.grid', main).before(bar);
      const inp = $('input', bar); let tm = 0; inp.value = SKS.q;
      inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { SKS.q = inp.value; bar.classList.toggle('hasq', !!inp.value); if (inp.value.trim() && !/^(fav|recent|mine)$/.test(SKS.col)) { SKS.col = 'all'; $$('.skc', bar).forEach(x => x.classList.toggle('on', x.dataset.c === 'all')); } skinGrid(true); }, 200); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
      $('.skx', bar).onclick = () => { inp.value = ''; SKS.q = ''; bar.classList.remove('hasq'); skinGrid(true); };
      $('.skchips', bar).addEventListener('click', e => {
        const b = e.target.closest('.skc'); if (!b) return;
        SKS.col = b.dataset.c; MC.store.set('skinCol', SKS.col);
        $$('.skc', bar).forEach(x => x.classList.toggle('on', x === b));
        if (b.scrollIntoView) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        skinGrid(true);
      });
    }
    const box = $('.skchips', bar), sx = box.scrollLeft; box.innerHTML = skinChips(); box.scrollLeft = sx;
    const on = $('.skc.on', box); if (on && (on.offsetLeft < box.scrollLeft || on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = Math.max(0, on.offsetLeft - 16);
    return bar;
  }
  function skinGrid(top) {
    const grid = $('.grid', main), bar = skinBar();
    if (!$('.skc.on', bar)) { SKS.col = 'all'; const a = $('.skc[data-c="all"]', bar); if (a) a.classList.add('on'); }
    const list = skinList(), S = SKS.S, qcol = S && S.cols.length === 1 && !S.words.length ? S.cols[0] : null;
    const col = MC.skinlib && MC.skinlib.COLLS.find(c => c.id === (qcol || SKS.col));
    let pre = SKS.col === 'all' && !SKS.q ? specialCards('skins') : '';
    if (S && S.gen.length) pre += '<div class="skgen">' + I('sparkle', 15) + '<span>Этих скинов не было — ИИ собрал их по твоему запросу. Нажми и ставь в Minecraft.</span></div>';
    if (col && (!SKS.q || qcol) && list.length > 1) pre += '<div class="skpack"><div class="skpt"><b>Подборка «' + E(col.name) + '»</b><span>' + list.length + ' ' + plural(list.length) + ' — можно поставить все сразу одним паком</span></div><button class="btn grad skpackb">' + I('cube', 18) + (list.length > PACK_MAX ? ' Поставить ' + PACK_MAX + ' лучших' : ' Поставить все') + '</button></div>';
    pagedFill(grid, list, pre, SKS.col === 'fav' ? 'Нажми на сердечко в карточке скина — он появится здесь' : SKS.q ? 'Такого скина нет — попробуй другое слово' : 'Пока пусто');
    const pb = $('.skpackb', grid); if (pb) pb.onclick = e => { e.stopPropagation(); askPack(col.id); };
    if (top) { const y = bar.getBoundingClientRect().top + window.scrollY - 120; if (window.scrollY > y) window.scrollTo(0, Math.max(0, y)); }
  }
  // вся подборка одним скин-паком: в Minecraft появится пак «MC HUB: Новый год», из него можно выбрать любой скин
  app.skinPackItem = function (colId) {
    const col = MC.skinlib && MC.skinlib.COLLS.find(c => c.id === colId); if (!col) return null;
    const items = skinOrder().filter(i => (i.cols || []).includes(colId)).slice(0, PACK_MAX);
    const key = 'mchub_pack_' + colId, ver = MC.VERSION;
    let lang = 'skinpack.' + key + '=MC HUB: ' + col.name + '\n';
    items.forEach((it, i) => { lang += 'skin.' + key + '.s' + i + '=' + it.name + '\n'; });
    const files = [
      { name: 'manifest.json', data: JSON.stringify({ format_version: 1, header: { name: 'MC HUB: ' + col.name, uuid: MC.uuid(key + ver + ':h'), version: [1, 0, 0] }, modules: [{ type: 'skin_pack', uuid: MC.uuid(key + ver + ':m'), version: [1, 0, 0] }] }, null, 2) },
      { name: 'skins.json', data: JSON.stringify({ skins: items.map((it, i) => ({ localization_name: 's' + i, geometry: 'geometry.humanoid.custom', texture: 's' + i + '.png', type: 'free' })), serialize_name: key, localization_name: key }, null, 2) }
    ];
    items.forEach((it, i) => files.push({ name: 's' + i + '.png', data: MC.canvasPNG(app.skinOf(it)) }));
    files.push({ name: 'texts/en_US.lang', data: lang }, { name: 'texts/ru_RU.lang', data: lang }, { name: 'texts/languages.json', data: '["en_US","ru_RU"]' });
    return { id: 'skinpack-' + colId, cat: 'skins', name: 'Подборка «' + col.name + '»', packName: col.name, desc: '', feats: [], skinPack: colId, build: { name: 'MCHub_skins_' + colId + '.mcpack', bytes: MC.zip(files) }, buildItems: items };
  };
  function askPack(colId) {
    const col = MC.skinlib.COLLS.find(c => c.id === colId); if (!col) return;
    const n = Math.min(PACK_MAX, skinOrder().filter(i => (i.cols || []).includes(colId)).length);
    dialog({ icon: '<div class="dlg-ic">' + I('cube', 30) + '</div>', title: 'Поставить всю подборку?', text: '<b>«' + E(col.name) + '»</b><br>' + n + ' ' + plural(n) + ' одним паком. Потом в Minecraft выбирай любой.', yes: 'ДА', no: 'НЕТ', onYes: () => { let it = null; try { it = app.skinPackItem(colId); } catch (e) { console.error(e); } if (it) openInMC(it); else app.toast('Не получилось собрать подборку'); } });
  }
  const skinHow = item => '<div class="skhow"><b>Как надеть' + (item.skinPack ? ' скины' : ' скин') + '</b><ol><li>Нажми «Открыть в Minecraft» и выбери свою игру.</li><li>В Minecraft открой «Гардероб» → «Классические скины».</li><li>Найди пак «MC HUB: ' + E(item.packName || item.name) + '» и ' + (item.skinPack ? 'выбери любой скин.' : 'нажми на скин.') + '</li></ol></div>';
  // похожие скины под карточкой
  function similar(item) {
    const cols = item.cols || [], lib = item.skin && item.skin.lib;
    return skinOrder().filter(i => i.id !== item.id && (i.cols || []).some(c => cols.includes(c))).map(i => [(i.skin.lib === lib ? 0 : 1) + ((MC.hash(i.id + item.id) % 100) / 200), i]).sort((a, b) => a[0] - b[0]).slice(0, 12).map(x => x[1]);
  }
  (function () {
    const css = document.createElement('style');
    css.textContent = '.skbar{max-width:1180px;margin:0 auto;padding:2px 16px 10px}.ai-prev{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px}.ai-prev img{width:120px;height:150px;border-radius:12px;background:#1a1230}.ai-prev small{color:rgba(255,255,255,.6);font-size:12px}.skgen{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:13px;background:linear-gradient(90deg,rgba(122,63,228,.28),rgba(47,95,216,.2));border:1px solid rgba(180,140,255,.35);color:#e8ddff;font-size:14px;font-weight:600;line-height:1.3}.skgen .ic{flex:none;color:#ffd84a}.sksearch{display:flex;align-items:center;gap:8px;height:46px;padding:0 6px 0 12px;border-radius:13px;border:1.5px solid var(--line-soft);background:rgba(16,9,30,.72)}.sksearch input{flex:1;min-width:0;height:100%;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px;font-weight:600}.sksearch input::placeholder{color:rgba(255,255,255,.45)}.sksearch input::-webkit-search-cancel-button{display:none}.skx{display:none;width:34px;height:34px;align-items:center;justify-content:center;border-radius:10px;background:rgba(255,255,255,.08)}.skbar.hasq .skx{display:inline-flex}.skchips{display:flex;gap:8px;overflow-x:auto;padding:10px 0 2px;scrollbar-width:none}.skchips::-webkit-scrollbar{display:none}.skc small{margin-left:3px;opacity:.62;font-size:11px;font-weight:700}.skc .ic{color:#ff5a8a}.skpack{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;border:1.5px solid var(--line);background:linear-gradient(90deg,rgba(139,24,255,.24),rgba(79,80,255,.16))}.skpt{display:flex;flex-direction:column;gap:2px;min-width:0}.skpt b{font-size:16px}.skpt span{font-size:13px;opacity:.78}.skpack .btn{flex:none;min-height:42px;padding:8px 14px;font-size:14px}@media(max-width:430px){.skpack{flex-direction:column;align-items:stretch}}.skmore{grid-column:1/-1;text-align:center;padding:18px 0;opacity:.6;font-weight:700;cursor:pointer}.cfav{position:absolute;top:7px;right:7px;color:#ff4f7a;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));line-height:0}.dhead .fav{color:rgba(255,255,255,.7)}.dhead .fav.on{color:#ff4f7a}.sksim{margin-top:18px}.sksim>b{display:block;font-size:16px;margin-bottom:10px}.skrow{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.skrow::-webkit-scrollbar{display:none}.sksi{flex:none;width:96px;padding:0;border-radius:12px;overflow:hidden;border:1.5px solid var(--line-soft);background:var(--card);color:#fff;text-align:left}.sksi img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;background:#221a33}.sksi span{display:block;padding:5px 7px 7px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.skhow{margin-top:14px;text-align:left;padding:12px 14px;border-radius:13px;background:rgba(255,255,255,.05);border:1px solid var(--line-soft)}.skhow ol{margin:6px 0 0 18px;padding:0;font-size:14px;line-height:1.5}.main.skins .card.skin .ctitle{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.22;min-height:2.44em}';
    document.head.appendChild(css);
  })();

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
    main.innerHTML = header() + '<nav class="tabs" role="tablist">' + MC.CATS.map(c => '<button class="tab' + (c.id === state.tab ? ' on' : '') + '" data-tab="' + c.id + '">' + c.name + '</button>').join('') + '</nav><div class="grid"></div>';
    root.appendChild(main);
    headerClicks($('.hdr', main));
    $('.tabs', main).addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.tab); });
    gridClicks($('.grid', main));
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
    main.classList.toggle('skins', state.tab === 'skins');
    if (state.tab === 'skins') { skinGrid(); return; }
    const sb = $('.skbar', main); if (sb) sb.remove();
    const all = app.items().filter(i => i.cat === state.tab), user = all.filter(i => i.mine || i.aiMine || i.community), cat = all.filter(i => !(i.mine || i.aiMine || i.community));
    const ok = i => i.cat === 'skins' || MC.packs.real(i);
    fillGrid($('.grid', main), user.concat(cat.filter(ok), cat.filter(i => !ok(i))), null, specialCards(state.tab));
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
    const note = real ? I('check', 16) + ' Работает в Minecraft!' + (item.community ? ' Создал игрок ' + E(item.by || '') + ' с помощью ИИ.' : item.gen ? ' ИИ собрал этот скин по твоему поиску.' : item.aiMine ? ' Ты создал это с помощью ИИ.' : '') : I('info', 16) + ' Скоро: этот мод ещё делается и пока не работает в Minecraft. Попроси ИИ сделать похожий — «+ Создать с ИИ».';
    let how = '';
    if (sk) how = '<li>Нажми «Установить в Minecraft» и выбери свою игру.</li><li>В Minecraft открой «Гардероб» → «Классические скины» → пак «MC HUB: ' + E(item.name) + '».</li><li>Ещё можно нажать «Сохранить картинку скина» и загрузить её в гардеробе.</li>';
    else if (real) how = '<li>Нажми «Скачать», потом «Открыть» → «Открыть в Minecraft».</li><li>В Minecraft открой настройки мира → «Наборы параметров поведения» → «MC HUB: ' + E(item.name) + '» → «Активировать». Включать читы не нужно.</li><li>' + E(MC.addons.how(item)) + '</li>';
    const howHTML = how ? '<div class="dhow"><b>Как включить</b><ol>' + how + '</ol></div>' : '';
    let demo = null, raf = 0, unsub = null;
    const w = sheet('<div class="dprev' + (sk ? ' skin' : '') + '"><canvas class="dcv"></canvas>' + (sk ? '<div class="dhint">' + I('rotate', 15) + ' крути пальцем</div>' : '') + '</div><div class="dctl"></div>' +
      '<div class="dhead"><div class="dhl"><div class="dcat">' + MC.catName[item.cat] + (item.mine || item.aiMine ? ' · мой' : '') + (item.community ? ' · от ' + E(item.by || 'игрока') : '') + '</div><h2 class="dtitle">' + E(item.name) + '</h2></div>' + (sk && !item.shared && !item.gen ? '<button class="ibtn fav' + (favSet().has(item.id) ? ' on' : '') + '" aria-label="В избранное">' + HEART(24) + '</button>' : '') + '<button class="ibtn shr" aria-label="Поделиться">' + I('share', 22) + '</button></div>' +
      '<div class="dstats">' + (item.mine || item.shared || item.aiMine || item.community || item.gen || item.hero ? '' : '<span>' + I('download', 15) + MC.fmtCount(item.dl) + '</span>') + '<span>' + I('cube', 15) + MC.fmtMB(item.size) + '</span><span>Minecraft 1.21.80+</span></div>' +
      '<p class="ddesc">' + E(item.desc) + '</p>' +
      (item.feats.length ? '<ul class="dfeats">' + item.feats.map(f => '<li>' + I('sparkle', 13) + E(f) + '</li>').join('') + '</ul>' : '') +
      (real && item.cat === 'mods' && MC.inv ? '<div class="dinv"></div>' : '') +
      '<div class="dnote' + (real ? ' ok' : '') + '">' + note + '</div>' + howHTML + '<div class="dact"></div>' + (sk && !item.shared && !item.mine ? '<div class="sksim"></div>' : ''), 'detail', () => { if (demo) demo.stop(); cancelAnimationFrame(raf); if (unsub) unsub(); });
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
      // крути пальцем в любую сторону; когда не трогаешь — фигурка сама поворачивается и шагает на месте
      const skin = app.skinOf(item); let yaw = -0.5, pitch = 0.18, drag = null, dragY = 0, last = performance.now(), idle = 0, tt = 0;
      const loop = (t) => {
        const dt = Math.min(0.05, (t - last) / 1000); last = t; tt += dt;
        if (drag == null) { idle += dt; if (idle > 1.2) { yaw += dt * 0.7; pitch += (0.18 - pitch) * Math.min(1, dt * 2); } }
        const sw = Math.sin(tt * 3.4) * (drag == null ? 0.42 : 0.15);
        MC.skins.render3d(cv, skin, yaw, { pad: cv.width * 0.1, pitch, pose: { ra: sw, la: -sw, rl: -sw * 0.75, ll: sw * 0.75 } }); raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', e => { drag = e.clientX; dragY = e.clientY; idle = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
      cv.addEventListener('pointermove', e => { if (drag == null) return; yaw += (e.clientX - drag) * 0.012; pitch = Math.max(-0.7, Math.min(1.25, pitch + (e.clientY - dragY) * 0.008)); drag = e.clientX; dragY = e.clientY; });
      const up = () => { drag = null; idle = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    } else {
      const ph = photos()[item.id];
      setTimeout(() => { try { if (ph) { const im = new Image(); im.onload = () => { const x = cv.getContext('2d'), r = Math.max(cv.width / im.width, cv.height / im.height); x.drawImage(im, (cv.width - im.width * r) / 2, (cv.height - im.height * r) / 2, im.width * r, im.height * r); }; im.src = ph; } else MC.art.draw(cv, item.art, item.id); } catch (e) { console.error(e); } }, 30);
    }
    if ($('.dinv', w)) MC.inv.mount($('.dinv', w), item);
    if (item.id === 'm-robi' && MC.robi && MC.robi.mount) demo = MC.robi.mount($('.dctl', w)); // поговорить с Роби: зажми и говори
    $('.shr', w).onclick = () => shareItem(item);
    const act = $('.dact', w);
    const render = () => {
      const d = MC.dl.get(item.id);
      let h = '';
      if (item.shared) h = '<button class="btn grad big save">' + I('save', 22) + ' СОХРАНИТЬ В МОИ СКИНЫ</button>';
      else if (sk) h = '<button class="btn grad big inst">' + I('cube', 22) + ' УСТАНОВИТЬ В MINECRAFT</button>';
      else if (!real) h = '<button class="btn ghost big soonb" disabled>' + I('info', 20) + ' СКОРО В MINECRAFT</button><button class="btn grad aiwish">' + I('sparkle', 18) + ' Сделать похожий с ИИ</button>';
      else if (!d) h = '<button class="btn grad big get">' + I('download', 22) + ' СКАЧАТЬ</button>';
      else if (MC.dl.done(d)) h = '<button class="btn grad big open">' + I('cube', 22) + ' ОТКРЫТЬ</button>';
      else { const p = Math.floor(d.done / d.total * 100); h = '<div class="dprog"><div class="bar"><i style="width:' + p + '%"></i></div><div class="dinfo">' + p + '% • ' + MC.fmtMB(d.done) + ' / ' + MC.fmtMB(d.total) + (d.paused ? ' • пауза' : '') + '</div></div><div class="row2"><button class="btn ghost pz">' + I(d.paused ? 'play' : 'pause', 18) + (d.paused ? ' Дальше' : ' Пауза') + '</button><button class="btn ghost todl">' + I('download', 18) + ' Загрузки</button></div>'; }
      h += '<div class="row2"><button class="btn ghost shr2">' + I('share', 18) + ' Поделиться</button>' + (sk ? '<button class="btn ghost edit">' + I('edit', 18) + ' Изменить</button>' : real ? '<button class="btn ghost tob' + (buildSet().has(item.id) ? ' on' : '') + '">' + I('layers', 18) + (buildSet().has(item.id) ? ' В сборке ✓' : ' В сборку') + '</button>' : '') + '</div>';
      if (item.aiMine) h += '<div class="row2"><button class="btn ghost pub">' + I('sparkle', 18) + (app.isPublished(item.id) ? ' Убрать из общего' : ' Опубликовать для всех') + '</button><button class="btn ghost aiedit">' + I('edit', 18) + ' Изменить с ИИ</button></div><button class="btn link delai">' + I('trash', 16) + ' Удалить</button>';
      if (item.community) h += '<button class="btn ghost keep">' + I('save', 18) + ' Сохранить себе и изменить с ИИ</button>';
      if (!sk && real) h += '<button class="btn link photo">' + I('image', 16) + (photos()[item.id] ? ' Заменить фото из игры' : ' Добавить своё фото из игры') + '</button>';
      if (item.mine) h += '<button class="btn link delskin">' + I('trash', 16) + ' Удалить скин</button>';
      if (act._h !== h) { act._h = h; act.innerHTML = h; }
    };
    act.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('get')) askDownload(item);
      else if (b.classList.contains('inst')) { app.skinSeen(item.id); openInMC(item); }
      else if (b.classList.contains('open')) openInMC(item);
      else if (b.classList.contains('pz')) { const d = MC.dl.get(item.id); if (d) d.paused ? MC.dl.resume(item.id) : MC.dl.pause(item.id); }
      else if (b.classList.contains('todl')) openDownloads();
      else if (b.classList.contains('shr2')) shareItem(item);
      else if (b.classList.contains('edit')) editSkin(item);
      else if (b.classList.contains('save')) { const nid = app.saveMySkin({ canvas: app.skinOf(item), name: item.name }); app.close().then(() => { setTab('skins'); app.toast('Скин сохранён в «Мои скины»'); openItem(nid); }); }
      else if (b.classList.contains('tob')) { toggleBuild(item.id); act._h = ''; render(); }
      else if (b.classList.contains('aiwish')) app.close().then(() => openAI(item.cat, item.name + ': ' + item.desc));
      else if (b.classList.contains('pub')) { if (app.isPublished(item.id)) { MC.net.unpublish(item.id); app.toast('Убрано из общего каталога'); } else { const r = MC.net.publish(item.spec, MC.store.get('nick', '') || 'Игрок'); app.toast(r === 'ok' ? 'Опубликовано! Теперь это видят все игроки MC HUB' : 'Нельзя опубликовать: есть плохие слова'); } act._h = ''; render(); }
      else if (b.classList.contains('aiedit')) app.close().then(() => openAI(item.cat, null, item.spec));
      else if (b.classList.contains('keep')) { const sp = Object.assign({}, item.spec, { id: 'u-' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36) }); app.saveAI(sp); app.close().then(() => openAI(item.cat, null, sp)); }
      else if (b.classList.contains('delai')) dialog({ title: 'Удалить «' + E(item.name) + '»?', text: 'Он пропадёт и из общего каталога.', yes: 'УДАЛИТЬ', onYes: () => { app.deleteAI(item.id); app.close(); app.toast('Удалено'); } });
      else if (b.classList.contains('photo')) pickPhoto(item, () => { act._h = ''; render(); refreshGrid(); });
      else if (b.classList.contains('delskin')) dialog({ title: 'Удалить скин «' + E(item.name) + '»?', text: 'Его нельзя будет вернуть.', yes: 'УДАЛИТЬ', onYes: () => { app.deleteMySkin(item.id); app.close(); app.toast('Скин удалён'); } });
    });
    render(); unsub = MC.dl.on(render);
    if (sk) { const ds = $('.dstats', w); if (ds) ds.after(act); }
    if (sk && !item.shared) {
      if (!item.mine) app.skinSeen(item.id);
      const fb = $('.fav', w);
      if (fb) fb.onclick = () => {
        const on = app.toggleFav(item.id); fb.classList.toggle('on', on); app.toast(on ? 'Добавлено в избранное' : 'Убрано из избранного');
        $$('.card[data-id="' + item.id + '"] .cimg').forEach(b => { const c = $('.cfav', b); if (on && !c) b.insertAdjacentHTML('beforeend', '<span class="cfav">' + HEART(17) + '</span>'); if (!on && c) c.remove(); });
        if (state.tab === 'skins' && main) skinBar();
      };
      const sim = $('.sksim', w);
      if (sim) {
        const list = similar(item);
        if (list.length) {
          sim.innerHTML = '<b>Похожие скины</b><div class="skrow">' + list.map(i => '<button class="sksi" data-id="' + E(i.id) + '"><img data-id="' + E(i.id) + '" alt=""><span>' + E(i.name) + '</span></button>').join('') + '</div>';
          app.watchImgs(sim);
          sim.onclick = e => { const b = e.target.closest('.sksi'); if (b) app.close().then(() => openItem(b.dataset.id)); };
        }
      }
    }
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
  // ссылка, по которой приложение MC HUB откроет этот же мод (или сборку, или скин)
  function appHash(item) {
    if (item.skinPack) return 'k=' + encodeURIComponent(item.skinPack);
    if (item.build && item.buildItems) return 'b=' + item.buildItems.map(i => i.id).join(',') + '&n=' + encodeURIComponent(item.name);
    if (item.mine || item.shared) { const png = MC.skins.clone(app.skinOf(item)).toDataURL('image/png').split(',')[1]; return 's=' + b64url(png) + '&n=' + encodeURIComponent(item.name); }
    if (item.aiMine || item.community || !app.byId(item.id)) return null; // такое есть только в этом браузере — тогда просто файл
    return 'i=' + encodeURIComponent(item.id);
  }
  const isAndroidWeb = !MC.native && /Android/i.test(navigator.userAgent);
  // браузер на Android: передаём мод в приложение MC HUB — оно покажет все Minecraft на телефоне и откроет сразу
  function handOff(item, onFail) {
    const h = appHash(item); if (!h) return false;
    const back = MC.SITE + '#' + h + '&noapp=1';
    const url = 'intent://open?h=' + encodeURIComponent(h + '&open=1') + '#Intent;scheme=mchub;package=com.vamshopkz.mchub;S.browser_fallback_url=' + encodeURIComponent(back) + ';end';
    let gone = false; const vis = () => { if (document.hidden) gone = true; };
    document.addEventListener('visibilitychange', vis);
    setTimeout(() => { document.removeEventListener('visibilitychange', vis); if (!gone && onFail && Date.now() - (app.fellBack || 0) > 4000) onFail(); }, 2600);
    location.href = url;
    return true;
  }
  function openInMC(item, mode) {
    let bimg = ''; if (item.skinPack) { const c = MC.canvas(224, 280); MC.skins.card(c, app.skinOf(item.buildItems[0])); bimg = c.toDataURL(); } else if (item.build) { const c = MC.canvas(224, 224); app.drawBuildIcon(c, item.buildItems || []); bimg = c.toDataURL(); }
    const w = sheet('<div class="osheet"><div class="othumb' + (item.cat === 'skins' ? ' skin' : '') + '">' + (item.build ? '<img src="' + bimg + '" alt="">' : '<img data-id="' + E(item.id) + '" alt="">') + '</div><h3>' + E(item.name) + '</h3><p class="muted">' + I('check', 15) + (item.skinPack ? ' Готово: ' + item.buildItems.length + ' ' + plural(item.buildItems.length) + ' в одном паке' : item.build ? ' Сборка готова: ' + item.buildItems.length + ' шт. в одном паке' : item.cat === 'skins' ? ' Готово — осталось открыть в Minecraft' : ' Скачано и готово') + '</p><div class="ostage"></div></div>', 'open');
    app.watchImgs(w);
    const st = $('.ostage', w);
    const first = () => {
      st.innerHTML = '<button class="btn grad big go">' + I('cube', 22) + ' ОТКРЫТЬ В MINECRAFT</button>' + (item.cat === 'skins' && !item.skinPack ? '<button class="btn ghost png">' + I('image', 20) + ' Сохранить картинку скина</button>' : '') + (item.build || item.cat === 'skins' ? '' : '<div class="row2"><button class="btn ghost shr">' + I('share', 18) + ' Поделиться</button><button class="btn ghost del">' + I('trash', 18) + ' Удалить</button></div>') + (item.cat === 'skins' ? skinHow(item) : '');
    };
    // в браузере нет приложения MC HUB (или оно старое): предлагаем поставить, а пока — скачать файл
    const noApp = () => {
      st.innerHTML = '<h4 class="otitle">Открыть в Minecraft</h4><div class="olist">' +
        '<div class="onone">' + I('info', 18) + ' Браузер не умеет сам выбирать Minecraft — поэтому телефон предлагает Google и другие приложения. Список всех Minecraft на телефоне показывает приложение MC HUB.</div>' +
        '<button class="oapp apk"><span class="oic orig">' + I('android', 24) + '</span><span class="otx"><b>Поставить приложение MC HUB</b><small>Потом нажми «Открыть в Minecraft» ещё раз — появится список твоих Minecraft</small></span>' + I('back', 18, 'flip') + '</button>' +
        '<button class="oapp again"><span class="oic orig">' + I('cube', 24) + '</span><span class="otx"><b>Приложение уже есть — открыть в нём</b><small>Если оно старое, сначала обнови</small></span>' + I('back', 18, 'flip') + '</button>' +
        '<button class="oapp file"><span class="oic other">' + I('download', 24) + '</span><span class="otx"><b>Просто скачать файл</b><small>В «Загрузках» нажми на файл → «Открыть с помощью» → Minecraft</small></span>' + I('back', 18, 'flip') + '</button>' +
        '</div><button class="btn link backto">' + I('back', 16) + ' Назад</button>';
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
      if (b.classList.contains('go')) { if (isAndroidWeb && handOff(item, noApp)) { st.innerHTML = '<div class="onone">' + I('cube', 18) + ' Открываем приложение MC HUB — там выбери свой Minecraft…</div>'; } else choose(); }
      else if (b.classList.contains('backto')) first();
      else if (b.classList.contains('png')) { const r = MC.packs.savePNG(item); app.toast(r === 'error' ? 'Не получилось сохранить' : 'Картинка скина сохранена в «Загрузки»'); }
      else if (b.classList.contains('shr')) shareItem(item);
      else if (b.classList.contains('del')) dialog({ title: 'Удалить из загрузок?', text: E(item.name), yes: 'УДАЛИТЬ', onYes: () => { MC.dl.remove(item.id); app.close(); app.toast('Удалено из загрузок'); } });
      else if (b.classList.contains('apk')) { openURL(MC.APK); app.toast('Скачивается MC HUB — открой файл и установи'); }
      else if (b.classList.contains('again')) handOff(item, () => app.toast('Не получилось открыть приложение — обнови MC HUB'));
      else if (b.classList.contains('file')) { const r = MC.packs.open(item, ''); if (r === 'saved') app.toast('Файл скачан. Открой его и выбери Minecraft'); }
      else if (b.classList.contains('oapp')) {
        const pkg = b.dataset.pkg === 'other' ? '' : b.dataset.pkg;
        const r = MC.packs.open(item, pkg);
        if (r === 'saved') app.toast('Файл скачан. Открой его и выбери Minecraft');
        else if (r && r !== 'ok') { app.toast('Эта версия не открыла файл — выбери приложение'); MC.packs.open(item, ''); }
        else app.toast('Открываем в Minecraft…');
      }
    });
    if (mode === 'choose') choose(); else if (mode === 'noapp') noApp(); else first();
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
        // скины ищем умно (сезоны, «Домер в шапке», богач…), остальное — по словам с окончаниями
        const S = skinQuery(inp.value) || { cols: [], words: [], gen: [], skinWord: false };
        const CATW = { mods: /^(мод|моды|модов|мода|модик|модики|аддон|аддоны)$/, shaders: /^(шейдер|шейдеры|шейдеров|шейдера)$/, cheats: /^(чит|читы|читов|чита)$/ };
        const qw = q.replace(/[^a-zа-я0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
        let catQ = null; for (const k in CATW) if (qw.some(w => CATW[k].test(w))) catQ = k;
        const stems = qw.filter(w => !SQ_STOP.test(w) && !SQ_PREP.test(w) && !(catQ && CATW[catQ].test(w))).map(stemW).filter(w => w.length >= 2);
        const score = i => { if (!stems.length) return 1; const n = norm(i.name), t = norm((i.tags || []).join(' ')), d = norm(i.desc || ''); let sc = 0; for (const w of stems) { const re = WRE(w); if (n.startsWith(w)) sc += 5; else if (re.test(n)) sc += 3; else if (re.test(t)) sc += 2; else if (re.test(d)) sc += 1; else return -1; } return sc; };
        if (catQ && filter === 'all') items = items.filter(i => i.cat === catQ);
        const wantSkins = (filter === 'all' || filter === 'skins') && !catQ;
        let skins = [], others = [];
        if (wantSkins) {
          const base = S.cols.length ? skinOrder().filter(i => S.cols.every(x => (i.cols || []).includes(x))) : items.filter(i => i.cat === 'skins');
          skins = S.gen.concat(S.cols.length || S.words.length ? skinMatch(base, S.words) : S.skinWord ? base : []);
        }
        if (!S.skinWord && (!S.cols.length || catQ) && filter !== 'skins' && (stems.length || catQ)) others = items.filter(i => i.cat !== 'skins').map(i => [score(i), i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || b[1].dl - a[1].dl).map(x => x[1]);
        items = S.gen.length || S.cols.length || S.skinWord ? skins.concat(others) : others.concat(skins);
        lab.textContent = items.length ? 'Найдено: ' + items.length + (S.gen.length ? ' — первые ' + S.gen.length + ' ИИ собрал по твоему запросу' : '') : '';
      } else { items = items.slice().sort((a, b) => b.dl - a.dl).slice(0, 12); lab.textContent = 'Популярное'; }
      pagedFill(grid, items, '', 'Ничего не нашли. Попробуй другое слово');
    };
    let tmr = 0; inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 180); }; run();
    setTimeout(() => inp.focus(), 320);
  }
  app.openSearch = openSearch;

  // ---------- профиль ----------
  function openProfile() {
    const nick = MC.store.get('nick', ''), done = MC.dl.list().filter(d => MC.dl.done(d)).length;
    const w = sheet('<div class="prof"><div class="pava">' + avatarHTML() + '</div><input class="pnick" maxlength="20" placeholder="Твой ник" value="' + E(nick) + '"><div class="pstats"><div><b>' + done + '</b><span>скачано</span></div><div><b>' + mySkins().length + '</b><span>моих скинов</span></div><div><b>' + MC.catalog.length + '</b><span>в каталоге</span></div></div>' +
      '<div class="plist"><button data-p="ai">' + I('sparkle', 22) + 'Создать с ИИ</button><button data-p="build">' + I('layers', 22) + 'Моя сборка</button><button data-p="dls">' + I('download', 22) + 'Загрузки</button><button data-p="my">' + I('edit', 22) + 'Мои скины</button><button data-p="ava">' + I('user', 22) + 'Выбрать аватар</button>' +
      (MC.isApp ? '<button data-p="upd">' + I('rotate', 22) + 'Проверить обновление<span class="pupd"></span></button>' : '<button data-p="apk">' + I('android', 22) + 'Скачать приложение для Android</button>') +
      '<button data-p="gh">' + I('github', 22) + 'MC HUB на GitHub</button></div><p class="pfoot">MC HUB ' + MC.VERSION + ' · фанатское приложение, не связано с Mojang и Microsoft. Minecraft — товарный знак Mojang.</p></div>', 'profile');
    $('.pnick', w).oninput = e => MC.store.set('nick', e.target.value);
    $('.plist', w).onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p;
      if (p === 'ai') app.close().then(() => openAI(state.tab));
      else if (p === 'build') app.close().then(openBuild);
      else if (p === 'dls') app.close().then(openDownloads);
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
    pagedFill($('.grid', el), userSkins().concat(skinOrder()));
    gridClicks($('.grid', el), id => app.close().then(() => cb(id)));
  }
  function openCreate() {
    const w = sheet('<div class="create"><h3>Новый скин</h3><p class="muted">Нарисуй свой скин, возьми любой из каталога или попроси ИИ.</p><button class="cbtn aic"><span class="cbi">' + I('sparkle', 30) + '</span><span><b>Создать с ИИ</b><small>Опиши скин словами — ИИ нарисует</small></span></button><button class="cbtn blank"><span class="cbi">' + I('brush', 30) + '</span><span><b>Нарисовать свой</b><small>Начать с простого человечка</small></span></button><button class="cbtn from"><span class="cbi">' + I('layers', 30) + '</span><span><b>Взять скин из каталога</b><small>Выбрать и изменить</small></span></button></div>', 'createsh');
    $('.aic', w).onclick = () => app.close().then(() => openAI('skins'));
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

  // ---------- моя сборка: всё в одном паке ----------
  function buildSet() { return new Set(MC.store.get('build', [])); }
  function toggleBuild(id) { const b = buildSet(); if (b.has(id)) { b.delete(id); app.toast('Убрано из сборки'); } else { b.add(id); app.toast('Добавлено в сборку (' + b.size + ')', { label: 'Сборка', fn: openBuild }); } MC.store.set('build', [...b]); refreshGrid(); }
  app.drawBuildIcon = function (c, items) {
    const x = c.getContext('2d'), W = c.width; x.fillStyle = '#1b1430'; x.fillRect(0, 0, W, W);
    const tiles = items.slice(0, 4); let loaded = 0;
    tiles.forEach((it, i) => { const t = MC.canvas(W / 2, W / 2); try { app.drawArt(it, t); } catch (e) { } x.drawImage(t, (i % 2) * W / 2, Math.floor(i / 2) * W / 2); loaded++; });
    x.fillStyle = 'rgba(20,10,40,.55)'; x.fillRect(0, W * 0.38, W, W * 0.24);
    x.font = '900 ' + Math.round(W * 0.13) + 'px system-ui,Roboto,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('СБОРКА', W / 2, W / 2);
  };
  function openBuild() {
    let filter = 'all';
    const el = page('<div class="ptitle-row"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><h1 class="ptitle sm">Моя сборка</h1></div>' +
      '<div class="bintro">Выбери моды, шейдеры и читы — MC HUB соберёт из них <b>один пак</b>. В Minecraft включаешь только его, и всё выбранное работает сразу.</div>' +
      '<div class="schips">' + [['all', 'Всё'], ['mods', 'Моды'], ['shaders', 'Шейдеры'], ['cheats', 'Читы'], ['on', 'В сборке']].map(([k, n]) => '<button class="tchip' + (k === 'all' ? ' on' : '') + '" data-f="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<div class="blist"></div><div class="bbar"><input class="bname" maxlength="30" placeholder="Название сборки" value="' + E(MC.store.get('buildName', 'Моя сборка')) + '"><button class="btn grad bgo">' + I('cube', 20) + ' СОБРАТЬ (<span class="bn">0</span>)</button></div>', 'buildp', () => refreshGrid());
    const list = $('.blist', el);
    const draw = () => {
      const b = buildSet();
      const items = app.items().filter(i => i.cat !== 'skins' && MC.packs.real(i) && (filter === 'all' || (filter === 'on' ? b.has(i.id) : i.cat === filter)));
      list.innerHTML = items.length ? items.map(i => '<div class="brow' + (b.has(i.id) ? ' on' : '') + '" data-id="' + E(i.id) + '"><div class="dthumb"><img data-id="' + E(i.id) + '" alt=""><span class="dots"><i></i><i></i><i></i></span></div><div class="bmid"><b>' + E(i.name) + '</b><small>' + MC.catName[i.cat] + (i.community ? ' · от ' + E(i.by || 'игрока') : i.aiMine ? ' · мой' : '') + '</small></div><span class="btog">' + I(b.has(i.id) ? 'check' : 'plus', 26) + '</span></div>').join('') : '<div class="empty">Пока пусто. Нажимай «В сборку» на модах, шейдерах и читах.</div>';
      app.watchImgs(list); $('.bn', el).textContent = b.size;
    };
    $('.back', el).onclick = () => app.close();
    $('.schips', el).onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; filter = b.dataset.f; $$('.tchip', el).forEach(x => x.classList.toggle('on', x === b)); draw(); };
    list.onclick = e => { const r = e.target.closest('.brow'); if (!r) return; const bs = buildSet(); if (bs.has(r.dataset.id)) bs.delete(r.dataset.id); else bs.add(r.dataset.id); MC.store.set('build', [...bs]); draw(); };
    $('.bname', el).oninput = e => MC.store.set('buildName', e.target.value);
    $('.bgo', el).onclick = () => {
      const items = [...buildSet()].map(id => app.byId(id)).filter(i => i && MC.packs.real(i));
      if (!items.length) { app.toast('Сначала выбери хотя бы один мод, шейдер или чит'); return; }
      const name = ($('.bname', el).value.trim() || 'Моя сборка').slice(0, 30);
      let r; try { r = MC.addons.buildMany(name, items); } catch (er) { console.error(er); app.toast('Не получилось собрать'); return; }
      openInMC({ id: 'build', name: name, cat: 'mods', desc: '', feats: [], build: r, buildItems: items });
    };
    draw();
  }
  app.openBuild = openBuild;

  // ---------- своё фото из игры ----------
  function pickPhoto(item, done) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return; const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const W = 480, H = 300, c = MC.canvas(W, H), x = c.getContext('2d'), r = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * r) / 2, (H - im.height * r) / 2, im.width * r, im.height * r); const ph = photos(); ph[item.id] = c.toDataURL('image/jpeg', 0.78); MC.store.set('photos', ph); URL.revokeObjectURL(url); app.toast('Фото добавлено'); done && done(); };
      im.src = url;
    };
    inp.click();
  }

  // ---------- ИИ-создатель ----------
  function openAI(cat, prefill, spec) {
    const ctx = { last: spec || null }, w = { mods: 'мод', shaders: 'шейдер', skins: 'скин', cheats: 'чит' }[cat] || 'мод';
    const el = page('<div class="ai-top"><button class="ibtn back" aria-label="Назад">' + I('back', 26) + '</button><div class="ai-t"><b>ИИ MC HUB</b><small>создаёт скины, шейдеры, моды и читы</small></div></div><div class="ai-msgs"></div><div class="ai-chips"></div><div class="ai-in"><textarea rows="1" placeholder="Например: ' + w + ': ..."></textarea><button class="ai-send" aria-label="Отправить">' + I('back', 22, 'flip') + '</button></div>', 'aip');
    const msgs = $('.ai-msgs', el), ta = $('textarea', el), chips = $('.ai-chips', el);
    const scroll = () => setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; el.scrollTop = el.scrollHeight; }, 30);
    const bubble = (html, who) => { const d = document.createElement('div'); d.className = 'ai-b ' + who; d.innerHTML = html; msgs.appendChild(d); scroll(); return d; };
    const IDEAS = { mods: ['Мод: огромный злой зелёный монстр, нападает ночью и роняет алмазы', 'Мод: добрый синий робот-помощник', 'Мод: розовая мебель', 'Мод: лифт из золотых блоков', 'Мод: светящийся фиолетовый блок'], shaders: ['Шейдер: розовая вода и светлячки', 'Шейдер: волны в дождь и туман', 'Шейдер: снег, звёзды и северное сияние', 'Шейдер: осень и золотой закат'], cheats: ['Чит: летать и быстро бегать', 'Чит: искать алмазы и золото', 'Чит: ходить по воде и не умирать', 'Чит: молния и ТНТ-пушка'], skins: ['Скин: ниндзя в красном худи с наушниками', 'Скин: девочка с розовыми волосами в платье', 'Скин: робот с голубыми светящимися глазами', 'Скин: пират с бородой и в шляпе'] };
    const setChips = list => { chips.innerHTML = list.map(t => '<button class="tchip sm">' + E(t) + '</button>').join(''); };
    setChips(IDEAS[cat] || IDEAS.mods);
    chips.onclick = e => { const b = e.target.closest('.tchip'); if (b) send(b.textContent); };
    const card = sp => {
      const item = aiItem(sp, { aiMine: true }); if (!item) return;
      const d = bubble('<div class="ai-card" data-id="' + E(item.id) + '"><div class="ai-img' + (item.cat === 'skins' ? ' skin' : '') + '"><img data-id="' + E(item.id) + '" alt=""><span class="dots"><i></i><i></i><i></i></span></div><div class="ai-cb"><b>' + E(item.name) + '</b><small>' + MC.catName[item.cat] + ' · работает в Minecraft</small><div class="row2"><button class="btn grad sm open">Открыть</button><button class="btn ghost sm pub">Для всех</button></div></div></div>', 'bot card');
      app.watchImgs(d); app.flush && setTimeout(() => app.flush(), 50);
      $('.open', d).onclick = () => openItem(item.id);
      $('.pub', d).onclick = () => { const r = MC.net.publish(sp, MC.store.get('nick', '') || 'Игрок'); app.toast(r === 'ok' ? 'Опубликовано! Теперь это видят все игроки MC HUB' : 'Нельзя опубликовать: есть плохие слова'); };
    };
    function send(text) {
      text = String(text || '').trim(); if (!text) return;
      bubble(E(text), 'me'); ta.value = '';
      const typing = bubble('<span class="ai-dots"><i></i><i></i><i></i></span>', 'bot');
      setTimeout(() => {
        typing.remove(); let r;
        try { r = MC.ai.reply(text, ctx); } catch (e) { console.error(e); r = { text: 'Ой, я запутался 😅 Попробуй сказать по-другому.' }; }
        bubble(r.text, 'bot');
        if (r.offer && r.offer.kind === 'skin') { // покажу, как будет выглядеть, — но ещё не делаю
          try { const it = MC.ai.build(r.offer), cv = MC.canvas(240, 300); app.drawArt(it, cv); const d = bubble('<div class="ai-prev"><img alt="" src="' + cv.toDataURL('image/jpeg', 0.86) + '"><small>так будет выглядеть</small></div>', 'bot card'); d.classList.add('prev'); } catch (e) { console.error('ai preview', e); }
        }
        if (r.ask) setChips(r.ask);
        if (r.spec) { r.spec.ts = Date.now(); app.saveAI(r.spec); card(r.spec); setChips(['Сделай другим цветом', 'Добавь ещё…', 'Создать новый ' + w]); }
      }, 500 + Math.random() * 500);
    }
    $('.ai-send', el).onclick = () => send(ta.value);
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta.value); } };
    $('.back', el).onclick = () => app.close();
    bubble(MC.ai.hello, 'bot');
    if (spec) { bubble('Это «<b>' + E(spec.name) + '</b>». Напиши, что поменять — например, «сделай красным» или «добавь полёт».', 'bot'); card(spec); }
    if (prefill) { ta.value = (cat === 'mods' ? 'Мод: ' : cat === 'cheats' ? 'Чит: ' : cat === 'shaders' ? 'Шейдер: ' : 'Скин: ') + prefill.slice(0, 120); }
    setTimeout(() => ta.focus(), 350);
  }
  app.openAI = openAI;

  // ---------- заставка ----------
  function splash(next) {
    const big = MC.logo(110);
    const s = document.createElement('div'); s.className = 'splash';
    s.innerHTML = '<canvas class="sbg"></canvas><img class="slogo" src="' + big.url + '" alt="MC HUB"><div class="sbtns"><button class="start">НАЧАТЬ</button><button class="supd" hidden>' + I('download', 26) + '<span>ОБНОВИТЬ</span><small></small></button></div><div class="swelcome"><b>ДОБРО ПОЖАЛОВАТЬ!!</b><span>Всё для Minecraft в одном месте</span></div>';
    root.appendChild(s);
    try { MC.drawBG($('.sbg', s)); } catch (e) { }
    $('.start', s).onclick = () => { s.classList.add('out'); setTimeout(() => s.remove(), 450); next && next(); };
    updateInfo().then(v => { if (!v) return; const b = $('.supd', s); if (!b) return; b.hidden = false; $('small', b).textContent = 'версия ' + v; b.onclick = () => doUpdate(v); s.classList.add('hasupd'); });
  }

  // ---------- ссылки от друзей ----------
  function handleLink() {
    const h = location.hash.slice(1); if (!h) return false;
    const p = new URLSearchParams(h); history.replaceState(null, '', location.pathname + location.search);
    const mode = p.get('open') ? 'choose' : p.get('noapp') ? 'noapp' : null;
    if (mode === 'noapp') app.fellBack = Date.now();
    if (p.get('i')) { const it = app.byId(p.get('i')); if (it) { setTab(it.cat); setTimeout(() => { openItem(it.id); if (mode) setTimeout(() => openInMC(it, mode), 120); }, 60); return true; } return false; }
    if (p.get('k')) { setTab('skins'); setTimeout(() => { let it = null; try { it = app.skinPackItem(p.get('k')); } catch (er) { } if (it) openInMC(it, mode); }, 80); return true; }
    if (p.get('b')) {
      const items = p.get('b').split(',').map(id => app.byId(id)).filter(i => i && MC.packs.real(i)); if (!items.length) return false;
      const name = (p.get('n') || 'Моя сборка').slice(0, 30);
      setTimeout(() => { let r; try { r = MC.addons.buildMany(name, items); } catch (er) { app.toast('Не получилось собрать'); return; } openInMC({ id: 'build', name, cat: 'mods', desc: '', feats: [], build: r, buildItems: items }, mode); }, 80);
      return true;
    }
    if (p.get('s')) {
      const b = p.get('s').replace(/-/g, '+').replace(/_/g, '/'), img = new Image();
      img.onload = () => {
        const c = MC.canvas(64, 64); c.getContext('2d').drawImage(img, 0, 0);
        app.temp = { id: 'shared-skin', cat: 'skins', name: (p.get('n') || 'Скин друга').slice(0, 40), canvas: c, size: 0.1, dl: 0, shared: true, desc: 'С тобой поделились скином! Сохрани его в «Мои скины» — потом его можно скачать в Minecraft или изменить.', feats: ['Скин от друга', 'Можно сохранить и изменить'], tags: [] };
        setTab('skins'); openItem('shared-skin'); if (mode) setTimeout(() => openInMC(app.temp, mode), 120);
      };
      img.src = 'data:image/png;base64,' + b; return true;
    }
    return false;
  }

  // ---------- обновления (в Android-приложении) ----------
  function newer(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; }
  let updP = null;
  function updateInfo() {
    if (!updP) updP = fetch(MC.SITE + 'version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => j.version && newer(j.version, MC.VERSION) ? j.version : null).catch(() => null);
    return updP;
  }
  function doUpdate(v) {
    if (MC.isApp) { openURL(MC.APK); app.toast('Скачивается MC HUB ' + v + ' — открой файл и установи'); }
    else { try { caches && caches.keys().then(k => k.forEach(n => caches.delete(n))); } catch (e) { } location.replace(location.pathname + '?v=' + v + '&t=' + Date.now()); }
  }
  app.doUpdate = doUpdate;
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
    if (MC.net) { MC.net.on(() => { refreshGrid(); }); setTimeout(() => MC.net.start(), 800); }
    updateInfo().then(v => { if (v && !$('.splash')) app.toast('Вышло обновление ' + v, { label: 'Обновить', fn: () => doUpdate(v) }); });
  };
})();
