import type { ProductionEntry, RenderContext } from './types';

const thumbnailCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string>>();

/**
 * Deterministically renders the exact thumbnail frame (manifest.thumbnailTime) of any production
 * using its real ProductionRenderer implementation. Cached per session.
 */
export async function renderProductionThumbnail(
  entry: ProductionEntry,
  maxWidth = 640,
): Promise<string> {
  const key = `${entry.manifest.id}@${maxWidth}`;
  const existing = thumbnailCache.get(key);
  if (existing) return existing;

  const inflight = inflightCache.get(key);
  if (inflight) return inflight;

  const task = (async () => {
    const { width, height, fps, duration, thumbnailTime } = entry.manifest;
    const scale = Math.min(1, maxWidth / width);
    const outW = Math.max(2, Math.round((width * scale) / 2) * 2);
    const outH = Math.max(2, Math.round((height * scale) / 2) * 2);

    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-99999px';
    host.style.top = '0';
    host.style.width = `${outW}px`;
    host.style.height = `${outH}px`;
    host.style.pointerEvents = 'none';
    document.body.appendChild(host);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    host.appendChild(canvas);

    const capture = document.createElement('canvas');
    capture.width = outW;
    capture.height = outH;

    let renderer = null;
    try {
      renderer = await entry.loadRenderer();
      const context: RenderContext = {
        canvas,
        ctx2d: renderer.adapterId === 'canvas2d' ? canvas.getContext('2d') : null,
        container: host,
        width: outW,
        height: outH,
        fps,
        duration,
        pixelRatio: 1,
        isExporting: true,
      };
      await renderer.initialize(context);
      await renderer.renderFrame(thumbnailTime, context);

      let outCanvas = canvas;
      if (renderer.captureCanvas) {
        await renderer.captureCanvas(capture);
        outCanvas = capture;
      }

      const dataUrl = outCanvas.toDataURL('image/png');
      thumbnailCache.set(key, dataUrl);
      return dataUrl;
    } finally {
      try {
        renderer?.dispose();
      } catch {
        // ignore
      }
      host.remove();
      inflightCache.delete(key);
    }
  })();

  inflightCache.set(key, task);
  return task;
}
