// ============================================================
//  API 错误类 — 统一错误格式
//  使用: throw new ApiError(404, 'GAME_NOT_FOUND', '游戏不存在')
// ============================================================

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** 常用工厂方法 */
  static badRequest(code: string, message: string) {
    return new ApiError(400, code, message);
  }

  static unauthorized(message = '未登录或登录已过期') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = '无权限访问') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(code: string, message: string) {
    return new ApiError(404, code, message);
  }

  static conflict(code: string, message: string) {
    return new ApiError(409, code, message);
  }

  static internal(message = '服务器内部错误') {
    return new ApiError(500, 'INTERNAL_ERROR', message);
  }
}
