// ===========================================================================
// 集計ロジック（ダッシュボード・担当者別集計・月別集中度）
// ===========================================================================
import { computeScore } from "./scoring";
import type { DBShape, Property, ScoredProperty, Staff } from "./types";
import { CATEGORY_ORDER, type Rank } from "./schema";

export function staffName(staff: Staff[], id: string): string {
  return staff.find((s) => s.id === id)?.name ?? "（未割当）";
}

export function scoreProperty(
  p: Property,
  staff: Staff[],
  overrides?: DBShape["settings"]["scoreOverrides"]
): ScoredProperty {
  return {
    ...p,
    name: String(p.values.name ?? ""),
    staffName: staffName(staff, p.staffId),
    score: computeScore(p, overrides),
  };
}

export function scoreAll(db: DBShape): ScoredProperty[] {
  return db.properties.map((p) => scoreProperty(p, db.staff, db.settings.scoreOverrides));
}

export interface StaffSummary {
  staffId: string;
  staffName: string;
  department: string;
  propertyCount: number; // 担当物件数
  totalUnits: number; // 担当戸数
  totalScore: number; // 総負荷スコア
  avgScore: number; // 平均負荷スコア
  rankS: number;
  rankA: number;
  needsConfirmation: number; // 要確認物件数
  monthlyPeak: number; // 月別繁忙集中度（最大の総会+決算件数）
  byMonth: number[]; // 12ヶ月 総会+決算 集中度
}

export function summarizeByStaff(scored: ScoredProperty[], staff: Staff[]): StaffSummary[] {
  const map = new Map<string, StaffSummary>();
  for (const s of staff) {
    map.set(s.id, {
      staffId: s.id,
      staffName: s.name,
      department: s.department,
      propertyCount: 0,
      totalUnits: 0,
      totalScore: 0,
      avgScore: 0,
      rankS: 0,
      rankA: 0,
      needsConfirmation: 0,
      monthlyPeak: 0,
      byMonth: Array(12).fill(0),
    });
  }
  for (const p of scored) {
    const sum = map.get(p.staffId);
    if (!sum) continue;
    sum.propertyCount += 1;
    sum.totalUnits += Number(p.values.units ?? 0);
    sum.totalScore += p.score.total;
    if (p.score.rank === "S") sum.rankS += 1;
    if (p.score.rank === "A") sum.rankA += 1;
    if (p.score.needsConfirmation) sum.needsConfirmation += 1;
    const gm = monthIndex(p.values.generalMeetingMonth);
    const sm = monthIndex(p.values.settlementMonth);
    if (gm >= 0) sum.byMonth[gm] += 1;
    if (sm >= 0) sum.byMonth[sm] += 1;
  }
  for (const sum of map.values()) {
    sum.totalScore = Math.round(sum.totalScore * 10) / 10;
    sum.avgScore = sum.propertyCount ? Math.round((sum.totalScore / sum.propertyCount) * 10) / 10 : 0;
    sum.monthlyPeak = Math.max(0, ...sum.byMonth);
  }
  return Array.from(map.values()).sort((a, b) => b.totalScore - a.totalScore);
}

export function monthIndex(v: unknown): number {
  if (v === undefined || v === null || v === "") return -1;
  const m = String(v).match(/(\d{1,2})/);
  if (!m) return -1;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 12 ? n - 1 : -1;
}

export interface DashboardData {
  totalProperties: number;
  rankCounts: Record<Rank, number>;
  needsConfirmation: number;
  staffSummaries: StaffSummary[];
  generalMeetingByMonth: number[]; // 12
  settlementByMonth: number[]; // 12
  boardMeetingByMonth: number[]; // 12 (理事会月＝総会月近辺の概算: 集計は総会月基準)
  categoryAverages: Record<string, number>;
}

export function buildDashboard(db: DBShape): DashboardData {
  const scored = scoreAll(db);
  const rankCounts: Record<Rank, number> = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  const gm = Array(12).fill(0);
  const sm = Array(12).fill(0);
  const catSum: Record<string, number> = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0]));
  let needs = 0;
  for (const p of scored) {
    rankCounts[p.score.rank] += 1;
    if (p.score.needsConfirmation) needs += 1;
    const g = monthIndex(p.values.generalMeetingMonth);
    const s = monthIndex(p.values.settlementMonth);
    if (g >= 0) gm[g] += 1;
    if (s >= 0) sm[s] += 1;
    for (const c of CATEGORY_ORDER) catSum[c] += p.score.categories[c];
  }
  const n = scored.length || 1;
  const categoryAverages: Record<string, number> = {};
  for (const c of CATEGORY_ORDER) categoryAverages[c] = Math.round((catSum[c] / n) * 10) / 10;

  return {
    totalProperties: scored.length,
    rankCounts,
    needsConfirmation: needs,
    staffSummaries: summarizeByStaff(scored, db.staff),
    generalMeetingByMonth: gm,
    settlementByMonth: sm,
    boardMeetingByMonth: gm.map((v, i) => v + sm[i]),
    categoryAverages,
  };
}
