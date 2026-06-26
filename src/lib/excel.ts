// ===========================================================================
// Excel 取込・出力（11章）
// ===========================================================================
import * as XLSX from "xlsx";
import {
  ALL_FIELDS,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FIELD_GROUPS,
  KEY_BY_LABEL,
  RANK_TABLE,
} from "./schema";
import type { DBShape, Property } from "./types";
import { scoreAll, summarizeByStaff, scoreProperty } from "./compute";

// 取込テンプレートの列順（物件名・担当者名 を先頭に）
const IMPORT_FIELDS = ALL_FIELDS;

export interface ImportError {
  row: number; // 1始まり（データ行）
  field: string;
  message: string;
}
export interface ParsedRow {
  values: Record<string, string | number>;
  staffId: string | null;
}
export interface ImportResult {
  rows: ParsedRow[];
  errors: ImportError[];
  validCount: number;
}

// 11.1 Excel取込：必須/選択肢外/数値不正/重複/担当者未登録/物件名未入力 を検証
export function parseImport(buffer: Buffer, db: DBShape): ImportResult {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName =
    wb.SheetNames.find((n) => n.includes("物件") || n.includes("入力")) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });

  const errors: ImportError[] = [];
  const rows: ParsedRow[] = [];
  const seenNames = new Set<string>();
  const existingNames = new Set(
    db.properties.map((p) => String(p.values.name ?? "").trim()).filter(Boolean)
  );

  json.forEach((raw, idx) => {
    const rowNum = idx + 1;
    const values: Record<string, string | number> = {};
    let staffId: string | null = null;

    // ヘッダはラベル名。ラベル→キーに解決
    for (const [header, cell] of Object.entries(raw)) {
      const key = KEY_BY_LABEL[String(header).trim()];
      if (!key) continue;
      const field = ALL_FIELDS.find((f) => f.key === key)!;
      const cellStr = typeof cell === "string" ? cell.trim() : cell;

      if (field.input === "number") {
        if (cellStr === "" || cellStr === null) {
          values[key] = "";
        } else {
          const n = Number(cellStr);
          if (isNaN(n)) {
            errors.push({ row: rowNum, field: field.label, message: "数値項目に数値以外が入力されています" });
          } else {
            values[key] = n;
          }
        }
      } else if (field.input === "staff") {
        const name = String(cellStr).trim();
        if (name) {
          const match = db.staff.find((s) => s.name === name || s.name.replace(/\s/g, "") === name.replace(/\s/g, ""));
          if (!match) {
            errors.push({ row: rowNum, field: field.label, message: `担当者「${name}」が担当者マスタに未登録です` });
          } else {
            staffId = match.id;
            values["staffId"] = match.id;
          }
        }
      } else {
        values[key] = String(cellStr);
        // 選択肢マスタ外チェック
        if (field.input === "select" && field.options && cellStr !== "") {
          const ok = field.options.some((o) => o.value === String(cellStr));
          if (!ok) {
            errors.push({ row: rowNum, field: field.label, message: `選択肢マスタ外の値「${cellStr}」です` });
          }
        }
      }
    }

    // 必須チェック
    for (const field of ALL_FIELDS) {
      if (!field.required) continue;
      if (field.input === "staff") {
        if (!staffId) errors.push({ row: rowNum, field: field.label, message: "必須項目が未入力です（担当者）" });
        continue;
      }
      const v = values[field.key];
      if (v === undefined || v === "" || v === null) {
        errors.push({ row: rowNum, field: field.label, message: "必須項目が未入力です" });
      }
    }

    // 物件名未入力・重複
    const name = String(values["name"] ?? "").trim();
    if (!name) {
      errors.push({ row: rowNum, field: "物件名", message: "物件名が未入力です" });
    } else {
      if (seenNames.has(name)) errors.push({ row: rowNum, field: "物件名", message: "取込ファイル内で物件名が重複しています" });
      if (existingNames.has(name)) errors.push({ row: rowNum, field: "物件名", message: "既存物件と物件名が重複しています" });
      seenNames.add(name);
    }

    rows.push({ values, staffId });
  });

  const errorRows = new Set(errors.map((e) => e.row));
  const validCount = rows.filter((_, i) => !errorRows.has(i + 1)).length;
  return { rows, errors, validCount };
}

