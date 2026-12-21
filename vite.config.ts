import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import imageSearchHandler from './api/image-search.ts';
import imageImportHandler from './api/image-import.ts';

declare const process: {
  cwd(): string;
  env: Record<string, string | undefined>;
};

function localApiPlugin(): Plugin {
  const attachMiddleware = (
    middlewares: {
      use: (
        fn: (
          req: Parameters<typeof imageImportHandler>[0] & { url?: string },
          res: Parameters<typeof imageImportHandler>[1],
          next: () => void
        ) => void
      ) => void;
    },
    env: Record<string, string>
  ) => {
    middlewares.use((req, res, next) => {
      const url = req.url || '';
      if (url.startsWith('/api/image-search')) {
        Object.assign(process.env, env);
        void imageSearchHandler(req, res).catch((err) => {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal server error',
            })
          );
        });
        return;
      }
      if (url.startsWith('/api/image-import')) {
        Object.assign(process.env, env);
        void imageImportHandler(req, res).catch((err) => {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal server error',
            })
          );
        });
        return;
      }
      next();
    });
  };

  return {
    name: 'naina-store-local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      attachMiddleware(server.middlewares as unknown as Parameters<typeof attachMiddleware>[0], env);
    },
    configurePreviewServer(server) {
      const env = loadEnv('production', process.cwd(), '');
      attachMiddleware(server.middlewares as unknown as Parameters<typeof attachMiddleware>[0], env);
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5174,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-charts': ['recharts'],
          'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
          'vendor-ui': ['lucide-react', 'sonner', 'zustand'],
        },
      },
    },
  },
});
