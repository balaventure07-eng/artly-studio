/* Artly Studio: picture effects. Pure pixel work on plain arrays, no page needed.
   Comic: Kuwahara smoothing, palette mapping, Sobel ink lines, halftone dots, paper.
   Cinema: colour grade, fade, split tone, grain, vignette. */
(function (root) {
  'use strict';

  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lumOf = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  // Cheap stable noise in 0..1 for grain and paper.
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

  // ---------- Comic looks ----------
  const COMIC = {
    sunburst: {
      name: 'Sunburst yellow', note: 'Bright retro daytime panel',
      mode: 'palette', tint: '#f3d65a', tintAmt: 0.1, tintHi: 0.35, sat: 1.25,
      pal: ['#fbf3c8', '#f3e27a', '#e2b947', '#e48a3c', '#c4503a', '#e8b590', '#c98a62', '#8dbb5a', '#4f7a3a', '#9fc7c9', '#5b7f8a', '#c9a56a', '#6e4a2e', '#2a221b'],
      ink: '#1e1a16', inkAlpha: 1, defaults: { smooth: 3, ink: 55, shadow: 12, dots: 55, dotSize: 9, paper: 40 }
    },
    teal: {
      name: 'Teal night', note: 'Moody blue-green duotone',
      mode: 'ramp', ramp: ['#0b1d22', '#17414c', '#25697a', '#3f909c', '#7fbcc0', '#cfe6df'],
      ink: '#081418', inkAlpha: 1, defaults: { smooth: 3, ink: 60, shadow: 26, dots: 65, dotSize: 8, paper: 30 }
    },
    pulp: {
      name: 'Pulp sepia', note: 'Warm 50s print, greens and peach',
      mode: 'palette', tint: '#e0a46e', tintAmt: 0.14, sat: 1.1,
      pal: ['#f4e6c6', '#f2c9a0', '#e0a46e', '#c98a62', '#d8614e', '#b5583a', '#a9b59b', '#5f7d6a', '#2f5a4e', '#3f7a82', '#8a6a4a', '#5a3b28', '#241c16'],
      ink: '#1c1814', inkAlpha: 1, defaults: { smooth: 4, ink: 60, shadow: 12, dots: 45, dotSize: 7, paper: 55 }
    },
    pastel: {
      name: 'Sunday cartoon', note: 'Flat pastel cel colours',
      mode: 'cel', sat: 1.2, levels: 5, lift: 0.08,
      ink: '#3a2a24', inkAlpha: 0.85, defaults: { smooth: 5, ink: 45, shadow: 6, dots: 0, dotSize: 8, paper: 15 }
    },
    anime: {
      name: 'Soft anime', note: 'Clean sky blues and soft lines',
      mode: 'cel', sat: 1.3, levels: 6, lift: 0.06, sky: true,
      ink: '#2b3440', inkAlpha: 0.7, defaults: { smooth: 4, ink: 40, shadow: 4, dots: 0, dotSize: 8, paper: 8 }
    },
    pop: {
      name: 'Pop art', note: 'Loud primaries and big dots',
      mode: 'palette', tint: '#ffffff', tintAmt: 0, sat: 1.5,
      pal: ['#ffffff', '#fff3a8', '#f7e04b', '#f0a33a', '#f6c3a0', '#e63b2e', '#f28aa0', '#2f8fd8', '#7ec8f0', '#3aa35b', '#8fd18a', '#5a4fb0'],
      ink: '#111111', inkAlpha: 1, defaults: { smooth: 3, ink: 65, shadow: 10, dots: 80, dotSize: 12, paper: 10 }
    }
  };
  Object.values(COMIC).forEach((s) => {
    s.inkRGB = hex(s.ink);
    if (s.pal) s.palRGB = s.pal.map(hex);
    if (s.ramp) s.rampRGB = s.ramp.map(hex);
    if (s.tint) s.tintRGB = hex(s.tint);
  });

  // Edge-preserving smoothing with summed-area tables: each pixel takes the mean of the
  // calmest of its four quadrants. This flattens texture into painted shapes.
  function kuwahara(src, W, H, r) {
    const W1 = W + 1, N = W1 * (H + 1);
    const sR = new Float64Array(N), sG = new Float64Array(N), sB = new Float64Array(N), sL = new Float64Array(N), sQ = new Float64Array(N);
    for (let y = 0; y < H; y++) {
      let aR = 0, aG = 0, aB = 0, aL = 0, aQ = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, R = src[i], G = src[i + 1], B = src[i + 2], L = 0.299 * R + 0.587 * G + 0.114 * B;
        aR += R; aG += G; aB += B; aL += L; aQ += L * L;
        const o = (y + 1) * W1 + x + 1, u = y * W1 + x + 1;
        sR[o] = sR[u] + aR; sG[o] = sG[u] + aG; sB[o] = sB[u] + aB; sL[o] = sL[u] + aL; sQ[o] = sQ[u] + aQ;
      }
    }
    const out = new Uint8ClampedArray(W * H * 4);
    const box = (S, x0, y0, x1, y1) => S[(y1 + 1) * W1 + x1 + 1] - S[y0 * W1 + x1 + 1] - S[(y1 + 1) * W1 + x0] + S[y0 * W1 + x0];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let best = 1e18, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0, bn = 1;
        for (let q = 0; q < 4; q++) {
          const x0 = q & 1 ? x : Math.max(0, x - r), x1 = q & 1 ? Math.min(W - 1, x + r) : x;
          const y0 = q & 2 ? y : Math.max(0, y - r), y1 = q & 2 ? Math.min(H - 1, y + r) : y;
          const n = (x1 - x0 + 1) * (y1 - y0 + 1);
          const m = box(sL, x0, y0, x1, y1) / n, v = box(sQ, x0, y0, x1, y1) / n - m * m;
          if (v < best) { best = v; bx0 = x0; by0 = y0; bx1 = x1; by1 = y1; bn = n; }
        }
        const i = (y * W + x) * 4;
        out[i] = box(sR, bx0, by0, bx1, by1) / bn;
        out[i + 1] = box(sG, bx0, by0, bx1, by1) / bn;
        out[i + 2] = box(sB, bx0, by0, bx1, by1) / bn;
        out[i + 3] = 255;
      }
    }
    return out;
  }

  function rgb2hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
    return [h, mx ? d / mx : 0, mx];
  }
  function hsv2rgb(h, s, v) {
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }

  // Step 1 (at working size): smooth, recolour and find edges.
  // src: RGBA bytes of the photo already cropped to the working size.
  // Stretch dull photos so the darkest 1% is near black and the brightest 1% near white.
  function autoLevels(src) {
    const hist = new Uint32Array(256), n = src.length / 4;
    for (let i = 0; i < src.length; i += 4) hist[Math.round(lumOf(src[i], src[i + 1], src[i + 2]) * 255)]++;
    let lo = 0, hi = 255, acc = 0;
    for (; lo < 255; lo++) { acc += hist[lo]; if (acc > n * 0.01) break; }
    acc = 0;
    for (; hi > 0; hi--) { acc += hist[hi]; if (acc > n * 0.01) break; }
    const out = new Uint8ClampedArray(src.length);
    const k = hi - lo > 30 ? 245 / (hi - lo) : 1, off = hi - lo > 30 ? lo : 0;
    for (let i = 0; i < src.length; i += 4) {
      out[i] = (src[i] - off) * k + 5; out[i + 1] = (src[i + 1] - off) * k + 5; out[i + 2] = (src[i + 2] - off) * k + 5; out[i + 3] = 255;
    }
    return out;
  }

  function comicBase(src0, W, H, styleKey, smooth) {
    const s = COMIC[styleKey] || COMIC.sunburst;
    const src = autoLevels(src0);
    const sm = smooth > 0 ? kuwahara(src, W, H, Math.round(smooth)) : src;
    const col = new Uint8ClampedArray(W * H * 4);
    const L = new Float32Array(W * H);
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      let r = sm[i], g = sm[i + 1], b = sm[i + 2];
      const lum = lumOf(r, g, b);
      L[p] = lum;
      if (s.mode === 'ramp') {
        const t = clamp(Math.pow(lum, 0.9) * (s.rampRGB.length - 1), 0, s.rampRGB.length - 1);
        const k = Math.min(s.rampRGB.length - 1, Math.round(t)), c = s.rampRGB[k];
        r = c[0]; g = c[1]; b = c[2];
      } else if (s.mode === 'palette') {
        // Push colour, warm it, then snap to the nearest printed ink.
        const sat = s.sat;
        r = lum * 255 + (r - lum * 255) * sat; g = lum * 255 + (g - lum * 255) * sat; b = lum * 255 + (b - lum * 255) * sat;
        const ta = (s.tintAmt || 0) + (s.tintHi || 0) * lum * lum;
        if (ta) { r += (s.tintRGB[0] - r) * ta; g += (s.tintRGB[1] - g) * ta; b += (s.tintRGB[2] - b) * ta; }
        let best = 1e9, bc = s.palRGB[0];
        for (const c of s.palRGB) {
          const rm = (r + c[0]) / 2, dr = r - c[0], dg = g - c[1], db = b - c[2];
          const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
          if (d < best) { best = d; bc = c; }
        }
        r = bc[0]; g = bc[1]; b = bc[2];
      } else {
        // Cel shading: flat bands of value, brighter pastel colour.
        let [h, sa, v] = rgb2hsv(r, g, b);
        const lv = s.levels;
        v = Math.round(v * (lv - 1)) / (lv - 1);
        v = s.lift + v * (1 - s.lift);
        sa = clamp(sa * s.sat, 0, 1);
        if (s.sky && h > 185 && h < 250 && sa > 0.15) { sa = clamp(sa * 1.2, 0, 0.85); v = clamp(v * 1.08, 0, 1); }
        sa = Math.round(sa * 6) / 6;
        [r, g, b] = hsv2rgb(h, sa, v);
      }
      col[i] = r; col[i + 1] = g; col[i + 2] = b; col[i + 3] = 255;
    }
    // Sobel edges on the smoothed brightness.
    const edge = new Uint8ClampedArray(W * H * 4);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const p = y * W + x;
        const gx = L[p - W + 1] + 2 * L[p + 1] + L[p + W + 1] - L[p - W - 1] - 2 * L[p - 1] - L[p + W - 1];
        const gy = L[p + W - 1] + 2 * L[p + W] + L[p + W + 1] - L[p - W - 1] - 2 * L[p - W] - L[p - W + 1];
        const m = clamp(Math.sqrt(gx * gx + gy * gy) * 1.5, 0, 1) * 255;
        const i = p * 4; edge[i] = edge[i + 1] = edge[i + 2] = m; edge[i + 3] = 255;
      }
    }
    for (let i = 3; i < edge.length; i += 4) edge[i] = 255;
    return { col, edge };
  }

  // Step 2 (at output size): ink lines, solid shadows, halftone dots, paper.
  // col and edge are the step-1 maps already scaled up to W x H.
  function comicFinish(col, edge, W, H, styleKey, o) {
    const s = COMIC[styleKey] || COMIC.sunburst;
    const out = new Uint8ClampedArray(W * H * 4);
    const ink = s.inkRGB, ia = s.inkAlpha;
    const thr = 0.5 - o.ink * 0.0042;           // ink 0..100
    const shadowThr = o.shadow * 0.0045;         // shadow 0..100
    const dots = o.dots / 100, paper = o.paper / 100;
    const cell = Math.max(3, o.dotSize * (W / 1080));
    const ang = 0.26, ca = Math.cos(ang), sa = Math.sin(ang);
    const paperRGB = [239, 225, 185];
    const cx = W / 2, cy = H / 2, md = Math.sqrt(cx * cx + cy * cy);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        let r = col[i], g = col[i + 1], b = col[i + 2];
        const lum = lumOf(r, g, b);
        if (dots > 0) {
          const u = (x * ca + y * sa) / cell, v = (-x * sa + y * ca) / cell;
          const du = u - Math.floor(u) - 0.5, dv = v - Math.floor(v) - 0.5;
          const d = Math.sqrt(du * du + dv * dv);
          const rr = (0.16 + 0.42 * Math.sqrt(1 - lum)) * Math.min(1, dots * 1.4);
          if (d < rr) {
            const a = clamp((rr - d) * cell * 0.9, 0, 1) * (0.18 + 0.3 * dots);
            r -= r * a; g -= g * a; b -= b * a;
          }
        }
        // Ink: edges and deep shadows.
        const e = edge[i] / 255;
        let k = clamp((e - thr) / 0.07, 0, 1);
        if (lum < shadowThr) k = Math.max(k, clamp((shadowThr - lum) / 0.04, 0, 1));
        k *= ia;
        r += (ink[0] - r) * k; g += (ink[1] - g) * k; b += (ink[2] - b) * k;
        if (paper > 0) {
          const n = hash(x, y) - 0.5, n2 = hash(x >> 3, y >> 3) - 0.5;
          const pa = paper * 0.16;
          r += (paperRGB[0] - r) * pa * lum; g += (paperRGB[1] - g) * pa * lum; b += (paperRGB[2] - b) * pa * lum;
          const t = (n * 18 + n2 * 14) * paper;
          const dx = x - cx, dy = y - cy, vg = 1 - paper * 0.22 * Math.pow(Math.sqrt(dx * dx + dy * dy) / md, 2.2);
          r = (r + t) * vg; g = (g + t) * vg; b = (b + t * 0.8) * vg;
        }
        out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255;
      }
    }
    return out;
  }

  // ---------- Cinema grades ----------
  const GRADES = {
    natural: { name: 'Natural', sat: 1, warm: 0, con: 1, fade: 0, sh: null, hl: null, bw: false, grain: 12, vig: 15 },
    seventies: { name: 'Warm 70s', sat: 0.82, warm: 0.12, con: 0.94, fade: 0.55, sh: ['#1f3a2e', 0.22], hl: ['#f0c890', 0.16], bw: false, grain: 38, vig: 30 },
    tealorange: { name: 'Teal and orange', sat: 1.08, warm: 0.02, con: 1.1, fade: 0.1, sh: ['#0e5560', 0.3], hl: ['#f2a65a', 0.22], bw: false, grain: 16, vig: 28 },
    indie: { name: 'Muted indie', sat: 0.68, warm: -0.02, con: 0.9, fade: 0.45, sh: ['#2a3a3a', 0.15], hl: ['#e8f0dc', 0.18], bw: false, grain: 24, vig: 18 },
    golden: { name: 'Golden hour', sat: 1.06, warm: 0.2, con: 1.03, fade: 0.15, sh: ['#3a2418', 0.12], hl: ['#ffd08a', 0.22], bw: false, grain: 18, vig: 30 },
    night: { name: 'Night blue', sat: 0.8, warm: -0.16, con: 1.08, fade: 0.2, sh: ['#0b1c3a', 0.32], hl: ['#bcd4f0', 0.1], bw: false, grain: 28, vig: 40 },
    noir: { name: 'Noir', sat: 0, warm: 0, con: 1.28, fade: 0.15, sh: null, hl: null, bw: true, grain: 42, vig: 48 }
  };
  Object.values(GRADES).forEach((g) => { if (g.sh) g.shRGB = hex(g.sh[0]); if (g.hl) g.hlRGB = hex(g.hl[0]); });

  // src: RGBA bytes at output size. rect: the picture area (inside any bars).
  function cinema(src, W, H, key, o) {
    const g = GRADES[key] || GRADES.natural;
    const out = new Uint8ClampedArray(src.length);
    const I = o.strength / 100, grain = o.grain / 100, vig = o.vig / 100, fade = o.fade / 100;
    const cx = W / 2, cy = H / 2, md = Math.sqrt(cx * cx + cy * cy);
    const gs = Math.max(1, Math.round(W / 720));
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const R0 = src[i], G0 = src[i + 1], B0 = src[i + 2];
        let r = R0, gg = G0, b = B0;
        r += g.warm * 40; b -= g.warm * 40; gg += g.warm * 6;
        r = (r - 128) * g.con + 128; gg = (gg - 128) * g.con + 128; b = (b - 128) * g.con + 128;
        let l = lumOf(clamp(r, 0, 255), clamp(gg, 0, 255), clamp(b, 0, 255));
        if (g.bw) { const v = l * 255; r = v + 3; gg = v; b = v - 3; }
        else { const v = l * 255; r = v + (r - v) * g.sat; gg = v + (gg - v) * g.sat; b = v + (b - v) * g.sat; }
        if (g.sh) { const w = Math.pow(1 - l, 2) * g.sh[1] * 1.6; r += (g.shRGB[0] - r) * w; gg += (g.shRGB[1] - gg) * w; b += (g.shRGB[2] - b) * w; }
        if (g.hl) { const w = l * l * g.hl[1]; r += (g.hlRGB[0] - r) * w; gg += (g.hlRGB[1] - gg) * w; b += (g.hlRGB[2] - b) * w; }
        // Grade strength, then the shared film touches.
        r = R0 + (r - R0) * I; gg = G0 + (gg - G0) * I; b = B0 + (b - B0) * I;
        const f = (g.fade * 0.5 + fade * 0.5) * 0.3;
        r = 255 * f * 0.6 + r * (1 - f); gg = 255 * f * 0.6 + gg * (1 - f); b = 255 * f * 0.62 + b * (1 - f);
        if (vig > 0) { const dx = x - cx, dy = y - cy, t = Math.sqrt(dx * dx + dy * dy) / md; const m = 1 - vig * 0.75 * t * t * t; r *= m; gg *= m; b *= m; }
        if (grain > 0) { const n = (hash((x / gs) | 0, (y / gs) | 0) - 0.5) * grain * 70; r += n; gg += n; b += n; }
        out[i] = r; out[i + 1] = gg; out[i + 2] = b; out[i + 3] = 255;
      }
    }
    return out;
  }

  // Black and white for photo-backed quote cards.
  function mono(src, dim) {
    const out = new Uint8ClampedArray(src.length);
    for (let i = 0; i < src.length; i += 4) {
      const v = lumOf(src[i], src[i + 1], src[i + 2]) * 255 * (1 - dim);
      out[i] = out[i + 1] = out[i + 2] = v; out[i + 3] = 255;
    }
    return out;
  }

  root.ArtlyCore = { COMIC, GRADES, comicBase, comicFinish, cinema, mono, hex };
})(typeof window !== 'undefined' ? window : globalThis);
