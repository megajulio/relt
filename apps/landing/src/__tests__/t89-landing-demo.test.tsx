/**
 * ORDEN-89 · Landing: coherencia de la demostración (Tramo 2 del POLISH).
 *
 * Un test por regla de la orden (§Pruebas), siempre por la interfaz pública: el
 * catálogo (es/en) y el render de los componentes. Los textos D1–D6 son
 * literales aprobados: se escriben aquí tal cual.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import enJson from '@/i18n/messages/en.json';
import esJson from '@/i18n/messages/es.json';
import AgentDemo from '@/components/landing/AgentDemo';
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

/** Los seis pasos de la animación (0 a 5). */
const LAST = 5;

/** D1 · título de la demo. */
const D1: Record<Locale, string> = {
  es: 'Ejemplo de ejecución',
  en: 'Example run',
};

/** D2 · badge de ejecución de la cabecera. */
const D2: Record<Locale, string> = {
  es: 'Ejemplo',
  en: 'Example',
};

/** D3 · los cinco estados. */
const D3 = {
  running: { es: 'En curso', en: 'Running' },
  completed: { es: 'Completado', en: 'Completed' },
  active: { es: 'Activo', en: 'Active' },
  success: { es: 'Correcto', en: 'Success' },
  pending: { es: 'Pendiente', en: 'Pending' },
} as const;

/** D4 · mensaje del cliente (hero y Observar). */
const D4: Record<Locale, string> = {
  es: 'Necesito 30 camisetas blancas.',
  en: 'I need 30 white T-shirts.',
};

/** Texto visible de un contenedor, con los espacios colapsados. */
/** D5 · nota bajo la demo del hero. */
const D5: Record<Locale, string> = {
  es: 'Valores ilustrativos.',
  en: 'Illustrative values.',
};

/** D6 · botón de repetición. */
const D6: Record<Locale, string> = {
  es: 'Ver de nuevo',
  en: 'Play again',
};

