// ============================================================
//  GameCard — 游戏卡片 (v3 多维度筛选版)
//  玻璃拟态 + 霓虹通电爆发 + AI呼吸灯 + 热门金色流光边框
//  ============================================================

import { useState } from 'react';
import type { GameSummary } from '../../../../shared/types';

interface GameCardProps {
  game: GameSummary;
  onClick: (game: GameSummary) => void;
}

export default function GameCard({ game, onClick }: GameCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  // 根据游戏 ID 轮转霓虹色（青色 / 品红 / 紫色）
  const colorIndex = game.id % 3;
  const neonColor = colorIndex === 0 ? 'cyan' : colorIndex === 1 ? 'magenta' : 'purple';
  // 热门游戏使用金色流光边框（覆盖霓虹色边框）
  const borderClass = game.isHot
    ? 'hot-gold-border'
    : neonColor === 'cyan'
      ? 'neon-border-cyan'
      : 'neon-border-magenta';
  const textGlowClass =
    neonColor === 'cyan'
      ? 'text-glow-cyan'
      : neonColor === 'magenta'
        ? 'text-glow-magenta'
        : 'text-glow-purple';
  const neonTextClass =
    neonColor === 'cyan'
      ? 'text-neon-cyan'
      : neonColor === 'magenta'
        ? 'text-neon-magenta'
        : 'text-neon-purple';

  return (
    <div
      className={`group relative cursor-pointer rounded-xl overflow-hidden glass-card ${borderClass} btn-press`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onClick(game)}
      style={{
        transform: isHovered ? 'translateY(-6px) scale(1.03)' : 'translateY(0) scale(1)',
        transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      {/* ---- 封面区 ---- */}
      <div className="relative h-36 overflow-hidden">
        {/* 封面图 / 占位 */}
        {game.coverUrl ? (
          <img
            src={game.coverUrl}
            alt={game.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-115"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-bg-card/60 to-bg-dark/80">
            <span
              className="text-4xl opacity-30 transition-all duration-300"
              style={{
                transform: isHovered ? 'scale(1.2)' : 'scale(1)',
              }}
            >
              {game.type === 'AI' ? '🤖' : '🎮'}
            </span>
          </div>
        )}

        {/* 玻璃遮罩渐变 — 让底部信息区透出背景光晕 */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: `linear-gradient(to top, rgba(6,6,12,0.92) 0%, rgba(6,6,12,0.3) 50%, transparent 100%)`,
            opacity: isHovered ? 1 : 0.85,
          }}
        />

        {/* ---- AI 呼吸灯图标（仅 AI 游戏显示）---- */}
        {game.type === 'AI' && (
          <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon-cyan/15 backdrop-blur-sm border border-neon-cyan/40">
            <span
              className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-breathe"
              style={{ boxShadow: '0 0 6px rgba(0,240,255,0.8)' }}
            />
            <span className="text-[10px] font-bold text-neon-cyan font-[Orbitron] tracking-wider">
              AI
            </span>
          </div>
        )}

        {/* ---- 热门标记 ---- */}
        {game.isHot && (
          <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 backdrop-blur-sm border border-amber-400/50"
            style={{ marginTop: game.type === 'AI' ? '1.75rem' : '0' }}
          >
            <span className="text-[10px] font-bold text-amber-300 font-[Orbitron] tracking-wider">
              🔥 HOT
            </span>
          </div>
        )}

        {/* 积分标签 */}
        <div
          className="absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-[Orbitron] bg-bg-dark/60 backdrop-blur-sm border border-neon-yellow/30 text-neon-yellow transition-transform duration-300"
          style={{ transform: isHovered ? 'scale(1.1)' : 'scale(1)' }}
        >
          {game.costCoins} ⚡
        </div>

        {/* 评分 */}
        <div
          className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-xs bg-bg-dark/60 backdrop-blur-sm border border-neon-green/30 text-neon-green transition-transform duration-300"
          style={{ transform: isHovered ? 'scale(1.1)' : 'scale(1)' }}
        >
          ★ {game.rating.toFixed(1)}
        </div>

        {/* 活跃玩家 */}
        <div className="absolute bottom-2 left-2 text-xs text-text-secondary flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-breathe" />
          {game.activePlayers} 在线
        </div>
      </div>

      {/* ---- 信息区 ---- */}
      <div className="p-3 relative z-10">
        <h3
          className={`text-base font-bold mb-1 transition-all duration-300 ${
            isHovered ? `${neonTextClass} ${textGlowClass}` : 'text-text-primary'
          }`}
          style={{
            transform: isHovered ? 'scale(1.05)' : 'scale(1)',
            transformOrigin: 'left center',
          }}
        >
          {game.name}
        </h3>
        <p
          className="text-xs text-text-secondary line-clamp-2 leading-relaxed transition-opacity duration-300"
          style={{ opacity: isHovered ? 0.9 : 0.7 }}
        >
          {game.description}
        </p>

        {/* 标签 */}
        {game.tags.length > 0 && (
          <div className="flex gap-1 mt-2 flex-wrap">
            {game.tags.slice(0, 3).map((tag) => (
              <span
                key={tag.id}
                className="px-1.5 py-0.5 text-[10px] rounded bg-bg-dark/40 backdrop-blur-sm text-text-secondary border border-border-neon transition-all duration-300"
                style={{
                  transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                }}
              >
                {tag.icon} {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
