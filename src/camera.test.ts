import { expect, test } from "vitest";
import { cameraProblem, toHandReading } from "./camera";

const handAt = (x: number, y: number) => Array.from({ length: 21 }, () => ({ x, y }));

test("a hand on the left of the camera's own picture is on the person's right", () => {
  const reading = toHandReading(5, handAt(0.25, 0.5), 2);
  expect(reading).toEqual({ time: 5, x: 1.5, y: 0.5 });
});

test.each([
  ["NotAllowedError", "blocked"],
  ["NotFoundError", "No camera"],
  ["NotReadableError", "Another program"],
  ["Error", "did not start"],
])("%s gets its own message", (name, words) => {
  expect(cameraProblem(Object.assign(new Error(), { name }))).toContain(words);
});
