import { Router, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authRequired } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimit.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import {
  findByGameId,
  getTagsForGame,
  incrementActivePlayers,
  decrementActivePlayers,
  incrementTotalPlays,
} from '../repositories/gameRepository.js';
import {
  createSession,
  findSessionForUser,
  saveMessage,
  endSession,
} from '../repositories/sessionRepository.js';
import { adjustCoins, getCoins, findById } from '../repositories/userRepository.js';
import { getUserPlayCount } from '../repositories/gameRecordRepository.js';
import { gameChat, gameChatStream } from '../ai/aiService.js';
import type {
  StartGameRequest,
  StartGameResponse,
  GameChatRequest,
  GameChatResponse,
  GameSummary,
  GameType,
  GameConfig,
} from '../../../shared/types.js';

// ============================================================
//  游戏运行路由 /api/game
//  启动游戏（扣积分）+ 统一对话接口（流式 + 非流式）
// ============================================================

const router = Router();

// ---- 启动游戏（创建会话 + 扣积分 + 统计+1）----
router.post(
  '/start',
  authRequired,
  asyncHandler(async (req, res) => {
    const { gameId } = req.body as StartGameRequest;
    const userId = req.user!.userId;

    if (!gameId) {
      throw ApiError.badRequest('INVALID_INPUT', '缺少 gameId');
    }

    const game = findByGameId(gameId);
    if (!game || game.status !== 'published') {
      throw ApiError.notFound('GAME_NOT_FOUND', '游戏不存在或已下架');
    }

    // 扣积分（事务内原子完成，余额不足抛错）
    let coinsAfter: number;
    try {
      coinsAfter = adjustCoins(
        userId,
        -game.cost_coins,
        'game_cost',
        game.game_id,
        `启动游戏: ${game.name}`,
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'INSUFFICIENT_COINS') {
        throw ApiError.badRequest('INSUFFICIENT_COINS', '积分不足，无法启动游戏');
      }
      throw err;
    }

    // 创建会话
    const session = createSession(userId, game.id);

    // 统计 +1
    incrementActivePlayers(game.id);
    incrementTotalPlays(game.id);

    // 组装 GameSummary
    const tagRows = getTagsForGame(game.id);
    const gameSummary: GameSummary = {
      id: game.id,
      gameId: game.game_id,
      name: game.name,
      description: game.description,
      coverUrl: game.cover_url,
      costCoins: game.cost_coins,
      rating: game.rating,
      activePlayers: 0,
      type: game.type as GameType,
      isHot: game.is_hot === 1,
      tags: tagRows.map((t) => ({
        id: t.id,
        name: t.name,
        icon: t.icon,
        sortOrder: t.sort_order,
      })),
    };

    // 解析 game_config JSON（隐藏数值系统配置）
    let gameConfig: GameConfig | undefined;
    try {
      gameConfig = game.game_config ? JSON.parse(game.game_config) : undefined;
    } catch {
      gameConfig = undefined;
    }

    const response: StartGameResponse = {
      sessionId: session.id,
      game: gameSummary,
      coinsAfter,
      gameConfig,
    };

    logger.info(`User ${userId} started game ${gameId}, session ${session.id}`);
    res.status(201).json(response);
  }),
);

// ---- 统一游戏对话接口（非流式）----
// POST /api/game/chat  { gameId, userMessage, history, sessionId }
router.post(
  '/chat',
  authRequired,
  chatLimiter,
  asyncHandler(async (req, res) => {
    const { gameId, userMessage, history, sessionId } = req.body as GameChatRequest;
    const userId = req.user!.userId;

    // ---- 参数校验 ----
    if (!gameId || !userMessage || !sessionId) {
      throw ApiError.badRequest('INVALID_INPUT', '缺少 gameId / userMessage / sessionId');
    }

    // ---- 校验游戏 & 会话 ----
    const { game, session } = validateGameSession(gameId, sessionId, userId);

    // ---- 保存用户消息 ----
    saveMessage(sessionId, 'user', userMessage);

    // ---- 收集上下文信息 ----
    const gameTags = getTagsForGame(game.id);
    const user = findById(userId)!;
    const playCount = getUserPlayCount(userId, game.id);

    // ---- 调用 AI 服务（插值 → 截断 → 路由 → 调用）----
    const aiResult = await gameChat({
      game,
      gameTags,
      userName: user.username,
      userScore: user.coins,
      playCount,
      history: history || [],
      userMessage,
    });

    // ---- 保存 AI 回复 ----
    saveMessage(sessionId, 'assistant', aiResult.reply, aiResult.tokensUsed);

    // ---- 返回 ----
    const coinsAfter = getCoins(userId);

    const response: GameChatResponse = {
      reply: aiResult.reply,
      coinsAfter,
    };

    res.json(response);
  }),
);

