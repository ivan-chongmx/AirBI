import { AuthError, BrowserAuthError } from "@azure/msal-browser";
import { expect, test } from "vitest";
import { signInProblem } from "./sign-in";

test.each([
  [new BrowserAuthError("popup_window_error", ""), /blocked the sign-in window/],
  [new BrowserAuthError("timed_out", ""), /did not finish/],
  [new AuthError("invalid_request", "", "AADSTS9002326: Cross-origin token redemption"), /Single-page application/],
  [new AuthError("access_denied", "", "AADSTS65004: User declined to consent"), /permission/],
  [new AuthError("server_error", "", "AADSTS99999: Something else"), /AADSTS99999: Something else/],
])("%s says what to fix", (error, message) => {
  expect(signInProblem(error)).toMatch(message);
});
