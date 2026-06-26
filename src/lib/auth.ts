// ===========================================================================
// 権限制御（13章） ※デモのため認証基盤は持たず、ヘッダのロールで簡易制御
// ===========================================================================
import type { Role } from "./types";

export interface RequestActor {
  role: Role;
  staffId: string | null; // フロント担当者の自分の担当者ID
}

export function getActor(req: Request): RequestActor {
  const role = (req.headers.get("x-role") as Role) || "viewer";
  const staffId = req.headers.get("x-staff-id") || null;
  const valid: Role[] = ["admin", "front", "viewer"];
  return { role: valid.includes(role) ? role : "viewer", staffId };
}

export class AuthError extends Error {
  status = 403;
}

export function requireRole(actor: RequestActor, roles: Role[]): void {
  if (!roles.includes(actor.role)) {
    throw new AuthError(`この操作には ${roles.join("/")} 権限が必要です`);
  }
}

// フロント担当者は自分の担当物件のみ編集可
export function assertOwnProperty(actor: RequestActor, propertyStaffId: string): void {
  if (actor.role === "admin") return;
  if (actor.role === "front") {
    if (actor.staffId && actor.staffId !== propertyStaffId) {
      throw new AuthError("自分の担当物件のみ編集できます");
    }
    return;
  }
  throw new AuthError("編集権限がありません");
}
