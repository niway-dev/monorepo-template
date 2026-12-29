/**
 * Where the backend is, seen from the server: the proxy routes, the session check and the API
 * client during server rendering all use it. A function, so the client bundle can import it
 * without reading `process.env` when it loads.
 *
 * In dev, VITE_ vars are available server-side via Vite SSR.
 * In production (Cloudflare Worker), set API_URL in worker bindings.
 */
export const getApiUrl = () =>
  process.env.API_URL || process.env.VITE_SERVER_URL || "http://localhost:3002";
