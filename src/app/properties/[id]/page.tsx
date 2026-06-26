"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/components/useApi";
import { PropertyForm } from "@/components/PropertyForm";
import { ErrorBox, RankBadge, Spinner } from "@/components/ui";
import type { ScoredProperty, Staff } from "@/lib/types";

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const propQ = useApi<ScoredProperty>(`/api/properties/${id}`);
  const staffQ = useApi<Staff[]>("/api/staff");

  if (propQ.loading || staffQ.loading) return <Spinner />;
  if (propQ.error) return <ErrorBox message={propQ.error} />;
  if (!propQ.data) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-slate-800">{propQ.data.name || "物件編集"}</h1>
        <RankBadge rank={propQ.data.score.rank} />
        <span className="text-sm text-slate-400">スコア {propQ.data.score.total} / 100</span>
      </div>
      <PropertyForm staff={staffQ.data ?? []} existing={propQ.data} />
    </div>
  );
}
