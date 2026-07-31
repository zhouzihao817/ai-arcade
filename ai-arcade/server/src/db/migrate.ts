// ============================================================
//  数据库迁移管理
//  每个迁移对应 migrations/ 下的一个 .sql 文件
//  执行前检查列/表是否已存在，保证幂等
// ============================================================

import { getDb } from './index.js';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** 检查表中某列是否已存在 */
function columnExists(table: string, column: string): boolean {
  const rows = getDb().prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((r) => r.name === column);
}

interface Migration {
  id: string;
  description: string;
  file: string;
  check: () => boolean; // 返回 true 表示该迁移已完成（跳过）
  apply: () => void;
}

const migrations: Migration[] = [
  {
    id: '001_add_model_route',
    description: '为 games 表添加 model_route 列',
    file: '001_add_model_route.sql',
    check: () => columnExists('games', 'model_route'),
    apply: () => {
      const sqlPath = resolve(__dirname, 'migrations', '001_add_model_route.sql');
      const sql = readFileSync(sqlPath, 'utf-8');
      getDb().exec(sql);
    },
  },
  {
    id: '002_add_game_config',
    description: '为 games 表添加 game_config 列（隐藏数值系统 JSON 配置）',
    file: '002_add_game_config.sql',
    check: () => columnExists('games', 'game_config'),
    apply: () => {
      const sqlPath = resolve(__dirname, 'migrations', '002_add_game_config.sql');
      const sql = readFileSync(sqlPath, 'utf-8');
      getDb().exec(sql);
    },
  },
  {
    id: '003_add_type_and_ishot',
    description: '为 games 表添加 type 和 is_hot 列（多维度筛选）',
    file: '003_add_type_and_ishot.sql',
    check: () => columnExists('games', 'type') && columnExists('games', 'is_hot'),
    apply: () => {
      const sqlPath = resolve(__dirname, 'migrations', '003_add_type_and_ishot.sql');
      const sql = readFileSync(sqlPath, 'utf-8');
      getDb().exec(sql);
    },
  },
];

/** 执行所有待执行的迁移（幂等） */
export function runMigrations(): void {
  for (const migration of migrations) {
    if (migration.check()) {
      logger.debug(`Migration ${migration.id} already applied, skipping`);
      continue;
    }

    try {
      migration.apply();
      logger.info(`  + Migration ${migration.id}: ${migration.description}`);
    } catch (err) {
      logger.error(`  ✗ Migration ${migration.id} failed:`, (err as Error).message);
      throw err;
    }
  }
}
