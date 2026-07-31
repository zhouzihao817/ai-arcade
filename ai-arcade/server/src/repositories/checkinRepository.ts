import { queryOne, execute, transaction } from '../db/index.js';
import { config } from '../config/index.js';
import { adjustCoins, updateSignInDate } from './userRepository.js';

// ============================================================
//  CheckinRepository — 每日签到
// ============================================================

export interface CheckinRow {
  id: number;
  user_id: number;
  checkin_date: string;
  consecutive_days: number;
  reward_coins: number;
  created_at: string;
}

/** 查找用户某日签到记录 */
export function findByUserAndDate(
  userId: number,
  date: string,
): CheckinRow | undefined {
  return queryOne<CheckinRow>(
    'SELECT * FROM daily_checkins WHERE user_id = ? AND checkin_date = ?',
    userId,
    date,
  );
}

/** 获取用户最近一次签到记录 */
export function getLastCheckin(userId: number): CheckinRow | undefined {
  return queryOne<CheckinRow>(
    'SELECT * FROM daily_checkins WHERE user_id = ? ORDER BY checkin_date DESC LIMIT 1',
    userId,
  );
}

/**
 * 执行签到 — 事务内完成：
 * 1. 判断是否已签到
 * 2. 计算连续天数
 * 3. 计算奖励（基础值 × 连续天数，封顶 7 天）
 * 4. 写入签到记录
 * 5. 增加积分 + 写流水
 * 6. 更新 users.last_sign_in_date
 */
export function doCheckin(
  userId: number,
  today: string,
): CheckinRow {
  return transaction(() => {
    // 1. 是否已签到
    const existing = findByUserAndDate(userId, today);
    if (existing) {
      throw new Error('ALREADY_CHECKED_IN');
    }

    // 2. 计算连续天数
    const lastCheckin = getLastCheckin(userId);
    let consecutiveDays = 1;

    if (lastCheckin) {
      const lastDate = new Date(lastCheckin.checkin_date + 'T00:00:00');
      const todayDate = new Date(today + 'T00:00:00');
      const diffDays = Math.round(
        (todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
      );

      if (diffDays === 1) {
        consecutiveDays = lastCheckin.consecutive_days + 1;
      }
    }

    // 连续天数封顶 7 天（第 7 天后不再增加倍率）
    const multiplier = Math.min(consecutiveDays, 7);
    const rewardCoins = config.checkinBaseCoins * multiplier;

    // 4. 写入签到记录
    execute(
      `INSERT INTO daily_checkins (user_id, checkin_date, consecutive_days, reward_coins)
       VALUES (?, ?, ?, ?)`,
      userId,
      today,
      consecutiveDays,
      rewardCoins,
    );

    // 5. 增加积分
    adjustCoins(userId, rewardCoins, 'checkin', today, `连续签到第 ${consecutiveDays} 天`);

    // 6. 更新用户签到日期
    updateSignInDate(userId, today);

    return findByUserAndDate(userId, today)!;
  });
}
