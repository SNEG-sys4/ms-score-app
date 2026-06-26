import { getDB } from "@/lib/db";
import { buildDashboard, scoreAll, summarizeByStaff } from "@/lib/compute";
import { handle } from "@/lib/api";

export const dynamic = "force-dynamic";

// アプリ全体のデータ（担当者・スコア付き物件・ダッシュボード・集計・設定）
export async function GET() {
  return handle(() => {
    const db = getDB();
    const scored = scoreAll(db);
    return {
      staff: db.staff,
      properties: scored,
      dashboard: buildDashboard(db),
      summaries: summarizeByStaff(scored, db.staff),
      settings: db.settings,
    };
  });
}