// ---- 统一游戏对话接口（SSE 流式）----
// POST /api/game/chat/stream  { gameId, userMessage, history, sessionId }
// 返回 SSE 流: data: {"type":"delta","content":"你"}  data: {"type":"done",...}
router.post(
  '/chat/stream',
  authRequired,
  chatLimiter,
  asyncHandler(async (req, res) => {
    const { gameId, userMessage, history, sessionId } = req.body as GameChatRequest;
    const userId = req.user!.userId;

    // ---- 参数校验 ----
    if (!gameId || !userMessage || !sessionId) {
      throw ApiError.badRequest('INVALID_INPUT', '缺少 gameId / userMessage / sessionId');
    }

    // ---- 校验游戏 & 会话 ----
    const { game, session } = validateGameSession(gameId, sessionId, userId);

    // ---- 保存用户消息 ----
    saveMessage(sessionId, 'user', userMessage);

    // ---- 收集上下文信息 ----
    const gameTags = getTagsForGame(game.id);
    const user = findById(userId)!;
    const playCount = getUserPlayCount(userId, game.id);

    // ---- 设置 SSE 响应头 ----
    setupSSEHeaders(res);

    // ---- 发送开始事件 ----
    sendSSEEvent(res, 'start', {
      gameId: game.game_id,
      gameName: game.name,
      modelTier: '', // 稍后在 done 事件中返回
    });

    // ---- 调用 AI 流式服务 ----
    try {
      const aiResult = await gameChatStream(
        {
          game,
          gameTags,
          userName: user.username,
          userScore: user.coins,
          playCount,
          history: history || [],
          userMessage,
        },
        (delta) => {
          // 每收到一个 token 片段，发送 delta 事件
          sendSSEEvent(res, 'delta', { content: delta });
        },
      );

      // ---- 保存完整 AI 回复 ----
      saveMessage(sessionId, 'assistant', aiResult.reply, aiResult.tokensUsed);

      // ---- 发送结束事件 ----
      const coinsAfter = getCoins(userId);
      sendSSEEvent(res, 'done', {
        reply: aiResult.reply,
        coinsAfter,
        modelTier: aiResult.modelTier,
        modelName: aiResult.modelName,
        tokensUsed: aiResult.tokensUsed,
      });
    } catch (err) {
      logger.error('SSE stream error:', (err as Error).message);
      sendSSEEvent(res, 'error', {
        message: 'AI 回复生成失败，请重试',
      });
    } finally {
      res.end();
    }
  }),
);

// ---- 结束游戏会话 ----
router.post(
  '/end',
  authRequired,
  asyncHandler(async (req, res) => {
    const { sessionId } = req.body as { sessionId: number };
    const userId = req.user!.userId;

    if (!sessionId) {
      throw ApiError.badRequest('INVALID_INPUT', '缺少 sessionId');
    }

    const session = findSessionForUser(sessionId, userId);
    if (!session) {
      throw ApiError.notFound('SESSION_NOT_FOUND', '游戏会话不存在或无权访问');
    }

    if (session.status === 'active') {
      endSession(sessionId);
      decrementActivePlayers(session.game_id);
    }

    res.json({ success: true });
  }),
);

// ============================================================
//  辅助函数
// ============================================================

/** 校验游戏存在 + 会话归属，返回 game 和 session */
function validateGameSession(gameId: string, sessionId: number, userId: number) {
  const game = findByGameId(gameId);
  if (!game || game.status !== 'published') {
    throw ApiError.notFound('GAME_NOT_FOUND', '游戏不存在或已下架');
  }

  const session = findSessionForUser(sessionId, userId);
  if (!session) {
    throw ApiError.notFound('SESSION_NOT_FOUND', '游戏会话不存在或无权访问');
  }
  if (session.status === 'ended') {
    throw ApiError.badRequest('SESSION_ENDED', '该游戏会话已结束');
  }

  return { game, session };
}

/** 设置 SSE 响应头 */
function setupSSEHeaders(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // 禁用 Nginx 缓冲
  res.flushHeaders();
}

/** 发送一个 SSE 事件 */
function sendSSEEvent(res: Response, type: string, data: Record<string, unknown>): void {
  const payload = JSON.stringify({ type, ...data });
  res.write(`data: ${payload}\n\n`);
}

export default router;
