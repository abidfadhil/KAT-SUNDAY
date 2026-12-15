import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number.parseInt(env.VITE_PORT || '5173', 10);

  return {
    server: {
      port,
      strictPort: false,
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(process.cwd(), 'index.html'),
          profil: resolve(process.cwd(), 'profil.html'),
        },
      },
    },
  };
});
