import "./style.css";
import { loadPowerBiReport } from "./power-bi-report";
import { movePage, type Report } from "./report";
import { readSettings } from "./settings";
import { createSignIn, signInProblem, wasReplaced } from "./sign-in";
import { loadStandInReport } from "./stand-in-report";

const byId = (id: string) => document.getElementById(id)!;
const container = byId("report");
const signInButton = byId("sign-in") as HTMLButtonElement;
const previousButton = byId("previous") as HTMLButtonElement;
const nextButton = byId("next") as HTMLButtonElement;

let report: Report | undefined;

const showStatus = (text: string) => (byId("status").textContent = text);
const showProblem = (text: string) => (byId("problem").textContent = text);
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function showPageNumber() {
  if (!report) return;
  showStatus(`Page ${report.currentPage + 1} of ${report.pages.length}: ${report.pages[report.currentPage]}`);
}

function useReport(loaded: Report | undefined) {
  report = loaded;
  previousButton.disabled = nextButton.disabled = !loaded;
  showPageNumber();
}

async function move(step: 1 | -1) {
  if (!report) return;
  try {
    await movePage(report, step);
    showProblem("");
  } catch (error) {
    console.error(error);
    showProblem("The page did not change. Try again.");
  }
}
previousButton.addEventListener("click", () => move(-1));
nextButton.addEventListener("click", () => move(1));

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
  useReport(loadStandInReport(container, showPageNumber));
} else {
  startPowerBi().catch((error) => {
    console.error(error);
    showStatus("The report is not loaded.");
    showProblem(errorText(error));
  });
}
