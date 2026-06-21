// ¿Debe auto-animarse? false si el usuario pidió movimiento reducido.
export const autoMotion = (): boolean =>
  typeof window === 'undefined'
    ? false
    : !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
