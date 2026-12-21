'use client';

import Link from 'next/link';
import AgentDemo from './AgentDemo';
import Build from './Build';
import Observe from './Observe';
import Developers from './Developers';
import { StateBadge } from './StateBadge';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useT } from '@/i18n/provider';
import { FOCUS_RING, MOTION } from './focus';

/**
 * ORDEN-90 · F1 — el selector de idioma es un componente **compartido** (lo usa
 * también `/dashboard`), así que no se toca: el outline entra desde aquí con una
 * variante arbitraria sobre sus `<button>`, dentro de los archivos permitidos.
 */
const SWITCHER_FOCUS =
  '[&_button:focus-visible]:outline [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-blue-400 [&_button]:transition-[color,background-color,border-color]';

function Nav() {
  const t = useT();
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4 lg:px-10">
        <Link href="/" className={`text-2xl font-bold tracking-tight text-white ${MOTION} ${FOCUS_RING}`}>
          <img
  src="/images/relt-logo.png"
  alt={t("landing.relt-logo")}
  width={150}
  height={32}
 
  className="h-13 w-auto"  
/>
        </Link>

        <nav className="hidden items-center gap-15 text-sm text-slate-20 md:flex">
          <a href="#product" className={`${MOTION} hover:text-white ${FOCUS_RING}`}>{t("landing.product")}</a>
          <a href="#agents" className={`${MOTION} hover:text-white ${FOCUS_RING}`}>{t("landing.agents")}</a>
          <a href="#developers" className={`${MOTION} hover:text-white ${FOCUS_RING}`}>{t("landing.developers")}</a>
          <a href="#pricing" className={`${MOTION} hover:text-white ${FOCUS_RING}`}>{t("landing.pricing")}</a>
          <a href="/login" className={`${MOTION} hover:text-white ${FOCUS_RING}`}>{t("landing.login")}</a>
        </nav>

        <div className="flex items-center gap-4">
          <LanguageSwitcher className={SWITCHER_FOCUS} />
          <a
            href="/register"
            className={`rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white ${MOTION} hover:bg-blue-500 active:bg-blue-700 ${FOCUS_RING}`}
          >
            {t("landing.start-free")}
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const t = useT();
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_58%_10%,rgba(37,99,235,0.18),transparent_37%)]" />

      <div className="relative mx-auto max-w-[1520px] px-6 pb-24 pt-20 lg:px-10 lg:pb-28 lg:pt-28">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(380px,0.75fr)_minmax(0,1.7fr)] lg:gap-12 xl:gap-16">
          <div>
            <div className="mb-7 inline-flex items-center rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
              {t("landing.ai-agents-whatsapp-production")}
            </div>

          
<h1 className="text-4xl font-semibold leading-[1.04] tracking-[-0.03em] text-white sm:text-5xl lg:text-[52px] xl:text-[60px]">
  {t("landing.build")} <span className="text-blue-500">{t("landing.ai-agents")}</span> {t("landing.that-actually-do-the-work-on")}{' '}
<span className="text-blue-500">{t("landing.whatsapp")}</span>

</h1>



            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">
              {t("landing.relt-helps-you-build-deploy-and-monitor-ai-agents-that-h")}
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="/register"
                className={`rounded-lg bg-blue-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 ${MOTION} hover:bg-blue-500 active:bg-blue-700 ${FOCUS_RING}`}
              >
                {t("landing.start-free")}
              </a>

              <a
                href="#demo"
                className={`rounded-lg border border-white/15 px-7 py-3.5 font-semibold text-slate-200 ${MOTION} hover:border-white/30 hover:bg-white/5 active:bg-white/10 ${FOCUS_RING}`}
              >
                {t("landing.see-it-in-action")}
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-400">
              <span>{t("landing.sandbox-available")}</span>
              <span>{t("landing.meta-production-ready")}</span>
              <span>{t("landing.provider-agnostic-agents")}</span>
            </div>
          </div>

          <div id="demo">
