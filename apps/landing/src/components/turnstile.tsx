'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

/**
 * ORDEN-79 · C7 y ANEXO-79-E (E-2.2) — Turnstile SIN paquete nuevo.
 *
 * El script de Cloudflare se carga con `next/script` y el widget se dibuja en
 * modo explícito, con la `action` de cada formulario. Sin
 * `NEXT_PUBLIC_TURNSTILE_SITE_KEY` no se dibuja nada y el formulario manda la
 * petición sin token: es lo que acepta el backend local, y en producción el
 * backend rechaza la petición (falla cerrado).
 */
export const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

export type TurnstileAction = 'register' | 'login' | 'forgot';

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function Turnstile({
  action,
  onToken,
}: {
  action: TurnstileAction;
  onToken: (token: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ready) {
      return;
    }
    const api = window.turnstile;
    if (!api || !container.current) {
      return;
    }

    widgetId.current = api.render(container.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action,
      callback: (token: string) => onToken(token),
      'error-callback': () => onToken(null),
      'expired-callback': () => onToken(null),
    });

    return () => {
      if (widgetId.current) {
        api.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [action, onToken, ready]);

  if (!TURNSTILE_SITE_KEY) {
    return null;
  }

  return (
    <>
      {/* ANEXO-83-F2: en un remontaje con el script ya cargado, `next` llama `onReady`, no `onLoad` (script.js:202-210). */}
      <Script
        src={TURNSTILE_SCRIPT_SRC}
        strategy="afterInteractive"
        onLoad={() => setReady(true)}
        onReady={() => setReady(true)}
      />
      <div
        ref={container}
        data-testid={`turnstile-${action}`}
        data-sitekey={TURNSTILE_SITE_KEY}
        data-action={action}
      />
    </>
  );
}
