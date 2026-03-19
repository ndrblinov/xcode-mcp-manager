import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  outDir: "../../dist",
  // Bundle every dependency (workspace packages + @modelcontextprotocol/sdk)
  // into a single self-contained .mjs file so that `npm i xcode-mcp-manager`
  // installs a zero-runtime-dependency binary.
  noExternal: /.*/,
  // node_modules are bundled by default (skipNodeModulesBundle: false).
  // Suppress the inlineOnly advisory: we are intentionally producing a
  // zero-runtime-dependency binary where all deps are inlined.
  inlineOnly: false,
  // Node 22 ESM target – keeps native async/await, no shims needed.
  platform: "node",
  target: "node22",
  // Minify the output for a smaller published binary.
  // Oxc-based minifier (tsdown >= 0.10). The shebang at the top of
  // src/index.ts is preserved by rolldown before minification runs.
  minify: true,
});
