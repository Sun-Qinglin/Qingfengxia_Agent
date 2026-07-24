import { useRef, useEffect } from 'react'
import useChatStore from '../store/chatStore'
import MessageBubble from './MessageBubble'
import { ShieldCheck, Sparkles, CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

export default function ChatContainer() {
  const { messages, isLoading } = useChatStore()
  const containerRef = useRef(null)

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [messages])

  const quickQuestions = [
    '豆腐是有害的吗？',
    '每天喝8杯水真的健康吗？',
    '味精对身体有害吗？',
    '无糖饮料真的不会胖吗？'
  ]

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-6 py-6 space-y-4 bg-bg-light/50 dark:bg-bg-dark/50"
    >
      {messages.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center">
          <div className="w-20 h-20 mb-6 rounded-3xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center shadow-glow animate-scale-in">
            <ShieldCheck className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2 animate-fade-in">
            你好，我是 <span className="gradient-text">清峰侠</span>
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 text-center max-w-md animate-fade-in" style={{ animationDelay: '0.1s' }}>
            输入您想要核实的信息，我会为您进行专业的事实核查，帮您辨别谣言真伪
          </p>

          {/* 可信度说明 */}
          <div className="grid grid-cols-3 gap-3 mb-8 w-full max-w-lg animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 text-center border border-green-100 dark:border-green-800/30">
              <CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-1" />
              <p className="text-xs font-medium text-green-700 dark:text-green-400">高可信</p>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-3 text-center border border-yellow-100 dark:border-yellow-800/30">
              <AlertTriangle className="w-6 h-6 text-yellow-500 mx-auto mb-1" />
              <p className="text-xs font-medium text-yellow-700 dark:text-yellow-400">中等</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-3 text-center border border-red-100 dark:border-red-800/30">
              <XCircle className="w-6 h-6 text-red-500 mx-auto mb-1" />
              <p className="text-xs font-medium text-red-700 dark:text-red-400">谣言</p>
            </div>
          </div>

          {/* 快捷提问 */}
          <div className="w-full max-w-lg animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-3 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              试试这些问题：
            </p>
            <div className="grid grid-cols-2 gap-2">
              {quickQuestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => useChatStore.getState().setInputValue(q)}
                  className="text-left px-3 py-2.5 text-sm bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-300 hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all duration-200 hover:shadow-soft hover:-translate-y-0.5"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
        </>
      )}
    </div>
  )
}
