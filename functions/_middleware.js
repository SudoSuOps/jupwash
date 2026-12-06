// Cloudflare Pages serves this repo's root as the site. These paths hold source,
// config, tests and internal notes, not pages: answer them with the real 404 page.
// _routes.json limits this function to exactly these paths, so every other
// request stays static and never invokes it.
export async function onRequest({ request, env }) {
  const notFound = await env.ASSETS.fetch(new URL('/404.html', request.url));
  return new Response(notFound.body, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' },
  });
}
