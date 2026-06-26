"use client";
import Link from "next/link";
import { useApi } from "@/components/useApi";
import { Bar, MonthBars, RankBadge, Section, Spinner, StatCard, ErrorBox } from "@/components/ui";
import { downloadUrl } from "@/lib/client";
import type { DashboardData, StaffSummary } from "@/lib/compute";
import type { ScoredProperty, Settings, Staff } from "@/lib/types";
import type { Rank } from "@/lib/schema";

interface DataPayload {
  staff: Staff[];
  properties: ScoredProperty[];
  dashboard: DashboardData;
  summaries: StaffSummary[];
  settings: Settings;
}

const RANKS: Rank[] = ["S", "A", "B", "C", "D"];

export default function DashboardPage() {
  const { data, error, loading } = useApi<DataPayload>("/api/data");

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const { dashboard: d, summaries } = data;
  const maxStaffScore = Math.max(1, ...summaries.map((s) => s.totalScore));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">ダッシュボード</h1>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => downloadUrl("/api/export")}>
            📊 Excel出力
          </button>
          <Link href="/properties/new" className="btn-primary">
            ＋ 物件入力
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="総物件数" value={d.totalProperties} sub="管理物件" />
        <StatCard label="Sランク物件" value={d.rankCounts.S} accent="text-red-600" sub="非常に重い" />
        <StatCard label="Aランク物件" value={d.rankCounts.A} accent="text-orange-500" sub="重い" />
        <StatCard label="要確認物件" value={d.needsConfirmation} accent="text-red-600" sub="フラグ付き" />
      </div>

      <Section title="負荷ランク分布">
        <div className="space-y-2">
          {RANKS.map((r) => (
            <div key={r} className="flex items-center gap-3">
              <div className="w-6">
                <RankBadge rank={r} />
              </div>
              <div className="flex-1">
                <Bar
                  value={d.rankCounts[r]}
                  max={Math.max(1, d.totalProperties)}
                  color={
                    { S: "bg-red-600", A: "bg-orange-500", B: "bg-yellow-500", C: "bg-green-600", D: "bg-cyan-600" }[r]
                  }
                  label={`${d.rankCounts[r]}件`}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="担当者別 物件数・総スコア">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="th">担当者</th>
                <th className="th text-right">物件数</th>
                <th className="th text-right">総スコア</th>
                <th className="th text-right">平均</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.staffId} className="border-b border-slate-50">
                  <td className="td font-medium">{s.staffName}</td>
                  <td className="td text-right tabular-nums">{s.propertyCount}</td>
                  <td className="td text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="w-12 text-right tabular-nums">{s.totalScore}</span>
                      <div className="w-24">
                        <Bar value={s.totalScore} max={maxStaffScore} color="bg-blue-500" />
                      </div>
                    </div>
                  </td>
                  <td className="td text-right tabular-nums">{s.avgScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="負荷カテゴリ別 平均スコア">
          <div className="space-y-2">
            {Object.entries(d.categoryAverages).map(([k, v]) => (
              <CategoryRow key={k} cat={k} value={v} />
            ))}
          </div>
        </Section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="月別 総会件数">
          <MonthBars data={d.generalMeetingByMonth} color="bg-blue-500" />
        </Section>
        <Section title="月別 決算件数">
          <MonthBars data={d.settlementByMonth} color="bg-emerald-500" />
        </Section>
      </div>
    </div>
  );
}

const CAT_LABEL: Record<string, { label: string; max: number }> = {
  basic: { label: "基本規模", max: 20 },
  event: { label: "業務イベント", max: 20 },
  case: { label: "案件", max: 20 },
  risk: { label: "リスク", max: 25 },
  travel: { label: "移動", max: 10 },
  operation: { label: "運営難易度", max: 5 },
};

function CategoryRow({ cat, value }: { cat: string; value: number }) {
  const info = CAT_LABEL[cat] ?? { label: cat, max: 25 };
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-xs text-slate-500">{info.label}</span>
      <div className="flex-1">
        <Bar value={value} max={info.max} color="bg-indigo-500" label={`${value}/${info.max}`} />
      </div>
    </div>
  );
}
