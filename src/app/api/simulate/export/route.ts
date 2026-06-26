import { getDB } from "@/lib/db";
import { scoreAll, summarizeByStaff } from "@/lib/compute";
import { buildSimulationExport } from "@/lib/excel";
import { fail } from "@/lib/api";

export const dynamic = "force-dynamic";

// 10.5 シミュレーション結果のExcel出力
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const moves = (body?.moves ?? []) as { propertyId: string; toStaffId: string }[];
  const db = getDB();

  const beforeScored = scoreAll(db);
  const before = summarizeByStaff(beforeScored, db.staff);

  // 仮移動を適用したクローンで再集計
  const moveMap = new Map(moves.map((m) => [m.propertyId, m.toStaffId]));
  const movedDb = {
    ...db,
    properties: db.properties.map((p) =>
      moveMap.has(p.id) ? { ...p, staffId: moveMap.get(p.id)! } : p
    ),
  };
  const afterScored = scoreAll(movedDb);
  const after = summarizeByStaff(afterScored, movedDb.staff);

  const buf = buildSimulationExport(before, after);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="assignment_simulation.xlsx"`,
    },
  });
}
