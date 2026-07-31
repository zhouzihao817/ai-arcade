// ============================================================
//  LobbyPage — 赛博朋克风大厅主界面 (v3 多维度筛选版)
//  布局：顶部 TopBar + 主体（双行筛选器 + 游戏卡片网格）
//  筛选：核心模式(全部/热门/AI/传统) × 题材分类 组合筛选
//  ============================================================

import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchTags, fetchGames } from '../api/lobby';
import { startGame } from '../api/game';
import { useAuthStore } from '../store/authStore';
import { useGameStore } from '../store/gameStore';
import TopBar from '../components/layout/TopBar';
import TagFilter, { type GameMode } from '../components/lobby/TagFilter';
import GameGrid from '../components/lobby/GameGrid';
import type { GameSummary, Tag } from '../../../shared/types';

export default function LobbyPage() {
  const navigate = useNavigate();
  const { updateCoins } = useAuthStore();
  const { enterGame } = useGameStore();

  const [tags, setTags] = useState<Tag[]>([]);
  const [games, setGames] = useState<GameSummary[]>([]);
  const [activeMode, setActiveMode] = useState<GameMode>('all');
  const [activeTagId, setActiveTagId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingGame, setStartingGame] = useState<string | null>(null);

  // 首次加载标签（仅一次）
  useEffect(() => {
    fetchTags()
      .then(setTags)
      .catch((err) => console.error('Failed to load tags:', err));
  }, []);

  // 加载全部游戏（仅一次，后续筛选在前端完成）
  useEffect(() => {
    loadGames();
  }, []);

  const loadGames = async () => {
    setLoading(true);
    try {
      const data = await fetchGames();
      setGames(data);
    } catch (err) {
      console.error('Failed to load games:', err);
    } finally {
      setLoading(false);
    }
  };

  // ---- 组合筛选：模式 × 题材 ----
  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      // 模式筛选
      if (activeMode === 'hot' && !game.isHot) return false;
      if (activeMode === 'ai' && game.type !== 'AI') return false;
      if (activeMode === 'normal' && game.type !== 'NORMAL') return false;

      // 题材筛选
      if (activeTagId !== null && !game.tags.some((tag) => tag.id === activeTagId)) {
        return false;
      }

      return true;
    });
  }, [games, activeMode, activeTagId]);

  // 点击游戏卡片 → 启动游戏 → 进入游戏页
  const handleGameClick = async (game: GameSummary) => {
    setStartingGame(game.gameId);
    try {
      const result = await startGame(game.gameId);
      updateCoins(result.coinsAfter);
      enterGame(game, result.sessionId, result.gameConfig);
      navigate(`/game/${game.gameId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || '启动游戏失败';
      alert(msg);
    } finally {
      setStartingGame(null);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* ---- 顶部导航栏 ---- */}
      <TopBar />

      {/* ---- 主体区域 ---- */}
      <main className="flex-1 flex flex-col px-6 py-4 overflow-hidden">
        {/* 多维度筛选器 */}
        <div className="mb-4">
          <TagFilter
            tags={tags}
            activeMode={activeMode}
            activeTagId={activeTagId}
            onModeChange={setActiveMode}
            onSelect={setActiveTagId}
          />
        </div>

        {/* 游戏卡片网格 */}
        <GameGrid
          games={filteredGames}
          onGameClick={handleGameClick}
          loading={loading}
        />

        {/* 加载遮罩（启动游戏时） */}
        {startingGame && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg-dark/60 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
              <span className="text-sm text-neon-cyan text-glow-cyan">
                正在进入游戏...
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
