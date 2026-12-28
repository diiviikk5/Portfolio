/* piixpal.pages.dev: a mirror of the live Piixpal worker, so there is nothing to redeploy here.
   Text responses have the personal domain swapped for this one before they are sent. */
const UPSTREAM = 'https://piixpal.dvkships.tech';
const HOSTS = /piixpals?\.(?:dvkk\.dev|dvkships\.tech)|piixpal\.piixpal\.workers\.dev/gi;
// the 404 page writes the address in capitals
const swap = (text, host) => text.replace(HOSTS, m => (m === m.toUpperCase() ? host.toUpperCase() : host));
// light unless the visitor picks dark with the theme switch (the original follows the device setting)
const AUTO_DARK = "(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'white')";
// the "Backed by Vercel" ribbon is left out here
const RIBBON = /<div class="backed-row[^"]*">[\s\S]*?<\/div>\s*/g;
const tidy = text => text.replaceAll(AUTO_DARK, "'white'").replace(RIBBON, '');
// cards and clips that have the address drawn into the picture: clean copies are kept with the portfolio
const CLEAN = 'https://dvkships.tech/mirror';
const REDRAWN = /^\/site\/(?:og\/[\w-]+\.jpg|launch\.mp4|pixelui-30\.mp4|pixelui-launch\.mp4)$/;
const TEXT = /^(?:text\/|image\/svg|application\/(?:javascript|x-javascript|json|manifest\+json|ld\+json|xml|rss\+xml|atom\+xml))/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    for (const h of ['host', 'range', 'if-none-match', 'if-modified-since']) headers.delete(h);
    for (const h of ['origin', 'referer']) if (headers.has(h)) headers.set(h, headers.get(h).replace(url.origin, UPSTREAM));
    const init = { method: request.method, headers, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = await request.arrayBuffer();
    const up = new Request(UPSTREAM + url.pathname + url.search, init);
    let res;
    if (REDRAWN.test(url.pathname)) {
      res = await fetch(CLEAN + url.pathname);
      // never fall back to the original: a missing picture is better than the wrong address
      if (!/^(image|video)\//.test(res.headers.get('content-type') || '')) return new Response('Not found', { status: 404 });
    } else res = await (env.SITE ? env.SITE.fetch(up) : fetch(up));

    const out = new Headers(res.headers);
    for (const h of ['set-cookie', 'report-to', 'nel', 'alt-svc']) out.delete(h);
    for (const h of ['location', 'link', 'content-location', 'content-security-policy', 'access-control-allow-origin']) {
      if (out.has(h)) out.set(h, swap(out.get(h), url.host));
    }
    const type = out.get('content-type') || '';

    if (TEXT.test(type) && res.body && request.method === 'GET') {
      for (const h of ['content-length', 'content-encoding', 'etag']) out.delete(h);
      return new Response(tidy(swap(await res.text(), url.host)), { status: res.status, headers: out });
    }

    // iPhones only play video from a server that answers Range requests
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
    if (type.startsWith('video/') && res.status === 200) {
      out.set('accept-ranges', 'bytes');
      if (range && (range[1] || range[2]) && request.method === 'GET') {
        const body = await res.arrayBuffer(), size = body.byteLength;
        const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
        out.set('content-range', `bytes ${start}-${end}/${size}`);
        out.set('content-length', String(end - start + 1));
        return new Response(body.slice(start, end + 1), { status: 206, headers: out });
      }
    }
    return new Response(res.body, { status: res.status, headers: out });
  },
};
