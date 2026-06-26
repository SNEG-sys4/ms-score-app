"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRole } from "./RoleContext";
import { apiGet } from "@/lib/client";
import { ROLE_LABELS, type Role, type Staff } from "@/lib/types";

const LINKS = [
  { href: "/", label: "ダッシュボード" },
  { href: "/properties", label: "物件一覧" },
  { href: "/properties/new", label: "物件入力" },
  { href: "/staff", label: "担当者別集計" },
  { href: "/simulation", label: "割振りシミュレーション" },
  { href: "/import", label: "Excel取込" },
  { href: "/masters", label: "マスタ管理" },
];

export function Nav() {
  const pathname = usePathname();
  const { role, setRole, staffId, setStaffId } = useRole();
  const [staff, setStaff] = useState<Staff[]>([]);

  useEffect(() => {
    apiGet<Staff[]>("/api/staff").then(setStaff).catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-14 items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏢</span>
            <span className="text-sm font-bold text-slate-800">物件負荷スコアリング・担当割振り管理</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">表示権限</span>
            <select
              className="rounded border border-slate-300 px-2 py-1 text-xs"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              {(["admin", "front", "viewer"] as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            {role === "front" && (
              <select
                className="rounded border border-slate-300 px-2 py-1 text-xs"
                value={staffId ?? ""}
                onChange={(e) => setStaffId(e.target.value || null)}
              >
                <option value="">担当者を選択</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto pb-2">
          {LINKS.map((l) => {
            const isActive =
              l.href === "/"
                ? pathname === "/"
                : l.href === "/properties"
                ? pathname === "/properties"
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ${
                  isActive ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
