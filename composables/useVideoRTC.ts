export function useVideoRTC(signaling: ReturnType<typeof import('./useSignaling').useSignaling>) {
  const localStream = ref<MediaStream | null>(null)
  const remoteStream = ref<MediaStream | null>(null)
  const peerConnection = ref<RTCPeerConnection | null>(null)
  const videoConnected = ref(false)
  const isInitiator = ref(false)

  const rtcConfig: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  }

  function createPeerConnection() {
    if (peerConnection.value) {
      peerConnection.value.close()
    }

    const pc = new RTCPeerConnection(rtcConfig)

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        signaling.send({
          type: 'video-ice-candidate',
          candidate: event.candidate.toJSON()
        })
      }
    }

    pc.ontrack = (event) => {
      remoteStream.value = event.streams[0]
      videoConnected.value = true
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        videoConnected.value = false
        remoteStream.value = null
      }
    }

    // Add local tracks if available
    if (localStream.value) {
      localStream.value.getTracks().forEach(track => {
        pc.addTrack(track, localStream.value!)
      })
    }

    peerConnection.value = pc
    return pc
  }

  async function startLocalCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false
      })
      localStream.value = stream

      // If peer connection already exists, add tracks
      if (peerConnection.value) {
        stream.getTracks().forEach(track => {
          peerConnection.value!.addTrack(track, stream)
        })
        // Renegotiate if we're the initiator
        if (isInitiator.value) {
          await createAndSendOffer()
        }
      }

      return true
    } catch {
      return false
    }
  }

  function stopLocalCamera() {
    if (localStream.value) {
      localStream.value.getTracks().forEach(track => track.stop())
      localStream.value = null
    }
  }

  async function createAndSendOffer() {
    if (!peerConnection.value) return
    const offer = await peerConnection.value.createOffer()
    await peerConnection.value.setLocalDescription(offer)
    signaling.send({
      type: 'video-offer',
      sdp: offer.sdp
    })
  }

  async function initiateConnection() {
    isInitiator.value = true
    createPeerConnection()
    await createAndSendOffer()
  }

  async function handleVideoOffer(sdp: string) {
    isInitiator.value = false
    const pc = createPeerConnection()
    await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp }))
    const answer = await pc.createAnswer()
    await pc.setLocalDescription(answer)
    signaling.send({
      type: 'video-answer',
      sdp: answer.sdp
    })
  }

  async function handleVideoAnswer(sdp: string) {
    if (!peerConnection.value) return
    await peerConnection.value.setRemoteDescription(
      new RTCSessionDescription({ type: 'answer', sdp })
    )
  }

  async function handleVideoIceCandidate(candidate: RTCIceCandidateInit) {
    if (!peerConnection.value) return
    try {
      await peerConnection.value.addIceCandidate(new RTCIceCandidate(candidate))
    } catch {
      // ignore candidate errors
    }
  }

  function close() {
    stopLocalCamera()
    if (peerConnection.value) {
      peerConnection.value.close()
      peerConnection.value = null
    }
    remoteStream.value = null
    videoConnected.value = false
  }

  return {
    localStream,
    remoteStream,
    videoConnected,
    startLocalCamera,
    stopLocalCamera,
    initiateConnection,
    handleVideoOffer,
    handleVideoAnswer,
    handleVideoIceCandidate,
    close
  }
}
