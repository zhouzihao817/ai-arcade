// ============================================================
//  游戏 API — 启动 / 对话 / 结束 / SSE
//  ============================================================

import client from './client';
import { useAuthStore } from '../store/authStore';
import type {
  StartGameResponse,
  GameChatRequest,
  GameChatResponse,
  SSEEvent,
} from '../../../shared/types';

/** 启动游戏（创建会话 + 扣积分） */
export async function startGame(gameId: string): Promise<StartGameResponse> {
  const res = await client.post<StartGameResponse>('/game/start', { gameId });
  return res.data;
}

/** 非流式对话 */
export async function chatGame(
  params: GameChatRequest,
): Promise<GameChatResponse> {
  const res = await client.post<GameChatResponse>('/game/chat', params);
  return res.data;
}

/** 结束游戏会话 */
export async function endGame(sessionId: number): Promise<void> {
  await client.post('/game/end', { sessionId });
}

// ============================================================
//  SSE 流式对话 — 使用 fetch + ReadableStream
//  ============================================================

export interface SSECallbacks {
  onStart?: (data: { gameId: string; gameName: string; modelTier: string }) => void;
  onDelta?: (content: string) => void;
  onDone?: (data: {
    reply: string;
    coinsAfter: number;
    modelTier: string;
    modelName: string;
    tokensUsed: number;
  }) => void;
  onError?: (message: string) => void;
}

/**
 * 发起 SSE 流式请求
 * 返回一个 abort 函数用于取消请求
 */
export function streamChat(
  params: GameChatRequest,
  callbacks: SSECallbacks,
): () => void {
  const token = useAuthStore.getState().token;
  const controller = new AbortController();

  fetch('/api/game/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const err = await response.json().catch(() => ({ message: '请求失败' }));
        callbacks.onError?.(err.message || '请求失败');
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        callbacks.onError?.('无法读取响应流');
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          try {
            const event: SSEEvent = JSON.parse(data);
            switch (event.type) {
              case 'start':
                callbacks.onStart?.(event);
                break;
              case 'delta':
                callbacks.onDelta?.(event.content);
                break;
              case 'done':
                callbacks.onDone?.(event);
                break;
              case 'error':
                callbacks.onError?.(event.message);
                break;
            }
          } catch {
            // JSON 解析失败，跳过
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== 'AbortError') {
        callbacks.onError?.(err.message || '网络错误');
      }
    });

  return () => controller.abort();
}