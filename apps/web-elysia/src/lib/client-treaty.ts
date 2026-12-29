import { treaty } from "@elysiajs/eden";
import type { App } from "../../../server-elysia/src/index";
import { env } from "@/env/client";
import { isomorphicFetch } from "./isomorphic-fetch";

export const clientTreaty = treaty<App>(
  typeof window !== "undefined" ? window.location.origin : env.VITE_SERVER_URL,
  {
    fetcher: isomorphicFetch as typeof fetch,
  },
);
