'use client';

import { useRef, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '@/lib/auth';
import { Turnstile, type TurnstileHandle } from '@/components/turnstile';
import { useI18n } from '@/i18n/provider';

export default function LoginPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const turnstile = useRef<TurnstileHandle>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password, turnstileToken ?? undefined, locale);
      router.push('/dashboard');
    } catch (err: any) {
      // ANEXO-83-F3 — el envío no terminó en éxito: el token ya está gastado.
      setTurnstileToken(null);
      turnstile.current?.reset();
      if (err?.code === 'captcha_failed' || err?.code === 'captcha_unavailable') {
        setError(t('auth.captcha_failed'));
      } else {
        setError(err.message || t('auth.generic_error'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-950 to-gray-900 px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white text-center">{t("login.sign-in-to-relt")}</h1>
          <p className="mt-2 text-gray-400 text-center">
            {t("login.or")}{' '}
            <Link href="/register" className="text-blue-500 hover:text-blue-400">
              {t("login.create-a-new-account")}
            </Link>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
                {t("login.email")}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={t("login.you-example-com")}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">
                {t("login.password")}
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="••••••••"
              />
            </div>
          </div>

          <Turnstile ref={turnstile} action="login" onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-center text-sm">
            <Link
              href="/forgot-password"
              className="text-blue-500 hover:text-blue-400"
              data-testid="login-forgot-password"
            >
              {t('auth.forgot_link')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
