"""
数据库模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, Index
from sqlalchemy.sql import func
from backend.database import Base


class Conversation(Base):
    """对话记录模型"""
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_input = Column(Text, nullable=False)
    ai_response = Column(Text, nullable=True)
    credibility_level = Column(String(50), nullable=True)
    model_used = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # 创建索引
    __table_args__ = (
        Index('idx_created_at', 'created_at'),
    )

    def __repr__(self):
        return f"<Conversation(id={self.id}, credibility={self.credibility_level})>"
