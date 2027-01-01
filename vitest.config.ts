import { defineConfig } from "vitest/config";
export default defineConfig({ resolve: { tsconfigPaths: true }, test: { environment: "edge-runtime", include: ["tests/**/*.test.{ts,tsx}"] } });
