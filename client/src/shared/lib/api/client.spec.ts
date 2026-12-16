import { describe, expect, it } from "vitest";

import { createApiClient } from "./client";
import { ApiClientError, normalizeApiError } from "./errors";

describe("API client and error normalization", () => {
  it("propagates both caller cancellation and the configured request deadline", async () => {
    const hanging: typeof globalThis.fetch = async (input) => {
      const { signal } = input instanceof Request ? input : new Request(input);
      signal.throwIfAborted();
      return new Promise<Response>((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    };
    const client = createApiClient({ fetch: hanging, timeoutMs: 30 });
    await expect(client.GET("/health/live")).rejects.toMatchObject({name: "TimeoutError"});
    const caller = new AbortController();
    const pending = client.GET("/health/live", { signal: caller.signal });
    caller.abort();
    await expect(pending).rejects.toMatchObject({name: "AbortError"});
  });

  it("fetches typed health payload with no-store and credentials include", async () => {
    let capturedRequest: Request | undefined;
    const mockFetch: typeof globalThis.fetch = async (input) => {
      capturedRequest =
        input instanceof Request ? input : new Request(input);
      return new Response(
        JSON.stringify({
          status: "ok",
          service: "server",
          timestamp: "2026-12-14T20:00:00.000Z",
          uptimeSeconds: 1,
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    };

    const client = createApiClient({
      baseUrl: "http://127.0.0.1:4000",
      fetch: mockFetch,
    });

    const { data } = await client.GET("/health/live");
    expect(data?.status).toBe("ok");
    expect(capturedRequest?.credentials).toBe("include");
    expect(capturedRequest?.cache).toBe("no-store");
  });

  it("throws ApiClientError with normalized envelope and Retry-After on 429", async () => {
    const mockFetch: typeof globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests",
            statusCode: 429,
            requestId: "req-123",
          },
        }),
        {
          status: 429,
          headers: {
            "content-type": "application/json",
            "retry-after": "5",
          },
        },
      );

    const client = createApiClient({
      baseUrl: "http://127.0.0.1:4000",
      fetch: mockFetch,
    });

    await expect(client.GET("/api/v1/plans")).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.code === "RATE_LIMIT_EXCEEDED" &&
        err.statusCode === 429 &&
        err.requestId === "req-123" &&
        err.retryAfterSeconds === 5,
    );
  });

  it("normalizes protocol-level admission rejection payloads", () => {
    const normalized = normalizeApiError(
      { error: "in_flight_limit", retryAfterSeconds: 2 },
      503,
    );
    expect(normalized).toEqual({
      code: "in_flight_limit",
      message: "Request rejected (in_flight_limit)",
      statusCode: 503,
      retryAfterSeconds: 2,
    });
  });
});
