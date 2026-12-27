import type { Report } from "./report";

const pages = ["Overview", "Team record", "Goals"];

/** Plain HTML pages for trying AirBI without a Microsoft account. */
export function loadStandInReport(container: HTMLElement, onPageChange: () => void): Report {
  let currentPage = 0;

  const render = () => {
    container.innerHTML = `
      <article class="stand-in">
        <p>Stand-in report</p>
        <h2>${pages[currentPage]}</h2>
        <p>The real Power BI page will appear here. This page has no World Cup data.</p>
      </article>`;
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
