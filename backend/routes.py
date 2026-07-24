"""
API路由
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import json
import asyncio

from backend.database import get_db, SessionLocal
from backend.schemas import (
    ChatRequest,
    ChatResponse,
    HistoryItem,
    HistoryResponse,
    SettingsRequest,
    SettingsResponse
)
from backend.schemas.related import RelatedRequest, RelatedResponse
from backend.services.chat_service import ChatService
from backend.services.related_service import RelatedService
from backend.config import (
    _settings,
    save_settings as config_save,
    get_settings_path
)

router = APIRouter()


@router.post("/chat")
async def chat(request: ChatRequest):
    """流式聊天接口"""
    async def generate():
        db = SessionLocal()
        try:
            service = ChatService(db)
            async for chunk in service.stream_chat(request.message, request.model):
                if chunk["type"] == "done":
                    yield f"data: {json.dumps({'type': 'done', 'content': ''}, ensure_ascii=False)}\n\n"
                elif chunk["type"] == "error":
                    yield f"data: {json.dumps({'type': 'error', 'content': chunk['content']}, ensure_ascii=False)}\n\n"
                else:
                    yield f"data: {json.dumps({'type': 'content', 'content': chunk.get('content', '')}, ensure_ascii=False)}\n\n"
        except ValueError as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)}, ensure_ascii=False)}\n\n"
        except Exception as e:
            print(f"[Routes] chat接口异常: {e}")
            import traceback
            traceback.print_exc()
            yield f"data: {json.dumps({'type': 'error', 'content': f'服务器异常: {str(e)}'}, ensure_ascii=False)}\n\n"
        finally:
            db.close()

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.get("/history", response_model=HistoryResponse)
def get_history(skip: int = 0, limit: int = 100):
    """获取历史记录列表"""
    db = SessionLocal()
    try:
        service = ChatService(db)
        items = service.get_history(skip, limit)
        return HistoryResponse(
            items=[
                HistoryItem(
                    id=item.id,
                    user_input=item.user_input,
                    ai_response=item.ai_response,
                    credibility_level=item.credibility_level,
                    model_used=item.model_used,
                    created_at=item.created_at
                )
                for item in items
            ],
            total=len(items)
        )
    finally:
        db.close()


@router.get("/history/{conversation_id}", response_model=ChatResponse)
def get_history_item(conversation_id: int):
    """获取单条历史记录"""
    db = SessionLocal()
    try:
        service = ChatService(db)
        item = service.get_history_item(conversation_id)
        if not item:
            raise HTTPException(status_code=404, detail="记录不存在")
        return ChatResponse(
            id=item.id,
            user_input=item.user_input,
            ai_response=item.ai_response,
            credibility_level=item.credibility_level,
            model_used=item.model_used,
            created_at=item.created_at
        )
    finally:
        db.close()


@router.delete("/history/{conversation_id}")
def delete_history_item(conversation_id: int):
    """删除单条历史记录"""
    db = SessionLocal()
    try:
        service = ChatService(db)
        success = service.delete_history_item(conversation_id)
        if not success:
            raise HTTPException(status_code=404, detail="记录不存在")
        return {"message": "删除成功"}
    finally:
        db.close()


@router.delete("/history")
def clear_history():
    """清空全部历史记录"""
    db = SessionLocal()
    try:
        service = ChatService(db)
        count = service.clear_history()
        return {"message": f"已清空 {count} 条记录"}
    finally:
        db.close()


@router.get("/settings", response_model=SettingsResponse)
def get_settings():
    """获取设置"""
    return SettingsResponse(
        doubao_api_key=_settings.get("doubao_api_key", ""),
        doubao_model=_settings.get("doubao_model", ""),
        qwen_api_key=_settings.get("qwen_api_key", ""),
        qwen_model=_settings.get("qwen_model", ""),
        ernie_api_key=_settings.get("ernie_api_key", ""),
        ernie_model=_settings.get("ernie_model", ""),
        default_model=_settings.get("default_model", "doubao")
    )


@router.post("/settings")
def update_settings(request: SettingsRequest):
    """更新设置"""
    updates = {}

    if request.doubao_api_key is not None:
        updates["doubao_api_key"] = request.doubao_api_key
    if request.doubao_model is not None:
        updates["doubao_model"] = request.doubao_model

    if request.qwen_api_key is not None:
        updates["qwen_api_key"] = request.qwen_api_key
    if request.qwen_model is not None:
        updates["qwen_model"] = request.qwen_model

    if request.ernie_api_key is not None:
        updates["ernie_api_key"] = request.ernie_api_key
    if request.ernie_model is not None:
        updates["ernie_model"] = request.ernie_model

    if request.default_model is not None:
        updates["default_model"] = request.default_model

    success = config_save(updates)

    if success:
        return {"message": "设置已保存", "path": get_settings_path()}
    else:
        raise HTTPException(status_code=500, detail="保存失败: 无法写入设置文件，请检查目录权限")


@router.post("/related", response_model=RelatedResponse)
def get_related_content(request: RelatedRequest):
    """获取相关知识和同类谣言"""
    service = RelatedService()
    result = service.get_related_content(request.message, request.model)
    return RelatedResponse(
        knowledge=result.get("knowledge", []),
        related_rumors=result.get("related_rumors", [])
    )
