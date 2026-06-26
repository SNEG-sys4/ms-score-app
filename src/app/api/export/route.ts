import { getDB } from "@/lib/db";
import { buildExport } from "@/lib/excel";

export const dynamic = "force-dynamic";

// 11.2 Excel出力（6シート）
export async function GET() {
  const db = getDB();
  const buf = buildExport(db);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="property_score_${date}.xlsx"`,
    },
  });
}
