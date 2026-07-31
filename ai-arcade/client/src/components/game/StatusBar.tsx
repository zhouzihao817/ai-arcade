// ============================================================
//  StatusBar — 游戏页顶部状态栏（v3 终极进化版）
//  新增：嫌疑人心理防线进度条（隐藏数值可视化）
//  ============================================================

import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import CoinDisplay from '../layout/CoinDisplay';

export default function StatusBar() {
  const navigate = useNavigate();
  const currentGame = useGameStore((s) => s.currentGame);
  const suspectLevel = useGameStore((s) => s.suspectLevel);
  const suspectLevelMax = useGameStore((s) => s.suspectLevelMax);
  const exitGame = useGameStore((s) => s.exitGame);

  const handleBack = () => {
    exitGame();
    navigate('/');
  };

  // 心理防线百分比（仅当游戏配置了 suspect_level 时显示）
  const showSuspectBar = suspectLevel !== null;
  const suspectPercent = showSuspectBar
    ? Math.max(0, Math.min(100, (suspectLevel! / suspectLevelMax) * 100))
    : 0;

  // 根据心理防线高度决定颜色
  const barColor =
    suspectPercent > 60
      ? 'bg-neon-green'
      : suspectPercent > 30
        ? 'bg-neon-yellow'
        : 'bg-neon-magenta';

  const barGlow =
    suspectPercent > 60
      ? 'shadow-[0_0_8px_rgba(0,255,136,0.6)]'
      : suspectPercent > 30
        ? 'shadow-[0_0_8px_rgba(255,230,0,0.6)]'
        : 'shadow-[0_0_8px_rgba(255,0,255,0.6)]';

  return (
    <header className="h-14 flex items-center justify-between px-4 border-b border-neon-cyan/15 bg-bg-dark/60 backdrop-blur-md shrink-0 shadow-[0_2px_12px_rgba(0,0,0,0.3)]">
      {/* ---- 返回按钮 + 游戏名 ---- */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleBack}
          className="btn-neon-press flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neon-cyan/30 text-neon-cyan text-sm hover:bg-neon-cyan/10 hover:border-neon-cyan/60 transition-all duration-200"
        >
          <span className="text-base">◂</span>
          <span className="hidden sm:inline">大厅</span>
        </button>

        <div className="h-5 w-px bg-border-neon" />

        {/* 当前游戏名 */}
        <h2 className="text-sm font-bold text-neon-cyan text-glow-cyan font-[Orbitron] tracking-wider">
          {currentGame?.name ?? '游戏'}
        </h2>
      </div>

      {/* ---- 中间：心理防线进度条（仅推理类游戏显示）---- */}
      {showSuspectBar && (
        <div className="hidden md:flex items-center gap-2">
          <span className="text-[10px] text-text-secondary font-[Orbitron] tracking-wider whitespace-nowrap">
            心理防线
          </span>
          <div className="w-32 h-2 rounded-full bg-bg-input/60 border border-border-neon overflow-hidden">
            <div
              className={`h-full ${barColor} ${barGlow} rounded-full transition-all duration-500 ease-out`}
              style={{ width: `${suspectPercent}%` }}
            />
          </div>
          <span className={`text-xs font-bold font-[Orbitron] ${barColor.replace('bg-', 'text-')}`}>
            {suspectLevel}
          </span>
        </div>
      )}

      {/* ---- 积分 ---- */}
      <CoinDisplay />
    </header>
  );
}
