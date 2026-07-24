// 获取 API 基础地址
// - Electron 环境：通过 IPC 获取后端完整 URL（如 http://localhost:8000/api）
// - 浏览器开发环境：使用相对路径 /api（由 vite 代理转发）
async function getApiBase() {
  if (typeof window !== 'undefined' && window.electronAPI && typeof window.electronAPI.getBackendUrl === 'function') {
    try {
      const backendUrl = await window.electronAPI.getBackendUrl()
      return `${backendUrl}/api`
    } catch (e) {
      console.warn('获取后端地址失败，使用默认:', e)
    }
  }
  return '/api'
}

// 带完整 URL 的 fetch 封装
async function apiFetch(path, options = {}) {
  const base = await getApiBase()
  const url = `${base}${path}`
  return await fetch(url, options)
}

export async function sendChat(message, model) {
  const base = await getApiBase()
  const response = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message, model })
  })

  if (!response.ok) {
    throw new Error('请求失败')
  }

  return response.body
}

export async function getHistory() {
  const base = await getApiBase()
  const response = await fetch(`${base}/history`)
  if (!response.ok) {
    throw new Error('获取历史失败')
  }
  return response.json()
}

export async function deleteHistoryItem(id) {
  const base = await getApiBase()
  const response = await fetch(`${base}/history/${id}`, {
    method: 'DELETE'
  })
  if (!response.ok) {
    throw new Error('删除失败')
  }
  return response.json()
}

export async function clearHistory() {
  const base = await getApiBase()
  const response = await fetch(`${base}/history`, {
    method: 'DELETE'
  })
  if (!response.ok) {
    throw new Error('清空失败')
  }
  return response.json()
}

export async function getSettings() {
  const base = await getApiBase()
  const response = await fetch(`${base}/settings`)
  if (!response.ok) {
    throw new Error('获取设置失败')
  }
  return response.json()
}

export async function updateSettings(settings) {
  const base = await getApiBase()
  const response = await fetch(`${base}/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(settings)
  })
  if (!response.ok) {
    throw new Error('保存设置失败')
  }
  return response.json()
}

export async function getRelatedContent(message, model) {
  const base = await getApiBase()
  const response = await fetch(`${base}/related`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message, model })
  })
  if (!response.ok) {
    throw new Error('获取相关内容失败')
  }
  return response.json()
}
