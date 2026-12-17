/* Test icin sahte tiktok-live-connector. Kontrol: FAKE_CTL_PORT uzerinden HTTP (POST /emit, /drop, /offline, /online, GET /conns) */
import { EventEmitter } from 'events';
import http from 'http';
const conns = new Map(), offline = new Set(); let created = 0;
export const WebcastEvent = { GIFT: 'gift', CHAT: 'chat', STREAM_END: 'streamEnd' };
export const ControlEvent = { DISCONNECTED: 'disconnected', ERROR: 'error' };
export const SignConfig = {};
export class TikTokLiveConnection extends EventEmitter {
  constructor(u, o) { super(); this.u = u; this.o = o; created++; }
  async connect() { if (offline.has(this.u)) throw new Error('user offline'); conns.set(this.u, this); return {}; }
  async fetchAvailableGifts() { return [{ name: 'Rose', diamond_count: 1 }, { name: 'Lion', diamond_count: 29999 }]; }
  disconnect() { if (conns.get(this.u) === this) conns.delete(this.u); }
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), user = u.searchParams.get('user');
  if (u.pathname === '/img.png') { r.writeHead(200, { 'content-type': 'image/png' }); return r.end(PNG); }
  if (u.pathname === '/text') { r.writeHead(200, { 'content-type': 'text/plain' }); return r.end('hi'); }
  let b = ''; q.on('data', c => b += c); q.on('end', () => {
    const d = b ? JSON.parse(b) : {}; let out = { ok: true };
    if (u.pathname === '/emit') { const c = conns.get(user); if (!c) out = { ok: false }; else c.emit(d.ev, d.data); }
    if (u.pathname === '/drop') { const c = conns.get(user); if (c) { conns.delete(user); c.emit('disconnected'); } }
    if (u.pathname === '/offline') offline.add(user);
    if (u.pathname === '/online') offline.delete(user);
    if (u.pathname === '/conns') out = { users: [...conns.keys()], created };
    r.end(JSON.stringify(out));
  });
}).listen(+process.env.FAKE_CTL_PORT || 3999);
