// Small pictures of what an operation does, shown in the hints at the toolbar (js/tips.js).
// They are drawn here as SVG: the part, the path of the tool and the tool. Colours come from css (classes oa-…).
const f = v => +v.toFixed(1);
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0));
const pl = (pts, cls = 'oa-path', close = false) => `<path class="${cls}" d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}${close ? 'Z' : ''}"/>`;
const raw = (d, cls = 'oa-path') => `<path class="${cls}" d="${d}"/>`;
const rr = (x, y, w, h, r, cls) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const circ = (x, y, r, cls) => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
const TAU = Math.PI * 2;

// ---- seen from above: a plate ----
const plate = () => rr(24, 16, 172, 98, 6, 'oa-part');
const zig = (x0, y0, x1, y1, n) => range(n, (i, t) => { const y = y0 + (y1 - y0) * t; return i % 2 ? [[x1, y], [x0, y]] : [[x0, y], [x1, y]]; }).flat();
const spiral = (cx, cy, r0, r1, turns, n = 140) => range(n, (i, t) => { const a = TAU * turns * t, r = r0 + (r1 - r0) * t; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
// loops of the cutter along a line (the cutter rolls into the material)
const curl = (pts, R, per, n = 220) => {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[len.length - 1];
  return range(n, (i, t) => {
    const s = t * L;
    let k = 1;
    while (k < pts.length - 1 && len[k] < s) k++;
    const u = (s - len[k - 1]) / (len[k] - len[k - 1] || 1), a = (s / per) * TAU;
    return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u + R * Math.cos(a), pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u + R * Math.sin(a)];
  });
};
const top = (x, y, r = 8) => circ(x, y, r, 'oa-tool');

// ---- seen from the side: a cutter, a drill ----
const mill = (x, y, w = 10, h = 30, tilt = 0, ball = false) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${tilt})"><rect class="oa-holder" x="${-w / 2 - 3}" y="${-h - 12}" width="${w + 6}" height="13"/>`
  + (ball ? `<path class="oa-tool" d="M${-w / 2} ${-h}V${-w / 2}A${w / 2} ${w / 2} 0 0 0 ${w / 2} ${-w / 2}V${-h}Z"/>` : `<rect class="oa-tool" x="${-w / 2}" y="${-h}" width="${w}" height="${h}"/>`) + '</g>';
const drill = (x, y, w = 10, h = 30) => `<rect class="oa-holder" x="${x - w / 2 - 3}" y="${y - h - 12}" width="${w + 6}" height="13"/><path class="oa-tool" d="M${x - w / 2} ${y - h}V${y - w / 2}L${x} ${y}L${x + w / 2} ${y - w / 2}V${y - h}Z"/>`;
const block = () => rr(36, 58, 148, 56, 0, 'oa-part');

// ---- a freeform part, seen from above at an angle: a bump on a plate ----
const ZT = 0.62, ZK = 2.6;
const zf = (x, y) => ZT * Math.exp(-ZK * (x * x + y * y));
const pr = (x, y, z = zf(x, y)) => [110 + 56 * x - 32 * y, 76 + 16 * x + 22 * y - 50 * z];
const curve = (fn, n = 40) => range(n, (i, t) => { const [x, y] = fn(t); return pr(x, y); });
const sq = a => 1 / Math.pow(Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4, 0.25); // a square with round corners, as a radius
const ring = (r, n = 60) => pl(curve(t => [r * Math.cos(TAU * t), r * Math.sin(TAU * t)], n), 'oa-path', true);
const loopSq = (a, n = 80) => pl(curve(t => [a * sq(TAU * t) * Math.cos(TAU * t), a * sq(TAU * t) * Math.sin(TAU * t)], n), 'oa-path', true);
const base3 = () => {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => pr(x, y, 0)), d = p => [p[0], p[1] + 11];
  return pl([c[3], c[2], d(c[2]), d(c[3])], 'oa-side', true) + pl([c[2], c[1], d(c[1]), d(c[2])], 'oa-side2', true) + pl(c, 'oa-part', true)
    + pl(curve(t => [0.86 * Math.cos(TAU * t), 0.86 * Math.sin(TAU * t)], 60), 'oa-faint', true);
};
const tool3 = (x, y, tilt = 0) => { const p = pr(x, y); return mill(p[0], p[1], 8, 26, tilt, true); };
const zRadius = z => Math.sqrt(-Math.log(z / ZT) / ZK);
// lines y = c over the flat part only (outside the foot of the bump)
const flatLines = (n = 9, R = 0.84) => range(n, (i, t) => {
  const y = -0.9 + 1.8 * t, w = Math.abs(y) < R ? Math.sqrt(R * R - y * y) : 0;
  return w ? pl(curve(s => [-0.9 + (0.9 - w) * s, y], 8)) + pl(curve(s => [w + (0.9 - w) * s, y], 8)) : pl(curve(s => [-0.9 + 1.8 * s, y], 12));
}).join('');
const waterlines = () => [0.1, 0.19, 0.28, 0.37, 0.46, 0.55].map(z => ring(zRadius(z))).join('');
const SURF = {
  parallel3d: () => range(9, (i, t) => pl(curve(s => [-0.9 + 1.8 * s, -0.9 + 1.8 * t]))).join(''),
  flow3d: () => range(9, (i, t) => pl(curve(s => [-0.9 + 1.8 * t, -0.9 + 1.8 * s]))).join(''),
  scallop3d: () => [0.9, 0.68, 0.46, 0.24].map(a => loopSq(a)).join(''),
  spiral3d: () => pl(curve(s => [0.9 * s * Math.cos(TAU * 5 * s), 0.9 * s * Math.sin(TAU * 5 * s)], 200)),
  radial3d: () => range(12, i => pl(curve(s => [(0.08 + 0.82 * s) * Math.cos(TAU * i / 12), (0.08 + 0.82 * s) * Math.sin(TAU * i / 12)], 20))).join(''),
  contour3d: waterlines,
  steep3d: () => waterlines() + flatLines(),
  flat3d: () => flatLines(),
  horizontal3d: () => [0, 0.5, 1].map(u => pl(curve(t => { const a = TAU * t, r = 0.84 * (1 - u) + 0.92 * sq(a) * u; return [r * Math.cos(a), r * Math.sin(a)]; }, 80), 'oa-path', true)).join(''),
  ramp3d: () => pl(curve(s => { const r = 0.2 + 0.62 * s; return [r * Math.cos(TAU * 8 * s), r * Math.sin(TAU * 8 * s)]; }, 260)),
  pencil3d: () => pl(curve(t => [0.8 * Math.cos(TAU * t), 0.8 * Math.sin(TAU * t)], 60), 'oa-path oa-thick', true),
  corner3d: () => [0.7, 0.78, 0.86].map(r => ring(r)).join(''),
  morphspiral3d: () => pl(curve(s => { const a = TAU * 5 * s, r = 0.78 * s * (1 - s + s * sq(a)); return [r * Math.cos(a), r * Math.sin(a)]; }, 220)),
  project3d: () => pl(curve(t => { const a = TAU * t, r = 0.5 + 0.2 * Math.cos(5 * a); return [r * Math.cos(a), r * Math.sin(a)]; }, 120), 'oa-path oa-thick', true),
  blend3d: () => range(7, (i, u) => pl(curve(s => [-0.9 + 1.8 * s, (-0.8 + 0.4 * Math.sin(Math.PI * s)) * (1 - u) + 0.85 * u]), i === 0 || i === 6 ? 'oa-guide' : 'oa-path')).join(''),
  guidemorph3d: () => range(5, (i, u) => pl(curve(t => { const a = TAU * t, r = 0.25 * (1 - u) + 0.9 * sq(a) * u; return [r * Math.cos(a), r * Math.sin(a)]; }, 80), i === 0 || i === 4 ? 'oa-guide' : 'oa-path', true)).join(''),
  morph3d: () => range(7, (i, u) => pl(curve(s => [-0.9 * (1 - u) + (0.9 - 0.45 * Math.sin(Math.PI * s)) * u, -0.9 + 1.8 * s]), i === 0 || i === 6 ? 'oa-guide' : 'oa-path')).join(''),
  geodesic3d: () => {
    // rings at the same distance from each other, measured on the surface
    const rs = [];
    let d = 0, next = 0.1;
    for (let r = 0.02; r < 0.9; r += 0.004) { const dz = -2 * ZK * r * zf(r, 0); d += 0.004 * Math.hypot(1, dz); if (d >= next) { rs.push(r); next += 0.17; } }
    return rs.map(r => ring(r)).join('');
  },
  deburr3d: () => pl([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => pr(x, y, 0)), 'oa-path oa-thick', true),
};
const SURF_TOOL = { deburr3d: [1, 0.2], flat3d: [-0.9, -0.9], horizontal3d: [-0.6, 0.6], pencil3d: [0.8, 0], corner3d: [0.78, 0], steep3d: [0.3, 0.35], contour3d: [0.3, 0.35] };

// ---- a cut through stock and part: roughing in levels ----
const SEC_PART = 'M24 112V92H60C80 92 84 50 110 50S140 92 160 92H196V112Z';
const section = inner => rr(24, 18, 172, 94, 0, 'oa-stock') + raw(SEC_PART, 'oa-part')
  + `<clipPath id="oa-clip"><path d="M24 18H196V90H160C140 90 136 48 110 48C84 48 80 90 60 90H24Z"/></clipPath><g clip-path="url(#oa-clip)">${inner}</g>`;
const LEVELS = [32, 46, 60, 74, 88];

// ---- turning: the part in the chuck, seen from the side; and seen from the front ----
const T_TOP = [[32, 38], [95, 38], [95, 46], [150, 46], [160, 54], [190, 54]];
const turned = (hole = '') => rr(10, 26, 22, 78, 2, 'oa-holder') + pl([...T_TOP, ...T_TOP.slice().reverse().map(([x, y]) => [x, 130 - y])], 'oa-part', true) + hole + raw('M4 65H216', 'oa-axis');
const insert = (x, y) => rr(x - 5, y - 44, 10, 22, 0, 'oa-holder') + pl([[x, y], [x + 7, y - 12], [x, y - 24], [x - 7, y - 12]], 'oa-tool', true);
const blade = (x, y) => rr(x - 7, y - 50, 14, 16, 0, 'oa-holder') + rr(x - 3, y - 36, 6, 36, 0, 'oa-tool');
const front = () => circ(110, 65, 48, 'oa-part') + raw('M104 65H116M110 59V71', 'oa-axis');
const cyl = (stock = false) => rr(14, 26, 24, 78, 2, 'oa-holder') + (stock ? rr(38, 26, 146, 78, 0, 'oa-stock') : '') + rr(38, 35, 140, 60, 0, 'oa-part') + `<ellipse class="oa-side2" cx="178" cy="65" rx="8" ry="30"/>`;
const helix = (n, y0 = 35, y1 = 95) => range(n, i => raw(`M${f(42 + i * 132 / n)} ${y1}L${f(42 + (i + 1) * 132 / n)} ${y0}`)).join('');

