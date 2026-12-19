// The pointer is a red laser dot that tracks the mouse exactly; it turns purple over anything clickable.
export function cursor() {
  if (!matchMedia('(pointer: fine)').matches) return;
  const dot = document.getElementById('curDot');
  const hot = 'a, button, [role=button], summary, label, select, input[type=range], input[type=checkbox], .chip, .mod, .qrow';
  let timer; dot.hidden=true;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    document.body.classList.add('cursor-on');
    dot.hidden=!!e.target.closest('input:not([type=range]),textarea,.sketch,dialog');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const l=Math.hypot(e.movementX,e.movementY)||1;
      dot.style.setProperty('--dx', (-3*e.movementX/l)+'px');
      dot.style.setProperty('--dy', (-3*e.movementY/l)+'px');
      dot.classList.add('moving');clearTimeout(timer);timer=setTimeout(()=>dot.classList.remove('moving'),55);
    }
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    dot.classList.toggle('on', !!e.target.closest?.(hot));
  }, { passive: true });
  addEventListener('pointerdown', () => dot.classList.add('down'));
  addEventListener('pointerup', () => dot.classList.remove('down'));
  document.documentElement.addEventListener('pointerleave', () => { dot.style.transform = 'translate(-40px, -40px)'; });
}
