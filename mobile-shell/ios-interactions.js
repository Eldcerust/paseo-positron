(() => {
  window.__PASEO_MOBILE__ = true;
  if (window.__paseoLinkHandler) return;
  window.__paseoLinkHandler = true;
  const style = document.createElement('style');
  style.textContent = `
    :is(a[href^="http" i],[data-rchref],[data-bclinkhref]), :is(a[href^="http" i],[data-rchref],[data-bclinkhref]) * {
      -webkit-touch-callout: none; -webkit-user-select: none !important; user-select: none !important;
    }
    [data-rchref]:hover::after { display: none !important; }
    html[data-paseo-keyboard=""] body {
      position: absolute; top: var(--paseo-top); height: var(--paseo-height);
    }`;
  const installStyle = () => (document.head || document.documentElement).append(style);
  if (document.documentElement) installStyle();
  else document.addEventListener('DOMContentLoaded', installStyle, {once:true});
  const viewport = window.visualViewport;

  function layout() {
    if (document.hidden) return;
    const root = document.documentElement;
    if (!root) return;
    // WKWebView subtracts its focus pan from innerHeight, even while
    // the layout viewport still spans the entire WebView.
    const layoutHeight = root.clientHeight;
    const height = viewport?.height;
    if (!height || viewport.scale !== 1 || layoutHeight - height < 80) {
      if (root.hasAttribute('data-paseo-keyboard')) root.removeAttribute('data-paseo-keyboard');
      return;
    }
    // Read both values before writing styles. WebKit can emit intermediate
    // resize/scroll pairs as it pans a focused inline field above the keyboard.
    // The fixed app shell cannot pan beyond the layout viewport during bounce.
    const top = Math.max(0, Math.min(viewport.pageTop, layoutHeight - height));
    root.style.setProperty('--paseo-height', height + 'px');
    root.style.setProperty('--paseo-top', top + 'px');
    root.toggleAttribute('data-paseo-keyboard',true);
  }
  // Android consumes the keyboard and system bars in MainActivity.
  if (!window.__PASEO_ANDROID__) {
    let pending = false;
    const refresh = () => {
      if (pending || document.hidden) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; layout(); });
    };
    viewport?.addEventListener('resize', refresh);
    viewport?.addEventListener('scroll', refresh);
    window.addEventListener('resize', refresh);
    document.addEventListener('visibilitychange', layout);
    window.addEventListener('scroll', refresh);
    document.addEventListener("DOMContentLoaded",layout,{once:true});
    layout();
  }

  function linkFor(event) {
    const node = event.composedPath().find(n => n.matches?.('[data-rchref],[data-bclinkhref],a[href]')) || event.target.closest?.('[data-rchref],[data-bclinkhref],a[href]');
    const url = node?.dataset.rchref || node?.dataset.bclinkhref || node?.getAttribute('href');
    return /^https?:\/\//i.test(url || '') ? {node, url} : null;
  }
  function show(link) {
    if (!window.__TAURI_INTERNALS__?.invoke) {
      window.prompt("Copy link",link.url);
      return;
    }
    window.getSelection()?.removeAllRanges();
    window.__TAURI_INTERNALS__.invoke('copy_link_url',{url:link.url, menu:true})
      .catch(() => window.prompt('Copy Link',link.url));
  }
  let start, recent, timer;
  // Stop plugin pointer/hover handlers before they can start text selection or show a tooltip.
  for (const name of ['pointerdown','pointerover','mouseover','mousedown']) {
    window.addEventListener(name,e=>{
      if (!linkFor(e)) return;
      if (name==='mousedown' && e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    },true);
  }
  window.addEventListener('touchstart', e => {
    const link = linkFor(e);
    recent = null;
    start = link && e.touches.length === 1 ? {...link, finger:e.touches[0]} : null;
    clearTimeout(timer);
    if (start) {
      // Preserve native scrolling when a drag starts on a link.
      e.stopImmediatePropagation();
      window.getSelection()?.removeAllRanges();
      timer=setTimeout(()=>{ if (start?.node.isConnected) {start.shown=true;show(start);} },450);
    }
  }, {capture:true, passive:false});
  window.addEventListener('touchmove', e => {
    if (start && (e.touches.length !== 1 || Math.hypot(e.touches[0].clientX-start.finger.clientX,e.touches[0].clientY-start.finger.clientY)>9)) {
      recent = {node:start.node,at:performance.now()};
      clearTimeout(timer);
      start=null;
    }
  }, {capture:true,passive:true});
  window.addEventListener('touchcancel',()=>{
    if (start) recent={node:start.node,at:performance.now()};
    clearTimeout(timer);
    start=null;
  },true);
  window.addEventListener('touchend', e => {
    const link = start;
    start = null;
    if (!link || !link.node.isConnected || !link.node.contains(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    recent = {node:link.node,at:performance.now()};
    if (!link.shown) show(link);
  }, {capture:true,passive:false});
  for (const type of ['contextmenu','selectstart','click','dragstart']) {
    window.addEventListener(type,e=>{
      const link=linkFor(e);
      if (!link) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (type==='click' && !(recent?.node===link.node && performance.now()-recent.at<700)) show(link);
    },true);
  }
})();
