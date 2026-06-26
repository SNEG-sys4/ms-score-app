"use client";
import { useMemo, useState } from "react";
import { useApi } from "@/components/useApi";
import { Bar, ErrorBox, MonthBars, RankBadge, Spinner } from "@/components/ui";
import { downloadPost } from "@/lib/client";
import type { ScoredProperty, Staff } from "@/lib/types";

interface DataPayload {
  staff: Staff[];
  properties: ScoredProperty[];
}

interface SimSummary {
  staffId: string;
  staffName: string;
  count: number;
  total: number;
  byMonth: number[];
}

function monthIdx(v: unknown): number {
  const m = String(v ?? "").match(/(\d{1,2})/);
  if (!m) return -1;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 12 ? n - 1 : -1;
}

function summarize(props: ScoredProperty[], staff: Staff[], assign: (p: ScoredProperty) => string): SimSummary[] {
  const map = new Map<string, SimSummary>();
  for (const s of staff) map.set(s.id, { staffId: s.id, staffName: s.name, count: 0, total: 0, byMonth: Array(12).fill(0) });
  for (const p of props) {
    const sid = assign(p);
    const sum = map.get(sid);
    if (!sum) continue;
    sum.count += 1;
    sum.total += p.score.total;
    const g = monthIdx(p.values.generalMeetingMonth), sm = monthIdx(p.values.settlementMonth);
    if (g >= 0) sum.byMonth[g] += 1;
    if (sm >= 0) sum.byMonth[sm] += 1;
  }
  for (const s of map.values()) s.total = Math.round(s.total * 10) / 10;
  return Array.from(map.values());
}

export default function SimulationPage() {
  const { data, error, loading } = useApi<DataPayload>("/api/data");
  const [moves, setMoves] = useState<Record<string, string>>({}); // propertyId -> newStaffId

  const before = useMemo(
    () => (data ? summarize(data.properties, data.staff, (p) => p.staffId) : []),
    [data]
  );
  const after = useMemo(
    () => (data ? summarize(data.properties, data.staff, (p) => moves[p.id] ?? p.staffId) : []),
    [data, moves]
  );

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const movedProps = data.properties.filter((p) => moves[p.id] && moves[p.id] !== p.staffId);
  const maxTotal = Math.max(1, ...before.map((s) => s.total), ...after.map((s) => s.total));

  function setMove(propId: string, staffId: string) {
    setMoves((m) => ({ ...m, [propId]: staffId }));
  }

  async function exportSim() {
    const payload = {
      moves: Object.entries(moves)
        .filter(([pid, sid]) => sid && sid !== data!.properties.find((p) => p.id === pid)?.staffId)
        .map(([propertyId, toStaffId]) => ({ propertyId, toStaffId })),
    };
    await downloadPost("/api/simulate/export", payload, "assignment_simulation.xlsx");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">担当割り振りシミュレーション</h1>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => setMoves({})}>リセット</button>
          <button className="btn-primary" onClick={exportSim} disabled={movedProps.length === 0}>📊 結果をExcel出力</button>
        </div>
      </div>
      <p className="text-sm text-slate-500">
        物件の担当者を仮移動して、担当者別の負荷スコア・月別集中度の変化を確認します（保存はされません）。
      </p>

      {/* 仮移動コントロール */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="th">物件名</th>
              <th className="th text-right">スコア</th>
              <th className="th">現担当</th>
              <th className="th">→ 仮移動先</th>
            </tr>
          </thead>
          <tbody>
            {data.properties.map((p) => {
              const moved = moves[p.id] && moves[p.id] !== p.staffId;
              return (
                <tr key={p.id} className={`border-b border-slate-50 ${moved ? "bg-amber-50" : ""}`}>
                  <td className="td font-medium">{p.name}</td>
                  <td className="td text-right"><span className="mr-2 tabular-nums">{p.score.total}</span><RankBadge rank={p.score.rank} /></td>
                  <td className="td text-slate-500">{p.staffName}</td>
                  <td className="td">
                    <select className="input max-w-[200px]" value={moves[p.id] ?? p.staffId} onChange={(e) => setMove(p.id, e.target.value)}>
                      {data.staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 前後比較 */}
      <h2 className="text-sm font-semibold text-slate-600">担当者別 総スコア 比較（移動前 → 移動後）</h2>
      <div className="card p-4">
        <div className="space-y-3">
          {before.map((b) => {
            const a = after.find((x) => x.staffId === b.staffId)!;
            const diff = Math.round((a.total - b.total) * 10) / 10;
            return (
              <div key={b.staffId} className="grid grid-cols-[120px_1fr_1fr_70px] items-center gap-3">
                <span className="text-sm font-medium text-slate-700">{b.staffName}</span>
                <div>
                  <div className="text-[11px] text-slate-400">前: {b.total}（{b.count}件）</div>
                  <Bar value={b.total} max={maxTotal} color="bg-slate-400" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">後: {a.total}（{a.count}件）</div>
                  <Bar value={a.total} max={maxTotal} color={diff > 0 ? "bg-red-500" : diff < 0 ? "bg-green-500" : "bg-blue-500"} />
                </div>
                <span className={`text-right text-sm font-semibold tabular-nums ${diff > 0 ? "text-red-600" : diff < 0 ? "text-green-600" : "text-slate-400"}`}>
                  {diff > 0 ? `+${diff}` : diff}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <h2 className="text-sm font-semibold text-slate-600">月別 総会・決算 集中度（移動後）</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {after.map((a) => (
          <div key={a.staffId} className="card p-4">
            <div className="mb-2 text-sm font-medium text-slate-700">{a.staffName}</div>
            <MonthBars data={a.byMonth} color="bg-violet-500" />
          </div>
        ))}
      </div>
    </div>
  );
}