const ART = {
  face: () => plate() + pl(zig(10, 26, 210, 104, 6)) + top(10, 26, 11),
  contour: () => plate() + rr(15, 7, 190, 116, 14, 'oa-path') + top(15, 65, 8),
  pocket: () => plate() + rr(58, 34, 104, 62, 8, 'oa-cut') + [0, 9, 18].map(d => rr(66 + d, 42 + d, 88 - 2 * d, 46 - 2 * d, 4, 'oa-path')).join('') + top(66, 65, 6),
  adaptive: () => plate() + rr(58, 34, 104, 62, 8, 'oa-cut') + pl(curl([[72, 49], [148, 49], [148, 65], [72, 65], [72, 81], [148, 81]], 7, 11)) + top(148, 81, 6),
  chamfer: () => plate() + rr(24, 16, 172, 98, 6, 'oa-band') + top(24, 65, 7),
  slot: () => plate() + rr(58, 54, 104, 22, 11, 'oa-cut') + raw('M69 65H151') + top(69, 65, 9),
  circular: () => plate() + circ(110, 65, 36, 'oa-cut') + pl(spiral(110, 65, 4, 27, 4)) + top(137, 65, 7),
  trace: () => plate() + raw('M48 88C80 14 108 116 138 52S176 38 178 74', 'oa-path oa-thick') + top(48, 88, 4),
  vcarve: () => plate() + pl([[70, 34], [89, 34], [110, 80], [131, 34], [150, 34], [119, 98], [101, 98]], 'oa-cut', true) + pl([[79, 36], [110, 95], [141, 36]]) + top(79, 36, 5),
  drill: () => block() + [70, 110, 150].map(x => raw(`M${x - 6} 58V96L${x} 101L${x + 6} 96V58Z`, 'oa-hole')).join('') + raw('M70 58V44H110V58M110 44H150V58', 'oa-rapid') + drill(110, 82, 10, 34),
  bore: () => block() + rr(88, 58, 44, 44, 0, 'oa-hole') + pl(range(40, (i, t) => [110 + 12 * Math.cos(TAU * 4 * t), 62 + 36 * t])) + mill(98 + 12, 100, 16, 50),
  thread: () => block() + rr(92, 58, 36, 46, 0, 'oa-hole') + pl(range(21, i => [92 + (i % 2 ? 4 : 0), 58 + i * 2.3])) + pl(range(21, i => [128 - (i % 2 ? 4 : 0), 58 + i * 2.3])) + mill(116, 98, 12, 48),
  probe: () => block() + raw('M110 20V50', 'oa-rapid') + raw('M110 8V46', 'oa-stylus') + circ(110, 52, 6, 'oa-tool') + raw('M12 86H22', 'oa-rapid') + raw('M4 86H22', 'oa-stylus') + circ(29, 86, 6, 'oa-tool'),
  adaptive3d: () => section(LEVELS.map((y, i) => pl(curl(i % 2 ? [[196, y], [24, y]] : [[24, y], [196, y]], 5, 9, 260))).join('')) + mill(40, 32, 10, 22),
  pocket3d: () => section(LEVELS.map(y => raw(`M24 ${y}H196`)).join('')) + mill(40, 32, 10, 22),
  rough3d: () => section(LEVELS.map(y => raw(`M24 ${y}H196`)).join('')) + mill(40, 32, 10, 22),
  plunge3d: () => section(range(12, i => raw(`M${32 + i * 14} 12V112`)).join('')) + drill(32, 60, 10, 30),
  rotaryRough: () => cyl(true) + helix(9, 26, 104) + mill(110, 26, 10, 18),
  rotary: () => cyl() + helix(12) + mill(110, 35, 8, 22, 0, true),
  rotaryWrap: () => cyl() + raw('M56 80C76 30 96 100 116 58S150 44 158 70', 'oa-path oa-thick') + mill(116, 35, 6, 22),
  tface: () => turned() + raw('M192 22V65') + insert(192, 46),
  trough: () => rr(32, 30, 164, 70, 0, 'oa-stock') + turned() + raw('M196 34H36M196 42H98M196 50H156') + insert(150, 34),
  tfinish: () => turned() + pl(T_TOP.map(([x, y]) => [x + 2, y - 3]).slice(1), 'oa-path oa-thick') + insert(125, 43),
  tgroove: () => turned(rr(118, 46, 12, 11, 0, 'oa-hole') + rr(118, 73, 12, 11, 0, 'oa-hole')) + raw('M124 20V56', 'oa-rapid') + blade(124, 57),
  tthread: () => turned() + pl(range(23, i => [98 + i * 2.3, i % 2 ? 46 : 42])) + pl(range(23, i => [98 + i * 2.3, i % 2 ? 84 : 88])) + insert(124, 42),
  tpart: () => turned() + raw('M44 14V65', 'oa-rapid') + blade(44, 64),
  tdrill: () => turned(rr(150, 60, 40, 10, 0, 'oa-hole')) + raw('M150 65L156 60H214V70H156Z', 'oa-tool'),
  tbore: () => turned(rr(128, 55, 62, 20, 0, 'oa-hole')) + raw('M190 56H130') + rr(140, 61, 76, 7, 0, 'oa-holder') + raw('M134 56L146 61H134Z', 'oa-tool'),
  tlive: () => front() + range(4, i => circ(110 + 29 * Math.cos(TAU * i / 4 + 0.6), 65 + 29 * Math.sin(TAU * i / 4 + 0.6), 6, 'oa-hole')).join('') + circ(110 + 29 * Math.cos(0.6), 65 + 29 * Math.sin(0.6), 6, 'oa-tool'),
  tslot: () => front() + rr(84, 57, 52, 16, 8, 'oa-cut') + raw('M92 65H128') + top(92, 65, 6),
  tflat: () => circ(110, 65, 48, 'oa-cut') + raw('M144 31.1V98.9A48 48 0 0 1 76 98.9V31.1A48 48 0 0 1 144 31.1Z', 'oa-part') + raw('M148 22V108M72 22V108') + top(148, 22, 5),
  tcontour: () => front() + pl(range(6, i => [110 + 34 * Math.cos(TAU * i / 6), 65 + 34 * Math.sin(TAU * i / 6)]), 'oa-path', true) + top(144, 65, 6),
  tpocket: () => front() + rr(86, 45, 48, 40, 6, 'oa-cut') + rr(93, 52, 34, 26, 3, 'oa-path') + rr(101, 60, 18, 10, 2, 'oa-path') + top(93, 65, 5),
  twrap: () => cyl() + raw('M56 80C76 30 96 100 116 58S150 44 158 70', 'oa-path oa-thick') + mill(116, 35, 6, 22),
  twpocket: () => cyl() + rr(74, 48, 68, 34, 6, 'oa-cut') + rr(81, 55, 54, 20, 3, 'oa-path') + mill(81, 35, 6, 22),
};

