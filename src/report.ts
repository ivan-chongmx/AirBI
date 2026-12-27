/** The Report as the control logic sees it. It knows nothing about Power BI. */
export interface Report {
  /** Page names in order, without hidden pages. */
  readonly pages: readonly string[];
  /** Position in `pages`. It also follows page changes made with the mouse. */
  readonly currentPage: number;
  showPage(index: number): Promise<void>;
}

export async function movePage(report: Report, step: 1 | -1): Promise<void> {
  const target = report.currentPage + step;
  if (target >= 0 && target < report.pages.length) await report.showPage(target);
}
