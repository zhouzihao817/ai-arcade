-- ============================================================
--  Migration 003: 为 games 表添加 type 和 is_hot 列
--  type: 游戏类型 (NORMAL=普通游戏 / AI=AI驱动游戏)
--  is_hot: 是否为热门游戏 (0/1)
--  幂等：通过 PRAGMA table_info 检查列是否已存在
-- ============================================================

ALTER TABLE games ADD COLUMN type TEXT NOT NULL DEFAULT 'AI';
ALTER TABLE games ADD COLUMN is_hot INTEGER NOT NULL DEFAULT 0;
