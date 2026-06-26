import { resetDB } from "@/lib/db";
import { handle } from "@/lib/api";
import { getActor, requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

// サンプルデータへリセット（管理者・デモ用）
export async function POST(req: Request) {
  const actor = getActor(req);
  return handle(() => {
    requireRole(actor, ["admin"]);
    resetDB();
    return { reset: true };
  });
}
