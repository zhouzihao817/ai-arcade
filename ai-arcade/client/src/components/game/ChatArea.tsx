// ============================================================
//  ChatArea — 对话/状态展示区 (v2 精装修版)
//  玻璃拟态气泡 + 呼吸方块光标（颜色跟随游戏主题）
//  ============================================================

import { useEffect, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';

export default function ChatArea() {
  const messages = useGameStore((s) => s.messages);
  const streamingContent = useGameStore((s) => s.streamingContent);
  const isStreaming = useGameStore((s) => s.isStreaming);
  const isLoading = useGameStore((s) => s.isLoading);
  const currentGame = useGameStore((s) => s.currentGame);
  const bottomRef = useRef<HTMLDivElement>(null);

  // 根据游戏 ID 确定主题色（与 GameCard 一致）
  const colorIndex = (currentGame?.id ?? 0) % 3;
  const themeColor = colorIndex === 0 ? 'cyan' : colorIndex === 1 ? 'magenta' : 'purple';
  const cursorClass = `cursor-block cursor-block--${themeColor}`;
  const bubbleBorderClass =
    themeColor === 'cyan'
      ? 'border-neon-cyan/20'
      : themeColor === 'magenta'
        ? 'border-neon-magenta/20'
        : 'border-neon-purple/20';
  const dotBgClass =
    themeColor === 'cyan'
      ? 'bg-neon-cyan/60'
      : themeColor === 'magenta'
        ? 'bg-neon-magenta/60'
        : 'bg-neon-purple/60';

  // 自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  if (messages.length === 0 && !streamingContent && !isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 opacity-20">🎮</div>
          <p className="text-text-secondary text-sm">
            在下方输入区发送消息，开始你的 AI 游戏之旅
          </p>
          <p className="text-text-secondary/50 text-xs mt-2">
            AI 回复将以打字机效果逐字渲染
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}
        >
          <div
            className={`glass-bubble max-w-[80%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'border-neon-cyan/30'
                : bubbleBorderClass
            }`}
          >
            <p className="whitespace-pre-wrap">{msg.content}</p>
          </div>
        </div>
      ))}

      {/* ---- 流式输出中的内容（打字机效果）---- */}
      {streamingContent && (
        <div className="flex justify-start animate-fade-in-up">
          <div className={`glass-bubble max-w-[80%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${bubbleBorderClass}`}>
            <span className="whitespace-pre-wrap">{streamingContent}</span>
            {/* 呼吸方块光标 — 颜色跟随游戏主题色 */}
            {isStreaming && <span className={cursorClass} />}
          </div>
        </div>
      )}

      {/* ---- 加载中（等待首字节）---- */}
      {isLoading && !streamingContent && (
        <div className="flex justify-start">
          <div className={`glass-bubble px-4 py-2.5 rounded-xl ${bubbleBorderClass}`}>
            <div className="flex gap-1.5">
              <span className={`w-2 h-2 rounded-full ${dotBgClass} animate-breathe`} />
              <span
                className={`w-2 h-2 rounded-full ${dotBgClass} animate-breathe`}
                style={{ animationDelay: '0.2s' }}
              />
              <span
                className={`w-2 h-2 rounded-full ${dotBgClass} animate-breathe`}
                style={{ animationDelay: '0.4s' }}
              />
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}