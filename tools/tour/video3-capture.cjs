// Records the picture sequences of the video "Design and manufacture" (light colour scheme, milling test part).
// Run: npx electron tools/tour/video3-capture.cjs <frameDir>
// Frames go to <frameDir>/<segment>/f####.png (1920 × 1080 on a display scaled to 150 %).
const { app, BrowserWindow, session } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs', 'media');
const FRAMES = process.argv[2] || path.join(ROOT, 'dist', 'frames');
const ONLY = process.argv[3] || 'all'; // 'stills' | 'gif' | 'all'
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const ZOOM = +(process.argv[4] || 3);
const LANG = process.argv[5] || 'en';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

app.whenReady().then(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const win = new BrowserWindow({ width: 1280, height: 720, useContentSize: true, show: true, backgroundColor: '#1c2025', autoHideMenuBar: true,
    webPreferences: { session: session.fromPartition('capture' + Date.now()), contextIsolation: true, backgroundThrottling: false } });
  const wc = win.webContents;
  // the NC file is not saved: no file dialog may stop the recording
  wc.session.on('will-download', e => e.preventDefault());
  const js = code => wc.executeJavaScript(`(async()=>{${code}})()`, true);
  const shot = async file => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, (await wc.capturePage()).toPNG()); };
  const still = name => shot(path.join(OUT, name + '.png')).then(() => console.log('still', name));
  let fno = 0, segName = 'x';
  const seg = name => { segName = name; fno = 0; console.log('segment', name); };
  const frame = () => shot(path.join(FRAMES, segName, 'f' + String(fno++).padStart(4, '0') + '.png'));
  const hold = async n => { for (let i = 0; i < n; i++) await frame(); };
  const click = sel => js(`const e=document.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('missing '+${JSON.stringify(sel)}); e.click();`);
  const clickText = (sel, text) => js(`const {deText:D}=await import('/js/i18n.js'); const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>D(x).trim()===${JSON.stringify(text)}); if(!e) throw new Error('missing text '+${JSON.stringify(text)}); e.click();`);
  const workspace = ws => js(`const s=document.querySelector('#workspace'); s.value=${JSON.stringify(ws)}; s.dispatchEvent(new Event('change'));`);
  const viewRect = () => js(`const r=document.querySelector('#viewport').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height};`);
  // orbit by dragging with the left button over the free middle of the view
  const orbit = async (dx, dy, steps = 1, each, fy = 0.55) => {
    const r = await viewRect(), x0 = Math.round(r.x + r.w * 0.62), y0 = Math.round(r.y + r.h * fy);
    wc.sendInputEvent({ type: 'mouseDown', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= steps; i++) {
      wc.sendInputEvent({ type: 'mouseMove', x: Math.round(x0 + (dx * i) / steps), y: Math.round(y0 + (dy * i) / steps), button: 'left', buttons: 1 });
      await sleep(40);
      if (each) await each();
    }
    wc.sendInputEvent({ type: 'mouseUp', x: x0 + dx, y: y0 + dy, button: 'left', clickCount: 1 });
    await sleep(60);
  };
  const seekSim = v => js(`const p=document.querySelector('#simProgress'); p.value=${v}; p.dispatchEvent(new Event('input'));`);
  // zoom with the wheel over the middle of the view (positive = closer)
  const zoom = async n => {
    const r = await viewRect(), x = Math.round(r.x + r.w * 0.5), y = Math.round(r.y + r.h * 0.5);
    for (let i = 0; i < Math.abs(n); i++) { await js(`const c=document.querySelector('#viewport canvas'); c.dispatchEvent(new WheelEvent('wheel',{deltaY:${-100 * Math.sign(n)},clientX:${x},clientY:${y},bubbles:true,cancelable:true}));`); await sleep(60); }
    await sleep(400);
  };
  // real double click on the browser row with this label
  const dblRow = async text => {
    const c = await js(`const {deText:D}=await import('/js/i18n.js'); const e=[...document.querySelectorAll('#tree *')].find(x=>!x.children.length && D(x).trim()===${JSON.stringify(text)}); if(!e) throw new Error('row'); const r=e.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};`);
    for (const n of [1, 2]) { wc.sendInputEvent({ type: 'mouseDown', ...c, button: 'left', clickCount: n }); wc.sendInputEvent({ type: 'mouseUp', ...c, button: 'left', clickCount: n }); await sleep(80); }
  };
  const timeline = dir => click(`[data-tl=${dir}]`);

  wc.on('console-message', (_e, level, msg) => { if (level >= 3) console.log('page error:', msg); });
  await win.loadURL(url);
  // the pictures show the interface in this language (texts are still found by their German originals)
  await js(`localStorage.setItem('openfab.lang', ${JSON.stringify(LANG)}); localStorage.setItem('openfab.theme', 'light'); (await import('/js/settings.js')).saveSettings({ orbitMode: 'constrained' });`);
  await win.loadURL(url);
  await sleep(6000);
  // the start page comes first: the pictures show the workspace
  const closeStart = () => js(`document.querySelector('#homeBtn.on')?.click();`);
  await closeStart();
  await sleep(500);
  // the light colour scheme
  for (let i = 0; i < 2 && (await js(`return document.documentElement.dataset.theme;`)) !== 'light'; i++) { await click('#themeBtn'); await sleep(800); }
  console.log('theme', await js(`return document.documentElement.dataset.theme;`));

  const loadExample = async turning => { await click(turning ? '[data-act=example-turn]' : '[data-act=example]'); await sleep(5000); await click('button[data-view=iso]'); await sleep(700); await click('[data-nav=fit]'); await sleep(700); await zoom(ZOOM); };

  const WANT = (process.argv[6] || '').split(',').filter(Boolean);
  const step = async (name, fn) => { if (WANT.length && !WANT.includes(name)) return; const keep = +(process.env.KEEP || 0); if (!keep) fs.rmSync(path.join(FRAMES, name), { recursive: true, force: true }); seg(name); fno = keep; try { await fn(); } catch (err) { console.log('ERROR in', name, err.message); } console.log('  frames', fno); };
  const clean = async () => { await js(`document.querySelectorAll('.fwin').forEach(w => { if (w.offsetParent) [...w.querySelectorAll('.fwin-foot button')].find(b => !b.classList.contains('primary'))?.click(); }); document.querySelectorAll('.modal-head button, .mwin .fw-close').forEach(b => b.click()); document.querySelectorAll('.modal-back').forEach(m => m.remove());`); await sleep(400); };
  const T = () => js(`return window.werkfabTest;`).catch(() => null);
  // the mouse rests over an element (found by its German text), so that its hint with the picture comes up
  const hoverText = async (sel, text) => {
    const c = await js(`const {deText:D}=await import('/js/i18n.js'); const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>D(x).trim()===${JSON.stringify(text)}); if(!e) return null; e.scrollIntoView({block:'nearest',inline:'nearest'}); const r=e.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};`);
    if (!c) throw new Error('hover: missing ' + text);
    wc.sendInputEvent({ type: 'mouseMove', x: c.x - 6, y: c.y - 3 }); await sleep(120);
    wc.sendInputEvent({ type: 'mouseMove', x: c.x, y: c.y }); await sleep(1600);
    return c;
  };
  const away = async () => { const r = await viewRect(); wc.sendInputEvent({ type: 'mouseMove', x: Math.round(r.x + r.w * 0.6), y: Math.round(r.y + r.h * 0.7) }); await sleep(400); };
  const loadMill = async () => { await click('[data-act=example-mill]'); await sleep(9000); await closeStart(); await click('button[data-view=iso]'); await sleep(700); await click('[data-nav=fit]'); await sleep(900); };

  if (WANT.length && !WANT.includes('a-build')) await loadMill();
  const toCam = async () => { if ((await js(`return document.querySelector('#workspace').value;`)) !== 'cam') { await workspace('cam'); await sleep(16000); } };
  // ---- Design ----
  await step('a-build', async () => {
    await loadMill();
    await zoom(2);
    await timeline('start');
    await sleep(1500);
    const n = await js(`return document.querySelectorAll('#tlItems .tl').length;`);
    console.log('  timeline items', n);
    await hold(3);
    for (let i = 0; i < n; i++) { await timeline('fwd'); await sleep(1400); await orbit(8, 0, 4, frame); }
    await hold(3);
    await orbit(240, 0, 60, frame);
    await hold(3);
  });
  await step('b-sketch', async () => {
    await clean();
    await dblRow('Tasche');
    await sleep(2500);
    await hold(3);
    for (const t of ['Linie', 'Rechteck', 'Kreis', 'Stutzen', 'Versatz']) { try { await hoverText('#tools button, #tools .tbtn', t); await hold(4); } catch (e) { console.log('  ', e.message); } }
    await away();
    await clickText('#tools button', 'Skizze fertig');
    await sleep(2000);
  });
  await step('c-dialog', async () => {
    await clean();
    await js(`window.werkfabTest.featureSelect('exP');`);
    await sleep(1800);
    await hold(3);
    const labs = await js(`const {deText:D}=await import('/js/i18n.js'); return [...document.querySelectorAll('#props label, #props .lab, .fwin label')].filter(e=>e.offsetParent).map(e=>D(e).trim()).slice(0,30);`);
    console.log('  labels', JSON.stringify(labs));
    for (const t of ['Ausdehnung', 'Abstand', 'Schrägungswinkel', 'Operation']) { try { await hoverText('#props label, #props .lab, .fwin label', t); await hold(4); } catch (e) { console.log('  ', e.message); } }
    await away();
  });
  await step('d-drawing', async () => {
    await clean();
    const toWs = v => js(`const w=document.querySelector('#workspace'); w.value='${v}'; w.dispatchEvent(new Event('change',{bubbles:true}));`);
    await toWs('drawing');
    for (let i = 0; i < 8 && !(await js(`return !!document.querySelector('#drawingView svg')`)); i++) await sleep(3000);
    await sleep(2000);
    await hold(3);
    await toWs('design');
    await sleep(800);
  });
  // ---- Manufacture ----
  await step('e-ops', async () => {
    await clean();
    await click('button[data-view=iso]'); await sleep(700);
    await workspace('cam');
    await sleep(15000);
    const ops = await js(`return window.werkfabTest.camOps ? window.werkfabTest.camOps() : null;`);
    console.log('  ops', JSON.stringify(ops).slice(0, 1500));
    await hold(3);
    await orbit(60, 0, 20, frame);
    const ids = (ops || []).map(o => o.id || o);
    for (const id of ids) { await js(`window.werkfabTest.camSelect(${JSON.stringify(id)});`); await sleep(1100); await hold(2); }
    await hold(2);
    await clean();
  });
  // the mouse rests over the n-th visible element with a picture hint
  const hoverArt = async (sel, n) => {
    const c = await js(`const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent && x.dataset.art)[${n}]; if(!e) return null; e.scrollIntoView({block:'nearest',inline:'nearest'}); const r=e.getBoundingClientRect(); return {x:Math.round(r.x+Math.min(r.width/2,40)),y:Math.round(r.y+r.height/2),t:e.textContent.trim().slice(0,30)};`);
    if (!c) throw new Error('hoverArt: none at ' + n);
    wc.sendInputEvent({ type: 'mouseMove', x: c.x - 6, y: c.y - 3 }); await sleep(120);
    wc.sendInputEvent({ type: 'mouseMove', x: c.x, y: c.y }); await sleep(1600);
    console.log('   hint', c.t);
  };
  await step('f-ophint', async () => {
    await clean();
    await toCam();
    await away();
    await hold(2);
    // the operations in the toolbar show what they cut
    for (const n of [1, 3, 6, 7]) { try { await hoverArt('#tools .tbtn, #tools button', n); await hold(4); } catch (e) { console.log('  ', e.message); } }
    await away();
    await js(`window.werkfabTest.camSelect('m2');`);
    await sleep(1800);
    await hold(2);
    const cnt = await js(`return [...document.querySelectorAll('.fwin .has-tip')].filter(x=>x.offsetParent && x.dataset.art).length;`);
    console.log('  labels with pictures', cnt);
    for (let n = 0; n < Math.min(4, cnt); n++) { try { await hoverArt('.fwin .has-tip', n); await hold(4); } catch (e) { console.log('  ', e.message); } }
    await away();
    await clean();
  });
  await step('g-sim', async () => {
    await clean();
    await toCam();
    await click('button[data-view=iso]'); await sleep(700);
    await clickText('#tools button', 'Simulieren');
    await sleep(4000);
    await zoom(2);
    const N = +(process.argv[7] || 150);
    for (let i = +(process.env.KEEP || 0); i <= N; i++) { await seekSim(Math.round((1000 * i) / N)); await sleep(320); await frame(); }
    await hold(4);
    await orbit(160, 0, 40, frame, 0.22);
    await hold(3);
    await click('#simClose').catch(() => {});
    await sleep(800);
  });
  await step('h-nc', async () => {
    await clean();
    await toCam();
    await clickText('#tools button', 'NC-Programm');
    await sleep(3000);
    await hold(3);
    await js(`const b=[...document.querySelectorAll('.post-back button')].find(x=>/primary/.test(x.className)); if (b) b.click();`);
    await sleep(8000);
    await hold(3);
    for (let i = 0; i < 4; i++) { await js(`const m=[...document.querySelectorAll('.modal-back')].pop(); if (m) { const x=m.querySelector('.modal-head button') || [...m.querySelectorAll('button')].pop(); x && x.click(); }`); await sleep(500); }
    await js(`document.querySelectorAll('.modal-back').forEach(m => m.remove()); [...document.querySelectorAll('.modal-head button')].forEach(x => x.click());`);
    await sleep(500);
  });
  if (WANT.includes('x-nctest')) await step('x-nctest', async () => {
    await workspace('cam');
    await sleep(20000);
    await clickText('#tools button', 'NC-Programm');
    await sleep(3000);
    const t0 = Date.now();
    js(`const b=[...document.querySelectorAll('.post-back button')].find(x=>/primary/.test(x.className)); b.click();`).catch(() => {});
    for (let i = 0; i < 40; i++) {
      const r = await Promise.race([js(`return { st: document.querySelector('#status')?.textContent?.slice(0, 100), win: document.querySelectorAll('.modal-back, .mwin, .fwin').length, lines: document.querySelectorAll('.ncl').length, h: document.querySelector('.ncl-body')?.style.height, info: document.querySelector('.nc-info')?.textContent?.slice(0, 80), dom: document.getElementsByTagName('*').length };`), sleep(4000).then(() => 'BUSY')]);
      console.log('  t', Math.round((Date.now() - t0) / 1000), JSON.stringify(r));
      if (r !== 'BUSY') await sleep(3000);
    }
  });
  await step('i-turn', async () => {
    await clean();
    await loadExample(true);
    await closeStart();
    await workspace('cam');
    await sleep(7000);
    await hold(2);
    await clickText('#tools button', 'Simulieren');
    await sleep(3000);
    const N = 70;
    for (let i = 0; i <= N; i++) { await seekSim(Math.round((1000 * i) / N)); await sleep(280); await frame(); }
    await hold(4);
    await click('#simClose').catch(() => {});
    await sleep(800);
  });
  server.close();
  app.quit();
});
