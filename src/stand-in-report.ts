import type { Report } from "./report";

const pages = ["Overview", "Team record", "Goals"];

/** Plain HTML pages for trying AirBI without a Microsoft account. */
export function loadStandInReport(
  container: HTMLElement,
  onPageChange: () => void,
  onTeamChange: (team: string | undefined) => void,
): Report {
  let currentPage = 0;
  let chosen: string | undefined;

  const render = () => {
    container.innerHTML = `
      <svg class="stand-in" viewBox="0 0 1280 720" role="img" aria-label="Stand-in page: ${pages[currentPage]}">
        <rect width="1280" height="720" fill="#eef0f3" />
        <text x="24" y="72" font-size="48" font-weight="600">${pages[currentPage]}</text>
        <text x="24" y="560" font-size="20">The real Power BI page will appear here. This page has no World Cup data.</text>
        <text x="24" y="620" font-size="32">${chosen ? `Team: ${chosen}` : "All teams"}</text>
        <g fill="#fff" stroke="#59636e">
          <rect x="376" y="24" width="880" height="495" />
          <rect x="24" y="104" width="328" height="415" />
        </g>
        <text x="400" y="68" font-size="24">Main chart of ${pages[currentPage]}</text>
        <path d="M448 480V300M576 480V240M704 480V340M832 480V180M960 480V220M1088 480V120M1216 480V160" stroke="#0b57d0" stroke-width="56" />
        <text x="48" y="148" font-size="24">Smaller charts</text>
      </svg>`;
  };
  render();

  return {
    pages,
    get currentPage() {
      return currentPage;
    },
    async showPage(index) {
      currentPage = index;
      render();
      onPageChange();
    },
    get team() {
      return chosen;
    },
    async showTeam(team) {
      chosen = team;
      render();
      onTeamChange(team);
    },
  };
}
