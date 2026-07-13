import { cn, scoreBand } from "@/lib/utils";
import type { LoanProduct } from "@/lib/types";

export const PRODUCT_LABEL: Record<LoanProduct, string> = {
  personal: "Personal Loan",
  home: "Home Loan",
  auto: "Auto Loan",
  mortgage: "Mortgage / LAP",
};

const BAND_COLOR = { hot: "bg-hot", warm: "bg-warm", cool: "bg-cool", cold: "bg-cold" } as const;
const BAND_TEXT = { hot: "text-hot", warm: "text-warm", cool: "text-cool", cold: "text-cold" } as const;

// Segmented signal-strength meter — the score, read as signal not progress.
export function SignalMeter({ value, className }: { value: number; className?: string }) {
  const band = scoreBand(value);
  const filled = Math.round(value / 10);
  return (
    <div className={cn("flex items-center gap-[3px]", className)} aria-label={`Prospect score ${value} of 100`}>
      {Array.from({ length: 10 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-4 w-[5px] rounded-full transition-colors",
            i < filled ? BAND_COLOR[band.tone] : "bg-line",
          )}
          style={i < filled ? { opacity: 0.55 + (i / 10) * 0.45 } : undefined}
        />
      ))}
    </div>
  );
}

export function ScoreChip({ value }: { value: number }) {
  const band = scoreBand(value);
  return (
    <span className={cn("tnum inline-flex items-baseline gap-1 font-semibold", BAND_TEXT[band.tone])}>
      <span className="text-lg leading-none">{value}</span>
      <span className="text-[10px] uppercase tracking-wide text-muted">{band.label}</span>
    </span>
  );
}

export function Pillar({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-ink-soft">{label}</span>
        <span className="tnum text-xs font-semibold text-ink">{value}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
        <div
          className={cn("h-full rounded-full", accent ? "bg-ember" : "bg-forest")}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "forest" | "ember" | "outline";
  className?: string;
}) {
  const tones = {
    neutral: "bg-paper text-ink-soft border border-line",
    forest: "bg-forest/10 text-forest border border-forest/20",
    ember: "bg-ember/10 text-ember border border-ember/25",
    outline: "border border-line text-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
}) {
  return (
    <Tag className={cn("rounded-[var(--radius)] border border-line bg-card", className)}>{children}</Tag>
  );
}

export function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="eyebrow">{label}</div>
      <div className={cn("display mt-2 text-3xl", accent ? "text-ember" : "text-ink")}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}
