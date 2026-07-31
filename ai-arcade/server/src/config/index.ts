import dotenv from 'dotenv';
dotenv.config();

// ============================================================
//  环境变量集中读取 & 校验
//  所有模块从这里取配置，不直接读 process.env
// ============================================================

function required(key: string, fallback?: string): string {
  const val = process.env[key] ?? fallback;
  if (val === undefined) {
    throw new Error(`[Config] Missing required env: ${key}`);
  }
  return val;
}

function int(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? fallback : n;
}

function float(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = parseFloat(raw);
  return Number.isNaN(n) ? fallback : n;
}

// ---- 单层模型配置 ----
export interface ModelTierConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

// ---- 模型分层定义 ----
export type ModelTier = 'smart' | 'standard' | 'cheap';

function readTier(prefix: string, fallbackModel: string): ModelTierConfig {
  return {
    baseUrl: process.env[`${prefix}_BASE_URL`] || 'https://api.openai.com/v1',
    apiKey: process.env[`${prefix}_API_KEY`] || '',
    model: process.env[`${prefix}_MODEL`] || fallbackModel,
    maxTokens: int(`${prefix}_MAX_TOKENS`, 2048),
    temperature: float(`${prefix}_TEMPERATURE`, 0.8),
  };
}

export const config = {
  port: int('PORT', 3001),

  jwt: {
    secret: required('JWT_SECRET', 'ai-arcade-dev-secret-change-me'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  db: {
    path: process.env.DB_PATH || './data/arcade.db',
  },

  registerBonusCoins: int('REGISTER_BONUS_COINS', 1000),
  checkinBaseCoins: int('CHECKIN_BASE_COINS', 50),

  // 多模型路由：三层配置
  ai: {
    tiers: {
      smart: readTier('AI_SMART', 'gpt-4o'),
      standard: readTier('AI_STANDARD', 'gpt-4o-mini'),
      cheap: readTier('AI_CHEAP', 'gpt-4o-mini'),
    } as Record<ModelTier, ModelTierConfig>,
    // 上下文管理：传给大模型的最大对话轮数（1 轮 = user + assistant）
    maxHistoryRounds: int('AI_MAX_HISTORY_ROUNDS', 10),
  },

  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim()),
} as const;

export type AppConfig = typeof config;
