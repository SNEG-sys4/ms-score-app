"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FIELD_GROUPS, type FieldDef, CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_MAX } from "@/lib/schema";
import { computeScore } from "@/lib/scoring";
import type { Property, ScoredProperty, Staff } from "@/lib/types";
import { apiSend } from "@/lib/client";
import { Bar, ErrorBox, RankBadge } from "./ui";
import { useRole } from "./RoleContext";

interface Props {
  staff: Staff[];
  existing?: ScoredProperty;
}

export function PropertyForm({ staff, existing }: Props) {
  const router = useRouter();
  const { canEdit, role, staffId: myStaffId } = useRole();
  const [values, setValues] = useState<Record<string, string | number>>(
    existing ? { ...existing.values } : { staffId: role === "front" && myStaffId ? myStaffId : "" }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: string, v: string | number) => setValues((p) => ({ ...p, [key]: v }));

  // ライブスコアプレビュー
  const preview = useMemo(() => {
    const pseudo: Property = {
      id: existing?.id ?? "preview",
      staffId: String(values.staffId ?? ""),
      values,
      createdAt: "",
      updatedAt: "",
      history: [],
    };
    return computeScore(pseudo);
  }, [values, existing]);

  const missingRequired = useMemo(() => {
    const miss: string[] = [];
    for (const g of FIELD_GROUPS) {
      for (const f of g.fields) {
        if (!f.required) continue;
        const key = f.input === "staff" ? "staffId" : f.key;
        const v = values[key];
        if (v === undefined || v === "" || v === null) miss.push(f.label);
      }
    }
    return miss;
  }, [values]);

  async function submit() {
    setError(null);
    if (missingRequired.length) {
      setError(`必須項目が未入力です: ${missingRequired.join("、")}`);
      return;
    }
    setSaving(true);
    try {
      if (existing) {
        await apiSend(`/api/properties/${existing.id}`, "PUT", { values });
      } else {
        await apiSend(`/api/properties`, "POST", { values });
      }
      router.push("/properties");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!existing) return;
    if (!confirm("この物件を削除しますか？")) return;
    setSaving(true);
    try {
      await apiSend(`/api/properties/${existing.id}`, "DELETE");
      router.push("/properties");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "削除に失敗しました");
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        {error && <ErrorBox message={error} />}
        {!canEdit && (
          <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-700 ring-1 ring-amber-200">
            閲覧者権限では編集できません。ヘッダの権限を変更してください。
          </div>
        )}
        {FIELD_GROUPS.map((group) => (
          <div key={group.section} className="card p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">{group.section}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {group.fields.map((f) => (
                <FieldInput key={f.key} field={f} value={values} staff={staff} onChange={set} disabled={!canEdit} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* スコアプレビュー（固定サイドバー） */}
      <div className="space-y-4 lg:sticky lg:top-32 lg:self-start">
        <div className="card p-4">
          <div className="text-xs text-slate-500">自動スコア（プレビュー）</div>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-4xl font-bold text-slate-800">{preview.total}</span>
            <span className="mb-1 text-sm text-slate-400">/ 100</span>
            <span className="mb-1 ml-auto"><RankBadge rank={preview.rank} /></span>
          </div>
          <div className="mt-1 text-xs text-slate-400">{preview.rankLabel}</div>
          {preview.needsConfirmation && (
            <div className="mt-2 rounded bg-red-50 p-2 text-xs text-red-600 ring-1 ring-red-200">
              ⚠ 要確認: {preview.flagReasons.join(" / ")}
            </div>
          )}
          <div className="mt-3 space-y-1.5">
            {CATEGORY_ORDER.map((c) => (
              <div key={c}>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>{CATEGORY_LABELS[c]}</span>
                  <span className="tabular-nums">{preview.categories[c]}/{CATEGORY_MAX[c]}</span>
                </div>
                <Bar value={preview.categories[c]} max={CATEGORY_MAX[c]} color="bg-indigo-500" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <button className="btn-primary w-full" onClick={submit} disabled={!canEdit || saving}>
            {saving ? "保存中…" : existing ? "更新する" : "登録する"}
          </button>
          {existing && role === "admin" && (
            <button className="btn-danger w-full" onClick={remove} disabled={saving}>削除する</button>
          )}
          {missingRequired.length > 0 && (
            <div className="text-[11px] text-amber-600">未入力の必須: {missingRequired.length}件</div>
          )}
        </div>

        {existing && existing.history.length > 0 && (
          <div className="card p-4">
            <div className="mb-2 text-xs font-semibold text-slate-600">更新履歴</div>
            <ul className="space-y-1 text-[11px] text-slate-500">
              {[...existing.history].reverse().slice(0, 8).map((h, i) => (
                <li key={i}>
                  {h.at.slice(0, 16).replace("T", " ")} ・ {h.by} ・ {h.action}
                  {h.note ? `（${h.note}）` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function FieldInput({
  field,
  value,
  staff,
  onChange,
  disabled,
}: {
  field: FieldDef;
  value: Record<string, string | number>;
  staff: Staff[];
  onChange: (k: string, v: string | number) => void;
  disabled: boolean;
}) {
  const key = field.input === "staff" ? "staffId" : field.key;
  const v = value[key] ?? "";
  const labelEl = (
    <label className="label">
      {field.label}
      {field.required && <span className="ml-1 text-red-500">*</span>}
      {field.note && <span className="ml-1 font-normal text-slate-300">{field.note}</span>}
    </label>
  );

  if (field.input === "staff") {
    return (
      <div>
        {labelEl}
        <select className="input" value={String(v)} disabled={disabled} onChange={(e) => onChange("staffId", e.target.value)}>
          <option value="">選択してください</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
    );
  }
  if (field.input === "select") {
    return (
      <div>
        {labelEl}
        <select className="input" value={String(v)} disabled={disabled} onChange={(e) => onChange(field.key, e.target.value)}>
          <option value="">選択してください</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>{o.value}</option>
          ))}
        </select>
      </div>
    );
  }
  if (field.input === "number") {
    return (
      <div>
        {labelEl}
        <input
          type="number"
          className="input"
          value={v === "" ? "" : Number(v)}
          disabled={disabled}
          onChange={(e) => onChange(field.key, e.target.value === "" ? "" : Number(e.target.value))}
        />
      </div>
    );
  }
  if (field.input === "month") {
    return (
      <div>
        {labelEl}
        <input type="month" className="input" value={String(v)} disabled={disabled} onChange={(e) => onChange(field.key, e.target.value)} />
      </div>
    );
  }
  return (
    <div>
      {labelEl}
      <input className="input" value={String(v)} disabled={disabled} onChange={(e) => onChange(field.key, e.target.value)} />
    </div>
  );
}
