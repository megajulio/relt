/**
 * ORDEN-90 · F1 — foco visible al instante.
 *
 * Una **sola** definición del outline de foco para toda la landing
 * (`focus-visible`, 2 px, sólido, `outline-offset` 2 px, azul-400 sobre
 * slate-950). Los seis componentes de `components/landing` la importan: no se
 * repiten clases a mano en cada sitio.
 *
 * Una sola lista de propiedades animables que **no** incluye `outline` ni
 * `outline-color`: Tailwind v4 mete `outline-color` en `transition` y `all` en
 * `transition-all`, y con eso el outline se dibujaba progresivamente en lugar de
 * aparecer al instante (F1.3).
 */
export const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400';

/** Propiedades que sí se animan en los elementos interactivos: nunca el outline. */
export const MOTION = 'transition-[color,background-color,border-color,box-shadow,transform]';
