'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import { listExecutions, type ExecutionListItem } from '@/lib/executions';
import { formatUsdAmount } from '@/lib/budget';
import { useT } from '@/i18n/provider';

const PAGE_SIZE = 20;

function channelKey(channel: string | null): string {
  return channel === 'playground' ? 'executions.channel_playground' : 'executions.channel_whatsapp';
}

export default function ExecutionsPage() {
  const t = useT();
  useDashboardAuth();

  const [rows, setRows] = useState<ExecutionListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const res = await listExecutions({ page, page_size: PAGE_SIZE });
        if (!cancelled) {
          setRows(res.executions);
          setTotal(res.total);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">{t('executions.title')}</h1>
        <p className="mt-1 text-gray-400">{t('executions.subtitle')}</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        {loading ? (
          <div className="p-12 text-center text-gray-400">{t('executions.loading')}</div>
        ) : error ? (
          <div className="p-12 text-center">
            <div className="font-medium text-white">{t('executions.load_error')}</div>
            <p className="mt-1 text-sm text-gray-400">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-5 rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 hover:border-blue-600 hover:text-blue-300"
            >
              {t('executions.retry')}
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-400">{t('executions.empty')}</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                {[
                  'executions.col_date',
                  'executions.col_agent',
                  'executions.col_channel',
                  'executions.col_status',
                  'executions.col_skill',
                  'executions.col_model',
                  'executions.col_duration',
                  'executions.col_cost',
                ].map((key) => (
                  <th
                    key={key}
                    className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                  >
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/30">
                  <td className="px-4 py-3 text-sm text-gray-300">
                    <Link href={`/dashboard/executions/${row.id}`} className="text-blue-400 hover:text-blue-300">
                      {new Date(row.created_at).toLocaleString()}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-200">{row.agent ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-300">{t(channelKey(row.channel))}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={row.has_error ? 'text-red-400' : 'text-green-400'}>{row.status}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-300">{row.skill_name ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-300">{row.model ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-300">
                    {row.duration_ms === null ? '—' : `${row.duration_ms} ms`}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-300">
                    {row.cost === null ? t('executions.cost_unknown') : formatUsdAmount(row.cost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && !error && rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-800 p-4 text-sm text-gray-400">
            <span>
              {t('executions.page_of', { page, total: totalPages })}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-gray-700 px-3 py-1.5 text-gray-200 disabled:opacity-40"
              >
                {t('executions.prev')}
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-lg border border-gray-700 px-3 py-1.5 text-gray-200 disabled:opacity-40"
              >
                {t('executions.next')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
