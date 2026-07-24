import { useEffect } from 'react'
import useChatStore from './store/chatStore'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import ChatContainer from './components/ChatContainer'
import ChatInput from './components/ChatInput'
import RelatedPanel from './components/RelatedPanel'
import Settings from './components/Settings'
import { getSettings } from './api/chatApi'

function App() {
  const { isDark, setApiSettings, setSelectedModel } = useChatStore()

  useEffect(() => {
    // 加载设置
    const loadSettings = async () => {
      try {
        const settings = await getSettings()
        setApiSettings({
          doubao_api_key: settings.doubao_api_key || '',
          doubao_model: settings.doubao_model || '',
          qwen_api_key: settings.qwen_api_key || '',
          qwen_model: settings.qwen_model || '',
          ernie_api_key: settings.ernie_api_key || '',
          ernie_model: settings.ernie_model || ''
        })
        if (settings.default_model) {
          setSelectedModel(settings.default_model)
        }
      } catch (e) {
        console.error('加载设置失败:', e)
      }
    }
    loadSettings()
  }, [])

  useEffect(() => {
    // 深色模式切换
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDark])

  return (
    <div className="h-screen flex flex-col bg-bg-light dark:bg-bg-dark dark-transition">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col">
          <ChatContainer />
          <ChatInput />
        </main>
        <RelatedPanel />
      </div>
      <Settings />
    </div>
  )
}

export default App
