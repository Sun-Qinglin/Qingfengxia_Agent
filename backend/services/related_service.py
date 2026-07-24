"""
相关知识推荐服务
"""
import json
import re
import uuid
from typing import List
from sqlalchemy.orm import Session
from backend.ai_clients import DoubaoClient, QwenClient, ErnieClient
from backend.config import _settings


class RelatedService:
    """相关知识推荐服务"""

    def __init__(self, db: Session = None):
        self.db = db

    def _get_ai_client(self, model: str):
        """获取AI客户端"""
        model = (model or 'doubao').lower()

        if model == "doubao":
            api_key = _settings.get("doubao_api_key", "")
            model_endpoint = _settings.get("doubao_model", "")
            if not api_key:
                raise ValueError("豆包API密钥未配置")
            if not model_endpoint:
                raise ValueError("豆包模型名未配置")
            return DoubaoClient(api_key=api_key, model=model_endpoint)

        elif model == "qwen":
            api_key = _settings.get("qwen_api_key", "")
            model_endpoint = _settings.get("qwen_model", "") or "qwen-turbo"
            if not api_key:
                raise ValueError("通义千问API密钥未配置")
            return QwenClient(api_key=api_key, model=model_endpoint)

        elif model == "ernie":
            api_key = _settings.get("ernie_api_key", "")
            model_endpoint = _settings.get("ernie_model", "") or "ernie-speed-128k"
            if not api_key:
                raise ValueError("文心一言API密钥未配置")
            return ErnieClient(api_key=api_key, model=model_endpoint)

        else:
            raise ValueError(f"不支持的模型: {model}")

    def _build_prompt(self, message: str) -> str:
        """构建提示词"""
        return f"""
请根据以下用户查询的内容，生成相关的科普知识和同类谣言案例。

用户查询：{message}

请以严格的JSON格式输出，不要包含任何额外文字，格式如下：
{{
  "knowledge": [
    {{
      "id": "k1",
      "title": "知识标题",
      "summary": "简短的知识总结，100字以内",
      "source": "来源（如：中国疾控中心、维基百科等）",
      "category": "分类（如：食品安全、健康、科学等）"
    }}
  ],
  "related_rumors": [
    {{
      "id": "r1",
      "title": "谣言标题",
      "description": "谣言的简要描述",
      "credibility": "可信度（高可信度/中等可信度/低可信度/谣言）",
      "origin": "谣言起源或传播渠道"
    }}
  ]
}}

要求：
1. 生成3-5条相关的科普知识
2. 生成3-5条同类的谣言案例
3. 知识和谣言必须与用户查询高度相关
4. 内容要真实可靠，有科学依据
5. 只输出JSON，不要有其他文字
"""

    def _parse_json_response(self, text: str) -> dict:
        """解析AI返回的JSON"""
        # 尝试直接解析
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        # 尝试提取JSON部分
        json_pattern = r'\{[\s\S]*\}'
        match = re.search(json_pattern, text)
        if match:
            try:
                return json.loads(match.group())
            except json.JSONDecodeError:
                pass

        # 尝试提取代码块中的JSON
        code_block_pattern = r'```(?:json)?\s*([\s\S]*?)\s*```'
        match = re.search(code_block_pattern, text)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass

        raise ValueError("无法解析AI返回的JSON数据")

    def _generate_id(self, prefix: str, index: int) -> str:
        """生成唯一ID"""
        return f"{prefix}-{uuid.uuid4().hex[:8]}"

    def get_related_content(self, message: str, model: str = "doubao") -> dict:
        """获取相关知识和同类谣言"""
        print(f"[RelatedService] 开始生成相关内容: '{message[:50]}...'")

        # 检查是否有API Key
        has_key = False
        if model == "doubao" and _settings.get("doubao_api_key"):
            has_key = True
        elif model == "qwen" and _settings.get("qwen_api_key"):
            has_key = True
        elif model == "ernie" and _settings.get("ernie_api_key"):
            has_key = True

        if not has_key:
            print("[RelatedService] 未配置API Key，返回示例数据")
            return self._get_sample_data(message)

        try:
            client = self._get_ai_client(model)
            prompt = self._build_prompt(message)

            # 使用非流式调用获取完整响应
            # 这里复用流式客户端，只是把所有chunk收集起来
            full_response = ""
            import asyncio

            async def get_full_response():
                nonlocal full_response
                async for chunk in client.stream_chat(prompt):
                    if chunk.get("type") == "content" and chunk.get("content"):
                        full_response += chunk["content"]
                    elif chunk.get("type") == "error":
                        raise ValueError(chunk.get("content", "AI调用失败"))

            asyncio.run(get_full_response())

            print(f"[RelatedService] AI响应长度: {len(full_response)}")

            # 解析JSON
            result = self._parse_json_response(full_response)

            # 规范化数据格式
            knowledge = []
            for i, item in enumerate(result.get("knowledge", [])):
                knowledge.append({
                    "id": self._generate_id("k", i),
                    "title": item.get("title", "相关知识"),
                    "summary": item.get("summary", ""),
                    "source": item.get("source", ""),
                    "category": item.get("category", "")
                })

            related_rumors = []
            for i, item in enumerate(result.get("related_rumors", [])):
                related_rumors.append({
                    "id": self._generate_id("r", i),
                    "title": item.get("title", "同类谣言"),
                    "description": item.get("description", ""),
                    "credibility": item.get("credibility", "无法核实"),
                    "origin": item.get("origin", "")
                })

            print(f"[RelatedService] 生成完成: {len(knowledge)}条知识, {len(related_rumors)}条谣言")
            return {
                "knowledge": knowledge,
                "related_rumors": related_rumors
            }

        except Exception as e:
            print(f"[RelatedService] 生成失败: {e}")
            import traceback
            traceback.print_exc()
            # 失败时返回示例数据
            return self._get_sample_data(message)

    def _get_sample_data(self, message: str) -> dict:
        """获取示例数据（当API不可用时使用）"""
        # 提取关键词生成相关示例
        keywords = self._extract_keywords(message)

        knowledge = [
            {
                "id": "k-sample-1",
                "title": f"关于{keywords[0] if keywords else '该话题'}的科学认知",
                "summary": f"科学研究表明，{keywords[0] if keywords else '该话题'}需要从多个角度综合评估。建议参考权威机构发布的最新研究成果和指导意见。",
                "source": "示例数据",
                "category": "科普知识"
            },
            {
                "id": "k-sample-2",
                "title": "如何辨别网络信息真伪",
                "summary": "辨别信息真伪可以从信息来源、发布时间、证据支撑、多渠道交叉验证等方面入手。权威机构和学术论文通常更可靠。",
                "source": "示例数据",
                "category": "媒介素养"
            },
            {
                "id": "k-sample-3",
                "title": "常见谣言的传播特点",
                "summary": "谣言往往具有煽动性、模糊性和时效性特点，容易在社交媒体上快速传播。遇到可疑信息时应先核实再转发。",
                "source": "示例数据",
                "category": "传播学"
            }
        ]

        related_rumors = [
            {
                "id": "r-sample-1",
                "title": f"网传{keywords[0] if keywords else '该内容'}有剧毒？",
                "description": "有传言称相关物质含有剧毒，食用后会导致严重健康问题。该说法缺乏科学依据。",
                "credibility": "谣言",
                "origin": "网络传言"
            },
            {
                "id": "r-sample-2",
                "title": f"{keywords[0] if keywords else '该话题'}的十大误区",
                "description": "网络上流传着各种关于该话题的错误说法，其中很多已经被权威机构辟谣。",
                "credibility": "低可信度",
                "origin": "自媒体"
            },
            {
                "id": "r-sample-3",
                "title": "专家建议完全避免？",
                "description": "有文章引用所谓\u201c专家建议\u201d称应完全避免相关内容，但经查证该专家身份存疑，建议内容也不准确。",
                "credibility": "低可信度",
                "origin": "微信公众号"
            }
        ]

        return {
            "knowledge": knowledge,
            "related_rumors": related_rumors
        }

    def _extract_keywords(self, text: str) -> List[str]:
        """简单提取关键词"""
        # 简单实现：提取中文短语
        words = re.findall(r'[\u4e00-\u9fa5]{2,6}', text)
        # 过滤掉常见停用词
        stopwords = {'什么', '怎么', '为什么', '是不是', '有没有', '可以', '应该', '需要', '如何', '怎样'}
        keywords = [w for w in words if w not in stopwords]
        return keywords[:3] if keywords else ['相关话题']
