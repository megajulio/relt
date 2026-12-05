/**
 * ORDEN-79 · C2 y ANEXO-79-E (E-2) — el token de los correos.
 *
 * El enlace lleva el token en el FRAGMENTO (`/verify-email#token=...`), nunca en
 * la consulta, para que no llegue a ningún log de servidor ni de proxy. Estas
 * dos funciones son las únicas que lo leen: la consulta NO se mira.
 */

/** Lee `token` del fragmento (`#token=...`). La consulta se ignora a propósito. */
export function readFragmentToken(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (raw === '') {
    return null;
  }
  const token = new URLSearchParams(raw).get('token');
  if (token === null) {
    return null;
  }
  const trimmed = token.trim();
  return trimmed === '' ? null : trimmed;
}

/** Borra el fragmento de la barra sin recargar: `history.replaceState`. */
export function clearFragment(): void {
  if (typeof window === 'undefined') {
    return;
  }
  const { pathname, search } = window.location;
  window.history.replaceState(null, '', `${pathname}${search}`);
}
