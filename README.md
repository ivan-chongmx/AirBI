# AirBI

Control a Power BI report with hand gestures, your voice, or both.

AirBI is a web page that shows a Power BI report about the FIFA World Cup. Swipe in front of a webcam to change the page, give a victory sign to zoom in on the main chart, or say "show Argentina" to see one team. You can present the report without touching the computer.

<!-- Replace this picture with the demo video when it is recorded. -->
![AirBI in the browser. The Power BI report shows Argentina's goals on a world map. Beside it, the webcam picture shows a person pointing up, with the tracked hand points drawn on the hand.](docs/images/airbi-overview-argentina.png)

*Pointing up chooses the next World Cup winner. The demo video is coming.*

## Controls

| Command | Gesture | Phrase |
|---|---|---|
| Next page | 👈 Swipe left | "Next page" |
| Previous page | 👉 Swipe right | "Previous page" |
| Next World Cup winner | ☝️ Point up | "Next team" |
| Zoom in on the main chart | ✌️ Victory sign | "Zoom in" |
| Zoom back out | 👎 Thumb down | "Zoom out" |
| Clear the team and the zoom | ✊ Closed fist | "Reset" |
| Choose any of the 86 teams | None | "Show Argentina" |

Keep your fingers straight when you swipe, and hold the other gestures for half a second. Gestures work without a microphone, and voice works without a camera.

## The report

The report covers all 23 men's World Cups from 1930 to 2026: 1,068 matches, 3,028 goals and 86 teams. Choosing a team filters all three pages.

| Page | What it answers |
|---|---|
| Overview | Which countries score the most, and how have goals per match changed? |
| Team record | How has a team done against each opponent and in each tournament? |
| Goals | Who are the top scorers, and when in a match do goals come? |

![The Team record page for Argentina. The map colours each opponent by whether Argentina won or lost more matches against it.](docs/images/airbi-team-record-argentina.png)

*The Team record page for Argentina. Blue means Argentina won more matches against that country, and red means it lost more.*

The Power BI project is in [report/](report), and the cleaned data is in [data/](data).

## Try it without a Microsoft account

This uses a simple stand-in report, so you can test the gestures and voice in a few minutes. You need [Node.js](https://nodejs.org) 24, Chrome on a computer, and a webcam or a microphone.

```
git clone https://github.com/ivan-chongmx/AirBI.git
cd AirBI
npm install
npm run dev
```

Open <http://localhost:5173/?standin>, then select **Start camera**, **Start voice** or both.

## How it works

- **Swipes.** MediaPipe finds the hand and names poses such as a closed fist, but it has no swipe. AirBI follows the tips of the index and middle fingers and measures their movement in palm sizes, so the same swipe counts near the camera and further away.
- **Accidental commands.** A pose counts once, after half a second, and must be released before it counts again. After each gesture the page ignores new ones for 1.2 seconds, so a returning hand doesn't undo the command.
- **Voice.** The browser's speech recognition turns speech into text. AirBI acts only when the whole sentence is a command, so you can talk while you present.
- **Zoom.** The page can't click inside a Power BI report. Every report page has its main chart in the same place, and the page enlarges the report's frame around it.
- **Sign-in.** The report loads through `powerbi-client` after a Microsoft sign-in, with a read-only permission and no secret key.
- **Testing.** The gesture and phrase rules don't depend on MediaPipe, the browser or Power BI, so automated tests cover them without a camera or an account.

The page is written in TypeScript with Vite and has no UI framework. Python prepares the data.

## Use the Power BI report

You need Power BI Desktop, and a work or school Microsoft account that can publish to a Power BI workspace.

1. Open `report/AirBI.pbip` in Power BI Desktop.
2. The report reads its data from `C:\Projects\AirBI\data`. If your copy is in another folder, change the three file paths under **Transform data**, **Data source settings**.
3. Select **Refresh**, then publish the report to your workspace.
4. Follow [docs/set-up-sign-in.md](docs/set-up-sign-in.md) to register the app and add your IDs.
5. Run `npm run dev` and open <http://localhost:5173/>.

To build the report from an empty file instead, follow [docs/build-report.md](docs/build-report.md).

## Limits

- Everyone who opens the real report needs a Microsoft account with access to it, so there is no public link.
- Gestures control the page, the team and the zoom. They can't select a point inside a chart.
- Talking with open hands in view of the camera may change the page, and a resting fist counts as a reset.

## Privacy

Hand tracking runs in your browser, and the video is never uploaded. Chrome may send your voice to an online service to recognise the words. The camera and the microphone are off until you start them.

## Tests

- `npm test` runs the page's tests.
- `npm run typecheck` checks the types.
- `python -m unittest discover data` runs the data tests. It needs Python 3.9 or later.

## Data and credits

- Match data is from [martj42/international_results](https://github.com/martj42/international_results), released under CC0. Penalty shootouts count as draws. [data/README.md](data/README.md) lists the other rules and corrections.
- Country shapes are from [Natural Earth](https://www.naturalearthdata.com), in the public domain.
- The hand model is Google's MediaPipe Gesture Recognizer, under Apache 2.0.

This project is not connected to FIFA.
