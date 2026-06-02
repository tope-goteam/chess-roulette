<template>
  <div class="flex flex-col items-center gap-2">
    <!-- Black timer -->
    <div
      class="w-full rounded-lg p-3 text-center font-mono text-2xl font-bold transition-colors"
      :class="blackTimerClasses"
    >
      <div class="text-xs uppercase tracking-wide mb-1 opacity-70">Black</div>
      {{ chessStore.formattedBlackTime }}
    </div>

    <!-- White timer -->
    <div
      class="w-full rounded-lg p-3 text-center font-mono text-2xl font-bold transition-colors"
      :class="whiteTimerClasses"
    >
      <div class="text-xs uppercase tracking-wide mb-1 opacity-70">White</div>
      {{ chessStore.formattedWhiteTime }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const chessStore = useChessStore()

const whiteTimerClasses = computed(() => {
  const isActive = chessStore.currentTurn === 'w' && chessStore.gameStatus === 'playing'
  const isLow = chessStore.whiteTime < 60
  if (isActive && isLow) return 'bg-red-600 text-white animate-pulse'
  if (isActive) return 'bg-white text-gray-900 ring-2 ring-blue-500'
  return 'bg-gray-200 text-gray-600'
})

const blackTimerClasses = computed(() => {
  const isActive = chessStore.currentTurn === 'b' && chessStore.gameStatus === 'playing'
  const isLow = chessStore.blackTime < 60
  if (isActive && isLow) return 'bg-red-600 text-white animate-pulse'
  if (isActive) return 'bg-gray-900 text-white ring-2 ring-blue-500'
  return 'bg-gray-700 text-gray-300'
})
</script>