<div id="agent-demo" className="scroll-mt-24"><AgentDemo /></div>
          </div>
        </div>
      </div>
    </section>
  );
}








 function Connect() {
  const t = useT();
  return (
    <section
      id="product"
      className="border-t border-white/10 py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        
        {/* --- NUEVO CONTENEDOR FLEX PARA ALINEAR TEXTO E IMAGEN --- */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-start gap-8 lg:gap-15">
          
          {/* Textos (Izquierda) */}
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-400">
              {t("landing.connect")}
            </p>

            <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-5xl lg:text-6xl">
              
             {t("landing.build-in-sandbox-run-the-same")} <span className="text-blue-500">{t("landing.agent")} </span>{t("landing.in")} <span className="text-blue-500">{t("landing.production")} </span> {' '}













            </h2>

            <p className="mt-5 text-lg leading-8 text-slate-400">
              {t("landing.test-your-agents-quickly-in-the-sandbox")}
            </p>
          </div>

          {/* Imagen (Derecha) - Se agregó el </div> que faltaba */}
          <div className="flex justify-center shrink-0 mt-8 lg:mt-0">
            <img
              src="/images/logo_celN.png"
              alt={t("landing.connect.robot-alt")}
              width={350}
              height={350}
              className="w-full max-w-[300px] lg:max-w-[400px] h-auto object-contain"
            />
          </div>

        </div>






        {/* Same Agent bridge */}
        <div className="relative mt-12 flex items-center gap-4">
          <div className="h-px flex-1 bg-white/10" />

          <div className="relative z-10 flex items-center gap-2 rounded-full border border-blue-400/20 bg-[#020817] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400/40 animate-ping motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-400" />
            </span>

            {t("landing.same-agent-different-provider")}
          </div>

          <div className="h-px flex-1 bg-white/10" />

          {/* Traveling light */}
          <div
            className="
              pointer-events-none
              absolute left-0 top-1/2
              h-px w-full
              -translate-y-1/2
              overflow-hidden
              motion-reduce:hidden
            "
            aria-hidden="true"
          >
            <span
              className="
                connect-travel
                absolute
                top-1/2
                h-1
                w-16
                rounded-full
                bg-blue-400/80
                blur-sm
              "
            />
          </div>
        </div>

        {/* Environment cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {/* Sandbox */}
          <article
            className="
              group rounded-2xl
              border border-blue-400/20
              bg-blue-400/[0.035]
              p-8
              transition-all duration-300
              hover:-translate-y-1
              hover:border-blue-400/40
              hover:bg-blue-400/[0.055]
              hover:shadow-[0_18px_60px_rgba(37,99,235,0.10)]
              motion-reduce:transform-none
              motion-reduce:transition-none
            "
          >
            {/* Card header */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-blue-300">
                {t("landing.sandbox")}
              </span>

              <span
                className="
                  rounded-full
                  border border-blue-400/20
                  bg-blue-400/[0.06]
                  px-3 py-1
                  text-[11px]
                  font-medium
                  uppercase
                  tracking-wide
                  text-blue-300
                "
              >
                {t("landing.start-here")}
              </span>
            </div>

            {/* Title */}
            <h3 className="mt-4 text-2xl font-semibold text-white">
              {t("landing.relt-api")}
            </h3>

            {/* Description */}
            <p className="mt-3 max-w-xl leading-7 text-slate-400">
              {t("landing.test-your-agent-conversations-tools-and-runtime-behavior")}
            </p>

            {/* CTA */}
            <div className="mt-6">
              <a
                href="/dashboard/sandbox"
                className={`
                  inline-flex
                  items-center
                  gap-2
                  text-sm
                  font-semibold
                  text-blue-300
                  ${MOTION}
                  duration-200
                  hover:text-blue-200 active:text-blue-100
                  ${FOCUS_RING}
                `}
              >
                {t("landing.start-in-sandbox")}
                <span
                  aria-hidden="true"
                  className="
                    transition-transform
                    duration-200
                    group-hover:translate-x-1
                  "
                >
                  →
                </span>
              </a>
            </div>

            {/* Technical evidence */}
            <div
              className="
                mt-6
                rounded-xl
                border border-white/10
                bg-slate-950/70
                p-4
                font-mono
                text-xs
                leading-6
              "
            >
              <div>
                <span className="text-slate-400">{t("landing.agent-2")}</span>{" "}
                ={" "}
                <span className="text-blue-300">
                  {t("landing.sales-assistant")}<span>@</span>{t("landing.sales-assistant-version")}
                </span>
              </div>

              <div>
                <span className="text-slate-400">{t("landing.provider")}</span>{" "}
                {t("landing.relt")}
              </div>

              <div>
                <span className="text-slate-400">{t("landing.mode")}</span>{" "}
                {t("landing.sandbox-2")}
              </div>

              <div>
                <span className="text-slate-400">{t("landing.status")}</span>{" "}
                ={" "}
                <span className="text-emerald-400">
                  {t("landing.connected")}
                </span>
              </div>
            </div>
          </article>

          {/* Production */}
          <article
            className="
              group rounded-2xl
              border border-emerald-400/15
              bg-slate-900/65
              p-8
              transition-all duration-300
              hover:-translate-y-1
              hover:border-emerald-400/30
              hover:bg-emerald-400/[0.025]
              hover:shadow-[0_18px_60px_rgba(16,185,129,0.08)]
              motion-reduce:transform-none
              motion-reduce:transition-none
            "
          >
            {/* Card header */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-blue-300">
                {t("landing.production-2")}
              </span>

              <StateBadge state="Roadmap" />
            </div>

            {/* Title */}
            <h3 className="mt-4 text-2xl font-semibold text-white">
              {t("landing.meta-cloud-api")}
            </h3>

            {/* Description */}
            <p className="mt-3 max-w-xl leading-7 text-slate-400">
              {t("landing.connect-real-whatsapp-business-numbers-without-rebuildin")}
            </p>

            {/* Technical evidence */}
            <div
              className="
                mt-6
                rounded-xl
                border border-white/10
                bg-black/20
                p-4
                font-mono
                text-xs
                leading-6
              "
            >
              <div>
                <span className="text-slate-400">{t("landing.agent-2")}</span>{" "}
                ={" "}
                <span className="text-blue-300">
                  {t("landing.sales-assistant")}<span>@</span>{t("landing.sales-assistant-version")}
                </span>
              </div>

              <div>
                <span className="text-slate-400">{t("landing.provider")}</span>{" "}
                {t("landing.meta")}
              </div>

              <div>
                <span className="text-slate-400">{t("landing.mode")}</span>{" "}
                {t("landing.production-3")}
              </div>

              <div>
                <span className="text-slate-400">{t("landing.status")}</span>{" "}
                ={" "}
                <span className="text-emerald-400">
                  {t("landing.authenticated")}
                </span>
              </div>
            </div>
          </article>
        </div>

        {/* Closing statement */}
        <div className="mt-8 flex flex-col items-center text-center">
          <p className="text-base font-medium text-slate-300">
            {t("landing.one-agent-two-environments")}{" "}
            <span className="text-white">{t("landing.no-rebuild")}</span>
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-slate-400">
            <span>{t("landing.same-skills")}</span>

            <span className="text-slate-400">•</span>

            <span>{t("landing.same-tools")}</span>

            <span className="text-slate-400">•</span>

            <span>{t("landing.same-runtime")}</span>

            <span className="text-slate-400">•</span>

            <span className="text-blue-300">
              {t("landing.different-provider")}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}





function Pricing() {
  const t = useT();
  return (
    <section
      id="pricing"
      className="border-t border-white/10 py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-400">
            {t("landing.pricing")}
          </p>

          <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-5xl lg:text-6xl">
            {t("landing.build-your")} <span className="text-blue-500">{t("landing.agent-3")}</span>{' '}
            {t("landing.test-it")} <span className="text-blue-500">{t("landing.free")}</span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-400">
            {t("landing.create-test-and-refine-your-ai-agent-in-the-relt-sandbox")}
          </p>
        </div>

        {/* Main pricing area */}
        <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Developer Trial */}
          <div className="relative overflow-hidden rounded-2xl border border-blue-400/30 bg-slate-950/70 p-8 text-left shadow-[0_0_80px_rgba(37,99,235,0.08)] sm:p-9">
            <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl" />

            <div className="relative">
              <div className="flex items-end gap-2">
                <span className="text-5xl font-semibold tracking-tight text-white">
                  $0
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {t("landing.free-sandbox-monthly-cap")}
              </p>

              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">
                {t("landing.everything-you-need-to-create-test-and-refine-an-ai-agen")}
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {[
                  'Agent Runtime',
                  'Skills & Tools',
                  'Memory',
                  'Multimodal agents',
                  'WhatsApp sandbox',
                  'Execution tracing',
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-3 text-sm text-slate-300"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/10 text-xs text-emerald-300">
                      ✓
                    </span>

                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <div className="mt-7 border-t border-white/10 pt-5">
                <p className="text-sm leading-6 text-slate-400">
                  {t("landing.no-credit-card-required")}
                </p>
              </div>

              <a
                href="/register"
                className={`mt-6 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white ${MOTION} hover:bg-blue-500 active:bg-blue-700 ${FOCUS_RING}`}
              >
                {t("landing.start-free")}
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>

          {/* Production */}
          <article className="rounded-2xl border border-white/10 bg-slate-900/40 p-8 text-left sm:p-9">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">
                {t("landing.production-2")}
              </p>

              <StateBadge state="Roadmap" />
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-400">
              {t("landing.keep-the-agent-you-built-in-the-sandbox-and-take-it-to-p")}
            </p>

            <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                {t("landing.production-plans")}
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {t("landing.production-pricing-will-evolve-as-relt-expands")}
              </p>
            </div>

            <a
              href="#product"
              className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 ${MOTION} hover:text-blue-200 active:text-blue-100 ${FOCUS_RING}`}
            >
              {t("landing.see-how-it-works")}
              <span aria-hidden="true">→</span>
            </a>
          </article>
        </div>

        {/* Bottom message */}
        <div className="mx-auto mt-8 max-w-5xl rounded-xl border border-white/10 bg-slate-900/40 px-6 py-5">
          <div className="flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
            <span className="text-sm font-medium text-white">
              {t("landing.build-once")}
            </span>

            <span className="hidden text-slate-400 sm:inline">•</span>

            <span className="text-sm text-slate-400">
              {t("landing.test-in-the-sandbox")}
            </span>

            <span className="hidden text-slate-400 sm:inline">•</span>

            <span className="text-sm text-slate-400">
              {t("landing.take-your-agent-to-production")}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  const t = useT();
  return (
    <section id="start" className="border-t border-white/10 py-28 lg:py-36">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-400">
            {t("landing.build-your-agent")}
          </p>

          <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white md:text-5xl lg:text-6xl">
           
            {t("landing.build-your-first")} <span className="text-blue-500">{t("landing.agent-3")} </span>{t("landing.take-it-to")} <span className="text-blue-500">{t("landing.production")}</span> {' '}
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-400">
            {t("landing.start-in-the-sandbox-give-your-agent-the-tools-it-needs")}
          </p>

          <div className="mt-10">
            <a
              href="/register"
              className={`inline-flex items-center gap-2 rounded-lg bg-blue-600 px-7 py-3.5 font-semibold text-white ${MOTION} hover:bg-blue-500 active:bg-blue-700 ${FOCUS_RING}`}
            >
              {t("landing.start-free")}
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
            {t("landing.free-sandbox-strip")}
          </p>
        </div>
      </div>

    </section>
  );
}




export default function LandingV2() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-950 text-white">
      <Nav />
      <Hero />
      <Connect />
      <Build />
      <Observe />
      <Developers />
      <Pricing />
      <FinalCTA />
    </main>
  );
}
