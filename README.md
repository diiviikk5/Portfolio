Shouldnt have put one 

## Deploying

Live at https://dvkships.tech. Every push to `master` is built and deployed by Cloudflare (`npm run build`, then `wrangler deploy` with `wrangler.jsonc`).
The domain used in links is set in `src/lib/site.js`, and the `/piixpal` short link in `public/_redirects`.
