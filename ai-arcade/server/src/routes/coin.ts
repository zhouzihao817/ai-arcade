import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { getCoins } from '../repositories/userRepository.js';
import { getTransactions } from '../repositories/coinRepository.js';
import type { CoinBalance } from '../../../shared/types.js';

// ============================================================
//  积分路由 /api/coins
//  查询余额 + 查询流水
// ============================================================

const router = Router();

// ---- 查询当前积分 ----
router.get(
  '/balance',
  authRequired,
  asyncHandler(async (req, res) => {
    const coins = getCoins(req.user!.userId);
    const response: CoinBalance = { coins };
    res.json(response);
  }),
);

// ---- 查询积分流水（分页）----
// GET /api/coins/transactions?page=1&pageSize=20
router.get(
  '/transactions',
  authRequired,
  asyncHandler(async (req, res) => {
    const userId = req.user!.userId;
    const page = parseInt((req.query.page as string) || '1', 10);
    const pageSize = parseInt((req.query.pageSize as string) || '20', 10);

    const result = getTransactions(userId, page, pageSize);
    res.json(result);
  }),
);

export default router;
