type MessageHandler = (data: any) => void

export function useSignaling() {
  const ws = ref<WebSocket | null>(null)
  const playerId = ref<string | null>(null)
  const connected = ref(false)
  const handlers = new Map<string, MessageHandler[]>()

  function connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/_ws`

    ws.value = new WebSocket(url)

    ws.value.onopen = () => {
      connected.value = true
    }

    ws.value.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'connected') {
          playerId.value = data.playerId
        }
        const typeHandlers = handlers.get(data.type)
        if (typeHandlers) {
          typeHandlers.forEach(h => h(data))
        }
        // Also fire a catch-all
        const allHandlers = handlers.get('*')
        if (allHandlers) {
          allHandlers.forEach(h => h(data))
        }
      } catch {
        // ignore
      }
    }

    ws.value.onclose = () => {
      connected.value = false
    }

    ws.value.onerror = () => {
      connected.value = false
    }
  }

  function send(data: object) {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      ws.value.send(JSON.stringify(data))
    }
  }

  function on(type: string, handler: MessageHandler) {
    if (!handlers.has(type)) {
      handlers.set(type, [])
    }
    handlers.get(type)!.push(handler)
  }

  function off(type: string, handler: MessageHandler) {
    const typeHandlers = handlers.get(type)
    if (typeHandlers) {
      const idx = typeHandlers.indexOf(handler)
      if (idx !== -1) typeHandlers.splice(idx, 1)
    }
  }

  function disconnect() {
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
    handlers.clear()
    connected.value = false
  }

  return { ws, playerId, connected, connect, send, on, off, disconnect }
}
