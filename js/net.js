'use strict';
// Общий каталог: созданное игроками хранится на бесплатных MQTT-серверах (как в Hay Hunter и Чубрике) и видно всем.
(function () {
  const NET = MC.net = {};
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const TOPIC = 'mchub/v2/items/';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const BAD = /(^|[^а-яё])(х[уy][йиеяю]|п[иi]зд|[её]б(а|у|ну|л|ыв|ись)|бля|сук[аи]($|[^н])|муда|пид[оа]р|гандон|залуп|шлюх|дроч|сперм|секс|порн|нацис|свастик|гитлер|наркот|героин)/i;
  const BAD2 = /хуй|хуе|пизд|fuck|shit|bitch|porn|nigg/i;
  NET.clean = s => { const t = String(s || '').toLowerCase().replace(/ё/g, 'е'); return !BAD.test(t) && !BAD2.test(t.replace(/[^a-zа-я]/g, '')); };
  const store = MC.store.get('community', {});
  NET.items = () => Object.values(store).filter(x => x && x.spec);
  const listeners = new Set();
  NET.on = f => { listeners.add(f); return () => listeners.delete(f); };
  let emitT = 0; const emit = () => { clearTimeout(emitT); emitT = setTimeout(() => { MC.store.set('community', store); listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }, 400); };

  function strBytes(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  function varLen(n) { const out = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; out.push(d); } while (n > 0); return out; }
  function packet(type, body) { return new Uint8Array([type, ...varLen(body.length), ...body]); }

  class Link {
    constructor(url) { this.url = url; this.buf = new Uint8Array(0); this.ok = false; this.q = []; this.connect(); }
    connect() {
      let ws; try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { return this.retry(); }
      this.ws = ws; ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        const id = 'mchub' + Math.random().toString(36).slice(2, 10);
        ws.send(packet(0x10, [...strBytes('MQTT'), 4, 0x02, 0, 60, ...strBytes(id)]));
      };
      ws.onmessage = ev => { const d = new Uint8Array(ev.data), b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); this.buf = b; this.parse(); };
      ws.onclose = () => { this.ok = false; clearInterval(this.ping); this.retry(); };
      ws.onerror = () => { try { ws.close(); } catch (e) { } };
    }
    retry() { clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), 8000 + Math.random() * 6000); }
    parse() {
      for (;;) {
        const b = this.buf; if (b.length < 2) return;
        let mul = 1, len = 0, i = 1, byte;
        do { if (i >= b.length) return; byte = b[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
        if (b.length < i + len) return;
        const type = b[0] >> 4, body = b.subarray(i, i + len); this.buf = b.slice(i + len);
        if (type === 2) { this.ok = true; this.send(packet(0x82, [0, 1, ...strBytes(TOPIC + '+'), 0])); this.ping = setInterval(() => this.send(new Uint8Array([0xC0, 0])), 30000); const q = this.q; this.q = []; q.forEach(p => this.send(p)); }
        else if (type === 3) { const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)); let off = 2 + tl; if ((b[0] >> 1) & 3) off += 2; NET.receive(topic, dec.decode(body.subarray(off))); }
      }
    }
    send(p) { if (this.ok && this.ws && this.ws.readyState === 1) this.ws.send(p); else this.q.push(p); }
  }
  let links = [];
  NET.start = function () { if (links.length || !('WebSocket' in window)) return; links = BROKERS.map(u => new Link(u)); };
  NET.receive = function (topic, text) {
    const id = topic.slice(TOPIC.length); if (!/^u-[a-z0-9]{4,24}$/.test(id)) return;
    if (!text) { if (store[id]) { delete store[id]; emit(); } return; }
    if (text.length > 60000) return;
    let o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || !o.spec || o.spec.id !== id || ['skin', 'cheat', 'mod', 'shader'].indexOf(o.spec.kind) < 0) return;
    if (!NET.clean(o.spec.name) || !NET.clean(o.spec.desc) || !NET.clean(o.by)) return;
    if (store[id] && store[id].ts >= o.ts) return;
    store[id] = { spec: o.spec, by: String(o.by || 'Игрок').slice(0, 20), ts: +o.ts || 0 }; emit();
  };
  function publish(id, payload) {
    const body = [...strBytes(TOPIC + id), ...enc.encode(payload)];
    for (const l of links) l.send(packet(0x31, body));
  }
  NET.publish = function (spec, by) {
    if (!NET.clean(spec.name) || !NET.clean(spec.desc) || !NET.clean(by)) return 'bad';
    NET.start();
    const o = { spec, by: (by || 'Игрок').slice(0, 20), ts: Date.now() };
    store[spec.id] = o; emit(); publish(spec.id, JSON.stringify(o)); return 'ok';
  };
  NET.unpublish = function (id) { delete store[id]; emit(); publish(id, ''); };
})();
