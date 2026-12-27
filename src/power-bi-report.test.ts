// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { models, service, type Embed } from "powerbi-client";
import { loadPowerBiReport } from "./power-bi-report";
import { nextTeam } from "./report";

const id = "11111111-2222-3333-4444-555555555555";
const settings = { tenantId: id, clientId: id, workspaceId: id, reportId: id };

const onTeamChange = vi.fn();

const load = () =>
  loadPowerBiReport(document.createElement("div"), settings, {
    accessToken: "token",
    refreshToken: async () => null,
    onPageChange: () => {},
    onTeamChange,
    onError: () => {},
  });

afterEach(() => {
  vi.unstubAllGlobals();
  onTeamChange.mockClear();
});

test.each([
  [401, /sign in again/i],
  [403, /permission/],
  [404, /VITE_WORKSPACE_ID and VITE_REPORT_ID/],
  [500, /500/],
])("a %i answer from Power BI says what to fix", async (status, message) => {
  vi.stubGlobal("fetch", async () => new Response("", { status }));
  await expect(load()).rejects.toThrow(message);
});

test("a failed connection says to check the internet", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Failed to fetch");
  });
  await expect(load()).rejects.toThrow(/internet connection/);
});

test("a failed load removes the report that was there before", async () => {
  const reset = vi.spyOn(service.Service.prototype, "reset");
  vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
  await expect(load()).rejects.toThrow();
  expect(reset).toHaveBeenCalled();
});

/** Pages a, b and c, with a hidden page after a. Page b is open. */
function embedPages() {
  vi.stubGlobal("fetch", async () => Response.json({ embedUrl: "https://app.powerbi.com/reportEmbed" }));
  const page = (name: string, visibility: number, isActive = false) => ({
    name,
    displayName: `Page ${name}`,
    visibility,
    isActive,
    setActive: vi.fn(async () => {}),
  });
  const pages = [page("a", 0), page("hidden", 1), page("b", 0, true), page("c", 0)];
  /** Each filter waits here until the test answers it. */
  const filters: { sent: unknown[]; accept: () => void; refuse: (reason: unknown) => void }[] = [];
  const handlers = new Map<string, (event: unknown) => void>();
  vi.spyOn(service.Service.prototype, "embed").mockReturnValue({
    on: (name: string, handler: (event: unknown) => void) => {
      handlers.set(name, handler);
      if (name === "loaded") handler({});
    },
    off: (name: string) => handlers.delete(name),
    getPages: async () => pages,
    updateFilters: (...sent: unknown[]) =>
      new Promise<void>((accept, refuse) => filters.push({ sent, accept, refuse })),
  } as unknown as Embed);
  const changeTo = (name: string) => handlers.get("pageChanged")!({ detail: { newPage: { name } } });
  return { pages, changeTo, filters };
}

test("skips hidden pages, starts on the open page and follows the mouse", async () => {
  const { pages, changeTo } = embedPages();
  const report = await load();
  expect(report.pages).toEqual(["Page a", "Page b", "Page c"]);
  expect(report.currentPage).toBe(1);

  changeTo("a");
  expect(report.currentPage).toBe(0);
  changeTo("hidden");
  expect(report.currentPage).toBe(0);

  await report.showPage(2);
  expect(pages[3].setActive).toHaveBeenCalledOnce();
  expect(report.currentPage).toBe(2);
});

test("a late event from an earlier click does not undo a newer click", async () => {
  const { changeTo } = embedPages();
  const report = await load();
  changeTo("a");

  const first = report.showPage(1);
  const second = report.showPage(2);
  changeTo("b");
  expect(report.currentPage).toBe(2);
  changeTo("c");
  await Promise.all([first, second]);
  expect(report.currentPage).toBe(2);

  changeTo("a");
  expect(report.currentPage).toBe(0);
});

