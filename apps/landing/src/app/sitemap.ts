import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * ORDEN-84 · parte A — sitemap de la landing.
 *
 * Una sola URL, la home. Sin `lastModified`: no hay fecha real que declarar y no
 * se inventa una con `new Date()` en cada petición. Las rutas privadas y de
 * autenticación quedan afuera (y además llevan `X-Robots-Tag: noindex`).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }];
}
