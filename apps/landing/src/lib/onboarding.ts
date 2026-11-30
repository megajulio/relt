import { api } from './api';

/**
 * ORDEN-78 · Bloque 3 · P5 — primeros pasos, derivados del estado real (sin tabla).
 */

export interface OnboardingStep {
  key: string;
  done: boolean;
  label_key: string;
  execution_id?: string;
}

export interface OnboardingStatus {
  organization_id: string;
  steps: OnboardingStep[];
  done_count: number;
  total: number;
  last_execution_id: string | null;
}

export function getOnboardingStatus(): Promise<OnboardingStatus> {
  return api.get<OnboardingStatus>('/control/v1/onboarding/status');
}
