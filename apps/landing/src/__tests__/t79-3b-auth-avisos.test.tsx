/**
 * ORDEN-79 · Bloque 3 (ANEXO-79-A A-8 y ANEXO-79-E E-2) — T79-3b.
 *
 * El aviso «Verifica tu correo» y los bloqueos:
 *   - en el dashboard va ENTRE `</header>` y `<main>`, y sale de `emailVerified`
 *     de `/auth/me` (E-2.4);
 *   - en el chat de prueba, en WhatsApp y en API keys sale el mismo aviso con el
 *     mismo botón, en lugar de un error genérico;
 *   - el `code` `email_not_verified` de la API basta para mostrarlo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';

const state = vi.hoisted(() => ({
  emailVerified: false as boolean,
  resend: vi.fn(),
  sendMessage: vi.fn(),
  createKey: vi.fn(),
  changePassword: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children?: React.ReactNode; href?: string }) => (
    <a href={typeof href === 'string' ? href : '#'}>{children}</a>
  ),
}));

vi.mock('next/image', () => ({
  default: () => null,
}));

vi.mock('@/lib/use-auth', () => ({
  useAuth: () => ({
    status: 'authenticated',
    data: {
      user: {
        id: 'u-1',
        email: 'ana@example.invalid',
        name: 'Ana',
        emailVerified: state.emailVerified,
      },
      organizations: [{ id: 'org-1', name: 'Org', slug: 'org', role: 'owner' }],
    },
    logout: async () => {},
  }),
}));

vi.mock('@/lib/platform', () => ({ isPlatformAdmin: async () => false }));
vi.mock('@/components/language-switcher', () => ({ LanguageSwitcher: () => null }));

vi.mock('@/lib/auth', () => ({
  resendVerificationEmail: state.resend,
  changePassword: state.changePassword,
  getMe: state.getMe,
}));

vi.mock('@/lib/playground', () => ({
  getPlaygroundConversation: async () => ({ messages: [] }),
  resetPlayground: async () => {},
  sendPlaygroundMessage: state.sendMessage,
}));

vi.mock('@/lib/api-keys', () => ({
  listApiKeys: async () => [],
  createApiKey: state.createKey,
  revokeApiKey: async () => {},
}));

vi.mock('@/lib/budget', () => ({
  formatMicros: (v: number) => String(v),
  limitSourceKey: () => 'budget.no_limit',
  getOrgBudget: async () => ({
    period: '2026-12',
    limit_source: 'none',
    limit_micros: null,
    spent_micros: 0,
    reserved_micros: 0,
    available_micros: null,
    percent: null,
    exhausted_message: null,
  }),
  patchOrgBudget: async () => ({
    period: '2026-12',
    limit_source: 'none',
    limit_micros: null,
    spent_micros: 0,
    reserved_micros: 0,
    available_micros: null,
    percent: null,
    exhausted_message: null,
  }),
}));

vi.mock('@/components/dashboard/DashboardAuthProvider', () => ({
  DashboardAuthProvider: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  useDashboardAuth: () => ({
    data: {
      user: {
        id: 'u-1',
        email: 'ana@example.invalid',
        name: 'Ana',
        emailVerified: state.emailVerified,
      },
      organizations: [{ id: 'org-1', name: 'Org', slug: 'org', role: 'owner' }],
    },
    logout: async () => {},
  }),
}));

vi.mock('@/lib/use-sandbox-qr', () => ({
  useSandboxQR: () => ({
    data: null,
    loading: false,
    error: null,
    forbidden: false,
    emailNotVerified: state.emailVerified === false,
    refresh: vi.fn(),
  }),
}));

vi.mock('@/lib/use-sandbox-connection', () => ({
  useSandboxConnection: () => ({
    data: { state: 'disconnected' },
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

vi.mock('@/lib/use-sandbox-status', () => ({
  useSandboxStatus: () => ({ data: null, loading: false, error: null, retry: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/lib/use-unassigned-channels', () => ({
  useUnassignedChannels: () => ({
    channels: [],
    singleActiveAgent: null,
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

import DashboardLayout from '@/app/dashboard/layout';
import SandboxPage from '@/app/dashboard/sandbox/page';
import ApiKeysPage from '@/app/dashboard/api-keys/page';
import SettingsPage from '@/app/dashboard/settings/page';
import { AgentPlayground } from '@/components/agent-playground';
import es from '@/i18n/messages/es.json';
import en from '@/i18n/messages/en.json';
import { renderWithI18n } from './render-with-i18n';

const esText = es as Record<string, string>;
const enText = en as Record<string, string>;

describe('T79-3b · el aviso del dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.resend.mockResolvedValue({ sent: true });
    state.emailVerified = false;
  });
  afterEach(() => {
    state.emailVerified = false;
  });

  it('va entre </header> y <main>, y sale de emailVerified', async () => {
    const { container } = renderWithI18n(
      <DashboardLayout>
        <div data-testid="contenido" />
      </DashboardLayout>,
      'es',
    );

    await waitFor(() =>
      expect(screen.queryByTestId('email-verification-notice')).not.toBeNull(),
    );

    const header = container.querySelector('header') as HTMLElement;
    const main = container.querySelector('main') as HTMLElement;
    const notice = screen.getByTestId('email-verification-notice');

    expect(header).not.toBeNull();
    expect(main).not.toBeNull();
    expect(
      header.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(header.nextElementSibling?.contains(notice)).toBe(true);
    expect(main.previousElementSibling?.contains(notice)).toBe(true);
    expect(screen.queryByText(esText['auth.email_not_verified_notice'])).not.toBeNull();
  });

  it('con el correo verificado no hay aviso', async () => {
    state.emailVerified = true;
    renderWithI18n(
      <DashboardLayout>
        <div data-testid="contenido" />
      </DashboardLayout>,
      'es',
    );

    await waitFor(() => expect(screen.queryByTestId('contenido')).not.toBeNull());
    expect(screen.queryByTestId('email-verification-notice')).toBeNull();
  });

  it('«Reenviar correo» llama al reenvío y lo dice', async () => {
    renderWithI18n(
      <DashboardLayout>
        <div />
      </DashboardLayout>,
      'es',
    );

    await waitFor(() =>
      expect(screen.queryByTestId('email-verification-notice')).not.toBeNull(),
    );
    fireEvent.click(screen.getByRole('button', { name: esText['auth.resend_email'] }));

    await waitFor(() => expect(state.resend).toHaveBeenCalledWith('es'));
    await waitFor(() =>
      expect(screen.queryByTestId('email-verification-sent')).not.toBeNull(),
    );
  });
});

describe('T79-3b · los bloqueos del panel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.resend.mockResolvedValue({ sent: true });
    state.emailVerified = false;
  });
  afterEach(() => {
    state.emailVerified = false;
  });

  it('el chat de prueba explica el bloqueo con el mismo botón', async () => {
    renderWithI18n(<AgentPlayground agentId="a-1" />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('email-not-verified-blocked')).not.toBeNull(),
    );
    expect(screen.queryByText(esText['auth.email_not_verified_blocked'])).not.toBeNull();
    expect(screen.getByRole('button', { name: esText['auth.resend_email'] })).not.toBeNull();
  });

  it('el chat de prueba, con el correo verificado, no muestra el aviso', async () => {
    state.emailVerified = true;
    renderWithI18n(<AgentPlayground agentId="a-1" />, 'es');

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: esText['playground.send'] })).not.toBeNull(),
    );
    expect(screen.queryByTestId('email-not-verified-blocked')).toBeNull();
  });

  it('un 403 email_not_verified al enviar muestra el aviso, no el error genérico', async () => {
    state.emailVerified = true;
    state.sendMessage.mockRejectedValue(
      Object.assign(new Error('email_not_verified'), {
        status: 403,
        code: 'email_not_verified',
      }),
    );
    renderWithI18n(<AgentPlayground agentId="a-1" />, 'es');

    const input = screen.getByPlaceholderText(esText['playground.placeholder']);
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: esText['playground.send'] }));

    await waitFor(() =>
      expect(screen.queryByTestId('email-not-verified-blocked')).not.toBeNull(),
    );
    expect(screen.queryByText('email_not_verified')).toBeNull();
  });

  it('WhatsApp explica el bloqueo', async () => {
    renderWithI18n(<SandboxPage />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('email-not-verified-blocked')).not.toBeNull(),
    );
  });

  it('API keys explica el bloqueo', async () => {
    renderWithI18n(<ApiKeysPage />, 'es');

    await waitFor(() =>
      expect(screen.queryByTestId('email-not-verified-blocked')).not.toBeNull(),
    );
  });

  it('API keys: el 403 al crear la key muestra el aviso y no el error genérico', async () => {
    state.emailVerified = true;
    state.createKey.mockRejectedValue(
      Object.assign(new Error('email_not_verified'), {
        status: 403,
        code: 'email_not_verified',
      }),
    );
    renderWithI18n(<ApiKeysPage />, 'es');

    await waitFor(() => expect(screen.queryByTestId('email-not-verified-blocked')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: esText['apiKeys.create-api-key'] }));
    const name = screen.getByPlaceholderText(esText['apiKeys.production']);
    fireEvent.change(name, { target: { value: 'produccion' } });
    const buttons = screen.getAllByRole('button', { name: esText['apiKeys.create-api-key-2'] });
    fireEvent.click(buttons[buttons.length - 1]);

    await waitFor(() =>
      expect(screen.queryByTestId('email-not-verified-blocked')).not.toBeNull(),
    );
  });
});


describe('T79-3b · «Cambiar contraseña»', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.emailVerified = true;
    state.changePassword.mockResolvedValue({ changed: true });
    state.getMe.mockResolvedValue({
      user: { id: 'u-1', email: 'ana@example.invalid', name: 'Ana', emailVerified: true },
      organizations: [],
    });
  });

  async function submit(container: HTMLElement, current: string, next: string, repeat: string) {
    fireEvent.change(container.querySelector('#currentPassword') as HTMLInputElement, {
      target: { value: current },
    });
    fireEvent.change(container.querySelector('#newPassword') as HTMLInputElement, {
      target: { value: next },
    });
    fireEvent.change(container.querySelector('#repeatPassword') as HTMLInputElement, {
      target: { value: repeat },
    });
    fireEvent.click(screen.getByRole('button', { name: esText['auth.change_password_save'] }));
  }

  it('exige la actual y, después del cambio, la siguiente petición NO da 401', async () => {
    const { container } = renderWithI18n(<SettingsPage />, 'es');
    await waitFor(() => expect(screen.queryByTestId('change-password')).not.toBeNull());

    await submit(container, 'actual-larga', 'nueva-larga', 'nueva-larga');

    await waitFor(() => expect(state.changePassword).toHaveBeenCalledTimes(1));
    expect(state.changePassword).toHaveBeenCalledWith('actual-larga', 'nueva-larga');
    await waitFor(() => expect(state.getMe).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByTestId('change-password-saved')).not.toBeNull(),
    );
    expect(screen.queryByTestId('change-password-error')).toBeNull();
  });

  it('si la sesión nueva no vale (401), lo dice en vez de fingir el cambio', async () => {
    state.getMe.mockRejectedValue(
      Object.assign(new Error('Sesión inválida o expirada'), { status: 401 }),
    );
    const { container } = renderWithI18n(<SettingsPage />, 'es');
    await waitFor(() => expect(screen.queryByTestId('change-password')).not.toBeNull());

    await submit(container, 'actual-larga', 'nueva-larga', 'nueva-larga');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.session_invalid'])).not.toBeNull(),
    );
    expect(screen.queryByTestId('change-password-saved')).toBeNull();
  });

  it('la contraseña actual mala se explica como tal', async () => {
    state.changePassword.mockRejectedValue(
      Object.assign(new Error('La contraseña actual no es correcta'), {
        status: 401,
        code: 'invalid_credentials',
      }),
    );
    const { container } = renderWithI18n(<SettingsPage />, 'es');
    await waitFor(() => expect(screen.queryByTestId('change-password')).not.toBeNull());

    await submit(container, 'mala', 'nueva-larga', 'nueva-larga');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.current_password_wrong'])).not.toBeNull(),
    );
    expect(state.getMe).not.toHaveBeenCalled();
  });

  it('dos contraseñas nuevas distintas no llegan a la API', async () => {
    const { container } = renderWithI18n(<SettingsPage />, 'es');
    await waitFor(() => expect(screen.queryByTestId('change-password')).not.toBeNull());

    await submit(container, 'actual-larga', 'nueva-larga', 'otra-distinta');

    await waitFor(() =>
      expect(screen.queryByText(esText['auth.password_mismatch'])).not.toBeNull(),
    );
    expect(state.changePassword).not.toHaveBeenCalled();
  });
});

describe('T79-3b · los textos en es y en (T62-4)', () => {
  it('las claves nuevas existen en los dos catálogos y dicen cosas distintas', () => {
    const keys = Object.keys(esText).filter((key) => key.startsWith('auth.'));
    expect(keys.length).toBeGreaterThan(30);
    for (const key of keys) {
      expect(enText[key], `en:${key}`).toBeTruthy();
      expect(esText[key]).not.toBe(enText[key]);
    }
    expect(enText['auth.email_not_verified_notice']).toBe(
      'Verify your email: check the message we sent you.',
    );
    expect(esText['auth.email_not_verified_notice']).toBe(
      'Verifica tu correo: revisa el mensaje que te enviamos.',
    );
  });

  it('la allowlist del guardián sigue vacía (T62-4)', async () => {
    const allowlist = await import('@/i18n/allowlist.json');
    expect(allowlist.default).toEqual([]);
  });
});

