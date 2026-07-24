import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Trash2, Search, PlusSquare, MessageSquare } from 'lucide-react'
import useChatStore from '../store/chatStore'
import { getHistory, deleteHistoryItem, clearHistory, getRelatedContent } from '../api/chatApi'
import useRipple from '../hooks/useRipple'

const MODEL_NAMES = {
  doubao: '豆包',
  qwen: '通义千问',
  ernie: '文心一言'
}

export default function Sidebar() {
  const {
    sidebarOpen,
    toggleSidebar,
    loadFromHistory,
    clearMessages,
    needsHistoryRefresh,
    selectedModel,
    setRelatedKnowledge,
    setRelatedRumors,
    setLoadingRelated,
    setCurrentQuery,
    clearRelated,
    currentConversationId
  } = useChatStore()
  const [history, setHistory] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const createRipple = useRipple()

  // 统一的加载历史函数
  const loadHistory = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await getHistory()
      console.log('[Sidebar] 获取历史记录:', data)
      const items = data.items || []
      setHistory(items)
    } catch (e) {
      console.error('[Sidebar] 加载历史失败:', e)
      setLoadError(e.message || '加载失败')
      setHistory([])
    } finally {
      setLoading(false)
    }
  }

  // 组件挂载时加载历史
  useEffect(() => {
    loadHistory()
  }, [])

  // 侧边栏展开时刷新历史（如果列表为空）
  useEffect(() => {
    if (sidebarOpen && history.length === 0 && !loading) {
      loadHistory()
    }
  }, [sidebarOpen])

  // 监听需要刷新历史的信号（对话完成后刷新）
  useEffect(() => {
    if (needsHistoryRefresh) {
      loadHistory()
    }
  }, [needsHistoryRefresh])

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    try {
      await deleteHistoryItem(id)
      setHistory(prev => prev.filter(item => item.id !== id))
      // 如果删除的是当前对话，清空右侧聊天内容
      if (currentConversationId === id) {
        clearMessages()
        clearRelated()
      }
    } catch (e) {
      console.error('删除失败:', e)
    }
  }

  const handleClearAll = async () => {
    if (confirm('确定要清空所有历史记录吗？')) {
      try {
        await clearHistory()
        setHistory([])
        clearMessages()
      } catch (e) {
        console.error('清空失败:', e)
      }
    }
  }

  const handleNewChat = () => {
    clearMessages()
    clearRelated()
  }

  const handleItemClick = async (item) => {
    loadFromHistory(item)
    // 同时加载相关内容
    setLoadingRelated(true)
    setCurrentQuery(item.user_input)
    try {
      const data = await getRelatedContent(item.user_input, selectedModel)
      setRelatedKnowledge(data.knowledge || [])
      setRelatedRumors(data.related_rumors || [])
    } catch (e) {
      console.error('加载相关内容失败:', e)
    } finally {
      setLoadingRelated(false)
    }
  }

  const filteredHistory = history.filter(item =>
    item.user_input.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getCredibilityColor = (level) => {
    if (!level) return 'bg-gray-100 dark:bg-gray-700'
    if (level.includes('高可信')) return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    if (level.includes('中等')) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
    if (level.includes('低可信') || level.includes('谣言')) return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
  }

  if (!sidebarOpen) {
    return (
      <button
        onClick={(e) => { createRipple(e); toggleSidebar() }}
        onMouseDown={createRipple}
        className="w-12 bg-gray-50 dark:bg-gray-800/50 border-r border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200 shrink-0 group overflow-hidden select-none relative"
      >
        <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-primary transition-colors" />
      </button>
    )
  }

  return (
    <aside className="w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col shrink-0 shadow-soft">
      {/* 新建对话按钮 */}
      <div className="p-4 border-b border-gray-200/50 dark:border-gray-700/50">
        <button
          onClick={(e) => { createRipple(e); handleNewChat() }}
          onMouseDown={createRipple}
          className="w-full flex items-center justify-center gap-2 py-2.5 btn-primary rounded-xl text-sm font-medium shadow-soft hover:shadow-medium hover:-translate-y-0.5"
        >
          <PlusSquare className="w-4 h-4" />
          新建对话
        </button>
      </div>

      {/* 搜索框 */}
      <div className="px-4 py-3 border-b border-gray-200/50 dark:border-gray-700/50">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="搜索历史记录..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
          />
        </div>
      </div>

      {/* 历史列表 */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {loading ? (
          <div className="p-4 text-center text-gray-400 dark:text-gray-500 text-sm">
            <div className="animate-pulse">加载中...</div>
          </div>
        ) : loadError ? (
          <div className="p-4 text-center text-red-500 dark:text-red-400 text-sm">
            {loadError}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-6 text-center">
            <MessageSquare className="w-12 h-12 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-sm text-gray-400 dark:text-gray-500">
              {searchQuery ? '没有找到匹配的历史' : '暂无历史记录'}
            </p>
            <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
              {searchQuery ? '' : '发送消息后会在这里显示'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredHistory.map((item, index) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`p-3 rounded-xl cursor-pointer group transition-all duration-150 ease-out list-item-hover ${
                  currentConversationId === item.id
                    ? 'bg-primary/10 border border-primary/20'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800/50 border border-transparent'
                }`}
                style={{ animationDelay: `${index * 0.02}s` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-gray-800 dark:text-gray-200 line-clamp-2 flex-1 font-medium">
                    {item.user_input}
                  </p>
                  <button
                    onClick={(e) => handleDelete(e, item.id)}
                    onMouseDown={(e) => e.stopPropagation()}
                    className={`p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all shrink-0 text-red-500 hover:scale-110 ${
                      currentConversationId === item.id
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                    title="删除此对话"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {item.credibility_level && (
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCredibilityColor(item.credibility_level)}`}>
                      {item.credibility_level}
                    </span>
                  )}
                  <span className="text-xs text-gray-400">
                    {MODEL_NAMES[item.model_used] || item.model_used}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  {new Date(item.created_at).toLocaleString('zh-CN')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 底部操作 */}
      <div className="p-4 border-t border-gray-200/50 dark:border-gray-700/50">
        <button
          onClick={(e) => { createRipple(e); handleClearAll() }}
          onMouseDown={createRipple}
          className="w-full py-2 text-sm btn-danger-ghost rounded-xl font-medium"
        >
          清空全部记录
        </button>
      </div>

      {/* 折叠按钮 */}
      <button
        onClick={(e) => { createRipple(e); toggleSidebar() }}
        onMouseDown={createRipple}
        className="absolute left-72 top-1/2 -translate-y-1/2 w-6 h-16 bg-white dark:bg-gray-900 border border-l-0 border-gray-200 dark:border-gray-700 rounded-r-xl flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200 hover:shadow-medium hover:w-7 group overflow-hidden select-none"
      >
        <ChevronLeft className="w-4 h-4 text-gray-500 group-hover:text-primary transition-colors" />
      </button>
    </aside>
  )
}
