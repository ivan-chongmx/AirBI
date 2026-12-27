# AirBI

A web page that shows a Power BI report about the World Cup and lets a person control it with hand gestures, voice, or both. The main result is a 60 to 90 second demo video. The spec is the GitHub issue titled "Spec: control a World Cup Power BI report by gesture and voice".

## Run

The data needs Python 3.9 or later and no packages. Run these from the repo root:

- `python data/prepare.py` downloads the source, checks it and rewrites the CSV files in `data/`.
- `python -m unittest discover data` runs the data tests.

The report is built by hand in Power BI Desktop. Do the short `docs/test-map.md` first, then follow `docs/build-report.md`. Nobody has clicked through either one yet.

Two scripts make files for the report. Each needs Node, and `npm ci` in its own folder first:

- `node docs/map/make-map.mjs` makes the world map file.
- `node docs/look/make-pictures.mjs` draws the page backgrounds and mock-ups. It also needs Google Chrome.

## Key decisions

- Power BI "embed for your organization" (user owns data). Every viewer needs access to the report, so this can't be the public demo.
- MediaPipe has no swipe gesture. Our control logic detects swipes from hand positions.
- Voice uses the browser's speech recognition, not Azure. It is free and needs no key.
- Gestures and voice must each work without the other.
- The Power BI workspace is named `AirBI`.
- The report's pages are Overview, Team record and Goals, in that order. The team filter uses table `Teams`, column `Team`.
- The main visual has the same rectangle on every page, so that one zoom fits all three: left 376, top 24, width 880, height 495, on a 1280 by 720 page.
- The report looks like a printed atlas. The look comes from `docs/airbi-theme.json` and the `background-*.png` pictures in `docs/images`. The `mockup-*.png` pictures there are drawings, not screenshots.
- The maps use Power BI's Shape map with our own file, `docs/map/world-cup-teams.topojson`. It needs no key or map service, and it can show England, Scotland, Wales, Northern Ireland and countries that no longer exist. The shapes are from Natural Earth, public domain.
- The maps list countries from the table `Places`, which must never be linked to `Teams`. The team filter would hide every other country.
- The header has no page buttons. The web page changes the pages.
- Data is `martj42/international_results` (CC0), cut down to World Cup matches. The source commit is pinned.
- Penalty shootouts count as draws. Own goals count for the team that gained them and for no scorer. `data/README.md` has every data rule.
- The public demo on GitHub Pages is planned after the video.

## Working rules

- Check current documentation before writing library or Power BI code.
- Ivan builds the report in Power BI Desktop. Give detailed, click-by-click steps and explain each formula.
- Let Ivan test each step before starting the next.
- Never open `.env` files. Ask before creating anything that costs money.

## Known problems

- Microsoft's pages don't say whether Shape map works in a report embedded in our page. Test that before building the full report. The fallback is Azure Maps, in `docs/test-map.md`.
- The page can't click inside the report. It can only send commands through `powerbi-client`.
- The Fabric trial ends around 25 February 2027. After that, viewing the report needs a paid licence.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
