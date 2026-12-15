(() => {
  "use strict";
  const BL = window.BL;
  const { box, lathe, merge, forward, cached, geometry, pushVert, face, tube } = BL.models;
  const { hexToRgb } = BL.math;
  const { createNode, addChild } = BL.scene;
  const CLOTH = ["#101012", "#141416", "#18181b"].map(hexToRgb), OVER = ["#0b0b0d", "#0f0f11", "#131315"].map(hexToRgb), LINING = hexToRgb("#050506"), EDGE = hexToRgb("#232328");
  const BONE = "#e6e0cc", BONE_DK = "#b5af9b";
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
    for (let s = 0; s < n; s++) face(g, [out[0][s], inn[0][s], inn[0][s + 1], out[0][s + 1]], EDGE);
  };
  const TURN = Math.PI * 2, FRONT = Math.PI / 2;
  const warp = (g, f) => { for (let i = 0; i < g.verts.length; i += 3) f(g.verts, i); return g; };
  const disc = (r, d, color, sides, at) => forward(lathe({ profile: [[0, 0], [r, 0], [r, d], [0, d]], segments: sides, color }), at);
  const line = (pts, r, color, sides) => tube({ rings: 8, segments: sides || 6, radius: () => r, colorFn: () => color,
    path: (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), m = f - i, a = pts[i], c = pts[i + 1]; return { x: a[0] + (c[0] - a[0]) * m, y: a[1] + (c[1] - a[1]) * m, z: a[2] + (c[2] - a[2]) * m }; } });
  const skullGeometry = cached(() => {
    const parts = [warp(lathe({ profile: [[0.2, 0.16], [0.255, 0.22], [0.29, 0.3], [0.3, 0.38], [0.285, 0.46], [0.235, 0.53], [0.14, 0.575], [0, 0.59]], segments: 16, color: BONE }),
      (v, i) => { v[i + 2] = v[i + 2] * (v[i + 2] < 0 ? 0.98 : 1.04) - 0.01; })];
    parts.push(line([[-0.25, 0.345, 0.16], [-0.13, 0.385, 0.285], [0, 0.365, 0.305], [0.13, 0.385, 0.285], [0.25, 0.345, 0.16]], 0.034, BONE));
    parts.push(box({ w: 0.07, h: 0.1, d: 0.05, color: BONE, offset: { x: 0, y: 0.3, z: 0.295 } }));
    for (const side of [-1, 1]) {
      parts.push(disc(0.092, 0.012, BONE_DK, 10, { x: 0.118 * side, y: 0.29, z: 0.275 }), disc(0.076, 0.014, "#080809", 10, { x: 0.118 * side, y: 0.288, z: 0.279 }),
        disc(0.04, 0.016, "#000000", 8, { x: 0.125 * side, y: 0.295, z: 0.28 }));
      parts.push(line([[0.3 * side, 0.25, -0.02], [0.285 * side, 0.225, 0.14], [0.2 * side, 0.2, 0.26], [0.1 * side, 0.2, 0.295]], 0.036, BONE));
      parts.push(line([[0.275 * side, 0.26, -0.03], [0.265 * side, 0.1, 0.0], [0.23 * side, -0.02, 0.06], [0.15 * side, -0.05, 0.2]], 0.04, BONE_DK));
      parts.push(box({ w: 0.012, h: 0.1, d: 0.2, color: "#2a2926", offset: { x: 0.262 * side, y: 0.14, z: 0.12 } }));
      parts.push(warp(disc(0.036, 0.012, "#080809", 3, {}), (v, i) => { const x = v[i]; v[i] = v[i + 1] + 0.024 * side; v[i + 1] = x + 0.19; v[i + 2] += 0.305; }));
    }
    parts.push(box({ w: 0.3, h: 0.075, d: 0.2, color: BONE, offset: { x: 0, y: 0.15, z: 0.2 } }), box({ w: 0.25, h: 0.075, d: 0.2, color: BONE_DK, offset: { x: 0, y: -0.035, z: 0.19 } }),
      box({ w: 0.15, h: 0.05, d: 0.06, color: BONE, offset: { x: 0, y: -0.06, z: 0.285 } }), box({ w: 0.24, h: 0.13, d: 0.18, color: "#070708", offset: { x: 0, y: 0.06, z: 0.17 } }));
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.033, z = 0.3 - Math.abs(x) * 0.16, gold = i === 5;
      parts.push(box({ w: 0.027, h: 0.052, d: 0.03, color: gold ? "#f0b429" : "#f4f0e2", offset: { x, y: 0.092, z } }), box({ w: 0.025, h: 0.044, d: 0.03, color: "#e6e1d0", offset: { x: x * 0.93, y: 0.022, z: z - 0.012 } }));
    }
    for (const [x0, y0, x1, y1] of [[0.06, 0.5, 0.11, 0.45], [0.11, 0.45, 0.09, 0.41], [-0.19, 0.47, -0.16, 0.42]]) parts.push(line([[x0, y0, 0.262], [x1, y1, 0.29]], 0.006, "#4b4840", 4));
    return merge(...parts);
  });
  const HAIR = ["#17171a", "#232327", "#0e0e10", "#2c2c31"].map(hexToRgb);
  const hairGeometry = cached(() => {
    const g = geometry(), n = 18, from = FRONT + 1.05, to = FRONT + TURN - 1.05;
    const rings = [[0.36, 0.34, -0.5, -0.2, 0.1], [0.43, 0.42, -0.26, -0.13, 0.03], [0.42, 0.44, 0, -0.07], [0.37, 0.41, 0.22, -0.04], [0.33, 0.37, 0.4, -0.03], [0.3, 0.34, 0.5, -0.02]];
    const R = rings.map(([rx, rz, y, dz, torn], p) => {
      const row = [];
      for (let s = 0; s <= n; s++) {
        const a = from + (to - from) * s / n, wave = 1 + 0.07 * Math.sin(s * 2.4 + p * 1.3) * Math.min(1, (rings.length - 1 - p) / 2);
        row.push(pushVert(g, Math.cos(a) * rx * wave, y + (torn ? torn * rag(s, n + 1) : 0), Math.sin(a) * rz * wave + dz));
      }
      return row;
    });
    for (let p = 0; p < R.length - 1; p++) for (let s = 0; s < n; s++) {
      const q = [R[p][s], R[p + 1][s], R[p + 1][s + 1], R[p][s + 1]];
      face(g, q, HAIR[s % 4]);
      face(g, q.slice().reverse(), HAIR[2]);
    }
    return g;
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
  const mantleGeometry = cached(() => {
    const g = geometry();
    lined(g, [[0.53, 0.36, 0.2, -0.05, 0.09], [0.5, 0.32, 0.33, -0.03], [0.44, 0.26, 0.46, -0.01], [0.31, 0.2, 0.535, 0], [0.16, 0.15, 0.57, 0]], 16, 0.012, OVER);
    return merge(g, rose(-0.2, 0.43, 0.25, 1.05), rose(-0.05, 0.37, 0.3, 0.9), rose(-0.32, 0.35, 0.22, 0.8), rose(0.12, 0.41, 0.27, 0.7, ["#77777d", "#55555a", "#99999f"]));
  });
  const robes = new Map();
  const robe = (k) => {
    const key = k.h + ":" + k.legH;
    if (!robes.has(key)) {
      const h = k.h, hem = -k.legH + 0.03 * h, g = geometry(), n = 16;
      lined(g, [[0.43 * h, 0.44 * h, hem, -0.06 * h, 0.035 * h], [0.38 * h, 0.37 * h, hem * 0.55, -0.03 * h], [0.31 * h, 0.275 * h, -0.1 * h, 0], [0.275 * h, 0.23 * h, 0.03 * h, 0], [0.265 * h, 0.22 * h, 0.14 * h, 0]], n, 0.012 * h);
      lined(g, [[0.4 * h, 0.4 * h, hem * 0.45, -0.07 * h, 0.1 * h], [0.34 * h, 0.31 * h, -0.08 * h, -0.02 * h], [0.285 * h, 0.24 * h, 0.04 * h, 0], [0.27 * h, 0.225 * h, 0.12 * h, 0]], n, 0.01 * h, OVER);
      robes.set(key, merge(g, lathe({ profile: [[0.268 * h, 0.05 * h], [0.29 * h, 0.06 * h], [0.268 * h, 0.075 * h]], segments: 12, color: "#4a4233" }),
        box({ w: 0.03 * h, h: 0.2 * h, d: 0.03 * h, color: "#4a4233", offset: { x: 0.09 * h, y: -0.04 * h, z: 0.25 * h } })));
    }
    return robes.get(key);
  };
  const sleeves = new Map();
  const sleeve = (h) => {
    if (!sleeves.has(h)) {
      const g = geometry();
      lined(g, [[0.17 * h, 0.24 * h, -0.07 * h, -0.1 * h, 0.05 * h], [0.15 * h, 0.18 * h, 0.07 * h, -0.05 * h], [0.11 * h, 0.115 * h, 0.21 * h, -0.01 * h], [0.09 * h, 0.09 * h, 0.3 * h, 0]], 10, 0.01 * h);
      sleeves.set(h, g);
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
  BL.characters.add({
    handle: "rules-without-rulers",
    display: "genXbtc",
    joined: 1789801750,
    lastCommit: 1789954043,
    look: { pixieDust: true, stoneAxe: true, hairless: true, bald: true, cleanShaven: true, noBrow: true, noPupils: true, face: "none", skin: BONE, hair: "#0b0b0d", fur: "#111113", height: 1.04 },
    voice: {
      poke: "POWER OVERWHELMING",
      idle: ["Shut up you larp", "Rules Without Rulers"]
    },
    dress: {
      club: (k) => ({ default: staff(k.h), rest: { x: 0, y: Math.PI / 2, z: 0.24 }, carry: { x: 0, y: Math.PI / 2, z: 0.95 } }),
      torso(k, v) { v.fill(0, 8, 0, 7, 0, 5, k.color("#141416")); },
      gear(k) {
        const u = k.u, a = BL.models.makeVox(), cloth = k.color("#141416"), hand = k.color(BONE);
        a.fill(0, 2, 2, 10, 0, 2, cloth);
        a.fill(0, 2, 0, 1, 0, 2, hand);
        k.parts.armR.geometry = k.parts.armL.geometry = k.vg(a, { x: -1.5 * u, y: -11 * u, z: -1.5 * u });
        const l = BL.models.makeVox();
        l.fill(0, 3, 2, 4, 0, 3, cloth);
        l.fill(0, 3, 0, 1, 0, 5, k.color("#08080a"));
        k.parts.legR.geometry = k.parts.legL.geometry = k.vg(l, { x: -2 * u, y: -5 * u, z: -2.5 * u });
      },
      skull(k, v) {
        v.fill(1, 5, 1, 6, 0, 4, k.color("#070708"));
        return true;
      },
      eyes(k, v) {
        const dark = k.color("#060607");
        for (const ex of [2, 4]) { v.set(ex, 4, 4, dark); k.eyeCells.push([ex, 4]); }
        k.lid = dark;
        return true;
      },
      headgear(k) {
        const h = k.h;
        addChild(k.parts.head, createNode({ scale: { x: h, y: h, z: h }, geometry: skullGeometry() }));
        addChild(k.parts.head, createNode({ scale: { x: h, y: h, z: h }, geometry: hairGeometry() }));
      },
      hatNodes(k) {
        const h = k.h;
        addChild(k.parts.head, createNode({ position: { x: 0, y: 0.455 * h, z: -0.01 * h }, rotation: { x: -0.07, y: 0, z: 0 }, scale: { x: h, y: h, z: h }, geometry: hatGeometry() }));
      },
      extras(k) {
        const h = k.h;
        addChild(k.root, createNode({ geometry: robe(k) }));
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
