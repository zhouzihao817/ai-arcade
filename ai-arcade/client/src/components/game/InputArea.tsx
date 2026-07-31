// ============================================================
//  InputArea — 底部输入区 (v2 精装修版)
//  聚焦流光环动画 + 按压反馈
//  ============================================================

import { useState, useRef, type KeyboardEvent } from 'react';
import { useGameStore } from '../../store/gameStore';

interface InputAreaProps {
  onSend: (message: string) => void;
  onCancel?: () => void;
}

export default function InputArea({ onSend, onCancel }: InputAreaProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { isStreaming, isLoading } = useGameStore();

  const isDisabled = isStreaming || isLoading;

  const handleSend = () => {
    if (!input.trim() || isDisabled) return;
    onSend(input);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="p-4 border-t border-neon-cyan/15 bg-bg-dark/50 backdrop-blur-md shrink-0 shadow-[0_-2px_12px_rgba(0,0,0,0.3)]">
      <div className="flex items-center gap-3">
        {/* 输入框 — 外层 wrapper 实现聚焦流光环 */}
        <div className="input-flow-wrapper flex-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isStreaming
                ? 'AI 正在回复中...'
                : isLoading
                  ? '等待 AI 回复...'
                  : '输入你的消息，按 Enter 发送...'
            }
            disabled={isDisabled}
            className="w-full px-4 py-2.5 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* 发送按钮 / 停止按钮 */}
        {isStreaming ? (
          <button
            onClick={onCancel}
            className="btn-press px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all duration-200"
          >
            停止
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!input.trim() || isDisabled}
            className="btn-neon-press px-5 py-2.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-sm font-bold hover:bg-neon-cyan/20 hover:shadow-[0_0_15px_rgba(0,240,255,0.2)] transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <span className="hidden sm:inline">发送</span>
            <span className="sm:hidden text-lg">↑</span>
          </button>
        )}
      </div>

      {/* 提示 */}
      <p className="mt-1.5 text-[10px] text-text-secondary/50 text-center">
        Enter 发送 · 所有对话全由 AI 生成，内容仅供参考
      </p>
    </div>
  );
}