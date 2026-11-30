import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
    server: {
      port: 3000,
      strictPort: true,
      // Em uma integração real o POST /processes/v1 é feito pelo backend do cliente.
      // Este proxy de dev faz esse papel na POC, evitando CORS na chamada direta do browser.
      proxy: {
        '/api': {
          target: env.VITE_API_TARGET || 'https://api.id.uat.unico.app',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  };
});
