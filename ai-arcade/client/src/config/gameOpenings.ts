// ============================================================
//  游戏开场白配置 — 按 gameId 映射预置的 AI 开场消息
//  进入游戏后立即显示，无需等待 API 调用
//  ============================================================

export const GAME_OPENINGS: Record<string, string> = {
  '001':
    '欢迎来到审讯室，三名嫌疑人已在隔壁等候。你想先审问谁？或者想查看现场线索？',
};

/** 获取游戏开场白，没有则返回 null */
export function getGameOpening(gameId: string): string | null {
  return GAME_OPENINGS[gameId] ?? null;
}