import { queryOne, execute, transaction } from '../db/index.js';
import { config } from '../config/index.js';

// ============================================================
//  UserRepository — 用户表数据访问
// ============================================================

export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  coins: number;
  avatar_url: string | null;
  last_sign_in_date: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

/** 按用户名查找 */
export function findByUsername(username: string): UserRow | undefined {
  return queryOne<UserRow>('SELECT * FROM users WHERE username = ?', username);
}

/** 按 ID 查找 */
export function findById(id: number): UserRow | undefined {
  return queryOne<UserRow>('SELECT * FROM users WHERE id = ?', id);
}

/** 创建用户（注册），同时赠送初始积分并写入流水 */
export function createUser(
  username: string,
  passwordHash: string,
): UserRow {
  return transaction(() => {
    const result = execute(
      `INSERT INTO users (username, password_hash, coins) VALUES (?, ?, ?)`,
      username,
      passwordHash,
      config.registerBonusCoins,
    );

    const userId = Number(result.lastInsertRowid);

    // 写入注册赠送积分流水
    execute(
      `INSERT INTO coin_transactions (user_id, amount, type, reference_id, balance_after, remark)
       VALUES (?, ?, 'register_bonus', ?, ?, '注册赠送')`,
      userId,
      config.registerBonusCoins,
      null,
      config.registerBonusCoins,
    );

    return findById(userId)!;
  });
}

/** 更新登录时间 */
export function updateLoginTime(userId: number): void {
  execute(
    'UPDATE users SET last_login_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    userId,
  );
}

/** 更新签到日期 */
export function updateSignInDate(userId: number, date: string): void {
  execute(
    'UPDATE users SET last_sign_in_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    date,
    userId,
  );
}

/** 获取当前积分 */
export function getCoins(userId: number): number {
  const row = queryOne<{ coins: number }>(
    'SELECT coins FROM users WHERE id = ?',
    userId,
  );
  return row?.coins ?? 0;
}

/** 增减积分（原子操作，返回新余额） */
export function adjustCoins(
  userId: number,
  amount: number,
  type: string,
  referenceId: string | null,
  remark: string | null,
): number {
  return transaction(() => {
    const user = findById(userId);
    if (!user) throw new Error(`User ${userId} not found`);

    const newBalance = user.coins + amount;
    if (newBalance < 0) {
      throw new Error('INSUFFICIENT_COINS');
    }

    execute('UPDATE users SET coins = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', newBalance, userId);

    execute(
      `INSERT INTO coin_transactions (user_id, amount, type, reference_id, balance_after, remark)
       VALUES (?, ?, ?, ?, ?, ?)`,
      userId,
      amount,
      type,
      referenceId,
      newBalance,
      remark,
    );

    return newBalance;
  });
}
