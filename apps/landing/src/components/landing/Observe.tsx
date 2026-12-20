'use client';

import { useState } from 'react';
import { useT } from '@/i18n/provider';

/**
 * Orden #88 · A6: el «@» va en su propio nodo para que Cloudflare Email
 * Obfuscation no reescriba el identificador `nombre@versión`. El texto visible
 * queda idéntico.
 */
function AgentIdentifier({ text }: { text: string }) {
  const [name, ...version] = text.split('@');
  if (version.length === 0) return <>{text}</>;
  return (
    <>
      {name}
      <span>@</span>
      {version.join('@')}
    </>
  );
}

type ExecutionStep = {
  id: string;
  /** Clave de color en `kindColor`; no se muestra. */
  kind: string;
  /** Claves del catálogo (se resuelven con `t()` en el render). */
  labelKey: string;
  /** Clave del catálogo cuando el valor es texto de interfaz (D4). */
  valueKey?: string;
  /** Valor literal: dato de ejemplo con forma de código (no se traduce). */
  value?: string;
  meta: string;
  detailKey: string;
  facts: { k: string; v: string }[];
};

const executionSteps: ExecutionStep[] = [
  {
    id: 'message',
    kind: 'Message',
    labelKey: 'landing.observe.message.label',
    valueKey: 'landing.demo.customer-message',
    meta: '10:24',
    detailKey: 'landing.observe.message.detail',
    facts: [
      { k: 'Channel', v: 'whatsapp' },
      { k: 'Message ID', v: 'msg_8f21' },
      { k: 'Pipeline', v: 'normalized' },
    ],
  },
  {
    id: 'intent',
    kind: 'Intent',
    labelKey: 'landing.observe.intent.label',
    value: 'place_order',
    meta: '10:24',
    detailKey: 'landing.observe.intent.detail',
    facts: [
      { k: 'Confidence', v: '0.97' },
      { k: 'Execution path', v: 'prepared' },
    ],
  },
  {
    id: 'skill',
    kind: 'Skill',
    labelKey: 'landing.observe.skill.label',
    value: 'sales-assistant@1.1.1',
    meta: '10:24',
    detailKey: 'landing.observe.skill.detail',
    facts: [
      { k: 'Version', v: '1.1.1' },
      { k: 'Policy check', v: 'passed' },
    ],
  },
  {
    id: 'search',
    kind: 'Tool',
    labelKey: 'landing.observe.search.label',
    value: 'products.search',
    meta: '13ms',
    detailKey: 'landing.observe.search.detail',
    facts: [
      { k: 'Duration', v: '13ms' },
      { k: 'Operation', v: 'Product lookup' },
      { k: 'Result', v: '48 items found' },
    ],
  },
  {
    id: 'quote',
    kind: 'Tool',
    labelKey: 'landing.observe.quote.label',
    value: 'quotes.create',
    meta: '18ms',
    detailKey: 'landing.observe.quote.detail',
    facts: [
      { k: 'Duration', v: '18ms' },
      { k: 'Input', v: 'quantity: 30' },
      { k: 'Result', v: '201 CREATED' },
    ],
  },
  {
    id: 'result',
    kind: 'Result',
    labelKey: 'landing.observe.result.label',
    value: 'COT-2026-000052',
    meta: 'created',
    detailKey: 'landing.observe.result.detail',
    facts: [
      { k: 'Status', v: 'Created' },
      { k: 'Execution', v: 'Completed' },
    ],
  },
  {
    id: 'response',
    kind: 'Response',
    labelKey: 'landing.observe.response.label',
    value: 'sent',
    meta: 'complete',
    detailKey: 'landing.observe.response.detail',
    facts: [
      { k: 'Channel', v: 'whatsapp' },
      { k: 'Delivery', v: 'delivered' },
    ],
  },
];

const kindColor: Record<string, string> = {
  Tool: 'text-blue-300',
  Result: 'text-emerald-300',
};

