# TongueScan 舌诊助手

AI-powered tongue diagnosis app based on Traditional Chinese Medicine (TCM) principles.

基于中医舌诊原理的AI智能舌象分析应用。

## Features 功能

- **Tongue Photo Capture** - Take or select tongue photos / 拍摄或选择舌头照片
- **AI Vision Analysis** - Analyzes 4 key features / AI分析4个关键特征:
  - Tongue tip color 舌尖颜色
  - Tongue coating 舌苔
  - Tooth marks 齿痕
  - Tongue root color 舌根颜色
- **Bilingual Support** - Chinese/English switch / 中英文切换
- **Structured Results** - Feature cards with confidence levels / 结构化结果展示

## Tech Stack 技术栈

- **Framework**: Expo (React Native) + TypeScript
- **Navigation**: Expo Router (file-based routing)
- **UI**: Custom components + Linear Gradient
- **i18n**: i18next + react-i18next
- **Vision AI**: OpenAI-compatible API (GPT-4o, DeepSeek-VL, etc.)

## Setup 安装

### Prerequisites 前提条件

1. [Node.js](https://nodejs.org/) (v18+)
2. [Expo Go](https://expo.dev/go) app on your Android phone (for testing)

### Install 安装依赖

```bash
cd TongueScan
npm install
```

If you encounter version conflicts, run:
```bash
npx expo install --fix
```

### Run 运行

```bash
npx expo start
```

Then scan the QR code with Expo Go app on your Android phone.

### Configure API 配置API

1. Open the app
2. Go to **Settings** (gear icon on home page)
3. Enter your Vision API configuration:
   - **API Base URL**: e.g. `https://api.openai.com/v1`
   - **API Key**: Your API key
   - **Model**: e.g. `gpt-4o`
4. Save

Supported APIs (any OpenAI-compatible vision API):
- OpenAI GPT-4o
- DeepSeek VL
- Google Gemini (via OpenAI-compatible proxy)
- Any other vision model with OpenAI-compatible endpoint

## Build APK 构建安卓包

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

Or use EAS Build:
```bash
npx eas-cli build --platform android
```

## Disclaimer 免责声明

This app is for reference only and does not constitute medical diagnosis.
Please consult a professional doctor for health concerns.

本应用分析结果仅供参考，不构成医疗诊断。如有健康问题请咨询专业医生。
