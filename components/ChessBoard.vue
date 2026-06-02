<template>
  <div class="chess-board select-none" v-if="displayBoard.length > 0">
    <div
      v-for="(row, rowIndex) in displayBoard"
      :key="rowIndex"
      class="flex"
    >
      <div
        v-for="(square, colIndex) in row"
        :key="colIndex"
        class="w-16 h-16 flex items-center justify-center relative cursor-pointer text-4xl"
        :class="getSquareClasses(rowIndex, colIndex)"
        @click="handleSquareClick(rowIndex, colIndex)"
      >
        <!-- Rank labels -->
        <span
          v-if="colIndex === 0"
          class="absolute top-0.5 left-0.5 text-xs font-bold"
          :class="(rowIndex + colIndex) % 2 === 0 ? 'text-green-900' : 'text-amber-100'"
        >
          {{ getRankLabel(rowIndex) }}
        </span>
        <!-- File labels -->
        <span
          v-if="rowIndex === 7"
          class="absolute bottom-0.5 right-1 text-xs font-bold"
          :class="(rowIndex + colIndex) % 2 === 0 ? 'text-green-900' : 'text-amber-100'"
        >
          {{ getFileLabel(colIndex) }}
        </span>
        <!-- Valid move indicator -->
        <div
          v-if="isValidMoveSquare(rowIndex, colIndex) && !square"
          class="w-4 h-4 rounded-full bg-black/20"
        ></div>
        <!-- Valid capture indicator -->
        <div
          v-if="isValidMoveSquare(rowIndex, colIndex) && square"
          class="absolute inset-0 border-4 border-black/30 rounded-full"
        ></div>
        <!-- Chess piece -->
        <span v-if="square" :class="square.color === 'w' ? 'piece-white' : 'piece-black'">
          {{ getPieceUnicode(square) }}
        </span>
      </div>
    </div>

    <!-- Promotion Modal -->
    <div
      v-if="chessStore.promotionPending"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    >
      <div class="bg-white rounded-lg p-6 shadow-xl">
        <h3 class="text-lg font-bold mb-4 text-center">Choose Promotion</h3>
        <div class="flex gap-4">
          <button
            v-for="piece in promotionPieces"
            :key="piece.value"
            class="w-16 h-16 text-4xl flex items-center justify-center border-2 border-gray-300 rounded-lg hover:bg-blue-100 hover:border-blue-500 transition-colors"
            @click="chessStore.promoteTopiece(piece.value)"
          >
            {{ piece.unicode }}
          </button>
        </div>
        <button
          class="mt-4 w-full text-center text-sm text-gray-500 hover:text-gray-700"
          @click="chessStore.cancelPromotion()"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChessStore } from '~/stores/chess'

const props = defineProps<{
  disabled?: boolean
}>()

const chessStore = useChessStore()

const pieceUnicode: Record<string, Record<string, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
}

const promotionPieces = computed(() => {
  const color = chessStore.currentTurn
  return [
    { value: 'q', unicode: pieceUnicode[color].q },
    { value: 'r', unicode: pieceUnicode[color].r },
    { value: 'b', unicode: pieceUnicode[color].b },
    { value: 'n', unicode: pieceUnicode[color].n }
  ]
})

const displayBoard = computed(() => {
  const board = chessStore.board
  if (!board || board.length === 0) return []
  return chessStore.boardFlipped ? [...board].reverse().map(row => [...row].reverse()) : board
})

function getSquareClasses(row: number, col: number): string {
  const classes: string[] = []
  const isLight = (row + col) % 2 === 0

  classes.push(isLight ? 'bg-board-light' : 'bg-board-dark')

  const square = getSquareNotation(row, col)

  if (chessStore.selectedSquare === square) {
    classes.push('ring-4 ring-inset ring-yellow-400')
  }

  if (chessStore.kingInCheckSquare === square) {
    classes.push('ring-4 ring-inset ring-red-500 bg-red-400/60')
  }

  if (chessStore.moveHistory.length > 0) {
    const lastMove = chessStore.moveHistory[chessStore.moveHistory.length - 1]
    if (lastMove.from === square || lastMove.to === square) {
      classes.push('bg-yellow-300/50')
    }
  }

  return classes.join(' ')
}

function getSquareNotation(displayRow: number, displayCol: number): string {
  let row = displayRow
  let col = displayCol
  if (chessStore.boardFlipped) {
    row = 7 - displayRow
    col = 7 - displayCol
  }
  const file = String.fromCharCode(97 + col)
  const rank = (8 - row).toString()
  return file + rank
}

function getRankLabel(displayRow: number): string {
  if (chessStore.boardFlipped) {
    return (displayRow + 1).toString()
  }
  return (8 - displayRow).toString()
}

function getFileLabel(displayCol: number): string {
  if (chessStore.boardFlipped) {
    return String.fromCharCode(104 - displayCol)
  }
  return String.fromCharCode(97 + displayCol)
}

function isValidMoveSquare(row: number, col: number): boolean {
  const square = getSquareNotation(row, col)
  return chessStore.validMoves.includes(square)
}

function getPieceUnicode(piece: any): string {
  if (!piece) return ''
  return pieceUnicode[piece.color]?.[piece.type] || ''
}

function handleSquareClick(row: number, col: number) {
  if (props.disabled) return
  const square = getSquareNotation(row, col)
  chessStore.selectSquare(square)
}
</script>

<style scoped>
.piece-white {
  color: #fff;
  -webkit-text-stroke: 1.5px #000;
  paint-order: stroke fill;
  font-size: 2.5rem;
}
.piece-black {
  color: #000;
  -webkit-text-stroke: 1.5px #000;
  paint-order: stroke fill;
  font-size: 2.5rem;
}
</style>
