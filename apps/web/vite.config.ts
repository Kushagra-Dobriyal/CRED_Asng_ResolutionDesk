import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { PORT = '4173' } = loadEnv(mode, '../..', 'PORT');
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy: { '/api': { target: 'http://127.0.0.1:' + PORT, changeOrigin: true } } },
  };
});
