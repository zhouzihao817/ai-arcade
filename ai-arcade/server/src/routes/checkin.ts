import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { doCheckin, getLastCheckin, findByUserAndDate } from '../repositories/checkinRepository.js';
import { getCoins } from '../repositories/userRepository.js';
import type { CheckinResponse, CheckinStatus } from '../../../shared/types.js';

// ============================================================
//  签到路由 /api/checkin
// ============================================================

const router = Router();

/** 获取当前日期字符串 YYYY-MM-DD（基于服务器时区） */
function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// ---- 执行每日签到 ----
router.post(
  '/',
  authRequired,
  asyncHandler(async (req, res) => {
    const userId = req.user!.userId;
    const today = getTodayStr();

    try {
      const checkin = doCheckin(userId, today);
      const coinsAfter = getCoins(userId);

      const response: CheckinResponse = {
        checkinDate: checkin.checkin_date,
        consecutiveDays: checkin.consecutive_days,
        rewardCoins: checkin.reward_coins,
        coinsAfter,
      };

      res.status(201).json(response);
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CHECKED_IN') {
        throw ApiError.conflict('ALREADY_CHECKED_IN', '今日已签到，明天再来吧！');
      }
      throw err;
    }
  }),
);

// ---- 查询签到状态 ----
router.get(
  '/status',
  authRequired,
  asyncHandler(async (req, res) => {
    const userId = req.user!.userId;
    const today = getTodayStr();

    const todayCheckin = findByUserAndDate(userId, today);
    const lastCheckin = getLastCheckin(userId);

    const status: CheckinStatus = {
      checkedInToday: !!todayCheckin,
      lastCheckinDate: lastCheckin?.checkin_date ?? null,
      consecutiveDays: lastCheckin?.consecutive_days ?? 0,
    };

    res.json(status);
  }),
);

export default router;
