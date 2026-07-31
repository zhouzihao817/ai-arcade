import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ApiError } from '../utils/ApiError.js';
import {
  getAllTags,
  getPublishedGames,
  getTagsForGame,
  findByGameId,
} from '../repositories/gameRepository.js';
import type { GameSummary, GameType, Tag } from '../../../shared/types.js';

// ============================================================
//  大厅路由 /api/lobby
//  游戏列表、搜索、标签筛选、游戏详情
// ============================================================

const router = Router();

// ---- 获取所有标签 ----
router.get(
  '/tags',
  asyncHandler(async (_req, res) => {
    const rows = getAllTags();
    const tags: Tag[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      icon: r.icon,
      sortOrder: r.sort_order,
    }));
    res.json(tags);
  }),
);

// ---- 获取游戏列表（支持搜索 + 标签筛选）----
// GET /api/lobby/games?search=侦探&tagId=1
router.get(
  '/games',
  asyncHandler(async (req, res) => {
    const search = (req.query.search as string | undefined)?.trim();
    const tagIdRaw = req.query.tagId as string | undefined;
    const tagId = tagIdRaw ? parseInt(tagIdRaw, 10) : undefined;

    const rows = getPublishedGames(search, tagId);

    // 批量加载标签（N+1 查询，MVP 阶段可接受；后续可优化为一次 JOIN）
    const games: GameSummary[] = rows.map((r) => {
      const tagRows = getTagsForGame(r.id);
      return {
        id: r.id,
        gameId: r.game_id,
        name: r.name,
        description: r.description,
        coverUrl: r.cover_url,
        costCoins: r.cost_coins,
        rating: r.rating,
        activePlayers: r.active_players,
        type: r.type as GameType,
        isHot: r.is_hot === 1,
        tags: tagRows.map((t) => ({
          id: t.id,
          name: t.name,
          icon: t.icon,
          sortOrder: t.sort_order,
        })),
      };
    });

    res.json(games);
  }),
);

// ---- 获取单个游戏详情 ----
router.get(
  '/games/:gameId',
  asyncHandler(async (req, res) => {
    const { gameId } = req.params;
    const game = findByGameId(gameId);

    if (!game || game.status !== 'published') {
      throw ApiError.notFound('GAME_NOT_FOUND', '游戏不存在或已下架');
    }

    const tagRows = getTagsForGame(game.id);

    res.json({
      id: game.id,
      gameId: game.game_id,
      name: game.name,
      description: game.description,
      coverUrl: game.cover_url,
      promptTemplate: game.prompt_template,
      promptVersion: game.prompt_version,
      costCoins: game.cost_coins,
      rating: game.rating,
      status: game.status,
      sortOrder: game.sort_order,
      type: game.type as GameType,
      isHot: game.is_hot === 1,
      activePlayers: 0,
      tags: tagRows.map((t) => ({
        id: t.id,
        name: t.name,
        icon: t.icon,
        sortOrder: t.sort_order,
      })),
    });
  }),
);

export default router;
