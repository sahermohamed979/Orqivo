import createClient, { type Middleware } from "openapi-fetch";

import { clientEnv } from "@/lib/schemes/env.schema";
import { ApiClientError, normalizeApiError } from "./errors";
import type { paths } from "./schema";

export interface ApiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? clientEnv.NEXT_PUBLIC_API_URL;
  const timeoutMs = options.timeoutMs ?? 15_000;

  const client = createClient<paths>({
    baseUrl,
    credentials: "include",
    cache: "no-store",
    fetch: options.fetch,
  });

  const timeoutMiddleware: Middleware = {
    async onRequest({ request }) {
      if (typeof AbortSignal.timeout === "function" && typeof AbortSignal.any === "function") {
        return new Request(request, {
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]),
        });
      }
      return request;
    },
    async onResponse({ response }) {
      if (!response.ok) {
        let payload: unknown = null;
        try {
          payload = await response.clone().json();
        } catch {
          payload = null;
        }
        const normalized = normalizeApiError(
          payload,
          response.status,
          response.headers.get("retry-after"),
        );
        throw new ApiClientError(normalized);
      }
      return response;
    },
  };

  client.use(timeoutMiddleware);
  return client;
}

export const apiClient = createApiClient();
