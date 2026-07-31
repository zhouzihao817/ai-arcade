import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/index.js';

// ============================================================
//  数据库连接 & 基础查询封装
//  使用 better-sqlite3（同步驱动），生产可平滑迁移 PostgreSQL
// ============================================================

const __dirname = dirname(fileURLToPath(import.meta.url));

let db: Database.Database;

/** 获取数据库单例（懒初始化） */
export function getDb(): Database.Database {
  if (!db) {
    db = new Database(config.db.path);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

/** 执行 schema.sql 建表（幂等） */
export function initSchema(): void {
  const schemaPath = resolve(__dirname, 'schema.sql');
  const sql = readFileSync(schemaPath, 'utf-8');
  getDb().exec(sql);
}

// ---- 泛型查询助手 ----

/** 查询单行 */
export function queryOne<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

/** 查询多行 */
export function queryAll<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

/** 执行写操作，返回 info（含 lastInsertRowid / changes） */
export function execute(
  sql: string,
  ...params: unknown[]
): Database.RunResult {
  return getDb().prepare(sql).run(...params);
}

/**
 * 事务包裹器 — better-sqlite3 同步事务
 * 用法: const result = transaction(() => { ... return value; });
 */
export function transaction<T>(fn: () => T): T {
  return getDb().transaction(fn)();
}

/** 关闭连接（测试 / 优雅退出时调用） */
export function closeDb(): void {
  if (db) {
    db.close();
    db = undefined as unknown as Database.Database;
  }
}
