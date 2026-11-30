'use client';

import { useEffect, useState } from 'react';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import {
  formatMicros,
  getOrgBudget,
  limitSourceKey,
  patchOrgBudget,
  type OrgBudget,
} from '@/lib/budget';
import { useT } from '@/i18n/provider';

export default function SettingsPage() {
  const t = useT();
  const { data } = useDashboardAuth();
  const role = data.organizations[0]?.role ?? null;
  const canEdit = role === 'owner' || role === 'admin';

  const [budget, setBudget] = useState<OrgBudget | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getOrgBudget()
      .then((b) => {
        setBudget(b);
        setMessage(b.exhausted_message ?? '');
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function saveMessage() {
    setSaving(true);
    setSaved(false);
    try {
      const trimmed = message.trim();
      const b = await patchOrgBudget(trimmed === '' ? null : trimmed);
      setBudget(b);
      setMessage(b.exhausted_message ?? '');
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl rounded-xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">
        {t('budget.loading')}
      </div>
    );
  }

  if (error || !budget) {
    return (
      <div className="max-w-3xl rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
        {error ?? t('budget.load_error')}
      </div>
    );
  }

  const percent = budget.percent;
  const alert100 = percent !== null && percent >= 100;
  const alert80 = percent !== null && percent >= 80 && !alert100;

  const cells = [
    { labelKey: 'budget.period', value: budget.period },
    {
      labelKey: 'budget.limit',
      value:
        budget.limit_source === 'none' ? t('budget.no_limit') : formatMicros(budget.limit_micros),
    },
    { labelKey: 'budget.limit_source', value: t(limitSourceKey(budget.limit_source)) },
    { labelKey: 'budget.spent', value: formatMicros(budget.spent_micros) },
    { labelKey: 'budget.reserved', value: formatMicros(budget.reserved_micros) },
    {
      labelKey: 'budget.available',
      value:
        budget.available_micros === null ? t('budget.no_limit') : formatMicros(budget.available_micros),
    },
    { labelKey: 'budget.percent', value: percent === null ? '—' : `${percent.toFixed(1)}%` },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">{t('budget.title')}</h1>
        <p className="mt-1 text-gray-400">{t('budget.subtitle')}</p>
      </div>

      {alert100 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {t('budget.alert_100')}
        </div>
      )}
      {alert80 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          {t('budget.alert_80')}
        </div>
      )}

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {cells.map((cell) => (
            <div key={cell.labelKey}>
              <div className="text-xs uppercase tracking-wide text-gray-500">{t(cell.labelKey)}</div>
              <div className="mt-1 text-lg font-semibold text-white">{cell.value}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-gray-500">{t('budget.help')}</p>
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
        <h2 className="text-lg font-semibold text-white">{t('budget.message_label')}</h2>
        <p className="mt-1 text-sm text-gray-500">{t('budget.message_help')}</p>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={300}
          disabled={!canEdit}
          placeholder={t('budget.message_placeholder')}
          className="mt-2 w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white disabled:opacity-60"
        />
        {canEdit ? (
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={saveMessage}
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? t('budget.saving') : t('budget.save')}
            </button>
            {saved && <span className="text-sm text-green-400">{t('budget.saved')}</span>}
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-500">{t('budget.read_only')}</p>
        )}
      </div>
    </div>
  );
}
