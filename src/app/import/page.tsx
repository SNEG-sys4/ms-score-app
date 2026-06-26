"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiUpload, downloadUrl } from "@/lib/client";
import { ErrorBox } from "@/components/ui";
import { useRole } from "@/components/RoleContext";

interface ImportError {
  row: number;
  field: string;
  message: string;
}
interface ImportResult {
  total: number;
  validCount: number;
  errorCount: number;
  errors: ImportError[];
  committed: number;
  applied: boolean;
}

export default function ImportPage() {
  const router = useRouter();
  const { canEdit } = useRole();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(commit: boolean) {
    if (!file) {
      setError("ファイルを選択してください");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiUpload<ImportResult>(`/api/import${commit ? "?commit=true" : ""}`, file);
      setResult(res);
      if (res.applied && res.committed > 0) {
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "取込に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-slate-800">Excel取込</h1>
      <p className="text-sm text-slate-500">
        フロント担当者から回収したアンケートExcelを取り込みます。まず「検証」で内容を確認し、エラーがなければ「取込実行」で登録します。
      </p>

      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-ghost" onClick={() => downloadUrl("/api/template")}>⬇ テンプレートをダウンロード</button>
          <span className="text-xs text-slate-400">列見出し（項目名）はテンプレートに合わせてください。</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="text-sm"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
            }}
          />
          <button className="btn-ghost" onClick={() => run(false)} disabled={busy || !file}>検証する</button>
          <button
            className="btn-primary"
            onClick={() => run(true)}
            disabled={busy || !file || !canEdit || (result != null && result.errorCount > 0)}
          >
            取込実行
          </button>
        </div>
        {!canEdit && <div className="text-xs text-amber-600">取込には管理者またはフロント担当者権限が必要です。</div>}
        {error && <ErrorBox message={error} />}
      </div>

      {result && (
        <div className="card p-5">
          {result.applied && result.committed > 0 ? (
            <div className="rounded-md bg-green-50 p-3 text-sm text-green-700 ring-1 ring-green-200">
              ✅ {result.committed} 件を取り込みました。
            </div>
          ) : (
            <div className="mb-3 flex gap-4 text-sm">
              <span>対象: <b>{result.total}</b> 件</span>
              <span className="text-green-600">有効: <b>{result.validCount}</b> 件</span>
              <span className="text-red-600">エラー: <b>{result.errorCount}</b> 件</span>
            </div>
          )}

          {result.errors.length > 0 && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="th">行</th>
                    <th className="th">項目</th>
                    <th className="th">内容</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((e, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      <td className="td tabular-nums">{e.row}</td>
                      <td className="td">{e.field}</td>
                      <td className="td text-red-600">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-slate-400">※ エラーがすべて解消されると取込を実行できます。</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
