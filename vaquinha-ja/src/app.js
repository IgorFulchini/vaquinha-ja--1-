const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createPaymentSchema, CAMPAIGNS } = require('./validators');
const { createPaymentService } = require('./payments');

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function createApp({ db, gateway, webhookSecret }) {
  const app = express();
  const service = createPaymentService(db, gateway);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const limiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
  app.use('/api', limiter);

  app.get('/api/campaigns', (_req, res) => res.json(CAMPAIGNS));
  app.get('/api/health', (_req, res) => res.json({ ok: true, gateway: gateway.name }));

  app.post('/api/payments', async (req, res, next) => {
    const parsed = createPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      const fields = {};
      for (const i of parsed.error.issues) fields[i.path[0]] = i.message;
      return res.status(400).json({ error: 'Dados inválidos', fields });
    }
    try {
      res.status(201).json(await service.create(parsed.data));
    } catch (e) { next(e); }
  });

  app.get('/api/payments', (_req, res) => res.json(service.history()));

  app.get('/api/payments/:id', async (req, res, next) => {
    try {
      const p = await service.get(req.params.id);
      if (!p) return res.status(404).json({ error: 'Pagamento não encontrado' });
      res.json(p);
    } catch (e) { next(e); }
  });

  // URL secreta no path: o gateway recebe esse notify_url ao criar a cobrança.
  app.post('/api/webhooks/:secret', async (req, res, next) => {
    if (!webhookSecret || !safeEqual(req.params.secret, webhookSecret)) {
      return res.status(401).json({ error: 'Não autorizado' });
    }
    try {
      await service.syncFromWebhook(req.body);
      res.json({ received: true });
    } catch (e) { next(e); }
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota não encontrada' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[erro]', err.message, err.details || '');
    res.status(err.statusCode || 500).json({ error: err.publicMessage || 'Erro interno do servidor' });
  });

  return app;
}

module.exports = { createApp };
