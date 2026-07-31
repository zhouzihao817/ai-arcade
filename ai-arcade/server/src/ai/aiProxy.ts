import { ModelTierConfig } from '../config/index.js';
import { logger } from '../utils/logger.js';
import type { ChatMessage } from '../../../shared/types.js';

// ============================================================
//  AI 代理层 (AI Proxy) — 底层模型调用
//  支持两种模式:
//   1. chat()          — 非流式，等待完整回复后返回
//   2. chatStream()    — SSE 流式，逐 token 回调
//  所有调用通过 modelRouter 解析出的 ModelTierConfig 进行
// ============================================================

interface ChatOptions {
  tierConfig: ModelTierConfig;
  messages: ChatMessage[];
}

interface AIResponse {
  content: string;
  tokensUsed: number;
}

/** 流式回调类型：每收到一个 token 片段就调用 */
type StreamCallback = (delta: string) => void;

/** 判断 API Key 是否有效（非空且非占位符） */
function hasValidApiKey(tierConfig: ModelTierConfig): boolean {
  const key = tierConfig.apiKey.trim();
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

/** 生成模拟回复（开发模式 / 无 API Key 时使用） */
function mockReply(messages: ChatMessage[]): AIResponse {
  const systemMsg = messages.find((m) => m.role === 'system');
  const userMsg = [...messages].reverse().find((m) => m.role === 'user');
  const nameMatch = systemMsg?.content.match(/《(.+?)》/);
  const gameName = nameMatch?.[1] ?? '当前游戏';

  return {
    content: `[${gameName} · 模拟模式]\n\n收到你的输入：「${userMsg?.content ?? ''}」\n\n⚠️ 当前未配置有效的 AI_API_KEY，这是模拟回复。请在 server/.env 中填入真实的大模型 API Key 后重启服务，即可体验完整的 AI 游戏交互。`,
    tokensUsed: 0,
  };
}

/** 模拟流式回复 — 逐字输出，模拟打字机效果 */
async function mockReplyStream(
  messages: ChatMessage[],
  onDelta: StreamCallback,
): Promise<AIResponse> {
  const reply = mockReply(messages);
  // 逐字输出，每 20ms 一个字符，模拟流式效果
  for (const char of reply.content) {
    onDelta(char);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return reply;
}

/**
 * 非流式调用大模型
 * - 组装 messages 后发送请求
 * - 返回完整回复 + token 用量
 * - 无有效 API Key 或调用失败时降级为模拟回复
 */
export async function chat({ tierConfig, messages }: ChatOptions): Promise<AIResponse> {
  if (!hasValidApiKey(tierConfig)) {
    logger.debug(`AI API key not configured for model ${tierConfig.model}, returning mock`);
    return mockReply(messages);
  }

  const url = `${tierConfig.baseUrl}/chat/completions`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tierConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: tierConfig.model,
        messages,
        max_tokens: tierConfig.maxTokens,
        temperature: tierConfig.temperature,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error(`AI API error ${response.status}:`, errorBody);
      return mockReply(messages);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
      usage: { total_tokens: number };
    };

    return {
      content: data.choices[0]?.message?.content ?? '[空回复]',
      tokensUsed: data.usage?.total_tokens ?? 0,
    };
  } catch (err) {
    logger.error('AI API fetch failed:', (err as Error).message);
    return mockReply(messages);
  }
}

/**
 * SSE 流式调用大模型
 * - 每收到一个 token 片段就调用 onDelta 回调
 * - 流结束后返回完整回复 + token 用量
 * - 无有效 API Key 时使用模拟流式回复
 *
 * @param options 包含 tierConfig 和 messages
 * @param onDelta 每收到一个 token 片段的回调
 * @returns 完整回复内容 + token 用量
 */
export async function chatStream(
  { tierConfig, messages }: ChatOptions,
  onDelta: StreamCallback,
): Promise<AIResponse> {
  if (!hasValidApiKey(tierConfig)) {
    logger.debug(`AI API key not configured for model ${tierConfig.model}, using mock stream`);
    return mockReplyStream(messages, onDelta);
  }

  const url = `${tierConfig.baseUrl}/chat/completions`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tierConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: tierConfig.model,
        messages,
        max_tokens: tierConfig.maxTokens,
        temperature: tierConfig.temperature,
        stream: true, // 启用流式输出
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error(`AI API stream error ${response.status}:`, errorBody);
      return mockReplyStream(messages, onDelta);
    }

    // ---- 解析 SSE 流 ----
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = ''; // 用于处理跨 chunk 的不完整 SSE 行

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE 以 \n\n 分隔事件，按行处理
      const lines = buffer.split('\n');
      // 保留最后一行（可能不完整）
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const data = trimmed.slice(6); // 去掉 "data: " 前缀

        // [DONE] 标记流结束
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data) as {
            choices: Array<{
              delta: { content?: string };
              finish_reason?: string | null;
            }>;
            usage?: { total_tokens: number };
          };

          const delta = parsed.choices[0]?.delta?.content;
          if (delta) {
            fullContent += delta;
            onDelta(delta);
          }
        } catch {
          // JSON 解析失败，跳过（可能是部分数据）
          logger.debug('SSE parse error, skipping line:', trimmed);
        }
      }
    }

    return {
      content: fullContent || '[空回复]',
      tokensUsed: 0, // 流式模式通常不返回 usage
    };
  } catch (err) {
    logger.error('AI API stream fetch failed:', (err as Error).message);
    return mockReplyStream(messages, onDelta);
  }
}
