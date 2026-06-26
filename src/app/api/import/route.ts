import { getDB, mutate, newId } from "@/lib/db";
import { handle, fail } from "@/lib/api";
import { parseImport } from "@/lib/excel";
import { getActor, requireRole } from "@/lib/auth";
import { ROLE_LABELS, type Property } from "@/lib/types";

export const dynamic = "force-dynamic";

// 11.1 Excel取込（検証 / commit時に有効行を登録）
export async function POST(req: Request) {
  const actor = getActor(req);
  const url = new URL(req.url);
  const commit = url.searchParams.get("commit") === "true";

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") {
    return fail("ファイルが指定されていません", 400);
  }
  const buffer = Buffer.from(await (file as File).arrayBuffer());

  return handle(() => {
    requireRole(actor, ["admin", "front"]);
    const db = getDB();
    const result = parseImport(buffer, db);
    const errorRows = new Set(result.errors.map((e) => e.row));

    let committed = 0;
    if (commit && result.errors.length === 0) {
      mutate((d) => {
        const nowIso = new Date().toISOString();
        result.rows.forEach((r, i) => {
          if (errorRows.has(i + 1)) return;
          const prop: Property = {
            id: newId("prop"),
            staffId: r.staffId ?? "",
            values: r.values,
            createdAt: nowIso,
            updatedAt: nowIso,
            history: [{ at: nowIso, by: ROLE_LABELS[actor.role], action: "Excel取込" }],
          };
          d.properties.push(prop);
          committed++;
        });
      });
    }

    return {
      total: result.rows.length,
      validCount: result.validCount,
      errorCount: result.errors.length,
      errors: result.errors,
      committed,
      applied: commit && result.errors.length === 0,
    };
  });
}
