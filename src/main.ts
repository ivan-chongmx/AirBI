import "./style.css";
import { cameraProblem, startCamera } from "./camera";
import { createControls, reset, type View } from "./controls";
import { runPhrase } from "./phrases";
import { loadPowerBiReport } from "./power-bi-report";
import { movePage, nextTeam, type Report } from "./report";
import { readSettings } from "./settings";
import { createSignIn, signInProblem, wasReplaced } from "./sign-in";
import { loadStandInReport } from "./stand-in-report";
import { browserRecognition, startVoice } from "./voice";

const byId = (id: string) => document.getElementById(id)!;
const container = byId("report-frame");
const signInButton = byId("sign-in") as HTMLButtonElement;
const previousButton = byId("previous") as HTMLButtonElement;
const nextButton = byId("next") as HTMLButtonElement;
const teamButton = byId("next-team") as HTMLButtonElement;
const zoomButton = byId("zoom") as HTMLButtonElement;
const resetButton = byId("reset") as HTMLButtonElement;

const cameraButton = byId("camera") as HTMLButtonElement;
const cameraPicture = byId("camera-picture");

let report: Report | undefined;
let controls: ReturnType<typeof createControls> | undefined;

const view: View = {
  get zoomed() {
    return container.classList.contains("zoomed");
  },
  set zoomed(zoomed) {
    container.classList.toggle("zoomed", zoomed);
    zoomButton.textContent = zoomed ? "Zoom out" : "Zoom in";
  },
};

const showStatus = (text: string) => (byId("status").textContent = text);
const showProblem = (text: string) => (byId("problem").textContent = text);
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function showPageNumber() {
  if (!report) return;
  showStatus(`Page ${report.currentPage + 1} of ${report.pages.length}: ${report.pages[report.currentPage]}`);
}

const showTeam = (team: string | undefined) => (byId("team").textContent = team ?? "All teams");

function useReport(loaded: Report | undefined) {
  report = loaded;
  controls = loaded && createControls(loaded, view, showGesture);
  for (const button of [previousButton, nextButton, teamButton, zoomButton, resetButton]) button.disabled = !loaded;
  showPageNumber();
  // A new report starts without a team, whatever was chosen in the last one.
  byId("team").textContent = loaded ? "All teams" : "";
}

let lastCommand: Promise<void> | undefined;
async function showResult(command: Promise<void>) {
  const commanded = report;
  lastCommand = command;
  try {
    await command;
    // An earlier Command that finishes late must not clear a newer message.
    if (command === lastCommand) showProblem("");
  } catch (error) {
    console.error(error);
    // A command to a report that was loaded again has failed with the old report.
    if (report !== commanded) return;
    // Power BI rejects a page change with a plain object. Errors from our own code have a message to show.
    showProblem(error instanceof Error ? error.message : "The page did not change. Try again.");
  }
}
previousButton.addEventListener("click", () => report && showResult(movePage(report, -1)));
nextButton.addEventListener("click", () => report && showResult(movePage(report, 1)));
teamButton.addEventListener("click", () => report && showResult(nextTeam(report)));
zoomButton.addEventListener("click", () => (view.zoomed = !view.zoomed));
resetButton.addEventListener("click", () => report && showResult(reset(report, view)));

let gestureTimer: ReturnType<typeof setTimeout>;
function showGesture(gesture: string, command: Promise<void>) {
  byId("gesture").textContent = gesture;
  clearTimeout(gestureTimer);
  gestureTimer = setTimeout(() => (byId("gesture").textContent = ""), 2000);
  showResult(command);
}

let stopCamera: (() => void) | undefined;
const showCameraProblem = (text: string) => (byId("camera-problem").textContent = text);

function showCameraOff() {
  stopCamera = undefined;
  cameraPicture.hidden = true;
  cameraButton.textContent = "Start camera";
}

