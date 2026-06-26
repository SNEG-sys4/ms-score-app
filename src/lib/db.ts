// ===========================================================================
// データ永続化（JSONファイルストア） ※サーバー専用
// 初期リリースの範囲では軽量なJSONストアで永続化する。
// ===========================================================================
import "server-only";
import fs from "fs";
import os from "os";
import path from "path";
import type { DBShape } from "./types";
import { seedDB } from "./seed";

// 書き込み可能なデータ保存先を解決する。
// 通常はプロジェクト配下の data/ を使うが、Vercel などサーバーレス環境では
// プロジェクト配下が読み取り専用のため、一時ディレクトリ（揮発性）へフォールバックする。
function resolveDataFile(): string {
  const candidates = [path.join(process.cwd(), "data"), path.join(os.tmpdir(), "ms-score-app")];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return path.join(dir, "store.json");
    } catch {
      // 次の候補へ
    }
  }
  return path.join(os.tmpdir(), "store.json");
}

const DATA_FILE = resolveDataFile();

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
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = DATA_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    // 書き込み不可（読み取り専用FS等）でもメモリ上のキャッシュで動作を継続する
  }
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
