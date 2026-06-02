<template>
  <div class="bg-gray-800 rounded-lg p-4 text-white">
    <h3 class="text-lg font-bold mb-3">Move History</h3>
    <div class="max-h-96 overflow-y-auto space-y-1" ref="historyContainer">
      <div
        v-for="(movePair, index) in movePairs"
        :key="index"
        class="flex items-center text-sm"
      >
        <span class="w-8 text-gray-400 font-mono">{{ index + 1 }}.</span>
        <span class="w-16 px-1 py-0.5 rounded hover:bg-gray-700 cursor-default font-mono">
          {{ movePair.white }}
        </span>
        <span
          v-if="movePair.black"
          class="w-16 px-1 py-0.5 rounded hover:bg-gray-700 cursor-default font-mono"
        >
          {{ movePair.black }}
        </span>
      </div>
      <div v-if="chessStore.moveHistory.length === 0" class="text-gray-500 text-sm italic">
        No moves yet
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const chessStore = useChessStore()
const historyContainer = ref<HTMLElement | null>(null)

const movePairs = computed(() => {
  const pairs: Array<{ white: string; black?: string }> = []
  const moves = chessStore.moveHistory

  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      white: moves[i].san,
      black: moves[i + 1]?.san
    })
  }
  return pairs
})

watch(() => chessStore.moveHistory.length, () => {
  nextTick(() => {
    if (historyContainer.value) {
      historyContainer.value.scrollTop = historyContainer.value.scrollHeight
    }
  })
})
</script>
