'use client';

import { useEffect, useState } from 'react';
import {
  formatMicros,
  getPlatformBudget,
  limitSourceKey,
  patchPlatformBudget,
  type PlatformBudget,
} from '@/lib/budget';
import { useT } from '@/i18n/provider';

/**
 * ORDEN-78 · Bloque 3 · P4 — el tope por org en el panel interno (`platformAdminAuth`).
 * Es el ÚNICO sitio donde se escribe `monthly_limit_micros` (A-B4.3).
 */
export function PlatformBudgetEditor({ organizationId }: { organizationId: string }) {
  const t = useT();
  const [budget, setBudget] = useState<PlatformBudget | null>(null);
  const [usd, setUsd] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPlatformBudget(organizationId)
      .then((b) => {
        setBudget(b);
        setUsd(b.limit_micros === null ? '' : (Number(b.limit_micros) / 1_000_000).toFixed(2));
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [organizationId]);

  async function save() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const trimmed = usd.trim();
      const micros = trimmed === '' ? null : String(Math.round(Number(trimmed) * 1_000_000));
      const b = await patchPlatformBudget(organizationId, micros);
      setBudget(b);
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-gray-800 bg-gray-900 p-4">
      <div className="mb-2 text-xs uppercase tracking-wide text-gray-500">{t('platform_budget.title')}</div>
      {loading ? (
        <p className="text-sm text-gray-500">{t('platform_budget.loading')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <div className="text-xs text-gray-500">{t('platform_budget.limit')}</div>
              <div className="text-sm text-white">
                {budget?.limit_source === 'none'
                  ? t('budget.no_limit')
                  : formatMicros(budget?.limit_micros ?? null)}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('platform_budget.source')}</div>
              <div className="text-sm text-white">
                {budget ? t(limitSourceKey(budget.limit_source)) : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('budget.spent')}</div>
              <div className="text-sm text-white">{formatMicros(budget?.spent_micros ?? null)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">{t('budget.reserved')}</div>
              <div className="text-sm text-white">{formatMicros(budget?.reserved_micros ?? null)}</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="block">
              <span className="mb-1 block text-xs text-gray-500">{t('platform_budget.usd_label')}</span>
              <input
                type="text"
                value={usd}
                onChange={(e) => setUsd(e.target.value)}
                placeholder={t('platform_budget.usd_placeholder')}
                className="w-40 rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white placeholder-gray-600"
              />
            </label>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? t('platform_budget.saving') : t('platform_budget.save')}
            </button>
            {saved && <span className="text-sm text-green-400">{t('platform_budget.saved')}</span>}
          </div>
          <p className="mt-2 text-xs text-gray-500">{t('platform_budget.help')}</p>
          {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
        </>
      )}
    </div>
  );
}
