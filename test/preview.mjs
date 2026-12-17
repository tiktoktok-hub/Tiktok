/* Sablon onizleme: node test/preview.mjs "vs-0-0,rc-3-2" [portrait|land] [bekleme_ms]   -> test/shots/pv-*.png + pv-sheet-*.png */
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { chromium } from 'playwright';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 3941;
const list = (process.argv[2] || 'vs-0-0').split(','), mode = process.argv[3] || 'portrait', wait = +process.argv[4] || 5200, tag = process.argv[5] || 'a';
const vp = mode === 'land' ? { width: 960, height: 540 } : { width: 390, height: 780 };
fs.mkdirSync(path.join(D, 'test/shots'), { recursive: true });
const srv = spawn('node', ['server.js'], { cwd: D, env: { ...process.env, PORT, ADMIN_KEY: 'k', DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'pv-')) }, stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/ping`)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
const mini = fs.readFileSync(path.join(D, 'test/mini-three.js'), 'utf8');
const br = await chromium.launch(), ctx = await br.newContext({ viewport: vp });
await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: mini }));
const errs = [], files = [];
await Promise.all(list.map(async (h, n) => {
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(h + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(h + ' [c]: ' + m.text()); });
  const home = h.startsWith('halay') ? '/halay.html?demo&sfx=0' : '/index.html?demo&sfx=0&lite=0#' + h;
  await p.goto(`http://127.0.0.1:${PORT}` + home); await new Promise(r => setTimeout(r, wait));
  const f = path.join(D, `test/shots/pv-${h}.png`); await p.screenshot({ path: f }); files.push([n, f]); await p.close();
}));
await br.close(); srv.kill();
files.sort((a, b) => a[0] - b[0]);
const py = `from PIL import Image\nimport sys\nfs=sys.argv[2:]\nims=[Image.open(f) for f in fs]\nw,h=ims[0].size\ncols=min(len(ims),3 if h>w else 2)\nrows=(len(ims)+cols-1)//cols\nS=Image.new('RGB',(cols*w,rows*h))\nfor i,im in enumerate(ims):S.paste(im,((i%cols)*w,(i//cols)*h))\nS.thumbnail((2000,2000))\nS.save(sys.argv[1])`;
fs.writeFileSync('/tmp/sheet.py', py);
const out = path.join(D, `test/shots/pv-sheet-${tag}.png`); spawn('python3', ['/tmp/sheet.py', out, ...files.map(x => x[1])], { stdio: 'inherit' }).on('close', () => { console.log('hatalar:', errs.length ? [...new Set(errs)].slice(0, 5) : 'yok'); console.log('sayfa:', out); });
