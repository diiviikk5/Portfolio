/* Static assets on Workers ignore Range requests, but iPhones only play video from a server that answers them.
   Only .mp4 requests run this code (see run_worker_first in wrangler.jsonc); everything else is served directly. */
export default {
  async fetch(request, env) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
    const headers = new Headers(request.headers);
    headers.delete('range');
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    const type = asset.headers.get('content-type') || '';
    if (asset.status !== 200 || !type.startsWith('video/')) return asset;

    const out = new Headers(asset.headers);
    out.set('accept-ranges', 'bytes');
    out.set('cache-control', 'public, max-age=86400');
    if (!range || (!range[1] && !range[2]) || request.method !== 'GET') return new Response(asset.body, { status: 200, headers: out });

    const body = await asset.arrayBuffer();
    const size = body.byteLength;
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    out.set('content-range', `bytes ${start}-${end}/${size}`);
    out.set('content-length', String(end - start + 1));
    return new Response(body.slice(start, end + 1), { status: 206, headers: out });
  },
};
