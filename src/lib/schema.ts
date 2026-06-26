// ===========================================================================
// 入力項目スキーマ / 選択肢マスタ / スコア配点定義
// 要件定義書 5章(入力対象データ) / 6章(選択肢マスタ) / 7章(スコア計算仕様)
// このファイルがフォーム・スコアリング・マスタ表示の単一の情報源となる。
// ===========================================================================

export type ScoreCategory =
  | "basic" // 基本規模スコア (20)
  | "event" // 業務イベントスコア (20)
  | "case" // 案件スコア (20)
  | "risk" // リスクスコア (25)
  | "travel" // 移動スコア (10)
  | "operation"; // 運営難易度スコア (5)

export const CATEGORY_LABELS: Record<ScoreCategory, string> = {
  basic: "基本規模スコア",
  event: "業務イベントスコア",
  case: "案件スコア",
  risk: "リスクスコア",
  travel: "移動スコア",
  operation: "運営難易度スコア",
};

// 7章 配点目安（カテゴリ上限） 合計100点
export const CATEGORY_MAX: Record<ScoreCategory, number> = {
  basic: 20,
  event: 20,
  case: 20,
  risk: 25,
  travel: 10,
  operation: 5,
};

export const CATEGORY_ORDER: ScoreCategory[] = [
  "basic",
  "event",
  "case",
  "risk",
  "travel",
  "operation",
];

export type InputType = "text" | "number" | "select" | "month" | "staff";

export interface SelectOption {
  value: string;
  score?: number; // スコア配点（選択肢ごと）
}

export interface FieldDef {
  key: string;
  label: string;
  input: InputType;
  required: boolean;
  note?: string;
  options?: SelectOption[];
  category?: ScoreCategory; // スコア対象カテゴリ（選択肢スコアを使用）
  numericBand?: (n: number) => number; // 数値項目の帯域スコア
  flag?: (value: string) => boolean; // 要確認フラグ条件（9章）
}

export interface FieldGroup {
  section: string; // 5.x 見出し
  fields: FieldDef[];
}

const MONTHS: SelectOption[] = Array.from({ length: 12 }, (_, i) => ({
  value: `${i + 1}月`,
}));

// --- 数値帯域スコア（7章 基本規模スコア） ---
function unitsBand(n: number): number {
  if (!n || n <= 0) return 0;
  if (n < 30) return 2;
  if (n < 50) return 4;
  if (n < 100) return 6;
  if (n < 200) return 8;
  return 10;
}
function ageBand(n: number): number {
  if (!n || n <= 0) return 0;
  if (n < 10) return 1;
  if (n < 20) return 2;
  if (n < 30) return 3;
  if (n < 40) return 5;
  return 6;
}

export const UNITS_BANDS = "30未満:2 / 30〜49:4 / 50〜99:6 / 100〜199:8 / 200以上:10";
export const AGE_BANDS = "10年未満:1 / 10〜19:2 / 20〜29:3 / 30〜39:5 / 40以上:6";

