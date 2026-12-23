// Read-only smoke check using the documented seeded demo account.
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');
async function main() {
  try {
    const login = await request(app).post('/api/auth/login').send({ email: 'demo@sweety.local', password: 'SweetyDemo123!' });
    assert.equal(login.status, 200, 'Seeded demo account must log in');
    for (const type of ['daily', 'month-to-date', 'previous-month']) {
      const response = await request(app).get(`/api/reports/${type}?date=2026-12-22`).set('Authorization', `Bearer ${login.body.token}`);
      assert.equal(response.status, 200, `${type} report must load`);
      assert.equal(response.body.total, response.body.readings.length);
      console.log(`${type}: ${response.body.total} readings; average ${response.body.average ?? 'empty'}`);
    }
    console.log('Real PostgreSQL login and reports verified. No reading records changed.');
  } finally { await prisma.$disconnect(); }
}
main().catch(() => { console.error('Report smoke check failed. Check database connectivity and run the documented seed if the demo account is missing.'); process.exitCode = 1; });
