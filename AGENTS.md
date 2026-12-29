# AirBI

A web page that shows a Power BI report about the World Cup and lets a person control it with hand gestures, voice, or both. The main result is a 60 to 90 second demo video. The spec is the GitHub issue titled "Spec: control a World Cup Power BI report by gesture and voice".

## Run

Needs Node.js 24.

1. `npm install`
2. `npm run dev`
3. Open `http://localhost:5173/?standin` to try the page with a stand-in report. It needs no Microsoft account.
4. For the real report, follow `docs/set-up-sign-in.md`, then open `http://localhost:5173/`.

Checks: `npm run typecheck`, `npm test` and `npm run build`.

### Data and report

The data needs Python 3.9 or later and no packages. Run these from the repo root:

- `python data/prepare.py` downloads the source, checks it and rewrites the CSV files in `data/`.
- `python -m unittest discover data` runs the data tests.

The report is built by hand in Power BI Desktop. The map test in `docs/test-map.md` passed. Follow `docs/build-report.md` and save the project as `report/AirBI.pbip`. Ivan has clicked through sections 1 to 11 of that guide.

Two scripts make files for the report. Each needs Node, and `npm ci` in its own folder first:

- `node docs/map/make-map.mjs` makes the world map file.
- `node docs/look/make-pictures.mjs` draws the page backgrounds and mock-ups. It also needs Google Chrome.

## Key decisions

- Power BI "embed for your organization" (user owns data). Every viewer needs access to the report, so this can't be the public demo.
- MediaPipe has no swipe gesture. Our control logic detects swipes from the tips of the index and middle fingers, which must be straight. The distance is measured in palm sizes, so it works near and far from the camera.
- Voice uses the browser's speech recognition, not Azure. It is free and needs no key.
- Gestures and voice must each work without the other.
- The Power BI workspace is named `AirBI`.
- The report's pages are Overview, Team record and Goals, in that order. The team filter uses table `Teams`, column `Team`.
- The main visual has the same rectangle on every page, so that one zoom fits all three: left 376, top 24, width 880, height 495, on a 1280 by 720 page.
- The report looks like a printed atlas. The look comes from `docs/airbi-theme.json` and the `background-*.png` pictures in `docs/images`. The `mockup-*.png` pictures there are drawings, not screenshots.
- Power BI's built-in theme sets card styles under `"$id": "default"`, and those win over entries without an ID. Our theme repeats that ID for the cards. After a theme change, Ivan must import the file again.
- The maps use Power BI's Shape map with our own file, `docs/map/world-cup-teams.topojson`. It needs no key or map service, and it can show England, Scotland, Wales, Northern Ireland and countries that no longer exist. The shapes are from Natural Earth, public domain. The map is drawn at a tenth of its size around 0, 0, because Power BI would otherwise cut Alaska in half. Keep the projection on Mercator.
- The maps list countries from the table `Places`, which must never be linked to `Teams`. The team filter would hide every other country.
- The header has no page buttons. The web page changes the pages.
- Data is `martj42/international_results` (CC0), cut down to World Cup matches. The source commit is pinned.
- Penalty shootouts count as draws. Own goals count for the team that gained them and for no scorer. `data/README.md` has every data rule.
- The control logic in `src/controls.ts` drives the `Report` interface in `src/report.ts`. The Power BI adapter and the stand-in both implement it.
- `src/camera.ts` is the only file that knows MediaPipe. It mirrors the hand position, finds the fingertips, names the Pose and sends them to the control logic. The Swipe and Pose thresholds are at the top of `src/controls.ts`. The lowest score for a Pose is in `src/camera.ts`.
- A Pose counts after half a second and must be released before it counts again. The same pause follows a Swipe and a Pose.
- "Next team" steps through the eight winners in `src/report.ts`. With no team, or a team outside the eight, it goes to Brazil.
- `report.team` is the team asked for last, and the next step starts from it. The screen shows the team from `onTeamChange`, which runs when Power BI has accepted the filter.
- `src/phrases.ts` turns a finished sentence into a Command. The whole sentence must be a Phrase. `src/voice.ts` is the only file that knows the browser's speech recognition.
- `report.showTeam` doesn't check the name, so `src/phrases.ts` does. The 86 names come from `data/Teams.csv`, and the few other names people say, such as Holland, are in `src/phrases.ts`.
- "Show" and an unknown name of up to three words gives a message. "Show me" and an unknown name is ignored, and so is ordinary talk such as "show the results" or "show all teams". The words are listed in `ordinaryTalk` in `src/phrases.ts`. "Show me Argentina" works.
- "Show us" is ordinary talk and "show US" in capitals is the United States. Speech recognition decides which one it writes, so "show USA" is safer to say.
- The speech language is `en-AU`, because Ivan is in Australia. Chrome 159 could also download an on-device `en-AU` pack. The page doesn't use it, so audio may go to an online service.
- Chrome ends a speech session after silence. The page starts the next one, at most once a second. Any error except `no-speech` turns voice off with a message.
- A Phrase ignores the pause after a Gesture and doesn't start one. If a Gesture and a Phrase come together, both Commands run.
- The team is a report-level filter on table `Teams`, column `Team`. It is sent with the operation `Replace`, and `All` with no values clears it. `RemoveAll` would also remove other filters saved in the report. Filters are sent one at a time. One without an answer holds up the next for 5 seconds.
- The zoom is `view.zoomed` in `src/main.ts`. Set it to true or false for zoom in or out, and flip it for the victory sign. It stays the same when the page changes.
- The zoom is done in `src/style.css`. The frame changes size around the main chart, which is at 376, 24 and measures 880 by 495 on a 1280 by 720 page. Every report page must use that place and size.
- The zoom doesn't use `transform: scale()`. In a test with a frame from another site, scaling blurred a canvas drawing and resizing kept it sharp.
- `@mediapipe/tasks-vision` is fixed at 0.10.35. Versions from 1.0.0 send usage metrics to Google, and their README gives no way to turn that off.
- The page serves MediaPipe's wasm files and the model itself, so gestures need no internet.
- `src/models/gesture_recognizer.task` is Google's model (Apache 2.0, licence beside it). It comes from `https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task`. Its SHA-256 is `97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482`.
- Sign-in uses a pop-up window. MSAL version 5 needs `redirect.html` to hold its script and nothing else.
- The dev server always uses port 5173, because the redirect address in Microsoft Entra names it.
- The public demo on GitHub Pages is planned after the video.

