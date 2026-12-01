import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  getContentVersionManifest,
  getDetailedAiHealthStatus,
  handleProtectedPdfSync,
  handleTutorChat,
  warmUpServerResources,
} from './server/aiTutorService.ts';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/ai/health', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      res.json(await getDetailedAiHealthStatus());
    } catch (error) {
      console.error('[AI Tutor] Health check failed:', error);
      res.status(503).json({
        ok: false,
        aiConfigured: false,
        aiReachable: false,
        searchSupported: false,
        fileSearchSupported: false,
        errorCode: 'SERVICE_UNAVAILABLE',
        errorMessage: 'Gagal memeriksa status layanan AI Tutor.',
      });
    }
  });

  app.post('/api/ai/sync-pdfs', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const result = await handleProtectedPdfSync(
        req.headers as Record<string, string | string[] | undefined>,
        req.body
      );
      res.status(result.status).json(result.body);
    } catch (error) {
      console.error('[PDF Sync] Failed:', error);
      res.status(500).json({
        ok: false,
        errorCode: 'SYNC_FAILED',
        errorMessage: 'Gagal menyinkronkan PDF ke File Search Store.',
      });
    }
  });

  app.get('/api/content/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      res.json({ ok: true, ...getContentVersionManifest() });
    } catch (error) {
      console.error('[Study Center] Content version check failed:', error);
      res.status(503).json({
        ok: false,
        errorCode: 'VERSION_UNAVAILABLE',
        errorMessage: 'Gagal memeriksa versi materi Study Center.',
      });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await handleTutorChat(req.body, clientIp);
    res.status(result.status).json(result.body);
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
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build dist tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Study Center server listening on http://0.0.0.0:${PORT}`);
    warmUpServerResources();
  });
}

startServer().catch((err) => {
  console.error('Failed to start Study Center server:', err);
  process.exit(1);
});
