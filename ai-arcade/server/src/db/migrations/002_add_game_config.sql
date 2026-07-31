-- ============================================================
--  Migration 002: 为 games 表添加 game_config 列
--  存储游戏隐藏数值系统的 JSON 配置（如嫌疑人心理防线等）
--  幂等：通过 PRAGMA table_info 检查列是否已存在
-- ============================================================

-- SQLite 不支持 IF NOT EXISTS for ADD COLUMN，需在应用层检查
-- 此文件供 migrate.ts 读取并在 TS 层面做存在性判断
ALTER TABLE games ADD COLUMN game_config TEXT NOT NULL DEFAULT '{}';
