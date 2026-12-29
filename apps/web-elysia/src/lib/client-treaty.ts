import { treaty } from "@elysiajs/eden";
import type { App } from "../../../server-elysia/src/index";
import { getApiUrl } from "./api-url";
import { isomorphicFetch } from "./isomorphic-fetch";

export const clientTreaty = treaty<App>(
  typeof window !== "undefined" ? window.location.origin : getApiUrl(),
  {
    fetcher: isomorphicFetch as typeof fetch,
  },
);
