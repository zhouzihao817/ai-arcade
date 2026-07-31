import { logger } from '../utils/logger.js';
import type { ChatMessage } from '../../../shared/types.js';
import type { GameRow, TagRow } from '../repositories/gameRepository.js';
import { renderPrompt, buildDefaultVariables, buildConfigVariables } from './promptEngine.js';
import { resolveTier, getTierConfig, getRouteInfo } from './modelRouter.js';
import { buildMessages } from './contextManager.js';
import { chat as aiChat, chatStream as aiChatStream } from './aiProxy.js';

// ============================================================
//  AI 服务层 (AI Service) — 高级编排器
//  将四个子系统串联:
//   1. promptEngine  — 模板变量插值
//   2. contextManager — 历史截断
//   3. modelRouter    — 模型路由
//   4. aiProxy        — 底层调用（流式 / 非流式）
//
//  调用方只需提供: game 元数据 + 用户信息 + history + userMessage
//  服务层自动完成: 插值 → 截断 → 路由 → 调用
// ============================================================

/** AI 服务调用参数 */
export interface AiServiceParams {
  game: GameRow;
  gameTags: TagRow[];           // 用于提取 game_type
  userName: string;
  userScore: number;
  playCount: number;
  history: ChatMessage[];
  userMessage: string;
}

/** 非流式调用结果 */
export interface AiServiceResult {
  reply: string;
  tokensUsed: number;
  modelTier: string;
  modelName: string;
}

/** 流式回调：每收到一个 token 片段调用 */
export type StreamCallback = (delta: string) => void;

/**
 * 非流式调用 — 等待完整回复
 * 完整流程: 插值 → 截断 → 路由 → 调用
 */
export async function gameChat(params: AiServiceParams): Promise<AiServiceResult> {
  const { systemPrompt, messages, routeInfo } = prepareContext(params);

  logger.info(
    `AI chat: game=${params.game.game_id}, tier=${routeInfo.tier}, model=${routeInfo.model}, ` +
    `history=${params.history.length} msgs, estTokens=${estimateFromMessages(messages)}`,
  );

  const result = await aiChat({
    tierConfig: getTierConfig(routeInfo.tier),
    messages,
  });

  return {
    reply: result.content,
    tokensUsed: result.tokensUsed,
    modelTier: routeInfo.tier,
    modelName: routeInfo.model,
  };
}

/**
 * SSE 流式调用 — 逐 token 回调
 * 完整流程: 插值 → 截断 → 路由 → 流式调用
 * 每收到一个 token 片段就调用 onDelta，调用方负责写入 SSE 响应
 */
export async function gameChatStream(
  params: AiServiceParams,
  onDelta: StreamCallback,
): Promise<AiServiceResult> {
  const { systemPrompt, messages, routeInfo } = prepareContext(params);

  logger.info(
    `AI stream: game=${params.game.game_id}, tier=${routeInfo.tier}, model=${routeInfo.model}, ` +
    `history=${params.history.length} msgs, estTokens=${estimateFromMessages(messages)}`,
  );

  const result = await aiChatStream(
    {
      tierConfig: getTierConfig(routeInfo.tier),
      messages,
    },
    onDelta,
  );

  return {
    reply: result.content,
    tokensUsed: result.tokensUsed,
    modelTier: routeInfo.tier,
    modelName: routeInfo.model,
  };
}

// ---- 内部辅助 ----

/** 准备调用上下文：插值 + 截断 + 路由 */
function prepareContext(params: AiServiceParams): {
  systemPrompt: string;
  messages: ChatMessage[];
  routeInfo: ReturnType<typeof getRouteInfo>;
} {
  const { game, gameTags, userName, userScore, playCount, history, userMessage } = params;

  // 1. Prompt 模板插值
  const gameType = gameTags[0]?.name ?? '互动';
  const variables = {
    ...buildDefaultVariables({
      gameName: game.name,
      gameId: game.game_id,
      gameType,
      userName,
      userScore,
      playCount,
    }),
    // 注入 game_config 隐藏数值变量（如 {{suspect_level}}）
    ...buildConfigVariables(game.game_config),
  };
  const systemPrompt = renderPrompt(game.prompt_template, variables);

  // 2. 上下文截断 + 组装 messages
  const { messages, estimatedTokens } = buildMessages(systemPrompt, history, userMessage);

  // 3. 模型路由
  const routeInfo = getRouteInfo(game.game_id, game.model_route);

  logger.debug(
    `Context prepared: game=${game.game_id}, promptVars injected, ` +
    `history truncated to ${messages.length - 1} msgs (est ${estimatedTokens} tokens), ` +
    `tier=${routeInfo.tier}(${routeInfo.model})`,
  );

  return { systemPrompt, messages, routeInfo };
}

/** 从 messages 估算 token 数（简化版） */
function estimateFromMessages(messages: ChatMessage[]): number {
  return messages.reduce((sum, m) => {
    const chinese = (m.content.match(/[\u4e00-\u9fff]/g) || []).length;
    const other = m.content.length - chinese;
    return sum + Math.ceil(chinese / 1.5 + other / 4);
  }, 0);
}
