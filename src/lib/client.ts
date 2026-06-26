"use client";
// クライアントからAPIを叩くフェッチヘルパー（ロールヘッダを自動付与）
import type { Role } from "./types";

function headers(): Record<string, string> {
  const role = (typeof localStorage !== "undefined" && localStorage.getItem("role")) || "admin";
  const staffId = (typeof localStorage !== "undefined" && localStorage.getItem("staffId")) || "";
  const h: Record<string, string> = { "x-role": role as Role };
  if (staffId) h["x-staff-id"] = staffId;
  return h;
}

async function asError(res: Response): Promise<never> {
  let msg = `エラー (${res.status})`;
  try {
    const j = await res.json();
    if (j?.error) msg = j.error;
  } catch {
    /* ignore */
  }
  throw new Error(msg);
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: headers(), cache: "no-store" });
  if (!res.ok) return asError(res);
  return res.json();
}

export async function apiSend<T>(
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { ...headers(), "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) return asError(res);
  return res.json();
}

export async function apiUpload<T>(path: string, file: File): Promise<T> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(path, { method: "POST", headers: headers(), body: fd });
  if (!res.ok) return asError(res);
  return res.json();
}

export function downloadUrl(path: string) {
  // ファイルダウンロード（GET）。ロール制御不要なエクスポートはそのまま遷移。
  window.open(path, "_blank");
}

export async function downloadPost(path: string, body: unknown, filename: string) {
  const res = await fetch(path, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return asError(res);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
