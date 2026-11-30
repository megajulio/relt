import { api } from './api';

/**
 * ORDEN-78 · Bloque 3 · P4 — presupuesto (ANEXO-78-B · A-B4).
 * Los montos son micro-USD EN STRING (son `bigint`); el panel los convierte.
 */

export type LimitSource = 'plan_default' | 'custom' | 'none';

export interface OrgBudget {
  period: string;
  limit_micros: string | null;
  limit_source: LimitSource;
  spent_micros: string;
  reserved_micros: string;
  available_micros: string | null;
  percent: number | null;
  exhausted_message: string | null;
  default_exhausted_message: string;
}

export interface PlatformBudget extends OrgBudget {
  organization_id: string;
  plan: string;
}

export function getOrgBudget(): Promise<OrgBudget> {
  return api.get<OrgBudget>('/control/v1/org-budget');
}

export function patchOrgBudget(exhausted_message: string | null): Promise<OrgBudget> {
  return api.patch<OrgBudget>('/control/v1/org-budget', { exhausted_message });
}

export function getPlatformBudget(organizationId: string): Promise<PlatformBudget> {
  return api.get<PlatformBudget>(`/control/v1/platform/clients/${organizationId}/budget`);
}

export function patchPlatformBudget(
  organizationId: string,
  monthly_limit_micros: string | number | null,
): Promise<PlatformBudget> {
  return api.patch<PlatformBudget>(`/control/v1/platform/clients/${organizationId}/budget`, {
    monthly_limit_micros,
  });
}

/**
 * micro-USD (bigint en string) → USD con DOS decimales, redondeado HACIA ARRIBA.
 * 1 USD = 1_000_000 micro-USD; 1 centavo = 10_000 micro-USD.
 */
export function microsToUsdCeil(micros: string | null | undefined): number | null {
  if (micros === null || micros === undefined || micros === '') return null;
  const n = Number(micros);
  if (!Number.isFinite(n) || n < 0) return null;
  const cents = Math.ceil(n / 10000); // 1 centavo = 10_000 micro-USD, ceil
  return cents / 100;
}

/** Un monto micro-USD como "$x.yy"; `null` → "—". */
export function formatMicros(micros: string | null | undefined): string {
  const usd = microsToUsdCeil(micros);
  if (usd === null) return '—';
  return `$${usd.toFixed(2)}`;
}

/** Un monto ya en USD como "$x.yy", redondeado HACIA ARRIBA; `null` → "—". */
export function formatUsdAmount(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `$${(Math.ceil(value * 100) / 100).toFixed(2)}`;
}

/** La clave del catálogo para el origen del tope (A-B5). */
export function limitSourceKey(source: LimitSource): string {
  if (source === 'plan_default') return 'budget.limit_source_plan_default';
  if (source === 'custom') return 'budget.limit_source_custom';
  return 'budget.limit_source_none';
}
