/**
 * ORDEN-83 · ANEXO-83-F2 · parte A — T83-F2a: el widget de Turnstile se dibuja
 * también cuando el componente se vuelve a montar con el script ya cargado.
 *
 * El doble de `next/script` es fiel a `next@16.3.3`
 * (`node_modules/next/dist/client/script.js`):
 *
 * - **Primer montaje del documento**: el `<script>` no está en `LoadCache`, así
 *   que `loadScript` lo crea y lo carga (`:109-130`); cuando carga, corre
 *   `onLoad` (`:95-97`) y después `afterLoad`, que llama `onReady` y recién ahí
 *   agrega el `src` a `LoadCache` (`:84-91`).
 * - **Montaje posterior en el mismo documento**: el `src` ya está en
 *   `LoadCache`, `loadScript` sale enseguida (`:72-75`, no hay `onLoad`) y el
 *   único callback que corre es el efecto de `onReady` (`:202-210`).
 *
 * `LoadCache` es un `Set` de módulo (`:38`): vive mientras vive el documento y
 * se pierde con una recarga. Por eso `documento.cargados` se vacía en cada
 * `beforeEach`: cada caso es un documento nuevo.
 *
 * El script que carga es el de Cloudflare y, al ejecutarse, define
 * `window.turnstile`; el doble lo instala antes de llamar `onLoad`, que es el
 * orden real (el `<script>` ejecuta y después dispara `load`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

const TEST_SITE_KEY = '1x00000000000000000000AA';

const env = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
  return { siteKey: '1x00000000000000000000AA' };
});

/** Lo que sobrevive a los montajes del componente pero no a una recarga. */
const documento = vi.hoisted(() => ({ cargados: new Set<string>() }));

const calls = vi.hoisted(() => ({
  login: vi.fn(),
  forgotPassword: vi.fn(),
  push: vi.fn(),
  renders: [] as Array<{ action: string; sitekey: string }>,
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: calls.push }) }));

vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: { children?: React.ReactNode; href?: string }) => (
    <a href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/script', async () => {
  const React = await import('react');

  /** El script de Cloudflare, al ejecutarse, define `window.turnstile`. */
  function instalaElWidget(): void {
    (window as unknown as { turnstile: unknown }).turnstile = {
      render: (_element: HTMLElement, options: Record<string, unknown>) => {
        calls.renders.push({
          action: String(options.action),
          sitekey: String(options.sitekey),
        });
        (options.callback as (token: string) => void)('test-token');
        return `widget-${calls.renders.length}`;
      },
      remove: () => {},
    };
  }

  function Script({
    src,
    onLoad,
    onReady,
  }: {
    src?: string;
    onLoad?: () => void;
    onReady?: () => void;
  }) {
    const clave = src ?? '';
    // script.js:201 — `hasOnReadyEffectCalled`
    const onReadyYaCorrio = React.useRef(false);

    // script.js:202-210 — corre en TODOS los montajes; solo llama `onReady` si
    // el script ya estaba cargado en este documento.
    React.useEffect(() => {
      if (!onReadyYaCorrio.current) {
        if (onReady && clave && documento.cargados.has(clave)) {
          onReady();
        }
        onReadyYaCorrio.current = true;
      }
    }, [onReady, clave]);

    // script.js:69-75 y :95-97 — en el primer montaje carga y llama `onLoad`;
    // en los siguientes sale sin hacer nada (no hay `onLoad`).
    React.useEffect(() => {
      if (documento.cargados.has(clave)) {
        return;
      }
      instalaElWidget();
      onLoad?.();
      onReady?.();
      documento.cargados.add(clave);
    }, [onLoad, onReady, clave]);

    return null;
  }

  return { default: Script };
});

vi.mock('@/lib/auth', () => ({
  login: calls.login,
  forgotPassword: calls.forgotPassword,
}));

import LoginPage from '@/app/login/page';
import ForgotPasswordPage from '@/app/forgot-password/page';
import { Turnstile } from '@/components/turnstile';
import { renderWithI18n } from './render-with-i18n';

function submit(container: HTMLElement): void {
  fireEvent.click(container.querySelector('button[type="submit"]') as HTMLButtonElement);
}

describe('T83-F2a · Turnstile en un segundo montaje del mismo documento', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    documento.cargados.clear();
    calls.renders = [];
    calls.login.mockResolvedValue({ user: {}, organization: {} });
    calls.forgotPassword.mockResolvedValue({ accepted: true });
  });

  afterEach(() => {
    delete (window as unknown as { turnstile?: unknown }).turnstile;
  });

  it('la clave de prueba es la pública de Cloudflare', () => {
    expect(env.siteKey).toBe(TEST_SITE_KEY);
    expect(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toBe(TEST_SITE_KEY);
  });

  it('primer montaje: el widget se dibuja y su token llega al formulario', async () => {
    const { container } = renderWithI18n(<LoginPage />, 'es');

    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'login', sitekey: TEST_SITE_KEY });

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.change(container.querySelector('#password') as HTMLInputElement, {
      target: { value: 'contrasena-larga' },
    });
    submit(container);

    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('test-token');
  });

  it('segundo montaje (login → forgot): el widget se dibuja con la acción nueva y su token llega', async () => {
    const login = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));
    login.unmount();

    const forgot = renderWithI18n(<ForgotPasswordPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(2));
    expect(calls.renders[1]).toEqual({ action: 'forgot', sitekey: TEST_SITE_KEY });

    fireEvent.change(forgot.container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    submit(forgot.container);

    await waitFor(() => expect(calls.forgotPassword).toHaveBeenCalledTimes(1));
    expect(calls.forgotPassword.mock.calls[0][1]).toBe('test-token');
  });

  it('tercer montaje (login → forgot → login): cada montaje dibuja su widget', async () => {
    const primero = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));
    primero.unmount();

    const segundo = renderWithI18n(<ForgotPasswordPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(2));
    segundo.unmount();

    renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(3));
    expect(calls.renders.map((r) => r.action)).toEqual(['login', 'forgot', 'login']);
  });

  it('el token del callback llega a onToken en el primer montaje y en el segundo', async () => {
    const primerToken = vi.fn();
    const primero = renderWithI18n(<Turnstile action="login" onToken={primerToken} />, 'es');
    await waitFor(() => expect(primerToken).toHaveBeenCalledWith('test-token'));
    primero.unmount();

    const segundoToken = vi.fn();
    renderWithI18n(<Turnstile action="forgot" onToken={segundoToken} />, 'es');
    await waitFor(() => expect(segundoToken).toHaveBeenCalledWith('test-token'));
  });
});
