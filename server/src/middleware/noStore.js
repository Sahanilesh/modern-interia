/**
 * Sensitive responses (authentication and admin) must never be stored by
 * browsers, CDNs or proxies: they depend on the session cookie and can contain
 * private data such as enquiries. Registered in app.js before CORS, rate
 * limiting, Origin checks and authentication, so 401/403/404/429 responses
 * carry it too.
 * Without it, Vercel adds "public, max-age=0, must-revalidate", which still
 * lets browsers store the response.
 */
export function noStore(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
