#!/bin/bash
# ============================================================
#  TongueScan iOS 一键构建脚本
#  在 Mac 上双击运行，或在终端中执行: bash setup-and-build.sh
# ============================================================

set -e

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

print_step() {
  echo ""
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${BOLD}  步骤 $1: $2${NC}"
  echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

print_ok() {
  echo -e "${GREEN}  ✅ $1${NC}"
}

print_warn() {
  echo -e "${YELLOW}  ⚠️  $1${NC}"
}

print_err() {
  echo -e "${RED}  ❌ $1${NC}"
}

pause_prompt() {
  echo ""
  echo -e "${YELLOW}  👆 完成上面的操作后，按 Enter 继续...${NC}"
  read -r
}

# ============================================================
echo ""
echo -e "${BOLD}${CYAN}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║   TongueScan iOS App Store 一键构建工具  ║"
echo "  ╚══════════════════════════════════════════╝"
echo -e "${NC}"
echo "  本脚本将引导你完成以下操作："
echo "  1. 检查环境 → 2. 安装依赖 → 3. 配置参数"
echo "  4. 构建 iOS → 5. 提交 App Store"
echo ""

# 切换到脚本所在目录
cd "$(dirname "$0")"
echo -e "  📁 项目路径: ${BOLD}$(pwd)${NC}"
echo ""

# ============================================================
print_step "1/7" "检查环境"
# ============================================================

# Check Node.js
if command -v node &> /dev/null; then
  NODE_VER=$(node --version)
  print_ok "Node.js 已安装: $NODE_VER"
else
  print_err "Node.js 未安装！"
  echo ""
  echo "  请先安装 Node.js："
  echo "  方法一: 打开 https://nodejs.org 下载 LTS 版本安装"
  echo "  方法二: brew install node"
  echo ""
  echo "  安装完成后重新运行本脚本。"
  exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
  NPM_VER=$(npm --version)
  print_ok "npm 已安装: v$NPM_VER"
else
  print_err "npm 未安装！请重新安装 Node.js"
  exit 1
fi

# ============================================================
print_step "2/7" "安装项目依赖"
# ============================================================

echo "  正在安装主项目依赖（可能需要1-2分钟）..."
npm install --loglevel=error
print_ok "主项目依赖安装完成"

echo "  正在安装后端服务器依赖..."
cd server
npm install --loglevel=error
cd ..
print_ok "服务器依赖安装完成"

# ============================================================
print_step "3/7" "安装 EAS CLI"
# ============================================================

if command -v eas &> /dev/null; then
  EAS_VER=$(eas --version 2>/dev/null || echo "unknown")
  print_ok "EAS CLI 已安装: $EAS_VER"
else
  echo "  正在全局安装 eas-cli..."
  npm install -g eas-cli
  print_ok "EAS CLI 安装完成"
fi

# ============================================================
print_step "4/7" "登录 Expo 账号"
# ============================================================

EAS_USER=$(eas whoami 2>/dev/null || echo "")
if [ -n "$EAS_USER" ]; then
  print_ok "已登录 Expo 账号: $EAS_USER"
else
  print_warn "需要登录 Expo 账号"
  echo ""
  echo "  请输入 Expo 账号信息（问 App 开发者要）："
  eas login
  echo ""
  print_ok "登录成功"
fi

# ============================================================
print_step "5/7" "配置 App Store 参数"
# ============================================================

echo ""
echo "  在继续之前，请确认你已经完成以下操作："
echo ""
echo "  📋 在 App Store Connect (https://appstoreconnect.apple.com) 中："
echo "     1. 创建了 App（Bundle ID: com.tonguescan.app）"
echo "     2. 创建了 4 个内购商品（详见 IOS_APP_STORE_GUIDE.md 第4节）"
echo "     3. 记下了 Apple ID（数字）和 Team ID"
echo ""
echo -e "  ${BOLD}详细步骤请参考: IOS_APP_STORE_GUIDE.md${NC}"
echo ""

# 读取 Apple ID
CURRENT_ASC_ID=$(grep -o '"ascAppId": "[^"]*"' eas.json | cut -d'"' -f4)
if [ "$CURRENT_ASC_ID" = "YOUR_APP_STORE_CONNECT_APP_ID" ] || [ -z "$CURRENT_ASC_ID" ]; then
  echo -e "  ${YELLOW}请输入 App Store Connect 中的 Apple ID（纯数字，如 1234567890）：${NC}"
  read -r ASC_APP_ID
  if [ -n "$ASC_APP_ID" ]; then
    # macOS sed requires -i '' syntax
    sed -i '' "s/YOUR_APP_STORE_CONNECT_APP_ID/$ASC_APP_ID/" eas.json 2>/dev/null || \
    sed -i "s/YOUR_APP_STORE_CONNECT_APP_ID/$ASC_APP_ID/" eas.json
    print_ok "Apple ID 已写入: $ASC_APP_ID"
  fi
else
  print_ok "Apple ID 已配置: $CURRENT_ASC_ID"
fi

# 读取 Team ID
CURRENT_TEAM_ID=$(grep -o '"appleTeamId": "[^"]*"' eas.json | cut -d'"' -f4)
if [ "$CURRENT_TEAM_ID" = "YOUR_APPLE_TEAM_ID" ] || [ -z "$CURRENT_TEAM_ID" ]; then
  echo -e "  ${YELLOW}请输入 Apple Developer Team ID（10位字母数字）：${NC}"
  echo "  （在 https://developer.apple.com/account 的会员资格详情中查看）"
  read -r TEAM_ID
  if [ -n "$TEAM_ID" ]; then
    sed -i '' "s/YOUR_APPLE_TEAM_ID/$TEAM_ID/" eas.json 2>/dev/null || \
    sed -i "s/YOUR_APPLE_TEAM_ID/$TEAM_ID/" eas.json
    print_ok "Team ID 已写入: $TEAM_ID"
  fi
else
  print_ok "Team ID 已配置: $CURRENT_TEAM_ID"
fi

# 服务器地址
echo ""
echo -e "  ${YELLOW}后端服务器地址（必须是 HTTPS 公网地址）：${NC}"
echo "  当前地址: $(grep -o "DEFAULT_BACKEND_URL = '[^']*'" src/services/api.ts | cut -d"'" -f2)"
echo "  如果已经部署了服务器，请输入新地址（直接回车跳过）："
read -r SERVER_URL
if [ -n "$SERVER_URL" ]; then
  # Escape slashes for sed
  ESCAPED_URL=$(echo "$SERVER_URL" | sed 's/[\/&]/\\&/g')
  sed -i '' "s|http://192.168.31.110:3000|$SERVER_URL|" src/services/api.ts 2>/dev/null || \
  sed -i "s|http://192.168.31.110:3000|$SERVER_URL|" src/services/api.ts
  print_ok "服务器地址已更新: $SERVER_URL"
