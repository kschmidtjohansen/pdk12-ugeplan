/** Vip for `.facet-tilt`: højst `max` grader, mod musen. Ren funktion, så den kan testes. */
export function tiltAngles(px: number, py: number, w: number, h: number, max = 4): { x: number; y: number } {
  if (!w || !h) return { x: 0, y: 0 };
  const nx = Math.min(1, Math.max(0, px / w)) - 0.5;
  const ny = Math.min(1, Math.max(0, py / h)) - 0.5;
  const round = (v: number) => Math.round(v * 100) / 100 || 0;
  return { x: round(nx * 2 * max), y: round(-ny * 2 * max) };
}

/** One shared listener that feeds cursor position to `.spotlight`/`.bento-card` elements and tilt to `.facet-tilt`. */
export function installSpotlight(): () => void {
  if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return () => {};
  let frame = 0;
  const onMove = (e: PointerEvent) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const target = e.target as Element | null;
      const el = target?.closest?.('.spotlight, .bento-card') as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
      const tilt = target?.closest?.('.facet-tilt') as HTMLElement | null;
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const { x, y } = tiltAngles(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
        tilt.style.setProperty('--tilt-x', `${x}deg`);
        tilt.style.setProperty('--tilt-y', `${y}deg`);
      }
    });
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => window.removeEventListener('pointermove', onMove);
}
