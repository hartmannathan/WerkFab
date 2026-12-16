// 2D adaptive, a chosen face with open edges: where no wall stands beside the outline of the face the cutter runs out
// over the edge and comes in from there; walls and higher parts keep their distance. Run: node tools/test-faceopen.mjs
import './lib/node-env.mjs';
const { partBodies, testProject } = await import('./lib/testpart.mjs');
const cam = await import('../js/cam.js');
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'FEHL ') + n + (x === '' ? '' : '  ' + x)); if (!c) process.exitCode = 1; };

const bodies = partBodies();
// a floor in the corner of the plate (100…120 × 60…80, z = 10)
const F = [[100, 60], [120, 60], [120, 80], [100, 80]];
const run = (faceOpen, extra = {}) => {
  const p = testProject();
  p.features.push({ id: 'skFace', type: 'sketch', name: 'Konturauswahl', plane: p.features.find(f => f.id === 'skPocket').plane, entities: [{ id: 'f0', type: 'poly', closed: true, pts: F }], camFaceOpen: faceOpen });
  p.cam.ops = [{ id: 'o1', name: 'fläche', setup: 'S1', enabled: true, type: 'adaptive', tool: 'T1', sketch: 'skFace', entities: ['f0'], stockToLeave: 0.3, stepdown: 6, stepover: 0.3, ...extra }];
  const g = cam.generateSetup(p, bodies, p.cam.setups[0], null, null), r = g.results.get('o1');
  const tool = (p.cam.tools || p.tools || []).find(t => t.id === 'T1') || g.tools?.find?.(t => t.id === 'T1');
  const T = g.T, pts = (r?.moves || []).filter(m => m.t !== 'r' && Number.isFinite(m.x)).map(m => (T?.toModel ? T.toModel([m.x, m.y, m.z]) : [m.x, m.y, m.z]));
  return { g, r, pts, tool };
};
const dLine = (q, L) => Math.min(...L.slice(1).map((b, i) => { const a = L[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(q[0] - a[0] - u * dx, q[1] - a[1] - u * dy); }));
const WALL = [[100, 80], [100, 60], [120, 60]];
const span = pts => ({ x0: Math.min(...pts.map(q => q[0])), x1: Math.max(...pts.map(q => q[0])), y0: Math.min(...pts.map(q => q[1])), y1: Math.max(...pts.map(q => q[1])) });

{
  // no open edge known: the cutter stays inside the outline, as before
  const { r, pts, tool } = run(undefined);
  const R = (tool?.dia || 0) / 2 + 0.3, s = pts.length ? span(pts) : null;
  ok('Ohne offene Kanten bleibt der Fräser im Umriss', !r?.error && s && s.x0 >= 100 + R - 0.02 && s.x1 <= 120 - R + 0.02 && s.y0 >= 60 + R - 0.02 && s.y1 <= 80 - R + 0.02, r?.error || JSON.stringify(s));
}
{
  // open to the right and to the back (the edges of the plate), walls to the left and to the front
  const fo = { f0: { lines: [[[120, 60], [120, 80], [100, 80]]], walls: [[[100, 80], [100, 60], [120, 60]]], keep: [] } };
  const { r, pts, tool, g } = run(fo);
  if (r?.error || !pts.length) ok('Offene Kanten erzeugen Bahnen', false, r?.error || 'keine Bewegungen');
  else {
    const R0 = tool.dia / 2, R = R0 + 0.3, s = span(pts), st = g.stock;
    ok('Offene Kanten erzeugen Bahnen', pts.length > 20, `${pts.length} Vorschubpunkte, Fräser Ø${tool.dia}`);
    ok('Über die offenen Kanten fährt der Fräser hinaus', s.x1 > 120 + R0 && s.y1 > 80 + R0, `x bis ${s.x1.toFixed(2)}, y bis ${s.y1.toFixed(2)}`);
    ok('… aber nicht weiter als bis neben das Rohteil', s.x1 <= st.maxX + R0 + 1.01 && s.y1 <= st.maxY + R0 + 1.01);
    const near = Math.min(...pts.map(q => dLine(q, WALL)));
    ok('Die Wände bleiben stehen (Radius + Aufmaß)', near >= R - 0.02 && near < R + 0.5, `kleinster Abstand ${near.toFixed(3)}, Grenze ${R.toFixed(3)}`);
    ok('Hinter den Wänden wird nichts geschnitten', pts.every(q => q[0] >= 100 - 0.01 && q[1] >= 60 - 0.01));
    const first = pts[0];
    ok('Der Fräser kommt von außerhalb des Rohteils', first[0] > st.maxX + R0 - 0.05 || first[1] > st.maxY + R0 - 0.05, `Start ${first.map(v => v.toFixed(2)).join(' / ')}, Rohteil bis ${st.maxX} / ${st.maxY}`);
    ok('Tiefe: die Höhe der Fläche', Math.abs(Math.min(...pts.map(q => q[2])) - 10) < 1e-6);
  }
}
{
  // something higher stands right beside an open edge (a block 121…130 × 60…80): it is not touched
  const K = [[121, 60], [130, 60], [130, 80], [121, 80]];
  const fo = { f0: { lines: [[[120, 60], [120, 80], [100, 80]]], walls: [[[100, 80], [100, 60], [120, 60]]], keep: [K] } };
  const { r, pts, tool } = run(fo);
  const R = (tool?.dia || 0) / 2 + 0.3, s = pts.length ? span(pts) : null;
  const dBox = q => Math.hypot(Math.max(121 - q[0], 0, q[0] - 130), Math.max(60 - q[1], 0, q[1] - 80));
  const near = pts.length ? Math.min(...pts.map(dBox)) : 0;
  ok('Höher stehende Teile neben der offenen Kante bleiben stehen', !r?.error && s && near >= R - 0.02 && s.y1 > 80 + 1, r?.error || `kleinster Abstand ${near.toFixed(3)}, Grenze ${R.toFixed(3)}`);
}
{
  // all round open (a face on top): the whole face is covered, the cutter comes from outside
  const fo = { f0: { lines: [[...F, F[0]]], walls: [], keep: [] } };
  const { r, pts, tool } = run(fo);
  const R0 = (tool?.dia || 0) / 2, s = pts.length ? span(pts) : null;
  ok('Rundum offen: die ganze Fläche wird überfahren', !r?.error && s && s.x0 < 100 && s.x1 > 120 && s.y0 < 60 && s.y1 > 80 && s.x0 >= -3 - R0 - 1.01, r?.error || JSON.stringify(s));
}
{
  // the 2D pocket takes the same selection: its rings run out over the open edges, the walls stay
  const fo = { f0: { lines: [[[120, 60], [120, 80], [100, 80]]], walls: [[[100, 80], [100, 60], [120, 60]]], keep: [] } };
  const { r, pts, tool } = run(fo, { type: 'pocket', stepover: 0.5 });
  const R0 = (tool?.dia || 0) / 2, R = R0 + 0.3, s = pts.length ? span(pts) : null;
  const near = pts.length ? Math.min(...pts.map(q => dLine(q, WALL))) : 0;
  ok('2D-Tasche: über die offenen Kanten hinaus', !r?.error && s && s.x1 > 120 + R0 && s.y1 > 80 + R0, r?.error || JSON.stringify(s));
  ok('2D-Tasche: die Wände bleiben stehen', !r?.error && near >= R - 0.02 && near < R + 0.5 && pts.every(q => q[0] >= 100 - 0.01 && q[1] >= 60 - 0.01), r?.error || `kleinster Abstand ${near.toFixed(3)}, Grenze ${R.toFixed(3)}`);
  const plain = run(undefined, { type: 'pocket', stepover: 0.5 }), sp = plain.pts.length ? span(plain.pts) : null;
  ok('2D-Tasche ohne offene Kanten: unverändert im Umriss', !plain.r?.error && sp && sp.x1 <= 120 - R + 0.02 && sp.y1 <= 80 - R + 0.02, plain.r?.error || JSON.stringify(sp));
}
{
  // a narrow face (4 mm, narrower than the cutter) at the edge of the plate, a wall on its inner side and nothing
  // known behind that wall (a bore, a lower floor): the cutter runs out over the open edge only and never gets
  // behind the wall
  const N = [[100, 76], [120, 76], [120, 80], [100, 80]];
  const p = testProject();
  p.features.push({ id: 'skFace', type: 'sketch', name: 'Konturauswahl', plane: p.features.find(f => f.id === 'skPocket').plane, entities: [{ id: 'f0', type: 'poly', closed: true, pts: N }], camFaceOpen: { f0: { lines: [[[120, 80], [100, 80]]], walls: [[[100, 80], [100, 76], [120, 76], [120, 80]]], keep: [] } } });
  for (const type of ['adaptive', 'pocket']) {
    p.cam.ops = [{ id: 'o1', name: 'schmal', setup: 'S1', enabled: true, type, tool: 'T1', sketch: 'skFace', entities: ['f0'], stockToLeave: 0.3, stepdown: 6, stepover: 0.3 }];
    const g = cam.generateSetup(p, bodies, p.cam.setups[0], null, null), r = g.results.get('o1');
    const pts = (r?.moves || []).filter(m => m.t === 'f' && Number.isFinite(m.x) && m.z < 16.9);
    const yMin = pts.length ? Math.min(...pts.map(m => m.y)) : 0;
    ok(`Schmale Fläche (${type}): nichts hinter der Wand`, !r?.error && pts.length > 3 && yMin >= 76 + 3.3 - 0.02, r?.error || `${pts.length} Punkte, y ab ${yMin.toFixed(2)}`);
  }
}
