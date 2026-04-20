type StatusTone = "success" | "failed" | "running" | "neutral";

type StatusBadgeProps = Readonly<{
  label: string;
  tone: StatusTone;
  className?: string;
}>;

const toneClasses: Record<StatusTone, string> = {
  success: "border-emerald-400/35 bg-emerald-400/15 text-emerald-200",
  failed: "border-rose-400/35 bg-rose-400/15 text-rose-200",
  running: "border-amber-400/35 bg-amber-400/15 text-amber-100",
  neutral: "border-white/15 bg-white/5 text-slate-300",
};

export function StatusBadge({ label, tone, className }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${toneClasses[tone]} ${className ?? ""}`}
    >
      {label}
    </span>
  );
}
