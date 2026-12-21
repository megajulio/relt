/**
 * ORDEN-90 · Landing: accesibilidad (Tramo 2b del POLISH).
 *
 * Un test por regla de la orden (§Pruebas) y por regla del ANEXO-90-A, siempre
 * por la interfaz pública: el render de la landing y el catálogo.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import enJson from '@/i18n/messages/en.json';
import esJson from '@/i18n/messages/es.json';
import AgentDemo from '@/components/landing/AgentDemo';
import LandingV2 from '@/components/landing/LandingV2';
import Observe from '@/components/landing/Observe';
import { renderWithI18n } from './render-with-i18n';

// El selector de idioma vive en la cabecera de la landing y usa `useRouter`.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
}));

const en = enJson as Record<string, string>;
const es = esJson as Record<string, string>;
const CATALOG = { es, en } as const;

const LOCALES = ['es', 'en'] as const;
type Locale = (typeof LOCALES)[number];

/** F1 · las cuatro clases del outline único, tal cual las pide la orden. */
const OUTLINE = [
  'focus-visible:outline',
  'focus-visible:outline-2',
  'focus-visible:outline-offset-2',
  'focus-visible:outline-blue-400',
];

/** F1 · variante con la que el wrapper del selector de idioma lo aplica. */
const OUTLINE_DESCENDANT = OUTLINE.map((token) =>
  token.replace('focus-visible:', '[&_button:focus-visible]:'),
);

function classesOf(el: Element): string[] {
  return (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
}

/** Elemento del que cuelga el outline: el propio o un ancestro (F1). */
function outlineOwner(el: Element): Element | null {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const tokens = classesOf(node);
    if (OUTLINE.every((t) => tokens.includes(t))) return node;
    if (OUTLINE_DESCENDANT.every((t) => tokens.includes(t))) return node;
  }
  return null;
}

/** Todo elemento enfocable por teclado del render. */
function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => !el.hasAttribute('disabled'));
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

describe('F1 · foco visible al instante', () => {
  it('1 · todo a y button del render tiene el outline de F1 y ninguno deja focus:outline-none', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const items = focusables(container);
      expect(items.length, `${locale}: enfocables`).toBeGreaterThan(20);

      for (const el of items) {
        const label = `${locale}: ${el.tagName.toLowerCase()} ${(el.textContent ?? '').slice(0, 24)}`;
        expect(outlineOwner(el), label).not.toBeNull();
        expect(classesOf(el), label).not.toContain('focus:outline-none');
      }
      unmount();
    }
  });

  it('2 · ningún elemento enfocable del render tiene transition-all', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);

      for (const el of focusables(container)) {
        const label = `${locale}: ${el.tagName.toLowerCase()} ${(el.textContent ?? '').slice(0, 24)}`;
        expect(classesOf(el), label).not.toContain('transition-all');
        // El outline nunca puede quedar entre las propiedades transicionadas.
        expect(classesOf(el).join(' '), label).not.toContain('transition-all');
      }
      unmount();
    }
  });
});


describe('F3 · textos alt', () => {
  /** F3 · los dos `alt` aprobados. */
  const ALT: Record<Locale, { robot: string; logo: string }> = {
    es: {
      robot: 'Robot de RELT sosteniendo un teléfono con mensajes de chat',
      logo: 'RELT',
    },
    en: {
      robot: 'RELT robot holding a phone with chat messages',
      logo: 'RELT',
    },
  };

  it('3 · el robot tiene su alt propio y el logo del header «RELT», en es y en', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);

      const robot = container.querySelector('img[src$="logo_celN.png"]');
      const logo = container.querySelector('img[src$="relt-logo.png"]');
      expect(robot, `${locale}: robot`).not.toBeNull();
      expect(logo, `${locale}: logo`).not.toBeNull();

      expect(robot?.getAttribute('alt'), `${locale}: alt del robot`).toBe(ALT[locale].robot);
      expect(logo?.getAttribute('alt'), `${locale}: alt del logo`).toBe(ALT[locale].logo);

      // La clave del logo de la landing vale «RELT» y la del panel no se toca.
      expect(CATALOG[locale]['landing.relt-logo'], `${locale}: clave del logo`).toBe('RELT');
      expect(CATALOG[locale]['dashboard.relt-logo'], `${locale}: clave del panel`).toBeDefined();
      unmount();
    }
  });
});


