(() => {
  "use strict";
  const BL = window.BL;
  const { box, lathe, merge, forward, cached, geometry, pushVert, face, tube } = BL.models;
  const { hexToRgb } = BL.math;
  const { createNode, addChild } = BL.scene;
  const CLOTH = ["#0d0c0c", "#111010", "#151312"].map(hexToRgb), OVER = ["#090808", "#0c0b0b", "#100e0d"].map(hexToRgb), LINING = hexToRgb("#040303"), EDGE = hexToRgb("#7a2c08");
  const SLIM = 0.75, slim = (rings) => rings.map(([rx, rz, ...rest]) => [rx * SLIM, rz * SLIM, ...rest]);
  const HOODK = 0.52, TURN = Math.PI * 2, FRONT = Math.PI / 2, GLOW = "#ff6a14";
  const rag = (s, n) => (((s % n) * 7 + 3) % 5 - 2) / 2;
  const shell = (g, rings, from, to, n, inward, inset, tones) => {
    const R = rings.map(([rx, rz, y, dz, torn]) => {
      const row = [];
      for (let s = 0; s <= n; s++) {
        const a = from + (to - from) * s / n;
        row.push(pushVert(g, Math.cos(a) * (rx - inset), y + (torn ? torn * rag(s, n) : 0), Math.sin(a) * (rz - inset) + (dz || 0)));
      }
      return row;
    });
    for (let p = 0; p < R.length - 1; p++) for (let s = 0; s < n; s++) {
      const q = [R[p][s], R[p + 1][s], R[p + 1][s + 1], R[p][s + 1]];
      face(g, inward ? q.reverse() : q, inward ? LINING : (tones || CLOTH)[s % 3]);
    }
    return R;
  };
  const lined = (g, rings, n, inset, tones) => {
    const out = shell(g, rings, 0, TURN, n, false, 0, tones), inn = shell(g, rings, 0, TURN, n, true, inset);
    for (let s = 0; s < n; s++) face(g, [out[0][s], inn[0][s], inn[0][s + 1], out[0][s + 1]], EDGE, { emissive: 0.6 });
  };
  const warp = (g, f) => { for (let i = 0; i < g.verts.length; i += 3) f(g.verts, i); return g; };
  const disc = (r, d, color, sides, at, emissive) => forward(lathe({ profile: [[0, 0], [r, 0], [r, d], [0, d]], segments: sides, color, emissive: emissive || 0 }), at);
  const onto = (rings, a, y, lift) => {
    let i = 0;
    while (i < rings.length - 2 && y > rings[i + 1][2]) i++;
    const p = rings[i], q = rings[i + 1], t = (y - p[2]) / (q[2] - p[2]), rx = p[0] + (q[0] - p[0]) * t + lift, rz = p[1] + (q[1] - p[1]) * t + lift;
    return [Math.cos(a) * rx, y, Math.sin(a) * rz + (p[3] || 0) + ((q[3] || 0) - (p[3] || 0)) * t];
  };
  const on = (rings) => (a, y, lift) => onto(rings, a, y, lift);
  const stroke = (pts, r, color, glow) => tube({ rings: pts.length - 1, segments: 5, emissive: glow === undefined ? 0.7 : glow, radius: () => r, colorFn: () => color || GLOW,
    path: (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), m = f - i, a = pts[i], c = pts[i + 1]; return { x: a[0] + (c[0] - a[0]) * m, y: a[1] + (c[1] - a[1]) * m, z: a[2] + (c[2] - a[2]) * m }; } });
  const hoop = (at, a0, a1, y, lift, r, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n + 0.013; pts.push(at(a, y + r * 0.6 * Math.sin(i * 1.9), lift)); } return stroke(pts, r); };
  const TONES = ["#ffa040", "#ff7a1a", "#f25c0c", "#b9400a", "#7c2a07"].map(hexToRgb);
  const mix = (i, seed) => (Math.imul(i + 11, 73856093) ^ Math.imul(seed + 7, 19349663)) >>> 0;
  const digit = (g, at, a, y, size, one, tone, lift) => {
    const c = at(a, y, 0), R = Math.hypot(c[0], c[2]) || 1, col = TONES[tone], glow = { emissive: 1 - tone * 0.17 }, w = 0.17;
    const P = (u, v) => { const q = at(a - (u - 0.28) * size / R, y + (v - 0.5) * size, lift); return pushVert(g, q[0], q[1], q[2]); };
    const bar = (u0, v0, u1, v1) => { const q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; face(g, q, col, glow); face(g, q.slice().reverse(), col, glow); };
    if (one) { bar(0.24, 0, 0.24 + w, 1); bar(0.04, 0.68, 0.24, 0.68 + w); bar(0.08, 0, 0.56, w * 0.8); }
    else { bar(0, 0, w, 1); bar(0.56 - w, 0, 0.56, 1); bar(w, 1 - w, 0.56 - w, 1); bar(w, 0, 0.56 - w, w); }
  };
  const column = (g, at, a, top, low, size, seed, lift, bright) => {
    let i = 0;
    for (let y = top; y > low; y -= size * 1.42, i++) {
      const k = mix(i, seed), t = (top - y) / (top - low);
      if (k % 11 === 0) continue;
      digit(g, at, a, y, size * (0.82 + 0.3 * t), (k >>> 4) & 1, Math.max(0, Math.min(4, (bright ? 0 : 1) + ((k >>> 7) % 3) + (t < 0.2 ? 1 : 0) - (t > 0.65 ? 1 : 0))), lift);
    }
  };
  const row = (g, at, a0, a1, y, size, count, seed, lift) => { for (let i = 0; i < count; i++) { const k = mix(i, seed); digit(g, at, a0 + (a1 - a0) * (i + 0.5) / count, y, size, (k >>> 3) & 1, (k >>> 6) % 2, lift); } };
  const plagueGeometry = cached(() => {
    const F = 0.265, orange = "#ef5a12", deep = "#b93c08", rim = "#8a2c06", R = (t) => 0.15 * Math.pow(1 - t, 0.8) + 0.012, at = (t) => ({ x: 0, y: 0.2 - 0.05 * t - 0.3 * t * t, z: F + 0.02 + 0.6 * t });
    const parts = [
      tube({ rings: 10, segments: 6, radius: R, colorFn: (t) => t > 0.88 ? deep : orange, path: at }),
      box({ w: 0.44, h: 0.2, d: 0.07, color: orange, offset: { x: 0, y: 0.285, z: F } }), box({ w: 0.36, h: 0.1, d: 0.07, color: orange, offset: { x: 0, y: 0.145, z: F } }),
      box({ w: 0.46, h: 0.022, d: 0.076, color: deep, offset: { x: 0, y: 0.394, z: F } })];
    for (const side of [-1, 1]) parts.push(disc(0.09, 0.035, rim, 12, { x: 0.125 * side, y: 0.3, z: F + 0.03 }), disc(0.06, 0.04, "#15161a", 12, { x: 0.125 * side, y: 0.3, z: F + 0.03 }),
      box({ w: 0.022, h: 0.014, d: 0.006, color: "#5b5d66", offset: { x: 0.125 * side - 0.02, y: 0.32, z: F + 0.072 } }));
    for (let i = 0; i < 8; i++) { const t = 0.06 + i * 0.11, c = at(t); parts.push(box({ w: 0.012, h: 0.012, d: 0.03, color: rim, offset: { x: 0, y: c.y + R(t), z: c.z } })); }
    return merge(...parts);
  });
  const GLYPHS = {
    3: [0.7, [[0.05, 0.9], [0.3, 1], [0.55, 0.92], [0.63, 0.76], [0.52, 0.58], [0.27, 0.5], [0.54, 0.42], [0.66, 0.25], [0.56, 0.08], [0.3, 0], [0.04, 0.1]]],
    M: [0.8, [[0, 0], [0, 1], [0.4, 0.3], [0.8, 1], [0.8, 0]]],
    C: [0.62, [[0.62, 0.82], [0.42, 1], [0.16, 0.9], [0, 0.65], [0, 0.35], [0.16, 0.1], [0.42, 0], [0.62, 0.18]]],
    X: [0.62, [[0, 1], [0.62, 0]], [[0.62, 1], [0, 0]]],
    L: [0.5, [[0, 1], [0, 0], [0.5, 0]]]
  };
  const lettering = (out, text, y, r, size, color, thick) => {
    const marks = [...text].map((c) => GLYPHS[c]), gap = 0.26;
    let x = -marks.reduce((w, m) => w + m[0] + gap, -gap) / 2 * size;
    for (const [wide, ...strokes] of marks) {
      for (const stroke of strokes) {
        const pts = stroke.map(([px, py]) => { const X = x + px * size; return [X, y + py * size, Math.sqrt(r * r - X * X)]; });
        const path = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), m = f - i, a = pts[i], c = pts[i + 1]; return { x: a[0] + (c[0] - a[0]) * m, y: a[1] + (c[1] - a[1]) * m, z: a[2] + (c[2] - a[2]) * m }; };
        out.push(tube({ rings: (pts.length - 1) * 3, segments: 6, radius: () => thick, colorFn: () => color, path }));
        for (const end of [pts[0], pts[pts.length - 1]]) out.push(warp(lathe({ profile: [[0, -thick], [thick * 0.8, -thick * 0.6], [thick, 0], [thick * 0.8, thick * 0.6], [0, thick]], segments: 6, color }), (v, i) => { v[i] += end[0]; v[i + 1] += end[1]; v[i + 2] += end[2]; }));
      }
      x += (wide + gap) * size;
    }
  };
  const rose = (x, y, z, s, tones) => {
    const [a, b, c] = tones || ["#f0600f", "#c9440a", "#ff8a3a"];
    return warp(merge(disc(0.1, 0.02, b, 7, {}), disc(0.085, 0.045, a, 6, { z: 0.004 }), disc(0.06, 0.07, b, 5, { z: 0.006 }), disc(0.038, 0.09, a, 5, { z: 0.008 }), disc(0.018, 0.1, c, 4, { z: 0.01 })),
      (v, i) => { v[i] = v[i] * s + x; v[i + 1] = v[i + 1] * s + y; v[i + 2] = v[i + 2] * s + z; });
  };
  const hatGeometry = cached(() => {
    const felt = "#0c0c0e", parts = [
      lathe({ profile: [[0, 0], [0.4, 0], [0.47, 0.03], [0.485, 0.055], [0.465, 0.06], [0.4, 0.03], [0, 0.03]], segments: 18, color: felt }),
      lathe({ profile: [[0.285, 0.02], [0.275, 0.2], [0.285, 0.4], [0.315, 0.54], [0.32, 0.57], [0.29, 0.585], [0, 0.585]], segments: 18, color: "#111114" }),
      lathe({ profile: [[0.29, 0.03], [0.292, 0.03], [0.284, 0.15], [0.28, 0.15]], segments: 18, color: "#26262b" })];
    lettering(parts, "MMCXL", 0.055, 0.29, 0.07, "#e9e4d2", 0.0075);
    lettering(parts, "33", 0.22, 0.283, 0.17, "#f0600f", 0.016);
    parts.push(rose(0.27, 0.07, 0.22, 0.85), rose(0.36, 0.06, 0.08, 0.6, ["#77777d", "#55555a", "#99999f"]));
    return merge(...parts);
  });
  const HOOD = [[0.56, 0.44, -0.2, -0.03], [0.37, 0.37, -0.05, 0.02], [0.37, 0.38, 0.1, 0.04], [0.37, 0.39, 0.3, 0.06], [0.365, 0.39, 0.415, 0.065]];
  const CROWN = [HOOD[4], [0.3, 0.31, 0.5, 0.03], [0.25, 0.27, 0.62, 0.0], [0.15, 0.19, 0.73, -0.07], [0.02, 0.03, 0.8, -0.17]];
  const hoodGeometry = cached(() => {
    const g = geometry(), open = 0.78, from = FRONT + open, to = FRONT + TURN - open, n = 12, rim = hexToRgb("#c2480a");
    const out = shell(g, HOOD, from, to, n, false, 0), inn = shell(g, HOOD, from, to, n, true, 0.014);
    for (let p = 0; p < HOOD.length - 1; p++) for (const s of [0, n]) { const q = [out[p][s], out[p + 1][s], inn[p + 1][s], inn[p][s]]; face(g, q, rim, { emissive: 0.7 }); face(g, q.slice().reverse(), rim, { emissive: 0.7 }); }
    for (let s = 0; s < n; s++) face(g, [out[0][s], inn[0][s], inn[0][s + 1], out[0][s + 1]], EDGE, { emissive: 0.5 });
    shell(g, CROWN, 0, TURN, 16, false, 0);
    shell(g, CROWN, 0, TURN, 16, true, 0.014);
    const brow = shell(g, [[0.365, 0.39, 0.415, 0.065], [0.351, 0.376, 0.415, 0.065]], FRONT - open, FRONT + open, 5, false, 0, [rim, rim, rim]);
    for (let s = 0; s < 5; s++) face(g, [brow[0][s + 1], brow[1][s + 1], brow[1][s], brow[0][s]], rim, { emissive: 0.7 });
    g.faces.push(...disc(0.3, 0.004, "#020202", 10, { x: 0, y: 0.2, z: 0.2 }).faces.map((q) => ({ ...q, i: q.i.map((v) => v + g.verts.length / 3) })));
    g.verts.push(...disc(0.3, 0.004, "#020202", 10, { x: 0, y: 0.2, z: 0.2 }).verts);
    const hoodAt = on(HOOD);
    for (const side of [-1, 1]) column(g, hoodAt, FRONT + side * (open + 0.13), 0.36, -0.14, 0.05, 40 + side, 0.008, true);
    for (const a of [FRONT + 1.6, FRONT + 2.4, FRONT - 1.6, FRONT - 2.4, -FRONT]) column(g, hoodAt, a, 0.36, -0.1, 0.042, Math.round(a * 9), 0.008, false);
    return g;
  });
  const MANTLE = slim([[0.52, 0.36, 0.27, -0.05], [0.49, 0.32, 0.35, -0.03], [0.42, 0.25, 0.47, -0.01], [0.3, 0.2, 0.535, 0], [0.16, 0.15, 0.57, 0]]);
  const mantleGeometry = cached(() => {
    const g = geometry(), at = on(MANTLE), parts = [g];
    lined(g, MANTLE, 18, 0.012, OVER);
    row(g, at, 0, TURN, 0.312, 0.048, 30, 3, 0.007);
    parts.push(hoop(at, 0, TURN, 0.278, 0.006, 0.0045, 60), hoop(at, 0, TURN, 0.348, 0.006, 0.0035, 60));
    const z = onto(MANTLE, FRONT, 0.43, 0)[2] + 0.004, y = 0.43;
    parts.push(disc(0.064, 0.012, "#2a1608", 16, { y, z }), disc(0.056, 0.016, "#b5480c", 16, { y, z }, 0.5), disc(0.044, 0.02, "#1a0d06", 14, { y, z }));
    const tilt = 0.24, size = 0.05, mark = (u, v) => { const U = (u - 0.31) * size, V = (v - 0.5) * size; return [U * Math.cos(tilt) + V * Math.sin(tilt), y + V * Math.cos(tilt) - U * Math.sin(tilt), z + 0.024]; };
    for (const line of [[[0.1, 0], [0.1, 1]], [[0, 1], [0.4, 1], [0.55, 0.88], [0.55, 0.64], [0.4, 0.52], [0.1, 0.52]], [[0.1, 0.52], [0.45, 0.52], [0.62, 0.4], [0.62, 0.14], [0.45, 0], [0, 0]],
      [[0.2, 1], [0.2, 1.17]], [[0.4, 1], [0.4, 1.17]], [[0.2, 0], [0.2, -0.17]], [[0.4, 0], [0.4, -0.17]]]) parts.push(stroke(line.map(([u, v]) => mark(u, v)), 0.0042, "#ff8a2a", 1));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TURN, c = Math.cos(a), s = Math.sin(a), long = i % 2 ? 0.092 : 0.108; parts.push(stroke([[c * 0.068, y + s * 0.068, z + 0.008], [c * long, y + s * long, z + 0.006]], 0.0045, i % 2 ? "#ff7a1a" : "#ffa040", 1)); }
    for (const side of [-1, 1]) parts.push(stroke([[0.06 * side, y + 0.02, z + 0.01], [0.13 * side, 0.47, onto(MANTLE, FRONT - side * 0.5, 0.47, 0.012)[2]], [0.2 * side, 0.505, onto(MANTLE, FRONT - side * 0.85, 0.505, 0.012)[2]]], 0.009, "#6b3a1a", 0));
    return merge(...parts);
  });
  const capeAt = (h) => (a, y, lift) => {
    const top = 0.5 * h, low = -0.455 * h, t = Math.min(1.05, Math.max(0, (top - y) / (top - low))), e = t * t * (3 - 2 * Math.min(1, t)) * 0.6 + t * 0.4;
    const fold = 1 + 0.07 * t * Math.sin(a * 4 + 1.3) + 0.03 * t * t * Math.sin(a * 9 + 0.4), rx = (0.24 + 0.2 * e) * h + lift, rz = (0.17 + 0.22 * e) * h + lift;
    return [Math.cos(a) * rx * fold, y + 0.02 * h * t * Math.sin(a * 3 + 0.6), Math.sin(a) * rz * fold - 0.1 * h * t];
  };
  const torn = (a) => 0.2 * Math.pow(Math.max(0, Math.sin(a * 11 + 0.7)), 2) * (0.55 + 0.45 * Math.sin(a * 3.1)) + 0.07 * Math.max(0, Math.sin(a * 23 + 2)) + 0.03 * Math.max(0, Math.sin(a * 41));
  const robes = new Map();
  const robe = (k) => {
    const key = k.h + ":" + k.legH;
    if (!robes.has(key)) {
      const h = k.h, hem = -0.47 * h, g = geometry(), n = 16, parts = [g];
      const main = slim([[0.43 * h, 0.44 * h, hem, -0.05 * h, 0.018 * h], [0.38 * h, 0.37 * h, hem * 0.55, -0.03 * h], [0.31 * h, 0.275 * h, -0.1 * h, 0], [0.275 * h, 0.23 * h, 0.03 * h, 0], [0.265 * h, 0.22 * h, 0.14 * h, 0], [0.26 * h, 0.215 * h, 0.3 * h, 0], [0.25 * h, 0.2 * h, 0.44 * h, 0]]);
      lined(g, main, n, 0.012 * h);
      const at = on(main), wide = 0.44, panel = main.map(([rx, rz, ...rest]) => [rx + 0.012 * h, rz + 0.012 * h, ...rest]), pat = on(panel);
      shell(g, panel.slice(0, 5), FRONT - wide, FRONT + wide, 6, false, 0, OVER);
      for (const side of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(pat(FRONT + side * wide + 0.002 * i, hem + 0.03 * h + (0.1 * h - hem) * i / 12, 0.004 * h)); parts.push(stroke(pts, 0.006 * h, "#c2480a", 0.8)); }
      for (const [off, size, seed] of [[-0.33, 0.03, 1], [-0.11, 0.036, 2], [0.11, 0.036, 3], [0.33, 0.03, 4]]) column(g, pat, FRONT + off, 0.0 * h, hem + 0.05 * h, size * h, seed, 0.005 * h, true);
      for (const [off, seed] of [[0.62, 5], [0.85, 6], [1.1, 7], [-0.62, 8], [-0.85, 9], [-1.1, 10]]) column(g, at, FRONT + off, 0.02 * h, hem + 0.06 * h, 0.024 * h, seed, 0.005 * h, false);
      for (const [off, seed] of [[-0.25, 11], [0, 12], [0.25, 13]]) column(g, at, FRONT + off, 0.4 * h, 0.12 * h, 0.022 * h, seed, 0.004 * h, false);
      const cape = capeAt(h), A0 = FRONT + 1.2, A1 = FRONT + TURN - 1.2, cols = 56, rows = 12, top = 0.5 * h, C = [], cloak = geometry(), low = (a) => hem + 0.015 * h + torn(a) * h;
      const shade = [["#0c0a09", 0], ["#0f0b09", 0], ["#140c08", 0], ["#1c0e07", 0.05], ["#2a1307", 0.12], ["#3a1908", 0.2]];
      for (let p = 0; p <= rows; p++) { const line = []; for (let s = 0; s <= cols; s++) { const a = A0 + (A1 - A0) * s / cols, y = top + (low(a) - top) * p / rows, o = cape(a, y, 0), i = cape(a, y, -0.01 * h); line.push([pushVert(cloak, o[0], o[1], o[2]), pushVert(cloak, i[0], i[1], i[2])]); } C.push(line); }
      for (let p = 0; p < rows; p++) for (let s = 0; s < cols; s++) {
        const [tone, glow] = shade[Math.min(5, Math.max(0, Math.round(p * 0.5 - 0.6)))];
        face(cloak, [C[p][s][0], C[p][s + 1][0], C[p + 1][s + 1][0], C[p + 1][s][0]], hexToRgb(tone), { emissive: glow });
        face(cloak, [C[p][s][1], C[p + 1][s][1], C[p + 1][s + 1][1], C[p][s + 1][1]], hexToRgb(p > 6 ? "#3a1506" : "#190b05"), { emissive: p > 6 ? 0.25 : 0.05 });
      }
      cloak.smooth = true;
      for (let s = 0; s < cols; s++) face(g, [C[rows][s][0], C[rows][s + 1][0], C[rows][s + 1][1], C[rows][s][1]].map((i) => { const v = cloak.verts; return pushVert(g, v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); }), hexToRgb(s % 4 ? "#ff6a14" : "#ffa040"), { emissive: 1 });
      for (let c = 0; c < 15; c++) { const a = A0 + (A1 - A0) * (c + 0.5) / 15; column(g, cape, a, 0.34 * h - (c % 3) * 0.03 * h, low(a) + 0.04 * h, (0.027 + (c % 2) * 0.005) * h, 60 + c, 0.006 * h, true); }
      const belt = (r, y0, y1, color) => warp(lathe({ profile: [[0.262 * h, y0 * h], [(0.262 + r) * h, y0 * h], [(0.262 + r) * h, y1 * h], [0.262 * h, y1 * h]], segments: 14, color }), (v, i) => { v[i] *= SLIM; v[i + 2] *= SLIM * 0.86; });
      const f = 0.262 * h * SLIM * 0.86;
      parts.push(belt(0.016, 0.04, 0.09, "#231710"), belt(0.02, 0.1, 0.118, "#1a110b"),
        box({ w: 0.06 * h, h: 0.066 * h, d: 0.016 * h, color: "#8a8f98", offset: { x: 0, y: 0.065 * h, z: f + 0.016 * h } }), box({ w: 0.034 * h, h: 0.04 * h, d: 0.02 * h, color: "#120c08", offset: { x: 0, y: 0.065 * h, z: f + 0.016 * h } }),
        box({ w: 0.06 * h, h: 0.075 * h, d: 0.04 * h, color: "#2b1c12", offset: { x: -0.15 * h, y: 0.02 * h, z: f - 0.04 * h } }), box({ w: 0.062 * h, h: 0.022 * h, d: 0.044 * h, color: "#3a2616", offset: { x: -0.15 * h, y: 0.05 * h, z: f - 0.04 * h } }),
        box({ w: 0.05 * h, h: 0.06 * h, d: 0.036 * h, color: "#2b1c12", offset: { x: 0.16 * h, y: 0.025 * h, z: f - 0.05 * h } }));
      for (const [x, tall, color] of [[0.07, 0.07, "#ff7a1a"], [0.1, 0.055, "#38c7c0"], [0.125, 0.065, "#ff5a10"]]) parts.push(
        lathe({ profile: [[0, 0], [0.011 * h, 0.004 * h], [0.013 * h, tall * h], [0.007 * h, (tall + 0.008) * h], [0, (tall + 0.012) * h]], segments: 6, color: "#15100c" }).verts.length ? warp(lathe({ profile: [[0, 0], [0.011 * h, 0.004 * h], [0.013 * h, tall * h], [0.007 * h, (tall + 0.008) * h], [0, (tall + 0.012) * h]], segments: 6, color: "#15100c" }), (v, i) => { v[i] += x * h; v[i + 1] += (0.035 - tall) * h; v[i + 2] += f + 0.004 * h; }) : g,
        box({ w: 0.018 * h, h: 0.014 * h, d: 0.018 * h, color, emissive: 1, offset: { x: x * h, y: (0.035 - tall * 0.45) * h, z: f + 0.012 * h } }));
      const sag = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sag.push([(-0.02 - 0.12 * t) * h, (0.04 - 0.11 * Math.sin(t * Math.PI)) * h, f + (0.012 - 0.03 * t) * h]); }
      parts.push(stroke(sag, 0.005 * h, "#7d828b", 0));
      robes.set(key, [merge(...parts), cloak]);
    }
    return robes.get(key);
  };
  const sleeves = new Map();
  const sleeve = (h) => {
    if (!sleeves.has(h)) {
      const g = geometry();
      const cuff = slim([[0.16 * h, 0.22 * h, -0.09 * h, -0.09 * h, 0.012 * h], [0.145 * h, 0.17 * h, 0.06 * h, -0.04 * h], [0.115 * h, 0.12 * h, 0.21 * h, -0.01 * h], [0.09 * h, 0.09 * h, 0.3 * h, 0]]);
      lined(g, cuff, 12, 0.01 * h);
      const at = on(cuff);
      row(g, at, 0, TURN, -0.035 * h, 0.036 * h, 13, 21, 0.005 * h);
      sleeves.set(h, merge(g, hoop(at, 0, TURN, -0.068 * h, 0.005 * h, 0.004 * h, 30), hoop(at, 0, TURN, 0.0 * h, 0.005 * h, 0.003 * h, 30)));
    }
    return sleeves.get(h);
  };
  const staffs = new Map();
  const staff = (h) => {
    if (!staffs.has(h)) {
      const u = h / 16, wood = ["#4b3421", "#3b2717", "#5a4029"], foot = -3 * u, neck = 16.6 * u, heart = 19.2 * u;
      const parts = [tube({ rings: 22, segments: 7, radius: (t) => (0.42 + 0.18 * t + 0.05 * Math.sin(t * 19)) * u, colorFn: (t) => wood[Math.floor(t * 22) % 3],
        path: (t) => ({ x: 0.22 * u * Math.sin(t * 7.5), y: foot + (neck - foot) * t, z: 0.2 * u * Math.sin(t * 5.2 + 1) }) })];
      for (const y of [2.5, 9, 14.6]) parts.push(lathe({ profile: [[0.42 * u, (y - 0.25) * u], [0.62 * u, y * u], [0.42 * u, (y + 0.25) * u]], segments: 7, color: wood[1] }));
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4, cx = Math.cos(a), cz = Math.sin(a);
        parts.push(tube({ rings: 12, segments: 5, radius: (t) => (0.44 - 0.32 * t) * u, colorFn: (t) => t > 0.8 ? "#2a1b10" : wood[i % 3],
          path: (t) => { const out = Math.sin(t * 2.75) * 1.75 * u + 0.2 * u * (1 - t); return { x: cx * out, y: neck - 0.3 * u + t * 4.6 * u, z: cz * out }; } }));
      }
      parts.push(lathe({ profile: [[0, heart - 1.3 * u], [0.75 * u, heart - 1.1 * u], [0.95 * u, heart - 0.7 * u], [0.6 * u, heart - 0.6 * u], [0, heart - 0.6 * u]], segments: 7, color: "#1d140d" }));
      const made = merge(...parts);
      made.stoneAxe = true;
      made.weaponLength = 20 * u;
      staffs.set(h, made);
    }
    return staffs.get(h);
  };
  const FLAMES = [[1.05, 5.2, 0.5, 0.6, "#ff5a0a"], [0.8, 3.9, 1.3, 2.4, "#ff6f12"], [0.75, 3.4, 1.2, 4.5, "#ff4a06"], [0.6, 2.9, 1.5, 5.6, "#ff7d1c"], [0.68, 3.8, 0.3, 3.4, "#ffb92e"], [0.4, 2.6, 0.2, 1.2, "#fff0b0"]];
  const flames = new Map();
  const flame = (h, i) => {
    const key = h + ":" + i;
    if (!flames.has(key)) {
      const u = h / 16, [r, tall, lean, turn, color] = FLAMES[i];
      flames.set(key, tube({ rings: 9, segments: 6, emissive: 1, radius: (t) => r * u * (0.35 + 1.5 * t) * Math.pow(1 - t, 1.15) * 1.9, colorFn: () => color,
        path: (t) => ({ x: Math.cos(turn) * lean * u * t * t + 0.12 * u * Math.sin(t * 6 + turn), y: tall * u * t, z: Math.sin(turn) * lean * u * t * t + 0.12 * u * Math.cos(t * 5 + turn) }) }));
    }
    return flames.get(key);
  };
  const RUNES = {
    P: [0.6, [[0, 0], [0, 1], [0.4, 1], [0.58, 0.86], [0.58, 0.62], [0.4, 0.48], [0, 0.48]]],
    R: [0.6, [[0, 0], [0, 1], [0.4, 1], [0.58, 0.86], [0.58, 0.62], [0.4, 0.48], [0, 0.48]], [[0.3, 0.48], [0.58, 0]]],
    2: [0.6, [[0.03, 0.8], [0.15, 0.97], [0.35, 1], [0.52, 0.9], [0.55, 0.7], [0.4, 0.5], [0, 0], [0.58, 0]]],
    K: [0.6, [[0, 0], [0, 1]], [[0.55, 1], [0, 0.45]], [[0.2, 0.62], [0.58, 0]]],
    H: [0.6, [[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]],
    S: [0.6, [[0.55, 0.85], [0.4, 1], [0.15, 1], [0, 0.85], [0.02, 0.62], [0.28, 0.5], [0.52, 0.4], [0.58, 0.18], [0.42, 0], [0.15, 0], [0, 0.15]]],
    W: [0.8, [[0, 1], [0.2, 0], [0.4, 0.7], [0.6, 0], [0.8, 1]]],
    T: [0.6, [[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]]
  };
  const sigils = new Map();
  const sigil = (h) => {
    if (!sigils.has(h)) {
      const g = geometry(), R = 0.68 * h, hot = hexToRgb("#ffffff"), pale = hexToRgb("#f6f2ea"), dim = hexToRgb("#b9bcc6"), veils = [geometry(), geometry(), geometry()];
      const ribbon = (pts, w, color) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2;
          const q = [pushVert(g, ax + nx, 0, az + nz), pushVert(g, bx + nx, 0, bz + nz), pushVert(g, bx - nx, 0, bz - nz), pushVert(g, ax - nx, 0, az - nz)];
          face(g, q, color, { emissive: 1 }); face(g, q.slice().reverse(), color, { emissive: 1 });
        }
      };
      const polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
      const ring = (r, w, color) => { const pts = []; for (let i = 0; i <= 72; i++) pts.push(polar(r, i / 72 * TURN)); ribbon(pts, w, color); };
      const gem = (r, a, size) => { const [x, z] = polar(r, a), [ux, uz] = polar(size, a), [vx, vz] = polar(size * 0.6, a + FRONT); ribbon([[x - ux, z - uz], [x + ux, z + uz]], size * 1.2, pale); ribbon([[x - vx, z - vz], [x + vx, z + vz]], size * 0.5, pale); };
      for (const [r, w, c] of [[1, 0.022, hot], [0.955, 0.012, dim], [0.62, 0.02, hot], [0.585, 0.01, dim], [0.555, 0.014, hot]]) ring(r * R, w * R, c);
      for (let i = 0; i < 16; i++) gem(0.978 * R, (i + 0.5) / 16 * TURN, 0.016 * R);
      for (let i = 0; i < 8; i++) gem(0.602 * R, i / 8 * TURN, 0.014 * R);
      const text = "P2PKH P2SH P2WPKH P2TR P2WSH ", size = 0.16 * R, rT = 0.79 * R, gap = 0.3;
      const wide = [...text].reduce((w, c) => w + (RUNES[c] ? RUNES[c][0] : 0.5) + gap, 0), fit = TURN * rT / (wide * size);
      let u = 0;
      for (const c of text) {
        const m = RUNES[c];
        if (m) for (const line of m.slice(1)) ribbon(line.map(([x, y]) => polar(rT + (y - 0.5) * size, -(u + x) * size * fit / rT)), 0.018 * R, pale);
        u += (m ? m[0] : 0.5) + gap;
      }
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TURN, at = (r, side) => { const [x, z] = polar(r * R, a), [sx, sz] = polar(side * R, a + FRONT); return [x + sx, z + sz]; };
        ribbon([at(0.03, 0), at(0.5, 0)], 0.016 * R, hot);
        for (const [r, w] of i % 2 ? [[0.2, 0.05], [0.27, 0.035]] : [[0.24, 0.045], [0.3, 0.06], [0.36, 0.045]]) ribbon([at(r, -w), at(r, w)], 0.013 * R, hot);
        if (i % 2) { ribbon([at(0.4, 0), at(0.49, 0.07)], 0.013 * R, hot); ribbon([at(0.4, 0), at(0.49, -0.07)], 0.013 * R, hot); ribbon([at(0.33, -0.04), at(0.37, 0.04)], 0.011 * R, pale); }
        else { ribbon([at(0.44, -0.085), at(0.44, 0.085)], 0.014 * R, hot); for (const t of [-0.08, -0.027, 0.027, 0.08]) ribbon([at(0.44, t), at(0.52, t)], 0.012 * R, hot); }
      }
      gem(0, 0, 0.03 * R);
      for (let i = 0; i < 26; i++) {
        const k = mix(i, 91), veil = veils[i % 3], a = (i + (k % 7) / 9) / 26 * TURN, tall = (0.16 + (k % 5) * 0.05) * h, w = (0.05 + (k % 3) * 0.02) * R, r = (1.0 + ((k >>> 5) % 3) * 0.015) * R;
        const [x, z] = polar(r, a), [tx, tz] = polar(1, a + FRONT);
        for (const [wide, high, tone] of [[1, 1, dim], [0.45, 0.72, hot]]) {
          const q = [pushVert(veil, x - tx * w * wide / 2, 0, z - tz * w * wide / 2), pushVert(veil, x + tx * w * wide / 2, 0, z + tz * w * wide / 2), pushVert(veil, x + tx * w * wide * 0.12, tall * high, z + tz * w * wide * 0.12), pushVert(veil, x - tx * w * wide * 0.12, tall * high, z - tz * w * wide * 0.12)];
          face(veil, q, tone, { emissive: 1 }); face(veil, q.slice().reverse(), tone, { emissive: 1 });
        }
      }
      g.castShadow = false;
      for (const veil of veils) veil.castShadow = false;
      sigils.set(h, [g, veils]);
    }
    return sigils.get(h);
  };
  BL.characters.add({
    handle: "rules-without-rulers",
    display: "genXbtc",
    joined: 1789801750,
    lastCommit: 1789954043,
    look: { frame: 2, pixieDust: true, stoneAxe: true, hairless: true, bald: true, cleanShaven: true, noBrow: true, noPupils: true, face: "none", skin: "#141211", hair: "#0b0b0d", fur: "#111113", height: 1.25 },
    voice: {
      poke: "POWER OVERWHELMING",
      idle: ["Shut up you larp", "Rules Without Rulers"]
    },
    dress: {
      model(k) {
        const body = BL.bodyFrameV2.build(k), u = k.u, t = body.torso, v = t.verts;
        for (let i = 0; i < v.length; i += 3) if ((v[i] > 3.6 * u && v[i + 1] > 5.2 * u) || (v[i] > 1.7 * u && v[i + 1] > 8.5 * u)) { v[i] = 1.2 * u; v[i + 1] = 7 * u; v[i + 2] = 0; }
        const all = new Set([t, body.arm, body.armL, body.forearm, body.forearmL, body.leg, body.legL].filter(Boolean));
        for (const g of all) for (let i = 0; i < g.verts.length; i += 3) { g.verts[i] *= SLIM; g.verts[i + 2] *= SLIM; }
        body.armX *= SLIM;
        body.legX *= SLIM;
        for (const g of all) g.faces.forEach((q, i) => { q.color = CLOTH[i % 3]; });
        return body;
      },
      club: (k) => ({ default: staff(k.h), rest: { x: 0, y: Math.PI / 2, z: 0.24 }, carry: { x: 0, y: Math.PI / 2, z: 0.95 } }),
      torso(k, v) { v.fill(0, 8, 0, 7, 0, 5, k.color("#111010")); },
      skull(k, v) {
        v.fill(2, 4, 1, 4, 1, 3, k.color("#040303"));
        return true;
      },
      eyes(k, v) {
        const dark = k.color("#030202");
        for (const ex of [2, 4]) { v.set(ex, 3, 3, dark); k.eyeCells.push([ex, 3]); }
        k.lid = dark;
        return true;
      },
      headgear(k) {
        const h = k.h * HOODK;
        addChild(k.parts.head, createNode({ position: { x: 0, y: -0.02 * k.h, z: 0 }, scale: { x: h, y: h, z: h }, geometry: hoodGeometry() }));
        addChild(k.parts.head, createNode({ position: { x: 0, y: -0.035 * k.h, z: 0.012 * k.h }, scale: { x: k.h * 0.46, y: k.h * 0.46, z: k.h * 0.46 }, geometry: plagueGeometry() }));
      },
      hatNodes(k) {
        const h = k.h * 0.6;
        addChild(k.parts.head, createNode({ position: { x: 0, y: 0.197 * k.h, z: 0.012 * k.h }, rotation: { x: -0.06, y: 0, z: 0 }, scale: { x: h, y: h, z: h }, geometry: hatGeometry() }));
      },
      extras(k) {
        const h = k.h;
        for (const made of robe(k)) addChild(k.root, createNode({ geometry: made }));
        const [ring, veils] = sigil(h);
        k.parts.sigil = createNode({ position: { x: 0, y: -0.488 * h, z: 0 }, geometry: ring });
        k.parts.sigilVeil = veils.map((veil) => { const lit = createNode({ geometry: veil, smokeOpacity: 0.45 }); addChild(k.parts.sigil, lit); return lit; });
        addChild(k.root, k.parts.sigil);
        k.parts.torch = FLAMES.map((f, i) => { const lit = createNode({ position: { x: 0, y: 18.3 * k.u, z: 0 }, geometry: flame(h, i) }); addChild(k.parts.club, lit); return lit; });
        addChild(k.parts.torso, createNode({ scale: { x: h, y: h, z: h }, geometry: mantleGeometry() }));
        for (const arm of [k.parts.armR, k.parts.armL]) {
          const worn = createNode({ geometry: sleeve(h) });
          worn.forearm = 1;
          addChild(arm, worn);
        }
      }
    }
  });
})();
