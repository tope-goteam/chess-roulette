<template>
  <div class="space-y-2">
    <!-- Remote Video (Opponent) -->
    <div class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <div class="flex items-center justify-between px-3 py-2 bg-gray-900">
        <span class="text-xs text-gray-400 font-medium">Opponent</span>
        <div class="flex items-center gap-1">
          <div class="w-2 h-2 rounded-full" :class="videoRTC.videoConnected.value ? 'bg-green-500' : 'bg-gray-500'"></div>
          <span class="text-xs text-gray-500">{{ videoRTC.videoConnected.value ? 'Live' : 'Off' }}</span>
        </div>
      </div>
      <div class="relative aspect-video bg-black">
        <video
          v-show="videoRTC.remoteStream.value"
          ref="remoteVideoEl"
          autoplay
          playsinline
          class="w-full h-full object-cover"
        ></video>
        <div v-if="!videoRTC.remoteStream.value" class="absolute inset-0 flex items-center justify-center">
          <div class="text-center">
            <div class="text-2xl mb-1">👤</div>
            <p class="text-gray-500 text-xs">Opponent camera off</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Local Video (You) -->
    <div class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <div class="flex items-center justify-between px-3 py-2 bg-gray-900">
        <span class="text-xs text-gray-400 font-medium">You</span>
        <button
          @click="toggleCamera"
          class="text-xs px-2 py-1 rounded transition-colors"
          :class="cameraOn ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-green-600 hover:bg-green-700 text-white'"
        >
          {{ cameraOn ? 'Turn Off' : 'Turn On' }}
        </button>
      </div>
      <div class="relative aspect-video bg-black">
        <video
          v-show="cameraOn"
          ref="localVideoEl"
          autoplay
          playsinline
          muted
          class="w-full h-full object-cover mirror"
        ></video>
        <div v-if="!cameraOn" class="absolute inset-0 flex items-center justify-center">
          <div class="text-center">
            <div class="text-2xl mb-1">📷</div>
            <p class="text-gray-500 text-xs">Camera off</p>
          </div>
        </div>
        <div v-if="cameraError" class="absolute inset-0 flex items-center justify-center bg-black/80">
          <p class="text-red-400 text-xs text-center px-2">{{ cameraError }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { useVideoRTC as UseVideoRTC } from '~/composables/useVideoRTC'

const props = defineProps<{
  videoRTC: ReturnType<typeof UseVideoRTC>
}>()

const localVideoEl = ref<HTMLVideoElement | null>(null)
const remoteVideoEl = ref<HTMLVideoElement | null>(null)
const cameraOn = ref(false)
const cameraError = ref<string | null>(null)

async function toggleCamera() {
  if (cameraOn.value) {
    props.videoRTC.stopLocalCamera()
    cameraOn.value = false
    if (localVideoEl.value) {
      localVideoEl.value.srcObject = null
    }
  } else {
    cameraError.value = null
    const success = await props.videoRTC.startLocalCamera()
    if (success) {
      cameraOn.value = true
      nextTick(() => {
        if (localVideoEl.value && props.videoRTC.localStream.value) {
          localVideoEl.value.srcObject = props.videoRTC.localStream.value
        }
      })
    } else {
      cameraError.value = 'Could not access camera'
    }
  }
}

// Watch remote stream to attach to video element
watch(() => props.videoRTC.remoteStream.value, (stream) => {
  if (remoteVideoEl.value) {
    remoteVideoEl.value.srcObject = stream
  }
})

onUnmounted(() => {
  props.videoRTC.stopLocalCamera()
})
</script>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>
