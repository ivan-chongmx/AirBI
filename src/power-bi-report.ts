import { factories, models, service, type Page, type Report as EmbeddedReport } from "powerbi-client";
import type { Report } from "./report";
import type { Settings } from "./settings";

interface Options {
  accessToken: string;
  /** Must return null instead of throwing. Power BI calls it before the token expires. */
  refreshToken: () => Promise<string | null>;
  onPageChange: () => void;
  onError: (message: string) => void;
}

const loadTimeout = 60_000;
const powerbi = new service.Service(factories.hpmFactory, factories.wpmpFactory, factories.routerFactory);

export async function loadPowerBiReport(
  container: HTMLElement,
  settings: Settings,
  { accessToken, refreshToken, onPageChange, onError }: Options,
): Promise<Report> {
  powerbi.reset(container);
  const embedUrl = await getEmbedUrl(settings, accessToken);

  const embedded = powerbi.embed(container, {
    type: "report",
    id: settings.reportId,
    embedUrl,
    accessToken,
    tokenType: models.TokenType.Aad,
    permissions: models.Permissions.Read,
    viewMode: models.ViewMode.View,
    settings: {
      panes: { filters: { visible: false }, pageNavigation: { visible: false } },
      // The zoom needs the page to fill the frame, whatever view the report was saved with.
      layoutType: models.LayoutType.Custom,
      customLayout: { displayOption: models.DisplayOption.FitToPage },
    },
    eventHooks: { accessTokenProvider: refreshToken },
  }) as EmbeddedReport;
  container.querySelector("iframe")?.setAttribute("title", "Power BI report");

  try {
    await waitUntilLoaded(embedded);
  } catch (error) {
    powerbi.reset(container);
    throw error;
  }
  embedded.off("error");
  embedded.on<models.IError>("error", ({ detail }) => onError(describe(detail)));

  const pages = (await embedded.getPages()).filter(
    (page) => page.visibility !== models.SectionVisibility.HiddenInViewMode,
  );
  let currentPage = Math.max(0, pages.findIndex((page) => page.isActive));
  let shownPage = currentPage;
  let requestedPage: number | undefined;

  embedded.on<{ newPage: Page }>("pageChanged", ({ detail }) => {
    const index = pages.findIndex((page) => page.name === detail.newPage.name);
    // A hidden page, such as a drill-through page, keeps the last visible position.
    if (index === -1) return;
    shownPage = index;
    // An event from an earlier click must not undo a newer one.
    if (requestedPage !== undefined && requestedPage !== index) return;
    currentPage = index;
    onPageChange();
  });

  return {
    pages: pages.map((page) => page.displayName),
    get currentPage() {
      return currentPage;
    },
    async showPage(index) {
      // Set before the page has changed, so that two quick clicks move two pages.
      currentPage = requestedPage = index;
      try {
        await pages[index].setActive();
      } catch (error) {
        if (requestedPage === index) {
          currentPage = shownPage;
          onPageChange();
        }
        throw error;
      } finally {
        if (requestedPage === index) requestedPage = undefined;
      }
    },
  };
}

async function getEmbedUrl({ workspaceId, reportId }: Settings, accessToken: string): Promise<string> {
  const response = await fetch(
    `https://api.powerbi.com/v1.0/myorg/groups/${workspaceId}/reports/${reportId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  ).catch(() => {
    throw new Error("Could not reach Power BI. Check the internet connection, then load the report again.");
  });

  if (response.ok) return (await response.json()).embedUrl;
  if (response.status === 401) {
    throw new Error("Power BI did not accept the sign-in. Sign in again with the account that owns the report.");
  }
  if (response.status === 403) {
    throw new Error(
      "This account does not have permission to open the report. Check its access to the workspace and the Report.Read.All permission.",
    );
  }
  if (response.status === 404) {
    throw new Error("Power BI could not find the report. Check VITE_WORKSPACE_ID and VITE_REPORT_ID in .env.local.");
  }
  throw new Error(`Power BI answered with error ${response.status}. Wait a minute, then load the report again.`);
}

function waitUntilLoaded(embedded: EmbeddedReport): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("The report did not load within a minute. Check the connection, then load it again.")),
      loadTimeout,
    );
    embedded.on("loaded", () => {
      clearTimeout(timer);
      resolve();
    });
    embedded.on<models.IError>("error", ({ detail }) => {
      clearTimeout(timer);
      reject(new Error(describe(detail)));
    });
  });
}

const describe = ({ message, detailedMessage }: models.IError) =>
  `Power BI reported a problem: ${detailedMessage || message}`;
