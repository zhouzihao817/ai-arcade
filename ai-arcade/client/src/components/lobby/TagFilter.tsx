// ============================================================
//  TagFilter — 多维度筛选 (v3 两行版)
//  第一行：核心模式（全部 / 热门推荐 / AI专属 / 传统游戏）
//  第二行：题材分类（标签）
//  ============================================================

import type { Tag } from '../../../../shared/types';

/** 核心模式枚举 */
export type GameMode = 'all' | 'hot' | 'ai' | 'normal';

interface TagFilterProps {
  tags: Tag[];
  activeMode: GameMode;
  activeTagId: number | null;
  onModeChange: (mode: GameMode) => void;
  onSelect: (tagId: number | null) => void;
}

/** 第一行：模式按钮配置 */
const MODE_BUTTONS: { mode: GameMode; label: string; icon: string }[] = [
  { mode: 'all', label: '全部', icon: '✦' },
  { mode: 'hot', label: '热门推荐', icon: '🔥' },
  { mode: 'ai', label: 'AI 专属', icon: '🤖' },
  { mode: 'normal', label: '传统游戏', icon: '🎮' },
];

export default function TagFilter({
  tags,
  activeMode,
  activeTagId,
  onModeChange,
  onSelect,
}: TagFilterProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* ---- 第一行：核心模式 ---- */}
      <div className="flex items-center gap-2 flex-wrap">
        {MODE_BUTTONS.map((btn) => {
          const isActive = activeMode === btn.mode;
          return (
            <button
              key={btn.mode}
              onClick={() => onModeChange(btn.mode)}
              className={`btn-press px-4 py-2 rounded-full text-sm font-bold transition-all duration-300 border ${
                isActive
                  ? btn.mode === 'hot'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(255,200,0,0.3)]'
                    : btn.mode === 'ai'
                      ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                      : btn.mode === 'normal'
                        ? 'bg-neon-green/20 border-neon-green text-neon-green shadow-[0_0_15px_rgba(0,255,136,0.3)]'
                        : 'bg-neon-magenta/20 border-neon-magenta text-neon-magenta shadow-[0_0_15px_rgba(255,0,255,0.3)]'
                  : 'bg-transparent border-border-neon text-text-secondary hover:border-neon-cyan/50 hover:text-text-primary'
              }`}
            >
              <span className="mr-1">{btn.icon}</span>
              {btn.label}
            </button>
          );
        })}
      </div>

      {/* ---- 第二行：题材分类 ---- */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => onSelect(null)}
          className={`btn-press px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 border ${
            activeTagId === null
              ? 'bg-neon-purple/20 border-neon-purple text-neon-purple shadow-[0_0_10px_rgba(180,77,255,0.25)]'
              : 'bg-transparent border-border-neon text-text-secondary hover:border-neon-purple/50 hover:text-text-primary'
          }`}
        >
          全部题材
        </button>

        {tags.map((tag) => (
          <button
            key={tag.id}
            onClick={() => onSelect(tag.id)}
            className={`btn-press px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 border ${
              activeTagId === tag.id
                ? 'bg-neon-purple/20 border-neon-purple text-neon-purple shadow-[0_0_10px_rgba(180,77,255,0.25)]'
                : 'bg-transparent border-border-neon text-text-secondary hover:border-neon-purple/50 hover:text-text-primary'
            }`}
          >
            {tag.icon && <span className="mr-1">{tag.icon}</span>}
            {tag.name}
          </button>
        ))}
      </div>
    </div>
  );
}
