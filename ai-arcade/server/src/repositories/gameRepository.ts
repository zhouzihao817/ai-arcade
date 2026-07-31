import { queryAll, queryOne, execute } from '../db/index.js';

// ============================================================
//  GameRepository — 游戏表 + 标签 + 统计 数据访问
// ============================================================

export interface GameRow {
  id: number;
  game_id: string;
  name: string;
  description: string;
  cover_url: string | null;
  prompt_template: string;
  prompt_version: number;
  model_route: string;          // smart | standard | cheap
  game_config: string;          // 隐藏数值系统 JSON 配置（如 {"suspect_level": 100}）
  type: string;                 // NORMAL(普通游戏) | AI(AI驱动游戏)
  is_hot: number;               // 是否热门 (0/1)
  cost_coins: number;
  rating: number;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TagRow {
  id: number;
  name: string;
  icon: string | null;
  sort_order: number;
}

export interface GameWithStatsRow extends GameRow {
  active_players: number;
  total_plays: number;
}

// ---- 标签 ----

export function getAllTags(): TagRow[] {
  return queryAll<TagRow>('SELECT * FROM tags ORDER BY sort_order ASC, id ASC');
}

export function getTagsForGame(gameId: number): TagRow[] {
  return queryAll<TagRow>(
    `SELECT t.* FROM tags t
     JOIN game_tags gt ON gt.tag_id = t.id
     WHERE gt.game_id = ?
     ORDER BY t.sort_order ASC`,
    gameId,
  );
}

// ---- 游戏 ----

/** 获取所有已发布游戏（含统计），支持搜索 + 标签筛选 */
export function getPublishedGames(
  search?: string,
  tagId?: number,
): GameWithStatsRow[] {
  let sql = `
    SELECT g.*, COALESCE(s.active_players, 0) AS active_players,
           COALESCE(s.total_plays, 0) AS total_plays
    FROM games g
    LEFT JOIN game_stats s ON s.game_id = g.id
  `;
  const params: unknown[] = [];
  const conditions: string[] = ["g.status = 'published'"];

  if (search) {
    conditions.push('(g.name LIKE ? OR g.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  if (tagId) {
    sql += ' JOIN game_tags gt_filter ON gt_filter.game_id = g.id ';
    conditions.push('gt_filter.tag_id = ?');
    params.push(tagId);
  }

  sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' ORDER BY g.sort_order ASC, g.rating DESC';

  return queryAll<GameWithStatsRow>(sql, ...params);
}

/** 按 game_id (slug) 获取单个游戏详情 */
export function findByGameId(gameId: string): GameRow | undefined {
  return queryOne<GameRow>('SELECT * FROM games WHERE game_id = ?', gameId);
}

/** 按 主键 id 获取 */
export function findById(id: number): GameRow | undefined {
  return queryOne<GameRow>('SELECT * FROM games WHERE id = ?', id);
}

/** 获取游戏的 prompt_template（热更新场景直接查库） */
export function getPromptTemplate(gameId: string): string | undefined {
  const row = queryOne<{ prompt_template: string }>(
    'SELECT prompt_template FROM games WHERE game_id = ? AND status = ?',
    gameId,
    'published',
  );
  return row?.prompt_template;
}

/** 获取游戏的 model_route（模型路由） */
export function getModelRoute(gameId: string): string | undefined {
  const row = queryOne<{ model_route: string }>(
    'SELECT model_route FROM games WHERE game_id = ? AND status = ?',
    gameId,
    'published',
  );
  return row?.model_route;
}

// ---- 统计 ----

/** 增加总游玩次数 */
export function incrementTotalPlays(gameId: number): void {
  execute(
    `INSERT INTO game_stats (game_id, active_players, total_plays, updated_at)
     VALUES (?, 0, 1, CURRENT_TIMESTAMP)
     ON CONFLICT(game_id) DO UPDATE SET
       total_plays = total_plays + 1,
       updated_at = CURRENT_TIMESTAMP`,
    gameId,
  );
}

/** 增加活跃玩家计数（进入游戏时调用） */
export function incrementActivePlayers(gameId: number): void {
  execute(
    `INSERT INTO game_stats (game_id, active_players, total_plays, updated_at)
     VALUES (?, 1, 0, CURRENT_TIMESTAMP)
     ON CONFLICT(game_id) DO UPDATE SET
       active_players = active_players + 1,
       updated_at = CURRENT_TIMESTAMP`,
    gameId,
  );
}

/** 减少活跃玩家计数（退出游戏时调用） */
export function decrementActivePlayers(gameId: number): void {
  execute(
    `UPDATE game_stats SET
       active_players = MAX(active_players - 1, 0),
       updated_at = CURRENT_TIMESTAMP
     WHERE game_id = ?`,
    gameId,
  );
}
