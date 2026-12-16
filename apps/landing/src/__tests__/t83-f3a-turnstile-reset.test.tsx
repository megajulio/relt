/**
 * ORDEN-83 · ANEXO-83-F3-arreglo · parte A — T83-F3a: los tokens de Turnstile
 * sirven UNA sola vez.
 *
 * Después de cada envío que no termina en éxito (una respuesta de error de la
 * api, incluida `captcha_failed`, o un fallo de red), la página descarta el
 * token usado y el widget pide otro (`turnstile.reset(widgetId)`); el siguiente
 * envío lleva un token DISTINTO del anterior. Cuando el widget avisa que el
 * token venció o dio error, pide otro solo, sin recargar. El camino de éxito no
 * cambia.
 *
 * El doble de `window.turnstile` sigue a Cloudflare: `render` devuelve un id;
 * `reset(id)` vuelve a correr el desafío y entrega OTRO token por el callback;
 * `expired-callback` y `error-callback` se disparan desde la prueba. El doble de
 * `next/script` es el de T83-F2a (`LoadCache` del documento; en un remontaje
 * `next` llama `onReady` y no `onLoad`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';

/** La clave de prueba PÚBLICA de Cloudflare: ninguna llamada real. */
const TEST_SITE_KEY = '1x00000000000000000000AA';

// `vi.hoisted` corre antes de los imports: la clave tiene que estar puesta
// cuando se evalúa `components/turnstile.tsx`.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
});

/** Lo que sobrevive a los montajes del componente pero no a una recarga. */
const documento = vi.hoisted(() => ({ cargados: new Set<string>() }));

/** El widget de Cloudflare: ids, tokens entregados, resets y callbacks. */
const doble = vi.hoisted(() => ({
  widgets: 0,
  tokens: 0,
  resetCalls: [] as string[],
  callbacks: new Map<
    string,
    { token: (token: string) => void; expired: () => void; error: () => void }
  >(),
}));

const calls = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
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
        doble.widgets += 1;
        const id = `widget-${doble.widgets}`;
        const token = options.callback as (value: string) => void;
        const entregaOtro = () => {
          doble.tokens += 1;
          token(`token-${doble.tokens}`);
        };
        calls.renders.push({
          action: String(options.action),
          sitekey: String(options.sitekey),
        });
        doble.callbacks.set(id, {
          token,
          expired: options['expired-callback'] as () => void,
          error: options['error-callback'] as () => void,
        });
        entregaOtro();
        return id;
      },
      remove: (id: string) => {
        doble.callbacks.delete(id);
      },
      // Cloudflare: `reset(id)` vuelve a correr el desafío y entrega otro token.
      reset: (id: string) => {
        doble.resetCalls.push(id);
        const widget = doble.callbacks.get(id);
        if (widget) {
          doble.tokens += 1;
          widget.token(`token-${doble.tokens}`);
        }
      },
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

    // script.js:202-210 — en un remontaje, con el script ya cargado, solo `onReady`.
    React.useEffect(() => {
      if (!onReadyYaCorrio.current) {
        if (onReady && clave && documento.cargados.has(clave)) {
          onReady();
        }
        onReadyYaCorrio.current = true;
      }
    }, [onReady, clave]);

    // script.js:69-75 y :95-97 — en el primer montaje carga y llama `onLoad`.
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
  register: calls.register,
  forgotPassword: calls.forgotPassword,
}));

import LoginPage from '@/app/login/page';
import RegisterPage from '@/app/register/page';
import ForgotPasswordPage from '@/app/forgot-password/page';
import es from '@/i18n/messages/es.json';
import { renderWithI18n } from './render-with-i18n';

const esText = es as Record<string, string>;

function submit(container: HTMLElement): void {
  fireEvent.click(container.querySelector('button[type="submit"]') as HTMLButtonElement);
}

function llenarLogin(container: HTMLElement): void {
  fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
    target: { value: 'ana@example.invalid' },
  });
  fireEvent.change(container.querySelector('#password') as HTMLInputElement, {
    target: { value: 'contrasena-larga' },
  });
}

function llenarRegister(container: HTMLElement): void {
  fireEvent.change(container.querySelector('#name') as HTMLInputElement, {
    target: { value: 'Ana' },
  });
  fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
    target: { value: 'ana@example.invalid' },
  });
  fireEvent.change(container.querySelector('#password') as HTMLInputElement, {
    target: { value: 'contrasena-larga' },
  });
  fireEvent.change(container.querySelector('#organizationName') as HTMLInputElement, {
    target: { value: 'Org' },
  });
}

function llenarForgot(container: HTMLElement): void {
  fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
    target: { value: 'ana@example.invalid' },
  });
}

