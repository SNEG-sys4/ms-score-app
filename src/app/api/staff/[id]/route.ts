import { mutate } from "@/lib/db";
import { handle } from "@/lib/api";
import { getActor, requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = getActor(req);
  const body = await req.json();
  return handle(() => {
    requireRole(actor, ["admin"]);
    return mutate((db) => {
      const s = db.staff.find((x) => x.id === id);
      if (!s) throw new Error("担当者が見つかりません");
      if (body.name !== undefined) s.name = String(body.name).trim();
      if (body.department !== undefined) s.department = String(body.department).trim();
      if (body.areas !== undefined) s.areas = String(body.areas).trim();
      return s;
    });
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = getActor(req);
  return handle(() => {
    requireRole(actor, ["admin"]);
    return mutate((db) => {
      if (db.properties.some((p) => p.staffId === id)) {
        throw new Error("担当物件が存在するため削除できません。先に担当を変更してください。");
      }
      const idx = db.staff.findIndex((x) => x.id === id);
      if (idx < 0) throw new Error("担当者が見つかりません");
      db.staff.splice(idx, 1);
      return { deleted: id };
    });
  });
}
