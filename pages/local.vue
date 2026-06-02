<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
    <div class="flex flex-col lg:flex-row gap-6 items-start">
      <!-- Left Panel: Timer + Controls -->
      <div class="w-full lg:w-64 space-y-4 order-2 lg:order-1">
        <ChessTimer />
        <GameControls />
        <NuxtLink
          to="/"
          class="block w-full py-2 px-4 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium text-center transition-colors"
        >
          Back to Lobby
        </NuxtLink>
      </div>

      <!-- Center: Chess Board -->
      <div class="order-1 lg:order-2">
        <h1 class="text-3xl font-bold text-white text-center mb-4">Local Game</h1>
        <ClientOnly>
          <div class="rounded-lg overflow-hidden shadow-2xl border-4 border-gray-700">
            <ChessBoard />
          </div>
        </ClientOnly>
      </div>

      <!-- Right Panel: Move History + Captured -->
      <div class="w-full lg:w-64 space-y-4 order-3">
        <CapturedPieces />
        <MoveHistory />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const chessStore = useChessStore()

onMounted(() => {
  if (!chessStore.gameReady) {
    chessStore.initGame(600)
  }
})
</script>
