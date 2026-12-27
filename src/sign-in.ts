import { AuthError, PublicClientApplication } from "@azure/msal-browser";
import type { Settings } from "./settings";

const scopes = ["https://analysis.windows.net/powerbi/api/Report.Read.All"];

export async function createSignIn({ clientId, tenantId }: Settings) {
  const app = new PublicClientApplication({
    auth: {
      clientId,
      authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri: new URL("redirect.html", location.href).href,
    },
    // The default is one minute, which is short for a first sign-in with a phone check.
    system: { popupBridgeTimeout: 5 * 60_000 },
  });
  await app.initialize();

  return {
    /** Returns null when the person has to sign in through the window. */
    async getTokenSilently(forceRefresh = false): Promise<string | null> {
      const account = app.getActiveAccount();
      if (!account) return null;
      try {
        return (await app.acquireTokenSilent({ scopes, account, forceRefresh })).accessToken;
      } catch (error) {
        console.warn("Silent sign-in failed", error);
        return null;
      }
    },

    async openWindow(): Promise<string> {
      // MSAL can't tell when the window is closed, so a second click replaces the first attempt.
      const result = await app.loginPopup({
        scopes,
        prompt: "select_account",
        overrideInteractionInProgress: true,
      });
      app.setActiveAccount(result.account);
      return result.accessToken;
    },
  };
}

export const wasReplaced = (error: unknown) =>
  error instanceof AuthError && error.errorCode === "interaction_in_progress_cancelled";

export function signInProblem(error: unknown): string {
  const code = error instanceof AuthError ? error.errorCode : "";
  const text = error instanceof Error ? error.message : String(error);

  if (code === "popup_window_error" || code === "empty_window_error") {
    return "The browser blocked the sign-in window. Allow pop-ups for this page, then sign in again.";
  }
  if (code === "timed_out") {
    return "Sign-in did not finish in time. Sign in again. If the window showed an error, look it up in docs/set-up-sign-in.md.";
  }
  if (text.includes("AADSTS9002326")) {
    return "The redirect address is registered under the wrong platform. In Microsoft Entra, add it under Single-page application.";
  }
  if (text.includes("AADSTS65004") || code === "access_denied") {
    return "AirBI was not given permission to read the report. Sign in again and accept the request.";
  }
  return `Sign-in failed. Microsoft said: ${text}`;
}
