/**
 * Service worker entry. Served from a route (not /public) so the worker knows
 * whether it runs under `next dev`: there it must never cache, because dev
 * bundles keep the same URL while their content changes.
 */
const isDev = process.env.NODE_ENV !== "production";

export function GET() {
  const source = `self.VET_DEV = ${isDev};\nimportScripts("/sw-core.js");\n`;
  return new Response(source, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
