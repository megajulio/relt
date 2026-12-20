/**
 * ORDEN-88 · Landing: honestidad comercial y errores evidentes (Tramo 1 del POLISH).
 *
 * Un test por regla del §Pruebas de la orden. Siempre por la interfaz pública:
 * el catálogo (es/en) y el render de los componentes.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import enJson from '@/i18n/messages/en.json';
import esJson from '@/i18n/messages/es.json';
import { act } from '@testing-library/react';
import LandingV2 from '@/components/landing/LandingV2';
import AgentDemo from '@/components/landing/AgentDemo';
import Observe from '@/components/landing/Observe';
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

const T2: Record<Locale, string> = {
  es: 'Conexión con WhatsApp Cloud API de Meta.',
  en: "Connect to Meta's WhatsApp Cloud API.",
};

const T3: Record<Locale, string> = {
  es: 'SLOs y alertas con Prometheus.',
  en: 'SLOs and alerts with Prometheus.',
};

/** Badge existente de Desarrolladores para n8n, MCP y Embeds (A2). */
const ROADMAP_BADGE: Record<Locale, string> = {
  es: es['landing.developers.state.roadmap'],
  en: en['landing.developers.state.roadmap'],
};

/** Texto actual de la tarjeta de la prueba sobre la tarjeta de crédito (se conserva tal cual). */
const NO_CREDIT_CARD: Record<Locale, string> = {
  es: 'No hace falta tarjeta.',
  en: 'No credit card required.',
};

/** A7 · subtítulo de Conecta (ANEXO-88-A), literal. */
const SUBTITLE_KEY = 'landing.test-your-agents-quickly-in-the-sandbox';
const SUBTITLE: Record<Locale, string> = {
  es: 'Prueba tus agentes rápido en el sandbox.',
  en: 'Test your agents quickly in the sandbox.',
};

/** Lo que el subtítulo de Conecta ya no puede afirmar (A7). */
const SUBTITLE_FORBIDDEN = ['números de empresa reales', 'real business numbers'];

/** Lo que la tarjeta «Producción» de Pricing ya no puede renderizar (A8). */
const PRICING_FORBIDDEN = [
  '¿Listo para un número real de WhatsApp?',
  'Ready for a real WhatsApp number?',
  'Connect a real WhatsApp number',
  'Production infrastructure',
];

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

describe('A6 · Cloudflare Email Obfuscation', () => {
  const IDENTIFIER = 'sales-assistant@1.1.1';
  const PATTERN = /\S+@\d+\.\d+\.\d+/;

  function textNodes(root: HTMLElement): string[] {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const out: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      out.push(node.nodeValue ?? '');
    }
    return out;
  }

  function expectSplitRender(root: HTMLElement, where: string) {
    for (const node of textNodes(root)) {
      expect(PATTERN.test(node), `${where} → ${JSON.stringify(node)}`).toBe(false);
    }
    expect(visibleText(root), where).toContain(IDENTIFIER);
  }

  it('9 · LandingV2 no emite el patrón nombre@versión en ningún nodo de texto (es y en)', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      expectSplitRender(container, `LandingV2 ${locale}`);
      unmount();
    }
  });

  it('9b · AgentDemo, en los 6 pasos, mantiene el «@» en su propio nodo (es y en)', () => {
    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
        for (let step = 0; step < 6; step++) {
          expectSplitRender(container, `AgentDemo ${locale} paso ${step}`);
          act(() => {
            vi.advanceTimersByTime(900);
          });
        }
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('A5 · «in» → «en»', () => {
  it('8 · el titular de Conecta en es dice «Agente en Producción» y no «in Producción»', () => {
    expect(es['landing.in']).toBe('en');

    const { container, unmount } = renderWithI18n(<LandingV2 />, 'es');
    const title = container.querySelector('#product h2');
    expect(title).not.toBeNull();
    const text = visibleText(title as HTMLElement);

    expect(text).toContain('Agente en Producción');
    expect(text).not.toContain('in Producción');
    unmount();
  });
});

describe('A4 · insignia de Meta', () => {
  it('7 · LandingV2 no renderiza meta.png ni «Meta Business Partners»; el robot sigue', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const images = Array.from(container.querySelectorAll('img'));
      const src = (img: Element) => img.getAttribute('src') ?? '';

      expect(images.filter((img) => src(img).includes('meta.png')).length, locale).toBe(0);
      expect(visibleText(container), locale).not.toContain('Meta Business Partners');
      expect(images.filter((img) => src(img).includes('logo_celN.png')).length, locale).toBe(1);
      unmount();
    }
  });
});

describe('A3 · observabilidad (T3)', () => {
  it('6 · Observe no renderiza «100%», «~10ms» ni «p95»; sí renderiza T3', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<Observe />, locale);
      const text = visibleText(container);
      for (const forbidden of ['100%', '~10ms', 'p95']) {
        expect(text, `${locale} · ${forbidden}`).not.toContain(forbidden);
      }
      expect(text, locale).toContain(T3[locale]);
      unmount();
    }
  });
});

