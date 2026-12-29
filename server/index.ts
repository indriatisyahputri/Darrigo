import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { closeDb, getDb } from './shared/db.js';
import { errorHandler } from './shared/errors.js';
import { logEvent, requestIdMiddleware } from './shared/logger.js';
import { CatalogRepository } from './modules/catalog/catalog.repository.js';
import { CatalogService } from './modules/catalog/catalog.service.js';
import { createCatalogRouter } from './modules/catalog/catalog.controller.js';
import { TripsRepository } from './modules/trips/trips.repository.js';
import { TripsService } from './modules/trips/trips.service.js';
import { createTripsRouter } from './modules/trips/trips.controller.js';
import { createPricingRouter, PricingService } from './modules/pricing/pricing.controller.js';

const db = getDb();

const catalogRepo = new CatalogRepository(db);
const catalogService = new CatalogService(catalogRepo);
const tripsRepo = new TripsRepository(db);
const tripsService = new TripsService(tripsRepo, catalogRepo);
const pricingService = new PricingService(db, catalogRepo);

const app = express();

// Security headers (lightweight without extra dep)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS.`));
    },
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(requestIdMiddleware);

// Health endpoints
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'rencanalibur-api', timestamp: new Date().toISOString() });
});

app.get('/api/ready', (_req, res) => {
  const row = db.prepare('SELECT 1 AS ok').get() as { ok: number };
  res.json({ status: row.ok === 1 ? 'ready' : 'not_ready' });
});

// Feature routers
app.use('/api/catalog', createCatalogRouter(catalogService));
app.use('/api/trips', createTripsRouter(tripsService));
app.use('/api/pricing', createPricingRouter(pricingService));

// Serve built frontend in production
const distWebDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distWebDir)) {
  app.use(express.static(distWebDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distWebDir, 'index.html'));
  });
}

app.use('/api/*', (_req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Endpoint API tidak ditemukan.' },
  });
});

app.use(errorHandler);

const server = app.listen(config.port, '127.0.0.1', () => {
  logEvent('info', 'server_started', {
    url: `http://127.0.0.1:${config.port}`,
    env: config.nodeEnv,
  });
});

function shutdown(signal: string) {
  logEvent('info', 'server_shutting_down', { signal });
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
