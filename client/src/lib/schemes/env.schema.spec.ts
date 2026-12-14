import { describe, expect, it } from "vitest";

import { clientEnvSchema } from "./env.schema";
import { getServerEnv } from "@/shared/lib/config/server-env";

describe("frontend environment isolation", () => {
  it("parses safe NEXT_PUBLIC_* defaults", () => {
    const parsed = clientEnvSchema.parse({});
    expect(parsed.NEXT_PUBLIC_API_URL).toBe("http://localhost:4000");
    expect(parsed.NEXT_PUBLIC_APP_NAME).toBe("Ai-workspace");
    expect(parsed.NEXT_PUBLIC_APP_ENV).toBe("development");
  });

  it("rejects invalid NEXT_PUBLIC_API_URL", () => {
    expect(() =>
      clientEnvSchema.parse({ NEXT_PUBLIC_API_URL: "not-a-url" }),
    ).toThrow();
  });

  it("loads server-only env in Node and blocks browser window access", () => {
    expect(getServerEnv().INTERNAL_API_URL).toBe("http://127.0.0.1:4000");

    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      value: {},
      configurable: true,
    });
    try {
      expect(() => getServerEnv()).toThrow("must only be called on the server");
    } finally {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
      });
    }
  });
});
