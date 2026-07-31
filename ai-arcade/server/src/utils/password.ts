import bcrypt from 'bcryptjs';

// ============================================================
//  密码工具 — bcrypt 哈希 & 校验
// ============================================================

const SALT_ROUNDS = 10;

/** 哈希明文密码 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** 校验明文密码与哈希是否匹配 */
export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