/** Texto visible de un contenedor, con los espacios colapsados. */
function visibleText(container: HTMLElement): string {
  return (container.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** El badge de estado de la cabecera de la demo (hermano del título). */
function headerBadge(container: HTMLElement): HTMLElement {
  const title = container.querySelector('#agent-demo-title');
  return (title as Element).parentElement?.nextElementSibling as HTMLElement;
}

/** Avanza `steps` pasos de la animación (900 ms cada uno). */
function advance(container: HTMLElement, steps: number) {
  void container;
  act(() => {
    vi.advanceTimersByTime(900 * steps);
  });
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

describe('D1 · título de la demo', () => {
  it('1 · el título es D1 y no queda «DEMO DE AGENTE REAL», «REAL AGENT DEMO» ni «real»', () => {
    for (const locale of LOCALES) {
      expect(CATALOG[locale]['landing.demo.example-run'], locale).toBe(D1[locale]);

      const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
      const title = container.querySelector('#agent-demo-title');
      expect(title, `${locale}: título`).not.toBeNull();
      const text = visibleText(title as HTMLElement);

      expect(text, locale).toBe(D1[locale]);
      expect(text.toLowerCase(), `${locale}: «real» como adjetivo`).not.toContain('real');

      const demo = visibleText(container);
      for (const phrase of ['DEMO DE AGENTE REAL', 'REAL AGENT DEMO']) {
        expect(demo, `${locale} · ${phrase}`).not.toContain(phrase);
      }
      unmount();
    }
  });
});

describe('D2 · badge de la cabecera', () => {
  it('2 · ningún paso muestra «LIVE» y el badge de ejecución es D2', () => {
    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);

        for (let step = 0; step <= LAST; step++) {
          const demo = visibleText(container);
          expect(/\bLIVE\b/i.test(demo), `${locale} paso ${step}: LIVE`).toBe(false);

          const expected = step === LAST ? D3.completed[locale] : D2[locale];
          expect(visibleText(headerBadge(container)), `${locale} paso ${step}`).toBe(expected);

          if (step < LAST) advance(container, 1);
        }
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});


describe('D3 · estados de la demo', () => {
  /** Los literales en inglés que hoy están escritos a mano en `AgentDemo.tsx`. */
  const ENGLISH_STATES = ['RUNNING', 'COMPLETED', 'ACTIVE', 'SUCCESS', 'pending'];

  it('3 · los cinco estados salen del catálogo y se recorren todos los pasos (es y en)', () => {
    for (const locale of LOCALES) {
      for (const [name, values] of Object.entries(D3)) {
        expect(CATALOG[locale][`landing.demo.state.${name}`], `${locale}:${name}`).toBe(
          values[locale],
        );
      }
    }

    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
        const seen = new Set<string>();

        for (let step = 0; step <= LAST; step++) {
          const demo = visibleText(container);

          if (locale === 'es') {
            for (const phrase of ENGLISH_STATES) {
              // Palabra completa: «delivered» no cuenta como «live».
              expect(
                new RegExp(`\\b${phrase}\\b`, 'i').test(demo),
                `es paso ${step} · ${phrase}`,
              ).toBe(false);
            }
          }

          for (const values of Object.values(D3)) {
            if (demo.includes(values[locale])) seen.add(values[locale]);
          }

          if (step < LAST) advance(container, 1);
        }

        expect([...seen].sort(), locale).toEqual(
          Object.values(D3)
            .map((values) => values[locale])
            .sort(),
        );
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('D4 · mensaje del cliente', () => {
  function textsIn(root: Element, value: string): string[] {
    return Array.from(root.querySelectorAll('*'))
      .map((element) => visibleText(element as HTMLElement))
      .filter((text) => text === value);
  }

  it('4 · el mensaje es D4 en el hero y en Observar, idéntico (es y en)', () => {
    for (const locale of LOCALES) {
      expect(CATALOG[locale]['landing.demo.customer-message'], locale).toBe(D4[locale]);

      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const demo = container.querySelector('#agent-demo');
      const observe = container.querySelector('#observe');
      expect(demo, `${locale}: demo`).not.toBeNull();
      expect(observe, `${locale}: Observar`).not.toBeNull();

      const inDemo = textsIn(demo as Element, D4[locale]);
      const inObserve = textsIn(observe as Element, D4[locale]);
      expect(inDemo.length, `${locale}: hero`).toBeGreaterThan(0);
      expect(inObserve.length, `${locale}: Observar`).toBeGreaterThan(0);

      // Idéntico entre secciones: el mismo texto exacto (y ninguno del otro idioma).
      for (const text of [...inDemo, ...inObserve]) {
        expect(text, `${locale}: idéntico`).toBe(D4[locale]);
      }
      // Ninguno del otro idioma.
      const page = visibleText(container);
      if (locale === 'es') {
        expect(page, 'es: mensaje en inglés').not.toContain(D4.en);
      } else {
        expect(page, 'en: mensaje en español').not.toContain('Necesito 30');
      }
      unmount();
    }
  });
});


describe('D5 · valores ilustrativos', () => {
  it('5 · la nota D5 aparece exactamente una vez, debajo de la demo del hero', () => {
    for (const locale of LOCALES) {
      expect(CATALOG[locale]['landing.demo.illustrative-values'], locale).toBe(D5[locale]);

      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const page = visibleText(container);
      expect(page.split(D5[locale]).length - 1, `${locale}: apariciones`).toBe(1);

      const demo = container.querySelector('#agent-demo');
      expect(demo, `${locale}: demo`).not.toBeNull();
      const notes = Array.from((demo as Element).querySelectorAll('p')).filter(
        (paragraph) => visibleText(paragraph as HTMLElement) === D5[locale],
      );
      expect(notes.length, `${locale}: nota`).toBe(1);

      const footer = (demo as Element).querySelector('footer');
      expect(footer, `${locale}: pie de la demo`).not.toBeNull();
      expect(
        (footer as Element).compareDocumentPosition(notes[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
        `${locale}: la nota va debajo`,
      ).toBeTruthy();
      unmount();
    }
  });
});


describe('D6 · botón de repetición', () => {
  it('6 · el botón dice D6 y al pulsarlo la demo vuelve al paso inicial', () => {
    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        expect(CATALOG[locale]['landing.demo.play-again'], locale).toBe(D6[locale]);

        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
        advance(container, LAST);
        expect(visibleText(headerBadge(container)), `${locale}: al final`).toBe(
          D3.completed[locale],
        );

        const button = container.querySelector('#agent-demo button') as HTMLElement | null;
        expect(button, `${locale}: botón`).not.toBeNull();
        expect(visibleText(button as HTMLElement), locale).toBe(D6[locale]);

        fireEvent.click(button as HTMLElement);

        expect(visibleText(headerBadge(container)), `${locale}: vuelve al inicio`).toBe(D2[locale]);
        const footer = visibleText(container.querySelector('#agent-demo footer') as HTMLElement);
        expect(footer, `${locale}: pasos sin ejecutar`).toContain(D3.pending[locale]);
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

