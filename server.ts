import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const CLOSED_PAYLOAD = {
  ok: false,
  closed: true,
  errorCode: 'SITE_CLOSED',
  errorMessage: 'Situs ini sudah ditutup permanen dan tidak dilanjutkan.',
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.all('/api/*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(410).json(CLOSED_PAYLOAD);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.status(410).sendFile(indexFile);
      } else {
        res.status(410).send('Situs ini sudah ditutup permanen.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Closed site notice listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
