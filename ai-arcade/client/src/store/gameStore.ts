// ============================================================
//  GameStore — 游戏会话状态（v3 终极进化版）
//  新增：隐藏数值系统（嫌疑人心理防线）+ 线索突破通知
//  ============================================================

import { create } from 'zustand';
import type { GameSummary, ChatMessage, GameConfig } from '../../../shared/types';

interface GameState {
  /** 当前游戏信息 */
  currentGame: GameSummary | null;
  /** 当前会话 ID */
  sessionId: number | null;
  /** 对话历史 */
  messages: ChatMessage[];
  /** 是否正在等待 AI 回复 */
  isLoading: boolean;
  /** 当前正在流式输出的内容（打字机效果） */
  streamingContent: string;
  /** 是否正在流式输出 */
  isStreaming: boolean;

  /** ---- 隐藏数值系统 ---- */
  /** 嫌疑人心理防线（当前值） */
  suspectLevel: number | null;
  /** 心理防线初始值（用于进度条计算） */
  initialSuspectLevel: number;
  /** 心理防线上限 */
  suspectLevelMax: number;
  /** 线索突破通知是否可见 */
  breakthroughVisible: boolean;
  /** 最近一次突破扣除的数值 */
  lastBreakthroughAmount: number;

  /** 进入游戏 */
  enterGame: (game: GameSummary, sessionId: number, gameConfig?: GameConfig) => void;
  /** 添加消息 */
  addMessage: (message: ChatMessage) => void;
  /** 设置流式内容 */
  setStreamingContent: (content: string) => void;
  /** 追加流式 delta */
  appendStreamDelta: (delta: string) => void;
  /** 流式结束，将 stream 内容转为正式消息 */
  finalizeStream: (role: 'user' | 'assistant') => void;
  /** 设置加载状态 */
  setLoading: (loading: boolean) => void;
  /** 设置流式状态 */
  setStreaming: (streaming: boolean) => void;
  /** 降低嫌疑人心理防线 */
  decreaseSuspectLevel: (amount: number) => void;
  /** 隐藏突破通知 */
  clearBreakthrough: () => void;
  /** 退出游戏 */
  exitGame: () => void;
}

export const useGameStore = create<GameState>()((set) => ({
  currentGame: null,
  sessionId: null,
  messages: [],
  isLoading: false,
  streamingContent: '',
  isStreaming: false,

  // 隐藏数值系统初始状态
  suspectLevel: null,
  initialSuspectLevel: 100,
  suspectLevelMax: 100,
  breakthroughVisible: false,
  lastBreakthroughAmount: 0,

  enterGame: (game, sessionId, gameConfig) =>
    set({
      currentGame: game,
      sessionId,
      messages: [],
      streamingContent: '',
      isLoading: false,
      isStreaming: false,
      // 初始化隐藏数值
      suspectLevel: gameConfig?.suspect_level ?? null,
      initialSuspectLevel: gameConfig?.suspect_level ?? 100,
      suspectLevelMax: gameConfig?.suspect_level_max ?? 100,
      breakthroughVisible: false,
      lastBreakthroughAmount: 0,
    }),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  setStreamingContent: (content) =>
    set({ streamingContent: content }),

  appendStreamDelta: (delta) =>
    set((state) => ({
      streamingContent: state.streamingContent + delta,
    })),

  finalizeStream: (role) =>
    set((state) => {
      if (!state.streamingContent) return state;
      return {
        messages: [
          ...state.messages,
          { role, content: state.streamingContent },
        ],
        streamingContent: '',
        isStreaming: false,
      };
    }),

  setLoading: (loading) => set({ isLoading: loading }),
  setStreaming: (streaming) => set({ isStreaming: streaming }),

  decreaseSuspectLevel: (amount) =>
    set((state) => {
      if (state.suspectLevel === null) return state;
      const newLevel = Math.max(0, state.suspectLevel - amount);
      return {
        suspectLevel: newLevel,
        breakthroughVisible: true,
        lastBreakthroughAmount: amount,
      };
    }),

  clearBreakthrough: () =>
    set({ breakthroughVisible: false }),

  exitGame: () =>
    set({
      currentGame: null,
      sessionId: null,
      messages: [],
      streamingContent: '',
      isLoading: false,
      isStreaming: false,
      suspectLevel: null,
      initialSuspectLevel: 100,
      suspectLevelMax: 100,
      breakthroughVisible: false,
      lastBreakthroughAmount: 0,
    }),
}));
