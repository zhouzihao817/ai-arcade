// ============================================================
//  数据库初始化脚本 — 执行 schema + 迁移 + seed
//  用法: npm run db:init
// ============================================================

import { initSchema, getDb, queryAll } from './index.js';
import { runSeed } from './seed.js';
import { runMigrations } from './migrate.js';
import { config } from '../config/index.js';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

console.log('🔧 AI Arcade — 数据库初始化');
console.log(`   DB Path: ${config.db.path}`);

// 确保数据目录存在
const dir = dirname(config.db.path);
try {
  mkdirSync(dir, { recursive: true });
} catch {
  // 目录已存在则忽略
}

console.log('📄 执行 schema.sql ...');
initSchema();
console.log('   ✓ 建表完成');

console.log('🔄 执行数据库迁移 ...');
runMigrations();
console.log('   ✓ 迁移完成');

console.log('🌱 执行 seed 数据 ...');
runSeed();
console.log('   ✓ 种子数据写入完成');

console.log('\n✅ 数据库初始化成功！');
