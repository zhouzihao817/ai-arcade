import rateLimit from 'express-rate-limit';

// ============================================================
//  速率限制 — 不同接口不同策略
// ============================================================

/** 通用 API 限制：每分钟 60 次 */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: '请求过于频繁，请稍后再试',
  },
});

/** 认证接口限制：防暴力破解，每分钟 10 次 */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: '登录/注册尝试过于频繁，请稍后再试',
  },
});

/** AI 对话限制：每分钟 20 次（大模型调用较慢） */
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: '对话请求过于频繁，请稍后再试',
  },
});