test("a failed page change goes back to the page that Power BI shows", async () => {
  const { pages, changeTo } = embedPages();
  pages[3].setActive.mockRejectedValue(new Error("no"));
  const report = await load();
  changeTo("a");

  const first = report.showPage(1);
  const second = report.showPage(2);
  changeTo("b");
  await first;
  await expect(second).rejects.toThrow("no");
  expect(report.currentPage).toBe(1);
});

/** Power BI's published format for a filter on one column. */
const teamFilter = (operator: string, values: string[]) => [
  models.FiltersOperations.Replace,
  [
    expect.objectContaining({
      $schema: expect.stringMatching(/schema#basic$/),
      filterType: 1,
      target: { table: "Teams", column: "Team" },
      operator,
      values,
    }),
  ],
];

test("a team is shown as chosen when Power BI has accepted the filter", async () => {
  const { filters } = embedPages();
  const report = await load();

  const chosen = report.showTeam("Brazil");
  await vi.waitFor(() => expect(filters).toHaveLength(1));
  expect(filters[0].sent).toEqual(teamFilter("In", ["Brazil"]));
  expect(onTeamChange).not.toHaveBeenCalled();

  filters[0].accept();
  await chosen;
  expect(onTeamChange.mock.calls).toEqual([["Brazil"]]);
});

test("quick steps and a reset reach Power BI one at a time and in order", async () => {
  const { filters } = embedPages();
  const report = await load();

  const commands = [nextTeam(report), nextTeam(report), report.showTeam(undefined)];
  for (const count of [1, 2, 3]) {
    await vi.waitFor(() => expect(filters).toHaveLength(count));
    filters[count - 1].accept();
  }
  await Promise.all(commands);
  expect(filters.map(({ sent }) => sent)).toEqual([
    teamFilter("In", ["Brazil"]),
    teamFilter("In", ["Germany"]),
    teamFilter("All", []),
  ]);
  expect(onTeamChange.mock.calls).toEqual([["Brazil"], ["Germany"], [undefined]]);
  expect(report.team).toBeUndefined();
});

test("a refused filter keeps the last accepted team and says what to check", async () => {
  const { filters } = embedPages();
  const report = await load();
  const first = report.showTeam("Brazil");
  await vi.waitFor(() => expect(filters).toHaveLength(1));
  filters[0].accept();
  await first;

  const second = report.showTeam("Germany");
  await vi.waitFor(() => expect(filters).toHaveLength(2));
  // Power BI rejects with a plain object.
  filters[1].refuse({ message: "invalid" });
  await expect(second).rejects.toThrow(/table named Teams with a column named Team/);
  expect(report.team).toBe("Brazil");
  expect(onTeamChange.mock.calls).toEqual([["Brazil"]]);
});

test("a refused filter does not stop a reset that is waiting", async () => {
  const { filters } = embedPages();
  const report = await load();
  const refused = expect(report.showTeam("Brazil")).rejects.toThrow();
  const reset = report.showTeam(undefined);
  await vi.waitFor(() => expect(filters).toHaveLength(1));
  filters[0].refuse({ message: "invalid" });
  await refused;
  await vi.waitFor(() => expect(filters).toHaveLength(2));
  filters[1].accept();
  await reset;
  expect(onTeamChange.mock.calls).toEqual([[undefined]]);
});

test("a filter that Power BI never answers holds up a reset for 5 seconds at most", async () => {
  const { filters } = embedPages();
  const report = await load();
  vi.useFakeTimers();
  try {
    report.showTeam("Brazil");
    const reset = report.showTeam(undefined);
    await vi.advanceTimersByTimeAsync(4900);
    expect(filters).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(filters.map(({ sent }) => sent)).toEqual([teamFilter("In", ["Brazil"]), teamFilter("All", [])]);
    filters[1].accept();
    await reset;
    expect(onTeamChange.mock.calls).toEqual([[undefined]]);
  } finally {
    vi.useRealTimers();
  }
});
