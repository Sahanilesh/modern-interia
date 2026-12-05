import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true, // must match CLIENT_URL on the server for CORS/cookies
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
});
