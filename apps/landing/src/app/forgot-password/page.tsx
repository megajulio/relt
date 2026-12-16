'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { forgotPassword } from '@/lib/auth';
import { Turnstile, type TurnstileHandle } from '@/components/turnstile';
import { useI18n } from '@/i18n/provider';

/**
 * ORDEN-79 · C4 y C8 — `/forgot-password`.
 *
 * `POST /auth/password/forgot` responde SIEMPRE 202 con el mismo cuerpo, exista
 * o no el correo; la página muestra siempre el mismo acuse. Solo son distintos
 * los fallos del captcha y de los límites (429 y 503), que fallan cerrados.
 */
export default function ForgotPasswordPage() {
  const { t, locale } = useI18n();
  const turnstile = useRef<TurnstileHandle>(null);
  const [email, setEmail] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await forgotPassword(email, turnstileToken ?? undefined, locale);
      setAccepted(true);
    } catch (err) {
      // ANEXO-83-F3 — el envío no terminó en éxito: el token ya está gastado.
      setTurnstileToken(null);
      turnstile.current?.reset();
      const code = (err as Error & { code?: string }).code;
      if (code === 'captcha_failed' || code === 'captcha_unavailable') {
        setError(t('auth.captcha_failed'));
      } else if (code === 'rate_limit_exceeded') {
        setError(t('auth.rate_limited'));
      } else if (code === 'rate_limit_unavailable' || code === 'email_enqueue_failed') {
        setError(t('auth.temporarily_unavailable'));
      } else {
        setError((err as Error).message || t('auth.generic_error'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-950 to-gray-900 px-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-gray-800 bg-gray-900 p-8">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('auth.forgot_title')}</h1>
          <p className="mt-2 text-sm text-gray-400">{t('auth.forgot_subtitle')}</p>
        </div>

        {accepted ? (
          <p className="text-sm text-green-400" data-testid="forgot-accepted">
            {t('auth.forgot_accepted')}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                className="rounded-lg border border-red-500/50 bg-red-500/10 p-4 text-sm text-red-400"
                data-testid="forgot-error"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
                {t('login.email')}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('login.you-example-com')}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <Turnstile ref={turnstile} action="forgot" onToken={setTurnstileToken} />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-gray-700"
            >
              {loading ? t('auth.forgot_sending') : t('auth.forgot_send')}
            </button>
          </form>
        )}

        <Link href="/login" className="inline-block text-sm text-blue-400 hover:text-blue-300">
          {t('auth.back_to_login')}
        </Link>
      </div>
    </div>
  );
}
