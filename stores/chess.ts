import { defineStore } from 'pinia'
import { Chess } from 'chess.js'

let gameInstance: Chess | null = null

export const useChessStore = defineStore('chess', {
  state: () => ({
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    gameReady: false,
    selectedSquare: null as string | null,
    validMoves: [] as string[],
    moveHistory: [] as Array<{ from: string; to: string; san: string; color: string }>,
    whiteTime: 600,
    blackTime: 600,
    timerRunning: false,
    timerInterval: null as ReturnType<typeof setInterval> | null,
    gameStatus: 'waiting' as 'waiting' | 'playing' | 'checkmate' | 'stalemate' | 'draw' | 'resigned',
    winner: null as 'w' | 'b' | null,
    boardFlipped: false,
    promotionPending: null as { from: string; to: string } | null
  }),

  getters: {
    board(): Array<Array<{ type: string; color: string } | null>> {
      if (!gameInstance) return []
      // Access fen to create reactive dependency
      // eslint-disable-next-line no-unused-expressions
      this.fen
      return gameInstance.board()
    },
    currentTurn(): 'w' | 'b' {
      if (!gameInstance) return 'w'
      this.fen
      return gameInstance.turn()
    },
    isCheck(): boolean {
      if (!gameInstance) return false
      this.fen
      return gameInstance.isCheck()
    },
    isCheckmate(): boolean {
      if (!gameInstance) return false
      this.fen
      return gameInstance.isCheckmate()
    },
    isStalemate(): boolean {
      if (!gameInstance) return false
      this.fen
      return gameInstance.isStalemate()
    },
    isDraw(): boolean {
      if (!gameInstance) return false
      this.fen
      return gameInstance.isDraw()
    },
    isGameOver(): boolean {
      if (!gameInstance) return false
      this.fen
      return gameInstance.isGameOver()
    },
    formattedWhiteTime(): string {
      return formatTime(this.whiteTime)
    },
    formattedBlackTime(): string {
      return formatTime(this.blackTime)
    },
    kingInCheckSquare(): string | null {
      if (!gameInstance) return null
      this.fen
      if (!gameInstance.isCheck()) return null
      const turn = gameInstance.turn()
      const board = gameInstance.board()
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c]
          if (piece && piece.type === 'k' && piece.color === turn) {
            const file = String.fromCharCode(97 + c)
            const rank = (8 - r).toString()
            return file + rank
          }
        }
      }
      return null
    }
  },

  actions: {
    initGame(timeInSeconds = 600) {
      gameInstance = new Chess()
      this.fen = gameInstance.fen()
      this.gameReady = true
      this.selectedSquare = null
      this.validMoves = []
      this.moveHistory = []
      this.whiteTime = timeInSeconds
      this.blackTime = timeInSeconds
      this.gameStatus = 'playing'
      this.winner = null
      this.promotionPending = null
      this.startTimer()
    },

    selectSquare(square: string) {
      if (!gameInstance || this.isGameOver || this.gameStatus !== 'playing') return

      if (this.selectedSquare) {
        const moveResult = this.tryMove(this.selectedSquare, square)
        if (!moveResult) {
          const piece = gameInstance.get(square as any)
          if (piece && piece.color === this.currentTurn) {
            this.selectedSquare = square
            this.validMoves = this.getValidMovesForSquare(square)
          } else {
            this.selectedSquare = null
            this.validMoves = []
          }
        }
      } else {
        const piece = gameInstance.get(square as any)
        if (piece && piece.color === this.currentTurn) {
          this.selectedSquare = square
          this.validMoves = this.getValidMovesForSquare(square)
        }
      }
    },

    tryMove(from: string, to: string): boolean {
      if (!gameInstance) return false

      // Check if this is a pawn promotion
      const piece = gameInstance.get(from as any)
      if (piece && piece.type === 'p') {
        const targetRank = to[1]
        if ((piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1')) {
          const testMoves = gameInstance.moves({ square: from as any, verbose: true })
          const isValid = testMoves.some(m => m.to === to)
          if (isValid) {
            this.promotionPending = { from, to }
            return true
          }
          return false
        }
      }

      return this.executeMove(from, to)
    },

    executeMove(from: string, to: string, promotion?: string): boolean {
      if (!gameInstance) return false

      try {
        const move = gameInstance.move({
          from: from as any,
          to: to as any,
          promotion: promotion || undefined
        })

        if (move) {
          this.fen = gameInstance.fen()
          this.moveHistory.push({
            from: move.from,
            to: move.to,
            san: move.san,
            color: move.color
          })
          this.selectedSquare = null
          this.validMoves = []
          this.promotionPending = null

          this.checkGameEnd()
          return true
        }
      } catch {
        // Invalid move
      }

      return false
    },

    promoteTopiece(piece: string) {
      if (!this.promotionPending) return
      const { from, to } = this.promotionPending
      this.executeMove(from, to, piece)
    },

    cancelPromotion() {
      this.promotionPending = null
      this.selectedSquare = null
      this.validMoves = []
    },

    getValidMovesForSquare(square: string): string[] {
      if (!gameInstance) return []
      const moves = gameInstance.moves({ square: square as any, verbose: true })
      return moves.map(m => m.to)
    },

    checkGameEnd() {
      if (!gameInstance) return

      if (gameInstance.isCheckmate()) {
        this.gameStatus = 'checkmate'
        this.winner = gameInstance.turn() === 'w' ? 'b' : 'w'
        this.stopTimer()
      } else if (gameInstance.isStalemate()) {
        this.gameStatus = 'stalemate'
        this.stopTimer()
      } else if (gameInstance.isDraw()) {
        this.gameStatus = 'draw'
        this.stopTimer()
      }
    },

    resign() {
      if (this.gameStatus !== 'playing') return
      this.gameStatus = 'resigned'
      this.winner = this.currentTurn === 'w' ? 'b' : 'w'
      this.stopTimer()
    },

    startTimer() {
      this.stopTimer()
      this.timerRunning = true
      this.timerInterval = setInterval(() => {
        if (!gameInstance) return
        if (gameInstance.turn() === 'w') {
          this.whiteTime--
          if (this.whiteTime <= 0) {
            this.whiteTime = 0
            this.gameStatus = 'checkmate'
            this.winner = 'b'
            this.stopTimer()
          }
        } else {
          this.blackTime--
          if (this.blackTime <= 0) {
            this.blackTime = 0
            this.gameStatus = 'checkmate'
            this.winner = 'w'
            this.stopTimer()
          }
        }
      }, 1000)
    },

    stopTimer() {
      this.timerRunning = false
      if (this.timerInterval) {
        clearInterval(this.timerInterval)
        this.timerInterval = null
      }
    },

    flipBoard() {
      this.boardFlipped = !this.boardFlipped
    },

    undoMove() {
      if (!gameInstance || this.moveHistory.length === 0) return
      gameInstance.undo()
      this.fen = gameInstance.fen()
      this.moveHistory.pop()
      this.selectedSquare = null
      this.validMoves = []
    }
  }
})

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
