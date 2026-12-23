const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { clientUrl } = require('./config/env');
const authRoutes = require('./routes/auth');
const readingRoutes = require('./routes/readings');
const reportRoutes = require('./routes/reports');

const app = express();
app.use(helmet());
app.use(cors({ origin: clientUrl, credentials: true, exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy'] }));
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/reports', reportRoutes);
app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));

app.use((err, _req, res, _next) => {
  if (err.name === 'ZodError') return res.status(400).json({ error: err.issues[0]?.message || 'Invalid request.' });
  if (err.code === 'P2002') return res.status(409).json({ error: 'A record with those details already exists.' });
  const status = err.statusCode || err.status || 500;
  if (status >= 500) console.error('API error', { name: err.name, code: err.code });
  res.status(status).json({ error: status < 500 ? err.message : 'Something went wrong. Please try again.' });
});

module.exports = app;
