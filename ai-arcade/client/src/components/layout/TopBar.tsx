// ============================================================
//  TopBar — 顶部导航栏（Logo + 积分 + 用户头像/退出）
//  ============================================================

import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import CoinDisplay from './CoinDisplay';

export default function TopBar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-neon-cyan/15 bg-bg-dark/60 backdrop-blur-md z-50 shadow-[0_2px_12px_rgba(0,0,0,0.3)]">
      {/* ---- 左侧：标题 Logo ---- */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => navigate('/')}
      >
        {/* Logo 图标 */}
        <div className="relative w-10 h-10 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-neon-cyan/10 animate-neon-pulse" />
          <span className="relative text-2xl font-[Orbitron] font-bold text-neon-cyan text-glow-cyan">
            AI
          </span>
        </div>
        {/* 标题 */}
        <div className="flex flex-col">
          <h1 className="text-lg font-[Orbitron] font-bold text-neon-cyan tracking-widest text-glow-cyan leading-tight">
            AI ARCADE
          </h1>
          <span className="text-[10px] text-text-secondary tracking-[0.2em] -mt-0.5">
            100 AI-POWERED GAMES
          </span>
        </div>
      </div>

      {/* ---- 右侧：积分 + 用户信息 ---- */}
      <div className="flex items-center gap-4">
        <CoinDisplay />

        {/* 用户头像 + 退出 */}
        {user && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {/* 头像 */}
              <div className="w-8 h-8 rounded-full bg-neon-magenta/20 border border-neon-magenta/40 flex items-center justify-center">
                <span className="text-sm font-bold text-neon-magenta">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm text-text-primary hidden sm:block">
                {user.username}
              </span>
            </div>

            {/* 退出按钮 */}
            <button
              onClick={handleLogout}
              className="btn-press px-3 py-1.5 text-xs rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/60 transition-all duration-200"
            >
              退出
            </button>
          </div>
        )}
      </div>
    </header>
  );
}