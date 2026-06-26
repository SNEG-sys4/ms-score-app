import { getDB, mutate, newId } from "@/lib/db";
import { handle } from "@/lib/api";
import { getActor, requireRole } from "@/lib/auth";
import type { Staff } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => getDB().staff);
}

export async function POST(req: Request) {
  const actor = getActor(req);
  const body = await req.json();
  return handle(() => {
    requireRole(actor, ["admin"]);
    const staff: Staff = {
      id: newId("stf"),
      name: String(body.name ?? "").trim(),
      department: String(body.department ?? "").trim(),
      areas: String(body.areas ?? "").trim(),
    };
    if (!staff.name) throw new Error("担当者名は必須です");
    return mutate((db) => {
      db.staff.push(staff);
      return staff;
    });
  });
}
