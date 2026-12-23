import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
const require = createRequire(import.meta.url);
const express = require('express');
const { createAuthRateLimit } = require('../src/middleware/authRateLimit');
describe('authentication retry time', () => {
  it('returns a bounded server countdown and Retry-After header after the limit', async () => {
    const app = express();
    app.use(createAuthRateLimit({ windowMs: 60000, limit: 1 }));
    app.post('/login', (_req, res) => res.json({ ok: true }));
    expect((await request(app).post('/login')).status).toBe(200);
    const blocked = await request(app).post('/login');
    expect(blocked.status).toBe(429);
    expect(blocked.body.retryAfter).toBeGreaterThan(0);
    expect(blocked.body.retryAfter).toBeLessThanOrEqual(60);
    expect(Number(blocked.headers['retry-after'])).toBe(blocked.body.retryAfter);
  });
});
