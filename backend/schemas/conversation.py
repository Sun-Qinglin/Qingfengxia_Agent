"""
Pydantic schemas - 数据校验
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class ChatRequest(BaseModel):
    """聊天请求"""
    message: str = Field(..., min_length=1, description="用户输入的消息")
    model: str = Field(default="doubao", description="AI模型: doubao | qwen | ernie")


class ChatResponse(BaseModel):
    """聊天响应"""
    id: int
    user_input: str
    ai_response: Optional[str]
    credibility_level: Optional[str]
    model_used: str
    created_at: datetime


class HistoryItem(BaseModel):
    """历史记录项"""
    id: int
    user_input: str
    ai_response: Optional[str]
    credibility_level: Optional[str]
    model_used: Optional[str]
    created_at: datetime


class HistoryResponse(BaseModel):
    """历史记录列表响应"""
    items: List[HistoryItem]
    total: int


class SettingsRequest(BaseModel):
    """设置请求"""
    doubao_api_key: Optional[str] = None
    doubao_model: Optional[str] = None
    qwen_api_key: Optional[str] = None
    qwen_model: Optional[str] = None
    ernie_api_key: Optional[str] = None
    ernie_model: Optional[str] = None
    default_model: Optional[str] = None


class SettingsResponse(BaseModel):
    """设置响应"""
    doubao_api_key: Optional[str] = None
    doubao_model: Optional[str] = None
    qwen_api_key: Optional[str] = None
    qwen_model: Optional[str] = None
    ernie_api_key: Optional[str] = None
    ernie_model: Optional[str] = None
    default_model: str = "doubao"


class StreamChunk(BaseModel):
    """流式响应数据块"""
    type: str  # credibility | conclusion | evidence | misleading | done | error
    content: str