// ---- the tools of the sketch: what is drawn (thick), the points that are clicked, what was there before (dashed) ----
const TK = 'oa-path oa-thick';
const pt = (x, y) => circ(x, y, 3.5, 'oa-tool');
const arrow = (x0, y0, x1, y1, cls = 'oa-guide') => { const a = Math.atan2(y1 - y0, x1 - x0), w = (d, s) => f(x1 - 9 * Math.cos(a + s * 0.45)) + ' ' + f(y1 - 9 * Math.sin(a + s * 0.45)); return raw('M' + x0 + ' ' + y0 + 'L' + x1 + ' ' + y1 + 'M' + w(0, 1) + 'L' + x1 + ' ' + y1 + 'L' + w(0, -1), cls); };
const slotP = (x0, x1, y = 65, r = 20) => raw('M' + x0 + ' ' + (y - r) + 'H' + x1 + 'A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + (y + r) + 'H' + x0 + 'A' + r + ' ' + r + ' 0 0 1 ' + x0 + ' ' + (y - r) + 'Z', TK);
const ringP = (x, y, r, cls = TK) => raw('M' + (x - r) + ' ' + y + 'A' + r + ' ' + r + ' 0 1 0 ' + (x + r) + ' ' + y + 'A' + r + ' ' + r + ' 0 1 0 ' + (x - r) + ' ' + y + 'Z', cls);
const boxR = (x, y, w, h, cls = TK) => raw('M' + x + ' ' + y + 'H' + (x + w) + 'V' + (y + h) + 'H' + x + 'Z', cls);
const SKT = {
  sk_line: () => raw('M40 100L110 40L180 80', TK) + pt(40, 100) + pt(110, 40) + pt(180, 80),
  sk_rect: () => boxR(50, 30, 120, 70) + pt(50, 30) + pt(170, 100),
  sk_circle: () => ringP(110, 65, 42) + raw('M110 65H152', 'oa-guide') + pt(110, 65) + pt(152, 65),
  sk_arc: () => raw('M40 95A80 80 0 0 1 180 95', TK) + pt(40, 95) + pt(180, 95) + pt(110, 53.7),
  sk_ngon: () => pl(range(6, i => [110 + 44 * Math.cos(TAU * i / 6), 65 + 44 * Math.sin(TAU * i / 6)]), TK, true) + raw('M110 65H154', 'oa-guide') + pt(110, 65) + pt(154, 65),
  sk_spline: () => raw('M30 90C60 20 90 110 120 60S170 30 190 80', TK) + pt(30, 90) + pt(120, 60) + pt(190, 80),
  sk_ellipse: () => raw('M50 65A60 35 0 1 0 170 65A60 35 0 1 0 50 65Z', TK) + raw('M110 65H170M110 65V30', 'oa-guide') + pt(110, 65) + pt(170, 65) + pt(110, 30),
  sk_slot: () => slotP(70, 150) + raw('M70 65H150', 'oa-axis') + pt(70, 65) + pt(150, 65),
  sk_text: () => raw('M40 95L62 35L84 95M48 75H76M100 35V95H124A15 15 0 0 0 124 65H100M100 35H120A15 15 0 0 1 120 65M186 47A30 30 0 1 0 186 83', TK),
  sk_rectc: () => boxR(50, 30, 120, 70) + raw('M50 30L170 100M170 30L50 100', 'oa-axis') + pt(110, 65) + pt(170, 100),
  sk_rect3: () => pl([[50, 75], [140, 40], [156.3, 81.9], [66.3, 116.9]], TK, true) + pt(50, 75) + pt(140, 40) + pt(156.3, 81.9),
  sk_circle2: () => ringP(110, 65, 42) + raw('M68 65H152', 'oa-guide') + pt(68, 65) + pt(152, 65),
  sk_circle3: () => ringP(110, 65, 42) + pt(110, 23) + pt(73.6, 86) + pt(146.4, 86),
  sk_arcc: () => raw('M170 95A60 60 0 0 0 67.6 52.6', TK) + raw('M170 95H110L67.6 52.6', 'oa-axis') + pt(110, 95) + pt(170, 95) + pt(67.6, 52.6),
  sk_arct: () => raw('M30 100H100', 'oa-path') + raw('M100 100A50 50 0 0 0 150 50', TK) + pt(100, 100) + pt(150, 50),
  sk_conic: () => raw('M40 100Q110 10 180 100', TK) + raw('M40 100L110 10L180 100', 'oa-axis') + pt(40, 100) + pt(180, 100) + pt(110, 10),
  sk_splinecp: () => raw('M30 95C70 25 150 25 190 95', TK) + raw('M30 95L70 25H150L190 95', 'oa-axis') + pt(30, 95) + pt(70, 25) + pt(150, 25) + pt(190, 95),
  sk_slota: () => raw('M40.7 80A80 80 0 0 1 179.3 80A15 15 0 0 1 153.3 95A50 50 0 0 0 66.7 95A15 15 0 0 1 40.7 80Z', TK) + raw('M53.7 87.5A65 65 0 0 1 166.3 87.5', 'oa-axis') + pt(53.7, 87.5) + pt(166.3, 87.5) + pt(110, 120),
  sk_circlet2: () => raw('M30 110L110 20L190 110', 'oa-path') + ringP(110, 80, 39.8),
  sk_circlet3: () => pl([[30, 110], [190, 110], [110, 15]], 'oa-path', true) + ringP(110, 72.8, 37.2),
  sk_slotc: () => slotP(70, 150) + raw('M110 65H150', 'oa-guide') + pt(110, 65) + pt(150, 65),
  sk_slotl: () => slotP(70, 150) + raw('M50 65H170', 'oa-guide') + pt(50, 65) + pt(170, 65),
  sk_mirror: () => raw('M110 14V116', 'oa-axis') + raw('M40 95H90V40Z', 'oa-path') + raw('M180 95H130V40Z', TK),
  sk_pcirc: () => range(6, i => ringP(110 + 40 * Math.cos(TAU * i / 6), 65 + 40 * Math.sin(TAU * i / 6), 9, i ? 'oa-path' : TK)).join('') + pt(110, 65),
  sk_prect: () => range(6, i => boxR(42 + (i % 3) * 52, 30 + Math.floor(i / 3) * 44, 32, 26, i ? 'oa-path' : TK)).join(''),
  sk_project: () => quad3(-40, -40, 80, 80, -20, 'oa-stock') + quad3(-18, -18, 36, 36, -20, TK) + [[-18, 18], [18, 18], [18, -18]].map(([x, y]) => raw('M' + ip(x, y, 14).map(f).join(' ') + 'L' + ip(x, y, -20).map(f).join(' '), 'oa-axis')).join('') + box3(-18, -18, 14, 36, 36, 16, 0, 'oa-cut'),
  sk_projbody: () => quad3(-40, -40, 80, 80, -20, 'oa-stock') + quad3(-26, -18, 52, 36, -20, 'oa-cut') + quad3(-26, -18, 52, 36, -20, TK) + box3(-26, -18, 12, 52, 36, 22),
  sk_cutcurve: () => box3(-24, -24, -24, 48, 48, 56) + pl([ip(-24, 24, 4), ip(24, 24, 4), ip(24, -24, 4)], TK) + pl([ip(-40, 40, 4), ip(40, 40, 4), ip(40, -40, 4)], 'oa-axis'),
  sk_fillet: () => raw('M40 105V60A30 30 0 0 1 70 30H180', TK) + raw('M40 60V30H70', 'oa-axis'),
  sk_trim: () => raw('M30 65H190M110 20V65', TK) + raw('M110 65V110', 'oa-axis') + raw('M103 81L117 95M117 81L103 95', 'oa-guide'),
  sk_extend: () => raw('M30 40L100 70M170 25V115', TK) + arrow(100, 70, 170, 100),
  sk_break: () => raw('M30 65H98M122 65H190', TK) + pt(98, 65) + pt(122, 65),
  sk_blend: () => raw('M30 100L80 80M140 40L190 30', TK) + raw('M80 80C110 68 110 50 140 40', 'oa-guide'),
  sk_blendg2: () => raw('M30 95A45 45 0 0 1 75 50M150 50A40 40 0 0 1 190 90', TK) + raw('M75 50C95 50 125 28 150 50', 'oa-guide'),
  sk_offset: () => rr(50, 35, 120, 60, 10, TK) + rr(35, 20, 150, 90, 25, 'oa-guide'),
  sk_chamfer: () => raw('M40 105V60L70 30H180', TK) + raw('M40 60V30H70', 'oa-axis'),
  sk_move: () => boxR(36, 62, 54, 36, 'oa-axis') + boxR(130, 30, 54, 36) + arrow(63, 80, 150, 51),
  sk_rot: () => boxR(70, 78, 90, 24, 'oa-axis') + pl([[70, 102], [147.9, 57], [135.9, 36.2], [58, 81.2]], TK, true) + raw('M165 102A95 95 0 0 0 152.3 54.5', 'oa-guide') + pt(70, 102),
  sk_scale: () => boxR(40, 70, 50, 30, 'oa-axis') + boxR(40, 28, 120, 72) + arrow(96, 66, 150, 36) + pt(40, 100),
  // constraints (key sk_c_ + kind) and the dimension: before (dashed), after (thick)
  sk_c_horizontal: () => raw('M40 92L180 62', 'oa-axis') + raw('M40 65H180', TK) + pt(40, 65) + pt(180, 65),
  sk_c_vertical: () => raw('M88 20L132 110', 'oa-axis') + raw('M110 20V110', TK) + pt(110, 20) + pt(110, 110),
  sk_c_coincident: () => raw('M30 100L110 50', TK) + raw('M128 38L196 76', 'oa-axis') + raw('M110 50L186 90', TK) + pt(110, 50),
  sk_c_tangent: () => ringP(90, 72, 37) + raw('M30 35H190', TK) + pt(90, 35),
  sk_c_equal: () => raw('M40 45H140M75 92H175', TK) + raw('M87 38V52M93 38V52M122 85V99M128 85V99', 'oa-guide'),
  sk_c_parallel: () => raw('M40 55L175 30M40 105L175 80', TK) + raw('M100 52L112 38M100 102L112 88', 'oa-guide'),
  sk_c_perpendicular: () => raw('M40 100H180M110 100V25', TK) + raw('M110 86H124V100', 'oa-guide'),
  sk_c_fix: () => raw('M40 98L180 42', TK) + raw('M103 60V52A7 7 0 0 1 117 52V60', 'oa-guide') + rr(98, 60, 24, 18, 2, 'oa-tool'),
  sk_c_midpoint: () => raw('M40 92L180 42', TK) + raw('M110 67L150 112', 'oa-path') + pt(110, 67) + raw('M70 74L76 86M146 46L152 58', 'oa-guide'),
  sk_c_concentric: () => ringP(110, 65, 46) + ringP(110, 65, 22) + pt(110, 65),
  sk_c_collinear: () => raw('M30 82L90 66M134 54L194 38', TK) + raw('M90 66L134 54', 'oa-axis'),
  sk_c_symmetric: () => raw('M110 14V116', 'oa-axis') + raw('M60 45L82 100M160 45L138 100', TK) + pt(60, 45) + pt(160, 45) + raw('M60 45H160', 'oa-faint'),
  sk_dim: () => boxR(50, 58, 120, 48) + raw('M50 52V24M170 52V24M50 32H170M59 27L50 32L59 37M161 27L170 32L161 37', 'oa-guide'),
};
// the picture a tool of the sketch gets, by its label at the toolbar
export const SKETCH_ART = { 'Linie': 'sk_line', 'Rechteck': 'sk_rect', 'Kreis': 'sk_circle', '3-Punkt-Bogen': 'sk_arc', 'Polygon': 'sk_ngon', 'Spline': 'sk_spline', 'Ellipse': 'sk_ellipse', 'Langloch': 'sk_slot', 'Text': 'sk_text',
  'Mittelpunkt-Rechteck': 'sk_rectc', '3-Punkt-Rechteck': 'sk_rect3', '2-Punkt-Kreis': 'sk_circle2', '3-Punkt-Kreis': 'sk_circle3', 'Mittelpunkt-Bogen': 'sk_arcc', 'Tangentialbogen': 'sk_arct', 'Konische Kurve': 'sk_conic',
  'Kontrollpunkt-Spline': 'sk_splinecp', 'Langloch am Bogen': 'sk_slota', 'Kreis an zwei Linien': 'sk_circlet2', 'Kreis an drei Linien': 'sk_circlet3', 'Mittelpunkt-Langloch': 'sk_slotc', 'Gesamtlänge-Langloch': 'sk_slotl',
  'Spiegeln': 'sk_mirror', 'Kreis-Muster': 'sk_pcirc', 'Rechteck-Muster': 'sk_prect', 'Projizieren': 'sk_project', 'Körperumriss projizieren': 'sk_projbody', 'Schnittkurven': 'sk_cutcurve', 'Abrunden': 'sk_fillet', 'Stutzen': 'sk_trim',
  'Verlängern': 'sk_extend', 'Auftrennen': 'sk_break', 'Verschmelzungskurve': 'sk_blend', 'Krümmungsstetig verbinden': 'sk_blendg2', 'Versatz': 'sk_offset', 'Fase': 'sk_chamfer', 'Verschieben/Kopieren': 'sk_move', 'Drehen': 'sk_rot', 'Skalieren': 'sk_scale' };
Object.assign(ART, SKT);

// the picture of an operation: 'pocket', 'parallel3d', 'parallel3d+5' (five axes: the tool leans to the surface); '' when there is none
export function opArt(key) {
  const [type, five] = String(key || '').split('+');
  let body = '';
  if (SURF[type]) { const [x, y] = SURF_TOOL[type] || [-0.35, -0.3]; body = base3() + SURF[type]() + tool3(x, y, five ? 24 : 0); }
  else if (ART[type]) body = ART[type]();
  return body ? `<svg class="opart" viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg">${body}</svg>` : '';
}
export const OP_ART_KEYS = [...Object.keys(ART), ...Object.keys(SURF)];

// ---- settings of an operation: an explanation and two pictures side by side (without / with) ----
const lines = (ys, x0 = 30, x1 = 190, cls = 'oa-path') => ys.map(y => raw(`M${x0} ${y}H${x1}`, cls)).join('');
const rapid = d => raw(d, 'oa-rapid');
const ROWS = [26, 42, 58, 74, 90, 106];
const pocketP = () => plate() + rr(44, 28, 132, 74, 4, 'oa-cut');
const blendP = (y0, before, after) => rr(24, y0 - 14, 172, 80, 4, 'oa-part') + lines([y0, y0 + 52], 40, 180, 'oa-guide') + lines([13, 26, 39].map(d => y0 + d), 40, 180)
  + lines(range(before, i => y0 - 13 * (i + 1)), 40, 180) + lines(range(after, i => y0 + 52 + 13 * (i + 1)), 40, 180) + top(40, before ? y0 - 13 * before : y0, 5);
const stepP = () => raw('M30 114V40H90V86H190V114Z', 'oa-part');
const diag = (c, x0 = 30, y0 = 22, x1 = 190, y1 = 108) => { const a = [Math.max(x0, c - y1), 0], b = [Math.min(x1, c - y0), 0]; a[1] = c - a[0]; b[1] = c - b[0]; return a[0] < b[0] ? pl([a, b]) : ''; };
const holeP = turns => block() + rr(88, 58, 44, 44, 0, 'oa-hole') + pl(range(turns * 16, (i, t) => [110 + 12 * Math.cos(TAU * turns * t), 62 + 36 * t])) + mill(122, 100, 16, 50);
const onOff = ['Ausgeschaltet', 'Eingeschaltet'];
// label of the setting (as written in the dialog) → [explanation, caption, picture, caption, picture]
const PARAM = {
  'Reihenfolge für kürzere Verbindungen': ['Die Reihen wechseln von beiden Seiten zur Mitte. Der Fräser schneidet weiter nur in einer Richtung, fährt aber im Eilgang nicht jedes Mal über das ganze Teil zurück.', onOff[0],
    () => plate() + lines(ROWS) + ROWS.slice(1).map((y, i) => rapid(`M190 ${ROWS[i]}L30 ${y}`)).join('') + top(30, 26, 6), onOff[1],
    () => plate() + lines(ROWS) + rapid('M190 26V106M30 106V42M190 42V90M30 90V58M190 58V74') + top(30, 26, 6)],
  'Offene Taschen optimieren': ['Flächen mit einer Wand auf der einen und offener Kante auf der anderen Seite: Die Bahnen folgen der Wand und laufen über die offenen Kanten hinaus, der Fräser kommt von außen herein.', onOff[0],
    () => plate() + rr(24, 16, 172, 34, 6, 'oa-side2') + [0, 11, 22].map(d => rr(32 + d, 57 + d, 156 - 2 * d, 50 - 2 * d, 3, 'oa-path')).join('') + top(54, 82, 5), onOff[1],
    () => plate() + rr(24, 16, 172, 34, 6, 'oa-side2') + lines([58, 72, 86, 100, 114], 10, 210) + top(10, 114, 5)],
  'Einfahrdurchgänge': ['Zusätzliche Bahnen vor der ersten Leitkurve. Der Fräser nähert sich dem Modell Bahn für Bahn, statt gleich mit voller Breite zu beginnen.', 'Keine Einfahrdurchgänge', () => blendP(42, 0, 0), 'Zwei Einfahrdurchgänge', () => blendP(42, 2, 0)],
  'Ausfahrdurchgänge': ['Zusätzliche Bahnen nach der zweiten Leitkurve. Der Fräser läuft Bahn für Bahn aus dem Modell heraus.', 'Keine Ausfahrdurchgänge', () => blendP(26, 0, 0), 'Zwei Ausfahrdurchgänge', () => blendP(26, 0, 2)],
  'Tiefenschnitte': ['Das Material wird in mehreren Schnitten übereinander abgetragen statt in einem. Jeder Schnitt geht höchstens um die Tiefenzustellung tiefer.', 'Ein Schnitt',
    () => rr(36, 30, 148, 28, 0, 'oa-stock') + block() + lines([58], 30, 190) + mill(36, 58, 12, 34), 'Drei Schnitte', () => rr(36, 30, 148, 28, 0, 'oa-stock') + block() + lines([38, 48, 58], 30, 190) + mill(36, 38, 12, 20)],
  'Tangentiale Verlängerung': ['Die Bahn wird an beiden Enden um dieses Maß geradeaus verlängert.', 'Ohne Verlängerung', () => plate() + rr(58, 54, 104, 22, 11, 'oa-cut') + raw('M69 65H151') + top(69, 65, 9),
    'Mit Verlängerung', () => plate() + rr(34, 54, 152, 22, 11, 'oa-cut') + raw('M45 65H175') + top(45, 65, 9)],
  'Minimaler Schneidradius': ['Innenecken der Bahn werden mit diesem Radius gerundet. Der Fräser muss in der Ecke nicht abbremsen und rattert weniger.', 'Scharfe Ecken',
    () => pocketP() + [0, 11, 22].map(d => rr(52 + d, 36 + d, 116 - 2 * d, 58 - 2 * d, 0, 'oa-path')).join('') + top(52, 65, 5), 'Gerundete Ecken', () => pocketP() + [0, 11, 22].map(d => rr(52 + d, 36 + d, 116 - 2 * d, 58 - 2 * d, 12 - d / 3, 'oa-path')).join('') + top(52, 65, 5)],
  'Schlichtdurchgang am Umriss': ['Nach den parallelen Bahnen fährt der Fräser einmal am Rand der Fläche entlang und nimmt die Zacken weg, die an den Wendepunkten stehen bleiben.', onOff[0],
    () => pocketP() + pl(zig(54, 38, 166, 92, 6)) + top(54, 38, 5), onOff[1], () => pocketP() + pl(zig(54, 38, 166, 92, 6)) + rr(52, 36, 116, 58, 2, 'oa-path oa-thick') + top(52, 65, 5)],
  'Bahnabstand': ['Abstand von Bahn zu Bahn. Ein kleiner Abstand gibt eine glattere Fläche, braucht aber länger.', 'Großer Abstand', () => plate() + pl(zig(34, 26, 186, 104, 5)) + top(34, 26, 6), 'Kleiner Abstand', () => plate() + pl(zig(34, 26, 186, 104, 12)) + top(34, 26, 6)],
  'Bahnwinkel': ['Richtung der parallelen Bahnen, gemessen von der X-Achse.', '0°', () => plate() + lines(ROWS) + top(30, 26, 6), '45°', () => plate() + range(12, i => diag(72 + i * 20)).join('') + top(30, 62, 6)],
  'Zusätzlich um 90° gedrehte Bahnen': ['Die Fläche wird ein zweites Mal quer zu den ersten Bahnen überfahren. Das nimmt die Rillen weg, die zwischen den Bahnen stehen bleiben.', onOff[0],
    () => plate() + lines(ROWS) + top(30, 26, 6), onOff[1], () => plate() + lines(ROWS) + range(9, i => raw(`M${38 + i * 18} 22V108`)).join('') + top(38, 22, 6)],
  'Rampenwinkel verwenden': ['Die Wendel taucht mit dem angegebenen Winkel ein statt mit einer festen Steigung je Umdrehung. So bleibt die Belastung des Fräsers bei jedem Durchmesser gleich.', 'Feste Steigung', () => holeP(2), 'Flacher Rampenwinkel', () => holeP(6)],
  'Radiales Aufmaß': ['Material, das an den Wänden stehen bleibt – für einen späteren Schlichtgang.', 'Ohne Aufmaß', () => stepP() + mill(96, 86, 12, 50), 'Mit Aufmaß', () => stepP() + rr(90, 40, 7, 46, 0, 'oa-cut') + mill(103, 86, 12, 50)],
  'Axiales Aufmaß': ['Material, das am Boden stehen bleibt – für einen späteren Schlichtgang.', 'Ohne Aufmaß', () => stepP() + mill(96, 86, 12, 50), 'Mit Aufmaß', () => stepP() + rr(90, 79, 100, 7, 0, 'oa-cut') + mill(96, 79, 12, 44)],
  'Aufmaß': ['Material, das an Wand und Boden stehen bleibt – für einen späteren Schlichtgang.', 'Ohne Aufmaß', () => stepP() + mill(96, 86, 12, 50), 'Mit Aufmaß', () => stepP() + raw('M90 40H97V79H190V86H90Z', 'oa-cut') + mill(103, 79, 12, 44)],
  'Haltestege': ['Schmale Stege bleiben stehen und halten das Teil im Rohteil, bis es ganz ausgefräst ist. Sie werden danach von Hand getrennt.', 'Ohne Haltestege', () => plate() + rr(15, 7, 190, 116, 14, 'oa-path') + top(15, 65, 8),
    'Mit Haltestegen', () => plate() + rr(15, 7, 190, 116, 14, 'oa-path') + [[104, 2, 12, 14], [104, 114, 12, 14], [10, 59, 14, 12], [196, 59, 14, 12]].map(q => rr(...q, 0, 'oa-side2')).join('') + top(15, 40, 8)],
  'Eckenfreistich (Dogbone)': ['In jeder Innenecke fährt der Fräser ein Stück in die Ecke hinein. So passt ein Gegenstück mit scharfen Ecken in die Tasche.', onOff[0],
    () => plate() + rr(50, 32, 120, 66, 9, 'oa-cut') + rr(59, 41, 102, 48, 0, 'oa-path') + top(59, 65, 9), onOff[1],
    () => plate() + rr(50, 32, 120, 66, 9, 'oa-cut') + [[53, 35], [167, 35], [53, 95], [167, 95]].map(([x, y]) => circ(x, y, 9, 'oa-cut')).join('') + raw('M59 41L53 35L59 41H161L167 35L161 41V89L167 95L161 89H59L53 95L59 89Z') + top(59, 65, 9)],
  'Durchgänge wiederholen': ['Die letzte Tiefe wird ein zweites Mal gefahren. Das nimmt weg, was stehen blieb, weil der Fräser beim ersten Mal abgedrängt wurde.'],
  'Schlichtdurchgang wiederholen': ['Der letzte Durchgang wird ein zweites Mal gefahren. Das nimmt weg, was stehen blieb, weil der Fräser beim ersten Mal abgedrängt wurde.'],
};
// ---- modelling: a body seen from above at an angle, and cuts through it ----
const ip = (x, y, z) => [110 + (x - y) * 0.866, 90 + (x + y) * 0.5 - z];
// a block from (x0, y0, z0); its top is smaller by "inset" all round (draft)
const box3 = (x0, y0, z0, dx, dy, dz, inset = 0, topCls = 'oa-part') => {
  const x1 = x0 + dx, y1 = y0 + dy, z1 = z0 + dz, a = x0 + inset, b = y0 + inset, c = x1 - inset, d = y1 - inset;
  return pl([ip(x0, y1, z0), ip(x1, y1, z0), ip(c, d, z1), ip(a, d, z1)], 'oa-side', true) + pl([ip(x1, y0, z0), ip(x1, y1, z0), ip(c, d, z1), ip(c, b, z1)], 'oa-side2', true)
    + pl([ip(a, b, z1), ip(c, b, z1), ip(c, d, z1), ip(a, d, z1)], topCls, true);
};
const quad3 = (x0, y0, dx, dy, z, cls) => pl([ip(x0, y0, z), ip(x0 + dx, y0, z), ip(x0 + dx, y0 + dy, z), ip(x0, y0 + dy, z)], cls, true);
// the sketch plane, as a line round the visible sides of a block
const waist = (x0, y0, dx, dy, z) => pl([ip(x0, y0 + dy, z), ip(x0 + dx, y0 + dy, z), ip(x0 + dx, y0, z)], 'oa-guide');
const cyl3 = (half = false) => half
  ? raw('M62 46V96A48 20 0 0 0 158 96V46Z', 'oa-side2') + raw('M62 46A48 20 0 0 1 158 46Z', 'oa-part')
  : raw('M62 46V96A48 20 0 0 0 158 96V46Z', 'oa-side') + '<ellipse class="oa-part" cx="110" cy="46" rx="48" ry="20"/>';
const corner2 = (r, round) => raw('M40 112V28H' + (180 - r) + (round ? 'A' + r + ' ' + r + ' 0 0 1 180 ' + (28 + r) : 'L180 ' + (28 + r)) + 'V112Z', 'oa-part')
  + raw('M' + (180 - r) + ' 28' + (round ? 'A' + r + ' ' + r + ' 0 0 1 180 ' + (28 + r) : 'L180 ' + (28 + r)), 'oa-path oa-thick');
const holes2 = pts => pts.map(([x, y]) => circ(x, y, 7, 'oa-hole')).join('');
const blockS = () => rr(36, 30, 148, 84, 0, 'oa-part');
const MODEL = {
  'extrude|Abstand': ['Höhe, um die das Profil ausgetragen wird. Ein negativer Wert zieht in die Gegenrichtung.', 'Kleiner Abstand', () => box3(-30, -30, 0, 60, 60, 12) + waist(-30, -30, 60, 60, 0),
    'Großer Abstand', () => box3(-30, -30, 0, 60, 60, 48) + waist(-30, -30, 60, 60, 0)],
  'extrude|Ausdehnung': ['Eine Seite: von der Skizzenebene aus in eine Richtung. Symmetrisch: nach beiden Seiten gleich weit. Zwei Seiten: nach jeder Seite mit eigenem Abstand.', 'Eine Seite',
    () => box3(-30, -30, 0, 60, 60, 44) + waist(-30, -30, 60, 60, 0), 'Symmetrisch', () => box3(-30, -30, -10, 60, 60, 44) + waist(-30, -30, 60, 60, 12)],
  'extrude|Schrägungswinkel': ['Die Seitenwände neigen sich um diesen Winkel. Positiv: der Körper wird nach oben schmaler.', 'Ohne Schräge', () => box3(-30, -30, 0, 60, 60, 44), 'Mit Schräge', () => box3(-30, -30, 0, 60, 60, 44, 11)],
  'extrude|Richtung': ['Dreht die Richtung um, in die das Profil ausgetragen wird.', 'Nach oben', () => box3(-30, -30, 0, 60, 60, 40) + waist(-30, -30, 60, 60, 0), 'Nach unten', () => box3(-30, -30, -30, 60, 60, 40, 0, 'oa-part') + quad3(-30, -30, 60, 60, 10, 'oa-guide')],
  'extrude|Operation': ['Neuer Körper legt einen eigenen Körper an. Verbinden fügt Material an einen vorhandenen Körper an, Ausschneiden nimmt Material weg, Schnittmenge behält nur das Gemeinsame.', 'Material anfügen',
    () => box3(-36, -36, -8, 72, 72, 14) + box3(-16, -16, 6, 32, 32, 30, 0, 'oa-cut'), 'Material wegnehmen', () => box3(-36, -36, -8, 72, 72, 30) + quad3(-16, -16, 32, 32, 22, 'oa-hole')],
  'revolve|Winkel': ['Winkel, um den das Profil um die Achse gedreht wird. 360° ergibt einen vollen Drehkörper.', '360°', () => cyl3(), '180°', () => cyl3(true)],
  'fillet|Radius': ['Radius, mit dem die gewählten Kanten abgerundet werden.', 'Kleiner Radius', () => corner2(12, true), 'Großer Radius', () => corner2(40, true)],
  'fillet|Alle Kanten': ['Rundet alle Kanten des Körpers ab statt nur die gewählten.', 'Gewählte Kante', () => corner2(22, true), 'Alle Kanten', () => rr(40, 28, 140, 84, 22, 'oa-part') + rr(40, 28, 140, 84, 22, 'oa-path oa-thick')],
  'chamfer|Abstand': ['Breite der Fase, gemessen von der Kante aus.', 'Kleiner Abstand', () => corner2(12, false), 'Großer Abstand', () => corner2(40, false)],
  'shell|Wandstärke': ['Dicke der Wand, die beim Aushöhlen stehen bleibt.', 'Dünne Wand', () => raw('M40 28H47V105H173V28H180V112H40Z', 'oa-part'), 'Dicke Wand', () => raw('M40 28H58V94H162V28H180V112H40Z', 'oa-part')],
  'hole|Typ': ['Einfache Bohrung, Bohrung mit zylindrischer Senkung für Schraubenköpfe oder mit Kegelsenkung für Senkschrauben.', 'Zylindersenkung', () => blockS() + raw('M92 30V54H102V114H118V54H128V30Z', 'oa-hole'),
    'Kegelsenkung', () => blockS() + raw('M90 30L102 46V114H118V46L130 30Z', 'oa-hole')],
  'hole|Durchgehend': ['Die Bohrung geht durch den ganzen Körper, die Tiefe wird nicht gebraucht.', 'Sackloch', () => blockS() + raw('M102 30V78L110 83L118 78V30Z', 'oa-hole'), 'Durchgehend', () => blockS() + raw('M102 30V114H118V30Z', 'oa-hole')],
  'hole|Bohrerspitze 118°': ['Der Grund der Bohrung bekommt den Kegel, den die Spitze des Bohrers hinterlässt.', 'Flacher Grund', () => blockS() + raw('M102 30V82H118V30Z', 'oa-hole'), 'Mit Bohrerspitze', () => blockS() + raw('M102 30V78L110 83L118 78V30Z', 'oa-hole')],
  'pattern|Art': ['Rechteckig: in Reihen und Spalten. Kreisförmig: rund um eine Achse. Entlang Pfad: an einer Skizzenlinie entlang.', 'Rechteckig', () => plate() + holes2(range(8, i => [56 + (i % 4) * 36, 46 + Math.floor(i / 4) * 38])),
    'Kreisförmig', () => plate() + holes2(range(6, i => [110 + 34 * Math.cos(TAU * i / 6), 65 + 34 * Math.sin(TAU * i / 6)]))],
  'pattern|Anzahl': ['Wie oft das Feature insgesamt vorkommt, das Original mitgezählt.', '3', () => plate() + holes2(range(3, i => [50 + i * 60, 65])), '5', () => plate() + holes2(range(5, i => [50 + i * 30, 65]))],
  'pattern|Abstand': ['Abstand von einem Exemplar zum nächsten.', 'Kleiner Abstand', () => plate() + holes2(range(4, i => [50 + i * 20, 65])), 'Großer Abstand', () => plate() + holes2(range(4, i => [50 + i * 40, 65]))],
  'mirror|Spiegelebene': ['Ebene, an der das Feature gespiegelt wird. Das Spiegelbild folgt jeder Änderung am Original.', 'Original', () => plate() + rr(40, 40, 36, 50, 4, 'oa-cut') + raw('M110 8V122', 'oa-axis'),
    'Mit Spiegelbild', () => plate() + rr(40, 40, 36, 50, 4, 'oa-cut') + rr(144, 40, 36, 50, 4, 'oa-cut') + raw('M110 8V122', 'oa-axis')],
  'draft|Winkel': ['Winkel, um den die gewählten Flächen geneigt werden – damit das Teil aus der Form kommt.', 'Ohne Formschräge', () => raw('M24 112V88H70V30H150V88H196V112Z', 'oa-part'), 'Mit Formschräge', () => raw('M24 112V88H62L78 30H142L158 88H196V112Z', 'oa-part')],
  'thread|Modelliert': ['Das Gewinde wird als echte Geometrie in das Modell geschnitten. Ausgeschaltet bleibt es eine Angabe für Zeichnung und Fertigung – das rechnet schneller.', onOff[0], () => rr(84, 16, 52, 98, 0, 'oa-part'),
    onOff[1], () => pl([...range(17, i => [84 + (i % 2 ? 6 : 0), 16 + i * 6.1]), ...range(17, i => [136 - (i % 2 ? 0 : 6), 113.6 - i * 6.1])], 'oa-part', true)],
  'coil|Windungen': ['Anzahl der Umläufe der Wendel auf ihrer ganzen Höhe.', '3', () => pl(range(120, (i, t) => [110 + 42 * Math.cos(TAU * 3 * t), 16 + 98 * t]), 'oa-path oa-thick'), '7', () => pl(range(240, (i, t) => [110 + 42 * Math.cos(TAU * 7 * t), 16 + 98 * t]), 'oa-path oa-thick')],
  'pipe|Wandstärke': ['Dicke der Rohrwand. Der Außendurchmesser bleibt, das Rohr wird innen enger.', 'Dünne Wand', () => circ(110, 65, 48, 'oa-part') + circ(110, 65, 41, 'oa-hole'), 'Dicke Wand', () => circ(110, 65, 48, 'oa-part') + circ(110, 65, 26, 'oa-hole')],
  'plane|Abstand': ['Abstand der neuen Ebene von der Bezugsebene.', 'Kleiner Abstand', () => quad3(-34, -34, 68, 68, -14, 'oa-part') + quad3(-34, -34, 68, 68, -2, 'oa-cut'), 'Großer Abstand', () => quad3(-34, -34, 68, 68, -14, 'oa-part') + quad3(-34, -34, 68, 68, 34, 'oa-cut')],
  'combine|Operation': ['Verbinden macht aus beiden Körpern einen. Ausschneiden zieht den Werkzeugkörper vom Zielkörper ab. Schnittmenge behält nur, was beide gemeinsam haben.', 'Verbinden',
    () => circ(88, 65, 40, 'oa-part') + circ(136, 65, 34, 'oa-part') + circ(88, 65, 39, 'oa-fill') + circ(136, 65, 33, 'oa-fill'), 'Ausschneiden', () => circ(88, 65, 40, 'oa-part') + circ(136, 65, 34, 'oa-hole')],
  'move|Als Kopie': ['Der Körper bleibt an seinem Platz, an der neuen Stelle entsteht ein zweiter.', 'Verschieben', () => rr(30, 60, 60, 44, 4, 'oa-stock') + rr(126, 24, 60, 44, 4, 'oa-part') + rapid('M60 82L156 46'),
    'Als Kopie', () => rr(30, 60, 60, 44, 4, 'oa-part') + rr(126, 24, 60, 44, 4, 'oa-part') + rapid('M60 82L156 46')],
  'loft|Geradlinig': ['Die Profile werden mit geraden Flächen verbunden statt mit einem weichen Übergang.', 'Weicher Übergang', () => raw('M40 112C40 70 88 70 88 24H132C132 70 180 70 180 112Z', 'oa-part'), 'Geradlinig', () => raw('M40 112L88 24H132L180 112Z', 'oa-part')],
};
// ---- more settings: holes, sheet metal, surfaces, the setup, depth of cut ----
const holeS = (w, depth, cbW = 0, cbD = 0) => blockS() + raw('M' + (110 - w / 2) + ' 30V' + (30 + depth) + 'H' + (110 + w / 2) + 'V30Z', 'oa-hole') + (cbW ? rr(110 - cbW / 2, 30, cbW, cbD, 0, 'oa-hole') : '');
const sinkS = e => blockS() + raw('M' + f(102 - e) + ' 30L102 46V114H118V46L' + f(118 + e) + ' 30Z', 'oa-hole');
const ringT = (R, r) => circ(110, 65, R + r, 'oa-part') + circ(110, 65, R - r, 'oa-hole');
const threadS = n => pl([[84, 16], ...range(n, i => [84 + (i % 2 ? 6 : 0), 16 + i * 6.1]), [84, 16 + n * 6.1], [84, 113.6], [136, 113.6], [136, 16 + n * 6.1], ...range(n, i => [136 - ((n - 1 - i) % 2 ? 6 : 0), 16 + (n - 1 - i) * 6.1]), [136, 16]], 'oa-part', true);
const bendS = (r, t) => raw('M40 112V' + (112 - t) + 'H' + (150 - r) + 'A' + r + ' ' + r + ' 0 0 0 150 ' + (112 - t - r) + 'V30H' + (150 + t) + 'V' + (112 - t - r) + 'A' + (r + t) + ' ' + (r + t) + ' 0 0 1 ' + (150 - r) + ' 112Z', 'oa-part');
const slabS = t => raw('M30 84C80 34 140 34 190 84V' + (84 + t) + 'C140 ' + (34 + t) + ' 80 ' + (34 + t) + ' 30 ' + (84 + t) + 'Z', 'oa-part');
const gridM = n => rr(40, 25, 140, 80, 0, 'oa-part') + range(n - 1, i => raw('M' + f(40 + (i + 1) * 140 / n) + ' 25V105', 'oa-faint')).join('') + range(Math.round(n * 4 / 7) - 1, (i, t, m = Math.round(n * 4 / 7)) => raw('M40 ' + f(25 + (i + 1) * 80 / m) + 'H180', 'oa-faint')).join('')
  + range(n, i => { const m = Math.round(n * 4 / 7), w = 140 / n, hh = 80 / m; return range(m, j => raw('M' + f(40 + i * w) + ' ' + f(25 + (j + 1) * hh) + 'L' + f(40 + (i + 1) * w) + ' ' + f(25 + j * hh), 'oa-faint')).join(''); }).join('');
const levelsS = ys => rr(36, 22, 148, 36, 0, 'oa-stock') + block() + lines(ys, 30, 190) + mill(36, ys[0], 12, 14);
const clearS = y => block() + rapid('M56 58V' + y + 'H164V58') + mill(56, y + 0.01, 10, 12);
const tabsP = w => plate() + rr(15, 7, 190, 116, 14, 'oa-path') + [[110 - w / 2, 2, w, 14], [110 - w / 2, 114, w, 14], [10, 65 - w / 2, 14, w], [196, 65 - w / 2, 14, w]].map(q => rr(...q, 0, 'oa-side2')).join('') + top(15, 34, 8);
const stepTip = 'Tiefe, die der Fräser je Schnitt höchstens abnimmt. Kleine Zustellung schont den Fräser, braucht aber mehr Schnitte.';
const stepPics = ['Große Zustellung', () => levelsS([40, 58]), 'Kleine Zustellung', () => levelsS([29, 36, 43, 50, 58])];
const MORE = {
  'hole|Durchmesser': ['Durchmesser der Bohrung.', 'Kleiner Durchmesser', () => holeS(10, 84), 'Großer Durchmesser', () => holeS(34, 84)],
  'hole|Tiefe': ['Tiefe der Bohrung, gemessen von der Fläche bis zum Grund.', 'Geringe Tiefe', () => holeS(16, 24), 'Große Tiefe', () => holeS(16, 66)],
  'hole|Senk-Ø': ['Durchmesser der Senkung – so groß, dass der Schraubenkopf hineinpasst.', 'Kleine Senkung', () => holeS(14, 84, 26, 20), 'Große Senkung', () => holeS(14, 84, 54, 20)],
  'hole|Senktiefe': ['Tiefe der Senkung – so tief, dass der Schraubenkopf nicht übersteht.', 'Flache Senkung', () => holeS(14, 84, 40, 10), 'Tiefe Senkung', () => holeS(14, 84, 40, 36)],
  'hole|Senkwinkel': ['Winkel des Senkkegels, passend zum Kopf der Senkschraube.', '90°', () => sinkS(16), '120°', () => sinkS(27.7)],
  'torus|Ringradius': ['Abstand von der Mitte des Rings bis zur Mitte des Rohrs.', 'Kleiner Ringradius', () => ringT(22, 10), 'Großer Ringradius', () => ringT(40, 10)],
  'torus|Rohrradius': ['Radius des runden Querschnitts.', 'Kleiner Rohrradius', () => ringT(34, 5), 'Großer Rohrradius', () => ringT(34, 16)],
  'fillet|Veränderlicher Radius': ['Der Radius wächst gleichmäßig vom Anfang zum Ende der Kante.', 'Gleicher Radius', () => plate() + rr(24, 16, 172, 9, 4, 'oa-cut'), 'Veränderlicher Radius', () => plate() + raw('M24 16H196V44L24 20Z', 'oa-cut')],
  'thread|Volle Länge': ['Das Gewinde läuft über die ganze Länge der Fläche. Ausgeschaltet gilt die angegebene Länge.', onOff[0], () => threadS(8), onOff[1], () => threadS(17)],
  'emboss|Art': ['Erhaben: Skizze oder Text stehen aus der Fläche heraus. Vertieft: sie werden in die Fläche gesenkt.', 'Erhaben', () => raw('M36 114V60H90V44H130V60H184V114Z', 'oa-part'), 'Vertieft', () => raw('M36 114V60H90V76H130V60H184V114Z', 'oa-part')],
  'emboss|Tiefe': ['Wie weit Skizze oder Text aus der Fläche heraustreten oder in sie hineingehen.', 'Geringe Tiefe', () => raw('M36 114V60H90V53H130V60H184V114Z', 'oa-part'), 'Große Tiefe', () => raw('M36 114V60H90V32H130V60H184V114Z', 'oa-part')],
  'rib|Dicke': ['Dicke der Rippe, quer zu ihrer Linie gemessen.', 'Dünne Rippe', () => plate() + rr(40, 63, 140, 4, 0, 'oa-cut'), 'Dicke Rippe', () => plate() + rr(40, 57, 140, 16, 0, 'oa-cut')],
  'sheet|Biegeradius innen': ['Radius an der Innenseite der Biegung. Zu kleine Radien lassen das Blech reißen.', 'Kleiner Biegeradius', () => bendS(4, 10), 'Großer Biegeradius', () => bendS(30, 10)],
  'sheet|Blechdicke': ['Dicke des Blechs. Sie gilt für das ganze Teil.', 'Dünnes Blech', () => bendS(12, 5), 'Dickes Blech', () => bendS(12, 16)],
  'thicken|Dicke': ['Wandstärke, die die Fläche bekommt.', 'Geringe Dicke', () => slabS(5), 'Große Dicke', () => slabS(22)],
  'offsetsurf|Abstand': ['Abstand der Kopie von der ursprünglichen Fläche.', 'Kleiner Abstand', () => raw('M30 96C80 46 140 46 190 96', 'oa-path oa-thick') + raw('M30 86C80 36 140 36 190 86', 'oa-guide'), 'Großer Abstand', () => raw('M30 96C80 46 140 46 190 96', 'oa-path oa-thick') + raw('M30 60C80 10 140 10 190 60', 'oa-guide')],
  'scale|Faktor': ['Faktor, um den der Körper größer oder kleiner wird. 1 lässt ihn, wie er ist.', '0,5', () => box3(-15, -15, 0, 30, 30, 22), '2', () => box3(-34, -34, -10, 68, 68, 50)],
  'meshop|Kantenlänge': ['Länge der Dreieckskanten nach dem Vernetzen. Kurze Kanten geben die Form genauer wieder, machen das Netz aber größer.', 'Lange Kanten', () => gridM(4), 'Kurze Kanten', () => gridM(10)],
  'setup|Rohteilversatz': ['Material, das rund um das Modell zum Rohteil hinzukommt.', 'Kleiner Versatz', () => rr(56, 36, 108, 58, 0, 'oa-stock') + rr(60, 40, 100, 50, 4, 'oa-part'), 'Großer Versatz', () => rr(36, 16, 148, 98, 0, 'oa-stock') + rr(60, 40, 100, 50, 4, 'oa-part')],
  'setup|Sicherheitshöhe': ['Höhe über dem Rohteil, auf der der Fräser im Eilgang zwischen den Operationen fährt.', 'Niedrig', () => clearS(46), 'Hoch', () => clearS(22)],
  'setup|Rückzugshöhe': ['Höhe, auf die der Fräser nach einem Schnitt zurückzieht, bevor er zur nächsten Stelle fährt.', 'Niedrig', () => clearS(46), 'Hoch', () => clearS(22)],
  'Max. Tiefenzustellung': [stepTip, ...stepPics],
  'Zustellung in Z': [stepTip, ...stepPics],
  'Zustellung Z': [stepTip, ...stepPics],
  'Fasenbreite': ['Breite der Fase, die an der Kante entsteht.', 'Schmale Fase', () => corner2(10, false), 'Breite Fase', () => corner2(34, false)],
  'Als Spirale verbinden': ['Die Ringe werden zu einer durchgehenden Spirale verbunden. Der Fräser setzt zwischen den Bahnen nicht ab.', 'Einzelne Ringe', () => plate() + [14, 28, 42].map(r => circ(110, 65, r, 'oa-path')).join('') + top(152, 65, 5),
    'Spirale', () => plate() + pl(spiral(110, 65, 4, 44, 4)) + top(154, 65, 5)],
  'Haltestegbreite': ['Breite jedes Haltestegs. Breite Stege halten sicherer, machen aber mehr Arbeit beim Abtrennen.', 'Schmale Stege', () => tabsP(6), 'Breite Stege', () => tabsP(22)],
};
// ---- the remaining settings ----
const cylG = (rx, h) => { const ry = rx * 0.42, y = 98 - h; return raw('M' + (110 - rx) + ' ' + y + 'V98A' + rx + ' ' + f(ry) + ' 0 0 0 ' + (110 + rx) + ' 98V' + y + 'Z', 'oa-side') + '<ellipse class="oa-part" cx="110" cy="' + y + '" rx="' + rx + '" ry="' + f(ry) + '"/>'; };
const thHole = n => blockS() + pl([[101, 30], ...range(n, i => [101 - (i % 2 ? 3 : 0), 30 + i * 6]), [101, 30 + n * 6], [101, 114], [119, 114], [119, 30 + n * 6], ...range(n, i => [119 + ((n - 1 - i) % 2 ? 3 : 0), 30 + (n - 1 - i) * 6]), [119, 30]], 'oa-hole', true);
const cornerA = (dx, dy) => raw('M40 112V28H' + (180 - dx) + 'L180 ' + (28 + dy) + 'V112Z', 'oa-part') + raw('M' + (180 - dx) + ' 28L180 ' + (28 + dy), 'oa-path oa-thick');
const gridH = (nx, ny, sx, sy) => plate() + circ(46, 40, 7, 'oa-cut') + holes2(range(nx * ny, i => [46 + (i % nx) * sx, 40 + Math.floor(i / nx) * sy]).slice(1));
const ribS = h => raw('M30 112V100H190V112Z', 'oa-part') + raw('M30 100V26H42V100Z', 'oa-part') + raw('M42 100V' + (100 - h) + 'L' + f(42 + h * 1.5) + ' 100Z', 'oa-cut');
const threadP = (n, step) => pl([[84, 16], ...range(n, i => [84 + (i % 2 ? 6 : 0), 16 + i * step]), [84, 16 + n * step], [84, 113.6], [136, 113.6], [136, 16 + n * step], ...range(n, i => [136 - ((n - 1 - i) % 2 ? 6 : 0), 16 + (n - 1 - i) * step]), [136, 16]], 'oa-part', true);
const coilP = (turns, amp, h) => pl(range(turns * 36, (i, t) => [110 + amp * Math.cos(TAU * turns * t), 114 - h + h * t]), 'oa-path oa-thick');
const tiltQ = dz => quad3(-34, -34, 68, 68, -14, 'oa-part') + pl([ip(-34, -34, -14 + dz), ip(34, -34, -14 + dz * 0.5), ip(34, 34, -14), ip(-34, 34, -14 + dz * 0.5)], 'oa-cut', true);
const rotR = a => { const c = Math.cos(a), s = Math.sin(a); return pl([[-50, -28], [50, -28], [50, 28], [-50, 28]].map(([x, y]) => [110 + x * c - y * s, 65 + x * s + y * c]), 'oa-part', true); };
const tabS = h => blockS() + rr(100, 30, 20, 84 - h, 0, 'oa-hole') + rr(100, 114 - h, 20, h, 0, 'oa-cut');
const tabsN = xs => plate() + rr(15, 7, 190, 116, 14, 'oa-path') + xs.flatMap(x => [[x - 6, 2, 12, 14], [x - 6, 114, 12, 14]]).map(q => rr(...q, 0, 'oa-side2')).join('') + top(15, 34, 8);
const peckS = ys => holeS(16, 70) + lines(ys, 102, 118) + drill(110, 60, 12, 40);
const arcsP = ds => ds.map(d => raw('M30 ' + (96 + d) + 'C80 ' + (36 + d) + ' 140 ' + (36 + d) + ' 190 ' + (96 + d), d ? 'oa-path' : 'oa-path oa-thick')).join('');
const orderS = up => rr(36, 22, 148, 36, 0, 'oa-stock') + block() + lines([29, 36, 43, 50, 58], 30, 150) + raw(up ? 'M170 60V26M164 33L170 26L176 33' : 'M170 26V60M164 53L170 60L176 53', 'oa-guide');
const peckTip = 'Der Bohrer geht in Stufen dieser Tiefe hinein und zieht dazwischen zurück, damit die Späne herauskommen.';
const REST = {
  'box|Länge (X)': ['Ausdehnung des Quaders in X.', 'Kurz', () => box3(-14, -30, 0, 28, 60, 30), 'Lang', () => box3(-36, -30, 0, 72, 60, 30)],
  'box|Breite (Y)': ['Ausdehnung des Quaders in Y.', 'Schmal', () => box3(-30, -14, 0, 60, 28, 30), 'Breit', () => box3(-30, -36, 0, 60, 72, 30)],
  'box|Höhe (Z)': ['Ausdehnung des Quaders in Z.', 'Niedrig', () => box3(-30, -30, 0, 60, 60, 10), 'Hoch', () => box3(-30, -30, 0, 60, 60, 50)],
  'cylinder|Radius': ['Radius des Zylinders.', 'Kleiner Radius', () => cylG(18, 50), 'Großer Radius', () => cylG(48, 50)],
  'cylinder|Höhe (Z)': ['Höhe des Zylinders.', 'Niedrig', () => cylG(36, 14), 'Hoch', () => cylG(36, 66)],
  'sphere|Radius': ['Radius der Kugel.', 'Kleiner Radius', () => circ(110, 65, 20, 'oa-part') + raw('M96 58A16 16 0 0 1 108 49', 'oa-faint'), 'Großer Radius', () => circ(110, 65, 50, 'oa-part') + raw('M74 50A40 40 0 0 1 104 27', 'oa-faint')],
  'extrude|Abstand 2': ['Abstand auf der zweiten Seite der Skizzenebene.', 'Kleiner Abstand 2', () => box3(-30, -30, -6, 60, 60, 36) + waist(-30, -30, 60, 60, 0), 'Großer Abstand 2', () => box3(-30, -30, -26, 60, 60, 56) + waist(-30, -30, 60, 60, 0)],
  'extrude|Gesamtabstand': ['Gesamte Höhe des Körpers. Sie verteilt sich je zur Hälfte auf beide Seiten der Skizzenebene.', 'Kleiner Gesamtabstand', () => box3(-30, -30, -6, 60, 60, 16) + waist(-30, -30, 60, 60, 2), 'Großer Gesamtabstand', () => box3(-30, -30, -20, 60, 60, 52) + waist(-30, -30, 60, 60, 6)],
  'hole|Gewindebohrung': ['Die Bohrung bekommt ein Innengewinde. Gebohrt wird mit dem Kernloch-Durchmesser.', onOff[0], () => holeS(18, 84), onOff[1], () => thHole(14)],
  'hole|Gewindetiefe': ['Wie tief das Gewinde in die Bohrung reicht.', 'Kurzes Gewinde', () => thHole(5), 'Langes Gewinde', () => thHole(11)],
  'chamfer|Art': ['Gleicher Abstand: an beiden Flächen gleich breit. Zwei Abstände: an jeder Fläche eine eigene Breite. Abstand und Winkel: Breite an einer Fläche und Neigung der Fase.', 'Gleicher Abstand', () => cornerA(30, 30), 'Zwei Abstände', () => cornerA(54, 22)],
  'chamfer|Winkel': ['Neigung der Fase gegen die erste Fläche.', '30°', () => cornerA(40, 23), '60°', () => cornerA(23, 40)],
  'pattern|Winkel': ['Winkel, über den die Exemplare verteilt werden. 360° verteilt sie rundum.', '360°', () => plate() + holes2(range(6, i => [110 + 34 * Math.cos(TAU * i / 6), 65 + 34 * Math.sin(TAU * i / 6)])), '180°', () => plate() + holes2(range(4, i => [110 + 34 * Math.cos(Math.PI + Math.PI * i / 3), 82 + 34 * Math.sin(Math.PI + Math.PI * i / 3)]))],
  'pattern|Anzahl 1': ['Anzahl der Exemplare in der ersten Richtung, das Original mitgezählt.', '2', () => gridH(2, 2, 40, 44), '4', () => gridH(4, 2, 40, 44)],
  'pattern|Anzahl 2': ['Anzahl der Exemplare in der zweiten Richtung, das Original mitgezählt.', '1', () => gridH(4, 1, 40, 44), '3', () => gridH(4, 3, 40, 24)],
  'pattern|Abstand 1': ['Abstand der Exemplare in der ersten Richtung.', 'Kleiner Abstand', () => gridH(4, 2, 18, 44), 'Großer Abstand', () => gridH(4, 2, 42, 44)],
  'pattern|Abstand 2': ['Abstand der Exemplare in der zweiten Richtung.', 'Kleiner Abstand', () => gridH(4, 2, 40, 18), 'Großer Abstand', () => gridH(4, 2, 40, 50)],
  'mirror|Ebenenversatz': ['Verschiebt die Spiegelebene um dieses Maß. Das Spiegelbild rückt um das Doppelte weiter.', 'Ohne Versatz', () => plate() + rr(56, 40, 30, 50, 4, 'oa-cut') + rr(110, 40, 30, 50, 4, 'oa-cut') + raw('M98 8V122', 'oa-axis'),
    'Mit Versatz', () => plate() + rr(56, 40, 30, 50, 4, 'oa-cut') + rr(150, 40, 30, 50, 4, 'oa-cut') + raw('M118 8V122', 'oa-axis')],
  'rib|Höhe': ['Höhe der Rippe von ihrer Linie bis zum Körper.', 'Niedrige Rippe', () => ribS(22), 'Hohe Rippe', () => ribS(62)],
  'thread|Länge': ['Länge des Gewindes, gemessen vom Anfang der Fläche.', 'Kurzes Gewinde', () => threadP(5, 6.1), 'Langes Gewinde', () => threadP(12, 6.1)],
  'thread|Steigung': ['Weg, den das Gewinde je Umdrehung zurücklegt. Feingewinde haben eine kleine Steigung.', 'Feine Steigung', () => threadP(24, 4), 'Grobe Steigung', () => threadP(10, 9.6)],
  'coil|Höhe': ['Höhe der ganzen Wendel.', 'Niedrig', () => coilP(5, 40, 44), 'Hoch', () => coilP(5, 40, 98)],
  'coil|Durchmesser': ['Durchmesser der Wendel, gemessen in der Mitte des Drahts.', 'Kleiner Durchmesser', () => coilP(5, 18, 98), 'Großer Durchmesser', () => coilP(5, 50, 98)],
  'pipe|Außen-Ø': ['Außendurchmesser des Rohrs.', 'Kleiner Durchmesser', () => circ(110, 65, 24, 'oa-part') + circ(110, 65, 17, 'oa-hole'), 'Großer Durchmesser', () => circ(110, 65, 50, 'oa-part') + circ(110, 65, 43, 'oa-hole')],
  'plane|Winkel': ['Winkel, um den die neue Ebene gegen die Bezugsebene geneigt ist.', 'Kleiner Winkel', () => tiltQ(14), 'Großer Winkel', () => tiltQ(52)],
  'sheet|Spalt': ['Abstand, der zwischen benachbarten Laschen frei bleibt.', 'Kleiner Spalt', () => rr(30, 30, 78, 70, 0, 'oa-part') + rr(112, 30, 78, 70, 0, 'oa-part'), 'Großer Spalt', () => rr(30, 30, 68, 70, 0, 'oa-part') + rr(122, 30, 68, 70, 0, 'oa-part')],
  'scale|Als Kopie': ['Der Körper bleibt, wie er ist; der skalierte entsteht zusätzlich.', 'Skalieren', () => rr(86, 44, 48, 42, 4, 'oa-stock') + rr(40, 14, 140, 102, 4, 'oa-part'), 'Als Kopie', () => rr(40, 14, 140, 102, 4, 'oa-part') + rr(86, 44, 48, 42, 4, 'oa-cut')],
  'move|Drehung um Z': ['Dreht den Körper um die Z-Achse durch den Drehpunkt.', '0°', () => rotR(0), '30°', () => rotR(Math.PI / 6)],
  'combine|Werkzeug behalten': ['Der Werkzeugkörper bleibt nach dem Kombinieren als eigener Körper erhalten.', onOff[0], () => circ(88, 65, 40, 'oa-part') + circ(136, 65, 34, 'oa-hole'), onOff[1], () => circ(88, 65, 40, 'oa-part') + circ(136, 65, 34, 'oa-hole') + circ(136, 65, 33, 'oa-cut')],
  'meshop|Wandstärke': ['Dicke der Wand, die beim Aushöhlen des Netzes stehen bleibt.', 'Dünne Wand', () => rr(40, 22, 140, 86, 10, 'oa-part') + rr(46, 28, 128, 74, 6, 'oa-hole'), 'Dicke Wand', () => rr(40, 22, 140, 86, 10, 'oa-part') + rr(62, 44, 96, 42, 4, 'oa-hole')],
  'meshop|Löcher schließen': ['Öffnungen im Netz werden mit Dreiecken geschlossen, damit ein dichter Körper entsteht.', onOff[0], () => gridM(5) + pl([[96, 51.7], [124, 51.7], [124, 78.3], [96, 78.3]], 'oa-hole', true), onOff[1], () => gridM(5)],
  'offsetface|Abstand': ['Maß, um das die gewählten Flächen nach außen (positiv) oder nach innen (negativ) rücken.', 'Kleiner Abstand', () => box3(-30, -30, 0, 60, 60, 16, 0, 'oa-cut'), 'Großer Abstand', () => box3(-30, -30, 0, 60, 60, 44, 0, 'oa-cut')],
  'Haltesteghöhe': ['Höhe des Stegs, der am Grund der Kontur stehen bleibt.', 'Niedriger Steg', () => tabS(6), 'Hoher Steg', () => tabS(28)],
  'Haltesteg-Abstand': ['Abstand von Haltesteg zu Haltesteg entlang der Kontur.', 'Großer Abstand', () => tabsN([110]), 'Kleiner Abstand', () => tabsN([50, 90, 130, 170])],
  'Anzahl der Tiefenschnitte': ['In so vielen Schnitten übereinander wird das Material abgetragen.', '2', () => levelsS([40, 58]), '4', () => levelsS([34, 42, 50, 58])],
  'Bahnabstand (flach)': ['Abstand von Bahn zu Bahn in den flachen Bereichen.', 'Großer Abstand', () => plate() + pl(zig(34, 26, 186, 104, 5)) + top(34, 26, 6), 'Kleiner Abstand', () => plate() + pl(zig(34, 26, 186, 104, 12)) + top(34, 26, 6)],
  'Zustelltiefe': [peckTip, 'Große Stufen', () => peckS([65, 100]), 'Kleine Stufen', () => peckS([44, 58, 72, 86, 100])],
  'Entspantiefe': [peckTip, 'Große Stufen', () => peckS([65, 100]), 'Kleine Stufen', () => peckS([44, 58, 72, 86, 100])],
  'Überlappung': ['Die Bahn läuft am Ende um dieses Maß über ihren Anfang hinaus. So bleibt an der Nahtstelle keine Marke stehen.', 'Ohne Überlappung', () => plate() + rr(44, 28, 132, 74, 10, 'oa-path') + top(110, 28, 6),
    'Mit Überlappung', () => plate() + rr(44, 28, 132, 74, 10, 'oa-path') + raw('M110 28H150', 'oa-path oa-thick') + top(110, 28, 6)],
  'Zusätzliche Bahnen je Seite': ['Neben der Bahn in der Ecke kommen auf jeder Seite so viele weitere Bahnen dazu.', '0', () => arcsP([0]), '2', () => arcsP([-22, -11, 0, 11, 22])],
  'Reihenfolge von unten nach oben': ['Die Schnitte werden von der tiefsten Ebene aufwärts gefahren statt von oben nach unten.', 'Von oben nach unten', () => orderS(false), 'Von unten nach oben', () => orderS(true)],
};
// ---- fields that many features share (key "any|label": used when the kind of feature has no explanation of its own) ----
const sideQ = (x, y0, dy, z0, dz, cls) => pl([ip(x, y0, z0), ip(x, y0 + dy, z0), ip(x, y0 + dy, z0 + dz), ip(x, y0, z0 + dz)], cls, true);
const axisG = (a, b) => raw('M' + a.map(f).join(' ') + 'L' + b.map(f).join(' '), 'oa-axis');
const contourD = cw => plate() + rr(50, 34, 120, 62, 8, 'oa-path') + top(50, 65, 7) + (cw ? raw('M40 78V96M35 88L40 97L45 88', 'oa-guide') : raw('M40 52V34M35 42L40 33L45 42', 'oa-guide'));
const GENERIC = {
  'any|X': ['Lage oder Weg entlang der X-Achse.', 'Kleiner Wert', () => axisG(ip(-55, 0, 0), ip(55, 0, 0)) + box3(-46, -12, 0, 24, 24, 20), 'Großer Wert', () => axisG(ip(-55, 0, 0), ip(55, 0, 0)) + box3(18, -12, 0, 24, 24, 20)],
  'any|Y': ['Lage oder Weg entlang der Y-Achse.', 'Kleiner Wert', () => axisG(ip(0, -55, 0), ip(0, 55, 0)) + box3(-12, -46, 0, 24, 24, 20), 'Großer Wert', () => axisG(ip(0, -55, 0), ip(0, 55, 0)) + box3(-12, 18, 0, 24, 24, 20)],
  'any|Z': ['Lage oder Weg entlang der Z-Achse (nach oben).', 'Kleiner Wert', () => quad3(-34, -34, 68, 68, -20, 'oa-stock') + box3(-12, -12, -20, 24, 24, 20), 'Großer Wert', () => quad3(-34, -34, 68, 68, -20, 'oa-stock') + axisG(ip(0, 0, -20), ip(0, 0, 16)) + box3(-12, -12, 16, 24, 24, 20)],
  'any|Symmetrisch': ['Trägt von der Ausgangsebene nach beiden Seiten gleich weit auf.', onOff[0], () => box3(-30, -30, 0, 60, 60, 36) + waist(-30, -30, 60, 60, 0), onOff[1], () => box3(-30, -30, -18, 60, 60, 36) + waist(-30, -30, 60, 60, 0)],
  'any|Drehung': ['Dreht das Element um seine Mitte.', '0°', () => rotR(0), '30°', () => rotR(Math.PI / 6)],
  'any|Versatz': ['Verschiebt das Element um diesen Abstand von seiner Ausgangslage weg.', 'Ohne Versatz', () => quad3(-34, -34, 68, 68, -10, 'oa-cut'), 'Mit Versatz', () => quad3(-34, -34, 68, 68, -10, 'oa-stock') + axisG(ip(0, 0, -10), ip(0, 0, 22)) + quad3(-34, -34, 68, 68, 22, 'oa-cut')],
  'any|Richtung': ['Kehrt die Richtung um, in die das Feature wirkt.', 'Nach oben', () => box3(-30, -30, 0, 60, 60, 40) + waist(-30, -30, 60, 60, 0), 'Nach unten', () => box3(-30, -30, -30, 60, 60, 40, 0, 'oa-part') + quad3(-30, -30, 60, 60, 10, 'oa-guide')],
  'any|Skizze': ['Die Skizze, deren Profile oder Kurven das Feature verwendet. Zum Ändern ins Feld klicken und die Skizze im Modell oder im Browser wählen.', 'Skizze', () => quad3(-40, -40, 80, 80, -10, 'oa-stock') + quad3(-24, -24, 48, 48, -10, 'oa-path oa-thick'), 'Ergebnis', () => quad3(-40, -40, 80, 80, -10, 'oa-stock') + box3(-24, -24, -10, 48, 48, 34)],
  'any|Fläche': ['Zum Wählen ins Feld klicken und die Fläche am Körper anklicken.', 'Deckfläche gewählt', () => box3(-30, -30, -20, 60, 60, 44, 0, 'oa-cut'), 'Seitenfläche gewählt', () => box3(-30, -30, -20, 60, 60, 44) + sideQ(30, -30, 60, -20, 44, 'oa-cut')],
  'any|Flächen': ['Zum Wählen ins Feld klicken und die Flächen am Körper anklicken; ein zweiter Klick nimmt eine Fläche wieder heraus.', 'Eine Fläche', () => box3(-30, -30, -20, 60, 60, 44, 0, 'oa-cut'), 'Mehrere Flächen', () => box3(-30, -30, -20, 60, 60, 44, 0, 'oa-cut') + sideQ(30, -30, 60, -20, 44, 'oa-cut')],
  'any|Körper': ['Zum Wählen ins Feld klicken und den Körper im Modell oder im Browser anklicken.', 'Erster Körper', () => box3(-46, -16, -10, 32, 32, 30, 0, 'oa-cut') + box3(14, -16, -10, 32, 32, 30), 'Zweiter Körper', () => box3(-46, -16, -10, 32, 32, 30) + box3(14, -16, -10, 32, 32, 30, 0, 'oa-cut')],
  'any|Ebene': ['Die Ebene, auf die sich das Feature bezieht: eine Ursprungsebene, eine Arbeitsebene oder eine ebene Fläche.', 'Waagerechte Ebene', () => box3(-22, -22, -20, 44, 44, 20) + quad3(-40, -40, 80, 80, 0, 'oa-cut'), 'Senkrechte Ebene', () => box3(-22, -22, -20, 44, 44, 20) + sideQ(0, -40, 80, -30, 64, 'oa-cut')],
  'any|Pfad': ['Die Kurve, an der das Profil entlanggeführt wird.', 'Profil und Pfad', () => raw('M40 100C80 100 80 40 180 40', 'oa-guide') + circ(40, 100, 9, 'oa-cut'), 'Ergebnis', () => raw('M40 91C71 91 71 31 180 31M40 109C89 109 89 49 180 49', 'oa-path oa-thick') + circ(40, 100, 9, 'oa-cut') + circ(180, 40, 9, 'oa-part')],
  'any|Größe': ['Größe des Elements.', 'Klein', () => box3(-14, -14, -10, 28, 28, 20), 'Groß', () => box3(-34, -34, -22, 68, 68, 44)],
  'any|Breite': ['Breite des Elements.', 'Schmal', () => rr(90, 30, 40, 70, 0, 'oa-part'), 'Breit', () => rr(40, 30, 140, 70, 0, 'oa-part')],
  'any|Drehrichtung': ['Legt fest, ob rechts oder links herum gedreht wird.', 'Rechts herum', () => circ(110, 65, 34, 'oa-part') + raw('M110 20A45 45 0 0 1 155 65M149 55L155 66L162 56', 'oa-guide'), 'Links herum', () => circ(110, 65, 34, 'oa-part') + raw('M110 20A45 45 0 0 0 65 65M58 56L65 66L71 55', 'oa-guide')],
  'any|Sichtbar': ['Blendet das Element in der Ansicht ein oder aus. Ausgeblendet bleibt es Teil des Modells.', onOff[0], () => quad3(-30, -30, 60, 60, -20, 'oa-stock') + quad3(-30, -30, 60, 60, 20, 'oa-stock'), onOff[1], () => box3(-30, -30, -20, 60, 60, 40)],
  'any|Geschlossen': ['Verbindet den letzten Punkt wieder mit dem ersten.', onOff[0], () => raw('M40 100L70 35L150 30L180 95', 'oa-path oa-thick'), onOff[1], () => raw('M40 100L70 35L150 30L180 95Z', 'oa-path oa-thick')],
  'any|Mitte X': ['Lage der Mitte entlang der X-Achse.'],
  'any|Mitte Y': ['Lage der Mitte entlang der Y-Achse.'],
  'any|Mitte Z': ['Lage der Mitte entlang der Z-Achse.'],
  'Fräsrichtung': ['Gleichlauf: Die Schneide läuft in Vorschubrichtung aus dem Material heraus – sauberere Fläche, weniger Verschleiß, die übliche Wahl. Gegenlauf: Die Schneide läuft gegen den Vorschub ins Material.', 'Gleichlauf', () => contourD(false), 'Gegenlauf', () => contourD(true)],
};
// ---- joints and the sketch ----
const armJ = a => { const c = Math.cos(a), s = Math.sin(a); return rr(30, 84, 160, 16, 2, 'oa-part') + pl([[-7, 7], [70, 7], [70, -7], [-7, -7]].map(([x, y]) => [70 + x * c + y * s, 84 - x * s + y * c]), 'oa-cut', true) + circ(70, 84, 4, 'oa-tool'); };
const slideJ = x => rr(30, 84, 160, 16, 2, 'oa-part') + rr(x, 62, 44, 22, 2, 'oa-cut');
const arrowJ = (x0, x1, y) => raw('M' + x0 + ' ' + y + 'H' + x1 + 'M' + (x1 - 7 * Math.sign(x1 - x0)) + ' ' + (y - 5) + 'L' + x1 + ' ' + y + 'L' + (x1 - 7 * Math.sign(x1 - x0)) + ' ' + (y + 5), 'oa-guide');
const stopJ = on => armJ(on ? 0.9 : 2.3) + (on ? raw('M70 84L128 26', 'oa-axis') : '');
const gridS = n => rr(24, 16, 172, 98, 0, 'oa-stock') + range(n + 1, i => raw('M' + f(24 + (172 * i) / n) + ' 16V114', 'oa-faint')).join('') + range(Math.round(n * 0.57) + 1, i => raw('M24 ' + f(16 + (98 * i) / Math.round(n * 0.57)) + 'H196', 'oa-faint')).join('');
const JOINT = {
  'Spirale': ['Die Ringe eines flachen Bereichs werden zu einer durchgehenden Bahn verbunden: einmal um den Umriss, dann wandert jede Umdrehung zum nächsten Ring nach innen. Es gibt keine Übergänge von Ring zu Ring.', onOff[0], () => plate() + [0, 14, 28, 42].map(d => rr(34 + d, 24 + d, 152 - 2 * d, 82 - 2 * d, 6, 'oa-path')).join('') + top(34, 40, 6),
    onOff[1], () => plate() + pl(range(4 * 48 + 1, i => { const tt = i / 48, d = 3.5 * tt, a = TAU * tt; return [110 + (76 - d * 4) * Math.cos(a), 65 + (41 - d * 2.6) * Math.sin(a)]; })) + top(186, 65, 6)],
  'joint|Art': ['Legt fest, wie sich die Komponente gegen ihren Bezug bewegen darf: gar nicht (starr), drehen, schieben, drehen und schieben, in einer Ebene oder um einen Punkt.', 'Drehgelenk', () => armJ(0.6) + raw('M118 84A48 48 0 0 0 110 57', 'oa-guide'), 'Schiebegelenk', () => slideJ(60) + arrowJ(112, 160, 73)],
  'joint|Achse': ['Richtung, um die gedreht oder entlang der geschoben wird.', 'Achse Z', () => armJ(0.6), 'Achse X', () => slideJ(60) + raw('M20 73H200', 'oa-axis')],
  'joint|Umkehren': ['Dreht die Komponente an der Verbindungsstelle um, sodass sie von der anderen Seite anliegt.', onOff[0], () => rr(30, 70, 160, 16, 2, 'oa-part') + rr(84, 44, 52, 26, 2, 'oa-cut'), onOff[1], () => rr(30, 44, 160, 16, 2, 'oa-part') + rr(84, 60, 52, 26, 2, 'oa-cut')],
  'joint|Abstand': ['Abstand der beiden Verbindungsstellen entlang der Achse.', 'Ohne Abstand', () => rr(30, 84, 160, 16, 2, 'oa-part') + rr(84, 58, 52, 26, 2, 'oa-cut'), 'Mit Abstand', () => rr(30, 84, 160, 16, 2, 'oa-part') + rr(84, 36, 52, 26, 2, 'oa-cut') + raw('M110 62V84', 'oa-axis')],
  'joint|Winkel': ['Verdreht die Komponente an der Verbindungsstelle um die Achse.', '0°', () => armJ(0), '45°', () => armJ(Math.PI / 4)],
  'joint|Grenzen': ['Die Bewegung endet an Minimum und Maximum. Ohne Grenzen dreht oder schiebt das Gelenk frei.', onOff[0], () => armJ(2.3) + raw('M118 84A48 48 0 1 0 22 84', 'oa-guide'), onOff[1], () => stopJ(true) + raw('M118 84A48 48 0 0 0 104 50', 'oa-guide')],
  'joint|Minimum': ['Kleinster Wert der Bewegung (Grad beim Drehen, Millimeter beim Schieben).'],
  'joint|Maximum': ['Größter Wert der Bewegung (Grad beim Drehen, Millimeter beim Schieben).'],
  'joint|Kontakt (Anschlag)': ['Die Bewegung hält an, sobald die Komponente einen anderen Körper berührt.', onOff[0], () => armJ(0.2) + rr(120, 60, 30, 24, 2, 'oa-side2'), onOff[1], () => armJ(0.42) + rr(120, 60, 30, 24, 2, 'oa-side2')],
  'joint|Folgt Gelenk': ['Dieses Gelenk bewegt sich mit einem anderen mit – über eine Übersetzung, ein Zahnradpaar, Zahnstange und Ritzel, eine Schraube oder einen Nocken.', 'Frei', () => circ(76, 65, 34, 'oa-part') + circ(154, 65, 22, 'oa-part') + circ(76, 65, 4, 'oa-tool') + circ(154, 65, 4, 'oa-tool'),
    'Folgt', () => circ(82, 65, 34, 'oa-part') + circ(138, 65, 22, 'oa-cut') + circ(82, 65, 4, 'oa-tool') + circ(138, 65, 4, 'oa-tool') + raw('M82 22A43 43 0 0 1 112 34M138 96A31 31 0 0 1 116 87', 'oa-guide')],
  'sketch|Skizzenraster': ['Abstand der Rasterlinien in der Skizze.', 'Grobes Raster', () => gridS(7), 'Feines Raster', () => gridS(21)],
  'sketch|Fangen': ['Der Mauszeiger rastet beim Zeichnen auf Rasterpunkte, Endpunkte und Mittelpunkte ein.', onOff[0], () => gridS(7) + raw('M40 96L131 47', 'oa-path oa-thick') + circ(131, 47, 4, 'oa-tool'), onOff[1], () => gridS(7) + raw('M48.6 100L122.3 44', 'oa-path oa-thick') + circ(122.3, 44, 4, 'oa-tool')],
  'sketch|Schnitt': ['Blendet beim Skizzieren alles vor der Skizzenebene aus, damit die Ebene im Körper frei liegt.', onOff[0], () => box3(-30, -30, 0, 60, 60, 40), onOff[1], () => box3(-30, -30, 0, 60, 60, 16, 0, 'oa-cut')],
  'sketch|Ansehen': ['Dreht die Ansicht senkrecht auf die Skizzenebene.', 'Schräg', () => quad3(-34, -34, 68, 68, 0, 'oa-cut'), 'Senkrecht', () => rr(66, 21, 88, 88, 0, 'oa-cut')],
};
Object.assign(PARAM, MODEL, MORE, REST, JOINT, GENERIC);
const svg = body => `<svg class="opart" viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
export const PARAM_TIP_KEYS = Object.keys(PARAM);
// the key of a setting: its label in the dialog of an operation (ctx 'op'), else "kind of feature|label"; '' when there is no explanation
// (a feature without an explanation of its own for a field takes the shared one, "any|label")
const NO_SHARED = ['op', 'setup', 'joint', 'sketch'];
export const paramKey = (label, ctx = 'op') => (ctx === 'op' ? (PARAM[label] && !label.includes('|') ? label : '') : PARAM[ctx + '|' + label] ? ctx + '|' + label : !NO_SHARED.includes(ctx) && PARAM['any|' + label] ? 'any|' + label : '');
// the explanation of a setting (German, to be translated), by its key; '' when there is none
export const paramTip = key => PARAM[key]?.[0] || '';
// its two pictures with their captions as HTML; tr translates the captions; '' when the setting has no pictures
export function paramArt(key, tr = s => s) {
  const p = PARAM[key];
  if (!p || p.length < 5) return '';
  const fig = (cap, fn) => `<figure>${svg(fn())}<figcaption>${tr(cap).replace(/[&<>]/g, '')}</figcaption></figure>`;
  return `<div class="pa-pair">${fig(p[1], p[2])}${fig(p[3], p[4])}</div>`;
}
