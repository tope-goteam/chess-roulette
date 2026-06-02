<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
    <!-- Matchmaking Screen -->
    <div v-if="!gameStarted" class="max-w-md w-full space-y-6 text-center">
      <div>
        <h1 class="text-4xl font-bold text-white mb-2">♚ Online Match</h1>
        <p class="text-gray-400">{{ statusMessage }}</p>
      </div>

      <!-- Online Players Count -->
      <div class="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div class="flex justify-around">
          <div class="text-center">
            <div class="text-2xl font-bold text-green-400">{{ onlineCount }}</div>
            <div class="text-xs text-gray-400">Online</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-yellow-400">{{ searchingCount }}</div>
            <div class="text-xs text-gray-400">Searching</div>
          </div>
        </div>
        <div class="mt-2 flex items-center justify-center gap-2">
          <div class="w-2 h-2 rounded-full" :class="signaling.connected.value ? 'bg-green-500' : 'bg-red-500'"></div>
          <span class="text-xs text-gray-400">{{ signaling.connected.value ? 'Connected to server' : 'Connecting...' }}</span>
        </div>
      </div>

      <!-- Reconnecting -->
      <div v-if="reconnecting" class="flex flex-col items-center gap-4">
        <div class="w-24 h-24 rounded-full bg-yellow-600 flex items-center justify-center animate-pulse">
          <span class="text-3xl">🔄</span>
        </div>
        <p class="text-yellow-400 font-medium animate-pulse">Reconnecting to game...</p>
      </div>

      <!-- Searching Animation -->
      <div v-else-if="searching" class="flex flex-col items-center gap-4">
        <div class="relative w-24 h-24">
          <div class="absolute inset-0 rounded-full border-4 border-green-500/30 animate-ping"></div>
          <div class="absolute inset-2 rounded-full border-4 border-green-500/50 animate-pulse"></div>
          <div class="absolute inset-4 rounded-full bg-green-600 flex items-center justify-center">
            <span class="text-3xl">♟</span>
          </div>
        </div>
        <p class="text-green-400 font-medium animate-pulse">Searching for opponent...</p>
        <button
          @click="cancelSearch"
          class="py-2 px-6 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
        >
          Cancel
        </button>
      </div>

      <!-- Connecting to peer -->
      <div v-else-if="matched && !peerReady" class="flex flex-col items-center gap-4">
        <div class="w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center animate-pulse">
          <span class="text-3xl">🤝</span>
        </div>
        <p class="text-blue-400 font-medium">Opponent found! Establishing connection...</p>
        <p class="text-gray-500 text-sm">You are playing as <span class="font-bold" :class="myRole === 'white' ? 'text-white' : 'text-gray-300'">{{ myRole }}</span></p>
      </div>

      <!-- Initial State -->
      <div v-else-if="!matched" class="space-y-4">
        <!-- Time Control Selection -->
        <div class="bg-gray-800 rounded-xl p-4 border border-gray-700">
          <h3 class="text-white font-semibold mb-3">Time Control</h3>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="tc in timeControls"
              :key="tc.value"
              class="py-2 px-3 rounded-lg text-sm font-medium transition-colors"
              :class="selectedTime === tc.value ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
              @click="selectedTime = tc.value"
            >
              {{ tc.label }}
            </button>
          </div>
        </div>

        <button
          @click="findMatch"
          :disabled="!signaling.connected.value"
          class="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-bold text-lg transition-colors"
        >
          {{ signaling.connected.value ? 'Find Match' : 'Connecting...' }}
        </button>
        <NuxtLink
          to="/"
          class="block w-full py-2 px-4 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium text-center transition-colors"
        >
          Back to Lobby
        </NuxtLink>
      </div>
    </div>

    <!-- Game Screen -->
    <div v-else class="flex flex-col lg:flex-row gap-6 items-start">
      <!-- Left Panel -->
      <div class="w-full lg:w-64 space-y-4 order-2 lg:order-1">
        <PlayerCamera :videoRTC="videoRTC" />
        <ChessTimer />
        <div class="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p class="text-gray-400 text-sm">Playing as</p>
          <p class="text-white font-bold text-lg">{{ myRole === 'white' ? '♔ White' : '♚ Black' }}</p>
          <div class="mt-2 flex items-center gap-2">
            <div class="w-2 h-2 rounded-full" :class="peerReady ? 'bg-green-500' : 'bg-red-500'"></div>
            <span class="text-xs text-gray-400">{{ peerReady ? 'Opponent connected' : 'Opponent disconnected' }}</span>
          </div>
        </div>
        <button
          v-if="chessStore.gameStatus === 'playing'"
          @click="resignGame"
          class="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
        >
          Resign
        </button>
        <NuxtLink
          v-if="chessStore.gameStatus !== 'playing'"
          to="/"
          class="block w-full py-2 px-4 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium text-center transition-colors"
        >
          Back to Lobby
        </NuxtLink>
      </div>

      <!-- Center: Chess Board -->
      <div class="order-1 lg:order-2">
        <h1 class="text-2xl font-bold text-white text-center mb-4">
          <span v-if="chessStore.gameStatus === 'playing'">
            {{ isMyTurn ? "Your turn" : "Opponent's turn" }}
          </span>
          <span v-else-if="chessStore.gameStatus === 'checkmate'">
            {{ chessStore.winner === myColorCode ? 'You win!' : 'You lose!' }} - Checkmate
          </span>
          <span v-else-if="chessStore.gameStatus === 'resigned'">
            {{ chessStore.winner === myColorCode ? 'You win!' : 'You lose!' }} - Resignation
          </span>
          <span v-else>Game Over</span>
        </h1>
        <ClientOnly>
          <div class="rounded-lg overflow-hidden shadow-2xl border-4 border-gray-700">
            <ChessBoard :disabled="!isMyTurn" />
          </div>
        </ClientOnly>
      </div>

      <!-- Right Panel -->
      <div class="w-full lg:w-64 space-y-4 order-3">
        <CapturedPieces />
        <MoveHistory />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'
