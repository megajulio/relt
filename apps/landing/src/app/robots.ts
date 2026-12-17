import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * ORDEN-84 · parte A — robots de la landing.
 *
 * Solo se bloquea `/api/`, que no es HTML. Las páginas privadas y de
 * autenticación **no** van en `Disallow` a propósito: si Google no puede
 * rastrearlas, tampoco puede leer su `X-Robots-Tag: noindex` (ver `next.config.ts`),
 * y una URL bloqueada pero enlazada puede aparecer igual en los resultados. Su
 * seguridad real es el login, no este archivo.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
