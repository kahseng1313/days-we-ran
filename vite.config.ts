import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/days-we-ran/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: '我们跑过的日子',
        short_name: '我们跑过的日子',
        description: '克制、有质感的跑步记录与月度进步展示应用',
        lang: 'zh-CN',
        theme_color: '#F6F3ED',
        background_color: '#F6F3ED',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/days-we-ran/',
        scope: '/days-we-ran/',
        icons: [
          {
            src: '/days-we-ran/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'osm-tiles-cache',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 14,
              },
            },
          },
        ],
      },
    }),
  ],
})
