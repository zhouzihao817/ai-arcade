// ============================================================
//  GameGrid — 游戏卡片网格
//  ============================================================

import { useState } from 'react';
import GameCard from './GameCard';
import type { GameSummary } from '../../../../shared/types';

interface GameGridProps {
  games: GameSummary[];
  onGameClick: (game: GameSummary) => void;
  loading?: boolean;
}

export default function GameGrid({ games, onGameClick, loading }: GameGridProps) {
  const [search, setSearch] = useState('');

  const filteredGames = search
    ? games.filter(
        (g) =>
          g.name.toLowerCase().includes(search.toLowerCase()) ||
          g.description.toLowerCase().includes(search.toLowerCase()),
      )
    : games;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* ---- 搜索栏 ---- */}
      <div className="mb-4">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索游戏..."
            className="w-full px-4 py-2 pl-10 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary text-sm">
            🔍
          </span>
        </div>
      </div>

      {/* ---- 卡片网格 ---- */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
            <span className="text-sm text-text-secondary">加载中...</span>
          </div>
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <span className="text-4xl opacity-30 block mb-2">🕹️</span>
            <span className="text-text-secondary text-sm">
              {search ? '没有找到匹配的游戏' : '暂无游戏'}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
            {filteredGames.map((game, index) => (
              <div
                key={game.gameId}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <GameCard game={game} onClick={onGameClick} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}