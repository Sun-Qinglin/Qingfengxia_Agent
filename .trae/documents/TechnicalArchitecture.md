# 智能辟谣Agent桌面应用 - 技术架构文档

## 1. 架构设计

```
┌─────────────────────────────────────────────────────────┐
│                    Electron 桌面应用                     │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐    ┌─────────────────────┐   │
│  │   React 前端界面     │    │   FastAPI 后端服务    │   │
│  │  - 聊天对话界面      │◄──►│  - AI模型调用        │   │
│  │  - 历史记录管理      │    │  - 数据库CRUD        │   │
│  │  - 设置管理          │    │  - 业务逻辑处理      │   │
│  └─────────────────────┘    └─────────────────────┘   │
│                                    │                   │
│                                    ▼                   │
│                          ┌─────────────────────┐       │
│                          │   SQLite 数据库     │       │
│                          └─────────────────────┘       │
│                                    │                   │
│                                    ▼                   │
│                          ┌─────────────────────┐       │
│                          │   外部AI模型API     │       │
│                          │  - 字节豆包         │       │
│                          │  - 阿里通义千问      │       │
│                          │  - 百度文心一言     │       │
│                          └─────────────────────┘       │
└─────────────────────────────────────────────────────────┘
```

## 2. 技术选型

| 层级 | 技术 | 版本 | 说明 |
|-----|------|------|------|
| 桌面框架 | Electron | ^28.0.0 | 跨平台桌面应用打包 |
| 前端框架 | React | ^18.2.0 | UI组件化开发 |
| 前端构建 | Vite | ^5.0.0 | 快速开发体验 |
| 样式框架 | Tailwind CSS | ^3.4.0 | 原子化CSS |
| 状态管理 | Zustand | ^4.4.0 | 轻量状态管理 |
| 后端框架 | FastAPI | ^0.104.0 | 高性能Python Web框架 |
| 数据库 | SQLite | - | 轻量本地数据库 |
| ORM | SQLAlchemy | ^2.0.0 | Python ORM |
| AI调用 | httpx | ^0.25.0 | 异步HTTP客户端 |

## 3. 项目结构

```
rumor-buster-agent/
├── backend/
│   ├── __init__.py
│   ├── main.py                 # FastAPI应用入口
│   ├── config.py               # 配置管理
│   ├── database.py             # 数据库连接与模型
│   ├── models/
│   │   ├── __init__.py
│   │   └── conversation.py     # Conversation模型
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── conversation.py     # Pydantic schemas
│   ├── services/
│   │   ├── __init__.py
│   │   └── chat_service.py     # 聊天业务逻辑
│   └── ai_clients/
│       ├── __init__.py
│       ├── base.py             # AI客户端基类
│       ├── doubao.py           # 豆包客户端
│       ├── qwen.py             # 通义千问客户端
│       └── ernie.py            # 文心一言客户端
├── frontend/
│   ├── src/
│   │   ├── main.jsx            # React入口
│   │   ├── App.jsx             # 根组件
│   │   ├── index.css           # 全局样式
│   │   ├── components/
│   │   │   ├── ChatContainer.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   ├── ChatInput.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Settings.jsx
│   │   │   └── Header.jsx
│   │   ├── hooks/
│   │   │   ├── useChat.js
│   │   │   └── useTheme.js
│   │   ├── store/
│   │   │   └── chatStore.js    # Zustand store
│   │   └── api/
│   │       └── chatApi.js      # API调用
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── electron/
│   ├── main.js                # Electron主进程
│   ├── preload.js             # 预加载脚本
│   └── build.js               # 打包配置
├── .env.example
├── requirements.txt
├── package.json
└── SPEC.md
```

## 4. 数据库设计

### 4.1 ER图

```mermaid
erDiagram
    conversations {
        int id PK
        string user_input
        text ai_response
        string credibility_level
        string model_used
        datetime created_at
    }
```

### 4.2 表结构定义

```sql
CREATE TABLE conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_input TEXT NOT NULL,
    ai_response TEXT,
    credibility_level VARCHAR(50),
    model_used VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_created_at ON conversations(created_at DESC);
```

## 5. API接口定义

### 5.1 Chat 接口

**POST /api/chat**

请求体：
```typescript
interface ChatRequest {
  message: string;      // 用户输入的消息
  model: 'doubao' | 'qwen' | 'ernie';  // 使用的模型
}
```

响应（流式SSE）：
```typescript
interface StreamResponse {
  type: 'credibility' | 'conclusion' | 'evidence' | 'misleading' | 'done' | 'error';
  content: string;
}
```

### 5.2 History 接口

**GET /api/history**
```typescript
interface HistoryResponse {
  items: Array<{
    id: number;
    user_input: string;
    credibility_level: string;
    model_used: string;
    created_at: string;
  }>;
}
```

**DELETE /api/history/{id}** - 删除单条
**DELETE /api/history** - 清空全部

### 5.3 Settings 接口

**GET /api/settings**
```typescript
interface SettingsResponse {
  doubao_api_key: string;
  qwen_api_key: string;
  ernie_api_key: string;
  default_model: string;
}
```

**POST /api/settings**
```typescript
interface SettingsRequest {
  doubao_api_key?: string;
  qwen_api_key?: string;
  ernie_api_key?: string;
  default_model?: string;
}
```

## 6. AI模型接入

### 6.1 系统提示词（固定）

```
你是专业权威的事实核查与辟谣专家，请对用户输入的信息进行严谨分析，严格按照以下格式输出：
1. 明确可信度评级：【高可信度】【中等可信度】【低可信度】【谣言】【无法核实】
2. 1-2句话精简核心结论
3. 列出详细事实依据、权威共识
4. 说明信息存在的偏差、夸大、捏造或误导点
要求：客观中立、有理有据、通俗易懂，不主观臆断，不确定内容明确标注无法核实。
```

### 6.2 模型配置

**豆包（字节）**
- Endpoint: `https://ark.cn-beijing.volces.com/api/v3/chat/completions`
- Model: `doubao-lite-32k`

**通义千问（阿里）**
- Endpoint: `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions`
- Model: `qwen-turbo`

**文心一言（百度）**
- Endpoint: `https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/ernie-speed-128k`
- Model: `ernie-speed-128k`

## 7. Electron配置

### 7.1 主进程职责
- 窗口管理
- 系统菜单
- 后端进程管理
- 跨进程通信

### 7.2 预加载脚本
- 安全桥接前后端
- 暴露必要API给渲染进程

### 7.3 打包配置
- 输出格式：Windows .exe
- 应用图标配置
- 自动安装程序

## 8. 环境变量

```
BACKEND_PORT=8000
DOUBAO_API_KEY=your_doubao_api_key
QWEN_API_KEY=your_qwen_api_key
ERNIE_API_KEY=your_ernie_api_key
DATABASE_URL=sqlite:///./rumor_buster.db
```
