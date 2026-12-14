// Puts the video "Design and manufacture" together from the pictures of video3-capture.cjs (converted to JPG).
// Run: npx electron tools/tour/video3-make.cjs <frameDir> <outDir> [snap seconds, comma separated → contact sheet instead of the video]
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.whenReady().then(async () => {
  const frames = path.resolve(process.argv[2]), outDir = path.resolve(process.argv[3]);
  const snap = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
  const counts = {};
  for (const d of fs.readdirSync(frames)) if (fs.statSync(path.join(frames, d)).isDirectory()) counts[d] = fs.readdirSync(path.join(frames, d)).filter(f => f.endsWith('.jpg')).length;
  console.log('pictures', JSON.stringify(counts));
  const win = new BrowserWindow({ width: 960, height: 540, useContentSize: true, show: true, webPreferences: { backgroundThrottling: false, webSecurity: false } });
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('page:', msg); });
  await win.loadFile(path.join(__dirname, 'video3.html'), { query: { frames: 'file:///' + frames.replace(/\\/g, '/') + '/', counts: JSON.stringify(counts) } });
  win.webContents.setZoomFactor(0.5);
  try {
    fs.mkdirSync(outDir, { recursive: true });
    if (snap) await win.webContents.executeJavaScript(`window.SNAP = ${JSON.stringify(snap)};`);
    const r = await win.webContents.executeJavaScript('window.run()', true);
    if (snap) {
      fs.writeFileSync(path.join(outDir, 'sheet.jpg'), Buffer.from(r.sheet, 'base64'));
      console.log('sheet written, total', r.total, 's');
      console.log(r.starts.map(([s, n]) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} ${n}`).join('\n'));
    } else {
      const out = path.join(outDir, 'WerkFab-Design-Manufacture.' + (r.type.includes('mp4') ? 'mp4' : 'webm'));
      fs.writeFileSync(out, Buffer.from(r.b64, 'base64'));
      console.log('written', out, r.type, r.total + ' s', (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', 'audio tracks', r.audio);
    }
  } catch (e) { console.log('ERROR', e.message); }
  app.quit();
});
