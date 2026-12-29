import { expect, test } from "vitest";
import { cameraProblem, toHandReading } from "./camera";

const handAt = (x: number, y: number) => Array.from({ length: 21 }, () => ({ x, y }));

test("a hand on the left of the camera's own picture is on the person's right", () => {
  const reading = toHandReading(5, handAt(0.25, 0.5), 2);
  expect(reading).toEqual({ time: 5, x: 1.5, y: 0.5 });
});

/** An upright hand. The index and middle fingertips are at the given height, and up is a smaller y. */
function handWithTipsAt(tipY: number) {
  const points = handAt(0.5, 0.8);
  points[5] = { x: 0.55, y: 0.6 };
  points[9] = { x: 0.5, y: 0.6 };
  points[17] = { x: 0.45, y: 0.6 };
  points[6] = points[10] = { x: 0.5, y: 0.5 };
  points[8] = { x: 0.24, y: tipY };
  points[12] = { x: 0.26, y: tipY };
  return points;
}

test("straight fingers give the mirrored point between their tips and the palm size", () => {
  const { fingers } = toHandReading(5, handWithTipsAt(0.4), 2);
  expect(fingers?.x).toBeCloseTo(1.5);
  expect(fingers?.y).toBeCloseTo(0.4);
  expect(fingers?.palmSize).toBeCloseTo(0.2);
});

test("curled fingers are left out", () => {
  const points = handWithTipsAt(0.65);
  points[8].x = points[12].x = 0.5;
  expect(toHandReading(5, points, 2).fingers).toBeUndefined();
});

test.each([
  ["NotAllowedError", "blocked"],
  ["NotFoundError", "No camera"],
  ["NotReadableError", "Another program"],
  ["Error", "did not start"],
])("%s gets its own message", (name, words) => {
  expect(cameraProblem(Object.assign(new Error(), { name }))).toContain(words);
});

test.each([
  ["Victory", 0.9, "Victory sign"],
  ["Victory", 0.4, undefined],
  ["Thumb_Down", 0.9, "Thumb down"],
  ["Pointing_Up", 0.9, "Point up"],
  ["Closed_Fist", 0.9, "Closed fist"],
  ["Open_Palm", 0.9, undefined],
  ["None", 0.9, undefined],
])("the shape %s with a score of %d gives the pose %s", (categoryName, score, pose) => {
  expect(toHandReading(5, handAt(0.5, 0.5), 1, { categoryName, score }).pose).toBe(pose);
});
