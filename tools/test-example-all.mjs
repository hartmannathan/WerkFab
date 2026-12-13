// The whole test part (Datei → Beispiel: Gesamttestteil) must hold everything the app can do: every modelling step,
// every sketch element and constraint, every joint and motion link, every mesh step, every CAM operation. A new
// feature type or operation that is not in the part fails here. Run: node tools/test-example-all.mjs
import './lib/node-env.mjs';
import { readFileSync } from 'node:fs';
const THREE = await import('three');
const { exampleAll, exampleAllAssets, exampleTurning } = await import('../js/example.js');
const { FEATURE_TYPES } = await import('../js/model.js');
const cam = await import('../js/cam.js');
const { CONSTRAINTS, DIM_KINDS } = await import('../js/solver.js');
const { JOINT_TYPES, LINK_KINDS } = await import('../js/assembly.js');
const { GEAR_KINDS } = await import('../js/gears.js');
const { TEXTURES } = await import('../js/textures.js');
const { encodeMesh, decodeMesh } = await import('../js/mesh.js');

const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'FEHL ') + n + (x === '' ? '' : '  ' + x)); if (!c) process.exitCode = 1; };
const missing = (all, used) => Object.keys(all).filter(k => !used.has(k));
const cover = (name, all, used) => { const m = missing(all, used); ok(`${name}: alle ${Object.keys(all).length} im Gesamttestteil`, !m.length, m.length ? 'fehlt: ' + m.join(', ') : ''); };

const blobs = new Map();
const p = await exampleAllAssets(exampleAll(), async t => { const k = 'b' + blobs.size; blobs.set(k, t); return k; }, encodeMesh);
const F = p.features, ops = p.cam.ops, sketches = F.filter(f => f.type === 'sketch');

