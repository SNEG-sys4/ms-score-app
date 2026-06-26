import { getDB, mutate, newId } from "@/lib/db";
import { scoreProperty } from "@/lib/compute";
import { handle } from "@/lib/api";
import { assertOwnProperty, getActor, requireRole } from "@/lib/auth";
import { ROLE_LABELS, type Property } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(() => {
    const db = getDB();
    return db.properties.map((p) => scoreProperty(p, db.staff, db.settings.scoreOverrides));
  });
}

export async function POST(req: Request) {
  const actor = getActor(req);
  const body = await req.json();
  return handle(() => {
    requireRole(actor, ["admin", "front"]);
    const values = (body.values ?? {}) as Record<string, string | number>;
    const staffId = String(values.staffId ?? body.staffId ?? "");
    assertOwnProperty(actor, staffId);
    const nowIso = new Date().toISOString();
    const prop: Property = {
      id: newId("prop"),
      staffId,
      values,
      createdAt: nowIso,
      updatedAt: nowIso,
      history: [{ at: nowIso, by: ROLE_LABELS[actor.role], action: "新規登録" }],
    };
    return mutate((db) => {
      db.properties.push(prop);
      return scoreProperty(prop, db.staff, db.settings.scoreOverrides);
    });
  });
}
