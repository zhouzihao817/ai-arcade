// ============================================================
//  CoinDisplay — 全局积分显示组件（发光/呼吸灯效果）
//  ============================================================

import { useAuthStore } from '../../store/authStore';
import { useCoinStore } from '../../store/coinStore';

export default function CoinDisplay() {
  const user = useAuthStore((s) => s.user);
  const pulseActive = useCoinStore((s) => s.pulseActive);

  return (
    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel">
      {/* 积分图标 + 发光点 */}
      <div className="relative flex items-center">
        <span className="text-lg">⚡</span>
        {/* 呼吸灯效果 */}
        <span
          className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full transition-all duration-300 ${
            pulseActive
              ? 'bg-neon-cyan shadow-[0_0_8px_#00f0ff,0_0_16px_#00f0ff] animate-breathe'
              : 'bg-neon-cyan shadow-[0_0_4px_#00f0ff]'
          }`}
        />
      </div>

      {/* 积分数字 */}
      <span
        className={`font-[Orbitron] text-sm font-bold tracking-wider transition-all duration-300 ${
          pulseActive
            ? 'text-neon-cyan text-glow-cyan scale-110'
            : 'text-white'
        }`}
      >
        {user?.coins ?? 0}
      </span>

      <span className="text-text-secondary text-xs">积分</span>
    </div>
  );
}