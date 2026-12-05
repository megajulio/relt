'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { verifyEmail } from '@/lib/auth';
import { clearFragment, readFragmentToken } from '@/lib/auth-token';
import { useT } from '@/i18n/provider';

type State = 'working' | 'verified' | 'invalid' | 'missing';

/**
 * ORDEN-79 · C2 y C8 — `/verify-email`.
 *
 * El token se lee SOLO del fragmento (`#token=...`); uno en la consulta no se
 * usa. Después de leerlo se borra de la barra con `history.replaceState`, y se
 * manda por `POST /auth/verify-email`. La página la sirve `next.config.ts` con
 * `Referrer-Policy: no-referrer`, así que el token no sale en ningún `Referer`.
 */
export default function VerifyEmailPage() {
  const t = useT();
  const [state, setState] = useState<State>('working');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const token = readFragmentToken(window.location.hash);
      if (token) {
        clearFragment();
      }
      if (!token) {
        if (!cancelled) {
          setState('missing');
        }
        return;
      }
      try {
        await verifyEmail(token);
        if (!cancelled) {
          setState('verified');
        }
      } catch {
        if (!cancelled) {
          setState('invalid');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-950 to-gray-900 px-4">
      <div
        className="w-full max-w-md rounded-xl border border-gray-800 bg-gray-900 p-8"
        data-testid="verify-email-state"
        data-state={state}
      >
        <h1 className="text-2xl font-bold text-white">{t('auth.verify_title')}</h1>

        {state === 'working' && (
          <p className="mt-3 text-sm text-gray-400">{t('auth.verify_working')}</p>
        )}

        {state === 'verified' && (
          <p className="mt-3 text-sm text-green-400" data-testid="verify-email-verified">
            {t('auth.verify_ok')}
          </p>
        )}

        {state === 'invalid' && (
          <p className="mt-3 text-sm text-red-400" data-testid="verify-email-invalid">
            {t('auth.verify_invalid')}
          </p>
        )}

        {state === 'missing' && (
          <p className="mt-3 text-sm text-red-400" data-testid="verify-email-missing">
            {t('auth.verify_missing_token')}
          </p>
        )}

        <Link
          href="/login"
          className="mt-6 inline-block text-sm text-blue-400 hover:text-blue-300"
        >
          {t('auth.back_to_login')}
        </Link>
      </div>
    </div>
  );
}
