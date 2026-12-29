// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { createControls, type Pose } from "./controls";
import { nextTeam, type Report } from "./report";
import { loadStandInReport } from "./stand-in-report";

let report: Report;
let view: { zoomed: boolean };
let gestures: string[];
let controls: ReturnType<typeof createControls>;
let time: number;
let commands: Promise<void>[];

beforeEach(() => {
  report = loadStandInReport(document.createElement("div"), () => {}, () => {});
  view = { zoomed: false };
  gestures = [];
  commands = [];
  time = 1000;
  controls = createControls(report, view, (gesture, command) => {
    gestures.push(gesture);
    commands.push(command);
  });
});

type Point = [x: number, y: number];

/** Moves the hand in a straight line. The picture is 1.33 wide and 1 high, and x grows to the person's right. */
function moveHand([x1, y1]: Point, [x2, y2]: Point, ms: number, framesPerSecond = 30, pose?: Pose) {
  const frames = Math.round((ms / 1000) * framesPerSecond);
  for (let frame = 1; frame <= frames; frame++) {
    time += 1000 / framesPerSecond;
    const part = frame / frames;
    const at = { x: x1 + (x2 - x1) * part, y: y1 + (y2 - y1) * part };
    controls.readHand({ time, ...at, pose, fingers: { ...at, palmSize: 0.25 } });
  }
}

/** Turns the hand around a still wrist. An angle of 0 points up, and a positive angle leans to the person's right. */
function turnHand(from: number, to: number, ms: number, palmSize = 0.18, straight = true) {
  const frames = Math.round((ms / 1000) * 30);
  for (let frame = 1; frame <= frames; frame++) {
    time += 1000 / 30;
    const angle = ((from + ((to - from) * frame) / frames) * Math.PI) / 180;
    const along = (length: number) => ({
      x: 0.7 + length * palmSize * Math.sin(angle),
      y: 0.7 - length * palmSize * Math.cos(angle),
    });
    controls.readHand({ time, ...along(0.6), fingers: straight ? { ...along(2), palmSize } : undefined });
  }
}
const holdHand = (at: Point, ms: number, framesPerSecond?: number) => moveHand(at, at, ms, framesPerSecond);
const holdVictory = (ms: number, framesPerSecond?: number, at = right) =>
  moveHand(at, at, ms, framesPerSecond, "Victory sign");

const holdPose = (pose: Pose, ms: number) => moveHand(right, right, ms, 30, pose);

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

test.each([
  ["near the camera", 0.3],
  ["far from the camera", 0.1],
])("a flick of the fingers %s changes the page once, both ways", (_, palmSize) => {
  turnHand(20, 20, 500, palmSize);
  turnHand(20, -30, 200, palmSize);
  turnHand(-30, 20, 300, palmSize);
  turnHand(20, 20, 1500, palmSize);
  expect(gestures).toEqual(["Swipe left"]);

  turnHand(20, -20, 1500, palmSize);
  turnHand(-20, 30, 200, palmSize);
  expect(gestures).toEqual(["Swipe left", "Swipe right"]);
});

test("a small move the other way before a flick does not change its direction", () => {
  turnHand(0, 0, 500);
  turnHand(0, 25, 200);
  turnHand(25, -30, 200);
  expect(gestures).toEqual(["Swipe left"]);
});

test("small finger movements do nothing", () => {
  turnHand(0, 0, 500);
  for (let i = 0; i < 10; i++) {
    turnHand(-14, 14, 200);
    turnHand(14, -14, 200);
  }
  expect(gestures).toEqual([]);
});