describe('T83-F3a · un token nuevo después de cada envío fallido', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    documento.cargados.clear();
    doble.widgets = 0;
    doble.tokens = 0;
    doble.resetCalls = [];
    doble.callbacks.clear();
    calls.renders = [];
    calls.login.mockResolvedValue({ user: {}, organization: {} });
    calls.register.mockResolvedValue({ user: {}, organization: {} });
    calls.forgotPassword.mockResolvedValue({ accepted: true });
  });

  afterEach(() => {
    delete (window as unknown as { turnstile?: unknown }).turnstile;
  });

  it('login: un 401 descarta el token y el siguiente envío lleva otro', async () => {
    calls.login.mockRejectedValueOnce(
      Object.assign(new Error('Credenciales inválidas'), { status: 401 }),
    );
    const { container } = renderWithI18n(<LoginPage />, 'es');

    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'login', sitekey: TEST_SITE_KEY });

    llenarLogin(container);
    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('token-1');

    await waitFor(() =>
      expect(screen.queryByText('Credenciales inválidas')).not.toBeNull(),
    );

    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(2));
    expect(calls.login.mock.calls[1][2]).toBe('token-2');
    expect(calls.login.mock.calls[1][2]).not.toBe(calls.login.mock.calls[0][2]);
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('login: un 403 captcha_failed también pide otro token', async () => {
    calls.login.mockRejectedValueOnce(
      Object.assign(new Error('captcha_failed'), { status: 403, code: 'captcha_failed' }),
    );
    const { container } = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));

    llenarLogin(container);
    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('token-1');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.captcha_failed'])).not.toBeNull(),
    );

    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(2));
    expect(calls.login.mock.calls[1][2]).toBe('token-2');
    expect(calls.login.mock.calls[1][2]).not.toBe(calls.login.mock.calls[0][2]);
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('register: un error descarta el token y el siguiente envío lleva otro', async () => {
    calls.register.mockRejectedValueOnce(
      Object.assign(new Error('email_domain_not_allowed'), {
        status: 422,
        code: 'email_domain_not_allowed',
      }),
    );
    const { container } = renderWithI18n(<RegisterPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'register', sitekey: TEST_SITE_KEY });

    llenarRegister(container);
    submit(container);
    await waitFor(() => expect(calls.register).toHaveBeenCalledTimes(1));
    expect(calls.register.mock.calls[0][4]).toBe('token-1');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.email_domain_not_allowed'])).not.toBeNull(),
    );

    submit(container);
    await waitFor(() => expect(calls.register).toHaveBeenCalledTimes(2));
    expect(calls.register.mock.calls[1][4]).toBe('token-2');
    expect(calls.register.mock.calls[1][4]).not.toBe(calls.register.mock.calls[0][4]);
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('forgot: un error descarta el token y el siguiente envío lleva otro', async () => {
    calls.forgotPassword.mockRejectedValueOnce(
      Object.assign(new Error('rate_limit_exceeded'), {
        status: 429,
        code: 'rate_limit_exceeded',
      }),
    );
    const { container } = renderWithI18n(<ForgotPasswordPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'forgot', sitekey: TEST_SITE_KEY });

    llenarForgot(container);
    submit(container);
    await waitFor(() => expect(calls.forgotPassword).toHaveBeenCalledTimes(1));
    expect(calls.forgotPassword.mock.calls[0][1]).toBe('token-1');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.rate_limited'])).not.toBeNull(),
    );

    submit(container);
    await waitFor(() => expect(calls.forgotPassword).toHaveBeenCalledTimes(2));
    expect(calls.forgotPassword.mock.calls[1][1]).toBe('token-2');
    expect(calls.forgotPassword.mock.calls[1][1]).not.toBe(
      calls.forgotPassword.mock.calls[0][1],
    );
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('expired-callback: el widget pide otro token solo, sin recargar', async () => {
    const { container } = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(doble.callbacks.has('widget-1')).toBe(true));

    await act(async () => {
      doble.callbacks.get('widget-1')!.expired();
    });

    llenarLogin(container);
    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('token-2');
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('error-callback: el widget pide otro token solo, sin recargar', async () => {
    const { container } = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(doble.callbacks.has('widget-1')).toBe(true));

    await act(async () => {
      doble.callbacks.get('widget-1')!.error();
    });

    llenarLogin(container);
    submit(container);
    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('token-2');
    expect(doble.resetCalls).toEqual(['widget-1']);
  });

  it('el camino de éxito no cambia: entra y no pide otro token', async () => {
    const { container } = renderWithI18n(<LoginPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));

    llenarLogin(container);
    submit(container);
    await waitFor(() => expect(calls.push).toHaveBeenCalledWith('/dashboard'));
    expect(calls.login.mock.calls[0][2]).toBe('token-1');
    expect(doble.resetCalls).toEqual([]);
  });
});
