"""
AI客户端基类
"""
from abc import ABC, abstractmethod
from typing import AsyncGenerator, Optional


class BaseAIClient(ABC):
    """AI客户端基类"""

    SYSTEM_PROMPT = """你是专业权威的事实核查与辟谣专家，请对用户输入的信息进行严谨分析，严格按照以下格式输出：
1. 明确可信度评级：【高可信度】【中等可信度】【低可信度】【谣言】【无法核实】
2. 1-2句话精简核心结论
3. 列出详细事实依据、权威共识
4. 说明信息存在的偏差、夸大、捏造或误导点
要求：客观中立、有理有据、通俗易懂，不主观臆断，不确定内容明确标注无法核实。"""

    def __init__(self, api_key: str, model: Optional[str] = None):
        self.api_key = api_key
        self.model = model or self._get_default_model()

    @abstractmethod
    def _get_default_model(self) -> str:
        """默认模型名"""
        pass

    @abstractmethod
    def _get_endpoint(self) -> str:
        """获取API端点"""
        pass

    def build_messages(self, user_input: str) -> list:
        """构建消息列表"""
        return [
            {"role": "system", "content": self.SYSTEM_PROMPT},
            {"role": "user", "content": user_input}
        ]

    @abstractmethod
    async def stream_chat(self, user_input: str) -> AsyncGenerator[dict, None]:
        """流式聊天"""
        pass
