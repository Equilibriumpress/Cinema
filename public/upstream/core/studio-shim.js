/**
 * Cinema Studio — Upstream Runtime Shim
 * 1. Forces preserveDrawingBuffer: true on WebGL/WebGL2 contexts for reliable MP4 export.
 * 2. Makes document.fonts.load non-blocking and failure-safe when optional upstream fonts
 *    were .gitignore'd, preventing 20-second startup hangs.
 * 3. Provides fast, sequence-bucketed deterministic procedural fallback imagery/SVG/JSON
 *    ONLY when a local asset 404s (and short-circuits repeated 404s in missing frame folders).
 */
(function () {
  if (window.__CINEMA_STUDIO_SHIM__) return;
  window.__CINEMA_STUDIO_SHIM__ = true;

  // Capture ONLY genuine fatal JS/script startup errors (never resource/font 404 events or FontFace NetworkError rejections)
  window.addEventListener('error', function (ev) {
    if (!window.READY && !window.__CS_INIT_ERROR__) {
      if (ev && ev.target && ev.target.tagName === 'SCRIPT') {
        window.__CS_INIT_ERROR__ = 'Failed to load script: ' + (ev.target.getAttribute('src') || 'module');
      } else if (typeof ErrorEvent !== 'undefined' && ev instanceof ErrorEvent && ev.message) {
        window.__CS_INIT_ERROR__ = String(ev.message);
      }
    }
  }, true);

  function isNonFatalFontRejection(reason) {
    if (!reason) return false;
    const name = reason.name ? String(reason.name) : '';
    const msg = reason.message ? String(reason.message) : String(reason);
    return (
      name === 'NetworkError' ||
      /NetworkError|A network error occurred|Failed to load font|FontFace/i.test(msg)
    );
  }

  window.addEventListener('unhandledrejection', function (ev) {
    const r = ev && ev.reason;
    const msg = r && r.message ? String(r.message) : String(r || 'Unhandled promise rejection');
    if (isNonFatalFontRejection(r)) {
      window.__CS_LAST_WARNING__ = msg;
      if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
      return;
    }
    if (!window.READY && !window.__CS_INIT_ERROR__) {
      window.__CS_INIT_ERROR__ = msg;
    }
  });

  // 1. Force preserveDrawingBuffer: true on all WebGL contexts
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
      return origGetContext.call(this, type, Object.assign({}, attrs || {}, { preserveDrawingBuffer: true }));
    }
    return origGetContext.call(this, type, attrs);
  };

  // 2. Non-blocking, error-proof CSS Font Loading API (Chrome, Firefox, Safari)
  // Attach .catch() to every FontFace.loaded promise in document.fonts so 404'd @font-face rules
  // NEVER emit unhandled NetworkError rejections when loaded via document.fonts.load() or canvas draw.
  function silenceFontFaces() {
    try {
      if (!document.fonts || typeof document.fonts.forEach !== 'function') return;
      document.fonts.forEach(function (ff) {
        if (ff && !ff.__csLoadedSilenced) {
          ff.__csLoadedSilenced = true;
          try {
            if (ff.loaded && typeof ff.loaded.catch === 'function') {
              ff.loaded.catch(function () { ff.__csFontFailed = true; });
            }
          } catch { /* ignore */ }
        }
      });
    } catch { /* ignore */ }
  }
  document.addEventListener('DOMContentLoaded', silenceFontFaces, { once: true });
  if (document.fonts && typeof document.fonts.addEventListener === 'function') {
    document.fonts.addEventListener('loading', silenceFontFaces);
    document.fonts.addEventListener('loadingerror', silenceFontFaces);
  }

  function wrapFontsLoad(origFn) {
    return function () {
      silenceFontFaces();
      const self = this || document.fonts;
      const args = arguments;
      let p;
      try {
        p = origFn.apply(self, args);
      } catch {
        return Promise.resolve([]);
      }
      // Also silence any newly-triggered FontFace.loaded promises on the next microtask
      Promise.resolve().then(silenceFontFaces);
      return Promise.race([
        Promise.resolve(p).catch(function () { return []; }),
        new Promise(function (resolve) { setTimeout(function () { resolve([]); }, 220); })
      ]);
    };
  }

  // Patch FontFaceSet.prototype.load (required on Firefox/Safari) AND document.fonts.load
  const FFSProto = (typeof window.FontFaceSet === 'function' && window.FontFaceSet.prototype)
    || (document.fonts && Object.getPrototypeOf(document.fonts));
  let safeProtoLoad = null;
  if (FFSProto && typeof FFSProto.load === 'function') {
    const origProtoLoad = FFSProto.load;
    safeProtoLoad = wrapFontsLoad(origProtoLoad);
    try {
      Object.defineProperty(FFSProto, 'load', {
        configurable: true,
        writable: true,
        value: safeProtoLoad
      });
    } catch {
      try { FFSProto.load = safeProtoLoad; } catch { /* ignore */ }
    }
  }
  if (document.fonts && typeof document.fonts.load === 'function' && document.fonts.load !== safeProtoLoad) {
    const origInstLoad = document.fonts.load.bind(document.fonts);
    const safeInstLoad = wrapFontsLoad(origInstLoad);
    try {
      Object.defineProperty(document.fonts, 'load', {
        configurable: true,
        writable: true,
        value: safeInstLoad
      });
    } catch {
      try { document.fonts.load = safeInstLoad; } catch { /* ignore */ }
    }
  }

  // Patch FontFace constructor & FontFace.prototype.load so missing local font files never reject
  if (typeof window.FontFace === 'function' && window.FontFace.prototype) {
    const OrigFontFace = window.FontFace;
    if (typeof OrigFontFace.prototype.load === 'function') {
      const origFFLoad = OrigFontFace.prototype.load;
      const safeFFLoad = function () {
        const self = this;
        try {
          if (self && self.loaded && typeof self.loaded.catch === 'function') {
            self.loaded.catch(function () { self.__csFontFailed = true; });
          }
        } catch { /* ignore */ }
        let p;
        try {
          p = origFFLoad.call(self);
        } catch {
          if (self) self.__csFontFailed = true;
          return Promise.resolve(self);
        }
        return Promise.race([
          Promise.resolve(p).catch(function () {
            if (self) self.__csFontFailed = true;
            return self;
          }),
          new Promise(function (resolve) {
            setTimeout(function () {
              if (self) self.__csFontFailed = true;
              resolve(self);
            }, 300);
          })
        ]);
      };
      try {
        Object.defineProperty(OrigFontFace.prototype, 'load', {
          configurable: true,
          writable: true,
          value: safeFFLoad
        });
      } catch {
        try { OrigFontFace.prototype.load = safeFFLoad; } catch { /* ignore */ }
      }
    }
    const WrappedFontFace = function (family, source, descriptors) {
      const ff = descriptors !== undefined
        ? new OrigFontFace(family, source, descriptors)
        : new OrigFontFace(family, source);
      try {
        ff.__csLoadedSilenced = true;
        if (ff.loaded && typeof ff.loaded.catch === 'function') {
          ff.loaded.catch(function () { ff.__csFontFailed = true; });
        }
      } catch { /* ignore */ }
      return ff;
    };
    WrappedFontFace.prototype = OrigFontFace.prototype;
    try { Object.setPrototypeOf(WrappedFontFace, OrigFontFace); } catch { /* ignore */ }
    window.FontFace = WrappedFontFace;
  }

  if (FFSProto && typeof FFSProto.add === 'function') {
    const origProtoAdd = FFSProto.add;
    const safeProtoAdd = function (ff) {
      if (!ff || ff.__csFontFailed) return this;
      try {
        if (ff.loaded && typeof ff.loaded.catch === 'function') {
          ff.loaded.catch(function () { ff.__csFontFailed = true; });
        }
        return origProtoAdd.call(this, ff);
      } catch {
        return this;
      }
    };
    try {
      Object.defineProperty(FFSProto, 'add', {
        configurable: true,
        writable: true,
        value: safeProtoAdd
      });
    } catch {
      try { FFSProto.add = safeProtoAdd; } catch { /* ignore */ }
    }
  }

  // Deterministic PRNG seeded by string
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function makeRng(seedStr) {
    let a = hashStr(seedStr || 'plate') || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildSvgFallback(url) {
    const low = String(url).toLowerCase();
    let pathD = 'M 140 500 C 160 320, 260 220, 420 200 C 560 185, 680 240, 760 340 C 810 400, 860 440, 880 510 L 820 530 C 760 515, 680 530, 620 560 L 580 720 L 510 720 L 520 560 L 390 560 L 360 720 L 295 720 L 310 550 C 230 550, 170 535, 140 500 Z';
    if (low.includes('stag')) {
      pathD = 'M 250 740 L 265 560 L 220 490 C 180 420, 195 340, 270 320 L 470 300 C 520 295, 560 245, 585 180 L 555 110 L 535 55 L 560 95 L 590 60 L 595 110 L 630 70 L 620 125 L 665 100 L 645 150 L 690 135 L 650 185 L 695 215 L 680 245 L 635 245 C 620 310, 610 380, 625 470 L 655 740 L 605 740 L 575 530 L 420 520 L 365 740 L 315 740 L 340 545 L 295 740 Z';
    } else if (low.includes('wolf')) {
      pathD = 'M 150 610 C 190 520, 250 420, 340 370 L 530 330 L 600 220 L 635 160 L 660 215 L 705 180 L 700 240 L 775 280 L 760 320 L 695 335 C 680 420, 675 510, 710 720 L 650 720 L 615 535 L 440 525 L 385 720 L 325 720 L 360 535 L 255 720 L 200 720 L 265 545 C 210 565, 170 595, 150 610 Z';
    } else if (low.includes('eagle')) {
      pathD = 'M 80 310 C 190 210, 320 180, 460 245 L 520 190 C 560 170, 605 185, 625 220 L 675 235 L 630 265 L 605 320 C 710 210, 825 180, 935 280 C 860 365, 755 435, 625 460 L 665 650 L 545 590 L 460 665 L 440 465 C 290 450, 165 395, 80 310 Z';
    } else if (low.includes('salmon')) {
      pathD = 'M 110 420 C 210 310, 410 265, 610 305 C 710 325, 790 365, 845 395 L 930 315 L 905 420 L 935 525 L 845 450 C 770 495, 660 535, 520 540 C 340 545, 195 500, 110 420 Z';
    } else if (low.includes('whale') || low.includes('humpback')) {
      pathD = 'M 90 430 C 170 300, 360 245, 565 280 C 695 300, 790 365, 855 425 L 945 365 L 915 450 L 950 530 L 845 470 C 745 535, 590 565, 445 550 L 340 695 L 270 675 L 335 530 C 215 515, 130 480, 90 430 Z';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800"><path fill="#111111" d="' + pathD + '"/></svg>';
  }

  // Bucket numbered frame sequences (e.g. assets/nyc/047.jpg -> assets/nyc/#2.jpg) to avoid 300x canvas encodes
  function normalizePlateKey(url) {
    const s = String(url || 'plate').split('?')[0];
    return s.replace(/(\d{3,4})(\.(?:jpg|jpeg|png|webp))$/i, function (_, num, ext) {
      const bucket = Math.floor(Number(num) / 18) % 6;
      return '#' + bucket + ext.toLowerCase();
    });
  }

  function dirOf(url) {
    const clean = String(url || '').split('?')[0];
    const idx = clean.lastIndexOf('/');
    return idx > 0 ? clean.slice(0, idx + 1) : '';
  }

  const plateCache = new Map();
  const missingDirs = new Set();

  function buildPlateDataUrl(url) {
    const key = normalizePlateKey(url);
    if (plateCache.has(key)) return plateCache.get(key);

    const low = key.toLowerCase();
    const isPng = low.endsWith('.png');
    const isMask = low.includes('mask') || low.includes('cut_') || low.includes('bld_') || low.includes('char') || low.includes('_front') || low.includes('_back') || low.includes('umbrella') || low.includes('hand') || low.includes('fly') || low.includes('wil');
    const isPaper = low.includes('paper');
    const isMap = low.includes('albedo') || low.includes('world') || low.includes('water') || low.includes('shadow') || low.includes('mapfield') || low.includes('naip') || low.includes('plates/');
    const isPitch = low.includes('stadium') || low.includes('hak');
    const isDoc = low.includes('doc') || low.includes('fbi') || low.includes('book') || low.includes('news') || low.includes('tg');
    const isManga = low.includes('img/') || low.includes('panel');

    const W = isPaper || isMap ? 320 : 384;
    const H = isPaper || isMap ? 320 : 216;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const rng = makeRng(key);

    if (isPaper) {
      g.fillStyle = '#efe6d5';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1200; i++) {
        const x = rng() * W, y = rng() * H;
        const a = 0.02 + rng() * 0.04;
        g.fillStyle = rng() > 0.5 ? 'rgba(90,74,52,' + a + ')' : 'rgba(255,252,244,' + a + ')';
        g.fillRect(x, y, 1 + rng() * 2.5, 1 + rng() * 2);
      }
    } else if (low.includes('water.png') || low.includes('_w.png')) {
      g.fillStyle = '#000000';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(0, H * 0.62);
      for (let x = 0; x <= W; x += 24) {
        g.lineTo(x, H * 0.58 + Math.sin(x * 0.02 + rng() * 0.4) * H * 0.14);
      }
      g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    } else if (low.includes('shadow.png') || low.includes('zshadow')) {
      g.fillStyle = '#c8c8c8';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 36; i++) {
        const x = rng() * W, y = rng() * H, r = 12 + rng() * 34;
        const grad = g.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, 'rgba(60,62,68,0.28)');
        grad.addColorStop(1, 'rgba(200,200,200,0)');
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    } else if (isMask && isPng) {
      g.clearRect(0, 0, W, H);
      const cx = W * 0.5, cy = H * 0.52;
      const hue = Math.floor(rng() * 360);
      g.fillStyle = low.includes('mask') ? '#ffffff' : 'hsl(' + hue + ',22%,26%)';
      g.beginPath(); g.ellipse(cx, cy - 35, 22, 26, 0, 0, Math.PI * 2); g.fill();
      g.beginPath();
      g.moveTo(cx - 44, H * 0.92);
      g.quadraticCurveTo(cx - 38, cy - 4, cx, cy - 10);
      g.quadraticCurveTo(cx + 38, cy - 4, cx + 44, H * 0.92);
      g.closePath(); g.fill();
    } else if (isPitch) {
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#16281c'); grad.addColorStop(0.35, '#254a2b'); grad.addColorStop(1, '#1d3c23');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(240,246,238,0.55)'; g.lineWidth = 1.5;
      g.strokeRect(W * 0.08, H * 0.28, W * 0.84, H * 0.64);
      g.beginPath(); g.moveTo(W * 0.5, H * 0.28); g.lineTo(W * 0.5, H * 0.92); g.stroke();
      g.beginPath(); g.arc(W * 0.5, H * 0.6, 32, 0, Math.PI * 2); g.stroke();
    } else if (isMap) {
      const grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#1e3240'); grad.addColorStop(0.5, '#3b4a3e'); grad.addColorStop(1, '#6f624c');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 32; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(138,126,98,0.22)' : 'rgba(42,68,56,0.22)';
        g.beginPath(); g.ellipse(rng() * W, rng() * H, 20 + rng() * 55, 14 + rng() * 40, rng() * Math.PI, 0, Math.PI * 2); g.fill();
      }
    } else if (isDoc) {
      g.fillStyle = '#e7decb'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(40,34,26,0.35)'; g.lineWidth = 1.5; g.strokeRect(12, 12, W - 24, H - 24);
      g.fillStyle = 'rgba(36,30,24,0.72)'; g.fillRect(26, 28, W * 0.45, 9);
      g.fillStyle = 'rgba(44,38,32,0.45)';
      for (let row = 0; row < 10; row++) g.fillRect(26, 50 + row * 13, (0.55 + rng() * 0.35) * (W - 52), 4);
    } else if (isManga) {
      g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, W, H);
      const cx = W * (0.35 + rng() * 0.3), cy = H * (0.35 + rng() * 0.3);
      g.strokeStyle = 'rgba(18,18,22,0.75)';
      for (let i = 0; i < 40; i++) {
        const ang = (i / 40) * Math.PI * 2;
        g.lineWidth = 1 + rng() * 1.5;
        g.beginPath(); g.moveTo(cx + Math.cos(ang) * 42, cy + Math.sin(ang) * 42);
        g.lineTo(cx + Math.cos(ang) * W, cy + Math.sin(ang) * W); g.stroke();
      }
      g.fillStyle = '#18181c'; g.beginPath(); g.arc(cx, cy, 28, 0, Math.PI * 2); g.fill();
    } else {
      const h1 = Math.floor(rng() * 360);
      const sat = low.includes('forest') || low.includes('mount') || low.includes('wave') || low.includes('city') ? 38 : 16;
      const g1 = g.createLinearGradient(0, 0, 0, H);
      g1.addColorStop(0, 'hsl(' + h1 + ',' + sat + '%,22%)');
      g1.addColorStop(0.55, 'hsl(' + ((h1 + 24) % 360) + ',' + sat + '%,36%)');
      g1.addColorStop(1, 'hsl(' + ((h1 + 8) % 360) + ',' + Math.max(8, sat - 10) + '%,14%)');
      g.fillStyle = g1; g.fillRect(0, 0, W, H);
      for (let layer = 0; layer < 3; layer++) {
        const base = H * (0.44 + layer * 0.16);
        g.fillStyle = 'rgba(' + (16 + layer * 10) + ',' + (18 + layer * 9) + ',' + (22 + layer * 8) + ',' + (0.35 + layer * 0.16) + ')';
        g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 24) {
          g.lineTo(x, base + Math.sin(x * 0.018 * (layer + 1) + rng() * 0.25 + layer * 2.1) * (22 - layer * 4));
        }
        g.lineTo(W, H); g.closePath(); g.fill();
      }
    }

    const dataUrl = c.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.8);
    plateCache.set(key, dataUrl);
    return dataUrl;
  }

  function buildSvgFontFallback() {
    const strokes = {
      A: 'M 40 0 L 240 700 L 440 0 M 110 240 L 370 240',
      B: 'M 70 0 L 70 700 L 300 700 L 380 620 L 380 440 L 300 360 L 70 360 M 300 360 L 400 280 L 400 90 L 300 0 L 70 0',
      C: 'M 410 590 L 320 700 L 160 700 L 70 570 L 70 130 L 160 0 L 320 0 L 410 110',
      D: 'M 70 0 L 70 700 L 270 700 L 410 550 L 410 150 L 270 0 L 70 0',
      E: 'M 390 700 L 70 700 L 70 0 L 390 0 M 70 360 L 330 360',
      F: 'M 390 700 L 70 700 L 70 0 M 70 360 L 320 360',
      G: 'M 410 590 L 310 700 L 160 700 L 70 570 L 70 130 L 160 0 L 340 0 L 410 120 L 410 310 L 260 310',
      H: 'M 70 0 L 70 700 M 410 0 L 410 700 M 70 360 L 410 360',
      I: 'M 140 700 L 320 700 M 230 700 L 230 0 M 140 0 L 320 0',
      J: 'M 360 700 L 360 140 L 270 0 L 150 0 L 70 110',
      K: 'M 70 0 L 70 700 M 410 700 L 70 330 M 190 460 L 410 0',
      L: 'M 70 700 L 70 0 L 390 0',
      M: 'M 50 0 L 50 700 L 240 240 L 430 700 L 430 0',
      N: 'M 70 0 L 70 700 L 410 0 L 410 700',
      O: 'M 170 700 L 310 700 L 410 560 L 410 140 L 310 0 L 170 0 L 70 140 L 70 560 L 170 700',
      P: 'M 70 0 L 70 700 L 310 700 L 400 600 L 400 440 L 310 350 L 70 350',
      Q: 'M 170 700 L 310 700 L 410 560 L 410 140 L 310 0 L 170 0 L 70 140 L 70 560 L 170 700 M 280 160 L 430 -20',
      R: 'M 70 0 L 70 700 L 310 700 L 400 600 L 400 440 L 310 350 L 70 350 M 240 350 L 410 0',
      S: 'M 390 600 L 300 700 L 150 700 L 70 600 L 70 460 L 170 370 L 320 330 L 410 230 L 410 100 L 310 0 L 150 0 L 60 100',
      T: 'M 40 700 L 440 700 M 240 700 L 240 0',
      U: 'M 70 700 L 70 140 L 160 0 L 320 0 L 410 140 L 410 700',
      V: 'M 50 700 L 240 0 L 430 700',
      W: 'M 40 700 L 130 0 L 240 380 L 350 0 L 440 700',
      X: 'M 60 700 L 420 0 M 420 700 L 60 0',
      Y: 'M 60 700 L 240 350 L 420 700 M 240 350 L 240 0',
      Z: 'M 60 700 L 420 700 L 60 0 L 420 0',
      a: 'M 360 390 L 360 0 M 360 310 L 260 410 L 140 410 L 70 300 L 70 110 L 140 0 L 260 0 L 360 100',
      b: 'M 80 700 L 80 0 M 80 310 L 180 410 L 300 410 L 380 300 L 380 110 L 300 0 L 180 0 L 80 100',
      c: 'M 360 330 L 270 410 L 150 410 L 70 300 L 70 110 L 150 0 L 270 0 L 360 80',
      d: 'M 370 700 L 370 0 M 370 310 L 270 410 L 150 410 L 70 300 L 70 110 L 150 0 L 270 0 L 370 100',
      e: 'M 70 210 L 370 210 L 370 310 L 280 410 L 150 410 L 70 300 L 70 110 L 150 0 L 300 0 L 370 70',
      f: 'M 340 660 L 260 700 L 180 620 L 180 0 M 80 410 L 310 410',
      g: 'M 370 410 L 370 -140 L 270 -220 L 140 -220 L 80 -160 M 370 310 L 270 410 L 150 410 L 70 300 L 70 110 L 150 0 L 270 0 L 370 100',
      h: 'M 80 700 L 80 0 M 80 310 L 180 410 L 290 410 L 370 320 L 370 0',
      i: 'M 180 410 L 180 0 M 180 560 L 180 610',
      j: 'M 240 410 L 240 -140 L 160 -210 L 90 -170 M 240 560 L 240 610',
      k: 'M 80 700 L 80 0 M 350 410 L 80 180 M 180 265 L 360 0',
      l: 'M 170 700 L 170 40 L 230 0',
      m: 'M 50 410 L 50 0 M 50 320 L 140 410 L 220 320 L 220 0 M 220 320 L 310 410 L 390 320 L 390 0',
      n: 'M 80 410 L 80 0 M 80 310 L 180 410 L 290 410 L 370 320 L 370 0',
      o: 'M 160 410 L 290 410 L 370 300 L 370 110 L 290 0 L 160 0 L 70 110 L 70 300 L 160 410',
      p: 'M 80 410 L 80 -220 M 80 310 L 180 410 L 300 410 L 380 300 L 380 110 L 300 0 L 180 0 L 80 100',
      q: 'M 370 410 L 370 -220 M 370 310 L 270 410 L 150 410 L 70 300 L 70 110 L 150 0 L 270 0 L 370 100',
      r: 'M 90 410 L 90 0 M 90 290 L 180 400 L 300 410 L 350 370',
      s: 'M 350 340 L 270 410 L 140 410 L 70 340 L 70 260 L 170 210 L 290 180 L 360 110 L 360 60 L 270 0 L 140 0 L 70 60',
      t: 'M 180 620 L 180 60 L 250 0 L 330 20 M 80 410 L 310 410',
      u: 'M 80 410 L 80 100 L 160 0 L 270 0 L 360 100 M 360 410 L 360 0',
      v: 'M 60 410 L 220 0 L 380 410',
      w: 'M 40 410 L 120 0 L 220 260 L 320 0 L 400 410',
      x: 'M 70 410 L 360 0 M 360 410 L 70 0',
      y: 'M 70 410 L 220 30 M 370 410 L 140 -210 L 70 -220',
      z: 'M 70 410 L 360 410 L 70 0 L 360 0',
      '0': 'M 150 700 L 310 700 L 400 560 L 400 140 L 310 0 L 150 0 L 70 140 L 70 560 L 150 700',
      '1': 'M 140 580 L 240 700 L 240 0 M 130 0 L 350 0',
      '2': 'M 80 570 L 170 700 L 320 700 L 400 590 L 400 460 L 80 0 L 410 0',
      '3': 'M 90 610 L 180 700 L 320 700 L 400 600 L 400 460 L 300 370 L 190 370 M 300 370 L 410 270 L 410 110 L 310 0 L 160 0 L 80 90',
      '4': 'M 330 0 L 330 700 L 60 220 L 420 220',
      '5': 'M 380 700 L 100 700 L 90 390 L 300 390 L 400 290 L 400 110 L 300 0 L 150 0 L 70 90',
      '6': 'M 370 620 L 290 700 L 160 700 L 70 540 L 70 130 L 160 0 L 310 0 L 400 110 L 400 280 L 310 380 L 160 380 L 70 280',
      '7': 'M 70 700 L 410 700 L 180 0',
      '8': 'M 160 700 L 310 700 L 390 600 L 390 470 L 300 370 L 170 370 L 80 470 L 80 600 L 160 700 M 170 370 L 70 260 L 70 110 L 160 0 L 310 0 L 400 110 L 400 260 L 300 370',
      '9': 'M 400 450 L 310 340 L 160 340 L 70 440 L 70 590 L 160 700 L 310 700 L 400 580 L 400 150 L 300 0 L 150 0 L 90 60',
      '.': 'M 120 40 L 160 40 L 160 0 L 120 0 L 120 40',
      ',': 'M 150 50 L 120 -80',
      '-': 'M 80 320 L 340 320',
      ':': 'M 140 420 L 140 370 M 140 60 L 140 10',
      '?': 'M 100 580 L 180 700 L 310 700 L 380 590 L 380 470 L 230 330 L 230 200 M 230 60 L 230 10',
      '!': 'M 170 700 L 170 210 M 170 60 L 170 10',
      '+': 'M 220 520 L 220 140 M 60 330 L 380 330',
      '=': 'M 70 420 L 380 420 M 70 230 L 380 230',
      '/': 'M 90 0 L 360 700',
      '(': 'M 260 720 L 140 530 L 140 170 L 260 -20',
      ')': 'M 120 720 L 240 530 L 240 170 L 120 -20'
    };
    const glyphs = Object.keys(strokes).map(function (ch) {
      const adv = ch === 'i' || ch === 'l' || ch === '!' || ch === '.' || ch === ',' || ch === ':' ? 280 : 490;
      const u = ch.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<glyph unicode="' + u + '" horiz-adv-x="' + adv + '" d="' + strokes[ch] + '"/>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="FallbackHand" horiz-adv-x="490"><font-face font-family="FallbackHand" units-per-em="1000" cap-height="700" ascent="800" descent="-200"/>' + glyphs + '</font></defs></svg>';
  }

  function fallbackFor(src) {
    const low = String(src).toLowerCase().split('?')[0];
    if (low.endsWith('.svg')) {
      const svg = (low.includes('font') || low.includes('ems')) ? buildSvgFontFallback() : buildSvgFallback(src);
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return buildPlateDataUrl(src);
  }

  // Intercept img.src setter to short-circuit already-known missing frame sequence folders immediately!
  const srcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (srcDesc && srcDesc.set && srcDesc.get) {
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true,
      get: function () { return srcDesc.get.call(this); },
      set: function (val) {
        const s = String(val || '');
        if (s && !s.startsWith('data:') && !s.startsWith('blob:')) {
          const d = dirOf(s);
          if (d && missingDirs.has(d)) {
            this.__csFallbackApplied = true;
            srcDesc.set.call(this, fallbackFor(s));
            return;
          }
        }
        srcDesc.set.call(this, val);
      }
    });
  }

  const origDecode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () {
    const img = this;
    return origDecode.call(img).catch(function () {
      const src = img.getAttribute('src') || img.src || '';
      if (src && !src.startsWith('data:') && !img.__csFallbackApplied) {
        img.__csFallbackApplied = true;
        const d = dirOf(src);
        if (d && /\d{3,4}\.(?:jpg|jpeg|png|webp)$/i.test(src)) missingDirs.add(d);
        try { img.removeAttribute('crossorigin'); } catch { /* ignore */ }
        img.src = fallbackFor(src);
      }
      // Whether we just swapped src or armImg()'s error listener already swapped src to a data: URL,
      // wait once for the replacement image to decode and never reject startup on a fallback image.
      return origDecode.call(img).catch(function () { return undefined; });
    });
  };

  function armImg(img) {
    if (!img || img.__csArmed) return img;
    img.__csArmed = true;
    img.addEventListener('error', function (ev) {
      const src = img.getAttribute('src') || img.src || '';
      if (!src || src.startsWith('data:') || img.__csFallbackApplied) return;
      img.__csFallbackApplied = true;
      const d = dirOf(src);
      if (d && /\d{3,4}\.(?:jpg|jpeg|png|webp)$/i.test(src)) missingDirs.add(d);
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      try { img.removeAttribute('crossorigin'); } catch { /* ignore */ }
      img.src = fallbackFor(src);
    }, true);
    return img;
  }

  const OrigImage = window.Image;
  window.Image = function (w, h) {
    const el = arguments.length === 0 ? new OrigImage() : arguments.length === 1 ? new OrigImage(w) : new OrigImage(w, h);
    return armImg(el);
  };
  window.Image.prototype = OrigImage.prototype;

  const origCreateEl = document.createElement.bind(document);
  document.createElement = function (tag, opts) {
    const el = arguments.length > 1 ? origCreateEl(tag, opts) : origCreateEl(tag);
    if (String(tag).toLowerCase() === 'img') armImg(el);
    return el;
  };
  const origCreateElNS = document.createElementNS.bind(document);
  document.createElementNS = function (ns, tag, opts) {
    const el = arguments.length > 2 ? origCreateElNS(ns, tag, opts) : origCreateElNS(ns, tag);
    if (String(tag).toLowerCase() === 'img') armImg(el);
    return el;
  };

  function buildHdrFallback(url) {
    const low = String(url || '').toLowerCase();
    const warmLounge = low.includes('lounge') || low.includes('wood') || low.includes('warm');
    const W = 64, H = 32;
    const header = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ' + H + ' +X ' + W + '\n';
    const out = new Uint8Array(header.length + W * H * 4);
    for (let i = 0; i < header.length; i++) out[i] = header.charCodeAt(i);
    let p = header.length;
    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) / H; // 0 = zenith, 1 = nadir
      const phi = (0.5 - v) * Math.PI;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W;
        const theta = (u - 0.5) * Math.PI * 2;
        const dirY = Math.sin(phi);
        const dirX = Math.cos(phi) * Math.cos(theta);
        const dirZ = Math.cos(phi) * Math.sin(theta);
        // Base studio sky/ground gradient
        const up = Math.max(0, dirY);
        const dn = Math.max(0, -dirY);
        let r = (warmLounge ? 0.42 : 0.34) + up * (warmLounge ? 0.55 : 0.62) - dn * 0.16;
        let g = (warmLounge ? 0.38 : 0.36) + up * (warmLounge ? 0.48 : 0.64) - dn * 0.16;
        let b = (warmLounge ? 0.32 : 0.40) + up * (warmLounge ? 0.38 : 0.68) - dn * 0.14;
        // Key overhead softbox
        const keyDot = Math.max(0, dirX * 0.45 + dirY * 0.82 + dirZ * 0.35);
        const key = Math.pow(keyDot, 10) * 3.8;
        // Cool fill softbox
        const fillDot = Math.max(0, -dirX * 0.72 + dirY * 0.48 - dirZ * 0.5);
        const fill = Math.pow(fillDot, 8) * 1.9;
        r += key * (warmLounge ? 1.15 : 1.04) + fill * 0.82;
        g += key * (warmLounge ? 1.02 : 1.01) + fill * 0.94;
        b += key * (warmLounge ? 0.86 : 0.96) + fill * 1.12;
        const maxC = Math.max(r, g, b);
        if (maxC < 1e-32) {
          out[p++] = 0; out[p++] = 0; out[p++] = 0; out[p++] = 0;
        } else {
          const e = Math.floor(Math.log2(maxC)) + 1;
          const sc = Math.pow(2, -e) * 256.0;
          out[p++] = Math.min(255, Math.max(0, Math.floor(r * sc)));
          out[p++] = Math.min(255, Math.max(0, Math.floor(g * sc)));
          out[p++] = Math.min(255, Math.max(0, Math.floor(b * sc)));
          out[p++] = Math.min(255, Math.max(0, e + 128));
        }
      }
    }
    return out;
  }

  // 3. Patch window.fetch for graceful 404, network error, AND SPA HTML-fallback handling on unbundled plates/SVGs/JSON/HDR/glTF
  const origFetch = window.fetch.bind(window);
  const pendingFetches = new Set();
  window.__CS_PENDING_FETCHES__ = pendingFetches;
  function synthFetchFallback(urlStr, low) {
    if (low.endsWith('.hdr')) {
      return new Response(buildHdrFallback(urlStr), {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream' }
      });
    }
    if (low.endsWith('.gltf')) {
      return new Response('{"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[]}]}', {
        status: 200,
        headers: { 'Content-Type': 'model/gltf+json' }
      });
    }
    if (low.endsWith('.svg')) {
      const svg = (low.includes('font') || low.includes('ems')) ? buildSvgFontFallback() : buildSvgFallback(urlStr);
      return new Response(svg, {
        status: 200,
        headers: { 'Content-Type': 'image/svg+xml' }
      });
    }
    if (/\.(png|jpg|jpeg|webp)$/.test(low)) {
      return origFetch(buildPlateDataUrl(urlStr));
    }
    if (low.endsWith('cues.json')) {
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (low.endsWith('.json')) {
      return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (low.endsWith('.txt')) {
      return new Response('', { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    return null;
  }
  window.fetch = function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
    const low = urlStr.toLowerCase().split('?')[0];
    const trackKey = urlStr || low;
    pendingFetches.add(trackKey);
    const done = function () { pendingFetches.delete(trackKey); };
    return origFetch(input, init).then(function (resp) {
      done();
      const ct = (resp.headers && resp.headers.get && resp.headers.get('content-type') || '').toLowerCase();
      const isSpaHtmlFallback = resp.ok && ct.includes('text/html') && /\.(svg|png|jpg|jpeg|webp|json|txt|csv|bin|hdr|gltf|glb)$/.test(low);
      if (resp.ok && !isSpaHtmlFallback) return resp;
      return synthFetchFallback(urlStr, low) || resp;
    }, function (err) {
      done();
      const fb = synthFetchFallback(urlStr, low);
      if (fb) return fb;
      throw err;
    });
  };
})();
