import { mutate } from "@/lib/db";
import { handle } from "@/lib/api";
import { getActor, requireRole } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

// 14章 全物件再計算（スコア式・マスタ変更後）
export async function POST(req: Request) {
  const actor = getActor(req);
  return handle(() => {
    requireRole(actor, ["admin"]);
    return mutate((db) => {
      const nowIso = new Date().toISOString();
      for (const p of db.properties) {
        p.history.push({ at: nowIso, by: ROLE_LABELS[actor.role], action: "再計算" });
      }
      db.settings.lastRecalcAt = nowIso;
      return { recalculated: db.properties.length, at: nowIso };
    });
  });
}
