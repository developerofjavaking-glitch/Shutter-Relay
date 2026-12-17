import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleSendPhoto,
  handleTelegramVerify,
  readEnvConfig,
  resolveCorsHeaders,
} from './server/relayCore.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Support base64 photo payloads up to 12 MB
  app.use(express.json({ limit: '12mb' }));

  app.use(
    (
      err: { status?: number; type?: string } | null,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')) {
        res.status(err.status || 400).json({
          ok: false,
          error:
            err.type === 'entity.too.large'
              ? 'Uploaded image payload is too large.'
              : 'Invalid JSON request payload.',
        });
        return;
      }
      next(err);
    },
  );

  app.use('/api', (req, res, next) => {
    const cors = resolveCorsHeaders(req.headers.origin, readEnvConfig());
    for (const [key, val] of Object.entries(cors)) {
      res.setHeader(key, val);
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/auth/status', (_req, res) => {
    const result = handleAuthStatus(readEnvConfig());
    res.status(result.status).json(result.body);
  });

  app.post('/api/auth/claim', (req, res) => {
    const result = handleAuthClaim((req.body ?? {}) as Record<string, unknown>, readEnvConfig());
    res.status(result.status).json(result.body);
  });

  app.post('/api/auth/login', (req, res) => {
    const result = handleAuthLogin((req.body ?? {}) as Record<string, unknown>, readEnvConfig());
    res.status(result.status).json(result.body);
  });

  app.post('/api/send-photo', async (req, res) => {
    const result = await handleSendPhoto(
      req.headers.authorization,
      (req.body ?? {}) as Record<string, unknown>,
      readEnvConfig(),
    );
    res.status(result.status).json(result.body);
  });

  app.get('/api/telegram-verify', async (req, res) => {
    const result = await handleTelegramVerify(req.headers.authorization, readEnvConfig());
    res.status(result.status).json(result.body);
  });

  const distDir = path.resolve(process.cwd(), 'dist');

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShutterRelay listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShutterRelay server:', err);
  process.exit(1);
});
