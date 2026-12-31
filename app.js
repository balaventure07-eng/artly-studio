/* Artly Studio: page logic. Drawing happens on canvases in the viewer's browser. */
{
  const C = window.ArtlyCore;
  const $ = (id) => document.getElementById(id);
  const KEY = 'artly-studio-v1';
  const SIZES = { square: [1080, 1080], portrait: [1080, 1350] };
  const PREVIEW = 0.75;

  // ---------- state ----------
  const DEFAULT = {
    mode: 'comic', size: 'portrait', handle: '',
    logo: { v: 2, comic: true, cinema: true, quote: true, pos: 'tl', size: 12, opacity: 100 },
    crop: { zoom: 100, x: 0, y: 0 },
    comic: Object.assign({ look: 'sunburst', cap: 'thought', text: "It's early. I know what would calm me down. A quiet walk above the clouds.", hi: 'calm', size: 62, width: 70, tail: 25, caps: true, frame: true, tx: 0.5, ty: 0.17 }, C.COMIC.sunburst.defaults),
    cinema: { grade: 'seventies', strength: 100, grain: 38, vig: 30, fade: 55, bars: 'none', inbar: false, text: 'Some evenings ask nothing of you.\nJust stay a little longer.', style: 'classic', pos: 'bottom', size: 52, tx: 0.5, ty: 0.86 },
    quote: { bg: 'black', layout: 'centre', font: 'Crimson Pro', text: 'Not every quiet day is a lost one. Some of them are how you heal.', author: '', hi: 'how you heal', hiStyle: 'underline', size: 84, dim: 55 }
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const merge = (base, add) => { const o = clone(base); if (add && typeof add === 'object') for (const k of Object.keys(o)) { if (add[k] === undefined) continue; o[k] = (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? Object.assign(o[k], add[k]) : add[k]; } return o; };
  let S = clone(DEFAULT);
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off */ } }
  };
  const save = () => LS.set(KEY, S);

  // ---------- theme ----------
  const SUN = '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>';
  const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const paintTheme = () => { $('themeIcon').innerHTML = isDark() ? SUN : MOON; };
  { const t = LS.get('artly-theme', ''); if (t) document.documentElement.dataset.theme = t; paintTheme(); }
  $('theme').addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; LS.set('artly-theme', t); paintTheme(); });

  // ---------- photo ----------
  let photo = null, photoId = 0, isSample = true;
  function sampleScene() {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 1600;
    const x = c.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, 1050); sky.addColorStop(0, '#6fa8c9'); sky.addColorStop(0.6, '#bcd7dc'); sky.addColorStop(1, '#f2d7a6');
    x.fillStyle = sky; x.fillRect(0, 0, 1400, 1600);
    const sun = x.createRadialGradient(1050, 620, 10, 1050, 620, 260); sun.addColorStop(0, 'rgba(255,236,170,1)'); sun.addColorStop(0.25, 'rgba(255,214,120,.9)'); sun.addColorStop(1, 'rgba(255,214,120,0)');
    x.fillStyle = sun; x.fillRect(700, 300, 700, 700);
    x.fillStyle = '#fff4cf'; x.beginPath(); x.arc(1050, 620, 70, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.85)';
    [[260, 330, 1], [620, 230, 0.8], [1180, 300, 0.9], [420, 520, 0.6]].forEach(([cx, cy, k]) => { for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(cx + (i - 2.5) * 55 * k, cy + Math.sin(i * 1.7) * 18 * k, 80 * k, 48 * k, 0, 0, 7); x.fill(); } });
    x.fillStyle = '#7f9e86'; x.beginPath(); x.moveTo(0, 980); x.bezierCurveTo(300, 860, 600, 940, 900, 880); x.bezierCurveTo(1100, 840, 1300, 900, 1400, 870); x.lineTo(1400, 1600); x.lineTo(0, 1600); x.fill();
    // little house
    x.fillStyle = '#d9b27c'; x.fillRect(170, 820, 260, 170);
    x.fillStyle = '#b5503a'; x.beginPath(); x.moveTo(140, 830); x.lineTo(300, 700); x.lineTo(460, 830); x.fill();
    x.fillStyle = '#3b4a52'; x.fillRect(220, 870, 60, 60); x.fillRect(330, 880, 55, 110);
    // tree
    x.fillStyle = '#5a3b28'; x.fillRect(1180, 760, 34, 240);
    x.fillStyle = '#4f7a3a'; [[1197, 700, 120], [1130, 760, 90], [1265, 765, 95]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
    // near hill
    const g = x.createLinearGradient(0, 1000, 0, 1600); g.addColorStop(0, '#6f9a45'); g.addColorStop(1, '#3f6a2e');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 1120); x.bezierCurveTo(400, 1010, 900, 1040, 1400, 1110); x.lineTo(1400, 1600); x.lineTo(0, 1600); x.fill();
    x.strokeStyle = 'rgba(30,60,20,.5)'; x.lineWidth = 4;
    for (let i = 0; i < 160; i++) { const gx = (i * 97) % 1400, gy = 1150 + ((i * 53) % 430); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + 6, gy - 30); x.stroke(); }
    // person sitting, seen from behind
    x.fillStyle = '#2c2f3a'; x.beginPath(); x.ellipse(700, 1170, 120, 60, 0, 0, 7); x.fill();
    x.fillStyle = '#c98a62'; x.beginPath(); x.arc(700, 990, 58, 0, 7); x.fill();
    x.fillStyle = '#2a2018'; x.beginPath(); x.arc(700, 975, 60, Math.PI, 0); x.fill();
    x.fillStyle = '#b5503a'; x.beginPath(); x.moveTo(620, 1050); x.quadraticCurveTo(700, 1030, 780, 1050); x.lineTo(800, 1170); x.lineTo(600, 1170); x.fill();
    return c;
  }
  function setPhoto(c, sample) {
    photo = c; photoId++; isSample = !!sample; baseCache = null; finCache = null; cineCache = null; monoCache = null;
    msg(sample ? 'Sample scene. Choose your own photo to begin.' : 'Photo ready.');
    render();
  }
  function loadFile(f) {
    if (!f || !/^image\//.test(f.type || 'image/')) { msg('That file is not a picture.', true); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      S.crop = { zoom: 100, x: 0, y: 0 }; syncInputs(); save();
      setPhoto(c, false);
    };
    im.onerror = () => { URL.revokeObjectURL(url); msg('This picture could not be opened. Try a JPEG or PNG.', true); };
    im.src = url;
  }
  $('photo').addEventListener('change', (e) => { loadFile(e.target.files[0]); e.target.value = ''; });
  $('sample').addEventListener('click', () => setPhoto(sampleScene(), true));
  const frame = $('frame');
  frame.addEventListener('dragover', (e) => { e.preventDefault(); frame.classList.add('over'); });
  frame.addEventListener('dragleave', () => frame.classList.remove('over'));
  frame.addEventListener('drop', (e) => { e.preventDefault(); frame.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
  document.addEventListener('paste', (e) => { const it = [...(e.clipboardData ? e.clipboardData.items : [])].find((i) => i.type.startsWith('image/')); if (it) { e.preventDefault(); loadFile(it.getAsFile()); } });

  // Draws the photo to fill a box, with zoom and pan.
  function cover(ctx, x, y, w, h) {
    const k = Math.max(w / photo.width, h / photo.height) * (S.crop.zoom / 100);
    const dw = photo.width * k, dh = photo.height * k;
    const ox = (dw - w) / 2, oy = (dh - h) / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, x - ox - ox * (S.crop.x / 100), y - oy - oy * (S.crop.y / 100), dw, dh);
    ctx.restore();
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const putBytes = (c, bytes) => { const x = c.getContext('2d'); const d = x.createImageData(c.width, c.height); d.data.set(bytes); x.putImageData(d, 0, 0); return c; };

  // ---------- text layout ----------
  const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
  function words(text, hi) {
    const paras = String(text || '').split('\n').map((p) => p.split(/\s+/).filter(Boolean));
    const flat = []; paras.forEach((p, pi) => p.forEach((t) => flat.push({ t, p: pi, hi: false })));
    const hw = String(hi || '').split(/\s+/).map(norm).filter(Boolean);
    if (hw.length) for (let i = 0; i + hw.length <= flat.length; i++) { if (hw.every((h, j) => norm(flat[i + j].t) === h)) for (let j = 0; j < hw.length; j++) flat[i + j].hi = true; }
    return flat;
  }
  function layout(ctx, flat, fontN, fontH, maxW) {
    const lines = []; let cur = null, lastP = -1;
    ctx.font = fontN; const sp = ctx.measureText(' ').width;
    for (const w of flat) {
      ctx.font = w.hi ? fontH : fontN;
      const ww = ctx.measureText(w.t).width;
      if (!cur || w.p !== lastP || (cur.items.length && cur.w + sp + ww > maxW)) { cur = { items: [], w: 0 }; lines.push(cur); }
      if (cur.items.length) cur.w += sp;
      cur.items.push({ t: w.t, hi: w.hi, w: ww, x: cur.w }); cur.w += ww; lastP = w.p;
    }
    return { lines, sp, maxLine: Math.max(0, ...lines.map((l) => l.w)) };
  }
  // Largest size from start down to min where the text fits the box.
  function fit(ctx, flat, fonts, maxW, maxH, start, min, lh) {
    let size = start, L;
    for (; size >= min; size -= Math.max(1, size * 0.04)) {
      const f = fonts(size); L = layout(ctx, flat, f[0], f[1], maxW);
      if (L.lines.length * size * lh <= maxH && L.maxLine <= maxW) break;
    }
    size = Math.max(size, min); const f = fonts(size);
    L = layout(ctx, flat, f[0], f[1], maxW);
    return Object.assign(L, { size, lineH: size * lh, fonts: f, h: L.lines.length * size * lh });
  }
  // Paints laid-out lines centred on cy. align: center or left (x is the left edge then).
  function paint(ctx, L, x, cy, align, word) {
    const top = cy - L.h / 2;
    ctx.textBaseline = 'middle';
    L.lines.forEach((ln, i) => {
      const y = top + L.lineH * (i + 0.5);
      const x0 = align === 'left' ? x : x - ln.w / 2;
      ln.items.forEach((it) => { ctx.font = it.hi ? L.fonts[1] : L.fonts[0]; word(it, x0 + it.x, y, ln); });
    });
  }
  let textBox = null; // where the movable words were drawn, as fractions of the picture

  // ---------- comic ----------
  let baseCache = null, finCache = null;
  function comicBaseMaps(W, H) {
    const c = S.comic, pw = 540, ph = Math.round(540 * H / W);
    const key = [photoId, S.size, S.crop.zoom, S.crop.x, S.crop.y, c.look, c.smooth].join('|');
    if (baseCache && baseCache.key === key) return baseCache;
    const pc = mk(pw, ph); cover(pc.getContext('2d'), 0, 0, pw, ph);
    const b = C.comicBase(pc.getContext('2d').getImageData(0, 0, pw, ph).data, pw, ph, c.look, c.smooth);
    baseCache = { key, col: putBytes(mk(pw, ph), b.col), edge: putBytes(mk(pw, ph), b.edge) };
    finCache = null;
    return baseCache;
  }
  function comicPicture(W, H) {
    const c = S.comic, b = comicBaseMaps(W, H);
    const key = [b.key, W, c.ink, c.shadow, c.dots, c.dotSize, c.paper].join('|');
    if (finCache && finCache.key === key) return finCache.canvas;
    const t = mk(W, H), x = t.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(b.col, 0, 0, W, H); const col = x.getImageData(0, 0, W, H).data;
    x.drawImage(b.edge, 0, 0, W, H); const edge = x.getImageData(0, 0, W, H).data;
    putBytes(t, C.comicFinish(col, edge, W, H, c.look, c));
    finCache = { key, canvas: t };
    return t;
  }
  function cloudPath(ctx, cx, cy, rx, ry, k) {
    const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const br = Math.max(10 * k, Math.min(rx, ry) * 0.42);
    const n = Math.max(8, Math.round(per / (br * 1.25)));
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a), br * (0.82 + 0.3 * ((i * 7919) % 13) / 13)]); }
    return pts;
  }
  function drawComicWords(ctx, W, H, k) {
    const c = S.comic;
    textBox = null;
    if (c.cap === 'none' || !String(c.text).trim()) return;
    const text = c.caps && c.cap !== 'subtitle' ? c.text.toUpperCase() : c.text;
    const hi = c.caps && c.cap !== 'subtitle' ? c.hi.toUpperCase() : c.hi;
    const flat = words(text, hi);
    const comicFont = (s) => [`700 ${s}px "Comic Neue", "Comic Sans MS", cursive`, `italic 700 ${s * 1.08}px "Comic Neue", "Comic Sans MS", cursive`];
    const subFont = (s) => [`500 ${s}px "Source Sans 3", Arial, sans-serif`, `italic 600 ${s}px "Source Sans 3", Arial, sans-serif`];
    const bigFont = (s) => [`700 ${s}px "Source Sans 3", Arial, sans-serif`, `italic 700 ${s}px "Source Sans 3", Arial, sans-serif`];
    const ink = '#15120f', lw = Math.max(2, 4 * k);
    let cx = c.tx * W, cy = c.ty * H;
    const maxW = (c.width / 100) * W;

    if (c.cap === 'subtitle' || c.cap === 'center') {
      const big = c.cap === 'center';
      const L = fit(ctx, flat, big ? bigFont : subFont, W * 0.88, H * 0.42, c.size * k * (big ? 1.1 : 0.85), 16 * k, 1.18);
      cx = W / 2; cy = Math.min(H - L.h / 2 - 20 * k, Math.max(L.h / 2 + 20 * k, cy));
      ctx.lineJoin = 'round';
      paint(ctx, L, cx, cy, 'center', (it, x, y) => {
        ctx.lineWidth = L.size * (big ? 0.2 : 0.12); ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.textAlign = 'left'; ctx.strokeText(it.t, x, y);
        ctx.fillStyle = it.hi ? '#fff2a8' : '#ffffff'; ctx.fillText(it.t, x, y);
      });
      textBox = { x: (cx - L.maxLine / 2) / W, y: (cy - L.h / 2) / H, w: L.maxLine / W, h: L.h / H };
      return;
    }

    const pad = (c.cap === 'box' ? 18 : 26) * k;
    const L = fit(ctx, flat, comicFont, maxW - pad * 2, H * 0.4, c.size * k * 0.75, 14 * k, 1.16);
    let bw = L.maxLine + pad * 2, bh = L.h + pad * (c.cap === 'box' ? 1.6 : 1.5);
    const m = 18 * k + (c.frame ? 14 * k : 0);
    const bumpRoom = c.cap === 'thought' ? Math.min(bw, bh) * 0.25 : c.cap === 'speech' ? Math.max(bw * 0.07, bh * 0.1) : 0;
    cx = Math.min(W - bw / 2 - m - bumpRoom, Math.max(bw / 2 + m + bumpRoom, cx));
    // Keep the bubble below a logo placed along the top edge.
    const lg = S.logo, logoTop = lg.comic && lg.pos[0] === 't' ? W * 0.07 + W * (lg.size / 100) * 0.8 + 6 * k : 0;
    cy = Math.min(H - bh / 2 - m - bumpRoom, Math.max(bh / 2 + Math.max(m, logoTop) + bumpRoom, cy));
    const tailX = cx + (c.tail / 100) * W * 0.3, tailY = cy + bh / 2 + H * 0.13;

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (c.cap === 'box') {
      ctx.fillStyle = '#f6e7a1'; ctx.strokeStyle = ink; ctx.lineWidth = lw;
      ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh); ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);
    } else if (c.cap === 'speech') {
      const rx = bw / 2 * 1.12, ry = bh / 2 * 1.18;
      const shape = () => {
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        const a = Math.atan2(tailY - cy, tailX - cx), s = 0.22;
        ctx.moveTo(cx + rx * 0.9 * Math.cos(a - s), cy + ry * 0.9 * Math.sin(a - s)); ctx.lineTo(tailX, tailY); ctx.lineTo(cx + rx * 0.9 * Math.cos(a + s), cy + ry * 0.9 * Math.sin(a + s)); ctx.closePath();
      };
      ctx.strokeStyle = ink; ctx.lineWidth = lw * 2; shape(); ctx.stroke();
      ctx.fillStyle = '#fffdf6'; shape(); ctx.fill();
    } else {
      const rx = bw / 2 * 1.02, ry = bh / 2 * 1.02;
      const pts = cloudPath(ctx, cx, cy, rx, ry, k);
      const a = Math.atan2(tailY - cy, tailX - cx);
      const ex = cx + (rx + 6 * k) * Math.cos(a), ey = cy + (ry + 6 * k) * Math.sin(a);
      const trail = [0.55, 0.36, 0.22].map((t, i) => { const f = 0.3 + i * 0.32; return [ex + (tailX - ex) * f, ey + (tailY - ey) * f, Math.min(rx, ry) * t * 0.5]; });
      ctx.strokeStyle = ink; ctx.lineWidth = lw * 2;
      pts.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); });
      ctx.fillStyle = '#fffdf6';
      pts.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = lw;
      trail.forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    }
    ctx.fillStyle = ink; ctx.textAlign = 'left';
    paint(ctx, L, c.cap === 'box' ? cx - bw / 2 + pad : cx, cy, c.cap === 'box' ? 'left' : 'center', (it, x, y) => ctx.fillText(it.t, x, y));
    textBox = { x: (cx - bw / 2) / W, y: (cy - bh / 2) / H, w: bw / W, h: bh / H };
  }
  function drawComic(ctx, W, H, k) {
    ctx.drawImage(comicPicture(W, H), 0, 0);
    if (S.comic.frame) { const b = 12 * k; ctx.strokeStyle = '#15120f'; ctx.lineWidth = b * 2; ctx.strokeRect(0, 0, W, H); }
    drawComicWords(ctx, W, H, k);
  }

  // ---------- cinema ----------
  let cineCache = null;
  function barsOf(W, H) {
    const b = S.cinema.bars;
    if (b === 'none') return 0;
    if (b === 'thin') return Math.round(H * 0.07);
    const r = b === 'wide' ? 1.85 : 2.39;
    return Math.max(0, Math.round((H - W / r) / 2));
  }
  function cinemaPicture(W, H) {
    const m = S.cinema, bar = barsOf(W, H);
    const key = [photoId, S.size, W, S.crop.zoom, S.crop.x, S.crop.y, m.grade, m.strength, m.grain, m.vig, m.fade, bar].join('|');
    if (cineCache && cineCache.key === key) return cineCache.canvas;
    const t = mk(W, H), x = t.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const ih = H - bar * 2;
    const p = mk(W, ih); cover(p.getContext('2d'), 0, 0, W, ih);
    putBytes(p, C.cinema(p.getContext('2d').getImageData(0, 0, W, ih).data, W, ih, m.grade, m));
    x.drawImage(p, 0, bar);
    cineCache = { key, canvas: t };
    return t;
  }
  function drawCinema(ctx, W, H, k) {
    const m = S.cinema;
    ctx.drawImage(cinemaPicture(W, H), 0, 0);
    textBox = null;
    if (!String(m.text).trim()) return;
    const bar = barsOf(W, H);
    const st = m.style;
    const fonts = (s) => st === 'italic' ? [`italic 500 ${s}px "Source Sans 3", Arial, sans-serif`, `italic 700 ${s}px "Source Sans 3", Arial, sans-serif`]
      : [`${st === 'bold' ? 700 : 500} ${s}px "Source Sans 3", Arial, sans-serif`, `italic ${st === 'bold' ? 700 : 600} ${s}px "Source Sans 3", Arial, sans-serif`];
    const inBar = m.inbar && bar > 40 * k;
    const L = fit(ctx, words(m.text, ''), fonts, W * 0.86, inBar ? bar * 0.86 : H * 0.36, m.size * k, 14 * k, 1.2);
    let cy;
    if (inBar) cy = H - bar / 2;
    else {
      cy = m.ty * H;
      const lo = bar + L.h / 2 + 16 * k, hi = H - bar - L.h / 2 - 16 * k;
      cy = Math.min(hi, Math.max(lo, cy));
    }
    const fill = st === 'yellow' ? '#f6e66a' : '#ffffff';
    ctx.lineJoin = 'round'; ctx.textAlign = 'left';
    paint(ctx, L, W / 2, cy, 'center', (it, x, y) => {
      if (st === 'bold') { ctx.lineWidth = L.size * 0.2; ctx.strokeStyle = '#000'; ctx.strokeText(it.t, x, y); }
      else { ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = L.size * 0.14; ctx.lineWidth = Math.max(1.5, L.size * 0.06); ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(it.t, x, y); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
      ctx.fillStyle = fill; ctx.fillText(it.t, x, y);
    });
    textBox = inBar ? null : { x: (W / 2 - L.maxLine / 2) / W, y: (cy - L.h / 2) / H, w: L.maxLine / W, h: L.h / H };
  }

  // ---------- quote ----------
  let monoCache = null;
  const QBG = {
    black: { name: 'Black', fill: '#0e0e0e', ink: '#f1efe9', mute: '#8f8c85', gold: '#d9b45a' },
    grey: { name: 'Light grey', fill: '#e5e4e0', ink: '#151515', mute: '#6a6965', gold: '#8a6414' },
    graphite: { name: 'Graphite', fill: '#262729', ink: '#eceae4', mute: '#97958f', gold: '#d9b45a' },
    photo: { name: 'Photo in black and white', fill: '#111', ink: '#f4f2ec', mute: '#c9c6bf', gold: '#e2c06a' }
  };
  function drawQuote(ctx, W, H, k) {
    const q = S.quote, bg = QBG[q.bg] || QBG.black;
    ctx.fillStyle = bg.fill; ctx.fillRect(0, 0, W, H);
    if (q.bg === 'photo' && photo) {
      const key = [photoId, S.size, W, S.crop.zoom, S.crop.x, S.crop.y, q.dim].join('|');
      if (!monoCache || monoCache.key !== key) {
        const p = mk(W, H); cover(p.getContext('2d'), 0, 0, W, H);
        putBytes(p, C.mono(p.getContext('2d').getImageData(0, 0, W, H).data, q.dim / 100));
        monoCache = { key, canvas: p };
      }
      ctx.drawImage(monoCache.canvas, 0, 0);
    }
    textBox = null;
    const face = `"${q.font}", Georgia, serif`;
    const fonts = (s) => [`500 ${s}px ${face}`, `${q.hiStyle === 'italic' ? 'italic ' : ''}500 ${s}px ${face}`];
    const lay = q.layout;
    const boxW = W * (lay === 'left' ? 0.7 : lay === 'frame' ? 0.68 : 0.76);
    const L = fit(ctx, words(q.text, q.hi), fonts, boxW, H * 0.56, q.size * k, 26 * k, 1.3);
    const authorH = q.author.trim() ? 70 * k : 0;
    const cy = H * (lay === 'frame' ? 0.47 : 0.48) - authorH / 2;
    const left = lay === 'left' ? W * 0.15 : W / 2;
    ctx.textAlign = 'left';
    paint(ctx, L, left, cy, lay === 'left' ? 'left' : 'center', (it, x, y) => {
      ctx.fillStyle = it.hi && q.hiStyle === 'gold' ? bg.gold : bg.ink;
      ctx.fillText(it.t, x, y);
      if (it.hi && q.hiStyle === 'underline') {
        ctx.fillStyle = bg.ink;
        ctx.fillRect(x, y + L.size * 0.5, it.w, Math.max(1.5, 2 * k));
      }
    });
    // Join underline gaps between stressed words on the same line.
    if (q.hiStyle === 'underline') {
      const top = cy - L.h / 2;
      L.lines.forEach((ln, i) => {
        const y = top + L.lineH * (i + 0.5) + L.size * 0.5, x0 = lay === 'left' ? left : left - ln.w / 2;
        for (let j = 0; j + 1 < ln.items.length; j++) if (ln.items[j].hi && ln.items[j + 1].hi) { ctx.fillStyle = bg.ink; ctx.fillRect(x0 + ln.items[j].x + ln.items[j].w, y, L.sp, Math.max(1.5, 2 * k)); }
      });
    }
    const bottom = cy + L.h / 2;
    ctx.fillStyle = bg.mute;
    if (lay === 'left') ctx.fillRect(left - 30 * k, cy - L.h / 2 + L.lineH * 0.2, Math.max(1.5, 2 * k), L.h - L.lineH * 0.4 + authorH);
    if (lay === 'frame') { ctx.strokeStyle = bg.mute; ctx.lineWidth = Math.max(1, 1.5 * k); const m = W * 0.06; ctx.strokeRect(m, m, W - m * 2, H - m * 2); }
    if (lay === 'centre') ctx.fillRect(W / 2 - 18 * k, bottom + 28 * k, 36 * k, Math.max(1.5, 2 * k));
    if (authorH) {
      ctx.font = `500 ${30 * k}px "Source Sans 3", Arial, sans-serif`; ctx.fillStyle = bg.mute; ctx.textBaseline = 'middle';
      const ay = bottom + (lay === 'centre' ? 72 : 46) * k;
      if (lay === 'left') { ctx.textAlign = 'left'; ctx.fillText(q.author.trim(), left, ay); }
      else { ctx.textAlign = 'center'; ctx.fillText(q.author.trim(), W / 2, ay); }
      ctx.textAlign = 'left';
    }
  }

  // ---------- handle ----------
  function drawHandle(ctx, W, H, k) {
    const h = S.handle.trim(); if (!h) return;
    ctx.font = `600 ${24 * k}px "Source Sans 3", Arial, sans-serif`; ctx.textBaseline = 'alphabetic';
    let x = W - 30 * k, y = H - 28 * k, align = 'right', color = 'rgba(255,255,255,.82)', shadow = true;
    if (S.mode === 'quote') {
      align = 'center'; x = W / 2; shadow = false;
      const bg = QBG[S.quote.bg] || QBG.black; color = bg.mute;
      y = S.quote.layout === 'frame' ? H - W * 0.06 - 22 * k : H - 44 * k;
    } else if (S.mode === 'cinema') { const b = barsOf(W, H); if (b > 34 * k && !S.cinema.inbar) { y = H - b / 2 + 8 * k; shadow = false; color = 'rgba(255,255,255,.7)'; } }
    else if (S.comic.frame) { x -= 12 * k; y -= 12 * k; }
    ctx.textAlign = align;
    if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 6 * k; }
    ctx.fillStyle = color; ctx.fillText(h, x, y);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.textAlign = 'left';
  }


  // ---------- logo ----------
  const LOGO_KEY = 'artly-logo-v1';
  let logoImg = null; // a logo he swapped in; null means the built-in one
  const brandLogo = { dark: null, light: null };
  if (window.ARTLY_LOGO) ['dark', 'light'].forEach((k) => { const im = new Image(); im.onload = () => { brandLogo[k] = im; render(); }; im.src = window.ARTLY_LOGO[k]; });
  function setLogoState() { $('logoState').textContent = logoImg ? 'Your own logo, saved on this device' : 'Built-in logo'; $('logoRemove').hidden = !logoImg; }
  function useLogo(url) {
    if (!url) { logoImg = null; setLogoState(); render(); return; }
    const im = new Image();
    im.onload = () => { logoImg = im; setLogoState(); render(); };
    im.onerror = () => { logoImg = null; setLogoState(); };
    im.src = url;
  }
  $('logoFile').addEventListener('change', (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f || !/^image\//.test(f.type || 'image/')) { msg('That file is not a picture.', true); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      // Kept small so it fits in the device's saved data.
      const k = Math.min(1, 600 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = mk(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k)));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const data = c.toDataURL('image/png');
      try { localStorage.setItem(LOGO_KEY, data); } catch (err) { msg('The logo is on for now, but this device would not save it for next time.', true); }
      useLogo(data); msg('Logo added.');
    };
    im.onerror = () => { URL.revokeObjectURL(url); msg('This logo could not be opened. Try a PNG or JPEG.', true); };
    im.src = url;
  });
  $('logoRemove').addEventListener('click', () => { try { localStorage.removeItem(LOGO_KEY); } catch (e) { /* storage off */ } useLogo(null); msg('Back to the built-in logo.'); });
  function drawLogo(ctx, W, H, k) {
    const L = S.logo;
    // Light grey quote cards take the dark-ink version, everything else the white-and-red one.
    const light = S.mode === 'quote' && S.quote.bg === 'grey';
    const img = logoImg || brandLogo[light ? 'light' : 'dark'];
    if (!img || !L[S.mode]) return;
    const w = W * (L.size / 100), h = w * (img.naturalHeight || img.height) / (img.naturalWidth || img.width);
    let m = W * 0.07;
    if (S.mode === 'comic' && S.comic.frame) m += 12 * k;
    if (S.mode === 'quote' && S.quote.layout === 'frame') m = W * 0.06 + 24 * k;
    let top = m, bot = H - m - h;
    if (S.mode === 'cinema') { const b = barsOf(W, H); if (b > h + 16 * k) { top = (b - h) / 2; bot = H - b + (b - h) / 2; } else if (b) { top = b + m * 0.6; bot = H - b - h - m * 0.6; } }
    // Keep clear of the handle, which sits bottom right (or bottom centre on quote cards).
    const handleOn = !!S.handle.trim();
    if (handleOn && ((S.mode !== 'quote' && L.pos === 'br') || (S.mode === 'quote' && L.pos === 'bc'))) bot -= 40 * k;
    const x = L.pos[1] === 'l' ? m : L.pos[1] === 'r' ? W - m - w : (W - w) / 2;
    const y = L.pos[0] === 't' ? top : bot;
    ctx.save(); ctx.globalAlpha = L.opacity / 100; ctx.imageSmoothingQuality = 'high';
    // A soft shadow keeps the logo readable on busy photos.
    if (S.mode !== 'quote') { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8 * k; }
    ctx.drawImage(img, x, y, w, h); ctx.restore();
  }

  // ---------- render ----------
  const view = $('view');
  function draw(canvas, scale) {
    const [w0, h0] = SIZES[S.size];
    const W = Math.round(w0 * scale), H = Math.round(h0 * scale), k = W / 1080;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'comic') drawComic(ctx, W, H, k);
    else if (S.mode === 'cinema') drawCinema(ctx, W, H, k);
    else drawQuote(ctx, W, H, k);
    drawHandle(ctx, W, H, k);
    drawLogo(ctx, W, H, k);
  }
  let pending = 0;
  function render() {
    if (!photo) return;
    cancelAnimationFrame(pending);
    $('busy').classList.add('on');
    pending = requestAnimationFrame(() => setTimeout(() => {
      try { draw(view, PREVIEW); } catch (e) { msg('Something went wrong drawing this picture: ' + (e && e.message), true); }
      $('busy').classList.remove('on');
    }, 0));
  }
  let tmr = 0;
  const later = () => { clearTimeout(tmr); tmr = setTimeout(render, 110); };

  // ---------- messages ----------
  function msg(t, err) { const o = $('out'); o.textContent = t; o.className = err ? 'out err' : 'out'; }

  // ---------- controls ----------
  const swatch = (s) => s.mode === 'ramp' ? `linear-gradient(135deg,${s.ramp[1]},${s.ramp[3]},${s.ramp[5]})` : s.pal ? `radial-gradient(${s.pal[s.pal.length - 1]} 1.4px,transparent 1.8px) 0 0/7px 7px,linear-gradient(135deg,${s.pal[1]},${s.pal[3]},${s.pal[7] || s.pal[5]})` : s.sky ? 'linear-gradient(160deg,#6fb3e6,#bfe3f2 55%,#f3d7b0)' : 'linear-gradient(135deg,#f7c6c0,#bfe0f0,#f6e6a6)';
  const GRADE_SW = { natural: 'linear-gradient(135deg,#8aa4b4,#d7c9a8)', seventies: 'linear-gradient(135deg,#3b5243,#c99a5b,#e7cf9f)', tealorange: 'linear-gradient(135deg,#0e5560,#f2a65a)', indie: 'linear-gradient(135deg,#6f7c74,#d9dfcf)', golden: 'linear-gradient(135deg,#7a4a24,#ffcf82)', night: 'linear-gradient(135deg,#0b1c3a,#5a7fa8)', noir: 'linear-gradient(135deg,#0c0c0c,#bdbdbd)' };
  const GRADE_NOTE = { natural: 'Clean, light grain', seventies: 'Faded, warm, green shadows', tealorange: 'Blockbuster contrast', indie: 'Soft and low colour', golden: 'Warm evening light', night: 'Cool blue city night', noir: 'High-contrast black and white' };
  const QBG_SW = { black: '#0e0e0e', grey: '#e5e4e0', graphite: '#262729', photo: 'linear-gradient(135deg,#222,#9a9a9a)' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  $('comicLooks').innerHTML = Object.entries(C.COMIC).map(([k, s]) => `<button type="button" class="look" data-v="${k}"><i style="background:${swatch(s)}"></i><span>${esc(s.name)}<small>${esc(s.note)}</small></span></button>`).join('');
  $('gradeLooks').innerHTML = Object.entries(C.GRADES).map(([k, g]) => `<button type="button" class="look" data-v="${k}"><i style="background:${GRADE_SW[k]}"></i><span>${esc(g.name)}<small>${esc(GRADE_NOTE[k])}</small></span></button>`).join('');
  $('qBgs').innerHTML = Object.entries(QBG).map(([k, b]) => `<button type="button" class="look" data-v="${k}"><i style="background:${QBG_SW[k]};border:1px solid var(--line)"></i><span>${esc(b.name)}</span></button>`).join('');

  // id -> [section, key, kind]
  const BIND = {
    cCap: ['comic', 'cap'], cText: ['comic', 'text'], cHi: ['comic', 'hi'], cSize: ['comic', 'size', 'n'], cWidth: ['comic', 'width', 'n'], cTail: ['comic', 'tail', 'n'],
    cCaps: ['comic', 'caps', 'b'], cFrame: ['comic', 'frame', 'b'], cSmooth: ['comic', 'smooth', 'n'], cInk: ['comic', 'ink', 'n'], cShadow: ['comic', 'shadow', 'n'],
    cDots: ['comic', 'dots', 'n'], cDotSize: ['comic', 'dotSize', 'n'], cPaper: ['comic', 'paper', 'n'],
    mText: ['cinema', 'text'], mStyle: ['cinema', 'style'], mPos: ['cinema', 'pos'], mSize: ['cinema', 'size', 'n'], mStrength: ['cinema', 'strength', 'n'],
    mGrain: ['cinema', 'grain', 'n'], mVig: ['cinema', 'vig', 'n'], mFade: ['cinema', 'fade', 'n'], mBars: ['cinema', 'bars'], mInBar: ['cinema', 'inbar', 'b'],
    qText: ['quote', 'text'], qAuthor: ['quote', 'author'], qHi: ['quote', 'hi'], qHiStyle: ['quote', 'hiStyle'], qFont: ['quote', 'font'], qSize: ['quote', 'size', 'n'], qDim: ['quote', 'dim', 'n'],
    zoom: ['crop', 'zoom', 'n'], panX: ['crop', 'x', 'n'], panY: ['crop', 'y', 'n'], handle: [null, 'handle'],
    lgComic: ['logo', 'comic', 'b'], lgCinema: ['logo', 'cinema', 'b'], lgQuote: ['logo', 'quote', 'b'], lgPos: ['logo', 'pos'], lgSize: ['logo', 'size', 'n'], lgOpacity: ['logo', 'opacity', 'n']
  };
  const getB = ([sec, key]) => (sec ? S[sec][key] : S[key]);
  function syncInputs() {
    for (const [id, b] of Object.entries(BIND)) {
      const el = $(id), v = getB(b);
      if (b[2] === 'b') el.checked = !!v; else el.value = v;
      const o = el.parentElement.querySelector('output'); if (o) o.textContent = el.value;
    }
    document.querySelectorAll('#comicLooks .look').forEach((e) => e.setAttribute('aria-pressed', e.dataset.v === S.comic.look));
    document.querySelectorAll('#gradeLooks .look').forEach((e) => e.setAttribute('aria-pressed', e.dataset.v === S.cinema.grade));
    document.querySelectorAll('#qBgs .look').forEach((e) => e.setAttribute('aria-pressed', e.dataset.v === S.quote.bg));
    document.querySelectorAll('#qLayout button').forEach((e) => e.setAttribute('aria-pressed', e.dataset.v === S.quote.layout));
    document.querySelectorAll('#sizeSeg button').forEach((e) => e.setAttribute('aria-pressed', e.dataset.v === S.size));
    document.querySelectorAll('.tabs button').forEach((e) => e.setAttribute('aria-selected', e.dataset.mode === S.mode));
    ['comic', 'cinema', 'quote'].forEach((m) => { $('p-' + m).hidden = S.mode !== m; });
    $('qDimRow').hidden = S.quote.bg !== 'photo';
    const movable = (S.mode === 'comic' && S.comic.cap !== 'none') || (S.mode === 'cinema' && !S.cinema.inbar);
    $('hint').textContent = movable ? 'Drag the words on the picture to move them.' : S.mode === 'quote' ? 'The quote sizes and centres itself.' : 'The subtitle sits in the bottom bar.';
  }
  for (const [id, b] of Object.entries(BIND)) {
    const el = $(id);
    const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      let v = b[2] === 'b' ? el.checked : el.value;
      if (b[2] === 'n') v = Number(v);
      if (b[0]) S[b[0]][b[1]] = v; else S[b[1]] = v;
      const o = el.parentElement.querySelector('output'); if (o) o.textContent = el.value;
      if (id === 'mPos') { S.cinema.ty = { bottom: 0.86, middle: 0.5, top: 0.14 }[v]; }
      if (id === 'cCap') { if (v === 'subtitle') S.comic.ty = 0.86; else if (v === 'center') S.comic.ty = 0.5; else if (S.comic.ty > 0.7) S.comic.ty = 0.17; }
      save();
      if (['cCap', 'mInBar'].includes(id)) syncInputs();
      // Words redraw at once; heavy picture changes wait for a pause.
      if (el.tagName === 'TEXTAREA' || el.type === 'text' || el.tagName === 'SELECT' || el.type === 'checkbox' || ['cSize', 'cWidth', 'cTail', 'mSize', 'qSize', 'lgSize', 'lgOpacity'].includes(id)) render(); else later();
    });
  }
  const pick = (box, fn) => $(box).addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; fn(b.dataset.v); save(); syncInputs(); render(); });
  pick('comicLooks', (v) => { S.comic.look = v; Object.assign(S.comic, C.COMIC[v].defaults); });
  pick('gradeLooks', (v) => { const g = C.GRADES[v]; S.cinema.grade = v; S.cinema.grain = g.grain; S.cinema.vig = g.vig; S.cinema.fade = Math.round(g.fade * 100); S.cinema.strength = 100; });
  pick('qBgs', (v) => { S.quote.bg = v; });
  pick('qLayout', (v) => { S.quote.layout = v; });
  pick('sizeSeg', (v) => { S.size = v; });
  $('cReset').addEventListener('click', () => { Object.assign(S.comic, C.COMIC[S.comic.look].defaults); save(); syncInputs(); render(); });
  document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-mode]'); if (!b) return; S.mode = b.dataset.mode; save(); syncInputs(); render(); });

  // ---------- drag the words ----------
  let dragging = null;
  const pos = (e) => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const inBox = ([x, y]) => textBox && x >= textBox.x - 0.03 && x <= textBox.x + textBox.w + 0.03 && y >= textBox.y - 0.03 && y <= textBox.y + textBox.h + 0.03;
  view.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t && inBox(pos(t))) e.preventDefault(); }, { passive: false });
  view.addEventListener('pointerdown', (e) => {
    const p = pos(e); if (!inBox(p) || S.mode === 'quote') return;
    const sec = S.mode === 'comic' ? S.comic : S.cinema;
    dragging = { sec, dx: sec.tx - p[0], dy: sec.ty - p[1] };
    view.setPointerCapture(e.pointerId); e.preventDefault();
  });
  view.addEventListener('pointermove', (e) => {
    if (dragging) { const p = pos(e); dragging.sec.tx = Math.min(1, Math.max(0, p[0] + dragging.dx)); dragging.sec.ty = Math.min(1, Math.max(0, p[1] + dragging.dy)); render(); return; }
    view.style.cursor = inBox(pos(e)) && S.mode !== 'quote' ? 'move' : 'default';
  });
  const stop = () => { if (dragging) { dragging = null; save(); } };
  view.addEventListener('pointerup', stop); view.addEventListener('pointercancel', stop);

  // ---------- saving ----------
  let downloads = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then((d) => { downloads = d; }).catch(() => {});
  function finalCanvas() { const c = mk(1, 1); draw(c, 1); return c; }
  function showHold(c) {
    $('saveImg').src = c.toDataURL('image/png');
    $('saveWrap').hidden = false;
    $('saveWrap').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  const fname = () => `artly-${S.mode}-${SIZES[S.size].join('x')}.png`;
  $('hold').addEventListener('click', () => { msg('Making the full-size picture.'); setTimeout(() => { try { showHold(finalCanvas()); msg('Full-size picture is below.'); } catch (e) { msg('Could not make the picture.', true); } draw(view, PREVIEW); }, 20); });
  $('save').addEventListener('click', () => {
    msg('Making the full-size picture.');
    let c, blob;
    try {
      c = finalCanvas();
      // Made at once, so the share sheet still counts as part of the tap on iPhone.
      const bin = atob(c.toDataURL('image/png').split(',')[1]), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      blob = new Blob([u8], { type: 'image/png' });
    } catch (e) { msg('Could not make the picture.', true); return; }
    draw(view, PREVIEW);
    (async () => {
      if (!downloads && navigator.canShare && typeof File === 'function') {
        try {
          const file = new File([blob], fname(), { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file] });
            msg('In the share sheet, tap Save Image to put it in Photos.');
            return;
          }
        } catch (e) { if (e && e.name === 'AbortError') { msg('Not saved.'); return; } }
      }
      if (downloads) {
        try {
          const bytes = new Uint8Array(await blob.arrayBuffer());
          const r = await downloads.save({ filename: fname(), data: bytes });
          msg(r && r.status === 'saved' ? `Saved ${fname()}. On iPhone, pick Save Image in the share sheet to put it in Photos.` : `Sent ${fname()} to your device.`);
          return;
        } catch (e) {
          const code = e && e.code;
          if (code === 'declined') { msg('Not saved.'); return; }
          if (code === 'rate_limited') { msg('A save is already open. Finish or cancel it, then try again.'); return; }
        }
      }
      showHold(c);
      msg('Saving straight to your device is not available here, so the full-size picture is below to press and hold.');
    })();
  });

  // ---------- start ----------
  function start(data) {
    S = merge(DEFAULT, (data && data.S) || LS.get(KEY, null));
    if (S.logo.v !== 2) S.logo = clone(DEFAULT.logo);
    syncInputs();
    let saved = null; try { saved = localStorage.getItem(LOGO_KEY); } catch (e) { /* storage off */ }
    useLogo(saved);
    setPhoto(sampleScene(), true);
    const fontsWanted = ['700 40px "Comic Neue"', 'italic 700 40px "Comic Neue"', '500 40px "Source Sans 3"', '700 40px "Source Sans 3"', '600 40px "Source Sans 3"', 'italic 500 40px "Source Sans 3"', '500 40px "Crimson Pro"', 'italic 500 40px "Crimson Pro"', '500 40px "Lora"', 'italic 500 40px "Lora"', '400 40px "Merriweather"', 'italic 400 40px "Merriweather"', '600 40px "Spectral"'];
    if (document.fonts && document.fonts.load) Promise.all(fontsWanted.map((f) => document.fonts.load(f).catch(() => {}))).then(render);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S }));
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
}
