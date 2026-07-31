import { config } from '../config/index.js';
import type { ChatMessage } from '../../../shared/types.js';

// ============================================================
//  上下文管理器 (Context Manager)
//  控制传给大模型的对话历史长度，防止 Token 超限
//
//  策略:
//  1. 保留最近 N 轮对话（1 轮 = 1 条 user + 1 条 assistant）
//  2. system 消息总是保留（由 aiProxy 单独处理，不在此截断）
//  3. 截断时保留最早的完整轮次，丢弃更早的
//  4. 可选: 估算 Token 数，双重保护
// ============================================================

/** 单条消息的粗略 Token 估算（中文约 1.5 字/token，英文约 4 字/token） */
function estimateTokens(text: string): number {
  // 简化估算: 中文字符按 1.5 倍计算，其他按 4 字/token
  const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 1.5 + otherChars / 4);
}

/** 估算一组消息的总 Token 数 */
export function estimateMessagesTokens(messages: ChatMessage[]): number {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content), 0);
}

/**
 * 截断对话历史，只保留最近 N 轮
 * 1 轮 = 1 条 user 消息 + 1 条 assistant 消息
 * 
 * @param history 原始历史消息（不含 system）
 * @param maxRounds 最大保留轮数，默认取 config.ai.maxHistoryRounds
 * @returns 截断后的历史消息
 */
export function truncateHistory(
  history: ChatMessage[],
  maxRounds?: number,
): ChatMessage[] {
  const rounds = maxRounds ?? config.ai.maxHistoryRounds;

  if (history.length === 0) return [];

  // 从后往前找到最近 rounds 轮的边界
  // 每轮以 user 消息开始，assistant 消息结束
  let userCount = 0;
  let cutIndex = 0;

  // 从后往前数 user 消息，数到 rounds 个时，记录该 user 的位置
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'user') {
      userCount++;
      if (userCount > rounds) {
        cutIndex = i + 1;
        break;
      }
    }
  }

  return history.slice(cutIndex);
}

/**
 * 组装传给大模型的完整消息列表
 * 1. system 消息始终在最前
 * 2. 截断后的历史消息
 * 3. 当前用户消息
 * 
 * @param systemPrompt 系统 Prompt
 * @param history 原始历史消息
 * @param userMessage 当前用户消息
 * @param maxRounds 最大保留轮数
 * @returns 组装后的消息数组 + 估算 Token 数
 */
export function buildMessages(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string,
  maxRounds?: number,
): { messages: ChatMessage[]; estimatedTokens: number } {
  const truncatedHistory = truncateHistory(history, maxRounds);

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...truncatedHistory,
    { role: 'user', content: userMessage },
  ];

  const estimatedTokens = estimateMessagesTokens(messages);

  return { messages, estimatedTokens };
}

/**
 * 获取截断摘要（供日志 / 调试用）
 */
export function getTruncationSummary(
  originalHistory: ChatMessage[],
  truncatedHistory: ChatMessage[],
): {
  originalCount: number;
  truncatedCount: number;
  removedCount: number;
  maxRounds: number;
} {
  return {
    originalCount: originalHistory.length,
    truncatedCount: truncatedHistory.length,
    removedCount: originalHistory.length - truncatedHistory.length,
    maxRounds: config.ai.maxHistoryRounds,
  };
}
