import { createORPCClient } from "@orpc/client";
import type { ContractRouterClient } from "@orpc/contract";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import type { JsonifiedClient } from "@orpc/openapi-client";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { contract, type Contract } from "../../../server-hono/src/contract";
import { env } from "@/env/client";
import { isomorphicFetch } from "./isomorphic-fetch";

type Client = JsonifiedClient<ContractRouterClient<Contract>>;

const link = new OpenAPILink(contract, {
  url: () =>
    typeof window !== "undefined"
      ? `${window.location.origin}/api/v1`
      : `${env.VITE_SERVER_URL}/api/v1`,
  fetch: (request, init) => isomorphicFetch(request, init),
});

export const client: Client = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
