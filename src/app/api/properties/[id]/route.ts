import { getDB, mutate } from "@/lib/db";
import { scoreProperty } from "@/lib/compute";
import { handle, fail } from "@/lib/api";
import { assertOwnProperty, getActor, requireRole } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(() => {
    const db = getDB();
    const p = db.properties.find((x) => x.id === id);
    if (!p) throw new Error("物件が見つかりません");
    return scoreProperty(p, db.staff, db.settings.scoreOverrides);
  });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = getActor(req);
  const body = await req.json();
  return handle(() => {
    requireRole(actor, ["admin", "front"]);
    return mutate((db) => {
      const p = db.properties.find((x) => x.id === id);
      if (!p) throw new Error("物件が見つかりません");
      assertOwnProperty(actor, p.staffId);
      const newValues = (body.values ?? {}) as Record<string, string | number>;
      const newStaffId = String(newValues.staffId ?? p.staffId);
      // 担当変更も自分の範囲内かチェック（フロント）
      if (newStaffId !== p.staffId) assertOwnProperty(actor, p.staffId);
      const nowIso = new Date().toISOString();
      const note = newStaffId !== p.staffId ? `担当者変更` : undefined;
      p.values = newValues;
      p.staffId = newStaffId;
      p.updatedAt = nowIso;
      p.history.push({ at: nowIso, by: ROLE_LABELS[actor.role], action: "更新", note });
      return scoreProperty(p, db.staff, db.settings.scoreOverrides);
    });
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = getActor(req);
  return handle(() => {
    requireRole(actor, ["admin"]);
    return mutate((db) => {
      const idx = db.properties.findIndex((x) => x.id === id);
      if (idx < 0) throw new Error("物件が見つかりません");
      db.properties.splice(idx, 1);
      return { deleted: id };
    });
  });
}
