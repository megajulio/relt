/**
 * ORDEN-88 · Landing: honestidad comercial y errores evidentes (Tramo 1 del POLISH).
 *
 * Un test por regla del §Pruebas de la orden. Siempre por la interfaz pública:
 * el catálogo (es/en) y el render de los componentes.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import enJson from '@/i18n/messages/en.json';
import esJson from '@/i18n/messages/es.json';
import LandingV2 from '@/components/landing/LandingV2';
import { renderWithI18n } from './render-with-i18n';

// El selector de idioma vive en la cabecera de la landing y usa `useRouter`.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
}));

const en = enJson as Record<string, string>;
const es = esJson as Record<string, string>;

const LOCALES = ['es', 'en'] as const;
type Locale = (typeof LOCALES)[number];

const CATALOG: Record<Locale, Record<string, string>> = { es, en };

/** §Textos aprobados de la ORDEN-88, literales. */
const T1: Record<Locale, string> = {
  es: 'Sandbox gratuito con un límite de consumo de USD 5 al mes.',
  en: 'Free sandbox with a monthly usage cap of USD 5.',
};

/** Cualquier plazo en días del trial: «10 días», «10 days», «10-day». */
const DAY_DEADLINE = /10\s*d[ií]as|10\s*days|10-day/i;

/** Texto visible de un contenedor, con los espacios colapsados. */
function visibleText(container: HTMLElement): string {
  return (container.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

beforeAll(() => {
  // jsdom no implementa matchMedia; AgentDemo lo usa al montar.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

describe('A1 · trial sin plazo en días (T1)', () => {
  it('1 · ningún texto de landing del catálogo (es/en) menciona un plazo en días', () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(CATALOG[locale])) {
        if (!key.startsWith('landing.')) continue;
        expect(DAY_DEADLINE.test(value), `${locale}:${key} → ${value}`).toBe(false);
      }
    }
  });

  it('1b · el render de la landing no menciona un plazo en días', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      expect(DAY_DEADLINE.test(visibleText(container)), locale).toBe(false);
      unmount();
    }
  });

  it('2 · T1 aparece literal en es y en', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      expect(visibleText(container), locale).toContain(T1[locale]);
      unmount();
    }
  });

  it('2b · T1 aparece exactamente 1 vez dentro de la sección de Pricing (es y en)', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const pricing = container.querySelector('#pricing');
      expect(pricing, locale).not.toBeNull();
      expect(occurrences(visibleText(pricing as HTMLElement), T1[locale]), locale).toBe(1);
      unmount();
    }
  });
});
