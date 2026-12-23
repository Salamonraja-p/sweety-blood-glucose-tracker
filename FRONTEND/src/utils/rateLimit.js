export function retryDeadline(error, now = Date.now()) {
  const headers = error.response?.headers;
  const retry = headers?.get?.("retry-after") ?? headers?.["retry-after"];
  if (retry != null && retry !== "") {
    const seconds = Number(retry);
    if (Number.isFinite(seconds)) return now + Math.max(0, seconds) * 1000;
    const date = Date.parse(retry);
    if (Number.isFinite(date)) return Math.max(now, date);
  }
  const seconds = Number(error.response?.data?.retryAfter);
  return Number.isFinite(seconds) && seconds > 0 ? now + seconds * 1000 : 0;
}
export function countdown(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
