'use client';

import { useT } from '@/i18n/provider';

export type DeveloperState = 'Available' | 'Preview' | 'Roadmap';

/**
 * Estilo único por estado (ANEXO-88-A · A8.4): el badge «En camino» de la tarjeta
 * Meta de Conecta y el de la tarjeta «Producción» de Pricing usan exactamente el
 * mismo que el de Desarrolladores (n8n, MCP, Embeds).
 */
const STATE_STYLES: Record<DeveloperState, string> = {
  Available: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  Preview: 'border-blue-400/20 bg-blue-400/10 text-blue-300',
  Roadmap: 'border-white/10 bg-white/[0.02] text-slate-500',
};

export function StateBadge({ state }: { state: DeveloperState }) {
  const t = useT();

  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] ${STATE_STYLES[state]}`}
    >
      {t('landing.developers.state.' + state.toLowerCase())}
    </span>
  );
}
