// ============================================================
//  BreakthroughToast — 线索突破浮动提示
//  当 AI 回复中检测到 [DECREASE_SUSPECT_LEVEL: N] 指令时弹出
//  3 秒后自动消失
//  ============================================================

import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';

export default function BreakthroughToast() {
  const breakthroughVisible = useGameStore((s) => s.breakthroughVisible);
  const lastBreakthroughAmount = useGameStore((s) => s.lastBreakthroughAmount);
  const suspectLevel = useGameStore((s) => s.suspectLevel);
  const clearBreakthrough = useGameStore((s) => s.clearBreakthrough);

  // 3 秒后自动隐藏
  useEffect(() => {
    if (!breakthroughVisible) return;
    const timer = setTimeout(() => {
      clearBreakthrough();
    }, 3000);
    return () => clearTimeout(timer);
  }, [breakthroughVisible, clearBreakthrough]);

  if (!breakthroughVisible) return null;

  const isCollapsed = suspectLevel !== null && suspectLevel <= 0;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-breakthrough-pop">
      <div
        className={`glass-panel flex items-center gap-3 px-5 py-3 rounded-xl border-2 ${
          isCollapsed
            ? 'border-neon-magenta animate-neon-pulse-magenta'
            : 'border-neon-yellow animate-neon-pulse-yellow'
        }`}
        style={{
          boxShadow: isCollapsed
            ? '0 0 30px rgba(255,0,255,0.4), 0 0 60px rgba(255,0,255,0.2)'
            : '0 0 30px rgba(255,230,0,0.3), 0 0 60px rgba(255,230,0,0.15)',
        }}
      >
        {/* 图标 */}
        <span className="text-2xl">{isCollapsed ? '💥' : '🔍'}</span>

        {/* 文字内容 */}
        <div className="flex flex-col">
          <span
            className={`text-sm font-bold font-[Orbitron] tracking-wider ${
              isCollapsed ? 'text-neon-magenta text-glow-magenta' : 'text-neon-yellow text-glow-yellow'
            }`}
          >
            {isCollapsed ? '心理防线崩溃！' : '线索突破！'}
          </span>
          {!isCollapsed && (
            <span className="text-xs text-text-secondary mt-0.5">
              嫌疑人心理防线 -{lastBreakthroughAmount} → 当前 {suspectLevel}
            </span>
          )}
          {isCollapsed && (
            <span className="text-xs text-neon-magenta/70 mt-0.5">
              嫌疑人已无法维持冷静，现在是时候做出指认了
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
