'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import { getExecution, type ExecutionDetail } from '@/lib/executions';
import { formatUsdAmount } from '@/lib/budget';
import { ExecutionCalls } from '@/components/execution-calls';
import { useT } from '@/i18n/provider';

function channelKey(channel: string | null): string {
  return channel === 'playground' ? 'executions.channel_playground' : 'executions.channel_whatsapp';
}

function JsonBlock({ value }: { value: unknown }) {
  if (value === null || value === undefined) return <>—</>;
  return (
    <pre className="mt-1 overflow-x-auto rounded-lg border border-gray-800 bg-gray-950 p-3 font-mono text-xs text-gray-300">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-gray-800 py-3 last:border-0">
      <div className="shrink-0 text-sm text-gray-500">{label}</div>
      <div className="text-right text-sm text-gray-200 break-all">{children}</div>
    </div>
  );
}

export default function ExecutionDetailPage() {
  const t = useT();
  useDashboardAuth();
  const params = useParams();
  const id = params.id as string;

  const [execution, setExecution] = useState<ExecutionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const result = await getExecution(id);
        if (!cancelled) setExecution(result);
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/dashboard/executions" className="text-sm text-blue-400 hover:text-blue-300">
        {t('executions.back')}
      </Link>

      {loading && (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">
          {t('executions.loading')}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && execution && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">{t('executions.detail_title')}</h1>
              <div className="mt-1 font-mono text-xs text-gray-500">{execution.id}</div>
            </div>
            <span className={execution.has_error ? 'text-red-400' : 'text-green-400'}>
              {execution.status}
            </span>
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <Row label={t('executions.col_agent')}>{execution.agent ?? '—'}</Row>
            <Row label={t('executions.col_channel')}>{t(channelKey(execution.channel))}</Row>
            <Row label={t('executions.col_skill')}>{execution.skill_name ?? '—'}</Row>
            <Row label={t('executions.col_model')}>{execution.model ?? '—'}</Row>
            <Row label={t('executions.col_duration')}>
              {execution.duration_ms === null ? '—' : `${execution.duration_ms} ms`}
            </Row>
            <Row label={t('executions.col_cost')}>
              {execution.cost === null ? t('executions.cost_unknown') : formatUsdAmount(execution.cost)}
            </Row>
            <Row label={t('executions.error_code')}>{execution.error_code ?? '—'}</Row>
          </div>

          <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-3 text-lg font-semibold text-white">{t('executions.stages')}</h2>
            {execution.stages.length === 0 ? (
              <p className="text-sm text-gray-500">{t('executions.none_registered')}</p>
            ) : (
              <ol className="space-y-2">
                {execution.stages.map((stage, i) => (
                  <li key={i} className="flex items-center justify-between rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm">
                    <span className="text-gray-200">{stage.name ?? stage.stage ?? '—'}</span>
                    <span className="text-gray-500">
                      {stage.status ?? '—'}
                      {typeof stage.duration_ms === 'number' ? ` · ${stage.duration_ms} ms` : ''}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-3 text-lg font-semibold text-white">{t('executions.tools_section')}</h2>
            {execution.tool_executions.length === 0 ? (
              <p className="text-sm text-gray-500">{t('executions.none_registered')}</p>
            ) : (
              <ul className="space-y-3">
                {execution.tool_executions.map((tool, i) => (
                  <li key={i} className="rounded-lg border border-gray-800 bg-gray-950 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-200">{tool.name ?? tool.tool ?? '—'}</span>
                      <span className="text-gray-500">
                        {tool.status ?? '—'}
                        {typeof tool.duration_ms === 'number' ? ` · ${tool.duration_ms} ms` : ''}
                      </span>
                    </div>
                    {tool.arguments !== undefined && (
                      <div className="mt-2">
                        <div className="text-xs uppercase tracking-wide text-gray-500">{t('executions.arguments')}</div>
                        <JsonBlock value={tool.arguments} />
                      </div>
                    )}
                    {tool.result !== undefined && (
                      <div className="mt-2">
                        <div className="text-xs uppercase tracking-wide text-gray-500">{t('executions.result')}</div>
                        <JsonBlock value={tool.result} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ExecutionCalls calls={execution.calls} errorCode={execution.error_code} />

          {execution.final_response !== null && execution.final_response !== undefined && (
            <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
              <h2 className="mb-3 text-lg font-semibold text-white">{t('executions.final_response')}</h2>
              <p className="whitespace-pre-wrap text-sm text-gray-200">{execution.final_response}</p>
            </section>
          )}

          <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="text-lg font-semibold text-white">{t('executions.interpretation_title')}</h2>
            <p className="mt-1 text-sm text-gray-500">{t('executions.interpretation_unavailable')}</p>
          </section>
        </>
      )}
    </div>
  );
}
