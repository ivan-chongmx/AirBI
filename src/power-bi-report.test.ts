// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { service, type Embed } from "powerbi-client";
import { loadPowerBiReport } from "./power-bi-report";

const id = "11111111-2222-3333-4444-555555555555";
const settings = { tenantId: id, clientId: id, workspaceId: id, reportId: id };

const load = () =>
  loadPowerBiReport(document.createElement("div"), settings, {
    accessToken: "token",
    refreshToken: async () => null,
    onPageChange: () => {},
    onError: () => {},
  });

afterEach(() => vi.unstubAllGlobals());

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
  const handlers = new Map<string, (event: unknown) => void>();
  vi.spyOn(service.Service.prototype, "embed").mockReturnValue({
    on: (name: string, handler: (event: unknown) => void) => {
      handlers.set(name, handler);
      if (name === "loaded") handler({});
    },
    off: (name: string) => handlers.delete(name),
    getPages: async () => pages,
  } as unknown as Embed);
  const changeTo = (name: string) => handlers.get("pageChanged")!({ detail: { newPage: { name } } });
  return { pages, changeTo };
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
