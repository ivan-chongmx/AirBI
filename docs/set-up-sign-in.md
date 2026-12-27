# Set up sign-in for the report

This guide was written from Microsoft's documentation on 27 December 2026. Nobody has clicked through it yet, so a button may have a different name or place.

It takes about 20 minutes. You need a work or school Microsoft account, and the report must already be published to the `AirBI` workspace.

You will collect four IDs. They are not passwords, but keep them out of the repo.

| Setting | What it is |
|---|---|
| `VITE_TENANT_ID` | Your organization in Microsoft Entra |
| `VITE_CLIENT_ID` | The app registration that lets the AirBI page ask you to sign in |
| `VITE_WORKSPACE_ID` | The Power BI workspace that holds the report |
| `VITE_REPORT_ID` | The report |

## 1. Register the app

Microsoft Entra is Microsoft's sign-in service. Registering an app tells it that the AirBI page is allowed to ask for your sign-in.

1. Open <https://entra.microsoft.com> and sign in with the account you use for Power BI.
2. In the left menu, select **Entra ID**, then **App registrations**.
3. Select **New registration**.
4. In **Name**, type `AirBI`.
5. Under **Supported account types**, choose **Single tenant only**. Only accounts in your organization can then sign in.
6. If the form shows a **Redirect URI** box, leave it empty. Step 2 sets it.
7. Select **Register**. The app's **Overview** page opens.
8. Copy **Application (client) ID** into a note. This is `VITE_CLIENT_ID`.
9. Copy **Directory (tenant) ID** into the note. This is `VITE_TENANT_ID`.

Don't create a client secret. The page runs in your browser, so it can't keep one.

## 2. Add the redirect address

After you sign in, Microsoft sends the answer to this address. It must match exactly.

1. On the app's page, under **Manage**, select **Authentication**.
2. On the **Redirect URI configuration** tab, select **Add Redirect URI**.
3. Select the **Single-page application** tile. Don't choose **Web**, because sign-in then fails.
4. In **Redirect URI**, type `http://localhost:5173/redirect.html`.
5. Leave any **Access tokens** and **ID tokens** boxes empty.
6. Select **Configure**.

## 3. Allow the app to read reports

1. Under **Manage**, select **API permissions**.
2. Select **Add a permission**.
3. On the **Microsoft APIs** tab, select **Power BI Service**.
4. Select **Delegated permissions**. The app then acts as you and sees only what you can see.
5. Open **Report** and tick **Report.Read.All**. Don't tick anything with "ReadWrite".
6. Select **Add permissions**.

You will accept this permission the first time you sign in. If Microsoft asks for an administrator's approval, an administrator of your organization must open this page and select **Grant admin consent**.

## 4. Find the workspace ID and report ID

1. Open <https://app.powerbi.com> and sign in with the same account.
2. Select **Workspaces**, then **AirBI**.
3. Select the report. Choose the item with the type **Report**, not **Semantic model**.
4. Look at the address in the browser. It has this form:

   `https://app.powerbi.com/groups/WORKSPACE-ID/reports/REPORT-ID/...`

5. Copy the ID between `/groups/` and `/reports/`. This is `VITE_WORKSPACE_ID`.
6. Copy the ID after `/reports/`, up to the next `/` or `?`. This is `VITE_REPORT_ID`.

If the address says `/groups/me/`, the report is in **My workspace**. Publish it to the `AirBI` workspace first.

## 5. Save the IDs

1. In VS Code, open the AirBI folder.
2. Right-click `.env.example` and select **Copy**, then paste it in the same folder.
3. Rename the copy to `.env.local`. Git ignores this file.
4. Replace the text after each `=` with the matching ID. Don't add quotes or spaces.
5. Save the file.

## 6. Try it

1. In VS Code, select **Terminal**, then **New Terminal**.
2. Type `npm install` and press Enter. You only need this the first time.
3. Type `npm run dev` and press Enter.
4. Open <http://localhost:5173/> in Chrome. Use `localhost`, not `127.0.0.1`.
5. Select **Sign in with Microsoft**, choose your account and accept the permission.
6. The sign-in window closes and the report appears.
7. Select **Next page** and **Previous page**. Then click a chart to check that the mouse still works.

## If something goes wrong

Some errors appear only inside the sign-in window. Look for the code that starts with `AADSTS`.

| What you see | What to do |
|---|---|
| The page says that settings are missing | Check the names and IDs in `.env.local`, then reload the page |
| The browser blocked the sign-in window | Select the pop-up icon in Chrome's address bar and allow pop-ups for this page |
| `AADSTS50011` | The redirect address is different. Repeat step 2 |
| `AADSTS9002326` | The redirect address is under **Web**. Remove it and repeat step 2 |
| `AADSTS700016` | Check `VITE_CLIENT_ID` and `VITE_TENANT_ID` |
| `AADSTS90002` | Check `VITE_TENANT_ID` |
| `AADSTS65001` or "Need admin approval" | An administrator must select **Grant admin consent**, as described in step 3 |
| The page says that the account does not have permission | Check that you can open the report in Power BI with the same account. Then repeat step 3. A Power BI administrator may also need to turn on the **Embed content in apps** tenant setting |
| The page says that Power BI could not find the report | Repeat step 4 |

## Sources

- [Register an app](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app)
- [Add a redirect address](https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-redirect-uri)
- [Sign in with MSAL](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/login-user)
- [Change Power BI permissions](https://learn.microsoft.com/en-us/power-bi/developer/embedded/change-permissions)
- [Embed a report for your organization](https://learn.microsoft.com/en-us/power-bi/developer/embedded/embed-organization-app)
- [Embed content in apps setting](https://learn.microsoft.com/en-us/fabric/admin/service-admin-portal-developer)
