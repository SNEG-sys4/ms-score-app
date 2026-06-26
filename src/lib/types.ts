import type { Rank, ScoreCategory } from "./schema";

export type Role = "admin" | "front" | "viewer";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "管理者",
  front: "フロント担当者",
  viewer: "閲覧者",
};

export interface Staff {
  id: string;
  name: string;
  department: string; // 所属
  areas: string; // 担当可能エリア
}

// 物件レコード。動的な入力項目は values に格納する。
export interface Property {
  id: string;
  staffId: string;
  values: Record<string, string | number>; // schema の各 key → 値
  createdAt: string;
  updatedAt: string;
  history: HistoryEntry[];
}

export interface HistoryEntry {
  at: string;
  by: string; // role or user
  action: string;
  note?: string;
}

export interface ScoreBreakdown {
  categories: Record<ScoreCategory, number>;
  total: number;
  rank: Rank;
  rankLabel: string;
  needsConfirmation: boolean;
  flagReasons: string[];
}

// 集計・一覧で使う、スコア付き物件
export interface ScoredProperty extends Property {
  name: string;
  staffName: string;
  score: ScoreBreakdown;
}

export interface Settings {
  // スコアマスタ上書き（schema 既定値に対する差分） field key -> option value -> score
  scoreOverrides: Record<string, Record<string, number>>;
  lastRecalcAt?: string;
}

export interface DBShape {
  staff: Staff[];
  properties: Property[];
  settings: Settings;
}
