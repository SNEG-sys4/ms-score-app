// ===========================================================================
// データ永続化（JSONファイルストア） ※サーバー専用
// 初期リリースの範囲では軽量なJSONストアで永続化する。
// ===========================================================================
import "server-only";
import fs from "fs";
import path from "path";
import type { DBShape } from "./types";
import { seedDB } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

let cache: DBShape | null = null;

function ensureLoaded(): DBShape {
  if (cache) return cache;
  try {
    if (fs.existsSync(DATA_FILE)) {
      cache = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8")) as DBShape;
    } else {
      cache = seedDB();
      persist(cache);
    }
  } catch (e) {
    // 破損時はシードで復旧
    cache = seedDB();
    persist(cache);
  }
  // settings 既定値の補完
  if (!cache.settings) cache.settings = { scoreOverrides: {} };
  if (!cache.settings.scoreOverrides) cache.settings.scoreOverrides = {};
  return cache;
}

function persist(db: DBShape): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DATA_FILE);
}

export function getDB(): DBShape {
  return ensureLoaded();
}

// 変更操作を直列化して書き込む
export function mutate<T>(fn: (db: DBShape) => T): T {
  const db = ensureLoaded();
  const result = fn(db);
  cache = db;
  persist(db);
  return result;
}

export function resetDB(): DBShape {
  cache = seedDB();
  persist(cache);
  return cache;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
