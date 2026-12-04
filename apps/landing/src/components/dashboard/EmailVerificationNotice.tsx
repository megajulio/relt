'use client';

import { useState } from 'react';
import { resendVerificationEmail } from '@/lib/auth';
import { useI18n } from '@/i18n/provider';

type ResendState = 'idle' | 'sending' | 'sent' | 'failed';

/**
 * ORDEN-79 · C3 y C8 — el aviso «Verifica tu correo» y su botón «Reenviar correo».
 *
 * `blocked` cambia el texto: en el chat de prueba, en WhatsApp y en API keys
 * explica lo que está bloqueado en lugar de un error genérico (C8).
 * Siempre lleva el MISMO botón, que llama a `POST /verify-email/resend`.
 */
export function EmailVerificationNotice({ blocked = false }: { blocked?: boolean }) {
  const { t, locale } = useI18n();
  const [state, setState] = useState<ResendState>('idle');

  async function resend() {
    if (state === 'sending') {
      return;
    }
    setState('sending');
    try {
      await resendVerificationEmail(locale);
      setState('sent');
    } catch {
      setState('failed');
    }
  }

  return (
    <div
      role="status"
      data-testid={blocked ? 'email-not-verified-blocked' : 'email-verification-notice'}
      className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
    >
      <p className="text-sm text-amber-200">
        {t(blocked ? 'auth.email_not_verified_blocked' : 'auth.email_not_verified_notice')}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={resend}
          disabled={state === 'sending'}
          className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-sm font-medium text-amber-100 disabled:opacity-50"
        >
          {t('auth.resend_email')}
        </button>
        {state === 'sent' && (
          <span className="text-sm text-green-400" data-testid="email-verification-sent">
            {t('auth.resend_sent')}
          </span>
        )}
        {state === 'failed' && (
          <span className="text-sm text-red-400" data-testid="email-verification-failed">
            {t('auth.resend_failed')}
          </span>
        )}
      </div>
    </div>
  );
}
