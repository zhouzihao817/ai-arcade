import { queryOne, execute, queryAll } from '../db/index.js';

// ============================================================
//  SessionRepository — 游戏会话 + 聊天消息 数据访问
// ============================================================

export interface SessionRow {
  id: number;
  user_id: number;
  game_id: number;
  status: string;
  started_at: string;
  ended_at: string | null;
}

export interface MessageRow {
  id: number;
  session_id: number;
  role: string;
  content: string;
  tokens_used: number;
  created_at: string;
}

/** 创建游戏会话 */
export function createSession(userId: number, gameId: number): SessionRow {
  const result = execute(
    'INSERT INTO game_sessions (user_id, game_id) VALUES (?, ?)',
    userId,
    gameId,
  );
  return findSessionById(Number(result.lastInsertRowid))!;
}

/** 按 ID 查找会话 */
export function findSessionById(id: number): SessionRow | undefined {
  return queryOne<SessionRow>('SELECT * FROM game_sessions WHERE id = ?', id);
}

/** 校验会话归属（防越权） */
export function findSessionForUser(
  sessionId: number,
  userId: number,
): SessionRow | undefined {
  return queryOne<SessionRow>(
    'SELECT * FROM game_sessions WHERE id = ? AND user_id = ?',
    sessionId,
    userId,
  );
}

/** 结束会话 */
export function endSession(sessionId: number): void {
  execute(
    "UPDATE game_sessions SET status = 'ended', ended_at = CURRENT_TIMESTAMP WHERE id = ?",
    sessionId,
  );
}

/** 保存一条聊天消息 */
export function saveMessage(
  sessionId: number,
  role: string,
  content: string,
  tokensUsed = 0,
): void {
  execute(
    'INSERT INTO chat_messages (session_id, role, content, tokens_used) VALUES (?, ?, ?, ?)',
    sessionId,
    role,
    content,
    tokensUsed,
  );
}

/** 获取会话的全部消息（按时间正序） */
export function getMessages(sessionId: number): MessageRow[] {
  return queryAll<MessageRow>(
    'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC',
    sessionId,
  );
}
