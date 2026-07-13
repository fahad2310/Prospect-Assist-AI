"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Users, LineChart, Radar, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Prospect Queue", icon: Users },
  { href: "/campaign", label: "Campaign ROI", icon: Target },
  { href: "/analytics", label: "Performance", icon: LineChart },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-screen">
      {/* dark rail */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink px-4 py-6 text-white/90 md:flex">
        <Link href="/" className="mb-8 flex items-center gap-2 px-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest">
            <Radar size={17} className="text-white" />
          </span>
          <span className="display text-lg font-semibold text-white">ProspectIQ</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => {
            const active = path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-forest text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                )}
              >
                <n.icon size={17} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="eyebrow !text-white/40">Track 02</div>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            Prospect Assist AI · IDBI Innovate 2026. Synthetic data — no real customers.
          </p>
        </div>
      </aside>

      {/* mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/80 px-5 py-3 backdrop-blur md:hidden">
          <Link href="/" className="flex items-center gap-2">
            <LayoutGrid size={18} className="text-forest" />
            <span className="display font-semibold">ProspectIQ</span>
          </Link>
          <nav className="ml-auto flex gap-3 text-sm">
            <Link href="/dashboard" className="text-ink-soft">Queue</Link>
            <Link href="/campaign" className="text-ink-soft">Campaign</Link>
            <Link href="/analytics" className="text-ink-soft">Performance</Link>
          </nav>
        </header>
        <main className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
