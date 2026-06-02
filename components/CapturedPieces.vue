<template>
  <div class="bg-gray-800 rounded-lg p-4 text-white">
    <h3 class="text-lg font-bold mb-3">Captured Pieces</h3>
    <div class="space-y-3">
      <div>
        <div class="text-xs text-gray-400 mb-1">Captured by White:</div>
        <div class="flex flex-wrap gap-1 text-2xl min-h-[2rem]">
          <span v-for="(piece, i) in capturedByWhite" :key="i">{{ piece }}</span>
        </div>
      </div>
      <div>
        <div class="text-xs text-gray-400 mb-1">Captured by Black:</div>
        <div class="flex flex-wrap gap-1 text-2xl min-h-[2rem]">
          <span v-for="(piece, i) in capturedByBlack" :key="i">{{ piece }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const chessStore = useChessStore()

const pieceUnicode: Record<string, Record<string, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
}

const initialPieces: Record<string, number> = {
  p: 8, r: 2, n: 2, b: 2, q: 1, k: 1
}

const capturedByWhite = computed(() => {
  if (!chessStore.game) return []
  const board = chessStore.board
  const remaining: Record<string, number> = { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 }

  for (const row of board) {
    for (const piece of row) {
      if (piece && piece.color === 'b') {
        remaining[piece.type]++
      }
    }
  }

  const captured: string[] = []
  for (const [type, count] of Object.entries(initialPieces)) {
    const diff = count - (remaining[type] || 0)
    for (let i = 0; i < diff; i++) {
      captured.push(pieceUnicode.b[type])
    }
  }
  return captured
})

const capturedByBlack = computed(() => {
  if (!chessStore.game) return []
  const board = chessStore.board
  const remaining: Record<string, number> = { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 }

  for (const row of board) {
    for (const piece of row) {
      if (piece && piece.color === 'w') {
        remaining[piece.type]++
      }
    }
  }

  const captured: string[] = []
  for (const [type, count] of Object.entries(initialPieces)) {
    const diff = count - (remaining[type] || 0)
    for (let i = 0; i < diff; i++) {
      captured.push(pieceUnicode.w[type])
    }
  }
  return captured
})
</script>
