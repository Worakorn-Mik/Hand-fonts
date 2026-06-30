/* trace.js — turn a raster glyph (ImageData) into a smooth opentype.Path
 *
 * Pipeline:
 *   1. Otsu threshold -> binary ink mask
 *   2. Marching squares -> closed contour loops at the ink boundary
 *   3. Douglas-Peucker simplify (kills staircase noise)
 *   4. Catmull-Rom -> cubic Bezier (smooth, hand-like outlines)
 *   5. Fix winding (outer CCW, holes CW) + map pixels -> font em units
 *
 * Returns: { path: opentype.Path, advanceWidth, hasInk, inkBox } or null
 */
(function () {
  const HF = (window.HF = window.HF || {});

  // ---------- thresholding ----------
  function toGray(img) {
    const { width: w, height: h, data } = img;
    const g = new Float32Array(w * h);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      // premultiply against white so transparent reads as white
      const a = data[i + 3] / 255;
      const r = data[i] * a + 255 * (1 - a);
      const gr = data[i + 1] * a + 255 * (1 - a);
      const b = data[i + 2] * a + 255 * (1 - a);
      g[p] = 0.299 * r + 0.587 * gr + 0.114 * b;
    }
    return g;
  }

  function otsu(gray) {
    const hist = new Array(256).fill(0);
    for (let i = 0; i < gray.length; i++) hist[Math.min(255, Math.max(0, gray[i] | 0))]++;
    const total = gray.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0, wB = 0, max = 0, thr = 127;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = total - wB;
      if (wF === 0) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > max) { max = between; thr = t; }
    }
    return thr;
  }

  // ink mask with 1px empty border so contours always close
  function inkMask(img) {
    const { width: w, height: h } = img;
    const gray = toGray(img);
    const thr = otsu(gray);
    const W = w + 2, H = h + 2;
    const mask = new Uint8Array(W * H);
    let count = 0, minx = W, miny = H, maxx = 0, maxy = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (gray[y * w + x] < thr - 2) { // darker than threshold => ink
          mask[(y + 1) * W + (x + 1)] = 1;
          count++;
          if (x < minx) minx = x; if (x > maxx) maxx = x;
          if (y < miny) miny = y; if (y > maxy) maxy = y;
        }
      }
    }
    return { mask, W, H, count, box: { minx, miny, maxx, maxy } };
  }

  // ---------- marching squares ----------
  // value at lattice corner (x,y) = mask cell
  function marchingSquares(mask, W, H) {
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : mask[y * W + x]);
    const segs = []; // each: [x1,y1,x2,y2]
    // midpoints of a cell at (x,y): T=(x+.5,y) R=(x+1,y+.5) B=(x+.5,y+1) L=(x,y+.5)
    for (let y = 0; y < H - 1; y++) {
      for (let x = 0; x < W - 1; x++) {
        const tl = at(x, y), tr = at(x + 1, y), br = at(x + 1, y + 1), bl = at(x, y + 1);
        const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
        if (code === 0 || code === 15) continue;
        const T = [x + 0.5, y], R = [x + 1, y + 0.5], B = [x + 0.5, y + 1], L = [x, y + 0.5];
        const push = (a, b) => segs.push([a[0], a[1], b[0], b[1]]);
        switch (code) {
          case 1: push(L, B); break;
          case 2: push(B, R); break;
          case 3: push(L, R); break;
          case 4: push(T, R); break;
          case 5: push(L, T); push(B, R); break; // saddle
          case 6: push(T, B); break;
          case 7: push(L, T); break;
          case 8: push(T, L); break;
          case 9: push(T, B); break;
          case 10: push(T, R); push(B, L); break; // saddle
          case 11: push(T, R); break;
          case 12: push(R, L); break;
          case 13: push(R, B); break;
          case 14: push(B, L); break;
        }
      }
    }
    return linkSegments(segs);
  }

  function key(x, y) { return x.toFixed(1) + ',' + y.toFixed(1); }

  function linkSegments(segs) {
    // adjacency: point -> list of {seg, end}
    const map = new Map();
    segs.forEach((s, i) => {
      const a = key(s[0], s[1]), b = key(s[2], s[3]);
      if (!map.has(a)) map.set(a, []);
      if (!map.has(b)) map.set(b, []);
      map.get(a).push({ i, pt: 0 });
      map.get(b).push({ i, pt: 2 });
    });
    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      const loop = [];
      let curSeg = i, fromKey = key(segs[i][0], segs[i][1]);
      let guard = 0;
      while (curSeg != null && !used[curSeg] && guard++ < segs.length + 5) {
        used[curSeg] = 1;
        const s = segs[curSeg];
        const a = key(s[0], s[1]), b = key(s[2], s[3]);
        const startIsA = a === fromKey;
        const sx = startIsA ? s[0] : s[2], sy = startIsA ? s[1] : s[3];
        const ex = startIsA ? s[2] : s[0], ey = startIsA ? s[3] : s[1];
        loop.push([sx, sy]);
        const ek = key(ex, ey);
        const cand = map.get(ek) || [];
        let next = null;
        for (const c of cand) { if (!used[c.i]) { next = c.i; break; } }
        curSeg = next;
        fromKey = ek;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return loops;
  }

  // ---------- simplify + smooth ----------
  function douglasPeucker(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop();
      let maxd = 0, idx = -1;
      const [x1, y1] = pts[s], [x2, y2] = pts[e];
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1e-6;
      for (let i = s + 1; i < e; i++) {
        const [px, py] = pts[i];
        const d = Math.abs((px - x1) * dy - (py - y1) * dx) / len;
        if (d > maxd) { maxd = d; idx = i; }
      }
      if (maxd > eps && idx > -1) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
    return out;
  }

  function signedArea(pts) {
    let a = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % n];
      a += x1 * y2 - x2 * y1;
    }
    return a / 2;
  }

  function pointInPoly(pt, poly) {
    let inside = false;
    const [x, y] = pt;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  // emit Catmull-Rom -> cubic bezier into an opentype.Path, transforming each
  // point through fn(x,y) -> [X,Y] (font units, y-up)
  function emitSmooth(path, pts, fn, smoothness) {
    const n = pts.length;
    if (n < 2) return;
    const P = pts.map(([x, y]) => fn(x, y));
    const get = (i) => P[((i % n) + n) % n];
    const k = smoothness; // 1/6 ~ standard catmull-rom
    const s = get(0);
    path.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const c1x = p1[0] + (p2[0] - p0[0]) * k;
      const c1y = p1[1] + (p2[1] - p0[1]) * k;
      const c2x = p2[0] - (p3[0] - p1[0]) * k;
      const c2y = p2[1] - (p3[1] - p1[1]) * k;
      path.curveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
    }
    path.closePath();
  }

  /* main entry */
  function traceGlyph(img, opts) {
    opts = opts || {};
    const L = HF.LAYOUT;
    const { mask, W, H, count, box } = inkMask(img);
    if (count < 12) return { hasInk: false };

    const loops = marchingSquares(mask, W, H);
    if (!loops.length) return { hasInk: false };

    // simplify
    const eps = opts.simplify != null ? opts.simplify : 1.1;
    let simp = loops.map(l => douglasPeucker(l, eps)).filter(l => l.length >= 3);
    if (!simp.length) return { hasInk: false };

    // classify nesting -> orientation
    const areas = simp.map(signedArea);
    const oriented = simp.map((loop, i) => {
      let depth = 0;
      for (let j = 0; j < simp.length; j++) {
        if (j === i) continue;
        if (Math.abs(areas[j]) > Math.abs(areas[i]) && pointInPoly(loop[0], simp[j])) depth++;
      }
      const isHole = depth % 2 === 1;
      // image space is y-down; after flip to y-up, target: outer CCW(+), hole CW(-)
      // we'll compute orientation in font space inside emit, so just tag.
      return { loop, isHole };
    });

    // transform pixel(mask coords, includes +1 border) -> font units (y-up)
    // baseline + cap guides come from the cell layout.
    const cellH = opts.cellH || (box.maxy - box.miny + 1);
    const baselinePx = opts.baselinePx != null ? opts.baselinePx : (L.baseR * cellH);
    const capPx = opts.capPx != null ? opts.capPx : (L.capR * cellH);
    // cap-to-baseline pixels map to ~0.70 em
    const capBasePx = Math.max(8, baselinePx - capPx);
    const scale = (0.70 * L.UPM) / capBasePx;
    const leftBearing = opts.leftBearing != null ? opts.leftBearing : 55;

    // ink left edge in *image* coords (mask has +1 border)
    const inkLeftImg = box.minx;
    const fn = (mx, my) => {
      const imgX = mx - 1, imgY = my - 1; // remove border
      const X = (imgX - inkLeftImg) * scale + leftBearing;
      const Y = (baselinePx - imgY) * scale;
      return [X, Y];
    };

    const path = new opentype.Path();
    const smoothness = opts.smoothness != null ? opts.smoothness : 1 / 6;
    for (const { loop, isHole } of oriented) {
      // ensure correct winding in font space: compute area of transformed loop
      const fp = loop.map(([x, y]) => fn(x, y));
      const a = signedArea(fp);
      // outer wants CCW (a>0), hole wants CW (a<0)
      let L2 = loop;
      if ((!isHole && a < 0) || (isHole && a > 0)) L2 = loop.slice().reverse();
      emitSmooth(path, L2, fn, smoothness);
    }

    const advanceWidth = (box.maxx - box.minx + 1) * scale + leftBearing * 2;
    return {
      hasInk: true,
      path,
      advanceWidth: Math.max(120, Math.round(advanceWidth)),
      inkBox: box,
    };
  }

  HF.traceGlyph = traceGlyph;
  HF.otsu = otsu;
})();
