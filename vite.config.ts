import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { registerApi } from "./server/dev-api.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of ["MONGODB_URI", "ADMIN_PASSWORD"] as const) {
    if (env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), registerApi()],
  };
});
