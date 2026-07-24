import { ShieldCheck, User } from 'lucide-react'

const MODEL_NAMES = {
  doubao: '豆包',
  qwen: '通义千问',
  ernie: '文心一言'
}

export default function MessageBubble({ message }) {
  const { role, content, credibility } = message
  const isUser = role === 'user'

  const getCredibilityStyle = (level) => {
    if (!level) {
      return {
        bgColor: 'bg-white dark:bg-gray-800',
        borderColor: 'border-gray-200 dark:border-gray-700',
        badgeBg: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
        badgeText: '正在分析...'
      }
    }
    if (level.includes('高可信')) {
      return {
        bgColor: 'bg-green-50/80 dark:bg-green-900/20',
        borderColor: 'border-green-200 dark:border-green-800/50',
        badgeBg: 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300',
        badgeText: '✓ ' + level
      }
    }
    if (level.includes('中等')) {
      return {
        bgColor: 'bg-yellow-50/80 dark:bg-yellow-900/20',
        borderColor: 'border-yellow-200 dark:border-yellow-800/50',
        badgeBg: 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300',
        badgeText: '⚠ ' + level
      }
    }
    if (level.includes('低可信') || level.includes('谣言')) {
      return {
        bgColor: 'bg-red-50/80 dark:bg-red-900/20',
        borderColor: 'border-red-200 dark:border-red-800/50',
        badgeBg: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300',
        badgeText: '✗ ' + level
      }
    }
    return {
      bgColor: 'bg-white dark:bg-gray-800',
      borderColor: 'border-gray-200 dark:border-gray-700',
      badgeBg: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300',
      badgeText: level
    }
  }

  const style = getCredibilityStyle(credibility)

  if (isUser) {
    return (
      <div className="flex items-start gap-3 justify-end animate-fade-in">
        <div className="bg-gradient-to-br from-primary to-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-md shadow-soft">
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{content}</p>
        </div>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0 shadow-soft">
          <User className="w-4 h-4 text-white" />
        </div>
      </div>
    )
  }

  // AI 消息
  return (
    <div className="flex items-start gap-3 animate-fade-in">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center shrink-0 shadow-glow">
        <ShieldCheck className="w-5 h-5 text-white" />
      </div>
      <div className={`flex-1 max-w-2xl ${style.bgColor} border ${style.borderColor} rounded-2xl rounded-tl-sm px-4 py-3 shadow-soft`}>
        {credibility && credibility !== '正在分析...' && (
          <div className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3 ${style.badgeBg}`}>
            {style.badgeText}
          </div>
        )}
        {!credibility && (
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">正在分析...</span>
          </div>
        )}
        <div className="space-y-2">
          {content && content.trim() ? (
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{content}</p>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
              <span className="text-sm text-gray-400 dark:text-gray-500">正在生成回复...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
