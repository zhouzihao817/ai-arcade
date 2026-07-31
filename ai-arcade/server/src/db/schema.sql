-- ============================================================
--  AI Arcade — 数据库 Schema（SQLite，PostgreSQL 兼容）
--  注意：SQLite 没有 BOOLEAN，用 INTEGER 0/1 表示
--  迁移到 PostgreSQL 时仅需去掉 AUTOINCREMENT、改 SERIAL
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ---- 1. 用户表 ----
-- 注册即赠送 1000 积分；last_sign_in_date 用于判断当日是否已签到
CREATE TABLE IF NOT EXISTS users (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  username          TEXT    NOT NULL UNIQUE,
  password_hash     TEXT    NOT NULL,
  coins             INTEGER NOT NULL DEFAULT 1000,
  avatar_url        TEXT,
  last_sign_in_date DATE,
  last_login_at     TIMESTAMP,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---- 2. 标签表 ----
CREATE TABLE IF NOT EXISTS tags (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  icon       TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ---- 3. 游戏表 ----
-- prompt_template 存入数据库，支持后台动态修改 & 热更新
-- prompt_version 用于乐观锁 / 变更追踪
-- model_route 指定模型分层: smart | standard | cheap
CREATE TABLE IF NOT EXISTS games (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id         TEXT    NOT NULL UNIQUE,            -- slug: 'detective-mystery'
  name            TEXT    NOT NULL,
  description     TEXT,
  cover_url       TEXT,
  prompt_template TEXT    NOT NULL DEFAULT '',        -- System Prompt 模板（支持 {{变量}} 插值）
  prompt_version  INTEGER NOT NULL DEFAULT 1,
  model_route     TEXT    NOT NULL DEFAULT 'standard', -- smart | standard | cheap
  game_config     TEXT    NOT NULL DEFAULT '{}',       -- 隐藏数值系统 JSON 配置（如 suspect_level）
  type            TEXT    NOT NULL DEFAULT 'AI',       -- NORMAL(普通游戏) | AI(AI驱动游戏)
  is_hot          INTEGER NOT NULL DEFAULT 0,           -- 是否热门 (0/1)
  cost_coins      INTEGER NOT NULL DEFAULT 10,
  rating          REAL    NOT NULL DEFAULT 0,
  status          TEXT    NOT NULL DEFAULT 'published',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---- 4. 游戏-标签 多对多 ----
CREATE TABLE IF NOT EXISTS game_tags (
  game_id INTEGER NOT NULL,
  tag_id  INTEGER NOT NULL,
  PRIMARY KEY (game_id, tag_id),
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id)  REFERENCES tags(id)  ON DELETE CASCADE
);

-- ---- 5. 积分流水 ----
-- 每次变动留痕；balance_after 冗余存储，便于对账
CREATE TABLE IF NOT EXISTS coin_transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  amount        INTEGER NOT NULL,          -- 正=获得，负=消耗
  type          TEXT    NOT NULL,           -- register_bonus | game_cost | checkin | reward
  reference_id  TEXT,                       -- 关联 game_id / 签到日期等
  balance_after INTEGER NOT NULL,
  remark        TEXT,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ---- 6. 每日签到 ----
CREATE TABLE IF NOT EXISTS daily_checkins (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL,
  checkin_date     DATE    NOT NULL,
  consecutive_days INTEGER NOT NULL DEFAULT 1,
  reward_coins     INTEGER NOT NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, checkin_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ---- 7. 游戏会话 ----
-- 一次启动一个游戏 = 一个 session
CREATE TABLE IF NOT EXISTS game_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  game_id    INTEGER NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'active',  -- active | ended
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at   TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id)  ON DELETE CASCADE
);

-- ---- 8. 聊天消息 ----
-- 游戏对话历史；history 回传时后端可校验/补全
CREATE TABLE IF NOT EXISTS chat_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id  INTEGER NOT NULL,
  role        TEXT    NOT NULL,            -- user | assistant | system
  content     TEXT    NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
);

-- ---- 9. 游戏记录表（单局得分/消耗积分）----
-- 为全局排行榜 & 个人游玩历史服务
CREATE TABLE IF NOT EXISTS game_records (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  game_id    INTEGER NOT NULL,
  score      INTEGER NOT NULL DEFAULT 0,   -- 本局得分（正）/ 消耗积分（负）
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- ---- 10. 游戏在线统计 ----
-- 进程内 Map 实时维护，定时回写此表
CREATE TABLE IF NOT EXISTS game_stats (
  game_id        INTEGER PRIMARY KEY,
  active_players INTEGER NOT NULL DEFAULT 0,
  total_plays    INTEGER NOT NULL DEFAULT 0,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- ===== 索引 =====
CREATE INDEX IF NOT EXISTS idx_games_name        ON games(name);
CREATE INDEX IF NOT EXISTS idx_games_status      ON games(status);
CREATE INDEX IF NOT EXISTS idx_coin_tx_user      ON coin_transactions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_checkins_user     ON daily_checkins(user_id, checkin_date);
CREATE INDEX IF NOT EXISTS idx_sessions_user     ON game_sessions(user_id, game_id);
CREATE INDEX IF NOT EXISTS idx_messages_session  ON chat_messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_records_user      ON game_records(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_records_game      ON game_records(game_id, score DESC);
