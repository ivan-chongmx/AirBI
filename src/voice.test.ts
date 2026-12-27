import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startVoice } from "./voice";

/** Stands in for the browser's speech recognition. */
class FakeRecognition {
  starts = 0;
  aborted = false;
  continuous = false;
  lang = "";
  onstart?: () => void;
  onresult?: (event: unknown) => void;
  onerror?: (event: unknown) => void;
  onend?: () => void;
  start() {
    this.starts++;
    this.onstart?.();
  }
  abort() {
    this.aborted = true;
    this.onerror?.({ error: "aborted" });
    this.onend?.();
  }
  results: { isFinal: boolean; 0: { transcript: string } }[] = [];
  hear(index: number, transcript: string, isFinal = true) {
    this.results[index] = { isFinal, 0: { transcript } };
    this.onresult?.({ resultIndex: index, results: this.results });
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.onend?.();
  }
}

let browser: FakeRecognition;
let sentences: string[];
let problems: string[];
let stop: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  browser = new FakeRecognition();
  sentences = [];
  problems = [];
  stop = startVoice(
    function () {
      return browser;
    } as never,
    () => {},
    (sentence) => sentences.push(sentence),
    (message) => problems.push(message),
  );
});
afterEach(() => {
  vi.useRealTimers();
});

test("it listens continuously for Australian English", () => {
  expect(browser).toMatchObject({ starts: 1, continuous: true, lang: "en-AU" });
});

test("only final results are passed on, and each one once", () => {
  browser.hear(0, "next", false);
  browser.hear(0, "next page");
  browser.hear(0, "next page");
  browser.hear(1, " next page");
  // Chrome may report from an earlier position again.
  browser.onresult?.({ resultIndex: 0, results: browser.results });
  expect(sentences).toEqual(["next page", " next page"]);
});

test("it listens again after silence, at most once a second", () => {
  browser.fail("no-speech");
  vi.advanceTimersByTime(900);
  expect(browser.starts).toBe(1);
  vi.advanceTimersByTime(200);
  expect(browser.starts).toBe(2);
  // A new session numbers its results from 0 again.
  browser.results = [];
  browser.hear(0, "reset");
  expect(sentences).toEqual(["reset"]);

  vi.advanceTimersByTime(60_000);
  browser.onend?.();
  vi.advanceTimersByTime(0);
  expect(browser.starts).toBe(3);
  expect(problems).toEqual([]);
});

test("turning it off stops for good, also between two sessions", () => {
  browser.onend?.();
  stop();
  browser.hear(0, "next page");
  vi.advanceTimersByTime(60_000);
  expect(browser).toMatchObject({ starts: 1, aborted: true });
  expect(sentences).toEqual([]);
  expect(problems).toEqual([]);
});

test.each([
  ["not-allowed", "blocked"],
  ["service-not-allowed", "blocked"],
  ["audio-capture", "No microphone"],
  ["network", "internet"],
  ["aborted", "another tab"],
  ["language-not-supported", "Australian English"],
])("%s stops it with one message", (error, words) => {
  browser.fail(error);
  vi.advanceTimersByTime(60_000);
  expect(browser.starts).toBe(1);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(words);
});
