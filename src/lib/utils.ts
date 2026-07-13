import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const inr = (n: number, opts: { compact?: boolean } = {}) => {
  if (opts.compact) {
    if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
    if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
    if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(0)}k`;
  }
  return "₹" + Math.round(n).toLocaleString("en-IN");
};

export const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

export const scoreBand = (s: number): { label: string; tone: "hot" | "warm" | "cool" | "cold" } => {
  if (s >= 75) return { label: "Hot", tone: "hot" };
  if (s >= 55) return { label: "Warm", tone: "warm" };
  if (s >= 40) return { label: "Cool", tone: "cool" };
  return { label: "Cold", tone: "cold" };
};

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
