// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { createControls } from "./controls";
import type { Report } from "./report";
import { loadStandInReport } from "./stand-in-report";

let report: Report;
let gestures: string[];
let controls: ReturnType<typeof createControls>;
let time: number;
let commands: Promise<void>[];

beforeEach(() => {
  report = loadStandInReport(document.createElement("div"), () => {});
  gestures = [];
  commands = [];
  time = 1000;
  controls = createControls(report, (gesture, command) => {
    gestures.push(gesture);
    commands.push(command);
  });
});

type Point = [x: number, y: number];

/** Moves the hand in a straight line. The picture is 1.33 wide and 1 high, and x grows to the person's right. */
function moveHand([x1, y1]: Point, [x2, y2]: Point, ms: number, framesPerSecond = 30) {
  const frames = Math.round((ms / 1000) * framesPerSecond);
  for (let frame = 1; frame <= frames; frame++) {
    time += 1000 / framesPerSecond;
    const part = frame / frames;
    controls.readHand({ time, x: x1 + (x2 - x1) * part, y: y1 + (y2 - y1) * part });
  }
}
const holdHand = (at: Point, ms: number, framesPerSecond?: number) => moveHand(at, at, ms, framesPerSecond);

const left: Point = [0.4, 0.5];
const right: Point = [0.9, 0.5];

test("a swipe left goes to the next page once, and a swipe right goes back once", async () => {
  holdHand(right, 500);
  moveHand(right, left, 300);
  holdHand(left, 2000);
  expect(gestures).toEqual(["Swipe left"]);
  expect(report.currentPage).toBe(1);

  moveHand(left, right, 300);
  holdHand(right, 2000);
  expect(gestures).toEqual(["Swipe left", "Swipe right"]);
  expect(report.currentPage).toBe(0);
  await Promise.all(commands);
});

test.each([10, 15, 60])("a swipe counts once at %i frames per second", (framesPerSecond) => {
  holdHand(right, 500, framesPerSecond);
  moveHand(right, left, 300, framesPerSecond);
  holdHand(left, 2000, framesPerSecond);
  expect(gestures).toEqual(["Swipe left"]);
});

test("bringing the hand back does not undo a swipe", () => {
  holdHand(right, 500);
  moveHand(right, left, 300);
  holdHand(left, 200);
  moveHand(left, right, 300);
  holdHand(right, 2000);
  expect(gestures).toEqual(["Swipe left"]);
});

test("a second swipe counts after the pause", () => {
  holdHand(right, 500);
  moveHand(right, left, 300);
  moveHand(left, right, 300);
  holdHand(right, 1500);
  moveHand(right, left, 300);
  expect(report.currentPage).toBe(2);
});

test("swiping past the first or last page does nothing", () => {
  holdHand(left, 500);
  moveHand(left, right, 300);
  expect(gestures).toEqual(["Swipe right"]);
  expect(report.currentPage).toBe(0);

  for (let i = 0; i < 3; i++) {
    holdHand(right, 1500);
    moveHand(right, left, 300);
    holdHand(left, 200);
    moveHand(left, right, 300);
  }
  expect(report.currentPage).toBe(2);
});

test("slow drifting does nothing", () => {
  holdHand([1.1, 0.5], 500);
  moveHand([1.1, 0.5], [0.1, 0.5], 2500);
  expect(gestures).toEqual([]);
});

test("mostly vertical motion does nothing", () => {
  holdHand([0.9, 0.1], 500);
  moveHand([0.9, 0.1], [0.5, 0.9], 300);
  expect(gestures).toEqual([]);
});

test("a hand coming into view from the side does nothing until it settles", () => {
  moveHand([1.3, 0.5], [0.8, 0.5], 250);
  holdHand([0.8, 0.5], 500);
  expect(gestures).toEqual([]);
});

test("a hand that leaves on one side and returns on the other does nothing", () => {
  holdHand(right, 500);
  time += 300;
  holdHand(left, 500);
  expect(gestures).toEqual([]);
});

test("a swipe counts when the camera loses the hand for a few frames", () => {
  holdHand(right, 500);
  moveHand(right, [0.8, 0.5], 66);
  time += 100;
  moveHand([0.55, 0.5], left, 100);
  expect(gestures).toEqual(["Swipe left"]);
});

test("tracking that jumps to the other hand does nothing", () => {
  holdHand(right, 500);
  holdHand(left, 1000);
  expect(gestures).toEqual([]);
});

test("a hidden tab does not join old and new hand positions", () => {
  holdHand(right, 500);
  time += 60_000;
  holdHand(left, 500);
  expect(gestures).toEqual([]);
});
