<template>
  <div class="space-y-3">
    <!-- Game Status Banner -->
    <div
      v-if="chessStore.gameStatus !== 'waiting' && chessStore.gameStatus !== 'playing'"
      class="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg p-4 text-center"
    >
      <div class="text-lg font-bold">{{ statusMessage }}</div>
      <div v-if="chessStore.winner" class="text-sm opacity-80 mt-1">
        {{ chessStore.winner === 'w' ? 'White' : 'Black' }} wins!
      </div>
    </div>

    <!-- Turn Indicator -->
    <div
      v-if="chessStore.gameStatus === 'playing'"
      class="text-center py-2 px-4 rounded-lg font-semibold"
      :class="chessStore.currentTurn === 'w' ? 'bg-white text-gray-900 border border-gray-300' : 'bg-gray-900 text-white'"
    >
      {{ chessStore.currentTurn === 'w' ? 'White' : 'Black' }}'s turn
      <span v-if="chessStore.isCheck" class="text-red-500 ml-2 animate-pulse">CHECK!</span>
    </div>

    <!-- Time Controls -->
    <div v-if="chessStore.gameStatus === 'waiting'" class="space-y-2">
      <h3 class="font-semibold text-gray-700">Time Control</h3>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="tc in timeControls"
          :key="tc.value"
          class="py-2 px-3 rounded-lg text-sm font-medium transition-colors"
          :class="selectedTime === tc.value ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'"
          @click="selectedTime = tc.value"
        >
          {{ tc.label }}
        </button>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="space-y-2">
      <button
        v-if="chessStore.gameStatus === 'waiting' || chessStore.isGameOver || chessStore.gameStatus === 'resigned'"
        class="w-full py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold transition-colors"
        @click="startNewGame"
      >
        {{ chessStore.gameStatus === 'waiting' ? 'Start Game' : 'New Game' }}
      </button>

      <button
        v-if="chessStore.gameStatus === 'playing'"
        class="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
        @click="confirmResign"
      >
        Resign
      </button>

      <button
        v-if="chessStore.gameStatus === 'playing' && chessStore.moveHistory.length > 0"
        class="w-full py-2 px-4 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-medium transition-colors"
        @click="chessStore.undoMove()"
      >
        Undo Move
      </button>

      <button
        class="w-full py-2 px-4 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
        @click="chessStore.flipBoard()"
      >
        Flip Board
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const chessStore = useChessStore()
const selectedTime = ref(600)

const timeControls = [
  { label: '1 min', value: 60 },
  { label: '3 min', value: 180 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
  { label: '15 min', value: 900 },
  { label: '30 min', value: 1800 }
]

const statusMessage = computed(() => {
  switch (chessStore.gameStatus) {
    case 'checkmate': return 'Checkmate!'
    case 'stalemate': return 'Stalemate!'
    case 'draw': return 'Draw!'
    case 'resigned': return 'Resigned!'
    default: return ''
  }
})

function startNewGame() {
  chessStore.initGame(selectedTime.value)
}

function confirmResign() {
  if (confirm('Are you sure you want to resign?')) {
    chessStore.resign()
  }
}
</script>
