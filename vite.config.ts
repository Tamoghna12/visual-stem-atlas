import { defineConfig } from 'vite';
import { geoStaticPlugin } from './scripts/geoPlugin';

export default defineConfig({
  plugins: [geoStaticPlugin()],
  build: {
    chunkSizeWarningLimit: 560,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
