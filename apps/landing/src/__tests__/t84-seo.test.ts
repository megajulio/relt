/**
 * ORDEN-84 · parte A — SEO básico de la landing (prueba escrita antes del código).
 *
 * Cubre el §2 de la orden:
 *   1. `sitemap()` devuelve exactamente `https://relt.dev/`.
 *   2. Cada URL del sitemap existe como ruta en `src/app`.
 *   3. Ninguna URL del sitemap es privada ni de autenticación.
 *   4. `robots()`: sitemap exacto, `disallow` exactamente `['/api/']`, `allow` con `/`.
 *   5. Las rutas privadas y de autenticación llevan `X-Robots-Tag: noindex, nofollow`
 *      (y `/` no lo lleva); `Referrer-Policy: no-referrer` sigue en `/verify-email`
 *      y `/reset-password`.
 *   6. La home declara `alternates.canonical = '/'` y `openGraph` sin imágenes; el
 *      layout declara `metadataBase = https://relt.dev`.
 *
 * Las reglas de `next.config.ts` se comprueban con el matcher real de Next
 * (`buildCustomRoute`, el mismo que usa el servidor para aplicar `headers()`), así
 * que `/dashboard/:path*` se prueba contra `/dashboard` y contra una hija suya.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildCustomRoute } from 'next/dist/lib/build-custom-route';

// El layout y la home resuelven el idioma con `next/headers`; en la prueba, inglés.
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
  headers: async () => ({ get: () => 'en-US' }),
}));

// El layout carga la fuente de Google; en jsdom no se descarga.
vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'font-inter' }),
}));

const SITE = 'https://relt.dev';

// vitest corre con cwd = apps/landing (donde está vitest.config.mts).
const APP_DIR = join(process.cwd(), 'src', 'app');
const PAGE_FILES = ['page.tsx', 'page.ts', 'page.jsx', 'page.js'];

/**
 * Rutas privadas y de autenticación del §2.4. La orden dice «siete» y enumera
 * seis; se prueban las seis enumeradas más una hija de `/dashboard`.
 */
const PRIVATE_ROUTES = [
  '/dashboard',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];
const DASHBOARD_CHILD = '/dashboard/agents/new';

const SITEMAP_FORBIDDEN = [
  '/dashboard',
  '/api',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

/** Rutas públicas que resuelve el App Router: cada carpeta con un `page.*`. */
function collectRoutes(dir: string, prefix = ''): string[] {
  const routes: string[] = [];

  if (PAGE_FILES.some((file) => existsSync(join(dir, file)))) {
    routes.push(prefix === '' ? '/' : prefix);
  }

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      routes.push(
        ...collectRoutes(join(dir, entry.name), `${prefix}/${entry.name}`),
      );
    }
  }

  return routes;
}

/** ¿La regla de `headers()` cubre esta ruta? Mismo matcher que usa Next. */
function matches(source: string, pathname: string): boolean {
  const { regex } = buildCustomRoute('header', { source, headers: [] });
  return new RegExp(regex).test(pathname);
}

/** Valores de una cabecera para una ruta, sumando todas las reglas que la cubren. */
function headerValues(rules: HeaderRule[], pathname: string, key: string): string[] {
  return rules
    .filter((rule) => matches(rule.source, pathname))
    .flatMap((rule) => rule.headers)
    .filter((header) => header.key.toLowerCase() === key.toLowerCase())
    .map((header) => header.value);
}

