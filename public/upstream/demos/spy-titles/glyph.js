// Paper-cut letters: take OFL font outlines with opentype.js → flatten to polylines → "re-cut" every letter (rough edges, slight rotation, slight offset)
import { rough, piece, pathPoly, S, g } from './paper.js';
import { hash } from '../../core/lib.js';

function buildFallbackGothicFont() {
  const ot = window.opentype;
  const W = 440, H = 740, T = 108;
  function rect(p, x, y, w, h) {
    p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.close();
  }
  function makeGlyph(ch) {
    const p = new ot.Path();
    const u = ch.toUpperCase();
    if (ch === ' ') {
      return new ot.Glyph({ name: 'space', unicode: 32, advanceWidth: 220, path: p });
    }
    const bar = (x0, y0, x1, y1) => rect(p, x0, y0, x1 - x0, y1 - y0);
    const L = 30, R = W - 30, M = W / 2, B = 0, TOP = H, MID = H * 0.48;
    switch (u) {
      case 'I': case '1': bar(M - T * 0.55, B, M + T * 0.55, TOP); break;
      case 'L': bar(L, B, L + T, TOP); bar(L, B, R, B + T); break;
      case 'T': bar(L, TOP - T, R, TOP); bar(M - T * 0.5, B, M + T * 0.5, TOP); break;
      case 'F': bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(L, MID, R - 40, MID + T); break;
      case 'E': bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(L, MID, R - 40, MID + T); bar(L, B, R, B + T); break;
      case 'H': bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, MID, R, MID + T); break;
      case 'U': case 'V': bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, B, R, B + T); break;
      case 'C': bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(L, B, R, B + T); break;
      case 'O': case '0': case 'D': case 'Q':
        bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L, B, R, B + T); break;
      case 'P':
        bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(R - T, MID, R, TOP); bar(L, MID, R, MID + T); break;
      case 'R':
        bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(R - T, MID, R, TOP); bar(L, MID, R, MID + T);
        p.moveTo(M - 10, MID); p.lineTo(M + T - 10, MID); p.lineTo(R, B); p.lineTo(R - T, B); p.close(); break;
      case 'B': case '8':
        bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L, MID, R, MID + T); bar(L, B, R, B + T); break;
      case 'A':
        bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L, MID - 40, R, MID - 40 + T); break;
      case 'N':
        bar(L, B, L + T, TOP); bar(R - T, B, R, TOP);
        p.moveTo(L + 20, TOP); p.lineTo(L + T + 20, TOP); p.lineTo(R - 20, B); p.lineTo(R - T - 20, B); p.close(); break;
      case 'M':
        bar(L, B, L + T * 0.85, TOP); bar(R - T * 0.85, B, R, TOP);
        bar(M - T * 0.4, TOP * 0.35, M + T * 0.4, TOP); bar(L, TOP - T, R, TOP); break;
      case 'W':
        bar(L, B, L + T * 0.85, TOP); bar(R - T * 0.85, B, R, TOP);
        bar(M - T * 0.4, B, M + T * 0.4, TOP * 0.65); bar(L, B, R, B + T); break;
      case 'S': case '5':
        bar(L, TOP - T, R, TOP); bar(L, MID, L + T, TOP); bar(L, MID, R, MID + T); bar(R - T, B, R, MID + T); bar(L, B, R, B + T); break;
      case 'Z': case '2':
        bar(L, TOP - T, R, TOP); bar(L, B, R, B + T);
        p.moveTo(R - T, TOP); p.lineTo(R, TOP); p.lineTo(L + T, B); p.lineTo(L, B); p.close(); break;
      case 'K': case 'X':
        bar(L, B, L + T, TOP);
        p.moveTo(R - T, TOP); p.lineTo(R, TOP); p.lineTo(L + T, MID); p.lineTo(L + 20, MID); p.close();
        p.moveTo(L + T, MID + 20); p.lineTo(L + 20, MID + 20); p.lineTo(R - T, B); p.lineTo(R, B); p.close(); break;
      case 'Y':
        bar(L, MID, L + T, TOP); bar(R - T, MID, R, TOP); bar(L, MID, R, MID + T); bar(M - T * 0.5, B, M + T * 0.5, MID + T); break;
      case 'G': case '6':
        bar(L, B, L + T, TOP); bar(L, TOP - T, R, TOP); bar(L, B, R, B + T); bar(R - T, B, R, MID + T); bar(M, MID, R, MID + T); break;
      case 'J':
        bar(R - T, B, R, TOP); bar(L, B, R, B + T); bar(L, B, L + T, TOP * 0.35); break;
      case '3':
        bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L + 30, MID, R, MID + T); bar(L, B, R, B + T); break;
      case '4':
        bar(L, MID, L + T, TOP); bar(R - T, B, R, TOP); bar(L, MID, R, MID + T); break;
      case '7':
        bar(L, TOP - T, R, TOP); bar(R - T, B, R, TOP); break;
      case '9':
        bar(L, MID, L + T, TOP); bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L, MID, R, MID + T); bar(L, B, R, B + T); break;
      case '-': case '—': case '–':
        bar(L + 20, MID, R - 20, MID + T * 0.85); break;
      case '.': case ',':
        bar(M - T * 0.5, B, M + T * 0.5, B + T); break;
      case ':':
        bar(M - T * 0.45, B + 60, M + T * 0.45, B + 60 + T);
        bar(M - T * 0.45, MID + 80, M + T * 0.45, MID + 80 + T); break;
      default:
        bar(L, B, L + T, TOP); bar(R - T, B, R, TOP); bar(L, TOP - T, R, TOP); bar(L, B, R, B + T);
    }
    return new ot.Glyph({ name: ch, unicode: ch.charCodeAt(0), advanceWidth: W, path: p });
  }
  const notdef = new ot.Glyph({ name: '.notdef', unicode: 0, advanceWidth: W, path: new ot.Path() });
  const chars = ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:-—–!?\'\"/()&+';
  const glyphs = [notdef, ...Array.from(chars).map(makeGlyph)];
  return new ot.Font({
    familyName: 'LeagueGothicFallback',
    styleName: 'Regular',
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    glyphs
  });
}

