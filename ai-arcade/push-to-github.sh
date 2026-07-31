#!/usr/bin/env bash
# ============================================================
#  AI Arcade — 一键推送 GitHub 脚本
#  用法: bash push-to-github.sh
#  会自动初始化 Git、添加文件、提交并推送到你的 GitHub 仓库
# ============================================================

set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   AI Arcade → GitHub 一键推送工具         ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ---- 检查 git 是否安装 ----
if ! command -v git &> /dev/null; then
  echo "❌ 未检测到 git，请先安装："
  echo "   Mac:  brew install git"
  echo "   Win:  https://git-scm.com/download/win"
  exit 1
fi

echo "✅ 检测到 git: $(git --version)"
echo ""

# ---- 初始化 Git（如果尚未初始化）----
if [ ! -d .git ]; then
  echo "📦 初始化 Git 仓库..."
  git init
  git branch -M main
  echo ""
fi

# ---- 配置用户信息（如果尚未配置）----
GIT_NAME=$(git config user.name)
GIT_EMAIL=$(git config user.email)

if [ -z "$GIT_NAME" ] || [ -z "$GIT_EMAIL" ]; then
  echo "⚠️  Git 用户信息未配置，请先运行以下两行命令（只需一次）："
  echo ""
  echo "   git config --global user.name  \"你的名字\""
  echo "   git config --global user.email \"你的邮箱@example.com\""
  echo ""
  echo "配置完成后重新运行本脚本。"
  exit 1
fi

echo "✅ Git 用户: $GIT_NAME <$GIT_EMAIL>"
echo ""

# ---- 添加文件 ----
echo "📦 添加文件到暂存区..."
git add -A

# 检查是否有文件需要提交
if git diff --cached --quiet; then
  echo "ℹ️  没有新的变更需要提交。"
else
  echo "💾 提交变更..."
  git commit -m "feat: AI Arcade 游戏大厅 — 准备部署"
  echo "✅ 提交完成"
fi
echo ""

# ---- 询问 GitHub 仓库地址 ----
echo "──────────────────────────────────────────"
echo "🔧 现在需要你的 GitHub 仓库地址"
echo ""
echo "   如果还没创建仓库，请先去 GitHub 创建一个："
echo "   1. 打开 https://github.com/new"
echo "   2. 仓库名填: ai-arcade"
echo "   3. 选择 Public（公开）"
echo "   4. ❌ 不要勾选 'Add a README'"
echo "   5. 点击 'Create repository'"
echo ""
echo "   创建后，复制仓库地址（格式如："
echo "   https://github.com/你的用户名/ai-arcade.git）"
echo "──────────────────────────────────────────"
echo ""
read -p "📋 请粘贴你的 GitHub 仓库地址: " REPO_URL

if [ -z "$REPO_URL" ]; then
  echo "❌ 仓库地址不能为空"
  exit 1
fi

# ---- 添加远程仓库 ----
if git remote get-url origin &> /dev/null; then
  echo "🔄 更新远程仓库地址..."
  git remote set-url origin "$REPO_URL"
else
  echo "🔗 添加远程仓库..."
  git remote add origin "$REPO_URL"
fi

echo ""

# ---- 推送 ----
echo "🚀 推送代码到 GitHub..."
echo "   （如果提示输入用户名和密码，"
echo "    密码处请填 GitHub Personal Access Token，不是登录密码）"
echo ""
git push -u origin main

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   ✅ 推送成功！                            ║"
echo "║                                            ║"
echo "║   代码已上传到 GitHub                      ║"
echo "║   接下来请在 Zeabur 中导入此仓库           ║"
echo "║   详见部署教程 deploy-guide.html           ║"
echo "╚══════════════════════════════════════════╝"
echo ""
