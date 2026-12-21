/**
 * ORDEN-90 · Landing: accesibilidad (Tramo 2b del POLISH).
 *
 * Un test por regla de la orden (§Pruebas) y por regla del ANEXO-90-A, siempre
 * por la interfaz pública: el render de la landing y el catálogo.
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
