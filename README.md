# AirBI

Control a Power BI report with hand gestures, your voice, or both.

AirBI is a web page that shows a Power BI report about the FIFA World Cup, from 1930 to 2026. Swipe in front of a webcam to change the page, point up to choose the next team, or say "show Argentina". The webcam picture sits beside the report with the tracked hand points drawn on it.

<!-- Replace this picture with the demo video when it is recorded. -->
![Mock-up of the report's Overview page, with a world map shaded by goals](docs/images/mockup-overview.png)

*This is a mock-up of the report with the real numbers. The Power BI report and the demo video are still being made.*

## Controls

| Command | Gesture | Phrase |
|---|---|---|
| Next page | Swipe left | "Next page" |
| Previous page | Swipe right | "Previous page" |
| Next World Cup winner | Point up | "Next team" |
| Zoom in on the main chart | Victory sign | "Zoom in" |
| Zoom back out | Thumb down | "Zoom out" |
| Clear the team and the zoom | Closed fist | "Reset" |
| Choose any team | None | "Show Argentina", or any of the 86 teams |

Hold a pose for half a second. Gestures work without a microphone, and voice works without a camera.

## Try it without Power BI

You need [Node.js](https://nodejs.org) 24 and Chrome. This uses a simple stand-in report, so you don't need a Microsoft account.

1. Run `npm install`.
2. Run `npm run dev`.
3. Open <http://localhost:5173/?standin>.
4. Select **Start camera**, **Start voice** or both.

## Use the real report

You need Power BI Desktop, and a work or school Microsoft account that can publish to a Power BI workspace.

1. Build and publish the report with [docs/build-report.md](docs/build-report.md).
2. Register the app and add your IDs with [docs/set-up-sign-in.md](docs/set-up-sign-in.md).
3. Run `npm run dev` and open <http://localhost:5173/>.

## How it works

- **Report:** `powerbi-client` shows the report after a Microsoft sign-in. It uses a read-only permission and no secret key.
- **Gestures:** MediaPipe finds the hand and names the poses. It has no swipe, so AirBI detects swipes from the path of the fingertips.
- **Voice:** the browser's speech recognition turns speech into text. AirBI acts only when the whole sentence is a command, so you can talk normally while presenting.
- **Control logic:** the gesture and phrase rules don't depend on MediaPipe, the browser or Power BI, so they have automated tests.
- **Zoom:** the page can't click inside the report. To zoom, it enlarges the report's frame around the main chart.

The page is written in TypeScript with Vite, and has no UI framework.

## Privacy

Hand tracking runs in your browser, and the video is never uploaded. Chrome may send your voice to an online service to recognise the words. You turn both on and off with buttons.

## Tests

- `npm test` runs the page's tests.
- `npm run typecheck` checks the types.
- `python -m unittest discover data` runs the data tests. It needs Python 3.9 or later.

## Data and credits

- Match data is from [martj42/international_results](https://github.com/martj42/international_results), released under CC0. [data/README.md](data/README.md) lists the rules and corrections.
- Country shapes are from [Natural Earth](https://www.naturalearthdata.com), in the public domain.
- The hand model is Google's MediaPipe Gesture Recognizer, under Apache 2.0.

This project is not connected to FIFA.
