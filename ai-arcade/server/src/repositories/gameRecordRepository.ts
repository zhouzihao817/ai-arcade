import { execute, queryAll, queryOne } from '../db/index.js';

// ============================================================
//  GameRecordRepository — 单局游戏记录（排行榜 & 历史）
// ============================================================

export interface GameRecordRow {
  id: number;
  user_id: number;
  game_id: number;
  score: number;
  created_at: string;
}

export interface LeaderboardRow {
  rank: number;
  user_id: number;
  username: string;
  game_id: number;
  game_name: string;
  score: number;
  created_at: string;
}

/** 写入一局游戏记录 */
export function createRecord(
  userId: number,
  gameId: number,
  score: number,
): void {
  execute(
    'INSERT INTO game_records (user_id, game_id, score) VALUES (?, ?, ?)',
    userId,
    gameId,
    score,
  );
}

/** 某游戏的全局排行榜 Top N */
export function getGameLeaderboard(gameId: number, limit = 10): LeaderboardRow[] {
  return queryAll<LeaderboardRow>(
    `SELECT
       ROW_NUMBER() OVER (ORDER BY gr.score DESC) AS rank,
       gr.user_id,
       u.username,
       gr.game_id,
       g.name AS game_name,
       gr.score,
       gr.created_at
     FROM game_records gr
     JOIN users u ON u.id = gr.user_id
     JOIN games g ON g.id = gr.game_id
     WHERE gr.game_id = ?
     ORDER BY gr.score DESC
     LIMIT ?`,
    gameId,
    limit,
  );
}

/** 用户的游玩历史（最近 N 条） */
export function getUserHistory(userId: number, limit = 20): GameRecordRow[] {
  return queryAll<GameRecordRow>(
    `SELECT gr.*
     FROM game_records gr
     WHERE gr.user_id = ?
     ORDER BY gr.created_at DESC
     LIMIT ?`,
    userId,
    limit,
  );
}

/** 用户在某游戏的总游玩次数 */
export function getUserPlayCount(userId: number, gameId: number): number {
  const row = queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM game_records WHERE user_id = ? AND game_id = ?',
    userId,
    gameId,
  );
  return row?.count ?? 0;
}
