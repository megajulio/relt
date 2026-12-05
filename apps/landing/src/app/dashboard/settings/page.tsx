'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import {
  formatMicros,
  getOrgBudget,
  limitSourceKey,
  patchOrgBudget,
  type OrgBudget,
} from '@/lib/budget';
import { changePassword, getMe } from '@/lib/auth';
import { useT } from '@/i18n/provider';

type PasswordState = 'idle' | 'saved' | 'wrong' | 'too_long' | 'mismatch' | 'session' | 'error';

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

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordState, setPasswordState] = useState<PasswordState>('idle');

  /**
   * ORDEN-79 · C4 y ANEXO-79-E (E-2.3): después del cambio el backend deja una
   * sesión NUEVA en la cookie. La siguiente petición (`GET /auth/me`) tiene que
   * seguir valiendo: si diera 401, el panel lo dice en vez de fingir el cambio.
   */
  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== repeatPassword) {
      setPasswordState('mismatch');
      return;
    }
    setPasswordSaving(true);
    setPasswordState('idle');
    try {
      await changePassword(currentPassword, newPassword);
      await getMe();
      setPasswordState('saved');
      setCurrentPassword('');
      setNewPassword('');
      setRepeatPassword('');
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      const status = (err as Error & { status?: number }).status;
      if (code === 'password_too_long') {
        setPasswordState('too_long');
      } else if (code === 'invalid_credentials') {
        setPasswordState('wrong');
      } else if (status === 401) {
        setPasswordState('session');
      } else {
        setPasswordState('error');
      }
    } finally {
      setPasswordSaving(false);
    }
  }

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

      {/* ORDEN-79 · C8: «Cambiar contraseña» en la configuración de la cuenta. */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-6" data-testid="change-password">
        <h2 className="text-lg font-semibold text-white">{t('auth.change_password_title')}</h2>
        <p className="mt-1 text-sm text-gray-500">{t('auth.change_password_help')}</p>
        <form onSubmit={savePassword} className="mt-4 space-y-3">
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-300 mb-1">
              {t('auth.current_password')}
            </label>
            <input
              id="currentPassword"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-1">
              {t('auth.new_password')}
            </label>
            <input
              id="newPassword"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t('register.at-least-8-characters')}
              className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="repeatPassword" className="block text-sm font-medium text-gray-300 mb-1">
              {t('auth.repeat_password')}
            </label>
            <input
              id="repeatPassword"
              type="password"
              required
              minLength={8}
              value={repeatPassword}
              onChange={(e) => setRepeatPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={passwordSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {passwordSaving ? t('auth.change_password_saving') : t('auth.change_password_save')}
            </button>
            {passwordState === 'saved' && (
              <span className="text-sm text-green-400" data-testid="change-password-saved">
                {t('auth.change_password_saved')}
              </span>
            )}
            {passwordState !== 'idle' && passwordState !== 'saved' && (
              <span className="text-sm text-red-400" data-testid="change-password-error">
                {passwordState === 'wrong'
                  ? t('auth.current_password_wrong')
                  : passwordState === 'too_long'
                    ? t('auth.password_too_long')
                    : passwordState === 'mismatch'
                      ? t('auth.password_mismatch')
                      : passwordState === 'session'
                        ? t('auth.session_invalid')
                        : t('auth.generic_error')}
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
