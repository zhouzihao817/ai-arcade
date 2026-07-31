// ============================================================
//  Prompt 模板引擎
//  支持 {{variable}} 语法的变量插值
//  用法: renderPrompt(template, { game_name: '侦探', user_score: 1000 })
// ============================================================

/** 模板变量值类型（支持字符串/数字/布尔，统一转 string） */
export type PromptVariable = string | number | boolean | null | undefined;

/** 模板变量字典 */
export type PromptVariables = Record<string, PromptVariable>;

/** {{变量名}} 匹配正则 — 支持字母、数字、下划线 */
const VAR_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

/**
 * 将模板中的 {{variable}} 替换为实际值
 * - 未匹配的变量保留原文（便于发现拼写错误）
 * - 值为 null/undefined 时替换为空字符串
 * - 其他类型调用 String() 转换
 */
export function renderPrompt(
  template: string,
  variables: PromptVariables,
): string {
  return template.replace(VAR_PATTERN, (match, varName: string) => {
    if (!(varName in variables)) {
      // 变量未提供，保留原文（方便调试）
      return match;
    }
    const value = variables[varName];
    if (value === null || value === undefined) {
      return '';
    }
    return String(value);
  });
}

/**
 * 从模板中提取所有变量名（用于校验 / 文档展示）
 * 返回去重后的变量名数组
 */
export function extractVariables(template: string): string[] {
  const names = new Set<string>();
  let match: RegExpExecArray | null;
  const pattern = new RegExp(VAR_PATTERN);
  while ((match = pattern.exec(template)) !== null) {
    names.add(match[1]);
  }
  return Array.from(names);
}

/**
 * 构建默认变量上下文
 * 将游戏元数据 + 用户信息组装为 Prompt 变量字典
 * 模板中可直接使用 {{game_name}} {{game_type}} {{user_name}} {{user_score}} 等
 */
export function buildDefaultVariables(params: {
  gameName: string;
  gameId: string;
  gameType: string;         // 来自标签的第一个，如 "悬疑推理"
  userName: string;
  userScore: number;
  playCount: number;
}): PromptVariables {
  return {
    game_name: params.gameName,
    game_id: params.gameId,
    game_type: params.gameType,
    user_name: params.userName,
    user_score: params.userScore,
    play_count: params.playCount,
  };
}

/**
 * 解析 game_config JSON 字符串，将所有键值对展平为 Prompt 变量
 * 例如 {"suspect_level": 100} → { suspect_level: "100" }
 * 这些变量可在模板中用 {{suspect_level}} 引用
 *
 * @param gameConfigJson 数据库 game_config 列的 JSON 字符串
 * @returns 展平后的变量字典（解析失败返回空对象）
 */
export function buildConfigVariables(gameConfigJson: string): PromptVariables {
  if (!gameConfigJson) return {};
  try {
    const config = JSON.parse(gameConfigJson) as Record<string, unknown>;
    const variables: PromptVariables = {};
    for (const [key, value] of Object.entries(config)) {
      variables[key] = value as PromptVariable;
    }
    return variables;
  } catch {
    return {};
  }
}
