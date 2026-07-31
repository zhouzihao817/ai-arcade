import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

// ============================================================
//  统一错误处理中间件
//  必须放在所有路由之后注册（4 参数签名）
// ============================================================

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    // 已知业务错误
    res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
    return;
  }

  // 未知错误
  logger.error('Unhandled error:', err.message, err.stack);
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: '服务器内部错误',
  });
}

/** 捕获 async 路由中的 reject，转交 errorHandler */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
