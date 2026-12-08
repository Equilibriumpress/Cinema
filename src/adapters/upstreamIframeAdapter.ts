import type { ProductionRenderer, RenderContext } from '../renderer/types';
import { resolveAssetUrl } from '../renderer/math';

interface UpstreamWindow extends Window {
  READY?: boolean;
  DUR?: number;
  render?: (t: number) => void | Promise<void>;
  __CS_INIT_ERROR__?: string;
  __CS_LAST_WARNING__?: string;
  __CS_PENDING_FETCHES__?: Set<string>;
}

/**
 * Sandboxed same-origin iframe adapter for genuine MIT-licensed upstream Lemo-Opuscar demos.
 * Preserves the exact upstream window.render(t) contract (sync or async) and composites
 * WebGL/Three.js/Canvas2D layers, SVGs, or DOM stages cleanly for WebCodecs MP4 export.
 */
export function createUpstreamIframeRenderer(
  demoEntryUrl: string,
  nativeWidth = 1920,
  nativeHeight = 1080,
): ProductionRenderer {
  let iframe: HTMLIFrameElement | null = null;
  let wrapper: HTMLDivElement | null = null;
  let ready = false;
  let disposed = false;
  let hostContainer: HTMLElement | null = null;

  const updateScale = () => {
    if (!wrapper || !iframe || !hostContainer) return;
    const rect = hostContainer.getBoundingClientRect();
    const cw = Math.max(1, rect.width);
    const ch = Math.max(1, rect.height);
    const scale = Math.min(cw / nativeWidth, ch / nativeHeight);
    iframe.style.transform = `scale(${scale})`;
    iframe.style.width = `${nativeWidth}px`;
    iframe.style.height = `${nativeHeight}px`;
    wrapper.style.width = `${nativeWidth * scale}px`;
    wrapper.style.height = `${nativeHeight * scale}px`;
  };

  return {
    adapterId: 'upstream-iframe',

    async initialize(context: RenderContext): Promise<void> {
      disposed = false;
      ready = false;
      hostContainer = context.container;

      wrapper = document.createElement('div');
      wrapper.style.position = 'relative';
      wrapper.style.overflow = 'hidden';
      wrapper.style.margin = '0 auto';
      wrapper.style.background = '#050507';

      iframe = document.createElement('iframe');
      iframe.style.border = '0';
      iframe.style.position = 'absolute';
      iframe.style.left = '0';
      iframe.style.top = '0';
      iframe.style.transformOrigin = 'top left';
      iframe.style.pointerEvents = 'none';
      iframe.setAttribute('title', 'Upstream Lemo-Opuscar Showcase Stage');

      wrapper.appendChild(iframe);
      context.container.innerHTML = '';
      context.container.appendChild(wrapper);
      updateScale();

      const fullUrl = resolveAssetUrl(demoEntryUrl);
      await new Promise<void>((resolve, reject) => {
        if (!iframe) return reject(new Error('Upstream iframe unavailable'));
        const startedAt = performance.now();
        let iframeLoadedAt = 0;
        let settled = false;

        const finish = (err?: Error) => {
          if (settled) return;
          settled = true;
          if (err) reject(err);
          else resolve();
        };

        const onLoad = () => {
          iframeLoadedAt = performance.now();
        };
        const onError = () => finish(new Error(`Failed to load upstream demo: ${demoEntryUrl}`));
        iframe.addEventListener('load', onLoad, { once: true });
        iframe.addEventListener('error', onError, { once: true });

        const poll = () => {
          if (settled || disposed || !iframe) return finish();
          let win: UpstreamWindow | null = null;
          try {
            win = iframe.contentWindow as UpstreamWindow | null;
          } catch {
            // iframe still navigating
          }
          if (win && win.READY && typeof win.render === 'function') {
            ready = true;
            return finish();
          }
          const elapsed = performance.now() - startedAt;
          // If document finished loading and render() already exists, don't wait for optional READY
          if (iframeLoadedAt > 0 && win && typeof win.render === 'function' && performance.now() - iframeLoadedAt > 1800) {
            ready = true;
            return finish();
          }
          // Fail fast if the demo threw an uncaught startup error and never exposed render()
          if (iframeLoadedAt > 0 && win?.__CS_INIT_ERROR__ && performance.now() - iframeLoadedAt > 3500) {
            if (typeof win.render === 'function') {
              ready = true;
              return finish();
            }
            return finish(new Error(`Upstream demo initialization error: ${win.__CS_INIT_ERROR__}`));
          }
          if (elapsed > 25000) {
            if (win && typeof win.render === 'function') {
              ready = true;
              return finish();
            }
            const pending = win?.__CS_PENDING_FETCHES__ ? Array.from(win.__CS_PENDING_FETCHES__).slice(0, 2) : [];
            const detail = win?.__CS_INIT_ERROR__
              ? `Upstream demo error: ${win.__CS_INIT_ERROR__}`
              : win?.__CS_LAST_WARNING__
                ? `Upstream demo timed out (${win.__CS_LAST_WARNING__})`
                : pending.length > 0
                  ? `Upstream demo timed out waiting for: ${pending.join(', ')}`
                  : 'Upstream demo timed out before signaling READY';
            return finish(new Error(detail));
          }
          window.setTimeout(poll, 35);
        };

        iframe.src = fullUrl;
        window.setTimeout(poll, 35);
      });
    },

    async renderFrame(time: number): Promise<void> {
      if (!ready || !iframe || disposed) return;
      const win = iframe.contentWindow as UpstreamWindow | null;
      if (win && typeof win.render === 'function') {
        const res = win.render(time);
        if (res && typeof (res as Promise<void>).then === 'function') {
          await res;
        }
      }
    },

    resize(): void {
      updateScale();
    },

    async captureCanvas(targetCanvas: HTMLCanvasElement): Promise<void> {
      if (!iframe || !iframe.contentDocument) return;
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const tw = targetCanvas.width;
      const th = targetCanvas.height;
      const bodyBg = win ? win.getComputedStyle(doc.body).backgroundColor : '';
      ctx.fillStyle = bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' ? bodyBg : '#050507';
      ctx.fillRect(0, 0, tw, th);

      const canvases = Array.from(doc.querySelectorAll('canvas'));
      if (canvases.length > 0) {
        for (const cv of canvases) {
          if (cv.width === 0 || cv.height === 0) continue;
          const style = win?.getComputedStyle(cv);
          if (style && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)) {
            continue;
          }
          ctx.save();
          if (style && style.opacity) {
            ctx.globalAlpha = Number(style.opacity);
          }
          try {
            ctx.drawImage(cv, 0, 0, tw, th);
          } catch {
            // Ignore empty or secondary helper canvases
          }
          ctx.restore();
        }
        return;
      }

      // SVG-based upstream demos (e.g., flat-space-explainer)
      const svg = doc.querySelector('svg');
      if (svg) {
        const clone = svg.cloneNode(true) as SVGSVGElement;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        if (!clone.getAttribute('width')) clone.setAttribute('width', String(nativeWidth));
        if (!clone.getAttribute('height')) clone.setAttribute('height', String(nativeHeight));
        const styles = Array.from(doc.querySelectorAll('style'))
          .map((s) => s.textContent || '')
          .join('\n');
        if (styles) {
          const styleEl = doc.createElementNS('http://www.w3.org/2000/svg', 'style');
          styleEl.textContent = styles;
          clone.insertBefore(styleEl, clone.firstChild);
        }
        const xml = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = url;
          });
          ctx.drawImage(img, 0, 0, tw, th);
        } finally {
          URL.revokeObjectURL(url);
        }
        return;
      }

      // Fallback: HTML/CSS DOM stage rasterization via SVG foreignObject
      const styles = Array.from(doc.querySelectorAll('style'))
        .map((s) => s.textContent || '')
        .join('\n');
      const bodyClone = doc.body.cloneNode(true) as HTMLElement;
      bodyClone.querySelectorAll('script').forEach((s) => s.remove());
      const xhtml = new XMLSerializer().serializeToString(bodyClone);
      const foSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${nativeWidth}" height="${nativeHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${styles}</style>${xhtml}</div></foreignObject></svg>`;
      const blob = new Blob([foSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = url;
        });
        ctx.drawImage(img, 0, 0, tw, th);
      } catch {
        // Leave solid backdrop if DOM serialization contains non-XHTML entities
      } finally {
        URL.revokeObjectURL(url);
      }
    },

    dispose(): void {
      disposed = true;
      ready = false;
      if (iframe) {
        try {
          iframe.src = 'about:blank';
        } catch {
          // ignore
        }
        iframe.remove();
        iframe = null;
      }
      if (wrapper) {
        wrapper.remove();
        wrapper = null;
      }
      hostContainer = null;
    },
  };
}
