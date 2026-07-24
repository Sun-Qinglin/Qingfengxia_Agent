"""
相关知识推荐相关Schema
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class RelatedRequest(BaseModel):
    """相关知识请求"""
    message: str = Field(..., min_length=1, description="用户输入的消息")
    model: str = Field(default="doubao", description="AI模型")


class KnowledgeItem(BaseModel):
    """知识条目"""
    id: str
    title: str
    summary: str
    source: Optional[str] = None
    category: Optional[str] = None


class RumorItem(BaseModel):
    """同类谣言条目"""
    id: str
    title: str
    description: str
    credibility: str
    origin: Optional[str] = None


class RelatedResponse(BaseModel):
    """相关知识响应"""
    knowledge: List[KnowledgeItem]
    related_rumors: List[RumorItem]
