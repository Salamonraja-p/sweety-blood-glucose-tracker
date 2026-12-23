function reportRange(type, selectedDate) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const input = selectedDate || today;
  const date = new Date(`${input}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input) throw Object.assign(new Error('Please select a valid date.'), { statusCode: 400 });
  if (input > today) throw Object.assign(new Error('Date cannot be in the future.'), { statusCode: 400 });
  const year = date.getUTCFullYear(); const month = date.getUTCMonth();
  if (type === 'previous-month') return { from: new Date(Date.UTC(year, month - 1, 1)), to: new Date(Date.UTC(year, month, 1)) };
  const to = new Date(date); to.setUTCDate(to.getUTCDate() + 1);
  return { from: type === 'month-to-date' ? new Date(Date.UTC(year, month, 1)) : date, to };
}
module.exports = { reportRange };
