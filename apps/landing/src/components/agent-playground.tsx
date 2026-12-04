'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  getPlaygroundConversation,
  resetPlayground,
  sendPlaygroundMessage,
  type PlaygroundMessage,
} from '@/lib/playground';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import { EmailVerificationNotice } from '@/components/dashboard/EmailVerificationNotice';
import { useT } from '@/i18n/provider';

const POLL_MS = 1500;
const MAX_WAIT_MS = 60000;

/**
 * ORDEN-78 · Bloque 3 · P1 — «Probar agente».
 * El chat sigue el patrón de `use-sandbox-connection.ts` (polling), aquí cada 1,5 s
 * y hasta 60 s por respuesta.
 */
export function AgentPlayground({ agentId }: { agentId: string }) {
  const t = useT();
  const { data: authData } = useDashboardAuth();
  const [messages, setMessages] = useState<PlaygroundMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** ORDEN-79 · A-4: el chat de prueba exige el correo verificado. */
  const [blocked, setBlocked] = useState(false);
  const mounted = useRef(true);

  const refresh = useCallback(async (): Promise<PlaygroundMessage[]> => {
    const res = await getPlaygroundConversation(agentId);
    setMessages(res.messages);
    return res.messages;
  }, [agentId]);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await getPlaygroundConversation(agentId);
        if (!cancelled) setMessages(res.messages);
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      mounted.current = false;
    };
  }, [agentId]);

  async function waitForReply(before: number) {
    const deadline = Date.now() + MAX_WAIT_MS;
    setWaiting(true);
    try {
      while (mounted.current && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, POLL_MS));
        const now = await refresh();
        const outbound = now.filter((m) => m.direction === 'OUTBOUND').length;
        if (outbound > before) return;
      }
    } finally {
      setWaiting(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || sending || waiting) return;
    setSending(true);
    setError(null);
    try {
      const before = messages.filter((m) => m.direction === 'OUTBOUND').length;
      const clientMessageId = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}`;
      await sendPlaygroundMessage(agentId, text, clientMessageId);
      setInput('');
      await refresh();
      setSending(false);
      await waitForReply(before);
    } catch (err) {
      if ((err as Error & { code?: string }).code === 'email_not_verified') {
        setBlocked(true);
      } else {
        setError((err as Error).message);
      }
      setSending(false);
    }
  }

  async function restart() {
    setError(null);
    try {
      await resetPlayground(agentId);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">{t('playground.title')}</h2>
        <button
          type="button"
          onClick={restart}
          className="rounded-lg border border-gray-700 px-3 py-1.5 text-sm text-gray-200 hover:border-blue-600"
        >
          {t('playground.restart')}
        </button>
      </div>
      <p className="text-xs text-gray-500">{t('playground.memory_note')}</p>

      {/* ORDEN-79 · C8 (A-4): el chat de prueba exige el correo verificado. */}
      {(authData?.user?.emailVerified === false || blocked) && (
        <EmailVerificationNotice blocked />
      )}

      <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl border border-gray-800 bg-gray-950 p-4">
        {loading ? (
          <p className="text-sm text-gray-500">{t('playground.loading')}</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-gray-500">{t('playground.empty')}</p>
        ) : (
          messages.map((m) => {
            const outbound = m.direction === 'OUTBOUND';
            const cancelled = m.execution_status === 'cancelled';
            return (
              <div key={m.id} className={outbound ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                    outbound ? 'bg-blue-600/20 text-blue-100' : 'bg-gray-800 text-gray-200'
                  }`}
                >
                  {m.text ?? ''}
                </div>
                {outbound && m.execution_id && (
                  <div className="mt-1 text-xs">
                    <Link
                      href={`/dashboard/executions/${m.execution_id}`}
                      className="text-blue-400 hover:text-blue-300"
                    >
                      {t('playground.view_execution')}
                    </Link>
                  </div>
                )}
                {cancelled && (
                  <div className="mt-1 text-xs text-amber-300" data-testid="playground-budget-exhausted">
                    {t('playground.budget_exhausted')}
                  </div>
                )}
              </div>
            );
          })
        )}
        {waiting && <p className="text-xs text-gray-500">{t('playground.waiting')}</p>}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('playground.placeholder')}
          className="flex-1 rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-600"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || waiting}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {t('playground.send')}
        </button>
      </div>
    </div>
  );
}