import { useSignaling } from '~/composables/useSignaling'
import { useWebRTC } from '~/composables/useWebRTC'
import { useVideoRTC } from '~/composables/useVideoRTC'
import { Chess } from 'chess.js'

const chessStore = useChessStore()
const signaling = useSignaling()
const webrtc = useWebRTC(signaling)
const videoRTC = useVideoRTC(signaling)

const searching = ref(false)
const matched = ref(false)
const gameStarted = ref(false)
const reconnecting = ref(false)
const myRole = ref<'white' | 'black'>('white')
const selectedTime = ref(600)
const statusMessage = ref('Ready to play')
const onlineCount = ref(0)
const searchingCount = ref(0)
const peerReady = computed(() => webrtc.peerConnected.value)

const myColorCode = computed(() => myRole.value === 'white' ? 'w' : 'b')
const isMyTurn = computed(() => chessStore.currentTurn === myColorCode.value && chessStore.gameStatus === 'playing')

const timeControls = [
  { label: '1 min', value: 60 },
  { label: '3 min', value: 180 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
  { label: '15 min', value: 900 },
  { label: '30 min', value: 1800 }
]

function saveSession(roomId: string, role: string) {
  sessionStorage.setItem('chess-room', JSON.stringify({ roomId, role }))
}

function getSession(): { roomId: string; role: 'white' | 'black' } | null {
  const raw = sessionStorage.getItem('chess-room')
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function clearSession() {
  sessionStorage.removeItem('chess-room')
}

onMounted(() => {
  signaling.connect()

  signaling.on('online-count', (data) => {
    onlineCount.value = data.count
    searchingCount.value = data.searching
  })

  signaling.on('waiting', () => {
    searching.value = true
  })

  signaling.on('matched', (data) => {
    searching.value = false
    matched.value = true
    myRole.value = data.role
    statusMessage.value = `Matched! You play as ${data.role}`

    // Save session for reconnection
    saveSession(data.roomId, data.role)

    // Both sides init the relay connection
    webrtc.createOffer()
  })

  signaling.on('peer-ready', () => {
    if (matched.value && !gameStarted.value && myRole.value === 'white') {
      setTimeout(() => {
        webrtc.sendData({ type: 'game-start', timeControl: selectedTime.value })
        startGame(selectedTime.value)
      }, 200)
    }
  })

  // Reconnection handlers
  signaling.on('reconnected', (data) => {
    reconnecting.value = false
    matched.value = true
    myRole.value = data.role
    gameStarted.value = true
    statusMessage.value = 'Reconnected!'

    // Rebuild game state from server moves
    chessStore.initGame(600)
    if (data.moves && data.moves.length > 0) {
      for (const move of data.moves) {
        chessStore.executeMove(move.from, move.to)
      }
    }
    if (myRole.value === 'black') {
      chessStore.boardFlipped = true
    }

    // Re-init relay
    webrtc.createOffer()
  })

  signaling.on('reconnect-failed', () => {
    reconnecting.value = false
    clearSession()
    statusMessage.value = 'Could not reconnect. Start a new game.'
  })

  signaling.on('opponent-reconnected', () => {
    statusMessage.value = 'Opponent reconnected!'
  })

  signaling.on('opponent-disconnected', () => {
    statusMessage.value = 'Opponent disconnected (waiting for reconnection...)'
  })

  signaling.on('opponent-abandoned', () => {
    statusMessage.value = 'Opponent left the game'
    if (chessStore.gameStatus === 'playing') {
      chessStore.gameStatus = 'resigned'
      chessStore.winner = myColorCode.value
      chessStore.stopTimer()
    }
    clearSession()
  })

  signaling.on('offer', (data) => {
    webrtc.handleOffer(data.sdp)
  })

  signaling.on('answer', (data) => {
    webrtc.handleAnswer(data.sdp)
  })

  signaling.on('ice-candidate', (data) => {
    webrtc.handleIceCandidate(data.candidate)
  })

  // Video WebRTC signaling
  signaling.on('video-offer', (data) => {
    videoRTC.handleVideoOffer(data.sdp)
  })

  signaling.on('video-answer', (data) => {
    videoRTC.handleVideoAnswer(data.sdp)
  })

  signaling.on('video-ice-candidate', (data) => {
    videoRTC.handleVideoIceCandidate(data.candidate)
  })

  // Listen for relayed game messages
  webrtc.onMessage((data) => {
    if (data.type === 'game-start') {
      startGame(data.timeControl)
    } else if (data.type === 'move') {
      chessStore.executeMove(data.from, data.to, data.promotion)
    } else if (data.type === 'resign') {
      chessStore.gameStatus = 'resigned'
      chessStore.winner = myColorCode.value
      chessStore.stopTimer()
      clearSession()
    }
  })

  // Attempt reconnection if session exists
  const session = getSession()
  if (session) {
    reconnecting.value = true
    statusMessage.value = 'Reconnecting to game...'
    // Wait for WebSocket to be connected before sending reconnect
    const checkConnected = setInterval(() => {
      if (signaling.connected.value) {
        clearInterval(checkConnected)
        signaling.send({ type: 'reconnect', roomId: session.roomId, role: session.role })
      }
    }, 100)
    // Timeout after 5 seconds
    setTimeout(() => {
      clearInterval(checkConnected)
      if (reconnecting.value) {
        reconnecting.value = false
        clearSession()
        statusMessage.value = 'Reconnection timed out. Start a new game.'
      }
    }, 5000)
  }
})

onUnmounted(() => {
  webrtc.close()
  videoRTC.close()
  signaling.disconnect()
  chessStore.stopTimer()
})

function findMatch() {
  searching.value = true
  statusMessage.value = 'Searching for opponent...'
  signaling.send({ type: 'find-match' })
}

function cancelSearch() {
  searching.value = false
  statusMessage.value = 'Ready to play'
  signaling.send({ type: 'cancel-match' })
}

function startGame(timeControl: number) {
  gameStarted.value = true
  chessStore.initGame(timeControl)
  if (myRole.value === 'black') {
    chessStore.boardFlipped = true
  }
  if (myRole.value === 'white') {
    videoRTC.initiateConnection()
  }
}

function resignGame() {
  if (confirm('Are you sure you want to resign?')) {
    webrtc.sendData({ type: 'resign' })
    chessStore.gameStatus = 'resigned'
    chessStore.winner = myColorCode.value === 'w' ? 'b' : 'w'
    chessStore.stopTimer()
    clearSession()
  }
}

// Watch for local moves to send to opponent
watch(() => chessStore.moveHistory.length, (newLen, oldLen) => {
  if (newLen > oldLen && gameStarted.value) {
    const lastMove = chessStore.moveHistory[newLen - 1]
    if (lastMove.color === myColorCode.value) {
      webrtc.sendData({
        type: 'move',
        from: lastMove.from,
        to: lastMove.to,
        san: lastMove.san,
        color: lastMove.color
      })
    }
  }
})
</script>