export const FIELD_GROUPS: FieldGroup[] = [
  {
    section: "5.1 物件基本情報",
    fields: [
      { key: "name", label: "物件名", input: "text", required: true, note: "管理物件名" },
      { key: "staffId", label: "担当者名", input: "staff", required: true, note: "担当者マスタから選択" },
      { key: "address", label: "所在地", input: "text", required: true, note: "移動時間算出の参考" },
      { key: "units", label: "戸数", input: "number", required: true, note: "管理規模の基礎指標", category: "basic", numericBand: unitsBand },
      { key: "buildingAge", label: "築年数", input: "number", required: true, note: "修繕・設備リスクに影響", category: "basic", numericBand: ageBand },
      { key: "managementStart", label: "管理開始年月", input: "month", required: false, note: "新規受託物件の判定に使用" },
      {
        key: "managementType",
        label: "管理方式",
        input: "select",
        required: true,
        note: "全部委託、一部委託など",
        category: "basic",
        options: [
          { value: "全部委託", score: 4 },
          { value: "一部委託", score: 3 },
          { value: "自主管理支援", score: 2 },
          { value: "その他", score: 2 },
        ],
      },
    ],
  },
  {
    section: "5.2 総会・決算・理事会情報",
    fields: [
      { key: "generalMeetingMonth", label: "総会月", input: "select", required: true, note: "1月〜12月（集中度分析に使用）", options: MONTHS },
      { key: "settlementMonth", label: "決算月", input: "select", required: true, note: "1月〜12月（集中度分析に使用）", options: MONTHS },
      {
        key: "annualBoardMeetings",
        label: "年間理事会開催数",
        input: "select",
        required: true,
        category: "event",
        options: [
          { value: "0回", score: 0 },
          { value: "1〜3回", score: 3 },
          { value: "4〜6回", score: 6 },
          { value: "7〜9回", score: 9 },
          { value: "10回以上", score: 12 },
        ],
      },
      {
        key: "extraBoardMeetings",
        label: "臨時理事会の有無",
        input: "select",
        required: false,
        category: "event",
        options: [
          { value: "なし", score: 0 },
          { value: "年1〜2回", score: 2 },
          { value: "年3回以上", score: 4 },
        ],
      },
      {
        key: "docPrepLoad",
        label: "総会・理事会の資料作成負荷",
        input: "select",
        required: false,
        category: "event",
        options: [
          { value: "低", score: 0 },
          { value: "普通", score: 2 },
          { value: "高", score: 4 },
        ],
      },
    ],
  },
  {
    section: "5.3 対応中案件",
    fields: [
      {
        key: "ongoingCaseCount",
        label: "対応中案件数",
        input: "select",
        required: true,
        category: "case",
        options: [
          { value: "なし", score: 0 },
          { value: "1〜2件", score: 2 },
          { value: "3〜5件", score: 4 },
          { value: "6件以上", score: 6 },
        ],
      },
      {
        key: "caseStatus",
        label: "主な対応状況",
        input: "select",
        required: true,
        note: "6.2 対応状況マスタ",
        category: "case",
        flag: (v) => v === "長期化",
        options: [
          { value: "解決に向かう", score: 1 },
          { value: "提案中", score: 2 },
          { value: "対応中", score: 3 },
          { value: "未対応", score: 4 },
          { value: "長期化", score: 6 },
        ],
      },
      {
        key: "caseWeight",
        label: "案件の重さ",
        input: "select",
        required: true,
        category: "case",
        options: [
          { value: "軽微", score: 0 },
          { value: "通常", score: 2 },
          { value: "重い", score: 4 },
          { value: "非常に重い", score: 5 },
        ],
      },
      {
        key: "longStagnant",
        label: "長期滞留案件の有無",
        input: "select",
        required: false,
        category: "case",
        options: [
          { value: "なし", score: 0 },
          { value: "あり", score: 3 },
        ],
      },
    ],
  },
  {
    section: "5.4 問題案件",
    fields: [
      {
        key: "arrears",
        label: "未収案件",
        input: "select",
        required: true,
        note: "6.4 問題案件マスタ",
        category: "risk",
        flag: (v) => v === "重大",
        options: [
          { value: "なし", score: 0 },
          { value: "軽微", score: 1 },
          { value: "継続中", score: 3 },
          { value: "重大", score: 6 },
        ],
      },
      {
        key: "noise",
        label: "騒音・迷惑行為",
        input: "select",
        required: true,
        category: "risk",
        options: [
          { value: "なし", score: 0 },
          { value: "軽微", score: 1 },
          { value: "継続中", score: 3 },
          { value: "重大", score: 6 },
        ],
      },
      {
        key: "accident",
        label: "事故・漏水案件",
        input: "select",
        required: true,
        category: "risk",
        options: [
          { value: "なし", score: 0 },
          { value: "軽微", score: 1 },
          { value: "継続中", score: 3 },
          { value: "重大", score: 6 },
        ],
      },
      {
        key: "litigation",
        label: "訴訟・調停・弁護士対応",
        input: "select",
        required: true,
        category: "risk",
        flag: (v) => v === "あり",
        options: [
          { value: "なし", score: 0 },
          { value: "あり", score: 7 },
        ],
      },
      { key: "otherProblem", label: "その他問題案件", input: "text", required: false, note: "必要な場合のみ記載" },
    ],
  },
  {
    section: "5.5 工事・修繕負荷",
    fields: [
      {
        key: "repairProposalCount",
        label: "工事・修繕提案件数",
        input: "select",
        required: true,
        options: [
          { value: "なし" },
          { value: "1〜2件" },
          { value: "3〜5件" },
          { value: "6件以上" },
        ],
      },
      {
        key: "largeScaleRepair",
        label: "大規模修繕の予定",
        input: "select",
        required: true,
        flag: (v) => v === "進行中",
        options: [
          { value: "なし" },
          { value: "3年以上先" },
          { value: "1〜2年以内" },
          { value: "進行中" },
        ],
      },
      {
        key: "longTermPlanReview",
        label: "長期修繕計画見直し",
        input: "select",
        required: false,
        options: [{ value: "なし" }, { value: "予定あり" }, { value: "進行中" }],
      },
      {
        key: "reserveRevision",
        label: "修繕積立金改定",
        input: "select",
        required: false,
        flag: (v) => v === "難航中",
        options: [
          { value: "なし" },
          { value: "予定あり" },
          { value: "提案中" },
          { value: "難航中" },
        ],
      },
    ],
  },
  {
    section: "5.6 移動・現地対応負荷",
    fields: [
      {
        key: "travelTime",
        label: "片道移動時間",
        input: "select",
        required: true,
        note: "本社：福岡市中央区大名 基準",
        category: "travel",
        options: [
          { value: "15分未満", score: 1 },
          { value: "15〜30分", score: 3 },
          { value: "30〜60分", score: 5 },
          { value: "60分以上", score: 7 },
        ],
      },
      {
        key: "visitFreq",
        label: "月間訪問頻度",
        input: "select",
        required: true,
        category: "travel",
        options: [
          { value: "ほぼなし", score: 0 },
          { value: "月1回", score: 1 },
          { value: "月2〜3回", score: 2 },
          { value: "月4回以上", score: 3 },
        ],
      },
      {
        key: "nightHoliday",
        label: "夜間・休日対応",
        input: "select",
        required: false,
        options: [{ value: "なし" }, { value: "まれにあり" }, { value: "頻繁にあり" }],
      },
    ],
  },
  {
    section: "5.7 組合運営難易度",
    fields: [
      {
        key: "boardAtmosphere",
        label: "理事会の雰囲気",
        input: "select",
        required: true,
        note: "6.3 理事会の雰囲気マスタ",
        category: "operation",
        flag: (v) => v === "重大",
        options: [
          { value: "良好", score: 0 },
          { value: "普通", score: 0.5 },
          { value: "やや難", score: 1.5 },
          { value: "難", score: 2.5 },
          { value: "重大", score: 3 },
        ],
      },
      {
        key: "chairCooperation",
        label: "理事長の協力度",
        input: "select",
        required: true,
        category: "operation",
        options: [
          { value: "高い", score: 0 },
          { value: "普通", score: 0.5 },
          { value: "やや低い", score: 1 },
          { value: "低い", score: 2 },
        ],
      },
      {
        key: "decisionSpeed",
        label: "意思決定の速さ",
        input: "select",
        required: false,
        options: [{ value: "早い" }, { value: "普通" }, { value: "遅い" }],
      },
      {
        key: "trustLevel",
        label: "管理会社への信頼度",
        input: "select",
        required: false,
        options: [{ value: "高い" }, { value: "普通" }, { value: "低い" }],
      },
      {
        key: "minutesRevisionFreq",
        label: "議事録修正頻度",
        input: "select",
        required: false,
        options: [{ value: "少ない" }, { value: "普通" }, { value: "多い" }],
      },
    ],
  },
];

