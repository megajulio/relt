'use client';

import { isBudgetUnavailable, type ExecutionCall } from '@/lib/executions';
import { formatUsdAmount } from '@/lib/budget';
import { useT } from '@/i18n/provider';

/**
 * ORDEN-78 · ANEXO-78-E · E3 — el bloque de intentos del modelo y el aviso de
 * presupuesto. Se usa en el detalle de la ejecución y lo cubre el test de E3.
 *
 * - cada `calls[]` es un INTENTO del modelo (E3.1);
 * - sin fila en `budget_ledger` (cost = null) el costo es «—» (E3.2);
 * - con `error_code = budget_unavailable`, no se llamó al modelo (E3.3).
 */
export function ExecutionCalls({
  calls,
  errorCode,
}: {
  calls: ExecutionCall[];
  errorCode: string | null;
}) {
  const t = useT();

  return (
    <>
      {isBudgetUnavailable(errorCode) && (
        <div
          data-testid="execution-budget-unavailable"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          {t('executions.budget_unavailable')}
        </div>
      )}

      <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
        <h2 className="mb-3 text-lg font-semibold text-white">{t('executions.calls_section')}</h2>
        {calls.length === 0 ? (
          <p className="text-sm text-gray-500">{t('executions.none_registered')}</p>
        ) : (
          <ul className="space-y-2">
            {calls.map((call, i) => (
              <li
                key={i}
                data-testid="execution-call"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm"
              >
                <span className="text-gray-200">
                  {t('executions.call_attempt', { n: (call.index ?? i) + 1 })}
                  {call.model ? ` · ${call.model}` : ''}
                </span>
                <span className="text-gray-500">
                  {t('executions.tokens', {
                    input: call.input_tokens ?? 0,
                    output: call.output_tokens ?? 0,
                  })}
                  {' · '}
                  <span data-testid="execution-call-cost">
                    {call.cost === null ? t('executions.call_cost_none') : formatUsdAmount(call.cost)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
