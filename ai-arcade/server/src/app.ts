import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { config } from './config/index.js';
import { initSchema } from './db/index.js';
import { runMigrations } from './db/migrate.js';
import { runSeed } from './db/seed.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';

import authRoutes from './routes/auth.js';
import lobbyRoutes from './routes/lobby.js';
import gameRoutes from './routes/game.js';
import coinRoutes from './routes/coin.js';
import checkinRoutes from './routes/checkin.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ============================================================
//  Express 应用入口
// ============================================================

const app = express();

// ---- 安全 & 基础中间件 ----
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ---- 全局速率限制 ----
app.use('/api', apiLimiter);

// ---- 健康检查 ----
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ---- 业务路由 ----
app.use('/api/auth', authRoutes);
app.use('/api/lobby', lobbyRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/coins', coinRoutes);
app.use('/api/checkin', checkinRoutes);

// ---- API 404 兜底（仅对 /api 开头的路径返回 JSON）----
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: '接口不存在' });
});

// ---- 生产环境：serve 前端静态文件 + SPA 路由兜底 ----
const clientDistPath = resolve(__dirname, '../../client/dist');
if (existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  // SPA 兜底：所有非 /api 路径返回 index.html，交给前端路由处理
  app.get('*', (_req, res) => {
    res.sendFile(resolve(clientDistPath, 'index.html'));
  });
  logger.info(`Static files served from: ${clientDistPath}`);
} else {
  logger.warn(`Client dist not found at ${clientDistPath} — skipping static file serving`);
}

// ---- 统一错误处理（必须最后注册）----
app.use(errorHandler);

// ---- 启动 ----
function start(): void {
  // 初始化数据库（幂等）：schema → 迁移 → 种子
  logger.info('Initializing database...');
  initSchema();
  runMigrations();
  runSeed();
  logger.info('Database ready.');

  app.listen(config.port, () => {
    logger.info(`\n`);
    logger.info(`╔══════════════════════════════════════╗`);
    logger.info(`║   AI Arcade Server                   ║`);
    logger.info(`║   Port: ${config.port.toString().padEnd(28)}║`);
    logger.info(`║   DB:   ${config.db.path.padEnd(28)}║`);
    logger.info(`╚══════════════════════════════════════╝`);
    logger.info(`\n`);
  });
}

start();

export default app;
