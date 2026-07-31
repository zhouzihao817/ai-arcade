import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import {
  findByUsername,
  createUser,
  updateLoginTime,
  findById,
} from '../repositories/userRepository.js';
import type { RegisterRequest, LoginRequest, AuthResponse, UserProfile } from '../../../shared/types.js';

// ============================================================
//  认证路由 /api/auth
// ============================================================

const router = Router();

// ---- 注册 ----
router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body as RegisterRequest;

    // 参数校验
    if (!username || !password) {
      throw ApiError.badRequest('INVALID_INPUT', '用户名和密码不能为空');
    }
    if (username.length < 2 || username.length > 20) {
      throw ApiError.badRequest('INVALID_INPUT', '用户名长度需在 2-20 之间');
    }
    if (password.length < 6) {
      throw ApiError.badRequest('INVALID_INPUT', '密码长度至少 6 位');
    }

    // 检查重名
    if (findByUsername(username)) {
      throw ApiError.conflict('USERNAME_EXISTS', '该用户名已被注册');
    }

    // 创建用户（事务内赠送初始积分）
    const passwordHash = await hashPassword(password);
    const user = createUser(username, passwordHash);

    const token = signToken({ userId: user.id, username: user.username });

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      coins: user.coins,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at,
    };

    const response: AuthResponse = { token, user: profile };
    res.status(201).json(response);
  }),
);

// ---- 登录 ----
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body as LoginRequest;

    if (!username || !password) {
      throw ApiError.badRequest('INVALID_INPUT', '用户名和密码不能为空');
    }

    const user = findByUsername(username);
    if (!user) {
      throw ApiError.unauthorized('用户名或密码错误');
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      throw ApiError.unauthorized('用户名或密码错误');
    }

    // 更新登录时间
    updateLoginTime(user.id);

    const token = signToken({ userId: user.id, username: user.username });

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      coins: user.coins,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at,
    };

    const response: AuthResponse = { token, user: profile };
    res.json(response);
  }),
);

// ---- 获取当前用户信息（用于刷新页面恢复登录态）----
router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const user = findById(req.user!.userId);
    if (!user) {
      throw ApiError.notFound('USER_NOT_FOUND', '用户不存在');
    }

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      coins: user.coins,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at,
    };

    res.json(profile);
  }),
);

export default router;
