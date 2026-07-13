"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Zap, ArrowRight } from "lucide-react";
import type { CustomerSummary } from "@/lib/data";
import type { LoanProduct } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { SignalMeter, Badge, PRODUCT_LABEL } from "@/components/ui";

const PRODUCTS: (LoanProduct | "all")[] = ["all", "personal", "home", "auto", "mortgage"];

export function ProspectTable({ rows }: { rows: CustomerSummary[] }) {
  const router = useRouter();
  const [product, setProduct] = useState<LoanProduct | "all">("all");
  const [minScore, setMinScore] = useState(0);
  const [intentOnly, setIntentOnly] = useState(false);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (product !== "all" && r.topProduct !== product) return false;
      if (r.topScore < minScore) return false;
      if (intentOnly && !r.topIntentLabel) return false;
      if (q && !`${r.name} ${r.id} ${r.city}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [rows, product, minScore, intentOnly, q]);

  return (
    <div>
      {/* controls */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-line bg-card p-0.5">
          {PRODUCTS.map((p) => (
            <button
              key={p}
              onClick={() => setProduct(p)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                product === p ? "bg-forest text-white" : "text-ink-soft hover:bg-paper",
              )}
            >
              {p === "all" ? "All products" : p}
            </button>
          ))}
        </div>

        <button
          onClick={() => setIntentOnly((v) => !v)}
          className={cn(
            "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
            intentOnly ? "border-ember bg-ember/10 text-ember" : "border-line bg-card text-ink-soft hover:bg-paper",
          )}
        >
          <Zap size={13} /> In-market only
        </button>

        <label className="flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-xs text-ink-soft">
          Min score
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="accent-forest"
          />
          <span className="tnum w-6 font-semibold text-ink">{minScore}</span>
        </label>

        <div className="relative ml-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, ID, city"
            className="w-56 rounded-lg border border-line bg-card py-2 pl-9 pr-3 text-sm outline-none focus:border-forest"
          />
        </div>
      </div>

      <div className="mb-3 text-xs text-muted">
        <span className="tnum font-semibold text-ink">{filtered.length.toLocaleString("en-IN")}</span> prospects
        {product !== "all" && ` · ${PRODUCT_LABEL[product]}`}
        {intentOnly && " · showing active intent signals"}
      </div>

      {/* table */}
      <div className="overflow-x-auto rounded-[var(--radius)] border border-line bg-card ledger-scroll">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
              <th className="py-3 pl-5 pr-2 font-medium">#</th>
              <th className="px-2 py-3 font-medium">Prospect</th>
              <th className="px-2 py-3 font-medium">Best product</th>
              <th className="px-2 py-3 font-medium">Prospect score</th>
              <th className="px-2 py-3 font-medium">Intent signal</th>
              <th className="px-2 py-3 text-right font-medium">Inferred income</th>
              <th className="px-2 py-3 text-right font-medium">Pre-approved</th>
              <th className="px-2 py-3 font-medium">Action</th>
              <th className="py-3 pr-5"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 120).map((r, i) => {
              const delta = r.inferredIncome - r.declaredIncome;
              return (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/prospect/${r.id}`)}
                  className="cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-paper"
                >
                  <td className="tnum py-3 pl-5 pr-2 text-xs text-muted">{i + 1}</td>
                  <td className="px-2 py-3">
                    <div className="font-medium text-ink">{r.name}</div>
                    <div className="tnum text-[11px] text-muted">
                      {r.id} · {r.segment} · {r.city}
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    <Badge tone="forest">{PRODUCT_LABEL[r.topProduct]}</Badge>
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-2">
                      <SignalMeter value={r.topScore} />
                      <span className="tnum text-sm font-semibold text-ink">{r.topScore}</span>
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    {r.topIntentLabel ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ember">
                        <span className="signal-dot h-1.5 w-1.5 rounded-full bg-ember" />
                        {r.topIntentLabel}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                  <td className="tnum px-2 py-3 text-right">
                    <div className="font-medium text-ink">{inr(r.inferredIncome, { compact: true })}</div>
                    {Math.abs(delta) > 3000 && (
                      <div className={cn("text-[11px]", delta > 0 ? "text-forest-bright" : "text-ember")}>
                        {delta > 0 ? "▲" : "▼"} {inr(Math.abs(delta), { compact: true })} vs declared
                      </div>
                    )}
                  </td>
                  <td className="tnum px-2 py-3 text-right font-medium text-ink">
                    {r.preApprovedAmount > 0 ? inr(r.preApprovedAmount, { compact: true }) : "—"}
                  </td>
                  <td className="px-2 py-3">
                    <span className="text-xs text-ink-soft">{r.recommendedChannel}</span>
                  </td>
                  <td className="py-3 pr-5 text-right">
                    <ArrowRight size={15} className="text-muted" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {filtered.length > 120 && (
        <p className="mt-3 text-center text-xs text-muted">
          Showing top 120 of {filtered.length.toLocaleString("en-IN")} — refine filters to narrow the queue.
        </p>
      )}
    </div>
  );
}
