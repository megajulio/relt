/**
 * ORDEN-79 · Bloque 3 (ANEXO-79-A A-8 y ANEXO-79-E E-2) — T79-3a.
 *
 * Las tres páginas nuevas y sus reglas de seguridad:
 *   - `/verify-email` y `/reset-password` leen el token SOLO del fragmento: un
 *     `?token=` en la consulta NO se usa;
 *   - después de leerlo, el fragmento se borra con `history.replaceState`;
 *   - `next.config.ts` sirve esas dos rutas con `Referrer-Policy: no-referrer`;
 *   - `/forgot-password` muestra SIEMPRE el mismo acuse y solo cambia el texto
 *     de los fallos del captcha y de los límites.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';

const calls = vi.hoisted(() => ({
  verifyEmail: vi.fn(),
  resetPassword: vi.fn(),
  forgotPassword: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children?: React.ReactNode; href?: string }) => (
    <a href={typeof href === 'string' ? href : '#'}>{children}</a>
  ),
}));

vi.mock('@/lib/auth', () => ({
  verifyEmail: calls.verifyEmail,
  resetPassword: calls.resetPassword,
  forgotPassword: calls.forgotPassword,
}));

vi.mock('@/components/turnstile', () => ({
  Turnstile: () => null,
}));

import VerifyEmailPage from '@/app/verify-email/page';
import ResetPasswordPage from '@/app/reset-password/page';
import ForgotPasswordPage from '@/app/forgot-password/page';
import nextConfig from '../../next.config';
import es from '@/i18n/messages/es.json';
import { renderWithI18n } from './render-with-i18n';

const esText = es as Record<string, string>;

describe('T79-3a · /verify-email', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.verifyEmail.mockResolvedValue({ verified: true });
    window.history.replaceState(null, '', '/verify-email');
  });
  afterEach(() => window.history.replaceState(null, '', '/verify-email'));

  it('lee el token del fragmento y lo borra de la barra', async () => {
    window.history.replaceState(null, '', '/verify-email#token=abc123');
    renderWithI18n(<VerifyEmailPage />, 'es');

    await waitFor(() => expect(calls.verifyEmail).toHaveBeenCalledTimes(1));
    expect(calls.verifyEmail).toHaveBeenCalledWith('abc123');
    expect(window.location.hash).toBe('');
    await waitFor(() =>
      expect(screen.queryByTestId('verify-email-verified')).not.toBeNull(),
    );
  });

  it('con ?token= en la consulta NO lo usa: no hay petición y falta el token', async () => {
    window.history.replaceState(null, '', '/verify-email?token=abc123');
    renderWithI18n(<VerifyEmailPage />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('verify-email-missing')).not.toBeNull(),
    );
    expect(calls.verifyEmail).not.toHaveBeenCalled();
  });

  it('un token inválido se explica sin reintentar solo', async () => {
    calls.verifyEmail.mockRejectedValue(
      Object.assign(new Error('invalid_or_expired_token'), {
        status: 400,
        code: 'invalid_or_expired_token',
      }),
    );
    window.history.replaceState(null, '', '/verify-email#token=viejo');
    renderWithI18n(<VerifyEmailPage />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('verify-email-invalid')).not.toBeNull(),
    );
    expect(calls.verifyEmail).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(esText['auth.verify_invalid'])).not.toBeNull();
  });
});


describe('T79-3a · /reset-password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.resetPassword.mockResolvedValue({ reset: true });
    window.history.replaceState(null, '', '/reset-password');
  });
  afterEach(() => window.history.replaceState(null, '', '/reset-password'));

  it('lee el token del fragmento, lo borra y lo manda con la contraseña nueva', async () => {
    window.history.replaceState(null, '', '/reset-password#token=xyz789');
    const { container } = renderWithI18n(<ResetPasswordPage />, 'es');

    await waitFor(() => expect(window.location.hash).toBe(''));

    fireEvent.change(container.querySelector('#newPassword') as HTMLInputElement, {
      target: { value: 'contrasena-larga' },
    });
    fireEvent.change(container.querySelector('#confirmation') as HTMLInputElement, {
      target: { value: 'contrasena-larga' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.reset_save'] }));

    await waitFor(() => expect(calls.resetPassword).toHaveBeenCalledTimes(1));
    expect(calls.resetPassword).toHaveBeenCalledWith('xyz789', 'contrasena-larga');
    await waitFor(() =>
      expect(screen.queryByTestId('reset-password-done')).not.toBeNull(),
    );
  });

  it('con ?token= en la consulta NO lo usa y no deja enviar', async () => {
    window.history.replaceState(null, '', '/reset-password?token=xyz789');
    renderWithI18n(<ResetPasswordPage />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('reset-password-missing')).not.toBeNull(),
    );
    expect(calls.resetPassword).not.toHaveBeenCalled();
  });

  it('dos contraseñas distintas no llegan a la API', async () => {
    window.history.replaceState(null, '', '/reset-password#token=xyz789');
    const { container } = renderWithI18n(<ResetPasswordPage />, 'es');
    await waitFor(() => expect(window.location.hash).toBe(''));

    fireEvent.change(container.querySelector('#newPassword') as HTMLInputElement, {
      target: { value: 'contrasena-larga' },
    });
    fireEvent.change(container.querySelector('#confirmation') as HTMLInputElement, {
      target: { value: 'otra-contrasena' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.reset_save'] }));

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.password_mismatch'])).not.toBeNull(),
    );
    expect(calls.resetPassword).not.toHaveBeenCalled();
  });
});

describe('T79-3a · /forgot-password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.forgotPassword.mockResolvedValue({ accepted: true });
  });

  it('202 y el mismo acuse, sin decir si el correo existe', async () => {
    const { container } = renderWithI18n(<ForgotPasswordPage />, 'es');

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.forgot_send'] }));

    await waitFor(() => expect(calls.forgotPassword).toHaveBeenCalledTimes(1));
    expect(calls.forgotPassword.mock.calls[0][0]).toBe('ana@example.invalid');
    expect(calls.forgotPassword.mock.calls[0][2]).toBe('es');
    await waitFor(() =>
      expect(screen.queryByTestId('forgot-accepted')).not.toBeNull(),
    );
    expect(screen.queryByText(esText['auth.forgot_accepted'])).not.toBeNull();
  });

  it('un captcha rechazado se explica (403) y no se finge el acuse', async () => {
    calls.forgotPassword.mockRejectedValue(
      Object.assign(new Error('captcha_failed'), { status: 403, code: 'captcha_failed' }),
    );
    const { container } = renderWithI18n(<ForgotPasswordPage />, 'es');

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.forgot_send'] }));

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.captcha_failed'])).not.toBeNull(),
    );
    expect(screen.queryByTestId('forgot-accepted')).toBeNull();
  });

  it('un 429 se explica como límite', async () => {
    calls.forgotPassword.mockRejectedValue(
      Object.assign(new Error('rate_limit_exceeded'), {
        status: 429,
        code: 'rate_limit_exceeded',
      }),
    );
    const { container } = renderWithI18n(<ForgotPasswordPage />, 'es');

    fireEvent.change(container.querySelector('#email') as HTMLInputElement, {
      target: { value: 'ana@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.forgot_send'] }));

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.rate_limited'])).not.toBeNull(),
    );
  });
});

describe('T79-3a · Referrer-Policy (next.config.ts)', () => {
  it('las dos rutas con token salen con no-referrer y las demás no', async () => {
    const headers = await (
      nextConfig as {
        headers: () => Promise<
          Array<{ source: string; headers: Array<{ key: string; value: string }> }>
        >;
      }
    ).headers();

    const policy = (source: string) => {
      const values = headers
        .filter((h) => h.source === source)
        .flatMap((h) => h.headers)
        .filter((h) => h.key === 'Referrer-Policy')
        .map((h) => h.value);
      return values.length > 0 ? values.join(', ') : undefined;
    };

    expect(policy('/verify-email')).toBe('no-referrer');
    expect(policy('/reset-password')).toBe('no-referrer');
    expect(policy('/login')).toBeUndefined();
    // ORDEN-84 · parte A: `headers()` suma las reglas de `X-Robots-Tag` de las
    // rutas privadas, así que la lista completa de reglas ya no es esta. Lo que
    // esta prueba mide —qué rutas mandan `Referrer-Policy`— no cambia.
    expect(
      headers
        .filter((h) => h.headers.some((header) => header.key === 'Referrer-Policy'))
        .map((h) => h.source)
        .sort(),
    ).toEqual(['/reset-password', '/verify-email']);
  });
});

