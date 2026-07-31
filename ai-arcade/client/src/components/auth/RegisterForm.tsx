// ============================================================
//  RegisterForm — 注册表单
//  ============================================================

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

interface RegisterFormProps {
  onSubmit: (username: string, password: string) => Promise<void>;
  error: string | null;
  loading: boolean;
}

export default function RegisterForm({ onSubmit, error, loading }: RegisterFormProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!username.trim() || !password) return;
    if (password.length < 6) {
      setLocalError('密码至少 6 位');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('两次密码输入不一致');
      return;
    }

    await onSubmit(username.trim(), password);
  };

  const displayError = localError || error;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 错误提示 */}
      {displayError && (
        <div className="px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {displayError}
        </div>
      )}

      {/* 用户名 */}
      <div>
        <label className="block text-sm text-text-secondary mb-1.5">用户名</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="取一个酷炫的名字"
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
          placeholder="至少 6 位密码"
          className="w-full px-4 py-2.5 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300"
        />
      </div>

      {/* 确认密码 */}
      <div>
        <label className="block text-sm text-text-secondary mb-1.5">确认密码</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="再次输入密码"
          className="w-full px-4 py-2.5 rounded-lg bg-bg-input/70 backdrop-blur-sm border border-border-neon text-sm text-text-primary placeholder:text-text-secondary/50 outline-none input-focus-glow transition-all duration-300"
        />
      </div>

      {/* 提交按钮 */}
      <button
        type="submit"
        disabled={loading || !username.trim() || !password || !confirmPassword}
        className="btn-neon-press w-full py-2.5 rounded-lg bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta font-bold text-sm hover:bg-neon-magenta/20 hover:shadow-[0_0_15px_rgba(255,0,255,0.2)] transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-neon-magenta/30 border-t-neon-magenta rounded-full animate-spin" />
            注册中...
          </span>
        ) : (
          '注 册'
        )}
      </button>

      {/* 登录链接 */}
      <p className="text-center text-xs text-text-secondary">
        已有账号？{' '}
        <Link to="/login" className="text-neon-cyan hover:text-glow-cyan transition-colors">
          立即登录
        </Link>
      </p>
    </form>
  );
}