const FONTS = {};
export async function loadFonts() {
  const load = (u) => new Promise((res, rej) => window.opentype.load(u, (e, f) => e ? rej(e) : res(f)));
  try {
    FONTS.gothic = await load('fonts/LeagueGothic.ttf');
  } catch {
    FONTS.gothic = buildFallbackGothicFont();
  }
}

function flatten(cmds) {
  const contours = []; let cur = null, px = 0, py = 0;
  const seg = 8;
  for (const c of cmds) {
    if (c.type === 'M') { cur = [[c.x, c.y]]; contours.push(cur); px = c.x; py = c.y; }
    else if (c.type === 'L') { cur.push([c.x, c.y]); px = c.x; py = c.y; }
    else if (c.type === 'Q') { for (let i = 1; i <= seg; i++) { const t = i / seg, u = 1 - t; cur.push([u * u * px + 2 * u * t * c.x1 + t * t * c.x, u * u * py + 2 * u * t * c.y1 + t * t * c.y]); } px = c.x; py = c.y; }
    else if (c.type === 'C') { for (let i = 1; i <= seg; i++) { const t = i / seg, u = 1 - t; cur.push([u * u * u * px + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * py + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y]); } px = c.x; py = c.y; }
  }
  // drop the duplicate closing point
  for (const k of contours) { const a = k[0], b = k[k.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .01) k.pop(); }
  return contours;
}

// Lay out one line: returns {ch, x, w, polys (local coords, baseline origin), cx} per letter; size = type height (cap height ≈ 0.75*size for League Gothic)
const gcache = new Map();
export function layout(str, size, opt = {}) {
  const f = FONTS[opt.font || 'gothic'];
  const sc = size / f.unitsPerEm, track = (opt.track ?? 0.02) * size;
  let x = 0; const out = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], gl = f.charToGlyph(ch), adv = gl.advanceWidth * sc;
    if (ch !== ' ') {
      const key = (opt.font || 'gothic') + ch + size.toFixed(1);
      let polys = gcache.get(key);
      if (!polys) { polys = flatten(gl.getPath(0, 0, size).commands); gcache.set(key, polys); }
      const bb = gl.getBoundingBox();
      out.push({ ch, x, w: adv, polys, x0: bb.x1 * sc, x1: bb.x2 * sc, top: -bb.y2 * sc, i });
    }
    x += adv + track;
  }
  return { letters: out, width: x - track };
}

// Cut one letter: seed = character + index → a fixed cut edge; jit = strength of the slight rotation/offset
export function cutLetter(L, seed, amp = 1.6) {
  const k = 'cut' + seed + L.ch + L.polys.length + amp;
  let r = gcache.get(k);
  if (!r) { r = L.polys.map((p, j) => rough(p, seed * 7 + j * 13, amp, 9)); gcache.set(k, r); }
  return r;
}

// Draw one line of paper-cut letters (origin = baseline at line start). opt: col, seed, jit (degrees), gap, shadow, each(L, i) → extra transform {dx,dy,rot,s,hide}
export function drawLine(lay, x, y, opt = {}) {
  const col = opt.col || '#000', seed = opt.seed || 1, jit = opt.jit ?? 1;
  for (const L of lay.letters) {
    const e = opt.each ? opt.each(L, L.i) : null; if (e && e.hide) continue;
    const r = (hash(seed * 31 + L.i * 7.3) - .5) * jit * Math.PI / 180 * 2 + (e?.rot || 0);
    const dy = (hash(seed * 11 + L.i * 3.1) - .5) * jit * 3 + (e?.dy || 0);
    const cx = x + L.x + (L.x0 + L.x1) / 2 + (e?.dx || 0), by = y + dy;
    g.save(); g.translate(cx, by); g.rotate(r); if (e?.s) g.scale(e.s, e.s); g.translate(-(L.x0 + L.x1) / 2, 0);
    piece(cutLetter(L, seed + L.i, opt.amp ?? 1.6), e?.col || col, { gap: opt.gap, shadow: opt.shadow, shA: opt.shA });
    g.restore();
  }
}
