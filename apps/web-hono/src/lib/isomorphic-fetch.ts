import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { apiFetch } from "./api-fetch";

/**
 * `fetch` for the API client, which runs in two places. In the browser it calls this app's own
 * proxy routes and the browser attaches the session cookie. While server rendering there is no
 * browser to do that, so the cookie is copied from the page request and the call goes straight to
 * the backend through the Service Binding.
 */
export const isomorphicFetch = createIsomorphicFn()
  .server((input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const cookie = getRequestHeader("cookie");
    if (cookie) request.headers.set("cookie", cookie);
    return apiFetch(request);
  })
  .client((input: RequestInfo | URL, init?: RequestInit) =>
    globalThis.fetch(input, { ...init, credentials: "include" }),
  );
