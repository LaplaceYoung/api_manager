[English](./README_EN.md) | 简体中文

# KeyForge

面向 AI 开发者的本地化 API 密钥管理工具。基于零知识架构，提供高强度加密存储与本地代理中枢，彻底解决密钥分散、明文硬编码的安全隐患。

---

## 核心特性

### 加密金库

- 主密码体系：Argon2id 密钥派生 + AES-256-GCM 对称加密
- 零落盘原则：主密钥仅存在于运行时内存，不写入磁盘
- 自动锁屏：闲置超时后自动清空前端内存并锁定

### 密钥生命周期管理

- 完整 CRUD：支持多厂商（OpenAI / Anthropic / Google / DeepSeek 等）
- 掩码展示：默认显示掩码格式（如 `sk-proj-••••••••abcd`）
- 一键复制：写入系统剪贴板，30 秒后自动清空
- 自定义 Host：支持为每个密钥配置独立的 Base URL

### 连通性测试

- 对各厂商发起轻量级 HTTP 请求验证密钥有效性
- 三色状态指示：有效（绿色）/ 失效（红色）/ 超时（灰色）

### 本地代理中枢

- 零配置代理服务：运行于 `127.0.0.1:8080`
- 智能路由：根据请求 Endpoint 自动注入对应密钥
- 业务代码与密钥彻底解耦，无需在代码中携带任何 API Key

### 界面与主题

- 5 套主题风格：赛博工业 / 极光冰晶 / 暗夜紫金 / 深渊钛黑 / 森林翡翠
- 全局面板透明度调节
- 中英文双语界面

---

## 技术栈

| 层级     | 技术选型                              |
| -------- | ------------------------------------- |
| 宿主环境 | Tauri 2.0                             |
| 核心后端 | Rust                                  |
| UI 前端  | React 19 + TypeScript + Vite 7        |
| 样式方案 | Tailwind CSS 4 + shadcn/ui (Radix UI) |
| 本地存储 | SQLite (rusqlite)                     |
| 加密算法 | Argon2id + AES-256-GCM                |
| 网络层   | reqwest + hyper                       |

---

## 快速开始

### 环境要求

- Node.js >= 18
- Rust >= 1.70
- 系统构建工具（Windows: Visual Studio Build Tools / MSVC）

### 开发模式

```bash
# 安装前端依赖
npm install

# 启动开发服务器（前端 + Tauri）
npm run tauri dev
```

### 构建安装包

```bash
npm run tauri build
```

构建产物位于 `src-tauri/target/release/bundle/nsis/KeyForge_<version>_x64-setup.exe`。

---

## 项目结构

```
.
├── src/                    # React 前端源码
│   ├── components/         # UI 组件与视图
│   ├── contexts/           # React Context（主题管理）
│   ├── styles/             # 主题样式定义
│   ├── i18n.tsx            # 国际化
│   └── App.tsx             # 应用入口
├── src-tauri/              # Tauri / Rust 后端
│   ├── src/
│   │   ├── commands.rs     # Tauri 命令（金库、密钥、代理）
│   │   ├── db.rs           # SQLite 数据库操作
│   │   ├── encryption.rs   # 加密模块（Argon2id + AES-GCM）
│   │   ├── proxy_server.rs # 本地代理服务
│   │   └── state.rs        # 应用状态管理
│   ├── icons/              # 应用图标
│   └── tauri.conf.json     # Tauri 配置
├── index.html              # HTML 入口
├── vite.config.ts          # Vite 配置
└── package.json
```

---

## 许可证

MIT