describe('F4 · estados disabled', () => {
  /** Títulos de n8n, MCP y Embeds en el idioma activo. */
  const roadmapTitles = (locale: Locale) =>
    ['n8n', 'mcp', 'embeds'].map((id) => CATALOG[locale][`landing.developers.${id}.title`]);

  /** Las tarjetas del selector de capacidades (hijos de su grilla). */
  function selectorCards(container: HTMLElement, locale: Locale): HTMLElement[] {
    const grid = container.querySelector('#developers div.mt-12.grid');
    expect(grid, `${locale}: grilla del selector`).not.toBeNull();
    return Array.from((grid as HTMLElement).children) as HTMLElement[];
  }

  /** La tarjeta de n8n, MCP o Embeds, localizada por su título traducido. */
  function roadmapCards(container: HTMLElement, locale: Locale): HTMLElement[] {
    const cards = selectorCards(container, locale);
    return roadmapTitles(locale).map((title) => {
      const card = cards.find((el) => (el.textContent ?? '').includes(title));
      expect(card, `${locale}: tarjeta de ${title}`).toBeDefined();
      return card as HTMLElement;
    });
  }

  it('4 · n8n, MCP y Embeds no son button, no tienen disabled ni opacity, y muestran su badge', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const badge = CATALOG[locale]['landing.developers.state.roadmap'];

      for (const card of roadmapCards(container, locale)) {
        const label = `${locale}: ${card.tagName.toLowerCase()} ${(card.textContent ?? '').slice(0, 20)}`;
        expect(card.tagName.toLowerCase(), label).not.toBe('button');
        expect(card.hasAttribute('disabled'), label).toBe(false);
        expect(card.getAttribute('aria-pressed'), label).toBeNull();
        expect(classesOf(card).join(' '), label).not.toContain('opacity-');
        expect(card.textContent ?? '', label).toContain(badge);
        // Ni el texto de la tarjeta puede quedar atenuado por un `opacity-*`.
        const faded = Array.from(card.querySelectorAll('*')).filter((el) =>
          classesOf(el).some((token) => token.startsWith('opacity-') && token !== 'opacity-100'),
        );
        expect(faded.map((el) => el.tagName), label).toEqual([]);
      }

      // Las tarjetas interactivas siguen siendo botones con aria-pressed.
      const interactive = ['api', 'webhooks', 'sdk'].map(
        (id) => CATALOG[locale][`landing.developers.${id}.title`],
      );
      for (const title of interactive) {
        const heading = Array.from(container.querySelectorAll('#developers h3')).find(
          (h) => (h.textContent ?? '').trim() === title,
        );
        expect(heading, `${locale}: ${title}`).toBeDefined();
        const card = heading!.closest('button');
        expect(card, `${locale}: ${title} sigue siendo button`).not.toBeNull();
        expect(card!.getAttribute('aria-pressed'), `${locale}: ${title}`).not.toBeNull();
      }
      unmount();
    }
  });
});
describe('F5 · estado active', () => {
  it('5 · los CTA azules, los enlaces de acción y las tarjetas que se levantan tienen active:', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const items = focusables(container);

      const has = (el: HTMLElement, prefix: string) =>
        classesOf(el).some((token) => token.startsWith(prefix));

      const ctas = items.filter((el) => classesOf(el).includes('bg-blue-600'));
      expect(ctas.length, `${locale}: CTA azules`).toBeGreaterThanOrEqual(4);
      for (const el of ctas) {
        expect(has(el, 'active:'), `${locale}: CTA ${(el.textContent ?? '').slice(0, 16)}`).toBe(true);
      }

      const links = items.filter((el) => classesOf(el).includes('hover:text-blue-200'));
      expect(links.length, `${locale}: enlaces de acción`).toBeGreaterThanOrEqual(3);
      for (const el of links) {
        expect(has(el, 'active:'), `${locale}: enlace ${(el.textContent ?? '').slice(0, 16)}`).toBe(
          true,
        );
      }

      const lifting = items.filter((el) => classesOf(el).includes('hover:-translate-y-1'));
      expect(lifting.length, `${locale}: tarjetas que se levantan`).toBeGreaterThanOrEqual(3);
      for (const el of lifting) {
        expect(classesOf(el), `${locale}: active de tarjeta`).toContain('active:translate-y-0');
      }
      unmount();
    }
  });
});



