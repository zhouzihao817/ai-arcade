// ============================================================
//  RegisterPage — 注册页
//  ============================================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import RegisterForm from '../components/auth/RegisterForm';

export default function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (username: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await register({ username, password });
      setAuth(res.token, res.user);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.message || '注册失败，请稍后重试',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex items-center justify-center bg-bg-dark/70">

      <div className="relative w-full max-w-sm mx-4 animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="relative inline-flex items-center justify-center w-20 h-20 mb-4">
            <div className="absolute inset-0 rounded-full bg-neon-magenta/10 animate-neon-pulse-magenta" />
            <span className="relative text-4xl font-[Orbitron] font-bold text-neon-magenta text-glow-magenta">
              AI
            </span>
          </div>
          <h1 className="text-2xl font-[Orbitron] font-bold text-neon-magenta text-glow-magenta tracking-widest">
            AI ARCADE
          </h1>
          <p className="text-text-secondary text-sm mt-1">创建新账号</p>
        </div>

        {/* 表单 */}
        <div className="glass-panel rounded-2xl p-6">
          <RegisterForm onSubmit={handleSubmit} error={error} loading={loading} />
        </div>
      </div>
    </div>
  );
}