function asArray(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

let headerRules: HeaderRule[];

/**
 * Importa un módulo de `src/app` con la ruta en una variable: Vite no lo resuelve
 * al transformar la prueba, así que mientras el archivo no exista falla el test
 * (RED por import, la que la orden admite para 1 a 4) y no la carga del archivo.
 */
async function loadAppModule<T>(name: string): Promise<T> {
  const target = `../../src/app/${name}`;
  return (await import(/* @vite-ignore */ target)) as T;
}

beforeAll(async () => {
  // `next.config.ts` usa `__dirname` (outputFileTracingRoot) y Vitest lo evalúa
  // como ESM, donde no existe: se define antes de importarlo.
  (globalThis as unknown as { __dirname: string }).__dirname = process.cwd();
  const { default: nextConfig } = await import('../../next.config');
  headerRules = ((await nextConfig.headers?.()) ?? []) as HeaderRule[];
});

describe('T84 · sitemap', () => {
  it('devuelve exactamente https://relt.dev/', async () => {
    const { default: sitemap } = await loadAppModule<typeof import('@/app/sitemap')>('sitemap');
    const entries = await sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([`${SITE}/`]);
  });

  it('cada URL del sitemap existe como ruta en src/app', async () => {
    const { default: sitemap } = await loadAppModule<typeof import('@/app/sitemap')>('sitemap');
    const entries = await sitemap();
    const routes = new Set(collectRoutes(APP_DIR));

    const missing = entries
      .map((entry) => new URL(entry.url).pathname)
      .filter((pathname) => !routes.has(pathname));

    expect(missing, `rutas del sitemap sin page: ${missing.join(' | ')}`).toEqual([]);
  });

  it('no incluye rutas privadas ni de autenticación', async () => {
    const { default: sitemap } = await loadAppModule<typeof import('@/app/sitemap')>('sitemap');
    const entries = await sitemap();

    const forbidden = entries
      .map((entry) => new URL(entry.url).pathname)
      .filter((pathname) =>
        SITEMAP_FORBIDDEN.some(
          (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
        ),
      );

    expect(forbidden, `rutas privadas en el sitemap: ${forbidden.join(' | ')}`).toEqual([]);
  });
});

describe('T84 · robots', () => {
  it('declara el sitemap y solo bloquea /api/', async () => {
    const { default: robots } = await loadAppModule<typeof import('@/app/robots')>('robots');
    const result = robots();

    expect(result.sitemap).toBe(`${SITE}/sitemap.xml`);

    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const star = rules.find((rule) => asArray(rule.userAgent).includes('*'));

    expect(star, 'falta la regla User-Agent: *').toBeDefined();
    expect(asArray(star?.allow)).toContain('/');
    expect(asArray(star?.disallow)).toEqual(['/api/']);
  });
});

describe('T84 · cabeceras de las rutas privadas', () => {
  it.each([...PRIVATE_ROUTES, DASHBOARD_CHILD])(
    '%s lleva X-Robots-Tag: noindex, nofollow',
    (pathname) => {
      const values = headerValues(headerRules, pathname, 'X-Robots-Tag');

      expect(values.length, `sin X-Robots-Tag en ${pathname}`).toBeGreaterThan(0);
      expect(values.every((value) => value === 'noindex, nofollow')).toBe(true);
    },
  );

  it('la home no lleva X-Robots-Tag', () => {
    expect(headerValues(headerRules, '/', 'X-Robots-Tag')).toEqual([]);
  });

  it.each(['/verify-email', '/reset-password'])(
    '%s conserva Referrer-Policy: no-referrer',
    (pathname) => {
      expect(headerValues(headerRules, pathname, 'Referrer-Policy')).toContain('no-referrer');
    },
  );
});

describe('T84 · metadata', () => {
  it('la home declara canonical / y openGraph sin imágenes', async () => {
    const { generateMetadata } = await loadAppModule<typeof import('@/app/page')>('page');
    const metadata = await generateMetadata();

    expect(String(metadata.alternates?.canonical)).toBe('/');

    const openGraph = Array.isArray(metadata.openGraph)
      ? metadata.openGraph[0]
      : metadata.openGraph;

    expect(openGraph, 'falta openGraph en la home').toBeDefined();
    expect(openGraph?.type, 'openGraph.type').toBeTruthy();
    expect(openGraph?.siteName, 'openGraph.siteName').toBeTruthy();
    expect(openGraph?.title, 'openGraph.title').toBeTruthy();
    expect(openGraph?.description, 'openGraph.description').toBeTruthy();
    expect(new URL(String(openGraph?.url), SITE).href).toBe(`${SITE}/`);
    expect(openGraph?.images, 'openGraph.images no se inventa').toBeUndefined();
  });

  it('el layout declara metadataBase = https://relt.dev', async () => {
    const { generateMetadata } = await loadAppModule<typeof import('@/app/layout')>('layout');
    const metadata = await generateMetadata();

    expect(metadata.metadataBase, 'falta metadataBase').toBeDefined();
    expect(new URL(String(metadata.metadataBase)).href).toBe(`${SITE}/`);
  });
});
