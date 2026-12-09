import type { ProductionRenderer, RenderContext } from '../renderer/types';
import { resolveAssetUrl } from '../renderer/math';

interface UpstreamWindow extends Window {
  READY?: boolean;
  DUR?: number;
  render?: (t: number) => void | Promise<void>;
  __CS_INIT_ERROR__?: string;
  __CS_RESOURCE_ERRORS__?: string[];
  __CS_PENDING_FETCHES__?: Set<string>;
}

/** Same-origin, pinned original film runtime. Preview readiness and capture are separate capabilities. */
export function createUpstreamIframeRenderer(
  demoEntryUrl: string, nativeWidth = 1920, nativeHeight = 1080,
): ProductionRenderer {
  let iframe: HTMLIFrameElement | null = null;
  let wrapper: HTMLDivElement | null = null;
  let host: HTMLElement | null = null;
  let ready = false;
  let disposed = false;
  let cancelInit: (() => void) | null = null;
  let observer: ResizeObserver | null = null;
  let catalogDuration = 0;
  const isStudy = new URLSearchParams(demoEntryUrl.split('?')[1]||'').get('csStudy')==='1';
  let rendering: Promise<void> | null = null;
  let fontsReady = false;
  let fontsWaiting = false;

  const win = () => iframe?.contentWindow as UpstreamWindow | null;
  const diagnostics = () => {
    const w = win();
    const warnings = [...(w?.__CS_RESOURCE_ERRORS__ || [])];
    if (!isStudy && w?.DUR && Math.abs(w.DUR - catalogDuration) > 0.1) {
      warnings.push('Original duration ' + w.DUR + 's differs from catalog ' + catalogDuration + 's');
    }
    return warnings;
  };
  const assertHealthy = () => {
    const w = win();
    if (!w || disposed || !ready || !w.READY || typeof w.render !== 'function') {
      throw new Error('Original film is not ready.');
    }
    if (w.__CS_INIT_ERROR__) throw new Error('Original film error: ' + w.__CS_INIT_ERROR__);
    return w;
  };
  const updateScale = () => {
    if (!wrapper || !iframe || !host) return;
    const rect = host.getBoundingClientRect();
    const scale = Math.min(Math.max(1, rect.width) / nativeWidth, Math.max(1, rect.height) / nativeHeight);
    iframe.style.transform = 'scale(' + scale + ')';
    wrapper.style.width = nativeWidth * scale + 'px';
    wrapper.style.height = nativeHeight * scale + 'px';
  };

  function visible(element: Element, w: Window): boolean {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const s = w.getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    const r = element.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  return {
    adapterId: 'upstream-iframe',
    getDiagnostics: diagnostics,
    async initialize(context: RenderContext) {
      disposed = false;
      ready = false;
      catalogDuration = context.duration;
      fontsReady = false;
      fontsWaiting = false;
      rendering = null;
      host = context.container;
      wrapper = document.createElement('div');
      Object.assign(wrapper.style, { position:'relative', overflow:'hidden', margin:'0 auto', background:'#050507' });
      iframe = document.createElement('iframe');
      Object.assign(iframe.style, { border:'0', position:'absolute', left:'0', top:'0',
        transformOrigin:'top left', pointerEvents:'none', width:nativeWidth+'px', height:nativeHeight+'px' });
      iframe.title = 'Original Lemo-Opuscar film';
      wrapper.appendChild(iframe);
      host.replaceChildren(wrapper);
      updateScale();
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(updateScale);
        observer.observe(host);
      }
      const frame = iframe;
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let timer = 0;
        const started = performance.now();
        function finish(error?: Error) {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          frame.removeEventListener('error', onError);
          cancelInit = null;
          if (error) reject(error); else resolve();
        }
        const onError = () => finish(new Error('Cannot load ' + demoEntryUrl));
        cancelInit = () => finish(new Error('Original film initialization cancelled.'));
        frame.addEventListener('error', onError);
        const poll = () => {
          if (settled) return;
          if (disposed || iframe !== frame) return finish(new Error('Original film disposed.'));
          try {
            const w = win();
            if (w?.__CS_INIT_ERROR__) {
              return finish(new Error(w.__CS_INIT_ERROR__ + (diagnostics().length ? ' | ' + diagnostics().slice(0,3).join(' | ') : '')));
            }
            if (w?.READY === true && typeof w.render === 'function') {
              if (!fontsWaiting) {
                fontsWaiting = true;
                const fontPromise = frame.contentDocument?.fonts?.ready;
                Promise.resolve(fontPromise).then(() => { if (!disposed && iframe === frame) fontsReady = true; }).catch(error => finish(new Error('Original font initialization: ' + String(error))));
              }
              if (fontsReady && !(w.__CS_PENDING_FETCHES__?.size)) {
                ready = true;
                return finish();
              }
            }
            if (performance.now() - started > 60000) {
              const pending = Array.from(w?.__CS_PENDING_FETCHES__ || []).slice(0,3);
              return finish(new Error('Original film did not signal READY. ' +
                [...diagnostics().slice(0,3), ...pending.map(p => 'Pending: '+p)].join(' | ')));
            }
          } catch (error) {
            return finish(new Error('Cannot access original film: ' + String(error)));
          }
          timer = window.setTimeout(poll, 50);
        };
        frame.src = resolveAssetUrl(demoEntryUrl);
        timer = window.setTimeout(poll, 50);
      });
    },
    async renderFrame(time: number) {
      if (!Number.isFinite(time)) throw new Error('Invalid original frame timestamp.');
      const previous = rendering;
      const task = (previous || Promise.resolve()).catch(() => undefined).then(async () => {
        const w = assertHealthy();
        const last = Number.isFinite(w.DUR) && w.DUR! > 0 ? Math.max(0, w.DUR! - 0.000001) : time;
        await w.render!(Math.min(Math.max(0,time),last));
        assertHealthy();
      });
      rendering = task;
      try { await task; } finally { if (rendering === task) rendering = null; }
    },
    resize() { updateScale(); },
    async captureCanvas(target: HTMLCanvasElement) {
      if (rendering) await rendering;
      const w = assertHealthy();
      const doc = iframe?.contentDocument;
      const ctx = target.getContext('2d');
      if (!doc || !ctx) throw new Error('Original frame capture unavailable.');
      const notes = diagnostics().filter(n => /Font load failed|Resource failed|Unexpected HTML response|Fetch failed|HTTP [45][0-9][0-9]|\.(?:png|jpe?g|webp|svg|gltf|bin|hdr|woff2?|ttf)(?:[?#]|$)/i.test(n));
      if (notes.length) throw new Error('Original frame has unresolved assets: ' + notes.slice(0,3).join(' | '));
      const sx = target.width/nativeWidth, sy = target.height/nativeHeight;
      const canvases = Array.from(doc.querySelectorAll('canvas')).filter(e => visible(e,w));
      const svgs = Array.from(doc.querySelectorAll('svg')).filter(e => !e.parentElement?.closest('svg') && visible(e,w));
      const overlays = Array.from(doc.querySelectorAll('img,video,iframe')).filter(e => visible(e,w));
      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      let textNode: Node | null;
      let htmlText = false;
      while ((textNode=walker.nextNode())) {
        const p = textNode.parentElement;
        if (p && textNode.textContent?.trim() && !p.closest('script,style,svg,canvas,template') && visible(p,w)) { htmlText=true; break; }
      }
      if (overlays.length || htmlText || (canvases.length && svgs.length) || svgs.length>1) {
        throw new Error('Original preview uses mixed DOM/SVG/canvas layers; a dedicated capture adapter is required.');
      }
      ctx.fillStyle = w.getComputedStyle(doc.body).backgroundColor || '#050507';
      if (ctx.fillStyle === 'rgba(0, 0, 0, 0)') ctx.fillStyle = '#050507';
      ctx.fillRect(0,0,target.width,target.height);
      if (canvases.length) {
        const layers = canvases.map((canvas,index) => ({canvas,index,z:Number(w.getComputedStyle(canvas).zIndex)||0}));
        layers.sort((a,b)=>a.z-b.z || a.index-b.index);
        for (const {canvas} of layers) {
          const r = canvas.getBoundingClientRect();
          let opacity = 1;
          for (let el: Element | null=canvas; el; el=el.parentElement) {
            const style=w.getComputedStyle(el);
            if (style.filter !== 'none' || style.mixBlendMode !== 'normal' ||
                (style.transform !== 'none' && style.transform !== 'matrix(1, 0, 0, 1, 0, 0)')) {
              throw new Error('Original frame uses CSS effects requiring a dedicated capture adapter.');
            }
            opacity *= Number(style.opacity);
          }
          ctx.save();
          try {
            ctx.globalAlpha=opacity;
            ctx.drawImage(canvas,r.left*sx,r.top*sy,r.width*sx,r.height*sy);
          } finally {ctx.restore();}
        }
        return;
      }
      const svg = svgs[0];
      if (!svg) throw new Error('No supported visible original frame surface.');
      if (svg.querySelector('image,foreignObject')) throw new Error('SVG references embedded media requiring a dedicated capture adapter.');
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
      const style = doc.createElementNS('http://www.w3.org/2000/svg','style');
      style.textContent=Array.from(doc.querySelectorAll('style')).map(s=>s.textContent||'').join('\n');
      clone.insertBefore(style,clone.firstChild);
      const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
      try {
        const image=new Image();
        image.src=url;
        await image.decode();
        const r=svg.getBoundingClientRect();
        ctx.drawImage(image,r.left*sx,r.top*sy,r.width*sx,r.height*sy);
      } finally { URL.revokeObjectURL(url); }
    },
    dispose() {
      disposed=true; ready=false;
      cancelInit?.(); observer?.disconnect(); observer=null;
      if (iframe) { iframe.src='about:blank'; iframe.remove(); iframe=null; }
      wrapper?.remove(); wrapper=null; host=null;
    },
  };
}
