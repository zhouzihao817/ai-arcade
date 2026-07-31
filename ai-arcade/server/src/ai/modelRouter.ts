import { config, ModelTier, ModelTierConfig } from '../config/index.js';
import { logger } from '../utils/logger.js';

// ============================================================
//  模型路由器 (Model Router)
//  根据 game.model_route 字段动态选择对应的模型配置
//  支持三层: smart(高智商) / standard(标准) / cheap(低成本)
//
//  扩展方式:
//  1. 新增分层: 在 config ModelTier 联合类型中添加，.env 配置对应前缀
//  2. 自定义路由: 在 games.model_route 字段填入分层名
//  3. 编程式覆盖: 调用 setTierOverride(gameId, tier) 临时切换
// ============================================================

/** 有效分层白名单 */
const VALID_TIERS: ModelTier[] = ['smart', 'standard', 'cheap'];

/** 运行时覆盖表（gameId → tier），优先级最高 */
const tierOverrides = new Map<string, ModelTier>();

/** 校验分层名是否合法 */
function isValidTier(tier: string): tier is ModelTier {
  return VALID_TIERS.includes(tier as ModelTier);
}

/**
 * 解析游戏的模型分层
 * 优先级: 运行时覆盖 > 数据库 model_route > 默认 standard
 */
export function resolveTier(
  gameId: string,
  dbModelRoute: string | null | undefined,
): ModelTier {
  // 1. 运行时覆盖（最高优先级）
  const override = tierOverrides.get(gameId);
  if (override) {
    return override;
  }

  // 2. 数据库配置
  if (dbModelRoute && isValidTier(dbModelRoute)) {
    return dbModelRoute;
  }

  // 3. 默认值
  return 'standard';
}

/**
 * 获取分层对应的模型配置
 * 包含 baseUrl / apiKey / model / maxTokens / temperature
 */
export function getTierConfig(tier: ModelTier): ModelTierConfig {
  return config.ai.tiers[tier];
}

/**
 * 判断某分层的 API Key 是否有效（非空且非占位符）
 */
export function isTierConfigured(tier: ModelTier): boolean {
  const cfg = getTierConfig(tier);
  const key = cfg.apiKey.trim();
  if (!key) return false;
  const placeholders = [
    'sk-your-api-key-here',
    'sk-your-smart-api-key',
    'sk-your-standard-api-key',
    'sk-your-cheap-api-key',
    'your-api-key',
    'xxx',
    'placeholder',
  ];
  return !placeholders.includes(key.toLowerCase());
}

/**
 * 运行时临时覆盖某游戏的模型分层
 * 用于 A/B 测试、临时降级等场景
 * 注意: 仅影响当前进程，重启后失效（持久化需更新数据库 model_route）
 */
export function setTierOverride(gameId: string, tier: ModelTier): void {
  tierOverrides.set(gameId, tier);
  logger.info(`Model tier override: ${gameId} → ${tier}`);
}

/** 清除运行时覆盖 */
export function clearTierOverride(gameId: string): void {
  tierOverrides.delete(gameId);
}

/**
 * 获取完整的模型路由信息（供日志 / 调试 / 前端展示）
 */
export function getRouteInfo(
  gameId: string,
  dbModelRoute: string | null | undefined,
): {
  tier: ModelTier;
  model: string;
  configured: boolean;
  overridden: boolean;
} {
  const overridden = tierOverrides.has(gameId);
  const tier = resolveTier(gameId, dbModelRoute);
  const cfg = getTierConfig(tier);
  return {
    tier,
    model: cfg.model,
    configured: isTierConfigured(tier),
    overridden,
  };
}
