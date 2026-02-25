# TongueScan iOS App Store 上架完整指南

> 本指南专为"计算机小白"编写，每一步都有详细说明。请按顺序操作，不要跳步。

---

## 🚀 最快上手方式（一键脚本）

如果你只想尽快搞定，只需要做 **三件事**：

### 第一步：网页操作（20 分钟）
1. 打开 https://appstoreconnect.apple.com 登录 Apple 开发者账号
2. 创建 App（详见第 3 节）
3. 创建 4 个内购商品（详见第 4 节）
4. 记下 **Apple ID**（数字）和 **Team ID**

### 第二步：运行一键脚本（30 分钟）
1. 解压收到的 `TongueScan-iOS.zip` 文件
2. 打开 Mac 的 **终端**（启动台 → 搜索"终端"）
3. 输入以下命令（把路径换成你解压的位置）：

```bash
cd ~/Downloads/TongueScan    # 换成实际路径
bash setup-and-build.sh
```

4. 脚本会一步步引导你，按提示输入信息即可

### 第三步：在网页上提交审核（10 分钟）
1. 回到 App Store Connect
2. 上传截图、填写描述（脚本完成后会提示你）
3. 点击"提交以供审核"

**就这么简单！** 下面是每一步的详细说明，遇到问题时参考。

---

## 目录

