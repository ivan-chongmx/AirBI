// @vitest-environment jsdom
import { AuthError, BrowserAuthError, PublicClientApplication, type AccountInfo } from "@azure/msal-browser";
import { expect, test, vi } from "vitest";
import { createSignIn, signInProblem } from "./sign-in";

test("silent sign-in uses the account chosen last and can ask for a new token", async () => {
  const account = (username: string) => ({ username }) as AccountInfo;
  const app = PublicClientApplication.prototype;
  let active: AccountInfo | null = null;
  vi.spyOn(app, "initialize").mockResolvedValue();
  vi.spyOn(app, "getAllAccounts").mockReturnValue([account("first"), account("second")]);
  vi.spyOn(app, "setActiveAccount").mockImplementation((chosen) => void (active = chosen));
  vi.spyOn(app, "getActiveAccount").mockImplementation(() => active);
  vi.spyOn(app, "loginPopup").mockResolvedValue({ accessToken: "a", account: account("second") } as never);
  const silent = vi.spyOn(app, "acquireTokenSilent").mockResolvedValue({ accessToken: "b" } as never);

  const id = "11111111-2222-3333-4444-555555555555";
  const signIn = await createSignIn({ tenantId: id, clientId: id, workspaceId: id, reportId: id });
  await signIn.openWindow();
  await signIn.getTokenSilently(true);
  expect(silent).toHaveBeenCalledWith(
    expect.objectContaining({ account: account("second"), forceRefresh: true }),
  );
});

test.each([
  [new BrowserAuthError("popup_window_error", ""), /blocked the sign-in window/],
  [new BrowserAuthError("timed_out", ""), /did not finish/],
  [new AuthError("invalid_request", "", "AADSTS9002326: Cross-origin token redemption"), /Single-page application/],
  [new AuthError("access_denied", "", "AADSTS65004: User declined to consent"), /permission/],
  [new AuthError("server_error", "", "AADSTS99999: Something else"), /AADSTS99999: Something else/],
])("%s says what to fix", (error, message) => {
  expect(signInProblem(error)).toMatch(message);
});
