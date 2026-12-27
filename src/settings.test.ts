import { expect, test } from "vitest";
import { readSettings } from "./settings";

const id = "11111111-2222-3333-4444-555555555555";
const complete = {
  VITE_TENANT_ID: id,
  VITE_CLIENT_ID: id,
  VITE_WORKSPACE_ID: id,
  VITE_REPORT_ID: id,
};

test("reads all four IDs and ignores spaces around them", () => {
  expect(readSettings({ ...complete, VITE_REPORT_ID: ` ${id} ` })).toEqual({
    tenantId: id,
    clientId: id,
    workspaceId: id,
    reportId: id,
  });
});

test("names every setting that is missing or still a placeholder", () => {
  const env = { ...complete, VITE_CLIENT_ID: "your-client-id", VITE_REPORT_ID: undefined };
  expect(() => readSettings(env)).toThrow(/VITE_CLIENT_ID, VITE_REPORT_ID.*\.env\.local/);
});
