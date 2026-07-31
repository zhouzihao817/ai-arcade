// ============================================================
//  GameContainer — 统一游戏运行容器 (v2 精装修版)
//  布局：顶部状态栏 + 中间对话区 + 底部输入区
//  ============================================================

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { useSSE } from '../../hooks/useSSE';
import { getGameOpening } from '../../config/gameOpenings';
import StatusBar from './StatusBar';
import ChatArea from './ChatArea';
import InputArea from './InputArea';
import BreakthroughToast from './BreakthroughToast';

export default function GameContainer() {
  const navigate = useNavigate();
  const { currentGame, sessionId, messages, addMessage } = useGameStore();
  const { sendMessage, cancelStream } = useSSE();
  const openingInjected = useRef(false);

  // 没有游戏信息时重定向回大厅
  useEffect(() => {
    if (!currentGame || !sessionId) {
      navigate('/', { replace: true });
    }
  }, [currentGame, sessionId, navigate]);

  // 注入开场白（仅一次，防止 StrictMode 重复注入）
  useEffect(() => {
    if (currentGame && sessionId && !openingInjected.current && messages.length === 0) {
      const opening = getGameOpening(currentGame.gameId);
      if (opening) {
        addMessage({ role: 'assistant', content: opening });
      }
      openingInjected.current = true;
    }
  }, [currentGame, sessionId, messages.length, addMessage]);

  // 注意：不在 useEffect cleanup 中调用 endGame，
  // 因为 React StrictMode 双挂载会提前终止会话。
  // 会话结束由 StatusBar 的返回大厅按钮显式触发。

  if (!currentGame || !sessionId) {
    return null;
  }

  return (
    <div className="h-full flex flex-col">
      {/* ---- 线索突破浮动提示（全局定位）---- */}
      <BreakthroughToast />

      {/* ---- 顶部状态栏 ---- */}
      <StatusBar />

      {/* ---- 中间对话区 ---- */}
      <ChatArea />

      {/* ---- 底部输入区 ---- */}
      <InputArea onSend={sendMessage} onCancel={cancelStream} />
    </div>
  );
}