function ExecutionTrace({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  const valueOf = (step: ExecutionStep) =>
    step.valueKey ? t(step.valueKey) : step.value ?? '';
  const selectedStep =
    executionSteps.find((step) => step.id === selectedId) ??
    executionSteps[0];

  return (
    <div className="mt-12 overflow-hidden rounded-2xl border border-blue-400/15 bg-slate-950/60 shadow-[0_0_80px_rgba(37,99,235,0.06)]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping motion-reduce:animate-none" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>

          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
            {t("landing.observe.example-execution")}
          </span>
        </div>

        <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
          {t("landing.observe.complete")}
        </span>
      </div>

      <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
        <div className="p-5 sm:p-7">
          <div className="relative">
            <div
              className="absolute bottom-3 left-[10px] top-3 w-px bg-white/10"
              aria-hidden="true"
            />

            <div className="space-y-1">
              {executionSteps.map((step) => {
                const active = selectedId === step.id;
                const isResult = step.id === 'result' || step.id === 'response';

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onSelect(step.id)}
                    aria-pressed={active}
                    className={[
                      'group relative flex w-full items-start gap-4 rounded-xl p-3 text-left',
                      'transition-all duration-200',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50',
                      active ? 'bg-blue-400/[0.07]' : 'hover:bg-white/[0.025]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'relative z-10 mt-1 grid h-[21px] w-[21px] shrink-0 place-items-center rounded-full border',
                        active
                          ? 'border-blue-400/70 bg-blue-400/15'
                          : isResult
                            ? 'border-emerald-400/30 bg-emerald-400/[0.04]'
                            : 'border-white/10 bg-slate-950',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      <span
                        className={[
                          'h-1.5 w-1.5 rounded-full',
                          active
                            ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.85)]'
                            : isResult
                              ? 'bg-emerald-400'
                              : 'bg-slate-500',
                        ].join(' ')}
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={[
                            'text-sm font-medium',
                            active ? 'text-white' : 'text-slate-300 group-hover:text-white',
                          ].join(' ')}
                        >
                          {t(step.labelKey)}
                        </span>

                        <span className="font-mono text-[10px] text-slate-600">
                          {step.meta}
                        </span>
                      </span>

                      <span
                        className={[
                          'mt-1 block font-mono text-xs',
                          active ? 'text-blue-300' : 'text-slate-500',
                        ].join(' ')}
                      >
                        <AgentIdentifier text={valueOf(step)} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-white/[0.015] p-5 lg:border-l lg:border-t-0 sm:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p
                className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${
                  kindColor[selectedStep.kind] ?? 'text-slate-600'
                }`}
              >
                {t(selectedStep.labelKey)}
              </p>

              <h3 className="mt-2 break-words font-mono text-lg font-semibold text-white">
                <AgentIdentifier text={valueOf(selectedStep)} />
              </h3>
            </div>

            <span className="shrink-0 rounded-full border border-blue-400/15 bg-blue-400/[0.04] px-3 py-1 font-mono text-[10px] text-blue-300">
              {selectedStep.meta}
            </span>
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="space-y-2">
              {selectedStep.facts.map((fact) => (
                <div key={fact.k} className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-600">{fact.k}</span>
                  <span className="text-right font-mono text-slate-300">{fact.v}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-5 text-sm leading-6 text-slate-400">{t(selectedStep.detailKey)}</p>

          <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            {t("landing.observe.traced-by-relt-agent-execution")}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/15 px-5 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 font-mono text-[11px] uppercase tracking-[0.14em] sm:flex-nowrap">
          {executionSteps.map((step, index) => (
            <span key={step.id} className="flex items-center gap-3">
              <span className={selectedId === step.id ? 'text-blue-300' : 'text-slate-600'}>
                {t(step.labelKey)}
              </span>

              {index < executionSteps.length - 1 && <span className="text-slate-700">→</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
  accent = false,
}: {
  label: string;
  value: string;
  description: string;
  accent?: boolean;
}) {
  return (
    <article
      className="
        rounded-2xl
        border border-white/10
        bg-slate-900/65
        p-6
        transition-all duration-300
        hover:-translate-y-1
        hover:border-white/15
        hover:bg-slate-900/85
        motion-reduce:transform-none
        motion-reduce:transition-none
      "
    >
      <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
        {label}
      </div>

      <div
        className={['mt-3 text-3xl font-semibold', accent ? 'text-blue-300' : 'text-white'].join(' ')}
      >
        {value}
      </div>

      <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
    </article>
  );
}

export default function Observe() {
  const t = useT();
  const [selectedId, setSelectedId] = useState<string>('message');

  return (
    <section
      id="observe"
      className="border-t border-white/10 py-24 lg:py-28"
      aria-labelledby="observe-title"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-400">
              {t("landing.observe.observe")}
            </p>

            <h2
              id="observe-title"
              className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-5xl lg:text-6xl"
            >
          



               {t("landing.observe.see-what-your")} <span className="text-blue-500">{t("landing.observe.agents")} </span>{t("landing.observe.are-doing-in")} <span className="text-blue-500">{t("landing.observe.production")} </span>  {' '}
            </h2>

            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-400">
              {t("landing.observe.trace-every-agent-run-from-intent-to-action-result-and-r")}
            </p>
          </div>

        
      
        
        </div>

        <ExecutionTrace selectedId={selectedId} onSelect={setSelectedId} />

        <div className="mt-5 grid max-w-md gap-5">
          <MetricCard
            label={t("landing.observe.metrics.telemetry")}
            value={t("landing.observe.metrics.prometheus")}
            description={t("landing.observe.metrics.prometheus-text")}
            accent
          />
        </div>
      </div>
    </section>
  );
}
