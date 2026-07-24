import { Settings, Menu, Sun, Moon, ShieldCheck } from 'lucide-react'
import useChatStore from '../store/chatStore'
import useRipple from '../hooks/useRipple'

export default function Header() {
  const { isDark, toggleDark, toggleSidebar, toggleSettings } = useChatStore()
  const createRipple = useRipple()

  return (
    <header className="h-14 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between px-4 shrink-0 shadow-soft z-10">
      <div className="flex items-center gap-3">
        <button
          onClick={(e) => { createRipple(e); toggleSidebar() }}
          onMouseDown={createRipple}
          className="btn-icon"
        >
          <Menu className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center shadow-glow">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-semibold text-gray-800 dark:text-white">
            清峰侠<span className="gradient-text">Agent</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={(e) => { createRipple(e); toggleDark() }}
          onMouseDown={createRipple}
          className="btn-icon"
          title={isDark ? '切换到浅色模式' : '切换到深色模式'}
        >
          {isDark ? (
            <Sun className="w-5 h-5 text-amber-500" />
          ) : (
            <Moon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          )}
        </button>
        <button
          onClick={(e) => { createRipple(e); toggleSettings() }}
          onMouseDown={createRipple}
          className="btn-icon"
          title="设置"
        >
          <Settings className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
      </div>
    </header>
  )
}
