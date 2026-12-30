// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import { AstroPWAIntegration } from '@vite-pwa/astro';

export default defineConfig({
  output: 'static',
  integrations: [
    preact(),
    AstroPWAIntegration({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'PayPal Mafia Hunt',
        short_name: 'PayPal Mafia',
        description: 'Arma tu mafia de fundadores con tus amigos.',
        lang: 'es',
        theme_color: '#f6f5f1',
        background_color: '#f6f5f1',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      generateSW: {
        navigateFallback: '/',
        globPatterns: ['**/*.{css,js,html,png,ico,txt}'],
      },
    }),
  ],
});