describe('F2 · contraste del texto chico', () => {
  it('6 · el StateBadge no usa text-slate-500 ni text-slate-600', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const badges = Array.from(container.querySelectorAll<HTMLElement>('span')).filter((el) =>
        ['available', 'preview', 'roadmap'].some((state) => {
          const text = (el.textContent ?? '').trim().toLowerCase();
          return text === CATALOG[locale][`landing.developers.state.${state}`].toLowerCase();
        }),
      );
      expect(badges.length, `${locale}: badges`).toBeGreaterThanOrEqual(5);

      for (const badge of badges) {
        const classes = classesOf(badge).join(' ');
        expect(classes, `${locale}: ${badge.textContent}`).not.toContain('text-slate-500');
        expect(classes, `${locale}: ${badge.textContent}`).not.toContain('text-slate-600');
      }
      unmount();
    }
  });
});

describe('ANEXO-90-A · dos textos de Observar', () => {
  /** A1 · el texto aprobado del detalle del paso «Resultado». */
  const A1: Record<Locale, string> = {
    es: 'La ejecución de ejemplo produjo un identificador de cotización.',
    en: 'The example run produced a quotation identifier.',
  };

  it('7 · el detalle del paso Resultado es A1 y Observar no afirma una ejecución real', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<Observe />, locale);

      const resultButton = Array.from(container.querySelectorAll('button')).find((button) =>
        (button.textContent ?? '').includes('COT-2026-000052'),
      );
      expect(resultButton, `${locale}: paso Resultado`).toBeDefined();
      fireEvent.click(resultButton as HTMLElement);

      expect(CATALOG[locale]['landing.observe.result.detail'], `${locale}: catálogo`).toBe(
        A1[locale],
      );
      expect(container.textContent ?? '', `${locale}: detalle en el render`).toContain(A1[locale]);

      const text = container.textContent ?? '';
      for (const forbidden of ['resultado real', 'real execution', 'ejecución real']) {
        expect(text.toLowerCase(), `${locale}: ${forbidden}`).not.toContain(forbidden);
      }
      expect(/\breal\b/i.test(text), `${locale}: «real»`).toBe(false);
      unmount();
    }
  });

  it('8 · el badge de Observar dice lo mismo que el cierre de la demo del hero', () => {
    for (const locale of LOCALES) {
      expect(CATALOG[locale]['landing.observe.complete'], `${locale}: catálogo`).toBe(
        CATALOG[locale]['landing.demo.state.completed'],
      );
      expect(CATALOG[locale]['landing.observe.complete'], `${locale}: valor aprobado`).toBe(
        locale === 'es' ? 'Completado' : 'Completed',
      );

      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const observe = container.querySelector('#observe');
      expect(observe, `${locale}: #observe`).not.toBeNull();
      expect(observe?.textContent ?? '', `${locale}: badge`).toContain(
        CATALOG[locale]['landing.demo.state.completed'],
      );
      unmount();
    }
  });
});

