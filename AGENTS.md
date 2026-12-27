# AirBI

A web page that shows a Power BI report about the World Cup and lets a person control it with hand gestures, voice, or both. The main result is a 60 to 90 second demo video. The spec is the GitHub issue titled "Spec: control a World Cup Power BI report by gesture and voice".

## Run

The data needs Python 3.9 or later and no packages. Run these from the repo root:

- `python data/prepare.py` downloads the source, checks it and rewrites the CSV files in `data/`.
- `python -m unittest discover data` runs the data tests.

The report is built by hand in Power BI Desktop. Follow `docs/build-report.md`, which nobody has clicked through yet.

## Key decisions

- Power BI "embed for your organization" (user owns data). Every viewer needs access to the report, so this can't be the public demo.
- MediaPipe has no swipe gesture. Our control logic detects swipes from hand positions.
- Voice uses the browser's speech recognition, not Azure. It is free and needs no key.
- Gestures and voice must each work without the other.
- The Power BI workspace is named `AirBI`.
- The report's pages are Overview, Team record and Goals, in that order. The team filter uses table `Teams`, column `Team`.
- The main chart has the same rectangle on every page, so that one zoom fits all three. `docs/build-report.md` has the numbers.
- The report look comes from `docs/airbi-theme.json`, a Power BI theme. The pictures in `docs/images` are mock-ups, not screenshots.
- Data is `martj42/international_results` (CC0), cut down to World Cup matches. The source commit is pinned.
- Penalty shootouts count as draws. Own goals count for the team that gained them and for no scorer. `data/README.md` has every data rule.
- The public demo on GitHub Pages is planned after the video.

## Working rules

- Check current documentation before writing library or Power BI code.
- Ivan builds the report in Power BI Desktop. Give detailed, click-by-click steps and explain each formula.
- Let Ivan test each step before starting the next.
- Never open `.env` files. Ask before creating anything that costs money.

## Known problems

- The page can't click inside the report. It can only send commands through `powerbi-client`.
- The Fabric trial ends around 25 February 2027. After that, viewing the report needs a paid licence.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
