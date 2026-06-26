import { getDB } from "@/lib/db";
import { buildTemplate } from "@/lib/excel";

export const dynamic = "force-dynamic";

// 取込テンプレート出力
export async function GET() {
  const db = getDB();
  const buf = buildTemplate(db);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="import_template.xlsx"`,
    },
  });
}