describe('ANEXO-90-B · B1, B2 y B3', () => {
  /** Las tarjetas de capacidad de Build (`#agents`): el elemento de B1. */
  function capabilityCards(container: HTMLElement): HTMLElement[] {
    const section = container.querySelector('#agents');
    expect(section, 'sección #agents').not.toBeNull();
    return Array.from((section as HTMLElement).querySelectorAll<HTMLElement>('button')).filter(
      (el) => classesOf(el).includes('p-5') && classesOf(el).includes('rounded-2xl'),
    );
  }

  it('9 · la tarjeta de capacidad de Build tiene duration-300 y no transition-all', () => {
    for (const locale of LOCALES) {
      const { container, unmount } = renderWithI18n(<LandingV2 />, locale);
      const cards = capabilityCards(container);
      expect(cards.length, `${locale}: tarjetas`).toBeGreaterThanOrEqual(6);

      for (const card of cards) {
        const classes = classesOf(card);
        expect(classes, `${locale}: duration-300`).toContain('duration-300');
        expect(classes, `${locale}: transition-all`).not.toContain('transition-all');
        // Sigue usando la lista explícita de F1, no `transition` ni `transition-all`.
        expect(
          classes.some((token) => token.startsWith('transition-[color')),
          `${locale}: MOTION`,
        ).toBe(true);
      }
      unmount();
    }
  });

  /** Avanza `steps` pasos de la animación (900 ms cada uno). */
  function advance(steps: number) {
    act(() => {
      vi.advanceTimersByTime(900 * steps);
    });
  }

  /** Los seis `<li>` de la lista de pasos de la demo. */
  function stepsOf(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll('#agent-demo ol li')) as HTMLElement[];
  }

  /** La hora del paso: el `<span>` con `shrink-0` y `text-[11px]` (no el glifo). */
  function hourOf(li: HTMLElement): HTMLElement {
    const span = Array.from(li.querySelectorAll('span')).find(
      (el) => classesOf(el).includes('shrink-0') && classesOf(el).includes('text-[11px]'),
    );
    expect(span, 'hora del paso').toBeDefined();
    return span as HTMLElement;
  }

  it('10 · la hora del paso hecho y la del pendiente se distinguen', () => {
    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
        // Paso 2: li0 y li1 hechos, li2 activo, li3.. li5 pendientes.
        advance(2);
        const items = stepsOf(container);
        expect(items.length, `${locale}: pasos`).toBe(6);

        const done = hourOf(items[1]);
        const pending = hourOf(items[3]);

        expect((done.textContent ?? '').trim(), `${locale}: hora del hecho`).toBe('10:24');
        expect((pending.textContent ?? '').trim(), `${locale}: hora del pendiente`).toBe('—');

        expect(classesOf(done), `${locale}: hecho`).toContain('text-slate-300');
        expect(classesOf(pending), `${locale}: pendiente`).toContain('text-slate-400');
        expect(classesOf(done).join(' '), `${locale}: distintas`).not.toBe(
          classesOf(pending).join(' '),
        );
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('11 · el detalle del paso hecho, del activo y del pendiente', () => {
    vi.useFakeTimers();
    try {
      for (const locale of LOCALES) {
        const { container, unmount } = renderWithI18n(<AgentDemo />, locale);
        advance(2);
        const items = stepsOf(container);

        const detailOf = (li: HTMLElement) => {
          const paragraph = li.querySelector('p');
          expect(paragraph, 'detalle del paso').not.toBeNull();
          return paragraph as HTMLElement;
        };

        expect(classesOf(detailOf(items[1])), `${locale}: hecho`).toContain('text-slate-300');
        expect(classesOf(detailOf(items[2])), `${locale}: activo`).toContain('text-blue-300');
        expect(classesOf(detailOf(items[3])), `${locale}: pendiente`).toContain('text-slate-400');
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});