// 取込テンプレート（空＋サンプル1行）
export function buildTemplate(db: DBShape): Buffer {
  const header = IMPORT_FIELDS.map((f) => f.label);
  const sample = IMPORT_FIELDS.map((f) => {
    if (f.key === "name") return "サンプルマンション";
    if (f.input === "staff") return db.staff[0]?.name ?? "";
    if (f.key === "address") return "福岡市中央区○○1-1-1";
    if (f.key === "units") return 50;
    if (f.key === "buildingAge") return 15;
    if (f.key === "managementStart") return "2020-04";
    if (f.options && f.options.length) return f.options[0].value;
    return "";
  });
  const ws = XLSX.utils.aoa_to_sheet([header, sample]);
  ws["!cols"] = header.map(() => ({ wch: 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "物件入力");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

// 11.2 Excel出力（6シート）
export function buildExport(db: DBShape): Buffer {
  const scored = scoreAll(db);
  const summaries = summarizeByStaff(scored, db.staff);
  const wb = XLSX.utils.book_new();

  // 01_物件別スコア
  const detailHeader = [
    "物件名", "担当者", ...ALL_FIELDS.filter((f) => !["name", "staffId"].includes(f.key)).map((f) => f.label),
    ...CATEGORY_ORDER.map((c) => CATEGORY_LABELS[c]), "合計スコア", "負荷ランク", "要確認", "更新日",
  ];
  const detailRows = scored.map((p) => [
    p.name, p.staffName,
    ...ALL_FIELDS.filter((f) => !["name", "staffId"].includes(f.key)).map((f) => p.values[f.key] ?? ""),
    ...CATEGORY_ORDER.map((c) => p.score.categories[c]),
    p.score.total, p.score.rank, p.score.needsConfirmation ? "要確認" : "",
    p.updatedAt.slice(0, 10),
  ]);
  appendSheet(wb, "01_物件別スコア", [detailHeader, ...detailRows]);

  // 02_担当者別集計
  const sumHeader = ["担当者", "所属", "担当物件数", "担当戸数", "総負荷スコア", "平均負荷スコア", "Sランク数", "Aランク数", "要確認数", "月別繁忙集中度(最大)"];
  const sumRows = summaries.map((s) => [
    s.staffName, s.department, s.propertyCount, s.totalUnits, s.totalScore, s.avgScore, s.rankS, s.rankA, s.needsConfirmation, s.monthlyPeak,
  ]);
  appendSheet(wb, "02_担当者別集計", [sumHeader, ...sumRows]);

  // 03_月別繁忙
  const months = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
  const gm = Array(12).fill(0), sm = Array(12).fill(0);
  for (const p of scored) {
    const g = monthIdx(p.values.generalMeetingMonth), s = monthIdx(p.values.settlementMonth);
    if (g >= 0) gm[g]++; if (s >= 0) sm[s]++;
  }
  const monthRows = [
    ["", ...months],
    ["総会件数", ...gm],
    ["決算件数", ...sm],
    ["合計", ...gm.map((v, i) => v + sm[i])],
  ];
  appendSheet(wb, "03_月別繁忙", monthRows);

  // 04_高負荷物件（S・A）
  const high = scored.filter((p) => p.score.rank === "S" || p.score.rank === "A")
    .sort((a, b) => b.score.total - a.score.total);
  appendSheet(wb, "04_高負荷物件", [
    ["物件名", "担当者", "戸数", "合計スコア", "ランク", "要確認"],
    ...high.map((p) => [p.name, p.staffName, p.values.units ?? "", p.score.total, p.score.rank, p.score.needsConfirmation ? "要確認" : ""]),
  ]);

  // 05_要確認物件
  const flagged = scored.filter((p) => p.score.needsConfirmation);
  appendSheet(wb, "05_要確認物件", [
    ["物件名", "担当者", "合計スコア", "ランク", "要確認理由"],
    ...flagged.map((p) => [p.name, p.staffName, p.score.total, p.score.rank, p.score.flagReasons.join(" / ")]),
  ]);

  // 06_マスタ（選択肢・スコア設定）
  const masterRows: (string | number)[][] = [["セクション", "項目", "選択肢", "スコア"]];
  for (const g of FIELD_GROUPS) {
    for (const f of g.fields) {
      if (!f.options) continue;
      for (const o of f.options) {
        masterRows.push([g.section, f.label, o.value, o.score ?? ""]);
      }
    }
  }
  masterRows.push([], ["ランク判定"], ["ランク", "下限", "上限", "内容"]);
  for (const r of RANK_TABLE) {
    masterRows.push([r.rank, r.min === -Infinity ? "" : r.min, r.max === Infinity ? "" : Math.floor(r.max), r.label]);
  }
  appendSheet(wb, "06_マスタ", masterRows);

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

// シミュレーション結果出力（10.5）
export function buildSimulationExport(
  before: ReturnType<typeof summarizeByStaff>,
  after: ReturnType<typeof summarizeByStaff>
): Buffer {
  const wb = XLSX.utils.book_new();
  const header = ["担当者", "物件数(前)", "物件数(後)", "総スコア(前)", "総スコア(後)", "差分"];
  const rows = before.map((b) => {
    const a = after.find((x) => x.staffId === b.staffId)!;
    return [b.staffName, b.propertyCount, a.propertyCount, b.totalScore, a.totalScore, Math.round((a.totalScore - b.totalScore) * 10) / 10];
  });
  appendSheet(wb, "シミュレーション比較", [header, ...rows]);
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function appendSheet(wb: XLSX.WorkBook, name: string, aoa: (string | number)[][]) {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = (aoa[0] || []).map(() => ({ wch: 14 }));
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

function monthIdx(v: unknown): number {
  const m = String(v ?? "").match(/(\d{1,2})/);
  if (!m) return -1;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 12 ? n - 1 : -1;
}
