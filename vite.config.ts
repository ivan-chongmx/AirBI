import { defineConfig } from "vite";

export default defineConfig({
  // docs/set-up-sign-in.md registers this port in the redirect address.
  server: { port: 5173, strictPort: true },
  build: { rolldownOptions: { input: ["index.html", "redirect.html"] } },
});
