"use client";

import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  BarChart, Bar, Cell, PieChart, Pie, Legend,
} from "recharts";
import type { Benchmark, LoanProduct } from "@/lib/types";
import { PRODUCT_LABEL } from "@/components/ui";

const FOREST = "#02684f";
const EMBER = "#ff4d01";
const GRID = "#e2e7e3";
const MUTED = "#7b8a83";
const COOL = "#d9a441";

const axisProps = { stroke: MUTED, fontSize: 11, tickLine: false, axisLine: { stroke: GRID } };
const tooltipStyle = {
  contentStyle: { borderRadius: 10, border: `1px solid ${GRID}`, fontSize: 12, fontFamily: "var(--font-mono)" },
};

// THE money chart: ranked cumulative conversion vs blanket base
export function LiftCurveChart({ benchmark }: { benchmark: Benchmark }) {
  const base = benchmark.baseConversion * 100;
  const data = benchmark.liftCurve.map((p) => ({
    contacted: p.contactedPct,
    ProspectIQ: Number((p.cumConversion * 100).toFixed(1)),
    Blanket: Number(base.toFixed(1)),
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="contacted" {...axisProps} unit="%" label={{ value: "% of base contacted (ranked high→low)", position: "insideBottom", offset: -2, fontSize: 10, fill: MUTED }} />
        <YAxis {...axisProps} unit="%" width={44} />
        <Tooltip {...tooltipStyle} formatter={(v) => `${v}%`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="ProspectIQ" stroke={FOREST} strokeWidth={2.5} dot={{ r: 2.5 }} />
        <Line type="monotone" dataKey="Blanket" stroke={MUTED} strokeWidth={1.5} strokeDasharray="5 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// Conversion within each decile — concentration story
export function DecileBars({ benchmark }: { benchmark: Benchmark }) {
  const data = benchmark.liftCurve.map((p) => ({
    decile: `D${p.decile}`,
    conversion: Number((p.decileConversion * 100).toFixed(1)),
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="decile" {...axisProps} />
        <YAxis {...axisProps} unit="%" width={44} />
        <Tooltip {...tooltipStyle} formatter={(v) => `${v}%`} cursor={{ fill: "rgba(2,104,79,0.05)" }} />
        <ReferenceLine y={30} stroke={EMBER} strokeDasharray="4 4" label={{ value: "30% target", fontSize: 10, fill: EMBER, position: "right" }} />
        <Bar dataKey="conversion" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={i === 0 ? FOREST : i < 3 ? "#3f8b70" : "#a9bdb4"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProductMixChart({ benchmark }: { benchmark: Benchmark }) {
  const colors = [FOREST, EMBER, COOL, "#3f8b70"];
  const data = benchmark.productMix.map((p) => ({
    name: PRODUCT_LABEL[p.product as LoanProduct],
    value: p.count,
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function FoirBars({ benchmark }: { benchmark: Benchmark }) {
  const data = benchmark.foirBuckets.map((b) => ({ bucket: b.bucket, count: b.count }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="bucket" {...axisProps} fontSize={10} />
        <YAxis {...axisProps} width={44} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "rgba(2,104,79,0.05)" }} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={i === data.length - 1 ? EMBER : FOREST} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
