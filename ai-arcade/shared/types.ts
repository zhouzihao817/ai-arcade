// ============================================================
//  AI Arcade — 前后端共享类型定义
//  前端 import 用于 DTO 类型标注，后端 import 用于校验
// ============================================================

// ---- 认证相关 ----
export interface RegisterRequest {
  username: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface UserProfile {
  id: number;
  username: string;
  coins: number;
  avatarUrl: string | null;
  createdAt: string;
}

// ---- 标签 ----
export interface Tag {
  id: number;
  name: string;
  icon: string | null;
  sortOrder: number;
}

// ---- 游戏 ----
/** 游戏类型枚举：AI(AI驱动游戏) | NORMAL(普通游戏) */
export type GameType = 'AI' | 'NORMAL';

export interface GameSummary {
  id: number;
  gameId: string;
  name: string;
  description: string;
  coverUrl: string | null;
  costCoins: number;
  rating: number;
  tags: Tag[];
  activePlayers: number;
  type: GameType;        // AI(AI驱动) | NORMAL(普通游戏)
  isHot: boolean;        // 是否热门游戏
}

export interface GameDetail extends GameSummary {
  promptTemplate: string;
  status: string;
  sortOrder: number;
}

// ---- 积分 ----
export interface CoinBalance {
  coins: number;
}

export interface CoinTransaction {
  id: number;
  amount: number;
  type: string;
  referenceId: string | null;
  balanceAfter: number;
  remark: string | null;
  createdAt: string;
}

// ---- 签到 ----
export interface CheckinResponse {
  checkinDate: string;
  consecutiveDays: number;
  rewardCoins: number;
  coinsAfter: number;
}

export interface CheckinStatus {
  checkedInToday: boolean;
  lastCheckinDate: string | null;
  consecutiveDays: number;
}

// ---- 游戏运行 ----
export interface StartGameRequest {
  gameId: string;
}

// ---- 游戏隐藏数值配置 ----
// 从 game_config JSON 解析而来，传递给前端初始化隐藏状态
export interface GameConfig {
  suspect_level?: number;
  suspect_level_max?: number;
  suspect_level_min?: number;
  [key: string]: unknown;
}

export interface StartGameResponse {
  sessionId: number;
  game: GameSummary;
  coinsAfter: number;
  gameConfig?: GameConfig;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface GameChatRequest {
  gameId: string;
  userMessage: string;
  history: ChatMessage[];
  sessionId: number;
}

export interface GameChatResponse {
  reply: string;
  coinsAfter: number;
}

// ---- 游戏记录 ----
export interface GameRecord {
  id: number;
  gameId: string;
  gameName: string;
  score: number;
  createdAt: string;
}

// ---- SSE 流式事件 ----
// 后端 /api/game/chat/stream 返回的 SSE 事件类型
// 前端通过 EventSource 或 fetch + ReadableStream 消费
export type SSEEvent =
  | { type: 'start'; gameId: string; gameName: string; modelTier: string }
  | { type: 'delta'; content: string }
  | {
      type: 'done';
      reply: string;
      coinsAfter: number;
      modelTier: string;
      modelName: string;
      tokensUsed: number;
    }
  | { type: 'error'; message: string };

// ---- 通用响应 ----
export interface ApiError {
  error: string;
  message: string;
}

// ---- 在线统计 ----
export interface GameStats {
  gameId: string;
  activePlayers: number;
  totalPlays: number;
}
