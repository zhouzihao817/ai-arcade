-- ============================================================
--  Migration 001: 为 games 表添加 model_route 列
--  用于多模型路由：smart / standard / cheap
--  幂等：通过 PRAGMA table_info 检查列是否已存在
-- ============================================================

-- SQLite 不支持 IF NOT EXISTS for ADD COLUMN，需在应用层检查
-- 此文件供 init.ts 读取并在 TS 层面做存在性判断
ALTER TABLE games ADD COLUMN model_route TEXT NOT NULL DEFAULT 'standard';
