// ============================================================
//  CoinStore — 全局积分状态（带呼吸灯效果）
//  当积分变化时触发短暂的脉冲动画
//  ============================================================

import { create } from 'zustand';

interface CoinState {
  /** 是否正在播放"积分变化"的呼吸动画 */
  pulseActive: boolean;
  /** 触发呼吸动画 */
  triggerPulse: () => void;
  /** 停止呼吸动画 */
  stopPulse: () => void;
}

export const useCoinStore = create<CoinState>()((set) => ({
  pulseActive: false,

  triggerPulse: () => {
    set({ pulseActive: true });
    setTimeout(() => set({ pulseActive: false }), 1200);
  },

  stopPulse: () => set({ pulseActive: false }),
}));