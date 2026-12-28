Shouldnt have put one 

## Deploying

Live at https://dvkships.tech. Every push to `master` is built and deployed by Cloudflare (`npm run build`, then `wrangler deploy` with `wrangler.jsonc`).
The domain used in links is set in `src/lib/site.js`, and the `/piixpal` short link in `public/_redirects`.

### piixpal.pages.dev

`piixpal-pages/_worker.js` is the whole Cloudflare Pages project `piixpal` (uploaded by hand, not from Git). It mirrors the live Piixpal site
and swaps the personal domain out of every page. `public/mirror` holds redrawn copies of the cards and clips that have the address in the picture;
new cards need a copy there too.
