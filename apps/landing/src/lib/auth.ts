import { api } from './api';

/**
 * ORDEN-79 · A-3 y ANEXO-79-E (E-2) — el usuario del panel.
 * `emailVerified` sale de `/auth/me` (`auth.service.ts:427-462`): ningún
 * componente decide por su cuenta si el correo está verificado.
 */
export interface User {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

export interface Organization {
  id: string;
  name: string;
  role: string;
}

export interface MeResponse {
  user: User;
  organizations: Organization[];
}

/** `es` | `en` (C1): el idioma del correo exige `locale` en la petición. */
export type EmailLocale = 'es' | 'en';

export async function login(
  email: string,
  password: string,
  turnstileToken?: string,
  locale?: EmailLocale,
): Promise<{ user: User; organization: Organization }> {
  return api.post('/control/v1/auth/login', {
    email,
    password,
    ...(turnstileToken ? { turnstileToken } : {}),
    ...(locale ? { locale } : {}),
  });
}

export async function register(
  email: string,
  password: string,
  name: string,
  organizationName: string,
  turnstileToken?: string,
  locale?: EmailLocale,
): Promise<{ user: User; organization: Organization }> {
  return api.post('/control/v1/auth/register', {
    email,
    password,
    name,
    organizationName,
    ...(turnstileToken ? { turnstileToken } : {}),
    ...(locale ? { locale } : {}),
  });
}

export async function logout(): Promise<void> {
  await api.post('/control/v1/auth/logout', {});
}

export async function getMe(): Promise<MeResponse> {
  return api.get('/control/v1/auth/me');
}

/**
 * ORDEN-79 · C3 — `POST /verify-email`. Un token vencido, usado o inexistente
 * da el MISMO 400 `invalid_or_expired_token` (`auth.route.ts:222-238`).
 */
export async function verifyEmail(token: string): Promise<{ verified: true }> {
  return api.post('/control/v1/auth/verify-email', { token });
}

/** ORDEN-79 · C3 — `POST /verify-email/resend`: 202, 429 o 503 (`auth.route.ts:243-271`). */
export async function resendVerificationEmail(
  locale?: EmailLocale,
): Promise<{ sent: true }> {
  return api.post('/control/v1/auth/verify-email/resend', {
    ...(locale ? { locale } : {}),
  });
}

/** ORDEN-79 · C4 — `POST /password/forgot`: SIEMPRE 202 con el mismo cuerpo. */
export async function forgotPassword(
  email: string,
  turnstileToken?: string,
  locale?: EmailLocale,
): Promise<{ accepted: true }> {
  return api.post('/control/v1/auth/password/forgot', {
    email,
    ...(turnstileToken ? { turnstileToken } : {}),
    ...(locale ? { locale } : {}),
  });
}

/** ORDEN-79 · C4 — `POST /password/reset`: 200, 400 o 422. */
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ reset: true }> {
  return api.post('/control/v1/auth/password/reset', { token, newPassword });
}

/**
 * ORDEN-79 · C4 — `POST /password/change` con sesión: verifica la actual, sube
 * `session_version` y deja una sesión NUEVA en la cookie (`auth.route.ts:331-355`).
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ changed: true }> {
  return api.post('/control/v1/auth/password/change', {
    currentPassword,
    newPassword,
  });
}
