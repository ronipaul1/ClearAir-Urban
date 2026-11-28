import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createApiApp } from './server/app.ts';

const PORT = Number(process.env.PORT) || 3000;
const isDev = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
const isProduction = !isDev;
if (isProduction && !process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

async function startServer() {
  const app = createApiApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');

    app.use(express.static(distDir, { index: false }));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'API route not found.',
            retryable: false,
          },
        });
        return;
      }

      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        next();
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClearAir Urban server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  const safeName = error instanceof Error ? error.name : 'StartupError';
  console.error(`Failed to start server: ${safeName}`);
  process.exit(1);
});
