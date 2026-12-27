# Alert Horizon | Polska & Україна

Bilingual responsive dashboard for Poland and Ukraine, with four world clocks. MIT licensed.

## Deploy

Connect the repository to Cloudflare Workers Builds (`main`, root `/`, deploy command `npx wrangler deploy`). Push changes to `main` to redeploy.

## RSO API integration

`src/worker.js` reads the official public RSO JSON feed and maps its `newses`, `valid_from`, `valid_to`, `provinces`, `title`, `shortcut`, and `content` fields. Timestamps without an offset are interpreted as **Europe/Warsaw**. Records are filtered by validity. An RCB cancellation message suppresses earlier air alerts in its voivodeship; this is conservative at voivodeship level because powiat coverage is free text. RSO is not a confirmed real-time siren-state feed.

The `/api/alerts.json` endpoint returns normalized `alerts` and `verified: true` when the upstream schema is readable. HTTP 503 means the source or schema is unavailable. `rso_alarm` is *not* treated as an air-raid classification: it is used for multiple types of notices.

**Important:** An RSO validity interval is the publication's validity, not proof that a physical siren is sounding. A voivodeship-wide cancellation may not describe every powiat's status; use official alerts in emergencies. The Worker does not yet aggregate the separate RCB site. Further live validation and end-to-end browser testing are required.

## Files

- `public/index.html`: responsive map and clocks, unchanged in this patch.
- `public/poland.geojson`: retain your existing map file; not included here.
- `src/worker.js`: RSO schema and cancellation parser.
- `tests/worker.test.js`: parsing, Warsaw timezone and cancellation tests.

Run `node --test tests/*.test.js` locally.

## Credits

Alert data: [RSO / TVP](https://komunikaty.tvp.pl/Info/Integration). Geography: [ppatrzyk/polska-geojson](https://github.com/ppatrzyk/polska-geojson) (MIT). Not an official emergency warning service.

## License

MIT, see `LICENSE`.
