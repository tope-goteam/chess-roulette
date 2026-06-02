interface Player {
  peer: any
  id: string
  roomId?: string
}

interface Room {
  id: string
  white: Player | null
  black: Player | null
  fen?: string
  moves: Array<{ from: string; to: string; san: string; color: string }>
  timeControl: number
  status: 'playing' | 'ended'
}

const players = new Map<string, Player>()
const waitingQueue: Player[] = []
const rooms = new Map<string, Room>()

// Grace period: keep room alive for 30 seconds after disconnect
const disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>()

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function sendTo(player: Player | null, data: object) {
  if (!player) return
  try {
    player.peer.send(JSON.stringify(data))
  } catch {
    // peer might be closed
  }
}

function broadcastOnlineCount() {
  const count = players.size
  const searching = waitingQueue.length
  for (const player of players.values()) {
    sendTo(player, { type: 'online-count', count, searching })
  }
}

function matchPlayers(player: Player) {
  while (waitingQueue.length > 0) {
    const candidate = waitingQueue[0]
    if (!players.has(candidate.id) || candidate.id === player.id) {
      waitingQueue.shift()
      continue
    }
    break
  }

  const opponent = waitingQueue.shift()

  if (opponent && opponent.id !== player.id) {
    const roomId = generateId()
    const room: Room = {
      id: roomId,
      white: opponent,
      black: player,
      moves: [],
      timeControl: 600,
      status: 'playing'
    }
    rooms.set(roomId, room)
    opponent.roomId = roomId
    player.roomId = roomId

    sendTo(opponent, { type: 'matched', role: 'white', roomId })
    sendTo(player, { type: 'matched', role: 'black', roomId })
    broadcastOnlineCount()
  } else {
    waitingQueue.push(player)
    sendTo(player, { type: 'waiting', message: 'Waiting for opponent...' })
    broadcastOnlineCount()
  }
}

function handleSignaling(player: Player, data: any) {
  if (!player.roomId) return
  const room = rooms.get(player.roomId)
  if (!room) return

  const isWhite = room.white?.id === player.id
  const opponent = isWhite ? room.black : room.white
  if (!opponent) return

  sendTo(opponent, data)
}

function handleReconnect(player: Player, roomId: string, role: 'white' | 'black') {
  const room = rooms.get(roomId)
  if (!room || room.status === 'ended') {
    sendTo(player, { type: 'reconnect-failed', reason: 'Room not found or game ended' })
    return
  }

  // Cancel any pending room cleanup timer
  const timerKey = `${roomId}-${role}`
  const timer = disconnectTimers.get(timerKey)
  if (timer) {
    clearTimeout(timer)
    disconnectTimers.delete(timerKey)
  }

  // Reassign player to the room
  if (role === 'white') {
    room.white = player
  } else {
    room.black = player
  }
  player.roomId = roomId

  // Send reconnection success with game state
  sendTo(player, {
    type: 'reconnected',
    roomId,
    role,
    moves: room.moves,
    fen: room.fen
  })

  // Notify opponent that player reconnected
  const opponent = role === 'white' ? room.black : room.white
  sendTo(opponent, { type: 'opponent-reconnected' })
}

function handleGameMove(player: Player, data: any) {
  if (!player.roomId) return
  const room = rooms.get(player.roomId)
  if (!room) return

  // Store the move on the server
  if (data.payload && data.payload.type === 'move') {
    room.moves.push({
      from: data.payload.from,
      to: data.payload.to,
      san: data.payload.san,
      color: data.payload.color || ''
    })
  }
  if (data.payload && data.payload.type === 'game-start') {
    room.timeControl = data.payload.timeControl || 600
    room.moves = []
  }
  if (data.payload && data.payload.fen) {
    room.fen = data.payload.fen
  }

  // Relay to opponent
  const isWhite = room.white?.id === player.id
  const opponent = isWhite ? room.black : room.white
  sendTo(opponent, { type: 'game-message', payload: data.payload })
}