cover('Konstruktionsschritte', FEATURE_TYPES, new Set(F.map(f => f.type)));
cover('Operationen der Fertigung', cam.OP_TYPES, new Set(ops.map(o => o.type)));
cover('Abhängigkeiten der Skizze', CONSTRAINTS, new Set(sketches.flatMap(s => (s.constraints || []).map(c => c.type))));
cover('Bemaßungsarten', DIM_KINDS, new Set(sketches.flatMap(s => (s.constraints || []).filter(c => c.type === 'dim').map(c => c.kind))));
cover('Gelenke', JOINT_TYPES, new Set(p.assembly.joints.map(j => j.type)));
cover('Bewegungsverknüpfungen', LINK_KINDS, new Set(p.assembly.joints.map(j => j.link?.kind).filter(Boolean)));
cover('Zahnräder', GEAR_KINDS, new Set(F.filter(f => f.type === 'gear').map(f => f.kind)));
cover('Texturen', TEXTURES, new Set(Object.values(p.bodyMeta).map(m => m.tex?.kind).filter(Boolean)));
{
  // the mesh steps and the sketch elements are listed in the app itself
  const src = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  const blk = src.slice(src.indexOf('const MESH_OPS = {'), src.indexOf('};', src.indexOf('const MESH_OPS = {')));
  const kinds = Object.fromEntries([...blk.matchAll(/(\w+): '/g)].map(m => [m[1], 1]));
  ok('Liste der Netzschritte gelesen', Object.keys(kinds).length >= 17, Object.keys(kinds).length);
  cover('Netzschritte', kinds, new Set(F.filter(f => f.type === 'meshop').map(f => f.kind)));
  const ent = Object.fromEntries(['poly', 'rect', 'circle', 'slot', 'ellipse', 'ngon', 'text', 'point'].map(k => [k, 1]));
  cover('Skizzenelemente', ent, new Set(sketches.flatMap(s => s.entities.map(e => e.type))));
  ok('Skizze: Linie, Bogen und geschlossener Linienzug', sketches.some(s => s.entities.some(e => e.curve === 'arc')) && sketches.some(s => s.entities.some(e => e.type === 'poly' && e.closed)));
  const five = ops.filter(o => o.toolAxis);
  ok('Mehrachsen: geneigtes Werkzeug und Wälzfräsen (einfach und mehrfach)', five.some(o => o.toolAxis === 'normal') && five.some(o => o.toolAxis === 'swarf' && !o.swarfMulti) && five.some(o => o.swarfMulti), `${five.length} Operationen`);
  ok('4. Achse: Spirale, Linien und Ringe', ['helix', 'line', 'rings'].every(k => ops.some(o => o.type === 'rotary' && o.pattern === k)));
}

// ---- the project is sound: ids are unique, every reference leads somewhere ----
{
  const ids = F.map(f => f.id), dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok('Schritte: keine Kennung doppelt', !dup.length, dup.join(', '));
  const opIds = ops.map(o => o.id), dupO = opIds.filter((id, i) => opIds.indexOf(id) !== i);
  ok('Operationen: keine Kennung doppelt', !dupO.length, dupO.join(', '));
  const fid = new Set(ids), bad = [];
  for (const f of F) for (const k of ['sketch', 'target', 'tool', 'pathSketch', 'body', 'other', 'base2']) if (typeof f[k] === 'string' && f[k] && !fid.has(f[k]) && !['XY', 'XZ', 'YZ'].includes(f[k])) bad.push(`${f.id}.${k} → ${f[k]}`);
  ok('Schritte: jeder Verweis auf einen anderen Schritt stimmt', !bad.length, bad.slice(0, 6).join(', '));
  const tools = new Set(p.cam.tools.map(t => t.id)), setups = new Set(p.cam.setups.map(s => s.id));
  const badO = ops.filter(o => (o.type !== 'manual' && !tools.has(o.tool)) || !setups.has(o.setup) || (o.sketch && !fid.has(o.sketch))).map(o => o.id);
  ok('Operationen: Werkzeug, Setup und Skizze vorhanden', !badO.length, badO.join(', '));
  const numbers = p.cam.tools.map(t => t.number);
  ok('Werkzeuge: keine Nummer doppelt', new Set(numbers).size === numbers.length, numbers.join(' '));
  ok('Setups: Fräsen, 5 Achsen, Drehen, 4. Achse – jedes mit Operationen', p.cam.setups.length === 4 && p.cam.setups.every(s => ops.some(o => o.setup === s.id)) && p.cam.setups.some(s => s.kind === 'turn'), p.cam.setups.map(s => `${s.name}: ${ops.filter(o => o.setup === s.id).length}`).join(', '));
  const bodies = new Set(ids);
  const badJ = p.assembly.joints.filter(j => !bodies.has(j.child) || (j.parent && !bodies.has(j.parent)) || (j.link && !p.assembly.joints.some(q => q.id === j.link.from))).map(j => j.id);
  ok('Gelenke: Körper und treibendes Gelenk vorhanden', !badJ.length, badJ.join(', '));
  const sb = p.cam.setups.flatMap(s => s.bodies || []).filter(b => !bodies.has(b));
  ok('Setups: gewählte Körper vorhanden', !sb.length, sb.join(', '));
  const files = F.filter(f => f.blob);
  ok('Gespeicherte Dateien: Netze, Bild und STEP vorhanden', files.length >= 9 && files.every(f => blobs.has(f.blob)), `${files.length} Verweise, ${blobs.size} Dateien`);
  const meshes = F.filter(f => f.type === 'meshimport').map(f => decodeMesh(blobs.get(f.blob)));
  ok('Netze: lesbar, je 12 Dreiecke', meshes.length >= 7 && meshes.every(m => m.idx.length === 36 && m.pos.length === 24), meshes.length);
  ok('STEP-Datei im Import', /^ISO-10303-21;/.test(blobs.get(F.find(f => f.type === 'import').blob)));
  ok('Anmerkungen, Kommentar, Konfigurationen, Ansicht, Zeichnung', p.pmi.length >= 2 && p.comments.length >= 1 && p.configs.length >= 2 && p.views.length >= 1 && !!p.drawing);
  ok('Konfigurationen nennen nur vorhandene Parameter', p.configs.every(c => Object.keys(c.values).every(k => p.params.some(q => q.name === k))));
}

// ---- turning: the shaft hangs under the plate (Z shifted); every lathe operation has a path ----
{
  p.machines = []; p.posts = [];
  const dz = F.find(f => f.id === 'D_sk1').plane.o[2];
  const prof = exampleTurning().features[0].entities[0].pts.map(([r, z]) => new THREE.Vector2(r, z));
  prof.push(prof[0].clone());
  const geo = new THREE.LatheGeometry(prof, 256);
  geo.rotateX(Math.PI / 2); geo.translate(0, 0, dz);
  const st = p.cam.setups.find(s => s.kind === 'turn');
  const g = cam.generateSetup(p, [{ id: 'D_rv1', geometry: geo.toNonIndexed() }, { id: 'fremd', geometry: new THREE.BoxGeometry(400, 400, 20).toNonIndexed() }], st, null, null);
  const mine = ops.filter(o => o.setup === st.id), failed = mine.filter(o => { const r = g.results.get(o.id); return !r || r.error || !(r.moves?.length > 0); });
  ok(`Drehen: alle ${mine.length} Operationen erzeugen eine Bahn`, mine.length >= 18 && !failed.length, failed.map(o => `${o.name}: ${g.results.get(o.id)?.error || 'keine Bahn'}`).join(' | '));
  ok('Drehen: Welle um Z verschoben, die Platte darüber zählt nicht zum Setup', dz < -50 && Math.abs(g.stock.modelTop - (70 + dz)) < 1e-3, `Oberkante ${g.stock.modelTop}`);
}
