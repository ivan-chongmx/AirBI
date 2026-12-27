import type { Report } from "./report";

const pages = ["Overview", "Team record", "Goals"];

/** Plain HTML pages for trying AirBI without a Microsoft account. */
export function loadStandInReport(container: HTMLElement, onPageChange: () => void): Report {
  let currentPage = 0;

  const render = () => {
    container.innerHTML = `
      <svg class="stand-in" viewBox="0 0 1280 720" role="img" aria-label="Stand-in page: ${pages[currentPage]}">
        <rect width="1280" height="720" fill="#eef0f3" />
        <text x="24" y="72" font-size="48" font-weight="600">${pages[currentPage]}</text>
        <text x="24" y="112" font-size="20">The real Power BI page will appear here. This page has no World Cup data.</text>
        <g fill="#fff" stroke="#59636e">
          <rect x="24" y="144" width="880" height="495" />
          <rect x="928" y="144" width="328" height="495" />
        </g>
        <text x="48" y="188" font-size="24">Main chart of ${pages[currentPage]}</text>
        <path d="M96 600V420M224 600V360M352 600V460M480 600V300M608 600V340M736 600V240M864 600V280" stroke="#0b57d0" stroke-width="56" />
        <text x="952" y="188" font-size="24">Smaller charts</text>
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
  };
}