function handleDisconnect(player: Player) {
  const queueIndex = waitingQueue.findIndex(p => p.id === player.id)
  if (queueIndex !== -1) {
    waitingQueue.splice(queueIndex, 1)
  }

  if (player.roomId) {
    const room = rooms.get(player.roomId)
    if (room && room.status === 'playing') {
      const isWhite = room.white?.id === player.id
      const role = isWhite ? 'white' : 'black'
      const opponent = isWhite ? room.black : room.white

      // Notify opponent of temporary disconnect
      sendTo(opponent, { type: 'opponent-disconnected' })

      // Null out the player slot but keep room alive for reconnection
      if (isWhite) {
        room.white = null
      } else {
        room.black = null
      }

      // Set a grace period - destroy room after 30 seconds if no reconnect
      const timerKey = `${player.roomId}-${role}`
      const timer = setTimeout(() => {
        disconnectTimers.delete(timerKey)
        // Check if still disconnected
        const currentRoom = rooms.get(player.roomId!)
        if (currentRoom) {
          const slot = role === 'white' ? currentRoom.white : currentRoom.black
          if (!slot) {
            // Player didn't reconnect, end the game
            currentRoom.status = 'ended'
            const opp = role === 'white' ? currentRoom.black : currentRoom.white
            sendTo(opp, { type: 'opponent-abandoned' })
            // Clean up room after a bit
            setTimeout(() => rooms.delete(player.roomId!), 5000)
          }
        }
      }, 30000)
      disconnectTimers.set(timerKey, timer)
    } else if (room) {
      // Game already ended, just clean up
      const isWhite = room.white?.id === player.id
      if (isWhite) room.white = null
      else room.black = null
      if (!room.white && !room.black) {
        rooms.delete(player.roomId)
      }
    }
  }

  players.delete(player.id)
  broadcastOnlineCount()
}

export default defineWebSocketHandler({
  open(peer) {
    const playerId = generateId()
    const player: Player = { peer, id: playerId }
    players.set(playerId, player)

    ;(peer as any)._playerId = playerId

    sendTo(player, { type: 'connected', playerId })
    setTimeout(() => broadcastOnlineCount(), 100)
  },

  message(peer, message) {
    const playerId = (peer as any)._playerId
    const player = players.get(playerId)
    if (!player) return

    let raw: string
    try {
      if (typeof message === 'string') {
        raw = message
      } else if (message && typeof message === 'object' && 'text' in message) {
        raw = (message as any).text()
      } else if (message instanceof Buffer || message instanceof Uint8Array) {
        raw = new TextDecoder().decode(message)
      } else {
        raw = String(message)
      }
    } catch {
      return
    }

    try {
      const data = JSON.parse(raw)

      switch (data.type) {
        case 'find-match':
          matchPlayers(player)
          break
        case 'cancel-match': {
          const idx = waitingQueue.findIndex(p => p.id === player.id)
          if (idx !== -1) waitingQueue.splice(idx, 1)
          sendTo(player, { type: 'match-cancelled' })
          broadcastOnlineCount()
          break
        }
        case 'reconnect':
          handleReconnect(player, data.roomId, data.role)
          break
        case 'peer-ready':
          handleSignaling(player, { type: 'peer-ready' })
          break
        case 'game-message':
          handleGameMove(player, data)
          break
        case 'video-offer':
        case 'video-answer':
        case 'video-ice-candidate':
          handleSignaling(player, data)
          break
        case 'offer':
        case 'answer':
        case 'ice-candidate':
          handleSignaling(player, data)
          break
        default:
          handleSignaling(player, data)
          break
      }
    } catch {
      // Invalid JSON
    }
  },

  close(peer) {
    const playerId = (peer as any)._playerId
    const player = players.get(playerId)
    if (player) {
      handleDisconnect(player)
    }
  },

  error(peer) {
    const playerId = (peer as any)._playerId
    const player = players.get(playerId)
    if (player) {
      handleDisconnect(player)
    }
  }
})
