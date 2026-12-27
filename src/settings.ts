export interface Settings {
  tenantId: string;
  clientId: string;
  workspaceId: string;
  reportId: string;
}

const idPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function readSettings(env: Record<string, unknown>): Settings {
  const wrong: string[] = [];
  const read = (name: string) => {
    const value = String(env[name] ?? "").trim();
    if (!idPattern.test(value)) wrong.push(name);
    return value;
  };

  const settings = {
    tenantId: read("VITE_TENANT_ID"),
    clientId: read("VITE_CLIENT_ID"),
    workspaceId: read("VITE_WORKSPACE_ID"),
    reportId: read("VITE_REPORT_ID"),
  };
  if (wrong.length > 0) {
    throw new Error(
      `These settings are missing or are not valid IDs: ${wrong.join(", ")}. ` +
        "Copy .env.example to .env.local and fill them in. docs/set-up-sign-in.md shows where to find each one.",
    );
  }
  return settings;
}
