"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Sparkles, Workflow, WandSparkles, Zap, Eye, Layers } from "lucide-react";
import { GradientButton } from "@/components/ui/gradient-button";
import { GlassCard } from "@/components/ui/glass-card";

type LandingPageClientProps = Readonly<{
  isAuthenticated: boolean;
}>;

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, delay },
});

const FEATURES = [
  {
    icon: Layers,
    color: "text-violet-400",
    dot: "bg-violet-400",
    title: "Workflow Canvas",
    desc: "Node editor with deterministic graph execution and reusable templates.",
  },
  {
    icon: Zap,
    color: "text-blue-400",
    dot: "bg-blue-400",
    title: "Reliable Execution",
    desc: "Trigger.dev orchestration with per-node results and resilient retries.",
  },
  {
    icon: Eye,
    color: "text-emerald-400",
    dot: "bg-emerald-400",
    title: "Multimodal AI Stack",
    desc: "Combine Gemini, image processing, and video steps in one pipeline.",
  },
];

const STEPS = [
  "Drag nodes from the palette and connect data paths.",
  "Run workflow with background execution and observe live states.",
  "Inspect run history and iterate fast with visual feedback.",
];

export function LandingPageClient({ isAuthenticated }: LandingPageClientProps) {
  const dashHref = isAuthenticated ? "/dashboard" : "/sign-up";

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-6 md:px-10">

      {/* Ambient background blobs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute -right-40 top-1/3 h-[400px] w-[400px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/2 h-[300px] w-[500px] -translate-x-1/2 rounded-full bg-indigo-600/8 blur-[100px]" />
      </div>

      {/* ── Nav ── */}
      <header className="glass-surface sticky top-4 z-30 mb-20 flex items-center justify-between rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10">
            <Workflow size={15} className="text-violet-300" />
          </div>
          <span className="text-sm font-semibold tracking-wide text-white">NextFlow</span>
        </div>
        <div className="flex items-center gap-2">
          {!isAuthenticated ? (
            <>
              <Link
                href="/sign-in"
                className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-300 transition hover:border-white/25 hover:text-white"
              >
                Sign in
              </Link>
              <Link href="/sign-up">
                <GradientButton>Create account</GradientButton>
              </Link>
            </>
          ) : (
            <Link href="/dashboard">
              <GradientButton className="">Open dashboard</GradientButton>
            </Link>
          )}
        </div>
      </header>

      {/* ── Hero ── */}
      <motion.section {...fade()} className="relative mb-24 text-center">
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-slate-300">
          <Sparkles size={12} className="text-violet-400" />
          AI workflow engine for production teams
        </div>

        {/* Headline */}
        <h1 className="mx-auto max-w-4xl text-4xl font-semibold leading-[1.15] tracking-tight text-white md:text-[3rem]">
          Build multimodal AI workflows
          <br />
          <span className="bg-gradient-to-r from-violet-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
            with visual precision
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-slate-400 md:text-base">
          Compose text, image, video, and LLM nodes in one graph. Execute with reliable background
          jobs and inspect every run with clarity.
        </p>

        {/* CTAs */}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href={dashHref}>
            <GradientButton className="inline-flex items-center gap-2 px-5 py-2.5">
              Start building <ArrowRight size={14} />
            </GradientButton>
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
          >
            View workspace
          </Link>
        </div>

        {/* Floating stat pills */}
        <div className="mt-12 flex flex-wrap justify-center gap-3">
          {[
            { label: "Node types", value: "12+" },
            { label: "Avg run time", value: "~3s" },
            { label: "Retries", value: "Auto" },
          ].map((s) => (
            <div
              key={s.label}
              className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-4 py-1.5"
            >
              <span className="text-sm font-semibold text-white">{s.value}</span>
              <span className="text-[11px] text-slate-500">{s.label}</span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* ── Features ── */}
      <motion.section {...fade(0.1)} className="mb-20 grid gap-3 md:grid-cols-3">
        {FEATURES.map((f) => (
          <GlassCard
            key={f.title}
            className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/20"
          >
            {/* Corner glow */}
            <div
              className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30 ${f.dot}`}
            />
            <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] ${f.color}`}>
              <f.icon size={15} />
            </div>
            <h2 className="text-sm font-semibold text-white">{f.title}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">{f.desc}</p>
          </GlassCard>
        ))}
      </motion.section>

      {/* ── How it works ── */}
      <motion.section {...fade(0.15)} className="mb-20">
        <GlassCard className="rounded-3xl p-6 md:p-8">
          <div className="mb-6 flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              How it works
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step} className="relative">
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div className="absolute right-0 top-4 hidden h-px w-full translate-x-1/2 bg-gradient-to-r from-white/10 to-transparent md:block" />
                )}
                <div className="surface-strong rounded-xl p-4">
                  <div className="mb-3 flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/15 text-[11px] font-semibold text-violet-300">
                    {i + 1}
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-300">{step}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </motion.section>

      {/* ── CTA footer ── */}
      <motion.footer {...fade(0.2)} className="mb-10">
        <GlassCard className="relative overflow-hidden rounded-2xl p-6 md:p-8">
          {/* Background glow */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-600/[0.07] via-transparent to-blue-600/[0.07]" />

          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xl font-semibold tracking-tight text-white">
                Ready to ship production AI flows?
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                Launch faster with a visual orchestration layer your team can trust.
              </p>
            </div>
            <Link href={dashHref} className="shrink-0">
              <GradientButton className="inline-flex items-center gap-2 px-5 py-2.5">
                Build now <WandSparkles size={14} />
              </GradientButton>
            </Link>
          </div>
        </GlassCard>
      </motion.footer>
    </main>
  );
}