// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import teamsCsv from "../data/Teams.csv?raw";
import { runPhrase } from "./phrases";
import type { Report } from "./report";
import { loadStandInReport } from "./stand-in-report";

let report: Report;
let view: { zoomed: boolean };
let heard: string[];
let commands: Promise<void>[];

beforeEach(async () => {
  report = loadStandInReport(document.createElement("div"), () => {}, () => {});
  view = { zoomed: false };
  heard = [];
  commands = [];
  await report.showPage(1);
  await report.showTeam("Brazil");
});

const say = (sentence: string) =>
  runPhrase(sentence, report, view, (phrase, command) => {
    heard.push(phrase);
    commands.push(command);
  });
const state = () => [report.currentPage, report.team, view.zoomed];

test("each Phrase runs its Command", async () => {
  say("next page");
  expect(state()).toEqual([2, "Brazil", false]);
  say("previous page");
  expect(state()).toEqual([1, "Brazil", false]);
  say("next team");
  expect(state()).toEqual([1, "Germany", false]);
  say("zoom in");
  say("zoom in");
  expect(state()).toEqual([1, "Germany", true]);
  say("zoom out");
  expect(state()).toEqual([1, "Germany", false]);
  say("zoom in");
  say("show Argentina");
  expect(state()).toEqual([1, "Argentina", true]);
  say("reset");
  expect(state()).toEqual([1, undefined, false]);
  expect(heard).toHaveLength(9);
  await Promise.all(commands);
});

test.each([" Next page.", "NEXT PAGE!", "next  page"])("%j counts as next page", (sentence) => {
  say(sentence);
  expect(report.currentPage).toBe(2);
  expect(heard).toEqual([`"${sentence.trim()}"`]);
});

test("every team in the data can be shown", () => {
  const teams = [...teamsCsv.matchAll(/^(.+),(?:TRUE|FALSE),/gm)].map((match) => match[1]);
  expect(teams).toHaveLength(86);
  for (const team of teams) {
    say(`Show ${team.toLowerCase()}.`);
    expect(report.team).toBe(team);
  }
});

test.each([
  ["show Curacao", "Curaçao"],
  ["show the Netherlands", "Netherlands"],
  ["show me Mexico", "Mexico"],
  ["show Trinidad & Tobago", "Trinidad and Tobago"],
  ["show Bosnia-Herzegovina", "Bosnia and Herzegovina"],
  ["show Bosnia", "Bosnia and Herzegovina"],
  ["show D.R. Congo", "DR Congo"],
  ["show D R Congo", "DR Congo"],
  ["show the Democratic Republic of the Congo", "DR Congo"],
  ["show Democratic Republic of Congo", "DR Congo"],
  ["show USA", "United States"],
  ["show the U.S.A.", "United States"],
  ["show the US", "United States"],
  ["Show US.", "United States"],
  ["show U.S.", "United States"],
  ["show America", "United States"],
  ["show Holland", "Netherlands"],
  ["show Côte d'Ivoire", "Ivory Coast"],
  ["show Korea Republic", "South Korea"],
  ["show Ireland", "Republic of Ireland"],
  ["show Türkiye", "Turkey"],
  ["show Czechia", "Czech Republic"],
  ["show East Germany", "German DR"],
  ["show Cabo Verde", "Cape Verde"],
  ["show UAE", "United Arab Emirates"],
])("%s shows %s", (sentence, team) => {
  say(sentence);
  expect(report.team).toBe(team);
});

test.each(["show Atlantis", "Show the Atlantis.", "show New Atlantis"])(
  "%s changes nothing and says so",
  async (sentence) => {
    say(sentence);
    expect(state()).toEqual([1, "Brazil", false]);
    expect(heard).toEqual([`"${sentence}"`]);
    await expect(commands[0]).rejects.toThrow(/No team .*Atlantis/);
  },
);

test.each([
  "",
  "show",
  "show me",
  "show us",
  "let's look at the next page",
  "next page please",
  "next page next page",
  "Next page. Zoom in.",
  "next page 2",
  "show me the next page",
  "show me Atlantis",
  "show the next page",
  "show you the results",
  "show that again",
  "show of hands",
  "show how they won",
  "show everyone what Argentina did in the final",
  "show the results",
  "Show the top scorers.",
  "show all teams",
  "show more detail",
  "show both teams",
  "show goals per match",
  "show off",
  "show which team won",
  "show in the chart",
  "show 1998",
  "show the World Cup",
  "Argentina",
  "I will show Argentina",
  "show Argentina and Brazil in the final",
  "we can zoom in",
  "reset the page",
])("%j does nothing and shows no message", (sentence) => {
  say(sentence);
  expect(state()).toEqual([1, "Brazil", false]);
  expect(heard).toEqual([]);
});
