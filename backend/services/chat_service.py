"""
聊天服务
"""
import asyncio
from typing import AsyncGenerator, Optional
from sqlalchemy.orm import Session
from backend.ai_clients import DoubaoClient, QwenClient, ErnieClient
from backend.models.conversation import Conversation
from backend.config import _settings
from backend.database import SessionLocal


class ChatService:
    """聊天服务"""

    def __init__(self, db: Session):
        self.db = db

    def get_ai_client(self, model: str):
        """获取AI客户端（从settings.json读取API Key和模型名）"""
        model = (model or 'doubao').lower()

        if model == "doubao":
            api_key = _settings.get("doubao_api_key", "")
            model_endpoint = _settings.get("doubao_model", "")
            if not api_key:
                raise ValueError("豆包API密钥未配置，请在设置中输入您的火山方舟API Key")
            if not model_endpoint:
                raise ValueError("豆包模型名未配置，请在设置中输入您的推理接入点ID（如: ep-20250612xxxxxxxx）")
            print(f"[ChatService] 使用豆包模型: {model_endpoint}, API Key 已配置")
            return DoubaoClient(api_key=api_key, model=model_endpoint)

        elif model == "qwen":
            api_key = _settings.get("qwen_api_key", "")
            model_endpoint = _settings.get("qwen_model", "") or "qwen-turbo"
            if not api_key:
                raise ValueError("通义千问API密钥未配置，请在设置中输入您的阿里云API Key")
            return QwenClient(api_key=api_key, model=model_endpoint)

        elif model == "ernie":
            api_key = _settings.get("ernie_api_key", "")
            model_endpoint = _settings.get("ernie_model", "") or "ernie-speed-128k"
            if not api_key:
                raise ValueError("文心一言API密钥未配置，请在设置中输入您的百度千帆API Key")
            return ErnieClient(api_key=api_key, model=model_endpoint)

        else:
            raise ValueError(f"不支持的模型: {model}")

    async def stream_chat(self, message: str, model: str = "doubao") -> AsyncGenerator[dict, None]:
        """流式聊天"""
        print(f"\n{'='*60}")
        print(f"[ChatService] 开始处理消息: '{message[:50]}...'")
        print(f"[ChatService] 模型: {model}")
        print(f"{'='*60}")

        full_response = ""
        has_error = False
        error_message = ""

        try:
            client = self.get_ai_client(model)
        except ValueError as e:
            error_message = str(e)
            has_error = True
            print(f"[ChatService] 配置错误: {error_message}")
            yield {"type": "error", "content": error_message}
            full_response = error_message
            return

        try:
            chunk_count = 0
            async for chunk in client.stream_chat(message):
                chunk_type = chunk.get("type", "")
                if chunk_type == "error":
                    has_error = True
                    error_message = chunk.get("content", "请求失败")
                    full_response += error_message
                    print(f"[ChatService] AI返回错误: {error_message[:100]}")
                elif chunk_type == "content" and chunk.get("content"):
                    full_response += chunk["content"]
                    chunk_count += 1
                    if chunk_count % 10 == 0:
                        print(f"[ChatService] 已接收 {chunk_count} 个内容chunk，累计 {len(full_response)} 字")
                yield chunk

            print(f"[ChatService] AI响应完成，共接收 {chunk_count} 个内容chunk，响应 {len(full_response)} 字")
        except Exception as e:
            has_error = True
            error_message = f"请求异常: {str(e)}"
            full_response = error_message
            print(f"[ChatService] 调用异常: {error_message}")
            yield {"type": "error", "content": error_message}

        # 先发送 done 信号，让前端立即完成加载状态（不阻塞用户体验）
        if not full_response.strip():
            full_response = "（未收到 AI 回复）"

        credibility = "无法核实"
        for level in ["高可信度", "中等可信度", "低可信度", "谣言"]:
            if level in full_response:
                credibility = level
                break

        yield {"type": "done", "content": ""}
        print(f"[ChatService] ✓ 已发送 done 信号，开始后台保存...")

        # 后台异步保存对话记录（不阻塞流式响应）
        asyncio.create_task(self._save_conversation_async(message, full_response, credibility, model))

    async def _save_conversation_async(self, message: str, full_response: str, credibility: str, model: str):
        """异步保存对话记录"""
        try:
            db = SessionLocal()
            try:
                conversation = Conversation(
                    user_input=message,
                    ai_response=full_response,
                    credibility_level=credibility,
                    model_used=model
                )
                db.add(conversation)
                db.commit()
                conv_id = conversation.id
                print(f"\n[ChatService] ✓ 对话已保存 ID={conv_id}, 可信度={credibility}, 响应={len(full_response)}字")
            finally:
                db.close()
        except Exception as e:
            print(f"[ChatService] ✗ 后台保存对话失败: {e}")
            import traceback
            traceback.print_exc()

    def _extract_credibility(self, response: str) -> str:
        """从回复中提取可信度评级"""
        levels = ["高可信度", "中等可信度", "低可信度", "谣言", "无法核实"]
        for level in levels:
            if level in response:
                return level
        return "无法核实"

    def get_history(self, skip: int = 0, limit: int = 100) -> list:
        """获取历史记录"""
        records = self.db.query(Conversation)\
            .order_by(Conversation.created_at.desc())\
            .offset(skip)\
            .limit(limit)\
            .all()
        print(f"[ChatService] 查询历史记录: 返回 {len(records)} 条")
        for r in records[:5]:
            print(f"  - [{r.id}] {r.user_input[:30]}... ai_response={len(r.ai_response or '')}字")
        return records

    def get_history_item(self, conversation_id: int) -> Optional[Conversation]:
        """获取单条历史记录"""
        return self.db.query(Conversation).filter(Conversation.id == conversation_id).first()

    def delete_history_item(self, conversation_id: int) -> bool:
        """删除单条历史记录"""
        conversation = self.get_history_item(conversation_id)
        if conversation:
            self.db.delete(conversation)
            self.db.commit()
            return True
        return False

    def clear_history(self) -> int:
        """清空全部历史记录"""
        count = self.db.query(Conversation).delete()
        self.db.commit()
        return count
