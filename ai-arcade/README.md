# AI Arcade

AI 驱动的赛博朋克风格文字游戏大厅。集成智谱 AI（GLM 系列），支持 AI 推理、社交博弈、休闲解压等多种游戏类型。

## 快速开始

### 本地开发

```bash
# 1. 安装后端依赖
cd server && npm install

# 2. 复制环境变量模板并填入你的智谱 AI Key
cp .env.example .env
# 编辑 .env，填入 AI_SMART_API_KEY / AI_STANDARD_API_KEY / AI_CHEAP_API_KEY

# 3. 初始化数据库（建表 + 种子数据）
npm run db:init

# 4. 启动后端（端口 3001）
npm run dev

# 5. 新开终端，安装前端依赖并启动
cd ../client && npm install && npm run dev
# 前端运行在 http://localhost:5173
```

### 获取智谱 AI API Key

1. 访问 https://open.bigmodel.cn/
2. 注册账号
3. 进入「控制台」→「API Keys」
4. 创建并复制你的 API Key

## 一键部署到 Zeabur（免费）

### 方式一：一键推送 + Zeabur 部署（推荐）

```bash
# 1. 先在 GitHub 上创建一个空仓库（不要勾选 README）
# 2. 在项目根目录运行推送脚本：
bash push-to-github.sh
# 脚本会引导你完成 Git 初始化和代码推送
```

推送成功后，登录 [Zeabur](https://zeabur.com)，用 GitHub 账号登录，导入仓库即可自动部署。

> **详细图文教程请查看 `deploy-guide.html`**（用浏览器打开即可阅读，小白也能跟着操作）

### 方式二：GitHub Desktop（纯图形界面）

如果不熟悉命令行，可以使用 [GitHub Desktop](https://desktop.github.com/) 图形界面工具推送代码，具体步骤见 `deploy-guide.html` 第 3 步。

### 部署后必做事项

1. **添加环境变量** — 在 Zeabur 的 Variables 中填入智谱 AI Key 和 JWT_SECRET
2. **挂载持久卷** — 在 Volumes 中添加 `/app/data` 路径，防止数据丢失
3. **生成域名** — 在 Networking 中点击 Generate Domain，获取公网网址

## 项目结构

```
ai-arcade/
├── client/              # 前端 — React + Vite + TailwindCSS
├── server/              # 后端 — Express + TypeScript + SQLite
├── shared/              # 前后端共享类型定义
├── Dockerfile           # 多阶段构建镜像（前端+后端一体化）
├── .dockerignore        # Docker 构建忽略规则
├── .gitignore           # Git 忽略规则
├── .env.example         # 环境变量模板（列出所有所需密钥）
├── push-to-github.sh    # 一键推送 GitHub 脚本
└── deploy-guide.html    # 傻瓜式 Zeabur 部署图文教程
```

## 部署架构

```
GitHub 仓库 → Zeabur 自动拉取 → Docker 多阶段构建
                                    ├─ Stage 1: 编译前端 (Vite build)
                                    ├─ Stage 2: 编译后端 (tsc + flatten)
                                    └─ Stage 3: 生产镜像
                                         ├─ Express 服务 (端口 3001)
                                         ├─ 自动建表 + Seed 游戏数据
                                         ├─ SQLite 持久卷 (/app/data)
                                         └─ 前端静态文件托管
```

## 技术栈

- **前端**: React 19, Vite, TailwindCSS, Zustand, Axios
- **后端**: Express, TypeScript, better-sqlite3, JWT
- **AI**: 智谱 AI GLM-4-Plus / GLM-4-Flash
- **数据库**: SQLite (WAL 模式)
- **部署**: Docker + Zeabur
