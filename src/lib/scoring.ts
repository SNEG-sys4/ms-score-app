// ===========================================================================
// スコア計算エンジン（7章 スコア計算仕様 / 8章 ランク判定 / 9章 要確認フラグ）
// ===========================================================================
import {
  ALL_FIELDS,
  CATEGORY_MAX,
  CATEGORY_ORDER,
  FIELD_BY_KEY,
  FLAG_RULES,
  RANK_TABLE,
  type Rank,
  type ScoreCategory,
} from "./schema";
import type { Property, ScoreBreakdown, Settings } from "./types";

// 選択肢の実効スコアを取得（スコアマスタ上書きを優先）
function optionScore(
  fieldKey: string,
  value: string,
  overrides?: Settings["scoreOverrides"]
): number {
  const ov = overrides?.[fieldKey]?.[value];
  if (typeof ov === "number") return ov;
  const field = FIELD_BY_KEY[fieldKey];
  const opt = field?.options?.find((o) => o.value === value);
  return opt?.score ?? 0;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function rankFor(total: number): { rank: Rank; label: string } {
  const def = RANK_TABLE.find((r) => total >= r.min && total <= r.max) ?? RANK_TABLE[RANK_TABLE.length - 1];
  return { rank: def.rank, label: def.label };
}

export function computeScore(
  property: Property,
  overrides?: Settings["scoreOverrides"]
): ScoreBreakdown {
  const cats: Record<ScoreCategory, number> = {
    basic: 0,
    event: 0,
    case: 0,
    risk: 0,
    travel: 0,
    operation: 0,
  };

  for (const field of ALL_FIELDS) {
    if (!field.category) continue;
    const raw = property.values[field.key];
    if (raw === undefined || raw === "" || raw === null) continue;

    if (field.numericBand) {
      const n = typeof raw === "number" ? raw : parseFloat(String(raw));
      if (!isNaN(n)) cats[field.category] += field.numericBand(n);
    } else {
      cats[field.category] += optionScore(field.key, String(raw), overrides);
    }
  }

  // カテゴリ上限でクランプ
  let total = 0;
  for (const c of CATEGORY_ORDER) {
    cats[c] = round1(Math.max(0, Math.min(cats[c], CATEGORY_MAX[c])));
    total += cats[c];
  }
  total = round1(total);

  const { rank, label } = rankFor(total);

  // 9章 要確認フラグ
  const flagReasons: string[] = [];
  for (const rule of FLAG_RULES) {
    if (String(property.values[rule.key] ?? "") === rule.condition) {
      flagReasons.push(rule.label);
    }
  }

  return {
    categories: cats,
    total,
    rank,
    rankLabel: label,
    needsConfirmation: flagReasons.length > 0,
    flagReasons,
  };
}
