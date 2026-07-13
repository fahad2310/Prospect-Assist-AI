"use client";

import { useMemo, useState } from "react";
import { Download, TrendingUp, Users, IndianRupee, Sparkles } from "lucide-react";
import type { CustomerSummary } from "@/lib/data";
import type { LoanProduct } from "@/lib/types";
import { cn, inr, pct } from "@/lib/utils";
import { Card, Badge, PRODUCT_LABEL, SignalMeter } from "@/components/ui";

const PRODUCTS: (LoanProduct | "all")[] = ["all", "personal", "home", "auto", "mortgage"];

export function CampaignSimulator({ rows, baseConversion }: { rows: CustomerSummary[]; baseConversion: number }) {
  const [product, setProduct] = useState<LoanProduct | "all">("all");
  const [budget, setBudget] = useState(200);

  const pool = useMemo(
    () => (product === "all" ? rows : rows.filter((r) => r.topProduct === product)),
    [rows, product],
  );
  const maxBudget = Math.min(1000, pool.length);
  const n = Math.min(budget, pool.length);
  const selected = useMemo(() => pool.slice(0, n), [pool, n]);

  const m = useMemo(() => {
    const expConv = selected.reduce((a, r) => a + r.pConvert, 0);
    const pipeline = selected.reduce((a, r) => a + r.pConvert * r.preApprovedAmount, 0);
    const convRate = n ? expConv / n : 0;
    const blanketConv = n * baseConversion;
    return {
      expConv, pipeline, convRate, blanketConv,
      incremental: expConv - blanketConv,
      lift: baseConversion ? convRate / baseConversion : 0,
    };
  }, [selected, n, baseConversion]);

  function downloadCsv() {
    const head = ["rank", "customer_id", "name", "city", "segment", "product", "prospect_score", "expected_conversion_pct", "pre_approved_inr", "channel"];
    const lines = selected.map((r, i) =>
      [i + 1, r.id, `"${r.name}"`, r.city, r.segment, PRODUCT_LABEL[r.topProduct], r.topScore, (r.pConvert * 100).toFixed(1), r.preApprovedAmount, r.recommendedChannel].join(","),
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prospectiq-call-list-${product}-top${n}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxBar = Math.max(m.expConv, m.blanketConv, 1);

  return (
    <div>
      {/* controls */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-line bg-card p-0.5">
          {PRODUCTS.map((p) => (
            <button
              key={p}
              onClick={() => setProduct(p)}
              className={cn("rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                product === p ? "bg-forest text-white" : "text-ink-soft hover:bg-paper")}
            >
              {p === "all" ? "All products" : p}
            </button>
          ))}
        </div>
        <label className="flex flex-1 items-center gap-3 rounded-lg border border-line bg-card px-4 py-2 text-sm text-ink-soft">
          <Users size={15} className="text-forest" />
          Contact budget
          <input
            type="range" min={25} max={maxBudget} step={25} value={Math.min(budget, maxBudget)}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="flex-1 accent-forest"
          />
          <span className="tnum w-24 text-right font-semibold text-ink">{n.toLocaleString("en-IN")} customers</span>
        </label>
      </div>

      {/* headline */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-5">
          <div className="eyebrow">Expected conversions</div>
          <div className="display mt-2 text-3xl text-forest">{Math.round(m.expConv).toLocaleString("en-IN")}</div>
          <div className="mt-1 text-xs text-muted">at {pct(m.convRate, 0)} conversion rate</div>
        </Card>
        <Card className="p-5">
          <div className="eyebrow">Expected disbursal</div>
          <div className="display mt-2 text-3xl text-ink">{inr(m.pipeline, { compact: true })}</div>
          <div className="mt-1 text-xs text-muted">weighted by conversion likelihood</div>
        </Card>
        <Card className="border-ember/40 p-5">
          <div className="eyebrow">Vs blanketing the same {n}</div>
          <div className="display mt-2 text-3xl text-ember">+{Math.round(m.incremental).toLocaleString("en-IN")}</div>
          <div className="mt-1 text-xs text-muted">extra conversions ProspectIQ captures</div>
        </Card>
        <Card className="p-5">
          <div className="eyebrow">Conversion lift</div>
          <div className="display mt-2 text-3xl text-ink">{m.lift.toFixed(1)}×</div>
          <div className="mt-1 text-xs text-muted">vs {pct(baseConversion, 0)} blanket base</div>
        </Card>
      </div>

      {/* comparison + call list */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-5">
          <div className="mb-1 flex items-center gap-2">
            <TrendingUp size={16} className="text-forest" />
            <h3 className="font-semibold text-ink">ProspectIQ vs blanket campaign</h3>
          </div>
          <p className="mb-4 text-xs text-muted">Contacting {n.toLocaleString("en-IN")} customers, both ways.</p>
          {[
            { label: "ProspectIQ — top-ranked", val: m.expConv, tone: "bg-forest", text: "text-forest" },
            { label: "Blanket — same count, untargeted", val: m.blanketConv, tone: "bg-cold", text: "text-muted" },
          ].map((b) => (
            <div key={b.label} className="mb-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-ink-soft">{b.label}</span>
                <span className={cn("tnum font-semibold", b.text)}>{Math.round(b.val).toLocaleString("en-IN")} conversions</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-line">
                <div className={cn("h-full rounded-full", b.tone)} style={{ width: `${(b.val / maxBar) * 100}%` }} />
              </div>
            </div>
          ))}
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-forest/5 p-3 text-xs text-ink-soft">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-forest" />
            <span>
              Same effort, <b className="text-forest">{Math.round(m.incremental).toLocaleString("en-IN")} more conversions</b> and{" "}
              <b>{inr(m.pipeline, { compact: true })}</b> in likely disbursals — just by choosing <i>who</i> to call.
            </span>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h3 className="font-semibold text-ink">Your call list</h3>
              <p className="text-xs text-muted">Top {n.toLocaleString("en-IN")} — hand to the RM / tele-calling team.</p>
            </div>
            <button
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-2 text-xs font-medium text-white hover:bg-forest-bright"
            >
              <Download size={14} /> Download CSV
            </button>
          </div>
          <div className="ledger-scroll max-h-[320px] overflow-y-auto">
            <table className="w-full text-sm">
              <tbody>
                {selected.slice(0, 40).map((r, i) => (
                  <tr key={r.id} className="border-b border-line/60 last:border-0">
                    <td className="tnum py-2 pl-5 pr-2 text-xs text-muted">{i + 1}</td>
                    <td className="py-2 pr-2">
                      <div className="font-medium text-ink">{r.name}</div>
                      <div className="tnum text-[11px] text-muted">{r.id} · {r.city}</div>
                    </td>
                    <td className="py-2 pr-2"><Badge tone="forest">{PRODUCT_LABEL[r.topProduct]}</Badge></td>
                    <td className="py-2 pr-2"><SignalMeter value={r.topScore} /></td>
                    <td className="tnum py-2 pr-2 text-right text-xs font-medium text-forest">{pct(r.pConvert, 0)}</td>
                    <td className="tnum py-2 pr-5 text-right text-xs text-ink-soft">{r.preApprovedAmount > 0 ? inr(r.preApprovedAmount, { compact: true }) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
