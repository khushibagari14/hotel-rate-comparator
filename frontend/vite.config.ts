import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    // Send API calls to the backend so the browser sees a single origin.
    proxy: { '/api': 'http://localhost:3001' },
  },
});
