"use client";
import React from "react";
import type { Rank } from "@/lib/schema";

const RANK_BG: Record<Rank, string> = {
  S: "bg-red-600",
  A: "bg-orange-500",
  B: "bg-yellow-500",
  C: "bg-green-600",
  D: "bg-cyan-600",
};

export function RankBadge({ rank }: { rank: Rank }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold text-white ${RANK_BG[rank]}`}>
      {rank}
    </span>
  );
}

export function FlagBadge({ on, reasons }: { on: boolean; reasons?: string[] }) {
  if (!on) return <span className="text-slate-300">—</span>;
  return (
    <span
      title={reasons?.join("\n")}
      className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600 ring-1 ring-red-200"
    >
      ⚠ 要確認
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="card p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${accent ?? "text-slate-800"}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

// 横棒（割合表示）
export function Bar({ value, max, color = "bg-blue-500", label }: { value: number; max: number; color?: string; label?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-3 flex-1 overflow-hidden rounded bg-slate-100">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {label !== undefined && <span className="w-12 text-right text-xs tabular-nums text-slate-500">{label}</span>}
    </div>
  );
}

// 月別の縦棒チャート（12ヶ月）
export function MonthBars({ data, color = "bg-blue-500" }: { data: number[]; color?: string }) {
  const max = Math.max(1, ...data);
  return (
    <div className="flex items-end gap-1" style={{ height: 96 }}>
      {data.map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[10px] tabular-nums text-slate-400">{v || ""}</span>
          <div className={`w-full rounded-t ${color}`} style={{ height: `${(v / max) * 72}px` }} />
          <span className="text-[10px] text-slate-400">{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

export function Spinner({ label = "読み込み中…" }: { label?: string }) {
  return <div className="p-8 text-center text-sm text-slate-400">{label}</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{message}</div>;
}
