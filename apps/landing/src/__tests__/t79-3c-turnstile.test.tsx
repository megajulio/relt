/**
 * ORDEN-79 · Bloque 3 (ANEXO-79-A A-8 y ANEXO-79-E E-2.2) — T79-3c.
 *
 * Turnstile SIN paquete nuevo: el script de Cloudflare se carga con `next/script`
 * y el widget se dibuja en modo explícito con la `action` de cada formulario.
 * Los tests usan la clave de prueba PÚBLICA de Cloudflare (la que siempre pasa) y
 * simulan el widget: ninguna llamada real.
 *
 * También el error de dominio desechable del registro (`email_domain_not_allowed`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';

const TEST_SITE_KEY = '1x00000000000000000000AA';

const env = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = '1x00000000000000000000AA';
  return { siteKey: '1x00000000000000000000AA' };
});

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

  function Script({ onLoad }: { onLoad?: () => void }) {
    React.useEffect(() => {
      onLoad?.();
    }, [onLoad]);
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

function installWidget(): void {
  calls.renders = [];
  (window as unknown as { turnstile: unknown }).turnstile = {
    render: (_element: HTMLElement, options: Record<string, unknown>) => {
      calls.renders.push({
        action: String(options.action),
        sitekey: String(options.sitekey),
      });
      (options.callback as (token: string) => void)('test-token');
      return 'widget-1';
    },
    remove: () => {},
  };
}

function fillRegister(container: HTMLElement, email: string): void {
  fireEvent.change(container.querySelector('#name') as HTMLInputElement, {
    target: { value: 'Ana' },
  });
  fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
    target: { value: email },
  });
  fireEvent.change(container.querySelector('#password') as HTMLInputElement, {
    target: { value: 'contrasena-larga' },
  });
  fireEvent.change(container.querySelector('#organizationName') as HTMLInputElement, {
    target: { value: 'Org' },
  });
}

function submit(container: HTMLElement): void {
  fireEvent.click(container.querySelector('button[type="submit"]') as HTMLButtonElement);
}

describe('T79-3c · Turnstile en los tres formularios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installWidget();
    calls.login.mockResolvedValue({ user: {}, organization: {} });
    calls.register.mockResolvedValue({ user: {}, organization: {} });
    calls.forgotPassword.mockResolvedValue({ accepted: true });
  });

  afterEach(() => {
    delete (window as unknown as { turnstile?: unknown }).turnstile;
  });

  it('la clave configurada es la de prueba pública', () => {
    expect(env.siteKey).toBe(TEST_SITE_KEY);
    expect(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toBe(TEST_SITE_KEY);
  });

  it('el registro dibuja el widget con action=register y manda su token', async () => {
    const { container } = renderWithI18n(<RegisterPage />, 'es');

    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'register', sitekey: TEST_SITE_KEY });

    fillRegister(container, 'ana@example.invalid');
    submit(container);

    await waitFor(() => expect(calls.register).toHaveBeenCalledTimes(1));
    expect(calls.register.mock.calls[0][4]).toBe('test-token');
    expect(calls.register.mock.calls[0][5]).toBe('es');
  });

  it('el login dibuja el widget con action=login y manda su token', async () => {
    const { container } = renderWithI18n(<LoginPage />, 'es');

    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'login', sitekey: TEST_SITE_KEY });

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.change(container.querySelector('#password') as HTMLInputElement, {
      target: { value: 'contrasena-larga' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(calls.login).toHaveBeenCalledTimes(1));
    expect(calls.login.mock.calls[0][2]).toBe('test-token');
    expect(calls.login.mock.calls[0][3]).toBe('es');
  });

  it('«olvidé mi contraseña» dibuja el widget con action=forgot y manda su token', async () => {
    const { container } = renderWithI18n(<ForgotPasswordPage />, 'es');

    await waitFor(() => expect(calls.renders.length).toBe(1));
    expect(calls.renders[0]).toEqual({ action: 'forgot', sitekey: TEST_SITE_KEY });

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.forgot_send'] }));

    await waitFor(() => expect(calls.forgotPassword).toHaveBeenCalledTimes(1));
    expect(calls.forgotPassword.mock.calls[0][1]).toBe('test-token');
  });

  it('el login tiene el enlace «¿Olvidaste tu contraseña?» a /forgot-password', () => {
    renderWithI18n(<LoginPage />, 'es');
    const link = screen.getByTestId('login-forgot-password');
    expect(link.getAttribute('href')).toBe('/forgot-password');
    expect(link.textContent).toBe(esText['auth.forgot_link']);
  });
});

describe('T79-3c · el dominio desechable en el registro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installWidget();
  });
  afterEach(() => {
    delete (window as unknown as { turnstile?: unknown }).turnstile;
  });

  it('un 422 email_domain_not_allowed se explica y no navega', async () => {
    calls.register.mockRejectedValue(
      Object.assign(new Error('email_domain_not_allowed'), {
        status: 422,
        code: 'email_domain_not_allowed',
      }),
    );
    const { container } = renderWithI18n(<RegisterPage />, 'es');
    await waitFor(() => expect(calls.renders.length).toBe(1));

    fillRegister(container, 'ana@mailinator.com');
    submit(container);

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.email_domain_not_allowed'])).not.toBeNull(),
    );
    expect(calls.push).not.toHaveBeenCalled();
  });
});


describe('T79-3c · sin clave no hay widget (E-2.2)', () => {
  it('sin NEXT_PUBLIC_TURNSTILE_SITE_KEY el formulario no dibuja el widget', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '');

    const { Turnstile } = await import('@/components/turnstile');
    const { container } = renderWithI18n(
      <Turnstile action="login" onToken={() => {}} />,
      'es',
    );

    expect(container.querySelector('[data-testid="turnstile-login"]')).toBeNull();

    vi.unstubAllEnvs();
    vi.resetModules();
  });
});
