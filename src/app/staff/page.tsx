"use client";
import { useApi } from "@/components/useApi";
import { Bar, ErrorBox, MonthBars, Spinner } from "@/components/ui";
import { downloadUrl } from "@/lib/client";
import type { StaffSummary } from "@/lib/compute";
import type { Staff } from "@/lib/types";

interface DataPayload {
  staff: Staff[];
  summaries: StaffSummary[];
}

export default function StaffPage() {
  const { data, error, loading } = useApi<DataPayload>("/api/data");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const maxScore = Math.max(1, ...data.summaries.map((s) => s.totalScore));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">担当者別集計</h1>
        <button className="btn-ghost" onClick={() => downloadUrl("/api/export")}>📊 Excel出力</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="th">担当者</th>
              <th className="th">所属</th>
              <th className="th text-right">担当物件数</th>
              <th className="th text-right">担当戸数</th>
              <th className="th text-right">総負荷スコア</th>
              <th className="th text-right">平均負荷</th>
              <th className="th text-right">Sランク</th>
              <th className="th text-right">Aランク</th>
              <th className="th text-right">要確認</th>
            </tr>
          </thead>
          <tbody>
            {data.summaries.map((s) => (
              <tr key={s.staffId} className="border-b border-slate-50">
                <td className="td font-medium">{s.staffName}</td>
                <td className="td text-slate-500">{s.department}</td>
                <td className="td text-right tabular-nums">{s.propertyCount}</td>
                <td className="td text-right tabular-nums">{s.totalUnits}</td>
                <td className="td text-right">
                  <div className="flex items-center justify-end gap-2">
                    <span className="w-12 text-right font-semibold tabular-nums">{s.totalScore}</span>
                    <div className="w-28"><Bar value={s.totalScore} max={maxScore} color="bg-blue-500" /></div>
                  </div>
                </td>
                <td className="td text-right tabular-nums">{s.avgScore}</td>
                <td className="td text-right tabular-nums text-red-600">{s.rankS}</td>
                <td className="td text-right tabular-nums text-orange-500">{s.rankA}</td>
                <td className="td text-right tabular-nums text-red-600">{s.needsConfirmation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="pt-2 text-sm font-semibold text-slate-600">月別繁忙集中度（総会＋決算 件数）</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {data.summaries.map((s) => (
          <div key={s.staffId} className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{s.staffName}</span>
              <span className="text-xs text-slate-400">ピーク {s.monthlyPeak} 件/月</span>
            </div>
            <MonthBars data={s.byMonth} color="bg-violet-500" />
          </div>
        ))}
      </div>
    </div>
  );
}