describe('A2 · Meta (T2) y textos sin respaldo', () => {
  it('3 · landing.meta-production-ready es igual a T2 en es y en', () => {
    expect(es['landing.meta-production-ready']).toBe(T2.es);
    expect(en['landing.meta-production-ready']).toBe(T2.en);
  });

  it('3b · la fila de pruebas del hero renderiza T2 en es y en', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      expect(visibleText(container), locale).toContain(T2[locale]);
      unmount();
    }
  });

  it('4 · la tarjeta Meta de Conecta muestra «En camino», contiene T2 y no enlaza a nada', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const card = container.querySelectorAll('#product article')[1];
      expect(card, locale).not.toBeNull();
      const text = visibleText(card as HTMLElement);

      expect(text, locale).toContain(T2[locale]);
      expect(text, locale).toContain(ROADMAP_BADGE[locale]);
      expect((card as Element).querySelectorAll('a').length, locale).toBe(0);
      expect(text, locale).not.toContain('Pasa a producción');
      expect(text, locale).not.toContain('Go live');
      expect(text, locale).not.toContain('Conectar Meta');
      expect(text, locale).not.toContain('Connect Meta');
      unmount();
    }
  });

  it('5 · no quedan «No billing during the trial», «DEVELOPER TRIAL» ni el cobro en prueba', () => {
    const forbidden = [
      'Sin cobros durante la prueba',
      'No se cobra durante la prueba',
      'No billing during the trial',
      'DEVELOPER TRIAL',
      'PRUEBA DE DESARROLLADOR',
    ];
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const text = visibleText(container);
      for (const phrase of forbidden) {
        expect(text, `${locale} · ${phrase}`).not.toContain(phrase);
      }
      // Texto actual del catálogo (la orden manda conservarlo tal cual, no el literal de la orden).
      expect(text, locale).toContain(NO_CREDIT_CARD[locale]);
      unmount();
    }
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

describe('A7 · subtítulo de Conecta', () => {
  it('10 · el subtítulo dice el texto de A7 y no promete Meta ni números reales (es y en)', () => {
    for (const locale of LOCALES) {
      expect(CATALOG[locale][SUBTITLE_KEY], `${locale}:${SUBTITLE_KEY}`).toBe(SUBTITLE[locale]);
    }

    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const subtitle = container.querySelector('#product h2 + p');
      expect(subtitle, `${locale}: subtítulo de Conecta`).not.toBeNull();
      const text = visibleText(subtitle as HTMLElement);

      expect(text, locale).toBe(SUBTITLE[locale]);
      expect(text, locale).not.toContain('Meta');
      for (const phrase of SUBTITLE_FORBIDDEN) {
        expect(text, `${locale} · ${phrase}`).not.toContain(phrase);
      }
      unmount();
    }
  });
});

describe('A8 · tarjeta «Producción» de Pricing y badges «En camino»', () => {
  /** Badges: los elementos cuyo texto visible es exactamente el del estado. */
  function badgesWithText(root: Element, label: string): Element[] {
    return Array.from(root.querySelectorAll('span')).filter(
      (element) => visibleText(element as HTMLElement) === label,
    );
  }

  it('11 · la tarjeta Producción no promete un número real y muestra «En camino» y T2 (es y en)', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const card = container.querySelector('#pricing article');
      expect(card, `${locale}: tarjeta Producción de Pricing`).not.toBeNull();
      const text = visibleText(card as HTMLElement);

      for (const phrase of PRICING_FORBIDDEN) {
        expect(text, `${locale} · tarjeta · ${phrase}`).not.toContain(phrase);
      }
      expect(text, locale).toContain(CATALOG[locale]['landing.production-2']);
      expect(text, locale).toContain(ROADMAP_BADGE[locale]);
      expect(text, locale).toContain(T2[locale]);

      // La promesa no sobrevive en ninguna otra parte de la página.
      const page = visibleText(container);
      for (const phrase of PRICING_FORBIDDEN) {
        expect(page, `${locale} · página · ${phrase}`).not.toContain(phrase);
      }
      unmount();
    }
  });

  it('12 · los badges «En camino» de Conecta y Pricing copian las clases del de Desarrolladores', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);

      const developers = container.querySelector('#developers');
      expect(developers, `${locale}: Desarrolladores`).not.toBeNull();
      const reference = badgesWithText(developers as Element, ROADMAP_BADGE[locale]);
      expect(reference.length, `${locale}: badges de roadmap en Desarrolladores`).toBeGreaterThan(0);
      const referenceClass = reference[0].className;
      for (const badge of reference) {
        expect(badge.className, `${locale}: badge de Desarrolladores`).toBe(referenceClass);
      }

      const connectCard = container.querySelectorAll('#product article')[1];
      expect(connectCard, `${locale}: tarjeta Meta de Conecta`).not.toBeNull();
      const connect = badgesWithText(connectCard, ROADMAP_BADGE[locale]);
      expect(connect.length, `${locale}: badges en la tarjeta Meta`).toBe(1);
      expect(connect[0].className, `${locale}: badge de Conecta`).toBe(referenceClass);

      const pricingCard = container.querySelector('#pricing article');
      expect(pricingCard, `${locale}: tarjeta Producción de Pricing`).not.toBeNull();
      const pricing = badgesWithText(pricingCard as Element, ROADMAP_BADGE[locale]);
      expect(pricing.length, `${locale}: badges en la tarjeta Producción`).toBe(1);
      expect(pricing[0].className, `${locale}: badge de Pricing`).toBe(referenceClass);

      unmount();
    }
  });
});
