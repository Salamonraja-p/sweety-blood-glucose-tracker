const router = require('express').Router();
const prisma = require('../config/prisma');
const auth = require('../middleware/auth');
const { reportRange } = require('../utils/reportRange');
router.use(auth);
const summary = rows => ({ total: rows.length, highest: rows.length ? Math.max(...rows.map(row => row.value)) : null, lowest: rows.length ? Math.min(...rows.map(row => row.value)) : null, average: rows.length ? Number((rows.reduce((total, row) => total + row.value, 0) / rows.length).toFixed(1)) : null });
for (const type of ['daily', 'month-to-date', 'previous-month']) {
  router.get(`/${type}`, async (req, res, next) => {
    try {
      const { from, to } = reportRange(type, req.query.date);
      const readings = await prisma.glucoseReading.findMany({ where: { userId: req.user.id, readingDate: { gte: from, lt: to } }, orderBy: [{ readingDate: 'asc' }, { slot: 'asc' }] });
      res.json({ from, to, ...summary(readings), readings });
    } catch (error) { next(error); }
  });
}
router.get('/dashboard', async (req, res, next) => {
  try {
    const where = { userId: req.user.id, readingDate: { lt: reportRange('daily').to } };
    const [aggregates, readings] = await Promise.all([prisma.glucoseReading.aggregate({ where, _count: true, _min: { value: true }, _max: { value: true }, _avg: { value: true } }), prisma.glucoseReading.findMany({ where, orderBy: [{ readingDate: 'desc' }, { createdAt: 'desc' }], take: 30 })]);
    res.json({ total: aggregates._count, highest: aggregates._max.value, lowest: aggregates._min.value, average: aggregates._avg.value == null ? null : Number(aggregates._avg.value.toFixed(1)), readings });
  } catch (error) { next(error); }
});
module.exports = router;
