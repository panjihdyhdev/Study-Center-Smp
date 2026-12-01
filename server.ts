import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkAllowedChatOrigin,
  extractClientIp,
  getContentVersionManifest,
  getDetailedAiHealthStatus,
  getPublicAiHealthStatus,
  handleProtectedPdfSync,
  handleTutorChat,
  isAuthorizedHealthRequest,
  warmUpServerResources,
} from './server/aiTutorService.ts';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/ai/health', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const headers = req.headers as Record<string, string | string[] | undefined>;
      if (isAuthorizedHealthRequest(headers)) {
        res.json(await getDetailedAiHealthStatus());
        return;
      }
      res.json(getPublicAiHealthStatus());
    } catch (error) {
      console.error('[AI Tutor] Health check failed:', error);
      res.status(503).json({
        ok: false,
        aiConfigured: false,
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
      res.json(getContentVersionManifest());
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
    res.setHeader('Cache-Control', 'no-store');
    const headers = req.headers as Record<string, string | string[] | undefined>;
    if (!checkAllowedChatOrigin(headers)) {
      res.status(403).json({
        ok: false,
        mode: 'hybrid',
        localSources: [],
        webSources: [],
        errorCode: 'FORBIDDEN_ORIGIN',
        errorMessage: 'Origin permintaan tidak diizinkan.',
      });
      return;
    }

    const clientIp = extractClientIp(headers, req.ip || req.socket.remoteAddress);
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
