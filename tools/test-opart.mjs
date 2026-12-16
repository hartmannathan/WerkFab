// Pictures of the operations in the hints (js/opart.js). Run: node tools/test-opart.mjs
import './lib/node-env.mjs';
const { opArt, OP_ART_KEYS } = await import('../js/opart.js');
const { OP_TYPES } = await import('../js/cam.js');
const ok = (n, c, x = '') => { console.log((c ? 'OK   ' : 'FEHL ') + n + (x === '' ? '' : '  ' + x)); if (!c) process.exitCode = 1; };

const none = Object.keys(OP_TYPES).filter(k => k !== 'manual' && !opArt(k));
ok('Jede Operation hat ein Bild (außer Manuelle NC)', none.length === 0 && opArt('manual') === '', none.join(' '));
const bad = OP_ART_KEYS.filter(k => { const s = opArt(k); return !s.startsWith('<svg') || !s.endsWith('</svg>') || /NaN|undefined|Infinity/.test(s) || s.length > 40000; });
ok('Bilder sind gültiges SVG ohne fehlerhafte Zahlen und bleiben klein', bad.length === 0, bad.join(' '));
// everything drawn stays in the picture (0…220 × 0…130, a little room for the tool holder at the top)
const out = OP_ART_KEYS.filter(k => [...opArt(k).matchAll(/class="oa-(?:path|part|cut)[^"]*" d="([^"]+)"/g)].some(m => { const v = m[1].match(/-?\d+(\.\d+)?/g).map(Number); return v.some(q => q < -2 || q > 222); }));
ok('Bahnen und Teil liegen im Bild', out.length === 0, out.join(' '));
ok('5 Achsen: gleiche Bahnen, das Werkzeug steht schräg', opArt('parallel3d+5').includes('rotate(24)') && opArt('parallel3d').includes('rotate(0)') && opArt('parallel3d+5').length === opArt('parallel3d').length + 1);
ok('Unbekannte Art: kein Bild', opArt('gibtsnicht') === '' && opArt('') === '' && opArt(undefined) === '');
ok('Bilder unterscheiden sich', new Set(OP_ART_KEYS.filter(k => !['rough3d', 'twrap'].includes(k)).map(opArt)).size === OP_ART_KEYS.length - 2);

// settings of an operation: explanation and two pictures
{
  const { paramTip, paramArt, PARAM_TIP_KEYS } = await import('../js/opart.js');
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  ok('Einstellungen mit Erklärung: jede hat einen Text', PARAM_TIP_KEYS.length >= 110 && PARAM_TIP_KEYS.every(k => paramTip(k).length > 12));
  // labels built from a template in main.js (Profil 1, X-Bezug …) or taken from the joint table in assembly.js
  const asm = readFileSync(new URL('../js/assembly.js', import.meta.url), 'utf8');
  const built = [[/^(Profil|Kurve) [12]$/, /row\(`(Profil|Kurve) \$\{i \+ 1\}`/], [/^[XYZ]-Bezug$/, /-Bezug`/], [/^[XYZ]-Achse umkehren$/, /-Achse umkehren`/]];
  const gone = PARAM_TIP_KEYS.filter(k => { const l = k.split('|').pop(); return !main.includes(`'${l}'`) && !(k.startsWith('joint|') && asm.includes(`'${l}'`)) && !built.some(([re, src]) => re.test(l) && src.test(main)); });
  ok('… und steht so als Beschriftung im Dialog', gone.length === 0, gone.join(' | '));
  const pics = PARAM_TIP_KEYS.filter(k => paramArt(k));
  const badP = pics.filter(k => { const s = paramArt(k); return (s.match(/<svg/g) || []).length !== 2 || (s.match(/<figcaption>[^<]+<\/figcaption>/g) || []).length !== 2 || /NaN|undefined|Infinity/.test(s) || s.length > 30000; });
  ok('Bilder: zwei gültige Bilder mit Unterschrift je Einstellung', pics.length >= 14 && badP.length === 0, badP.join(' | '));
  const same = pics.filter(k => { const m = paramArt(k).split('</figure>'); return m[0].replace(/<figcaption>.*/, '') === m[1].replace(/<figcaption>.*/, ''); });
  ok('… die beiden Bilder unterscheiden sich', same.length === 0, same.join(' | '));
  const { paramKey } = await import('../js/opart.js');
  ok('Schlüssel: in der Operation die Beschriftung, im Feature „Art|Beschriftung“', paramKey('Bahnabstand') === 'Bahnabstand' && paramKey('Bahnabstand', 'extrude') === '' && paramKey('Abstand', 'extrude') === 'extrude|Abstand' && paramKey('Abstand', 'chamfer') === 'chamfer|Abstand' && paramKey('Abstand') === '' && paramKey('extrude|Abstand') === '');
  ok('Unterschriften werden übersetzt, unbekannte Einstellung: nichts', paramArt('Bahnwinkel', s => 'X' + s).includes('<figcaption>X0°') && paramArt('gibtsnicht') === '' && paramTip('gibtsnicht') === '' && paramArt('Durchgänge wiederholen') === '');
  const { SKETCH_ART } = await import('../js/opart.js');
  const missing = Object.entries(SKETCH_ART).filter(([, k]) => !opArt(k)).map(([l]) => l);
  ok('Skizzenwerkzeuge: jedes hat sein Bild', Object.keys(SKETCH_ART).length >= 39 && missing.length === 0, missing.join(' | '));
  const cons = ['horizontal', 'vertical', 'coincident', 'tangent', 'equal', 'parallel', 'perpendicular', 'fix', 'midpoint', 'concentric', 'collinear', 'symmetric'].filter(t => !opArt('sk_c_' + t));
  ok('Abhängigkeiten und Bemaßung: jede hat ihr Bild', cons.length === 0 && !!opArt('sk_dim'), cons.join(' | '));
  ok('Gemeinsame Felder: ein Feature ohne eigene Erklärung nimmt die gemeinsame, Operation und Setup nicht', paramKey('X', 'box') === 'any|X' && paramKey('Abstand', 'extrude') === 'extrude|Abstand' && paramKey('X', 'setup') === '' && paramKey('X') === '' && paramKey('Skizze', 'sweep') === 'any|Skizze');
}
