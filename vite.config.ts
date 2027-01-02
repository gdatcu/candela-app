import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'favicon-32x32.png',
        'apple-touch-icon.png',
        'icon-192.png',
        'icon-512.png',
        'icon-512-maskable.png',
        // Never list the .htaccess file here: Vite already copies it to dist/, and in the precache list
        // Apache answers 403 for /.htaccess, which aborts the Service Worker install.
      ],
      manifest: {
        name: 'Candela — Calendar Ortodox, Rugăciuni și Biblie',
        short_name: 'Candela',
        description:
          'Aplicație ortodoxă gratuită, fără reclame și 100% offline: Calendar Ortodox, Carte de Rugăciuni, Sfânta Scriptură, Pomelnic și Ghid de Spovedanie.',
        lang: 'ro',
        theme_color: '#F7F3EA',
        background_color: '#F7F3EA',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff2}'],
        globIgnores: ['data/bible/**', 'data/lives/**', 'data/history/**', 'audio/**', 'splash.png'],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'candela-audio-v1',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/data\/bible\/.*\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'candela-bible-v2',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Saints' lives, one file per month: read from the cache (offline too) and refreshed in the
            // background, so a corrected life reaches the phone at the next online visit
            urlPattern: /\/data\/lives\/.*\.json$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'candela-lives-v1',
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // „Pe această zi” (2.6.49), one file per month: same rule as the lives
            urlPattern: /\/data\/history\/.*\.json$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'candela-history-v1',
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('scheduler')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            return 'vendor';
          }
          if (
            id.includes('calendar-fixed.json') ||
            id.includes('calendar-movable.json') ||
            id.includes('patristic-quotes.json')
          ) {
            return 'orthodox-data';
          }
        },
      },
    },
  },
});
