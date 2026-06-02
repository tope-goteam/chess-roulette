export function useWebRTC(signaling: ReturnType<typeof import('./useSignaling').useSignaling>) {
  const peerConnected = ref(false)
  const onMessageHandlers: Array<(data: any) => void> = []

  // Instead of WebRTC DataChannel, relay messages through the signaling server.
  // This is more reliable through ngrok/tunnels where STUN/TURN may fail.

  function init() {
    // Listen for relayed game messages from the signaling server
    signaling.on('game-message', (data) => {
      onMessageHandlers.forEach(h => h(data.payload))
    })
    peerConnected.value = true
  }

  async function createOffer() {
    // No WebRTC needed - just signal ready
    signaling.send({ type: 'peer-ready' })
    init()
  }

  async function handleOffer(_sdp: string) {
    // No WebRTC needed - just signal ready
    signaling.send({ type: 'peer-ready' })
    init()
  }

  async function handleAnswer(_sdp: string) {
    // no-op
  }

  async function handleIceCandidate(_candidate: RTCIceCandidateInit) {
    // no-op
  }

  function sendData(data: object) {
    // Relay through signaling server
    signaling.send({ type: 'game-message', payload: data })
  }

  function onMessage(handler: (data: any) => void) {
    onMessageHandlers.push(handler)
  }

  function close() {
    peerConnected.value = false
    onMessageHandlers.length = 0
  }

  return {
    peerConnection: ref(null),
    dataChannel: ref(null),
    peerConnected,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    sendData,
    onMessage,
    close
  }
}