test("a hand with bent fingers does not swipe", () => {
  turnHand(20, 20, 500, 0.18, false);
  turnHand(20, -40, 200, 0.18, false);
  expect(gestures).toEqual([]);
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

test("a victory sign zooms in, and a second one changes nothing", () => {
  holdVictory(700);
  expect(gestures).toEqual(["Victory sign"]);
  expect(view.zoomed).toBe(true);

  holdHand(right, 1300);
  holdVictory(700);
  expect(gestures).toEqual(["Victory sign", "Victory sign"]);
  expect(view.zoomed).toBe(true);
});

test("a thumb down zooms out and keeps the team, also when it closes to a fist", async () => {
  await report.showTeam("Italy");
  view.zoomed = true;
  holdPose("Thumb down", 700);
  holdPose("Closed fist", 1000);
  holdHand(right, 1500);
  expect(gestures).toEqual(["Thumb down"]);
  expect(view.zoomed).toBe(false);
  expect(report.team).toBe("Italy");

  holdPose("Thumb down", 700);
  expect(view.zoomed).toBe(false);
});

test.each([10, 15, 60])("a pose counts after half a second at %i frames per second", (framesPerSecond) => {
  holdVictory(450, framesPerSecond);
  expect(gestures).toEqual([]);
  holdVictory(200, framesPerSecond);
  expect(gestures).toEqual(["Victory sign"]);
});

test("one held pose zooms once", () => {
  holdVictory(5000);
  expect(gestures).toEqual(["Victory sign"]);
});

test("short poses do not add up", () => {
  for (let i = 0; i < 4; i++) {
    holdVictory(400);
    holdHand(right, 400);
  }
  expect(gestures).toEqual([]);
});

test("a pose that flickers for two frames is still one held pose", () => {
  for (let i = 0; i < 10; i++) {
    holdVictory(300);
    holdHand(right, 66);
  }
  expect(gestures).toEqual(["Victory sign"]);
});

test("an open palm that is misread as a victory sign now and then does nothing", () => {
  for (let i = 0; i < 20; i++) {
    holdVictory(33);
    holdHand(right, 200);
  }
  expect(gestures).toEqual([]);
});

test.each([15, 30, 60])("a used pose that is misread for 0.4 seconds does not count again at %i frames per second", (framesPerSecond) => {
  holdVictory(2000, framesPerSecond);
  holdHand(right, 400, framesPerSecond);
  holdVictory(2000, framesPerSecond);
  expect(gestures).toEqual(["Victory sign"]);
});

test("a pose held while the camera loses the hand for a moment is still one held pose", () => {
  holdVictory(2000);
  time += 150;
  holdVictory(2000);
  expect(gestures).toEqual(["Victory sign"]);
});

test("a pose from before the hand left does not count towards the next one", () => {
  holdVictory(400);
  time += 3000;
  holdVictory(400);
  expect(gestures).toEqual([]);
});

test("a hand that moves in a pose does not zoom until it stops", () => {
  moveHand([1.2, 0.5], [0.2, 0.5], 2000, 30, "Victory sign");
  expect(gestures).toEqual([]);
  holdVictory(700, 30, [0.2, 0.5]);
  expect(gestures).toEqual(["Victory sign"]);
});

test("a swipe made in a pose only changes the page", () => {
  holdVictory(300);
  moveHand(right, left, 300, 30, "Victory sign");
  holdVictory(800, 30, left);
  expect(gestures).toEqual(["Swipe left"]);
  expect(view.zoomed).toBe(false);
});

test("a pose must be held for half a second after the pause", () => {
  holdHand(right, 500);
  moveHand(right, left, 300);
  holdVictory(1500, 30, left);
  expect(gestures).toEqual(["Swipe left"]);
  holdVictory(400, 30, left);
  expect(gestures).toEqual(["Swipe left", "Victory sign"]);
});

test("a swipe straight after a pose does nothing", () => {
  holdVictory(600);
  moveHand(right, left, 300);
  holdHand(left, 1500);
  expect(gestures).toEqual(["Victory sign"]);
});

test("taking a held pose away sideways does not change the page", () => {
  holdVictory(3000);
  moveHand(right, left, 300, 30, "Victory sign");
  expect(gestures).toEqual(["Victory sign"]);
});

test("a misread open palm after a zoom does not block the next swipe", () => {
  holdVictory(700);
  for (let i = 0; i < 9; i++) {
    holdHand(right, 200);
    holdVictory(33);
  }
  moveHand(right, left, 300);
  expect(gestures).toEqual(["Victory sign", "Swipe left"]);
});

test("the zoom stays when the page changes", () => {
  holdVictory(700);
  holdHand(right, 1500);
  moveHand(right, left, 300);
  expect(report.currentPage).toBe(1);
  expect(view.zoomed).toBe(true);
});

test("pointing up steps through the eight winners, then starts again", () => {
  const seen: (string | undefined)[] = [];
  for (let i = 0; i < 9; i++) {
    holdPose("Point up", 700);
    seen.push(report.team);
    holdHand(right, 1500);
  }
  expect(seen).toEqual([
    "Brazil",
    "Germany",
    "Italy",
    "Argentina",
    "France",
    "Uruguay",
    "Spain",
    "England",
    "Brazil",
  ]);
});

test("one held point up moves one team", () => {
  holdPose("Point up", 5000);
  expect(report.team).toBe("Brazil");
});

test("the step after a team outside the eight is Brazil", async () => {
  await report.showTeam("Japan");
  await nextTeam(report);
  expect(report.team).toBe("Brazil");
});

test("the team stays when the page changes", () => {
  holdPose("Point up", 700);
  holdHand(right, 1500);
  moveHand(right, left, 300);
  expect(report.currentPage).toBe(1);
  expect(report.team).toBe("Brazil");
});

test("a closed fist clears the team and the zoom, and keeps the page", async () => {
  await report.showPage(2);
  await report.showTeam("Italy");
  view.zoomed = true;
  holdPose("Closed fist", 700);
  expect(gestures).toEqual(["Closed fist"]);
  expect(report.team).toBeUndefined();
  expect(view.zoomed).toBe(false);
  expect(report.currentPage).toBe(2);
});

test("poses on the way to another pose do nothing", () => {
  holdPose("Closed fist", 300);
  holdPose("Point up", 200);
  holdPose("Victory sign", 300);
  holdHand(right, 1000);
  expect(gestures).toEqual([]);
});

test("a held pose that is read as another one for a few frames still counts once", () => {
  for (let i = 0; i < 10; i++) {
    holdPose("Closed fist", 300);
    holdPose("Point up", 100);
  }
  expect(gestures).toEqual(["Closed fist"]);
});

test("dropping a victory sign through a fist does not reset the zoom", () => {
  holdPose("Victory sign", 700);
  holdPose("Closed fist", 1000);
  holdHand(right, 1000);
  expect(gestures).toEqual(["Victory sign"]);
  expect(view.zoomed).toBe(true);
});
