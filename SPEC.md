# 智能辟谣Agent (Rumor Buster Agent)

基于AI的智能辟谣对话桌面应用，支持多模型切换、本地数据存储。

## 功能特性

- 对话式辟谣：输入信息，AI自动进行事实核查
- 多模型支持：豆包、通义千问、文心一言
- 流式输出：实时展示AI响应
- 本地存储：SQLite数据库，隐私安全
- 深浅色主题切换
- 历史记录管理

## 技术栈

- 后端：Python FastAPI
- 前端：React + Tailwind CSS
- 桌面：Electron
- AI：豆包、通义千问、文心一言API

## 安装依赖

```bash
# 安装后端依赖
pip install -r requirements.txt

# 安装前端依赖
cd frontend
npm install
```

## 开发运行

```bash
# 启动后端服务
python backend/main.py

# 启动前端开发服务器
cd frontend
npm run dev

# Electron桌面开发
npm run electron
```

## 打包发布

```bash
npm run build:electron
```

## 配置

复制 `.env.example` 为 `.env` 并填写API密钥：

- DOUBAO_API_KEY: 字节豆包密钥
- QWEN_API_KEY: 阿里通义千问密钥
- ERNIE_API_KEY: 百度文心一言密钥

## 项目结构

```
rumor-buster-agent/
├── backend/              # FastAPI后端
│   ├── main.py           # 主入口
│   ├── routes.py         # API路由
│   ├── database.py       # 数据库配置
│   ├── models/           # 数据模型
│   ├── schemas/          # Pydantic校验
│   ├── services/         # 业务逻辑
│   └── ai_clients/       # AI模型客户端
├── frontend/             # React前端
│   ├── src/
│   │   ├── components/   # UI组件
│   │   ├── store/       # 状态管理
│   │   └── api/         # API调用
│   └── package.json
├── electron/             # Electron配置
└── requirements.txt      # Python依赖
```
