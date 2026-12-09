/* Cinema Original Runtime 3.0: instrumentation only, never synthesize missing assets. */
(function () {
  if (window.__CINEMA_STUDIO_SHIM__) return;
  window.__CINEMA_STUDIO_SHIM__ = true;
  const errors = window.__CS_RESOURCE_ERRORS__ = [];
  const pending = window.__CS_PENDING_FETCHES__ = new Set();
  function note(message) {
    if (!errors.includes(message) && errors.length < 60) errors.push(message);
    console.warn('[Cinema Original]', message);
  }
  function fatal(message) {
    window.__CS_INIT_ERROR__ ||= message;
    console.error('[Cinema Original]', message);
  }
  window.addEventListener('error', event => {
    if (event instanceof ErrorEvent && event.message) {
      fatal(event.message);
      return;
    }
    const node = event.target;
    if (!node || !node.tagName) return;
    const url = node.src || node.href || node.getAttribute('src') || node.tagName;
    if (node.tagName === 'SCRIPT') fatal('Script failed: ' + url);
    else note('Resource failed: ' + url);
  }, true);
  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    fatal(reason?.message || String(reason || 'Unhandled promise rejection'));
  });
  document.addEventListener('webglcontextlost', () => fatal('WebGL context lost'), true);
  document.fonts?.addEventListener('loadingerror', event => {
    note('Font load failed: ' + Array.from(event.fontfaces || [], f => f.family).join(', '));
  });
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
      return getContext.call(this, type, { ...attrs, preserveDrawingBuffer: true });
    }
    return getContext.call(this, type, attrs);
  };
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async function(input, init) {
    const url = String(input instanceof Request ? input.url : input);
    pending.add(url);
    try {
      const response = await fetchOriginal(input, init);
      if (!response.ok) note('HTTP ' + response.status + ': ' + url);
      else if (/text\/html/i.test(response.headers.get('content-type') || '') &&
               /\.(json|gltf|bin|hdr|png|jpe?g|webp|svg|woff2?|ttf)(?:[?#]|$)/i.test(url)) {
        note('Unexpected HTML response: ' + url);
      }
      return response;
    } catch (error) {
      note('Fetch failed: ' + url);
      throw error;
    } finally { pending.delete(url); }
  };
})();
