export const slots = [
  { value: 'MORNING', label: 'Morning (fasting)', icon: 'wb_twilight' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', icon: 'bakery_dining' },
  { value: 'AFTER_LUNCH', label: 'After lunch', icon: 'lunch_dining' },
  { value: 'AFTER_DINNER', label: 'After dinner', icon: 'dinner_dining' },
];
export function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const formatDate = (value, options = {}) => new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...options });
export function validateReading(value, date) {
  if (String(value).trim() === '') return 'Please enter a glucose value.';
  if (!Number.isInteger(Number(value)) || Number(value) < 40 || Number(value) > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!date) return 'Please select a date.';
  if (date > today()) return 'Date cannot be in the future.';
  return '';
}
