import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { describe, expect, it } from "vitest";

import { baseConfig } from "../src";

/**
 * Better Auth answers 500 to every request when a model it needs is missing from the Drizzle
 * schema. The check runs before any query, so no database is needed to catch it.
 */
describe("Drizzle schema given to Better Auth", () => {
  it.each([
    ["the shared config", []],
    ["the shared config with the jwt plugin (Convex app)", [jwt()]],
  ])("has every model needed by %s", async (_name, plugins) => {
    const auth = betterAuth({
      ...baseConfig,
      baseURL: "http://localhost:3000",
      secret: "test-secret-that-is-long-enough-for-better-auth",
      plugins,
    });

    const response = await auth.handler(new Request("http://localhost:3000/api/auth/get-session"));

    expect(response.status).toBe(200);
  });
});
