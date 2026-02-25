#!/bin/bash
# ============================================================
#  TongueScan iOS 快速更新脚本
#  用途：App 代码修改后，重新构建并提交到 App Store
#  运行：bash update-and-submit.sh
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

cd "$(dirname "$0")"

echo ""
echo -e "${CYAN}${BOLD}  TongueScan iOS 快速更新${NC}"
echo ""

# 检查是否已登录
EAS_USER=$(eas whoami 2>/dev/null || echo "")
if [ -z "$EAS_USER" ]; then
  echo -e "${YELLOW}  需要先登录 Expo 账号${NC}"
  eas login
fi

# 自动递增版本号
CURRENT_VER=$(grep -o '"version": "[^"]*"' app.json | head -1 | cut -d'"' -f4)
echo -e "  当前版本: ${BOLD}$CURRENT_VER${NC}"
echo -e "${YELLOW}  输入新版本号（如 1.0.1），直接回车保持不变:${NC}"
read -r NEW_VER
if [ -n "$NEW_VER" ]; then
  sed -i '' "s/\"version\": \"$CURRENT_VER\"/\"version\": \"$NEW_VER\"/" app.json 2>/dev/null || \
  sed -i "s/\"version\": \"$CURRENT_VER\"/\"version\": \"$NEW_VER\"/" app.json
  echo -e "${GREEN}  版本已更新: $CURRENT_VER -> $NEW_VER${NC}"
fi

# 构建
echo ""
echo -e "  ${BOLD}开始构建 iOS...${NC}"
echo ""
eas build --platform ios --profile production

echo ""
echo -e "${GREEN}  构建完成！${NC}"
echo ""

# 提交
echo -e "${YELLOW}  是否立即提交到 App Store？(Y/n)${NC}"
read -r DO_SUBMIT
if [ "$DO_SUBMIT" != "n" ] && [ "$DO_SUBMIT" != "N" ]; then
  eas submit --platform ios --profile production --latest
  echo ""
  echo -e "${GREEN}${BOLD}  提交成功！去 App Store Connect 提交审核即可。${NC}"
else
  echo ""
  echo "  稍后手动提交: eas submit --platform ios --profile production --latest"
fi

echo ""
