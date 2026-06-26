"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/components/useApi";
import { apiSend } from "@/lib/client";
import { ErrorBox, Spinner } from "@/components/ui";
import { useRole } from "@/components/RoleContext";
import { FIELD_GROUPS, RANK_TABLE, UNITS_BANDS, AGE_BANDS } from "@/lib/schema";
import type { Settings, Staff } from "@/lib/types";

interface DataPayload {
  staff: Staff[];
  settings: Settings;
}

type Tab = "staff" | "score" | "rank" | "system";

export default function MastersPage() {
  const { isAdmin } = useRole();
  const { data, error, loading, reload } = useApi<DataPayload>("/api/data");
  const [tab, setTab] = useState<Tab>("staff");

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">マスタ管理</h1>
      {!isAdmin && <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-700 ring-1 ring-amber-200">マスタの編集には管理者権限が必要です。</div>}

      <div className="flex gap-1 border-b border-slate-200">
        {([
          ["staff", "担当者マスタ"],
          ["score", "選択肢・スコアマスタ"],
          ["rank", "ランク判定マスタ"],
          ["system", "システム"],
        ] as [Tab, string][]).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium ${tab === t ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "staff" && <StaffMaster staff={data.staff} canEdit={isAdmin} onChange={reload} />}
      {tab === "score" && <ScoreMaster settings={data.settings} canEdit={isAdmin} onChange={reload} />}
      {tab === "rank" && <RankMaster />}
      {tab === "system" && <SystemTab settings={data.settings} canEdit={isAdmin} onChange={reload} />}
    </div>
  );
}

// ---------------- 担当者マスタ ----------------
function StaffMaster({ staff, canEdit, onChange }: { staff: Staff[]; canEdit: boolean; onChange: () => void }) {
  const [rows, setRows] = useState(staff);
  const [adding, setAdding] = useState({ name: "", department: "", areas: "" });
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setRows(staff), [staff]);

  async function save(s: Staff) {
    try {
      await apiSend(`/api/staff/${s.id}`, "PUT", s);
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "保存失敗");
    }
  }
  async function add() {
    if (!adding.name.trim()) return;
    try {
      await apiSend(`/api/staff`, "POST", adding);
      setAdding({ name: "", department: "", areas: "" });
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "追加失敗");
    }
  }
  async function remove(id: string) {
    if (!confirm("削除しますか？")) return;
    try {
      await apiSend(`/api/staff/${id}`, "DELETE");
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "削除失敗");
    }
  }

  return (
    <div className="space-y-3">
      {err && <ErrorBox message={err} />}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="th">担当者名</th>
              <th className="th">所属</th>
              <th className="th">担当可能エリア</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.id} className="border-b border-slate-50">
                <td className="td"><input className="input" value={s.name} disabled={!canEdit} onChange={(e) => setRows((r) => r.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></td>
                <td className="td"><input className="input" value={s.department} disabled={!canEdit} onChange={(e) => setRows((r) => r.map((x, j) => (j === i ? { ...x, department: e.target.value } : x)))} /></td>
                <td className="td"><input className="input" value={s.areas} disabled={!canEdit} onChange={(e) => setRows((r) => r.map((x, j) => (j === i ? { ...x, areas: e.target.value } : x)))} /></td>
                <td className="td">
                  {canEdit && (
                    <div className="flex gap-1">
                      <button className="btn-ghost px-2 py-1 text-xs" onClick={() => save(s)}>保存</button>
                      <button className="btn-danger px-2 py-1 text-xs" onClick={() => remove(s.id)}>削除</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {canEdit && (
              <tr className="bg-slate-50/50">
                <td className="td"><input className="input" placeholder="新規担当者名" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} /></td>
                <td className="td"><input className="input" placeholder="所属" value={adding.department} onChange={(e) => setAdding({ ...adding, department: e.target.value })} /></td>
                <td className="td"><input className="input" placeholder="担当可能エリア" value={adding.areas} onChange={(e) => setAdding({ ...adding, areas: e.target.value })} /></td>
                <td className="td"><button className="btn-primary px-3 py-1 text-xs" onClick={add}>追加</button></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- スコアマスタ ----------------
function ScoreMaster({ settings, canEdit, onChange }: { settings: Settings; canEdit: boolean; onChange: () => void }) {
  // overrides[fieldKey][value] = score（未設定はschema既定）
  const [overrides, setOverrides] = useState<Record<string, Record<string, number>>>(settings.scoreOverrides ?? {});
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function effective(fieldKey: string, value: string, def: number): number {
    const ov = overrides[fieldKey]?.[value];
    return typeof ov === "number" ? ov : def;
  }
  function setScore(fieldKey: string, value: string, n: number) {
    setOverrides((o) => ({ ...o, [fieldKey]: { ...(o[fieldKey] ?? {}), [value]: n } }));
  }

  async function save() {
    setErr(null);
    try {
      await apiSend(`/api/masters/scores`, "POST", { overrides });
      await apiSend(`/api/recalc`, "POST");
      setMsg("保存し、全物件を再計算しました。");
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "保存失敗");
    }
  }

  const scoredGroups = FIELD_GROUPS.map((g) => ({
    ...g,
    fields: g.fields.filter((f) => f.options && f.category),
  })).filter((g) => g.fields.length > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">選択肢ごとの配点を調整できます。保存すると全物件が再計算されます。</p>
        {canEdit && <button className="btn-primary" onClick={save}>保存して再計算</button>}
      </div>
      {msg && <div className="rounded-md bg-green-50 p-2 text-sm text-green-700 ring-1 ring-green-200">{msg}</div>}
      {err && <ErrorBox message={err} />}
      <div className="grid gap-4 md:grid-cols-2">
        {scoredGroups.map((g) => (
          <div key={g.section} className="card p-4">
            <h3 className="mb-2 text-xs font-semibold text-slate-600">{g.section}</h3>
            {g.fields.map((f) => (
              <div key={f.key} className="mb-3">
                <div className="mb-1 text-sm font-medium text-slate-700">{f.label}</div>
                <div className="space-y-1">
                  {f.options!.map((o) => (
                    <div key={o.value} className="flex items-center gap-2">
                      <span className="flex-1 text-sm text-slate-600">{o.value}</span>
                      <input
                        type="number"
                        step="0.5"
                        className="input w-20 py-1"
                        disabled={!canEdit}
                        value={effective(f.key, o.value, o.score ?? 0)}
                        onChange={(e) => setScore(f.key, o.value, Number(e.target.value))}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="card p-4 text-xs text-slate-500">
        <div className="font-semibold text-slate-600">数値項目の帯域スコア（基本規模）</div>
        <div className="mt-1">戸数: {UNITS_BANDS}</div>
        <div>築年数: {AGE_BANDS}</div>
      </div>
    </div>
  );
}

// ---------------- ランク判定マスタ ----------------
function RankMaster() {
  return (
    <div className="card overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th className="th">ランク</th>
            <th className="th">スコア範囲</th>
            <th className="th">内容</th>
          </tr>
        </thead>
        <tbody>
          {RANK_TABLE.map((r) => (
            <tr key={r.rank} className="border-b border-slate-50">
              <td className="td font-bold">{r.rank}</td>
              <td className="td">
                {r.min === -Infinity ? "19点以下" : r.max === Infinity ? "80点以上" : `${r.min}〜${Math.floor(r.max)}点`}
              </td>
              <td className="td">{r.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------- システム ----------------
function SystemTab({ settings, canEdit, onChange }: { settings: Settings; canEdit: boolean; onChange: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function recalc() {
    try {
      const r = await apiSend<{ recalculated: number }>(`/api/recalc`, "POST");
      setMsg(`${r.recalculated} 件を再計算しました。`);
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "失敗");
    }
  }
  async function reset() {
    if (!confirm("サンプルデータに初期化します。よろしいですか？")) return;
    try {
      await apiSend(`/api/reset`, "POST");
      setMsg("初期データにリセットしました。");
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "失敗");
    }
  }

  return (
    <div className="space-y-3">
      {msg && <div className="rounded-md bg-green-50 p-2 text-sm text-green-700 ring-1 ring-green-200">{msg}</div>}
      {err && <ErrorBox message={err} />}
      <div className="card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-slate-700">全物件の再計算</div>
            <div className="text-xs text-slate-400">スコア計算式・マスタ変更後に全物件を再計算します。</div>
          </div>
          <button className="btn-ghost" onClick={recalc} disabled={!canEdit}>再計算</button>
        </div>
        <div className="text-xs text-slate-400">最終再計算: {settings.lastRecalcAt ? settings.lastRecalcAt.slice(0, 16).replace("T", " ") : "—"}</div>
      </div>
      <div className="card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-slate-700">サンプルデータへ初期化</div>
            <div className="text-xs text-slate-400">登録済みデータを破棄し、初期サンプルに戻します。</div>
          </div>
          <button className="btn-danger" onClick={reset} disabled={!canEdit}>リセット</button>
        </div>
      </div>
    </div>
  );
}
