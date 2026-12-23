import { describe, expect, it } from "vitest";
import { retryDeadline, countdown } from "./rateLimit";
describe("rate limit countdown", () => {
  it("uses the server Retry-After header", () =>
    expect(
      retryDeadline({ response: { headers: { "retry-after": "90" } } }, 1000),
    ).toBe(91000));
  it("uses the body when the header is unavailable", () =>
    expect(
      retryDeadline({ response: { data: { retryAfter: 60 } } }, 1000),
    ).toBe(61000));
  it("supports an HTTP date Retry-After", () =>
    expect(
      retryDeadline(
        {
          response: {
            headers: { "retry-after": "Wed, 23 Dec 2026 12:00:00 GMT" },
          },
        },
        0,
      ),
    ).toBe(Date.parse("2026-12-23T12:00:00Z")));
  it("does not invent a wait time when none is provided", () =>
    expect(retryDeadline({ response: {} }, 1000)).toBe(0));
  it("formats remaining minutes and seconds", () => {
    expect(countdown(900)).toBe("15:00");
    expect(countdown(9)).toBe("0:09");
  });
});
