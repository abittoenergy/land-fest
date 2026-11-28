import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { registerApi } from "./server/dev-api";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.MONGODB_URI) process.env.MONGODB_URI = env.MONGODB_URI;

  return {
    plugins: [react(), registerApi()],
  };
});
