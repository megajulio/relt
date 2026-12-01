'use client';

import { useEffect, useState } from 'react';
import { useDashboardAuth } from '@/components/dashboard/DashboardAuthProvider';
import Link from 'next/link';
import { SandboxStatusCard } from '@/components/dashboard/SandboxStatusCard';
import { useSandboxConnection } from '@/lib/use-sandbox-connection';
import { getOnboardingStatus, type OnboardingStatus } from '@/lib/onboarding';
import { useT } from '@/i18n/provider';

export default function DashboardOverviewPage() {
  const t = useT();
  const { data } = useDashboardAuth();

  const orgId = data.organizations[0]?.id;

  const { data: sandboxConnection } = useSandboxConnection(orgId);

  const { user, organizations } = data;
  const activeOrg = organizations[0];

  const sandboxConnected = sandboxConnection?.state === 'connected';

  // ORDEN-78 · P5: la lista sale de `GET /control/v1/onboarding/status`.
  const [onboarding, setOnboarding] = useState<OnboardingStatus | null>(null);
  useEffect(() => {
    getOnboardingStatus()
      .then(setOnboarding)
      .catch(() => setOnboarding(null));
  }, []);

  const stepLabelKey: Record<string, string> = {
    agent: 'onboarding.step_agent',
    catalog: 'onboarding.step_catalog',
    tested: 'onboarding.step_tested',
    view_execution: 'onboarding.step_view_execution',
    whatsapp: 'onboarding.step_whatsapp',
  };
  const stepHref: Record<string, string> = {
    agent: '/dashboard/agents',
    catalog: '/dashboard/catalog',
    tested: '/dashboard/agents',
    view_execution: onboarding?.last_execution_id
      ? `/dashboard/executions/${onboarding.last_execution_id}`
      : '/dashboard/executions',
    whatsapp: '/dashboard/sandbox',
  };

  const checklist = (onboarding?.steps ?? []).map((step) => ({
    label: t(stepLabelKey[step.key] ?? step.label_key),
    done: step.done,
    cta: step.done
      ? undefined
      : { href: stepHref[step.key] ?? '/dashboard', label: t('dashboard.overview.open') },
  }));

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">{t("dashboard.overview.welcome-back")} {user.name}</h1>
        <p className="text-gray-400 mt-1">{t("dashboard.overview.here-s-what-s-happening-in-your-workspace")}</p>
      </div>

      {/* Workspace card */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="text-xs uppercase tracking-wide text-gray-500 mb-3">{t("dashboard.overview.your-workspace")}</div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-semibold text-white">{activeOrg?.name || '—'}</div>
            <div className="text-sm text-gray-400 capitalize">{activeOrg?.role}</div>
          </div>
          <Link
            href="/dashboard/api-keys"
            className="text-sm bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {t("dashboard.overview.api-keys")}
          </Link>
        </div>
      </div>

      {/* Sandbox status (H) */}
      <SandboxStatusCard
        orgId={activeOrg?.id}
        connected={sandboxConnected}
      />

      {/* Get started checklist */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">{t("dashboard.overview.get-started")}</h2>
        <ul className="space-y-3">
          {checklist.map((item, i) => (
            <li
              key={i}
              className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                    item.done ? 'bg-green-500/20 text-green-400' : 'bg-gray-800 text-gray-500'
                  }`}
                >
                  {item.done ? '✓' : '○'}
                </div>
                <span className={`text-sm ${item.done ? 'text-gray-500 line-through' : 'text-white'}`}>
                  {item.label}
                </span>
              </div>
              {item.cta && !item.done && (
                <Link
                  href={item.cta.href}
                  className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                >
                  {item.cta.label} →
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
