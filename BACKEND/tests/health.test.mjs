import { createRequire } from 'node:module';
import request from 'supertest';
import { describe, it, expect } from 'vitest';

const require = createRequire(import.meta.url);
const app = require('../src/app');

describe('health endpoint', () => {
  it('returns an operational status without requiring database access', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
