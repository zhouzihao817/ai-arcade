// ============================================================
//  LoginForm — 登录表单
//  ============================================================

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

interface LoginFormProps {
  onSubmit: (username: string, password: string) => Promise<void>;
  error: string | null;
  loading: boolean;
}

export default function LoginForm({ onSubmit, error, loading }: LoginFormProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    await onSubmit(username.trim(), password);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 错误提示 */}
      {error && (
        <div className="px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* 用户名 */}
      <div>
        <label className="block text-sm text-text-secondary mb-1.5">用户名</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="输入用户名"
          className="w-full px-4 py-2.5 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300"
          autoFocus
        />
      </div>

      {/* 密码 */}
      <div>
        <label className="block text-sm text-text-secondary mb-1.5">密码</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="输入密码"
          className="w-full px-4 py-2.5 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300"
        />
      </div>

      {/* 提交按钮 */}
      <button
        type="submit"
        disabled={loading || !username.trim() || !password}
        className="btn-neon-press w-full py-2.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-bold text-sm hover:bg-neon-cyan/20 hover:shadow-[0_0_15px_rgba(0,240,255,0.2)] transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
            登录中...
          </span>
        ) : (
          '登 录'
        )}
      </button>

      {/* 注册链接 */}
      <p className="text-center text-xs text-text-secondary">
        还没有账号？{' '}
        <Link to="/register" className="text-neon-magenta hover:text-glow-magenta transition-colors">
          立即注册
        </Link>
      </p>
    </form>
  );
}