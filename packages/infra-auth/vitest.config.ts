import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The database client is built when infra-db is imported. Nothing connects to it here.
    env: { DATABASE_URL: "postgres://user:password@localhost/unused" },
  },
});
