const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');
const { validateReading, validateId, validateFilters, slotLabels } = require('../validators/reading');
async function list(userId, query) {
  const { page, limit, filters } = validateFilters(query);
  const where = { userId, ...filters };
  const [readings, total] = await Promise.all([prisma.glucoseReading.findMany({ where, orderBy: [{ readingDate: 'desc' }, { slot: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit }), prisma.glucoseReading.count({ where })]);
  return { readings, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
async function get(userId, id) {
  validateId(id);
  const reading = await prisma.glucoseReading.findFirst({ where: { id, userId } });
  if (!reading) throw httpError(404, 'Reading not found.');
  return reading;
}
async function save(userId, payload, id) {
  if (id) await get(userId, id);
  const data = validateReading(payload);
  const others = { userId, readingDate: data.readingDate, ...(id ? { NOT: { id } } : {}) };
  if (await prisma.glucoseReading.count({ where: others }) >= 4) throw httpError(409, 'You can add only 4 readings per day.');
  const duplicateMessage = `You already have an ${slotLabels[data.slot]} reading for this date.`.replace('an Morning', 'a Morning');
  if (await prisma.glucoseReading.findFirst({ where: { ...others, slot: data.slot } })) throw httpError(409, duplicateMessage);
  try {
    if (!id) return await prisma.glucoseReading.create({ data: { ...data, userId } });
    const result = await prisma.glucoseReading.updateMany({ where: { id, userId }, data });
    if (!result.count) throw httpError(404, 'Reading not found.');
    return await get(userId, id);
  } catch (error) { if (error.code === 'P2002') throw httpError(409, duplicateMessage); throw error; }
}
async function remove(userId, id) {
  validateId(id);
  const result = await prisma.glucoseReading.deleteMany({ where: { id, userId } });
  if (!result.count) throw httpError(404, 'Reading not found.');
}
module.exports = { list, get, save, remove };
