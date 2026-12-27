/** The Report as the control logic sees it. It knows nothing about Power BI. */
export interface Report {
  /** Page names in order, without hidden pages. */
  readonly pages: readonly string[];
  /** Position in `pages`. It also follows page changes made with the mouse. */
  readonly currentPage: number;
  showPage(index: number): Promise<void>;
  /**
   * The team asked for last, or undefined for all teams. The next step starts from it.
   * The Report may still be working on it, so show the team from `onTeamChange` on screen instead.
   */
  readonly team: string | undefined;
  /** Filters every page to one team. Undefined clears the team. Calls take effect in order. */
  showTeam(team: string | undefined): Promise<void>;
}

/** The World Cup winners, in the order that "next team" uses. */
const winners = ["Brazil", "Germany", "Italy", "Argentina", "France", "Uruguay", "Spain", "England"];

/** Starts at the first winner when no team, or a team outside the list, is chosen. */
export function nextTeam(report: Report): Promise<void> {
  const position = report.team === undefined ? -1 : winners.indexOf(report.team);
  return report.showTeam(winners[(position + 1) % winners.length]);
}

export async function movePage(report: Report, step: 1 | -1): Promise<void> {
  const target = report.currentPage + step;
  if (target >= 0 && target < report.pages.length) await report.showPage(target);
}
