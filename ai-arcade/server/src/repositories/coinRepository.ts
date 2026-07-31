import { queryAll } from '../db/index.js';
import type { CoinTransaction } from '../../../shared/types.js';

// ============================================================
//  CoinRepository — 积分流水查询
//  写入操作在 userRepository.adjustCoins 中完成（保证事务原子性）
// ============================================================

// 数据库返回的原始行（snake_case）
interface CoinTxRow {
  id: number;
  amount: number;
  type: string;
  reference_id: string | null;
  balance_after: number;
  remark: string | null;
  created_at: string;
}

/** 查询用户积分流水（分页） */
export function getTransactions(
  userId: number,
  page = 1,
  pageSize = 20,
): { items: CoinTransaction[]; total: number } {
  const offset = (page - 1) * pageSize;

  const rows = queryAll<CoinTxRow>(
    `SELECT id, amount, type, reference_id, balance_after, remark, created_at
     FROM coin_transactions
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    userId,
    pageSize,
    offset,
  );

  // snake_case → camelCase 映射
  const items: CoinTransaction[] = rows.map((row) => ({
    id: row.id,
    amount: row.amount,
    type: row.type,
    referenceId: row.reference_id,
    balanceAfter: row.balance_after,
    remark: row.remark,
    createdAt: row.created_at,
  }));

  const countRow = queryAll<{ count: number }>(
    'SELECT COUNT(*) as count FROM coin_transactions WHERE user_id = ?',
    userId,
  );
  const total = countRow[0]?.count ?? 0;

  return { items, total };
}
