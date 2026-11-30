import { api } from './api';

/**
 * ORDEN-78 · Bloque 3 · P1 — «Probar agente» (playground).
 * La forma es la del backend real (`playground.service.ts:113-197`).
 */

export interface PlaygroundMessage {
  id: string;
  direction: string;
  type: string;
  text: string | null;
  status: string;
  execution_id: string | null;
  execution_status: string | null;
  created_at: string;
}

export interface PlaygroundConversation {
  conversation: { id: string; status: string; last_message_at: string | null } | null;
  messages: PlaygroundMessage[];
}

export interface PlaygroundSendResult {
  status: 'accepted' | 'duplicate' | string;
  duplicate: boolean;
  raw_event_id: string | null;
  enqueued: boolean;
}

export interface PlaygroundResetResult {
  reset: boolean;
  conversation_id: string | null;
}

export function sendPlaygroundMessage(
  agentId: string,
  text: string,
  clientMessageId: string,
): Promise<PlaygroundSendResult> {
  return api.post<PlaygroundSendResult>(`/control/v1/agents/${agentId}/playground/messages`, {
    text,
    client_message_id: clientMessageId,
  });
}

export function getPlaygroundConversation(agentId: string): Promise<PlaygroundConversation> {
  return api.get<PlaygroundConversation>(`/control/v1/agents/${agentId}/playground/conversation`);
}

export function resetPlayground(agentId: string): Promise<PlaygroundResetResult> {
  return api.post<PlaygroundResetResult>(`/control/v1/agents/${agentId}/playground/reset`, {});
}