cameraButton.addEventListener("click", async () => {
  showCameraProblem("");
  if (stopCamera) {
    stopCamera();
    showCameraOff();
    return;
  }
  cameraButton.disabled = true;
  cameraButton.textContent = "Starting the camera";
  try {
    stopCamera = await startCamera(
      cameraPicture.querySelector("video")!,
      cameraPicture.querySelector("canvas")!,
      (hand) => controls?.readHand(hand),
      (message) => {
        showCameraOff();
        showCameraProblem(message);
      },
    );
    cameraPicture.hidden = false;
    cameraButton.textContent = "Stop camera";
  } catch (error) {
    console.error(error);
    showCameraOff();
    showCameraProblem(cameraProblem(error));
  }
  cameraButton.disabled = false;
});

const voiceButton = byId("voice") as HTMLButtonElement;
let stopVoice: (() => void) | undefined;
const showVoiceProblem = (text: string) => (byId("voice-problem").textContent = text);

function showVoiceState(text: string, listening = false) {
  byId("voice-state").textContent = text;
  byId("voice-state").classList.toggle("listening", listening);
}

function showVoiceOff() {
  stopVoice = undefined;
  showVoiceState("Voice is off.");
  voiceButton.textContent = "Start voice";
}

if (!browserRecognition) {
  voiceButton.disabled = true;
  showVoiceState("Voice is unavailable in this browser. Use Chrome on a computer.");
}

voiceButton.addEventListener("click", () => {
  showVoiceProblem("");
  if (stopVoice) {
    stopVoice();
    showVoiceOff();
    return;
  }
  voiceButton.textContent = "Stop voice";
  showVoiceState("Waiting for the microphone.");
  stopVoice = startVoice(
    browserRecognition!,
    () => showVoiceState("Listening", true),
    // A Phrase works during the pause after a Gesture and doesn't start one.
    (sentence) => report && runPhrase(sentence, report, view, showGesture),
    (message) => {
      showVoiceOff();
      showVoiceProblem(message);
    },
  );
});

async function startPowerBi() {
  const settings = readSettings(import.meta.env);
  const signIn = await createSignIn(settings);

  const askToSignIn = (label: string) => {
    signInButton.textContent = label;
    signInButton.hidden = false;
  };

  const load = async (accessToken: string) => {
    signInButton.hidden = true;
    useReport(undefined);
    showProblem("");
    showStatus("Loading the report.");
    try {
      const loaded = await loadPowerBiReport(container, settings, {
        accessToken,
        refreshToken: async () => {
          // MSAL's saved token may be the one that is about to expire.
          const token = await signIn.getTokenSilently(true);
          if (!token) {
            showProblem("Your sign-in is about to end. Sign in again to keep using the report.");
            askToSignIn("Sign in again");
          }
          return token;
        },
        onPageChange: showPageNumber,
        onTeamChange: showTeam,
        onError: showProblem,
      });
      useReport(loaded);
    } catch (error) {
      console.error(error);
      showStatus("The report is not loaded.");
      showProblem(errorText(error));
      askToSignIn("Sign in and load again");
    }
  };

  signInButton.addEventListener("click", async () => {
    showProblem("");
    showStatus("Finish signing in in the other window. If you closed it, select the sign-in button again.");
    let token: string;
    try {
      token = await signIn.openWindow();
    } catch (error) {
      if (wasReplaced(error)) return;
      console.error(error);
      if (report) showPageNumber();
      else showStatus("You are not signed in.");
      showProblem(signInProblem(error));
      return;
    }
    await load(token);
  });

  const token = await signIn.getTokenSilently();
  if (token) {
    await load(token);
  } else {
    showStatus("Sign in to see the report.");
    askToSignIn("Sign in with Microsoft");
  }
}

if (new URLSearchParams(location.search).has("standin")) {
  byId("stand-in-notice").hidden = false;
  useReport(loadStandInReport(container, showPageNumber, showTeam));
} else {
  startPowerBi().catch((error) => {
    console.error(error);
    showStatus("The report is not loaded.");
    showProblem(errorText(error));
  });
}
