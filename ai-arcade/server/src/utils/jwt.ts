import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/index.js';

// ============================================================
//  JWT 工具 — 签发 & 验证
// ============================================================

export interface JwtPayload {
  userId: number;
  username: string;
}

/** 签发 JWT */
export function signToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: config.jwt.expiresIn as unknown as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, config.jwt.secret, options);
}

/** 验证 JWT，失败抛错 */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.secret) as JwtPayload;
}
