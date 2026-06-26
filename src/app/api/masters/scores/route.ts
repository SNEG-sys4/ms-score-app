import { mutate } from "@/lib/db";
import { handle } from "@/lib/api";
import { getActor, requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

// スコアマスタ上書きの保存（12章 スコアマスタ管理）
export async function POST(req: Request) {
  const actor = getActor(req);
  const body = await req.json();
  return handle(() => {
    requireRole(actor, ["admin"]);
    const overrides = (body.overrides ?? {}) as Record<string, Record<string, number>>;
    // 数値以外を除去
    const clean: Record<string, Record<string, number>> = {};
    for (const [k, m] of Object.entries(overrides)) {
      for (const [v, s] of Object.entries(m)) {
        const n = Number(s);
        if (!isNaN(n)) {
          (clean[k] ||= {})[v] = n;
        }
      }
    }
    return mutate((db) => {
      db.settings.scoreOverrides = clean;
      return db.settings;
    });
  });
}
