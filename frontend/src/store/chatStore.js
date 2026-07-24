import { create } from 'zustand'

const useChatStore = create((set, get) => ({
  // 消息列表
  messages: [],
  // 当前输入
  inputValue: '',
  // 是否正在发送
  isLoading: false,
  // 选中的模型
  selectedModel: 'doubao',
  // 深色模式
  isDark: false,
  // 侧边栏展开
  sidebarOpen: true,
  // 设置弹窗
  settingsOpen: false,
  // 刷新历史标记
  needsHistoryRefresh: null,
  // 右侧相关面板展开状态
  relatedPanelOpen: true,
  // 相关知识列表
  relatedKnowledge: [],
  // 同类谣言列表
  relatedRumors: [],
  // 加载相关内容中
  isLoadingRelated: false,
  // 当前查询的消息
  currentQuery: '',
  // API设置
  apiSettings: {
    doubao_api_key: '',
    doubao_model: '',
    qwen_api_key: '',
    qwen_model: '',
    ernie_api_key: '',
    ernie_model: ''
  },

  // 添加用户消息
  addUserMessage: (content) => {
    set((state) => ({
      messages: [...state.messages, {
        id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        role: 'user',
        content,
        credibility: null
      }]
    }))
  },

  // 添加AI消息
  addAIMessage: () => {
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8)
    set((state) => ({
      messages: [...state.messages, {
        id,
        role: 'assistant',
        content: '',
        credibility: null
      }],
      isLoading: true
    }))
    return id
  },

  // 更新AI消息
  updateAIMessage: (id, content, credibility = null) => {
    set((state) => ({
      messages: state.messages.map(msg =>
        msg.id === id
          ? { ...msg, content: msg.content + content, credibility }
          : msg
      )
    }))
  },

  // 完成AI消息
  finishAIMessage: (id) => {
    set((state) => ({
      isLoading: false
    }))
  },

  // 设置输入值
  setInputValue: (value) => set({ inputValue: value }),

  // 设置模型
  setSelectedModel: (model) => set({ selectedModel: model }),

  // 切换深色模式
  toggleDark: () => set((state) => ({ isDark: !state.isDark })),

  // 切换侧边栏
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  // 切换设置弹窗
  toggleSettings: () => set((state) => ({ settingsOpen: !state.settingsOpen })),

  // 更新API设置
  setApiSettings: (settings) => set((state) => ({
    apiSettings: { ...state.apiSettings, ...settings }
  })),

  // 清空消息
  clearMessages: () => set({ messages: [], isLoading: false, currentConversationId: null }),

  // 从历史加载消息（替换当前消息列表）
  loadFromHistory: (historyItem) => {
    const now = Date.now()
    set(() => ({
      messages: [
        {
          id: `${now}-history-user`,
          role: 'user',
          content: historyItem.user_input || '',
          credibility: historyItem.credibility_level || null
        },
        {
          id: `${now}-history-ai`,
          role: 'assistant',
          content: historyItem.ai_response || '',
          credibility: historyItem.credibility_level || null
        }
      ],
      isLoading: false,
      currentConversationId: historyItem.id
    }))
  },

  // 标记需要刷新历史
  markHistoryRefresh: () => set({ needsHistoryRefresh: Date.now() }),

  // 切换右侧相关面板
  toggleRelatedPanel: () => set((state) => ({ relatedPanelOpen: !state.relatedPanelOpen })),

  // 设置相关知识
  setRelatedKnowledge: (knowledge) => set({ relatedKnowledge: knowledge }),

  // 设置同类谣言
  setRelatedRumors: (rumors) => set({ relatedRumors: rumors }),

  // 设置加载状态
  setLoadingRelated: (loading) => set({ isLoadingRelated: loading }),

  // 设置当前查询
  setCurrentQuery: (query) => set({ currentQuery: query }),

  // 当前对话ID
  currentConversationId: null,

  // 清空相关内容
  clearRelated: () => set({
    relatedKnowledge: [],
    relatedRumors: [],
    currentQuery: ''
  }),

  // 设置当前对话ID
  setCurrentConversationId: (id) => set({ currentConversationId: id })
}))

export default useChatStore
