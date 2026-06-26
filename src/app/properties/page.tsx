"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useApi } from "@/components/useApi";
import { ErrorBox, FlagBadge, RankBadge, Spinner } from "@/components/ui";
import { downloadUrl } from "@/lib/client";
import type { ScoredProperty, Staff } from "@/lib/types";
import type { Rank } from "@/lib/schema";

interface DataPayload {
  staff: Staff[];
  properties: ScoredProperty[];
}

const RANKS: Rank[] = ["S", "A", "B", "C", "D"];

export default function PropertiesPage() {
  const { data, error, loading } = useApi<DataPayload>("/api/data");
  const [q, setQ] = useState("");
  const [staffFilter, setStaffFilter] = useState("");
  const [rankFilter, setRankFilter] = useState("");
  const [flagOnly, setFlagOnly] = useState(false);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.properties.filter((p) => {
      if (q && !`${p.name}${p.staffName}${p.values.address ?? ""}`.includes(q)) return false;
      if (staffFilter && p.staffId !== staffFilter) return false;
      if (rankFilter && p.score.rank !== rankFilter) return false;
      if (flagOnly && !p.score.needsConfirmation) return false;
      return true;
    });
  }, [data, q, staffFilter, rankFilter, flagOnly]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">
          物件一覧 <span className="text-sm font-normal text-slate-400">{filtered.length} / {data.properties.length} 件</span>
        </h1>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => downloadUrl("/api/export")}>📊 Excel出力</button>
          <Link href="/properties/new" className="btn-primary">＋ 新規物件</Link>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[180px] flex-1">
          <label className="label">検索（物件名・担当者・所在地）</label>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="キーワード" />
        </div>
        <div>
          <label className="label">担当者</label>
          <select className="input" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
            <option value="">すべて</option>
            {data.staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">ランク</label>
          <select className="input" value={rankFilter} onChange={(e) => setRankFilter(e.target.value)}>
            <option value="">すべて</option>
            {RANKS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
          <input type="checkbox" checked={flagOnly} onChange={(e) => setFlagOnly(e.target.checked)} />
          要確認のみ
        </label>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="th">物件名</th>
              <th className="th">担当者</th>
              <th className="th text-right">戸数</th>
              <th className="th">総会月</th>
              <th className="th">決算月</th>
              <th className="th text-right">自動スコア</th>
              <th className="th">ランク</th>
              <th className="th">要確認</th>
              <th className="th">最終更新日</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-slate-50 hover:bg-blue-50/40">
                <td className="td font-medium">
                  <Link href={`/properties/${p.id}`} className="text-blue-600 hover:underline">{p.name || "（無名）"}</Link>
                </td>
                <td className="td">{p.staffName}</td>
                <td className="td text-right tabular-nums">{String(p.values.units ?? "")}</td>
                <td className="td">{String(p.values.generalMeetingMonth ?? "")}</td>
                <td className="td">{String(p.values.settlementMonth ?? "")}</td>
                <td className="td text-right font-semibold tabular-nums">{p.score.total}</td>
                <td className="td"><RankBadge rank={p.score.rank} /></td>
                <td className="td"><FlagBadge on={p.score.needsConfirmation} reasons={p.score.flagReasons} /></td>
                <td className="td text-slate-400">{p.updatedAt.slice(0, 10)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td className="td py-8 text-center text-slate-400" colSpan={9}>該当する物件がありません</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
