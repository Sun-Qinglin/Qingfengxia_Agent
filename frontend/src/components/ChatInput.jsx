import { useState } from 'react'
import { Send, Sparkles } from 'lucide-react'
import useChatStore from '../store/chatStore'
import { sendChat, updateSettings, getRelatedContent } from '../api/chatApi'
import useRipple from '../hooks/useRipple'

const MODEL_OPTIONS = [
  { value: 'doubao', label: '豆包' },
  { value: 'qwen', label: '通义千问' },
  { value: 'ernie', label: '文心一言' }
]

export default function ChatInput() {
  const {
    inputValue,
    setInputValue,
    selectedModel,
    setSelectedModel,
    addUserMessage,
    addAIMessage,
    updateAIMessage,
    finishAIMessage,
    isLoading,
    apiSettings,
    markHistoryRefresh,
    setRelatedKnowledge,
    setRelatedRumors,
    setLoadingRelated,
    setCurrentQuery
  } = useChatStore()
  const createRipple = useRipple()

  // 加载相关内容
  const loadRelatedContent = async (message) => {
    setLoadingRelated(true)
    setCurrentQuery(message)
    try {
      const data = await getRelatedContent(message, selectedModel)
      setRelatedKnowledge(data.knowledge || [])
      setRelatedRumors(data.related_rumors || [])
    } catch (e) {
      console.error('加载相关内容失败:', e)
    } finally {
      setLoadingRelated(false)
    }
  }

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return

    const message = inputValue.trim()
    setInputValue('')
    addUserMessage(message)

    console.log('[ChatInput] 发送消息:', message, '模型:', selectedModel)

    // 同时加载相关内容（与聊天并行）
    loadRelatedContent(message)

    // 检查API密钥
    const hasApiKey = (selectedModel === 'doubao' && apiSettings.doubao_api_key) ||
                      (selectedModel === 'qwen' && apiSettings.qwen_api_key) ||
                      (selectedModel === 'ernie' && apiSettings.ernie_api_key)

    if (!hasApiKey) {
      const aiMsgId = addAIMessage()
      updateAIMessage(aiMsgId, '请先在设置中配置API密钥')
      finishAIMessage(aiMsgId)
      markHistoryRefresh()
      console.log('[ChatInput] 缺少API Key，已显示提示')
      return
    }

    let aiMsgId = null

    try {
      aiMsgId = addAIMessage()
      console.log('[ChatInput] 创建AI消息，ID:', aiMsgId)

      const stream = await sendChat(message, selectedModel)
      const reader = stream.getReader()
      const decoder = new TextDecoder()

      let totalContent = ''
      let chunkCount = 0
      let receivedDone = false
      let pendingContent = ''
      let lastUpdateTime = 0
      const UPDATE_INTERVAL = 80

      const flushUpdate = () => {
        if (pendingContent) {
          updateAIMessage(aiMsgId, pendingContent)
          pendingContent = ''
          lastUpdateTime = performance.now()
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          console.log('[ChatInput] 流读取完成，done=true, 已收到content chunk:', chunkCount, '总字数:', totalContent.length)
          break
        }

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'content') {
                totalContent += parsed.content
                pendingContent += parsed.content
                chunkCount++
                if (chunkCount <= 3) {
                  console.log('[ChatInput] 收到 content chunk #', chunkCount, '内容:', parsed.content.substring(0, 50))
                }
                const now = performance.now()
                if (now - lastUpdateTime >= UPDATE_INTERVAL) {
                  flushUpdate()
                }
              } else if (parsed.type === 'error') {
                flushUpdate()
                const errorContent = `\n\n❌ 请求失败: ${parsed.content}`
                totalContent += errorContent
                updateAIMessage(aiMsgId, errorContent)
                finishAIMessage(aiMsgId)
                markHistoryRefresh()
                console.log('[ChatInput] 收到 error:', parsed.content)
                return
              } else if (parsed.type === 'done') {
                flushUpdate()
                receivedDone = true
                console.log('[ChatInput] 收到 done，总content chunk数:', chunkCount, '总字数:', totalContent.length)
                if (totalContent.trim() === '') {
                  updateAIMessage(aiMsgId, '（未收到 AI 回复，请检查API配置）')
                }
                finishAIMessage(aiMsgId)
                // 延迟刷新历史，给后台异步保存留时间
                setTimeout(() => {
                  markHistoryRefresh()
                }, 500)
                return
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      // 流完成但没收到 done 信号
      if (!receivedDone) {
        flushUpdate()
        console.log('[ChatInput] 流自然结束但未收到 done 信号，总字数:', totalContent.length)
        if (totalContent.trim() === '') {
          updateAIMessage(aiMsgId, '（未收到 AI 回复，请检查API配置）')
        }
        finishAIMessage(aiMsgId)
        setTimeout(() => {
          markHistoryRefresh()
        }, 500)
      }
    } catch (e) {
      console.error('[ChatInput] 发送消息出错:', e)
      if (aiMsgId) {
        updateAIMessage(aiMsgId, `\n\n❌ 错误: ${e.message}`)
        finishAIMessage(aiMsgId)
        markHistoryRefresh()
      }
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleModelChange = async (e) => {
    const newModel = e.target.value
    setSelectedModel(newModel)
    try {
      await updateSettings({ default_model: newModel })
    } catch (e) {
      console.error('保存模型选择失败:', e)
    }
  }

  return (
    <div className="border-t border-gray-200/50 dark:border-gray-700/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md p-4 shrink-0">
      <div className="max-w-3xl mx-auto">
        {/* 模型选择 */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <Sparkles className="w-4 h-4" />
            AI模型：
          </span>
          <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
            {MODEL_OPTIONS.map(option => (
              <button
                key={option.value}
                onClick={(e) => { createRipple(e); setSelectedModel(option.value) }}
                onMouseDown={createRipple}
                className={`relative px-3 py-1.5 text-sm rounded-lg transition-all duration-200 font-medium overflow-hidden ${
                  selectedModel === option.value
                    ? 'bg-white dark:bg-gray-700 text-primary shadow-soft scale-105'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* 输入框 */}
        <div className="flex gap-3">
          <div className="flex-1 relative group">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入您想要核实的信息..."
              rows={2}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-2xl text-gray-800 dark:text-gray-200 placeholder-gray-400 resize-none transition-all duration-200 focus:bg-white dark:focus:bg-gray-800"
            />
          </div>
          <button
            onClick={(e) => { createRipple(e); handleSend() }}
            onMouseDown={createRipple}
            disabled={!inputValue.trim() || isLoading}
            className="px-6 py-3 btn-primary rounded-2xl flex items-center gap-2 shrink-0 font-medium shadow-soft hover:shadow-glow hover:shadow-primary/30 disabled:hover:shadow-none"
          >
            <Send className={`w-5 h-5 ${isLoading ? 'animate-pulse' : ''}`} />
            <span className="hidden sm:inline">{isLoading ? '发送中...' : '发送'}</span>
          </button>
        </div>

        <p className="text-xs text-gray-400 mt-2 text-center">
          按 Enter 发送，Shift + Enter 换行
        </p>
      </div>
    </div>
  )
}