else
  print_warn "跳过，保持当前地址（上线前必须改为公网 HTTPS 地址！）"
fi

# ============================================================
print_step "6/7" "构建 iOS 生产版本"
# ============================================================

echo ""
echo "  即将开始构建 iOS App（需要 10-20 分钟）"
echo "  构建在 Expo 云端完成，不需要本地 Xcode"
echo ""
echo "  ⚡ 首次构建时会要求登录 Apple 开发者账号"
echo "     并自动生成证书和配置文件"
echo ""
echo -e "  ${YELLOW}准备好了吗？按 Enter 开始构建，输入 s 跳过：${NC}"
read -r SKIP_BUILD

if [ "$SKIP_BUILD" != "s" ]; then
  echo ""
  echo "  🔨 开始构建..."
  echo ""
  eas build --platform ios --profile production

  BUILD_EXIT=$?
  if [ $BUILD_EXIT -eq 0 ]; then
    print_ok "iOS 构建完成！"
  else
    print_err "构建失败，请查看上面的错误信息"
    echo "  常见原因："
    echo "  - Apple 账号登录失败 → 检查账号密码"
    echo "  - Bundle ID 冲突 → 确认 App Store Connect 中已创建"
    echo "  - 证书问题 → 在 developer.apple.com 检查"
    echo ""
    echo "  修复后重新运行本脚本即可。"
    exit 1
  fi
else
  print_warn "跳过构建"
fi

# ============================================================
print_step "7/7" "提交到 App Store"
# ============================================================

echo ""
echo "  即将把构建好的 App 提交到 App Store Connect"
echo ""
echo -e "  ${YELLOW}确认提交？按 Enter 继续，输入 s 跳过：${NC}"
read -r SKIP_SUBMIT

if [ "$SKIP_SUBMIT" != "s" ]; then
  echo ""
  echo "  📤 正在提交..."
  echo ""
  eas submit --platform ios --profile production --latest

  SUBMIT_EXIT=$?
  if [ $SUBMIT_EXIT -eq 0 ]; then
    print_ok "提交成功！"
  else
    print_err "提交失败，请查看上面的错误信息"
    echo "  如果需要 App Store Connect API Key："
    echo "  1. 打开 https://appstoreconnect.apple.com/access/api"
    echo "  2. 点 '+' 生成新 Key（权限选 App Manager）"
    echo "  3. 下载 .p8 文件，记下 Key ID 和 Issuer ID"
    echo "  4. 重新运行本脚本"
    exit 1
  fi
else
  print_warn "跳过提交"
  echo ""
  echo "  之后手动提交可以运行："
  echo "  eas submit --platform ios --profile production --latest"
fi

# ============================================================
echo ""
echo -e "${GREEN}${BOLD}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║           🎉 全部完成！                  ║"
echo "  ╚══════════════════════════════════════════╝"
echo -e "${NC}"
echo "  接下来你需要在 App Store Connect 网页上："
echo ""
echo "  1. 等待 5-10 分钟让 Apple 处理构建版本"
echo "  2. 在 '1.0 准备提交' 中选择构建版本"
echo "  3. 上传截图（首页、扫描页、分析结果页、购买页）"
echo "  4. 填写 App 描述和关键词"
echo "  5. 设置隐私政策 URL"
echo "  6. 点击 '提交以供审核'"
echo ""
echo -e "  📖 详细说明请参考: ${BOLD}IOS_APP_STORE_GUIDE.md${NC}"
echo ""
