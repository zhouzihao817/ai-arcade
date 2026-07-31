// ============================================================
//  useSSE — SSE 流式对话 Hook（v3 终极进化版）
//  新增：隐藏指令拦截 — 从 AI 回复中解析 [DECREASE_SUSPECT_LEVEL: N]
//  指令被拦截后不显示给用户，同时触发心理防线降低 + 线索突破提示
//  ============================================================

import { useCallback, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { useCoinStore } from '../store/coinStore';
import { streamChat } from '../api/game';
import { parseDirectives } from '../utils/directiveParser';
import type { ChatMessage } from '../../../shared/types';

export function useSSE() {
  const abortRef = useRef<(() => void) | null>(null);
  /** 原始流式缓冲区（包含未过滤的隐藏指令） */
  const rawBufferRef = useRef('');
  const {
    sessionId,
    currentGame,
    messages,
    addMessage,
    setStreamingContent,
    finalizeStream,
    setLoading,
    setStreaming,
    decreaseSuspectLevel,
  } = useGameStore();
  const { updateCoins } = useAuthStore();
  const { triggerPulse } = useCoinStore();

  /**
   * 处理原始缓冲区：解析隐藏指令，返回清理后的文本
   * 如果发现 DECREASE_SUSPECT_LEVEL 指令，触发心理防线降低
   */
  const processRawBuffer = useCallback(() => {
    const { cleanContent, directives } = parseDirectives(rawBufferRef.current);
    // 触发心理防线降低（每个指令独立触发）
    for (const d of directives) {
      decreaseSuspectLevel(d.amount);
    }
    // 更新显示内容（已移除指令文本）
    setStreamingContent(cleanContent);
  }, [decreaseSuspectLevel, setStreamingContent]);

  /** 发送消息并开启 SSE 流式接收 */
  const sendMessage = useCallback(
    (content: string) => {
      if (!sessionId || !currentGame || !content.trim()) return;

      const userMessage: ChatMessage = { role: 'user', content: content.trim() };
      addMessage(userMessage);
      rawBufferRef.current = ''; // 重置原始缓冲区
      setStreamingContent('');
      setLoading(true);
      setStreaming(true);

      const history: ChatMessage[] = messages.slice(-20); // 最多传 20 条历史

      const abort = streamChat(
        {
          gameId: currentGame.gameId,
          userMessage: content.trim(),
          history,
          sessionId,
        },
        {
          onStart: (_data) => {
            setLoading(false);
          },
          onDelta: (delta) => {
            // 累积到原始缓冲区，然后解析指令
            rawBufferRef.current += delta;
            processRawBuffer();
          },
          onDone: (data) => {
            // 最终解析（捕获末尾可能补全的指令）
            processRawBuffer();
            finalizeStream('assistant');
            rawBufferRef.current = '';
            updateCoins(data.coinsAfter);
            triggerPulse();
          },
          onError: (message) => {
            rawBufferRef.current = '';
            setStreamingContent(`[错误] ${message}`);
            finalizeStream('assistant');
          },
        },
      );

      abortRef.current = abort;
    },
    [
      sessionId,
      currentGame,
      messages,
      addMessage,
      setStreamingContent,
      finalizeStream,
      setLoading,
      setStreaming,
      processRawBuffer,
      updateCoins,
      triggerPulse,
    ],
  );

  /** 取消当前流式请求 */
  const cancelStream = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    // 取消时也做一次最终解析
    processRawBuffer();
    finalizeStream('assistant');
    rawBufferRef.current = '';
  }, [processRawBuffer, finalizeStream]);

  return { sendMessage, cancelStream };
}
