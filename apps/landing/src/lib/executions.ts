import { api } from './api';

/**
 * ORDEN-78 · Bloque 3 · P2 — ejecuciones (listado y detalle).
 * La forma es la del contrato de 78/traspaso-bloque-3.md (API real de los Bloques 1 y 2).
 */

/** Una entrada de `calls[]`: es un INTENTO del paso de modelo (ANEXO-78-E · E3). */
export interface ExecutionCall {
  index: number;
  role: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  outcome: string | null;
  /** Costo real del ledger o del catálogo; `null` = sin fila en budget_ledger. */
  cost: number | null;
  cost_source: 'ledger' | 'catalog' | 'unknown';
}

export interface ExecutionListItem {
  id: string;
  trace_id: string | null;
  conversation_id: string | null;
  skill_name: string | null;
  skill_version: string | null;
  status: string;
  steps: number;
  duration_ms: number | null;
  tool_count: number;
  has_error: boolean;
  created_at: string;
  agent: string | null;
  model: string | null;
  /** `whatsapp` | `playground` (o el valor que devuelva el backend). */
  channel: string | null;
  cost: number | null;
}

export interface ExecutionListResponse {
  organization_id: string;
  total: number;
  page: number;
  page_size: number;
  executions: ExecutionListItem[];
}

export interface ExecutionStage {
  name?: string;
  stage?: string;
  status?: string;
  duration_ms?: number | null;
  [key: string]: unknown;
}

export interface ToolExecution {
  name?: string;
  tool?: string;
  status?: string;
  duration_ms?: number | null;
  arguments?: unknown;
  result?: unknown;
  [key: string]: unknown;
}

export interface ExecutionDetail extends ExecutionListItem {
  stages: ExecutionStage[];
  tool_executions: ToolExecution[];
  calls: ExecutionCall[];
  error_code: string | null;
  final_response: string | null;
  /** Reservado para JEV (O2): siempre `null` en la #78. */
  interpretation: null;
}

export interface ExecutionListParams {
  page?: number;
  page_size?: number;
  status?: string;
  conversation_id?: string;
}

/** El `error_code` con el que el backend marca «no se llamó al modelo». */
export const BUDGET_UNAVAILABLE = 'budget_unavailable';

export function isBudgetUnavailable(errorCode: string | null | undefined): boolean {
  return errorCode === BUDGET_UNAVAILABLE;
}

export function listExecutions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.page_size) q.set('page_size', String(params.page_size));
  if (params.status) q.set('status', params.status);
  if (params.conversation_id) q.set('conversation_id', params.conversation_id);
  const qs = q.toString();
  return api.get<ExecutionListResponse>(`/control/v1/agent-executions${qs ? `?${qs}` : ''}`);
}

export function getExecution(id: string): Promise<ExecutionDetail> {
  return api.get<ExecutionDetail>(`/control/v1/agent-executions/${id}`);
}

export interface ExecutionToolsResponse {
  tools: ToolExecution[];
}

export function getExecutionTools(id: string): Promise<ExecutionToolsResponse> {
  return api.get<ExecutionToolsResponse>(`/control/v1/agent-executions/${id}/tools`);
}

export interface TraceFullResponse {
  trace_id: string;
  spans?: unknown[];
  executions?: unknown[];
  [key: string]: unknown;
}

export function getTraceFull(traceId: string): Promise<TraceFullResponse> {
  return api.get<TraceFullResponse>(`/control/v1/traces/${traceId}/full`);
}
