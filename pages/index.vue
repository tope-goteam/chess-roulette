<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
    <div class="max-w-md w-full space-y-6">
      <div class="text-center">
        <h1 class="text-5xl font-bold text-white mb-2">♚ Chess</h1>
        <p class="text-gray-400">Choose your game mode</p>
      </div>

      <!-- Play Online -->
      <div class="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 class="text-xl font-bold text-white mb-2">Play Online</h2>
        <p class="text-gray-400 text-sm mb-4">Find an opponent and play via WebRTC peer-to-peer</p>
        <NuxtLink
          to="/online"
          class="block w-full py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-center transition-colors"
        >
          Find Match
        </NuxtLink>
      </div>

      <!-- Play Local -->
      <div class="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 class="text-xl font-bold text-white mb-2">Local 2-Player</h2>
        <p class="text-gray-400 text-sm mb-4">Play on the same device, taking turns</p>
        <NuxtLink
          to="/local"
          class="block w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-center transition-colors"
        >
          Start Local Game
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
