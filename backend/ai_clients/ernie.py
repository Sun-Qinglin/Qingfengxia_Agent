"""
百度文心一言AI客户端
"""
import json
import httpx
from typing import AsyncGenerator
from backend.ai_clients.base import BaseAIClient


class ErnieClient(BaseAIClient):
    """文心一言客户端（百度千帆平台）"""

    BASE_URL = "https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop"

    def _get_default_model(self) -> str:
        return "ernie-speed-128k"

    def _get_endpoint(self) -> str:
        # 文心一言使用不同的URL模式
        return f"{self.BASE_URL}/chat/{self.model}"

    async def stream_chat(self, user_input: str) -> AsyncGenerator[dict, None]:
        """流式聊天"""
        if not self.api_key:
            yield {"type": "error", "content": "文心一言API密钥未配置，请在设置中输入API Key"}
            return

        messages = self.build_messages(user_input)

        headers = {
            "Content-Type": "application/json"
        }

        payload = {
            "messages": messages,
            "stream": True
        }

        try:
            timeout = httpx.Timeout(60.0, connect=30.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                url = f"{self._get_endpoint()}?access_token={self.api_key}"
                async with client.stream(
                    "POST",
                    url,
                    json=payload,
                    headers=headers
                ) as response:
                    content = await response.aread()

                    if response.status_code != 200:
                        error_msg = content.decode('utf-8', errors='ignore')
                        yield {
                            "type": "error",
                            "content": f"文心一言API调用失败 ({response.status_code}): {error_msg[:200]}"
                        }
                        return

                    text_content = content.decode('utf-8', errors='ignore')
                    for line in text_content.split('\n'):
                        line = line.strip()
                        if not line:
                            continue
                        if line.startswith("data: "):
                            data = line[6:]
                            if data == "[DONE]":
                                yield {"type": "done", "content": ""}
                                return

                            try:
                                chunk = json.loads(data)
                                result = chunk.get("result", "")
                                if result:
                                    yield {"type": "content", "content": result}
                            except (json.JSONDecodeError, KeyError):
                                continue

                    yield {"type": "done", "content": ""}

        except httpx.TimeoutException:
            yield {"type": "error", "content": "请求超时，请检查网络连接"}
        except httpx.RequestError as e:
            yield {"type": "error", "content": f"网络请求失败: {str(e)}"}
        except Exception as e:
            yield {"type": "error", "content": f"请求异常: {str(e)}"}
