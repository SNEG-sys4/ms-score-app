"use client";
import { useApi } from "@/components/useApi";
import { PropertyForm } from "@/components/PropertyForm";
import { ErrorBox, Spinner } from "@/components/ui";
import type { Staff } from "@/lib/types";

export default function NewPropertyPage() {
  const { data, error, loading } = useApi<Staff[]>("/api/staff");
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">物件入力（新規）</h1>
      <p className="text-sm text-slate-500">入力はプルダウン中心です。必須項目（*）を入力すると自動でスコアが計算されます。</p>
      <PropertyForm staff={data ?? []} />
    </div>
  );
}