// --- 平坦化したフィールド一覧 / 索引 ---
export const ALL_FIELDS: FieldDef[] = FIELD_GROUPS.flatMap((g) => g.fields);
export const FIELD_BY_KEY: Record<string, FieldDef> = Object.fromEntries(
  ALL_FIELDS.map((f) => [f.key, f])
);

// ラベル→キー（Excel取込のヘッダ解決に使用）
export const KEY_BY_LABEL: Record<string, string> = Object.fromEntries(
  ALL_FIELDS.map((f) => [f.label, f.key])
);

// 8章 負荷ランク判定
export type Rank = "S" | "A" | "B" | "C" | "D";
export interface RankDef {
  rank: Rank;
  min: number;
  max: number;
  label: string;
}
export const RANK_TABLE: RankDef[] = [
  { rank: "S", min: 80, max: Infinity, label: "非常に重い" },
  { rank: "A", min: 60, max: 79.999, label: "重い" },
  { rank: "B", min: 40, max: 59.999, label: "標準" },
  { rank: "C", min: 20, max: 39.999, label: "軽い" },
  { rank: "D", min: -Infinity, max: 19.999, label: "非常に軽い" },
];

export function rankColor(rank: Rank): string {
  return { S: "rankS", A: "rankA", B: "rankB", C: "rankC", D: "rankD" }[rank];
}

// 9章 要確認フラグ条件（表示用ラベル）
export const FLAG_RULES: { key: string; condition: string; label: string }[] = [
  { key: "litigation", condition: "あり", label: "訴訟・調停・弁護士対応あり" },
  { key: "boardAtmosphere", condition: "重大", label: "理事会の雰囲気が「重大」" },
  { key: "caseStatus", condition: "長期化", label: "対応状況が「長期化」" },
  { key: "arrears", condition: "重大", label: "未収案件が「重大」" },
  { key: "largeScaleRepair", condition: "進行中", label: "大規模修繕が「進行中」" },
  { key: "reserveRevision", condition: "難航中", label: "修繕積立金改定が「難航中」" },
];