1. [你需要准备什么](#1-你需要准备什么)
2. [安装必要工具](#2-安装必要工具)
3. [在 App Store Connect 创建 App](#3-在-app-store-connect-创建-app)
4. [创建内购商品 (IAP)](#4-创建内购商品-iap)
5. [配置项目参数](#5-配置项目参数)
6. [部署后端服务器](#6-部署后端服务器)
7. [构建 iOS 安装包](#7-构建-ios-安装包)
8. [提交到 App Store Connect](#8-提交到-app-store-connect)
9. [填写 App Store 信息](#9-填写-app-store-信息)
10. [提交审核](#10-提交审核)
11. [常见问题](#11-常见问题)

---

## 1. 你需要准备什么

- **一台 Mac 电脑**（macOS 13+）— 用于 Xcode 签名相关操作
- **Apple 开发者账号**（已有，账号持有人提供登录信息）
- **Node.js 18+**（Mac 上安装）
- **项目源代码**（这个文件夹，拷贝到 Mac 上）
- **后端服务器的公网地址**（见第 6 节）
- **一个隐私政策网页 URL**（见第 9 节）

---

## 2. 安装必要工具

打开 Mac 上的 **终端**（在"启动台" → 搜索"终端"或"Terminal"）。

### 2.1 安装 Node.js

如果 Mac 上还没有 Node.js：

```bash
# 方法一：去官网下载安装包（推荐小白使用）
# 访问 https://nodejs.org/ → 下载 LTS 版本 → 双击安装

# 方法二：用 Homebrew（如果已安装 Homebrew）
brew install node
```

验证安装：
```bash
node --version   # 应显示 v18.x 或更高
npm --version    # 应显示 9.x 或更高
```

### 2.2 安装 EAS CLI

```bash
npm install -g eas-cli
```

### 2.3 登录 Expo 账号

```bash
eas login
```

输入 Expo 账号：
- 用户名：`brantxue`
- 密码：（问账号持有人要）

### 2.4 安装项目依赖

在终端中进入项目文件夹：

```bash
cd /path/to/TongueScan    # 替换成实际路径
npm install
```

---

## 3. 在 App Store Connect 创建 App

### 3.1 登录 App Store Connect

1. 用浏览器打开 **https://appstoreconnect.apple.com**
2. 用 Apple 开发者账号登录

### 3.2 创建新 App

1. 点击左上角 **"我的 App"**（My Apps）
2. 点击左上角 **"+"** → **"新建 App"**（New App）
3. 填写以下信息：

| 字段 | 填写内容 |
|------|----------|
| 平台 | 勾选 **iOS** |
| 名称 | `舌诊助手 - AI智能舌象分析` |
| 主要语言 | 简体中文 |
| 套装 ID (Bundle ID) | 选择 `com.tonguescan.app`（如果没有，见下方说明） |
| SKU | `tonguescan-ios-v1` |
| 用户访问权限 | 完全访问 |

4. 点击 **"创建"**

> **如果没看到 Bundle ID 选项**：
> 1. 去 https://developer.apple.com/account/resources/identifiers/list
> 2. 点 "+" 创建新的 Identifier
> 3. 选 "App IDs" → "App"
> 4. Description: `TongueScan`
> 5. Bundle ID: 选 "Explicit"，输入 `com.tonguescan.app`
> 6. 在 Capabilities 里勾选 **"In-App Purchase"**
> 7. 点 "Continue" → "Register"
> 8. 回到 App Store Connect 重新创建 App

### 3.3 记下 App ID

创建完成后，在 App 信息页面的 **"通用信息"** 中可以看到 **"Apple ID"**（一串数字，如 `1234567890`）。

**请记下这个数字，后面要用。**

---

## 4. 创建内购商品 (IAP)

这一步非常重要！App 内的购买功能需要在这里配置。

### 4.1 进入内购管理

1. 在 App Store Connect 中，点击你的 App
2. 左侧菜单点击 **"App 内购买项目"**（In-App Purchases）
3. 点击 **"+"** 创建新的内购

### 4.2 创建 4 个消耗型商品

需要创建 **4 个商品**，每个都是 **"消耗型"（Consumable）**：

#### 商品 1：2次分析
| 字段 | 填写内容 |
|------|----------|
| 类型 | **消耗型**（Consumable） |
| 参考名称 | `2 Credits Pack` |
| 产品 ID | `tonguescan_credits_2` |
| 价格 | ¥6（对应美区 $0.99） |
| 显示名称（简体中文） | `2次舌诊分析` |
| 描述（简体中文） | `购买2次AI舌诊分析机会` |
| 显示名称（English） | `2 Analysis Credits` |
| 描述（English） | `Get 2 AI tongue diagnosis analyses` |

#### 商品 2：5次分析
| 字段 | 填写内容 |
|------|----------|
| 类型 | **消耗型**（Consumable） |
| 参考名称 | `5 Credits Pack` |
| 产品 ID | `tonguescan_credits_5` |
| 价格 | ¥12（对应美区 $1.99） |
| 显示名称（简体中文） | `5次舌诊分析` |
| 描述（简体中文） | `购买5次AI舌诊分析机会` |
| 显示名称（English） | `5 Analysis Credits` |
| 描述（English） | `Get 5 AI tongue diagnosis analyses` |

#### 商品 3：15次分析
| 字段 | 填写内容 |
|------|----------|
| 类型 | **消耗型**（Consumable） |
| 参考名称 | `15 Credits Pack` |
| 产品 ID | `tonguescan_credits_15` |
| 价格 | ¥30（对应美区 $4.99） |
| 显示名称（简体中文） | `15次舌诊分析` |
| 描述（简体中文） | `购买15次AI舌诊分析机会，更划算` |
| 显示名称（English） | `15 Analysis Credits` |
| 描述（English） | `Get 15 AI tongue diagnosis analyses, better value` |

#### 商品 4：40次分析
| 字段 | 填写内容 |
|------|----------|
| 类型 | **消耗型**（Consumable） |
| 参考名称 | `40 Credits Pack` |
| 产品 ID | `tonguescan_credits_40` |
| 价格 | ¥68（对应美区 $9.99） |
| 显示名称（简体中文） | `40次舌诊分析` |
| 描述（简体中文） | `购买40次AI舌诊分析机会，最划算` |
| 显示名称（English） | `40 Analysis Credits` |
| 描述（English） | `Get 40 AI tongue diagnosis analyses, best value` |

> **注意**：产品 ID 必须完全一致（区分大小写），否则 App 内购买会失败！

### 4.3 每个商品都需要截图

每个内购商品需要上传一张截图用于审核：
1. 在手机上打开 App 的购买页面
2. 截图保存
3. 上传到每个内购商品的"审核信息"区域

---

## 5. 配置项目参数

### 5.1 修改 eas.json

打开项目文件夹中的 `eas.json` 文件（用任意文本编辑器），找到以下内容并替换：

```
"ascAppId": "YOUR_APP_STORE_CONNECT_APP_ID"
```

替换成你在第 3.3 步记下的 Apple ID 数字，比如：

```
"ascAppId": "1234567890"
```

同样替换：

```
"appleTeamId": "YOUR_APPLE_TEAM_ID"
```

替换成你的 Apple Team ID。查找方法：
1. 登录 https://developer.apple.com/account
2. 页面上方或"会员资格详情"中可以看到 **"Team ID"**（10位字母数字）

### 5.2 修改服务器地址

打开 `src/services/api.ts`，找到：

```typescript
const DEFAULT_BACKEND_URL = 'http://192.168.31.110:3000';
```

替换成你的公网服务器地址（见第 6 节），例如：

```typescript
const DEFAULT_BACKEND_URL = 'https://your-server.com';
```

---

## 6. 部署后端服务器

App 需要一个后端服务器来调用 AI 模型。目前服务器代码在 `server/` 文件夹中。

### 6.1 选择云服务器

推荐以下方案（任选一个）：

| 方案 | 费用 | 难度 |
|------|------|------|
| **阿里云 ECS**（推荐国内） | ~50元/月起 | 中等 |
| **腾讯云轻量服务器** | ~40元/月起 | 中等 |
| **Railway.app**（推荐小白） | 免费额度 + $5/月起 | 简单 |
| **Render.com** | 免费额度 | 简单 |

### 6.2 Railway 部署（最简单）

1. 访问 https://railway.app 并用 GitHub 账号登录
2. 点 "New Project" → "Deploy from GitHub Repo"
3. 把 `server/` 文件夹单独上传到一个 GitHub 仓库
4. Railway 会自动检测 Node.js 项目并部署
5. 在 Railway 的 Settings → Environment Variables 中添加：

| 变量名 | 值 |
|--------|-----|
| `API_KEY` | （AI 模型的 API Key，问账号持有人要） |
| `API_BASE_URL` | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| `MODEL_NAME` | `qwen-vl-max` |
| `PORT` | `3000` |

6. 部署完成后，Railway 会给你一个公网 URL（如 `https://xxx.up.railway.app`）
7. 用这个 URL 替换第 5.2 步中的服务器地址

### 6.3 重要：HTTPS

**iOS App 要求所有网络请求必须使用 HTTPS**。如果你用的服务器只有 HTTP，需要配置 SSL 证书。Railway 和 Render 自动提供 HTTPS。

---

## 7. 构建 iOS 安装包

### 7.1 构建生产版本

在终端中，进入项目文件夹后运行：

```bash
eas build --platform ios --profile production --non-interactive
```

这个过程需要 10-20 分钟。构建在 Expo 的云端完成，不需要本地 Xcode。

**第一次构建时**，EAS 会问你几个问题：
- **"Would you like to log in to your Apple account?"** → 输入 `Y`，然后输入 Apple 开发者账号和密码
- **"Generate a new Apple Distribution Certificate?"** → 输入 `Y`
- **"Generate a new Apple Provisioning Profile?"** → 输入 `Y`

构建完成后，终端会显示一个链接，如：
```
Build successful! 🎉
https://expo.dev/accounts/brantxue/projects/tongue-scan/builds/xxx
```

### 7.2 检查构建结果

点击链接，在网页上可以看到构建状态。确保状态是 **"Finished"**。

---

## 8. 提交到 App Store Connect

构建完成后，直接用 EAS 提交：

```bash
eas submit --platform ios --profile production --latest
```

这个命令会自动将刚才构建的 IPA 上传到 App Store Connect。

**如果提示需要 App Store Connect API Key**：
1. 登录 https://appstoreconnect.apple.com/access/api
2. 点击 "+" 生成新的 API Key
3. 名称：`EAS Submit`
4. 权限：选择 **"App Manager"**
5. 下载 `.p8` 文件，记下 Key ID 和 Issuer ID
6. EAS 会引导你输入这些信息

上传完成后，等待 5-10 分钟，App Store Connect 会处理你的构建版本。

---

## 9. 填写 App Store 信息

回到 **App Store Connect**（https://appstoreconnect.apple.com），点击你的 App。

### 9.1 版本信息

点击左侧 **"1.0 准备提交"**，填写：

#### 截图（必填）

需要为以下设备尺寸提供截图（至少提供 6.7 英寸和 5.5 英寸）：

| 设备 | 尺寸 |
|------|------|
| iPhone 6.7 英寸 | 1290 x 2796 px |
| iPhone 6.5 英寸 | 1242 x 2688 px |
| iPhone 5.5 英寸 | 1242 x 2208 px |

**如何获取截图**：
1. 在 Xcode 模拟器中运行 App（或用 TestFlight 在真机上运行）
2. 截图 App 的主要页面（首页、扫描页、分析结果页、购买页）
3. 每个尺寸至少 3 张，最多 10 张

> **快捷方式**：如果你有一台 iPhone，可以通过 TestFlight 安装 App 后直接截图。

#### 文字信息

| 字段 | 内容 |
|------|------|
| 宣传文本 | `AI智能舌象分析，传统中医与现代科技结合` |
| 描述 | 见下方 |
| 关键词 | `舌诊,中医,舌象分析,AI健康,舌头,健康管理,中医诊断,AI医疗` |
| 技术支持 URL | 你的支持页面或邮箱（可以用 GitHub Pages 创建简单页面） |
| 营销 URL | （可选，留空） |

**App 描述**（复制粘贴）：

```
舌诊助手 — AI智能舌象分析

基于传统中医舌诊原理，结合先进的AI视觉模型，为您提供专业的舌象分析报告。

主要功能：
- 拍摄舌头照片，AI自动识别分析
- 从舌尖、舌边、舌中、舌根、整体舌色、舌苔、齿痕七个维度进行全面分析
- 提供中医证型判断和健康建议
- 包含具体食疗方和调护建议
- 支持简体中文、繁体中文、英文三种语言
- 分析报告可保存到相册

使用说明：
1. 在自然光下拍摄清晰的舌头照片
2. AI自动分析舌象特征
3. 获取详细的健康分析报告和调理建议

重要声明：
本应用分析结果仅供参考，不构成医疗诊断。如有健康问题，请咨询专业中医师或医生。
```

### 9.2 隐私政策（必填）

Apple 要求所有 App 必须有隐私政策。你需要：

1. 创建一个简单的隐私政策网页
2. 把 URL 填入 App Store Connect

**最简单的方法**：用 GitHub Pages 创建一个页面。

创建文件 `privacy-policy.html`，内容如下，然后上传到 GitHub Pages：

```html
<!DOCTYPE html>
<html lang="zh">
<head><meta charset="UTF-8"><title>舌诊助手 - 隐私政策</title></head>
<body style="max-width:800px;margin:40px auto;padding:0 20px;font-family:system-ui;">
<h1>隐私政策</h1>
<p>最后更新：2025年2月</p>
<h2>信息收集</h2>
<p>舌诊助手（TongueScan）不会收集、存储或分享您的个人信息。您拍摄的舌头照片仅在分析过程中临时传输至服务器，分析完成后立即删除，不会保留任何副本。</p>
<h2>数据使用</h2>
<p>照片数据仅用于AI舌象分析，不会用于任何其他目的。分析结果保存在您的设备本地，我们无法访问。</p>
<h2>第三方服务</h2>
<p>本应用使用AI模型API进行图像分析。图像数据在传输过程中经过加密处理。</p>
<h2>联系我们</h2>
<p>如有疑问，请联系：[你的邮箱]</p>
</body>
</html>
```

### 9.3 App 审核信息

| 字段 | 内容 |
|------|------|
| 联系人姓名 | （你的真实姓名） |
| 电话号码 | （你的电话） |
| 电子邮件 | （你的邮箱） |
| 备注 | `This app uses AI vision model to analyze tongue photos based on Traditional Chinese Medicine principles. The analysis is for reference only and includes a disclaimer.` |

### 9.4 年龄分级

点击 **"年龄分级"**，所有选项都选 **"无"**（None），最终分级应该是 **4+**。

### 9.5 价格与销售范围

1. 点击左侧 **"价格与销售范围"**
2. 价格：选择 **"免费"**（App 本身免费，通过内购盈利）
3. 销售范围：勾选你想上架的国家/地区（建议全选）

### 9.6 App 分类

| 字段 | 选择 |
|------|------|
| 主要类别 | **健康与健身**（Health & Fitness） |
| 次要类别 | **医疗**（Medical）或 **生活方式**（Lifestyle） |

---

## 10. 提交审核

### 10.1 选择构建版本

1. 在 "1.0 准备提交" 页面，找到 **"构建版本"** 区域
2. 点击 **"+"** 选择你上传的构建版本
3. 如果看不到构建版本，等 10 分钟后刷新（Apple 需要时间处理）

### 10.2 检查所有必填项

确保以下都已填写（页面右侧会提示缺少什么）：
- [ ] 截图（至少一个设备尺寸）
- [ ] App 描述
- [ ] 关键词
- [ ] 技术支持 URL
- [ ] 隐私政策 URL
- [ ] 年龄分级
- [ ] 构建版本已选择
- [ ] 内购商品状态为"准备提交"

### 10.3 点击提交

1. 点击右上角 **"提交以供审核"**（Submit for Review）
2. 回答几个问题：
   - "此 App 是否使用广告标识符？" → **否**
   - "是否包含加密？" → **否**（我们不使用自定义加密）
3. 确认提交

### 10.4 等待审核

- 审核通常需要 **1-3 个工作日**
- 审核状态可以在 App Store Connect 查看
- 如果被拒绝，会收到邮件说明原因，按要求修改后重新提交

---

## 11. 常见问题

### Q: 构建失败怎么办？

查看 EAS 构建日志（终端会给出链接），常见原因：
- Apple 证书过期 → 在 https://developer.apple.com 重新生成
- Bundle ID 不匹配 → 确保 app.json 和 App Store Connect 中的一致
- 依赖安装失败 → 删除 `node_modules` 后重新 `npm install`

### Q: 内购测试怎么做？

1. 在 App Store Connect → 用户与访问 → 沙箱 → 创建一个测试账号
2. 在真机上退出 App Store 登录，登录测试账号
3. 在 App 中购买时会使用沙箱环境（不会真扣费）

### Q: Apple 审核被拒怎么办？

常见被拒原因和解决方案：

| 被拒原因 | 解决方案 |
|----------|----------|
| 缺少隐私政策 | 添加隐私政策 URL |
| App 崩溃 | 检查服务器是否正常运行 |
| 内购无法使用 | 确认产品 ID 完全匹配，且状态为"准备提交" |
| 医疗声明问题 | App 内已有免责声明，如需要可加强措辞 |
| 元数据不完整 | 补全截图和描述 |

### Q: 如何更新 App？

1. 修改 `app.json` 中的 `version`（如改为 `1.1.0`）
2. 重新运行构建和提交命令
3. 在 App Store Connect 创建新版本并提交审核

### Q: 需要 Xcode 吗？

使用 EAS Build 不需要安装 Xcode。但如果你想在模拟器上测试或截图，需要安装 Xcode（从 Mac App Store 免费下载）。

### Q: 如何查看销售数据？

在 App Store Connect → "销售和趋势" 中可以查看下载量和内购收入。

---

## 快速命令速查表

```bash
# 安装依赖
npm install

# 登录 Expo
eas login

# 构建 iOS 生产版本
eas build --platform ios --profile production --non-interactive

# 提交到 App Store
eas submit --platform ios --profile production --latest

# 构建 Android APK（测试用）
eas build --platform android --profile preview --non-interactive
```

---

## 联系开发者

如果遇到任何技术问题，请联系应用开发者（账号持有人）。

祝上架顺利！
