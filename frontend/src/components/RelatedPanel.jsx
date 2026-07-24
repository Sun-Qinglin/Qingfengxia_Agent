import { useState } from 'react'
import { ChevronLeft, ChevronRight, BookOpen, AlertTriangle, Lightbulb, Send, Info } from 'lucide-react'
import useChatStore from '../store/chatStore'
import { getRelatedContent } from '../api/chatApi'
import useRipple from '../hooks/useRipple'

export default function RelatedPanel() {
  const {
    relatedPanelOpen,
    toggleRelatedPanel,
    relatedKnowledge,
    relatedRumors,
    isLoadingRelated,
    selectedModel,
    setRelatedKnowledge,
    setRelatedRumors,
    setLoadingRelated,
    setCurrentQuery,
    currentQuery,
    addUserMessage,
    setInputValue
  } = useChatStore()
  const [activeTab, setActiveTab] = useState('knowledge')
  const [expandedId, setExpandedId] = useState(null)
  const createRipple = useRipple()

  const handleItemClick = (item, type) => {
    setExpandedId(expandedId === item.id ? null : item.id)
  }

  const handleAskAbout = (item, type) => {
    let question = ''
    if (type === 'knowledge') {
      question = `请详细解释一下：${item.title}`
    } else {
      question = `请核实这个说法：${item.title}`
    }
    setInputValue(question)
  }

  const getCredibilityColor = (level) => {
    if (!level) return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
    if (level.includes('高可信')) return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    if (level.includes('中等')) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
    if (level.includes('低可信') || level.includes('谣言')) return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
  }

  if (!relatedPanelOpen) {
    return (
      <button
        onClick={(e) => { createRipple(e); toggleRelatedPanel() }}
        onMouseDown={createRipple}
        className="w-12 bg-gray-50 dark:bg-gray-800/50 border-l border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200 shrink-0 group overflow-hidden select-none relative"
      >
        <ChevronLeft className="w-5 h-5 text-gray-500 group-hover:text-primary transition-colors" />
      </button>
    )
  }

  return (
    <aside className="w-72 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col shrink-0 relative shadow-soft">
      {/* 标题栏 */}
      <div className="p-4 border-b border-gray-200/50 dark:border-gray-700/50">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            相关信息
          </h3>
        </div>
        {currentQuery && (
          <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">基于查询：</p>
            <p className="text-xs text-gray-700 dark:text-gray-300 font-medium line-clamp-2">
              {currentQuery}
            </p>
          </div>
        )}
      </div>

      {/* Tab 切换 */}
      <div className="flex p-2 gap-1 border-b border-gray-200/50 dark:border-gray-700/50">
        <button
          onClick={(e) => { createRipple(e); setActiveTab('knowledge') }}
          onMouseDown={createRipple}
          className={`flex-1 py-2 text-xs font-medium transition-all duration-200 rounded-lg overflow-hidden relative ${
            activeTab === 'knowledge'
              ? 'bg-primary/10 text-primary shadow-soft'
              : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
          }`}
        >
          <span className="flex items-center justify-center gap-1">
            <Lightbulb className="w-3.5 h-3.5" />
            相关知识
            {relatedKnowledge.length > 0 && (
              <span className="text-xs bg-primary/20 text-primary px-1.5 rounded-full font-semibold">
                {relatedKnowledge.length}
              </span>
            )}
          </span>
        </button>
        <button
          onClick={(e) => { createRipple(e); setActiveTab('rumors') }}
          onMouseDown={createRipple}
          className={`flex-1 py-2 text-xs font-medium transition-all duration-200 rounded-lg overflow-hidden relative ${
            activeTab === 'rumors'
              ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 shadow-soft'
              : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
          }`}
        >
          <span className="flex items-center justify-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            同类谣言
            {relatedRumors.length > 0 && (
              <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-1.5 rounded-full font-semibold">
                {relatedRumors.length}
              </span>
            )}
          </span>
        </button>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {isLoadingRelated ? (
          <div className="p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-gray-400 dark:text-gray-500 text-sm">
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              <span className="ml-1">正在生成相关信息...</span>
            </div>
          </div>
        ) : activeTab === 'knowledge' ? (
          relatedKnowledge.length === 0 ? (
            <div className="p-6 text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
                <BookOpen className="w-7 h-7 text-amber-500" />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                暂无相关知识
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                发送消息后会显示相关知识
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {relatedKnowledge.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden transition-all duration-200 hover:shadow-soft"
                  style={{ animationDelay: `${index * 0.03}s` }}
                >
                  <div
                    onClick={() => handleItemClick(item, 'knowledge')}
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 p-3 transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Lightbulb className="w-4 h-4 text-amber-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 line-clamp-2 leading-snug">
                          {item.title}
                        </h4>
                        {item.category && (
                          <span className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-md mt-1.5 inline-block font-medium">
                            {item.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {expandedId === item.id && (
                    <div className="px-3 pb-3 pl-13 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-2 ml-11">
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {item.summary}
                      </p>
                      {item.source && (
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          来源：{item.source}
                        </p>
                      )}
                      <button
                        onClick={(e) => { createRipple(e); handleAskAbout(item, 'knowledge') }}
                        onMouseDown={createRipple}
                        className="flex items-center gap-1 text-xs text-primary hover:text-primary-hover font-medium transition-colors"
                      >
                        <Send className="w-3 h-3" />
                        详细了解
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          relatedRumors.length === 0 ? (
            <div className="p-6 text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center">
                <AlertTriangle className="w-7 h-7 text-orange-500" />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                暂无同类谣言
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                发送消息后会显示同类谣言
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {relatedRumors.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden transition-all duration-200 hover:shadow-soft"
                  style={{ animationDelay: `${index * 0.03}s` }}
                >
                  <div
                    onClick={() => handleItemClick(item, 'rumor')}
                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 p-3 transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="w-4 h-4 text-orange-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 line-clamp-2 leading-snug">
                          {item.title}
                        </h4>
                        <span className={`text-xs px-2 py-0.5 rounded-md mt-1.5 inline-block font-medium ${getCredibilityColor(item.credibility)}`}>
                          {item.credibility}
                        </span>
                      </div>
                    </div>
                  </div>

                  {expandedId === item.id && (
                    <div className="px-3 pb-3 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-2 ml-11">
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {item.description}
                      </p>
                      {item.origin && (
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          传播渠道：{item.origin}
                        </p>
                      )}
                      <button
                        onClick={(e) => { createRipple(e); handleAskAbout(item, 'rumor') }}
                        onMouseDown={createRipple}
                        className="flex items-center gap-1 text-xs text-primary hover:text-primary-hover font-medium transition-colors"
                      >
                        <Send className="w-3 h-3" />
                        核实详情
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* 折叠按钮 */}
      <button
        onClick={(e) => { createRipple(e); toggleRelatedPanel() }}
        onMouseDown={createRipple}
        className="absolute -left-6 top-1/2 -translate-y-1/2 w-6 h-16 bg-white dark:bg-gray-900 border border-r-0 border-gray-200 dark:border-gray-700 rounded-l-xl flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200 hover:shadow-medium hover:w-7 group overflow-hidden select-none"
      >
        <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-primary transition-colors" />
      </button>
    </aside>
  )
}
