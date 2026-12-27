import teamsCsv from "../data/Teams.csv?raw";
import { reset, type View } from "./controls";
import { movePage, nextTeam, type Report } from "./report";

const commands = new Map<string, (report: Report, view: View) => Promise<void>>([
  ["next page", (report) => movePage(report, 1)],
  ["previous page", (report) => movePage(report, -1)],
  ["next team", (report) => nextTeam(report)],
  ["zoom in", async (_, view) => void (view.zoomed = true)],
  ["zoom out", async (_, view) => void (view.zoomed = false)],
  ["reset", reset],
]);

/** Lower case words without accents or punctuation. */
const plain = (text: string) =>
  text
    // In capitals it is the country. In small letters it is the word "us".
    .replace(/\bU\.?S(?=\W*$)/, "USA")
    .normalize("NFD")
    .replace(/[\p{M}'’.]/gu, "")
    .replaceAll("&", " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();

/** Speech recognition may write "USA" or "U S A", so team names are compared without spaces. */
const teamKey = (name: string) => plain(name).replaceAll(" ", "");

/** Each row starts with the team name. The first row holds the column names. */
const teams = teamsCsv
  .trim()
  .split("\n")
  .slice(1)
  .map((row) => row.split(",")[0]);

/** Other names that people say. */
const otherNames = {
  USA: "United States",
  "the US": "United States",
  "United States of America": "United States",
  America: "United States",
  Holland: "Netherlands",
  "Korea Republic": "South Korea",
  "Côte d'Ivoire": "Ivory Coast",
  Ireland: "Republic of Ireland",
  Türkiye: "Turkey",
  Czechia: "Czech Republic",
  "East Germany": "German DR",
  Bosnia: "Bosnia and Herzegovina",
  "Bosnia Herzegovina": "Bosnia and Herzegovina",
  Congo: "DR Congo",
  "Democratic Republic of Congo": "DR Congo",
  "Democratic Republic of the Congo": "DR Congo",
  "Cabo Verde": "Cape Verde",
  UAE: "United Arab Emirates",
};

const teamsByKey = new Map([
  ...teams.map((team) => [teamKey(team), team] as const),
  ...Object.entries(otherNames).map(([name, team]) => [teamKey(name), team] as const),
]);

/** Words that follow "show" in ordinary talk. */
const ordinaryTalk = new RegExp(
  `^(${[
    "me|us|you|them|him|her|it|this|that|these|those|a|an|my|our|your|their",
    "how|what|why|where|who|when|which|whose|whether|if",
    "of|up|off|in|on|at|to|for|from|with|and|here|there|again|only|just|not",
    "all|any|another|both|each|every|more|most|many|some|other|one|two|\\d+",
    "anyone|anything|everybody|everyone|people|someone|something",
    "goals|matches|results|teams|wins",
    "(the )?(next|previous|last|first|world cup)",
  ].join("|")})\\b`,
);

/**
 * Runs the Command when the whole sentence is a Phrase. `onPhrase` gets what was heard and the Command.
 * For an unknown team the Command is refused with a message. Any other sentence is ignored.
 */
export function runPhrase(
  sentence: string,
  report: Report,
  view: View,
  onPhrase: (phrase: string, command: Promise<void>) => void,
) {
  const words = plain(sentence);
  const heard = `"${sentence.trim()}"`;
  const command = commands.get(words);
  if (command) return onPhrase(heard, command(report, view));

  const name = /^show (?:me )?(.+)$/.exec(words)?.[1];
  if (!name) return;
  const team = teamsByKey.get(teamKey(name)) ?? teamsByKey.get(teamKey(name.replace(/^the /, "")));
  if (team) return onPhrase(heard, report.showTeam(team));

  // No team name has more than three words, so a longer sentence is ordinary talk.
  const rest = words.slice("show ".length);
  // "The" and a small letter, as in "the results", is ordinary talk too. A name has a capital letter.
  if (ordinaryTalk.test(rest) || /\bthe \p{Ll}/u.test(sentence) || rest.split(" ").length > 3) return;
  onPhrase(heard, Promise.reject(new Error(`No team in the report matches ${heard}. Nothing changed.`)));
}
