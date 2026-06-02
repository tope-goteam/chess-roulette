// Placeholder - game state is managed via WebRTC peer-to-peer
export default defineEventHandler(() => {
  return { status: 'ok', message: 'Chess game server is running. Use WebSocket at /_ws for matchmaking.' }
})
