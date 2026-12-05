'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { resetPassword } from '@/lib/auth';
import { clearFragment, readFragmentToken } from '@/lib/auth-token';
import { useT } from '@/i18n/provider';

type State = 'ready' | 'missing' | 'done' | 'invalid' | 'too_long' | 'mismatch';

/**
 * ORDEN-79 · C2, C4 y C8 — `/reset-password`.
 *
 * El token se lee SOLO del fragmento (`#token=...`), se borra de la barra con
 * `history.replaceState` y se manda por `POST /auth/password/reset`. La página
 * lleva `Referrer-Policy: no-referrer` (`next.config.ts`).
 */
export default function ResetPasswordPage() {
  const t = useT();
  const [state, setState] = useState<State>('ready');
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const fromFragment = readFragmentToken(window.location.hash);
      if (fromFragment) {
        clearFragment();
      }
      if (cancelled) {
        return;
      }
      if (fromFragment) {
        setToken(fromFragment);
      } else {
        setState('missing');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      return;
    }
    if (password !== confirmation) {
      setState('mismatch');
      return;
    }
    setState('ready');
    setLoading(true);
    try {
      await resetPassword(token, password);
      setState('done');
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      if (code === 'password_too_long') {
        setState('too_long');
      } else if (code === 'invalid_or_expired_token') {
        setState('invalid');
      } else {
        setState('invalid');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-950 to-gray-900 px-4">
      <div
        className="w-full max-w-md space-y-6 rounded-xl border border-gray-800 bg-gray-900 p-8"
        data-testid="reset-password-state"
        data-state={state}
      >
        <h1 className="text-2xl font-bold text-white">{t('auth.reset_title')}</h1>

        {state === 'missing' && (
          <p className="text-sm text-red-400" data-testid="reset-password-missing">
            {t('auth.reset_missing_token')}
          </p>
        )}

        {state === 'done' && (
          <p className="text-sm text-green-400" data-testid="reset-password-done">
            {t('auth.reset_done')}
          </p>
        )}

        {(state === 'invalid' || state === 'too_long' || state === 'mismatch') && (
          <p className="text-sm text-red-400" data-testid="reset-password-error">
            {state === 'too_long' ? t('auth.password_too_long') : state === 'mismatch' ? t('auth.password_mismatch') : t('auth.reset_invalid')}
          </p>
        )}

        {state !== 'done' && state !== 'missing' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-1">
                {t('auth.new_password')}
              </label>
              <input
                id="newPassword"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('register.at-least-8-characters')}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="confirmation" className="block text-sm font-medium text-gray-300 mb-1">
                {t('auth.repeat_password')}
              </label>
              <input
                id="confirmation"
                type="password"
                required
                minLength={8}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-gray-700"
            >
              {loading ? t('auth.reset_saving') : t('auth.reset_save')}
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
