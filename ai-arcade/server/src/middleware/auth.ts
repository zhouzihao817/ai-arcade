import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';

// ============================================================
//  JWT 鉴权中间件
//  用法: router.get('/protected', authRequired, handler)
// ============================================================

// 扩展 Express Request 类型，挂载当前用户
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/** 从 Authorization: Bearer <token> 提取并验证 JWT */
export function authRequired(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(ApiError.unauthorized());
  }

  const token = header.slice(7);
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(ApiError.unauthorized('Token 无效或已过期'));
  }
}

/** 可选鉴权 — 有 token 则挂载 user，无 token 也不报错 */
export function authOptional(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = verifyToken(token);
    } catch {
      // 静默忽略无效 token
    }
  }
  next();
}
