(() => {
  const hub = '[data-testid^="paseo-pill-hub"]';
  const left = '[aria-label="Scroll tools left"]';
  const right = '[aria-label="Scroll tools right"]';
  const strip = 'div:has(> '+left+'):has(> '+right+')';
  const track = '[data-testid="composer-track-scroll"]';
  const style = document.createElement('style');
  style.textContent = `
    ${track} { overflow-x:auto !important; touch-action:pan-x !important; overscroll-behavior-x:contain; }
    ${hub} ${strip}:has(> [role="tab"]) { touch-action:pan-y !important; user-select:none; -webkit-user-select:none; }
    ${hub} div:has(> div > ${left}) + div {
      min-height:0 !important; height:clamp(180px, calc(100dvh - 380px), 560px); max-height:100%;
      overflow-y:auto !important; overscroll-behavior-y:contain;
    }`;
  const mount = () => document.head.append(style);
  if (document.head) mount(); else document.addEventListener('DOMContentLoaded',mount,{once:true});

  // Compact Pill Hub mounts only one tab. Use its controls so sorting, disabled
  // tools and active state follow the plugin's own navigation rules.
  let drag, suppress;
  window.addEventListener('touchstart', e=>{
    drag = suppress = null;
    if(e.touches.length!==1) return;
    if(!e.target.closest?.(hub))return;
    const row=e.target.closest?.(strip);
    if(!row || !row.querySelector(':scope > [role="tab"]')) return;
    const t=e.touches[0];
    drag={row,x:t.clientX,y:t.clientY,offset:0};
  },{capture:true,passive:true});
  window.addEventListener('touchmove', e=>{
    if(!drag) return;
    if(e.touches.length!==1){ drag=null; return; }
    const t=e.touches[0], dx=t.clientX-drag.x, dy=t.clientY-drag.y;
    if(Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>8){drag=null;return;}
    if(Math.abs(dx)<8 && !drag.offset) return;
    drag.offset=dx;
    if(e.cancelable) e.preventDefault();
  },{capture:true,passive:false});
  window.addEventListener('touchcancel',()=>{drag=null},true);
  window.addEventListener('touchend',e=>{
    const d=drag;drag=null;
    if(!d?.offset || !d.row.isConnected) return;
    if(e.cancelable)e.preventDefault();
    suppress={row:d.row,until:performance.now()+400};
    if(Math.abs(d.offset)<30)return;
    const arrow=d.row.querySelector(':scope > '+(d.offset<0?right:left));
    if(arrow && arrow.getAttribute('aria-disabled')!=='true') arrow.click();
  },{capture:true,passive:false});
  window.addEventListener('click',e=>{
    if(suppress && e.isTrusted && performance.now()<suppress.until && suppress.row.contains(e.target)){
      e.stopImmediatePropagation();e.preventDefault();
    }
  },true);
})();
