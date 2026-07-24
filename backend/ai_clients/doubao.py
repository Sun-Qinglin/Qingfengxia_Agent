"""
字节豆包AI客户端（火山引擎方舟平台）
"""
import json
import httpx
from typing import AsyncGenerator
from backend.ai_clients.base import BaseAIClient


class DoubaoClient(BaseAIClient):
    """字节豆包客户端（火山引擎方舟平台）"""

    BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"

    def _get_default_model(self) -> str:
        return "doubao-lite-32k"

    def _get_endpoint(self) -> str:
        return f"{self.BASE_URL}/chat/completions"

    async def stream_chat(self, user_input: str) -> AsyncGenerator[dict, None]:
        """流式聊天"""
        if not self.api_key:
            yield {"type": "error", "content": "豆包API密钥未配置，请在设置中输入API Key"}
            return

        messages = self.build_messages(user_input)

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}"
        }

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": True
        }

        try:
            timeout = httpx.Timeout(60.0, connect=30.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST",
                    self._get_endpoint(),
                    json=payload,
                    headers=headers
                ) as response:
                    # 先读取全部响应内容，再判断状态码
                    content = await response.aread()

                    if response.status_code != 200:
                        error_msg = content.decode('utf-8', errors='ignore')
                        yield {
                            "type": "error",
                            "content": f"豆包API调用失败 ({response.status_code}): {error_msg[:200]}"
                        }
                        return

                    # 解析流式响应
                    text_content = content.decode('utf-8', errors='ignore')
                    for line in text_content.split('\n'):
                        line = line.strip()
                        if not line:
                            continue
                        if line.startswith("data: "):
                            data = line[6:]  # 去掉 "data: " 前缀
                            if data == "[DONE]":
                                yield {"type": "done", "content": ""}
                                return

                            try:
                                chunk = json.loads(data)
                                choices = chunk.get("choices", [])
                                if choices:
                                    delta = choices[0].get("delta", {})
                                    content_text = delta.get("content", "")
                                    if content_text:
                                        yield {"type": "content", "content": content_text}
                            except (json.JSONDecodeError, KeyError, IndexError):
                                continue

                    yield {"type": "done", "content": ""}

        except httpx.TimeoutException:
            yield {"type": "error", "content": "请求超时，请检查网络连接"}
        except httpx.RequestError as e:
            yield {"type": "error", "content": f"网络请求失败: {str(e)}"}
        except Exception as e:
            yield {"type": "error", "content": f"请求异常: {str(e)}"}
