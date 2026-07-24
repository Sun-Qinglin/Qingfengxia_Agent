import { X, Eye, EyeOff, Settings as SettingsIcon, Check } from 'lucide-react'
import { useState, useEffect } from 'react'
import useChatStore from '../store/chatStore'
import { updateSettings } from '../api/chatApi'
import useRipple from '../hooks/useRipple'

export default function Settings() {
  const { settingsOpen, toggleSettings, apiSettings, setApiSettings, setSelectedModel } = useChatStore()
  const [localSettings, setLocalSettings] = useState({
    doubao_api_key: '',
    doubao_model: '',
    qwen_api_key: '',
    qwen_model: '',
    ernie_api_key: '',
    ernie_model: '',
    default_model: 'doubao'
  })

  // 每次打开设置面板时，同步最新的 apiSettings
  useEffect(() => {
    if (settingsOpen) {
      setLocalSettings({
        doubao_api_key: apiSettings.doubao_api_key || '',
        doubao_model: apiSettings.doubao_model || '',
        qwen_api_key: apiSettings.qwen_api_key || '',
        qwen_model: apiSettings.qwen_model || '',
        ernie_api_key: apiSettings.ernie_api_key || '',
        ernie_model: apiSettings.ernie_model || '',
        default_model: apiSettings.default_model || 'doubao'
      })
    }
  }, [settingsOpen])
  const [showKeys, setShowKeys] = useState({
    doubao: false,
    qwen: false,
    ernie: false
  })
  const [saving, setSaving] = useState(false)
  const createRipple = useRipple()

  if (!settingsOpen) return null

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateSettings(localSettings)
      setApiSettings(localSettings)
      setSelectedModel(localSettings.default_model)
      toggleSettings()
    } catch (e) {
      console.error('保存失败:', e)
      const errorDiv = document.createElement('div')
      errorDiv.className = 'fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-xl shadow-large z-[100] animate-slide-down'
      errorDiv.textContent = '保存失败: ' + (e.message || '请检查后端服务')
      document.body.appendChild(errorDiv)
      setTimeout(() => errorDiv.remove(), 3000)
    } finally {
      setSaving(false)
    }
  }

  const toggleShowKey = (key) => {
    setShowKeys(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg shadow-large animate-scale-in overflow-hidden">
        {/* 头部 */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200/50 dark:border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white">设置</h2>
          </div>
          <button
            type="button"
            onClick={(e) => { createRipple(e); toggleSettings() }}
            onMouseDown={createRipple}
            className="btn-icon"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* 内容 */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <p className="text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl">
            请配置您的AI模型API密钥。密钥将仅保存在本地。
          </p>

          {/* 豆包 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              字节豆包 API Key
            </label>
            <div className="relative">
              <input
                type={showKeys.doubao ? 'text' : 'password'}
                value={localSettings.doubao_api_key}
                onChange={(e) => setLocalSettings(prev => ({ ...prev, doubao_api_key: e.target.value }))}
                placeholder="ark-xxxxxxxxxxxxxxxxxxxxxx"
                className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => toggleShowKey('doubao')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg transition-colors"
              >
                {showKeys.doubao ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400">获取地址：火山引擎方舟平台</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              豆包模型名/接入点ID
            </label>
            <input
              type="text"
              value={localSettings.doubao_model}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, doubao_model: e.target.value }))}
              placeholder="如: ep-20250612xxxxxxxx 或 doubao-seed-1-6-lite-250828"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
            />
            <p className="text-xs text-gray-400">在方舟控制台 → 推理接入点 → 复制接入点ID</p>
          </div>

          {/* 通义千问 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              阿里通义千问 API Key
            </label>
            <div className="relative">
              <input
                type={showKeys.qwen ? 'text' : 'password'}
                value={localSettings.qwen_api_key}
                onChange={(e) => setLocalSettings(prev => ({ ...prev, qwen_api_key: e.target.value }))}
                placeholder="sk-xxxxxxxx"
                className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => toggleShowKey('qwen')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg transition-colors"
              >
                {showKeys.qwen ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400">获取地址：阿里云百炼平台</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              通义千问模型名
            </label>
            <input
              type="text"
              value={localSettings.qwen_model}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, qwen_model: e.target.value }))}
              placeholder="默认: qwen-turbo"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
            />
          </div>

          {/* 文心一言 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              百度文心一言 API Key
            </label>
            <div className="relative">
              <input
                type={showKeys.ernie ? 'text' : 'password'}
                value={localSettings.ernie_api_key}
                onChange={(e) => setLocalSettings(prev => ({ ...prev, ernie_api_key: e.target.value }))}
                placeholder="sk-xxxxxxxx"
                className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => toggleShowKey('ernie')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg transition-colors"
              >
                {showKeys.ernie ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-400">获取地址：百度千帆平台</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              文心一言模型名
            </label>
            <input
              type="text"
              value={localSettings.ernie_model}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, ernie_model: e.target.value }))}
              placeholder="默认: ernie-speed-128k"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 transition-all duration-200"
            />
          </div>

          {/* 默认模型 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              默认AI模型
            </label>
            <select
              value={localSettings.default_model}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, default_model: e.target.value }))}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 transition-all duration-200 cursor-pointer"
            >
              <option value="doubao">豆包（推荐）</option>
              <option value="qwen">通义千问</option>
              <option value="ernie">文心一言</option>
            </select>
          </div>
        </div>

        {/* 底部 */}
        <div className="flex justify-end gap-3 p-5 border-t border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/30">
          <button
            type="button"
            onClick={(e) => { createRipple(e); toggleSettings() }}
            onMouseDown={createRipple}
            className="px-5 py-2.5 btn-secondary rounded-xl font-medium"
          >
            取消
          </button>
          <button
            type="button"
            onClick={(e) => { createRipple(e); handleSave() }}
            onMouseDown={createRipple}
            disabled={saving}
            className="px-6 py-2.5 btn-primary rounded-xl font-medium flex items-center gap-2 shadow-soft hover:shadow-medium"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                保存中...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                保存
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
