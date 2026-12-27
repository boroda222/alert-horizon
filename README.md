# Alert Horizon | Polska & Україна

Bilingual responsive dashboard for Poland and Ukraine, with four world clocks. MIT licensed.

## Deploy with GitHub → Cloudflare Workers

1. Keep `public/index.html`, `src/worker.js`, `wrangler.jsonc`, and `package.json` in the repository.
2. Keep your existing `public/poland.geojson` from the previous deployment. It is **not** bundled in this update.
3. In Cloudflare Workers Builds, connect the repository and `main` branch, root `/`, build command blank, deploy command `npx wrangler deploy`.
4. Push changes to `main`. Workers Builds deploys automatically.
5. Test `/api/alerts.json` and confirm `verified: true` before relying on colours.

## Important live data limitation

The Worker fetches the official public RSO JSON feed documented at https://komunikaty.tvp.pl/Info/Integration. It expects a `newses` array (observed in third-party integration examples), and **requires explicit start and end validity fields**. These fields have not yet been confirmed from a successful live feed response in this environment. If the schema differs or validity is ambiguous, the endpoint returns HTTP 503 and the UI shows **data unavailable**. This is intentional: publication timestamps, stale notices, and cancellation messages must never be interpreted as an active alarm. The Worker does **not** yet integrate RCB separately. Do not describe this as verified live air-raid coverage until tested with actual messages.

A current RSO message is not proof that sirens are sounding. An empty list is not proof of physical safety. Follow official RCB/RSO alerts and local instructions.

## Files

- `public/index.html`: bilingual dashboard, map, clocks, settings.
- `public/poland.geojson`: bring forward from your existing repo (MIT geometry from https://github.com/ppatrzyk/polska-geojson).
- `src/worker.js`: RSO adapter, explicit validity checks, API endpoint.
- `tests/worker.test.js`: unit tests for active/expired/missing validity and drills.
- `wrangler.jsonc`: Cloudflare deployment.

Run `npm test` or `node --test tests/*.test.js` locally.

## Browser compatibility

Uses CSS Grid, SVG, XMLHttpRequest and Intl. Intended for Safari 15.4+, current Safari/Chrome and modern LG webOS browsers. No physical-device testing was possible here. Test on iPadOS 15.8.8, iOS Safari, Android Chrome, macOS Safari and LG webOS before treating compatibility as confirmed. `dialog` fallback is basic; adjust if older WebOS has issues.

## Credits

Alert data: RSO/TVP; geographic boundaries: ppatrzyk/polska-geojson (MIT). Independent civic information project, not affiliated with emergency authorities.

## License

MIT, see LICENSE.