## Working rules

- Check current documentation before writing library or Power BI code.
- Ivan builds the report in Power BI Desktop. Give detailed, click-by-click steps and explain each formula.
- Let Ivan test each step before starting the next.
- Never open `.env` files. Ask before creating anything that costs money.

## Next step

Issue #7: Ivan builds the full report on the branch `issue-7-report`. Sections 1 to 11 of `docs/build-report.md` are done. Section 12, publishing, is next. The published test report is named `AirBI test`, so publishing `AirBI` does not replace it. After publishing, Ivan puts the new report ID in `.env.local`. Then come the final check (#10) and the video (#11). Issue #19 waits until after the video.

## Known problems

- The page can't click inside the report. It can only send commands through `powerbi-client`.
- MSAL can't tell when the sign-in window is closed. The page asks the person to select the button again.
- `npm run build` copies the IDs from `.env.local` into `dist/`. Don't publish that build.
- Ivan tried the finger Swipes, the Poses and voice, and is happy with them. The 9 out of 10 count and the two-minute test for accidental Commands are still to do in issue #10.
- Ivan tried sign-in, page changes, the zoom, the team filter and the Shape map on the page with a small test report, and they work. Check them again with the full report.
- A team slicer on a page combines with the team filter. If they name different teams, the page is empty. A reset doesn't clear the slicer.
- A team that is not in the report's data is accepted by the filter and may leave the page empty. The simple test report only has Brazil, Germany, Italy and Argentina.
- Speech recognition may write a team name as another word, such as "whales" for Wales.
- Words said while Chrome starts the next speech session after silence are lost.
- Only one tab can listen at a time. Starting voice in a second tab may stop the first.
- A hand that rests as a closed fist for half a second counts as a reset.
- Moving a hand out of view sideways and fast counts as a Swipe.
- A Swipe now needs less travel than the first version did, so talking with open hands may change the page. Raise `distance` in `src/controls.ts` if it does.
- MediaPipe writes "INFO: Created TensorFlow Lite XNNPACK delegate for CPU" to the console as an error. It is harmless.
- The Fabric trial ends around 25 February 2027. After that, viewing the report needs a paid licence.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
