export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss'],
  app: {
    head: {
      title: 'Chess Game',
      meta: [
        { name: 'description', content: 'A full-featured chess game built with Nuxt 3' }
      ]
    }
  },
  devServer: {
    host: '0.0.0.0',
    port: 3000
  },
  nitro: {
    experimental: {
      websocket: true
    }
  },
  vite: {
    server: {
      allowedHosts: 'all'
    }
  }
})
