const { z } = require('zod');
const httpError = require('../utils/httpError');
const { reportRange } = require('../utils/reportRange');
const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
const slotLabels = { MORNING: 'Morning', AFTER_BREAKFAST: 'After breakfast', AFTER_LUNCH: 'After lunch', AFTER_DINNER: 'After dinner' };
function validateReading(payload) {
  if (payload.value == null || (typeof payload.value === 'string' && payload.value.trim() === '')) throw httpError(400, 'Please enter a glucose value.');
  if (!['number', 'string'].includes(typeof payload.value) || !Number.isInteger(Number(payload.value)) || Number(payload.value) < 40 || Number(payload.value) > 600) throw httpError(400, 'Value must be between 40 and 600 mg/dl.');
  if (!slots.includes(payload.slot)) throw httpError(400, 'Please select a valid time slot.');
  if (typeof payload.readingDate !== 'string') throw httpError(400, 'Please select a valid date.');
  const { from } = reportRange('daily', payload.readingDate);
  return { readingDate: from, slot: payload.slot, value: Number(payload.value) };
}
function validateId(id) { if (!z.uuid().safeParse(id).success) throw httpError(400, 'Invalid reading ID.'); return id; }
function validateFilters(query) {
  const parsed = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), slot: z.enum(slots).optional(), from: z.string().optional(), to: z.string().optional() }).safeParse(query);
  if (!parsed.success) throw httpError(400, 'Invalid filters or pagination.');
  const { page, limit, slot, from, to } = parsed.data;
  const readingDate = {};
  if (from) readingDate.gte = reportRange('daily', from).from;
  if (to) readingDate.lt = reportRange('daily', to).to;
  if (from && to && from > to) throw httpError(400, 'Start date must be on or before end date.');
  return { page, limit, filters: { ...(slot ? { slot } : {}), ...(from || to ? { readingDate } : {}) } };
}
module.exports = { validateReading, validateId, validateFilters, slotLabels };
