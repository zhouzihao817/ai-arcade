# ============================================================
#  AI Arcade — 一体化部署 Dockerfile
#  多阶段构建：前端 → 后端 → 生产镜像
#  最终镜像：后端 Express 同时提供 API + 前端静态文件
# ============================================================

# ===== Stage 1: 构建前端 =====
FROM node:20-slim AS client-builder

WORKDIR /app

# 先复制 package 文件，利用 Docker 缓存层加速构建
COPY client/package.json client/package-lock.json* ./client/
COPY shared/ ./shared/

WORKDIR /app/client
RUN npm ci

# 复制源码并构建
COPY client/ ./
RUN npm run build

# ===== Stage 2: 构建后端 =====
FROM node:20-slim AS server-builder

# 安装 better-sqlite3 编译所需的工具链
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY server/package.json server/package-lock.json* ./server/
COPY shared/ ./shared/

WORKDIR /app/server
RUN npm ci

# 复制源码并编译 TypeScript
# build 脚本已包含：tsc → flatten（拍平输出目录）→ copy:sql（复制 SQL 文件）
COPY server/ ./
RUN npm run build

# ===== Stage 3: 生产镜像 =====
FROM node:20-slim AS production

# 安装 better-sqlite3 运行时所需的工具链
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 安装生产依赖（不装 devDependencies）
COPY server/package.json server/package-lock.json* ./
RUN npm ci --omit=dev

# 复制编译后的后端代码
COPY --from=server-builder /app/server/dist ./dist

# 复制构建好的前端静态文件
COPY --from=client-builder /app/client/dist ./client/dist

# 创建 SQLite 数据目录（Zeabur 会挂载持久卷到这里）
RUN mkdir -p /app/data

# 暴露端口
EXPOSE 3001

# 环境变量默认值
ENV PORT=3001
ENV DB_PATH=/app/data/arcade.db
ENV NODE_ENV=production

# 启动服务器（会自动执行：建表 → 迁移 → 种子数据 → 监听端口）
CMD ["node", "dist/app.js"]
