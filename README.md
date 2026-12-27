# Alert Horizon | Polska & Україна

Responsive, bilingual air-alert dashboard prototype for Poland and Ukraine, with four live world clocks.

## What is included
- Two equal desktop panels; stacked on small screens.
- Poland map by voivodeship, colour-coded from *validated* regional warning records.
- Ukrainian panel reserved for a future official data integration. No fictional statuses.
- Tampa, London, Poznań and Lviv clocks, with automatic daylight-saving offsets.
- System / light / dark themes and adjustable polling, saved in local storage.
- Inline base64 SVG gear icon and favicon, no JavaScript frameworks.
- MIT license.

## Important: prototype data adapter
The HTML expects `/api/alerts.json` with `{ "alerts": [{ "voivodeship": "podkarpackie", "powiat": "rzeszowski", "type": "air", "started_at": "2026-12-26T12:00:00+01:00" }] }`.

`server.py` is a conservative **experimental RSO XML adapter**. The RSO feed schema and validity fields have **not been verified against a successful live response** in this environment. It deliberately fails closed (shows unavailable, not safe) if it cannot parse/validate upstream data. It must be tested against real messages and cancellation semantics before relying on it. RSO alerts do not establish whether sirens are sounding. The dashboard is not an official warning system.

## Map geometry (required)
Download the MIT-licensed simplified GeoJSON from [ppatrzyk/polska-geojson](https://github.com/ppatrzyk/polska-geojson/blob/master/wojewodztwa/wojewodztwa-min.geojson) and save it alongside `index.html` as **`poland.geojson`**. The source host blocked downloads from the build environment, so this third-party file is not bundled. The app will explicitly report missing geometry until added. Verify that the source's region-name property matches one of `name`, `nazwa`, `NAME_1`, `wojewodztwo`, `JPT_NAZWA_` in the map reader, and adapt if needed.

## Run locally

    python3 server.py

Open `http://localhost:8000`. Python 3.9+ recommended. No pip dependencies.

For GitHub Pages, deploy the static files and configure an independently hosted JSON API: static GitHub Pages cannot run `server.py`. Change the URL `api/alerts.json` in `index.html` to your HTTPS endpoint, enable CORS on that endpoint, and validate response freshness. Do not publish unverified or stale records as live alerts.

## Browser support
Uses CSS Grid, SVG, XHR and Intl time zones; intended for Safari 15+, modern Safari/Chrome, and modern WebOS browsers. **Device-by-device testing is still required**, particularly WebOS and older Safari. The `<dialog>` settings element requires Safari 15.4+; a basic fallback is included.

## Sources and credits
- Official RSO integration guide: https://komunikaty.tvp.pl/Info/Integration
- RCB: https://www.gov.pl/web/rcb/komunikaty
- Poland GeoJSON: https://github.com/ppatrzyk/polska-geojson (MIT)
- Independent reference: https://github.com/casper-assistant-ai/alerty-pl

This project is not affiliated with Polish or Ukrainian authorities. Follow official emergency instructions and SMS alerts.

## License
MIT, see [LICENSE](LICENSE).
