import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Erzeugt die App-Icons aus public/icon-source.svg: npm run icons
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#FF6A1F' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#FF6A1F' } },
  },
  images: ['public/icon-source.svg'],
});
