// ============================================================
//  DirectiveParser — AI 回复中的隐藏指令解析器
//  从 SSE 流式回复中拦截 [DECREASE_SUSPECT_LEVEL: N] 等指令
//  支持"跨 chunk 部分匹配"：指令可能被拆分到多个 delta 中
// ============================================================

/** 完整指令正则：[DECREASE_SUSPECT_LEVEL: 20] */
const COMPLETE_DIRECTIVE_REGEX = /\[DECREASE_SUSPECT_LEVEL:\s*(\d+)\s*\]/g;

/** 指令前缀常量（用于检测部分匹配） */
const DIRECTIVE_PREFIX = '[DECREASE_SUSPECT_LEVEL:';

export interface ParsedDirective {
  /** 清理后的文本（已移除完整指令 + 暂存部分指令） */
  cleanContent: string;
  /** 解析出的指令列表 */
  directives: DirectiveAction[];
}

export interface DirectiveAction {
  type: 'DECREASE_SUSPECT_LEVEL';
  amount: number;
}

/**
 * 解析缓冲区中的隐藏指令
 *
 * 处理逻辑：
 * 1. 提取所有完整指令 [DECREASE_SUSPECT_LEVEL: N] 并从文本中移除
 * 2. 检测缓冲区末尾的部分指令（可能被 SSE 拆分到多个 chunk）
 *    例如 "[DECREASE_SUSPECT" 或 "[DECREASE_SUSPECT_LEVEL: 2"
 *    将部分指令暂存（不显示给用户），等待后续 chunk 补全
 *
 * @param buffer 累积的原始流式文本
 * @returns 清理后文本 + 解析出的指令
 */
export function parseDirectives(buffer: string): ParsedDirective {
  const directives: DirectiveAction[] = [];

  // 1. 提取完整指令
  COMPLETE_DIRECTIVE_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = COMPLETE_DIRECTIVE_REGEX.exec(buffer)) !== null) {
    directives.push({
      type: 'DECREASE_SUSPECT_LEVEL',
      amount: parseInt(match[1], 10),
    });
  }
  let cleaned = buffer.replace(COMPLETE_DIRECTIVE_REGEX, '');

  // 2. 暂存末尾的部分指令
  //    先检测带冒号+数字的部分："[DECREASE_SUSPECT_LEVEL: 20"（缺少右括号）
  const PARTIAL_WITH_NUMBER = /\[DECREASE_SUSPECT_LEVEL:\s*\d*\s*$/;
  const partialNumMatch = cleaned.match(PARTIAL_WITH_NUMBER);
  if (partialNumMatch) {
    cleaned = cleaned.slice(0, cleaned.length - partialNumMatch[0].length);
  } else {
    // 检测指令前缀的部分匹配："[DECREASE_SUSPECT_LEVEL" "[DECREASE" "[D" "["
    for (let len = DIRECTIVE_PREFIX.length; len >= 1; len--) {
      const tail = cleaned.slice(-len);
      if (DIRECTIVE_PREFIX.startsWith(tail)) {
        cleaned = cleaned.slice(0, cleaned.length - len);
        break;
      }
    }
  }

  return { cleanContent: cleaned, directives };
}
