import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import esJson from '@/i18n/messages/es.json';
import enJson from '@/i18n/messages/en.json';
import { ExecutionCalls } from '@/components/execution-calls';
import type { ExecutionCall } from '@/lib/executions';
import { renderWithI18n } from './render-with-i18n';

/**
 * ORDEN-78 · ANEXO-78-E · E3.6 — un `calls[]` de UNA entrada, sin fila de ledger
 * y `error_code = budget_unavailable`, en los DOS idiomas, con el texto literal.
 */
const call: ExecutionCall = {
  index: 0,
  role: 'loop',
  model: 'openai/gpt-4o-mini',
  input_tokens: 10,
  output_tokens: 5,
  total_tokens: 15,
  outcome: 'error',
  cost: null,
  cost_source: 'unknown',
};

describe('T78-E3 · calls[] son intentos, costo «—» y budget_unavailable (es y en)', () => {
  it('las claves existen en los dos catálogos con el literal exacto', () => {
    expect((esJson as Record<string, string>)['executions.call_attempt']).toBe('Intento {n} del modelo');
    expect((enJson as Record<string, string>)['executions.call_attempt']).toBe('Model attempt {n}');
    expect((esJson as Record<string, string>)['executions.budget_unavailable']).toBe(
      'No se llamó al modelo: el presupuesto no estaba disponible.',
    );
    expect((enJson as Record<string, string>)['executions.budget_unavailable']).toBe(
      'The model was not called because the budget was unavailable.',
    );
  });

  it('en español: intento del modelo, costo «—» y aviso de presupuesto', () => {
    renderWithI18n(<ExecutionCalls calls={[call]} errorCode="budget_unavailable" />, 'es');
    const item = screen.getByTestId('execution-call');
    expect(item.textContent).toContain('Intento 1 del modelo');
    expect(screen.getByTestId('execution-call-cost').textContent).toBe('—');
    expect(screen.getByTestId('execution-budget-unavailable').textContent).toContain(
      'No se llamó al modelo',
    );
  });

  it('en inglés: intento del modelo, costo «—» y aviso de presupuesto', () => {
    renderWithI18n(<ExecutionCalls calls={[call]} errorCode="budget_unavailable" />, 'en');
    const item = screen.getByTestId('execution-call');
    expect(item.textContent).toContain('Model attempt 1');
    expect(screen.getByTestId('execution-call-cost').textContent).toBe('—');
    expect(screen.getByTestId('execution-budget-unavailable').textContent).toContain(
      'The model was not called',
    );
  });
});
