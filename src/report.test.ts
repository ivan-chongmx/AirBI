// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { movePage, type Report } from "./report";
import { loadStandInReport } from "./stand-in-report";

let container: HTMLElement;
let report: Report;
let pageChanges: number;

beforeEach(() => {
  container = document.createElement("div");
  pageChanges = 0;
  report = loadStandInReport(container, () => pageChanges++);
});

const heading = () => container.querySelector("text")?.textContent;

test("next and previous move one page", async () => {
  expect(heading()).toBe("Overview");
  await movePage(report, 1);
  expect(heading()).toBe("Team record");
  await movePage(report, -1);
  expect(heading()).toBe("Overview");
  expect(pageChanges).toBe(2);
});

test("previous does nothing on the first page", async () => {
  await movePage(report, -1);
  expect(heading()).toBe("Overview");
  expect(pageChanges).toBe(0);
});

test("next does nothing on the last page", async () => {
  await movePage(report, 1);
  await movePage(report, 1);
  await movePage(report, 1);
  expect(heading()).toBe("Goals");
  expect(pageChanges).toBe(2);
});
