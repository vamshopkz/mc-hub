'use strict';
// Файлы для Minecraft (.mcpack) и менеджер загрузок.
(function () {
  const P = MC.packs = {};
  const safe = s => String(s).replace(/[^a-z0-9_-]/gi, '_');
  P.fileName = item => item.build ? item.build.name : 'MCHub_' + safe(item.id) + '.' + (MC.addons && MC.addons.has(item) ? MC.addons.kind(item) : 'mcpack');
  P.real = item => item.cat === 'skins' || (MC.addons && MC.addons.has(item));

  // скин-пак: настоящий, Minecraft добавит скин в гардероб
  function skinPack(item) {
    const skin = MC.app.skinOf(item), png = MC.canvasPNG(skin);
    const key = ('mchub_' + item.id).replace(/[^a-z0-9_]/gi, '_').toLowerCase(), ver = item.ver || '';
    const manifest = { format_version: 1, header: { name: 'MC HUB: ' + item.name, uuid: MC.uuid(item.id + ver + ':h'), version: [1, 0, 0] }, modules: [{ type: 'skin_pack', uuid: MC.uuid(item.id + ver + ':m'), version: [1, 0, 0] }] };
    const skins = { skins: [{ localization_name: 'skin1', geometry: 'geometry.humanoid.custom', texture: 'skin1.png', type: 'free' }], serialize_name: key, localization_name: key };
    const lang = 'skinpack.' + key + '=MC HUB: ' + item.name + '\nskin.' + key + '.skin1=' + item.name + '\n';
    return MC.zip([
      { name: 'manifest.json', data: JSON.stringify(manifest, null, 2) },
      { name: 'skins.json', data: JSON.stringify(skins, null, 2) },
      { name: 'skin1.png', data: png },
      { name: 'texts/en_US.lang', data: lang }, { name: 'texts/ru_RU.lang', data: lang },
      { name: 'texts/languages.json', data: '["en_US","ru_RU"]' }
    ]);
  }
  // пак-превью: в Minecraft появится пак с картинкой и описанием
  function previewPack(item) {
    const icon = MC.canvas(256, 256); MC.app.drawArt(item, icon);
    const manifest = { format_version: 2, header: { name: 'MC HUB: ' + item.name, description: item.desc.slice(0, 110) + ' (превью-версия MC HUB)', uuid: MC.uuid(item.id + ':h'), version: [1, 0, 0], min_engine_version: [1, 20, 0] }, modules: [{ type: 'resources', uuid: MC.uuid(item.id + ':m'), version: [1, 0, 0] }] };
    return MC.zip([{ name: 'manifest.json', data: JSON.stringify(manifest, null, 2) }, { name: 'pack_icon.png', data: MC.canvasPNG(icon) }]);
  }
  P.build = item => item.build ? item.build.bytes : item.cat === 'skins' ? skinPack(item) : (MC.addons && MC.addons.has(item)) ? MC.addons.build(item).bytes : previewPack(item);
  P.skinPNG = item => MC.canvasPNG(MC.app.skinOf(item));

  function browserSave(name, bytes, mime) {
    const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  // открыть в Minecraft: в приложении — сразу в выбранной версии, в браузере — скачать файл
  P.open = function (item, pkg) {
    const bytes = P.build(item), name = P.fileName(item);
    if (MC.native) { try { return MC.native.open(name, MC.b64(bytes), pkg || ''); } catch (e) { return 'error'; } }
    browserSave(name, bytes); return 'saved';
  };
  P.savePNG = function (item) {
    const name = 'MCHub_' + safe(item.name || item.id) + '.png', bytes = P.skinPNG(item);
    if (MC.native && MC.native.saveFile) { try { return MC.native.saveFile(name, MC.b64(bytes), 'image/png'); } catch (e) { return 'error'; } }
    browserSave(name, bytes, 'image/png'); return 'saved';
  };

  // ---------- загрузки ----------
  const DL = MC.dl = {};
  let list = MC.store.get('downloads', []);
  const subs = new Set();
  DL.list = () => list;
  DL.get = id => list.find(d => d.id === id);
  DL.on = fn => { subs.add(fn); return () => subs.delete(fn); };
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  let savedAt = 0;
  const save = force => { const n = Date.now(); if (force || n - savedAt > 1500) { savedAt = n; MC.store.set('downloads', list); } };
  DL.start = function (item) {
    let d = DL.get(item.id);
    if (d) { if (d.done >= d.total) return d; d.paused = false; }
    else { d = { id: item.id, total: item.size, done: 0, paused: false, t0: Date.now(), sp: 1.3 + Math.random() * 1.7 }; list.unshift(d); }
    save(true); emit(); run(); return d;
  };
  DL.pause = id => { const d = DL.get(id); if (d) { d.paused = true; save(true); emit(); } };
  DL.resume = id => { const d = DL.get(id); if (d) { d.paused = false; save(true); emit(); run(); } };
  DL.remove = id => { list = list.filter(d => d.id !== id); save(true); emit(); };
  DL.active = () => list.filter(d => d.done < d.total && !d.paused).length;
  DL.done = d => !!d && d.done >= d.total;
  let timer = null, last = 0;
  function run() {
    if (timer) return; last = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
      const act = list.filter(d => d.done < d.total && !d.paused);
      for (const d of act) {
        const sp = d.sp * (0.65 + Math.random() * 0.7) / Math.sqrt(act.length);
        d.done = Math.min(d.total, d.done + sp * dt);
        if (d.done >= d.total) { d.t1 = Date.now(); save(true); if (DL.onFinish) DL.onFinish(d); }
      }
      save(); emit();
      if (!act.length) { clearInterval(timer); timer = null; save(true); }
    }, 200);
  }
  if (list.some(d => d.done < d.total && !d.paused)) setTimeout(run, 600);
})();
