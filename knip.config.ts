import type { KnipConfig } from "knip";

const config: KnipConfig = {
  // classMembers: unused class methods/getters caught on every `pnpm lint`.
  // exports: unused named exports from entry files flagged across workspaces.
  // types: unused exported type aliases and interfaces flagged.
  include: ["classMembers", "exports", "types"],

  workspaces: {
    ".": {
      entry:   [],
      project: [],
    },
    "apps/xcode-mcp-manager": {
      project: ["src/**/*.ts"],
    },
    "packages/actor": {
      project: ["src/**/*.ts"],
      // BridgeActor.call and .waitForConnection are consumed through the
      // BridgeCallable structural interface; knip cannot trace structural
      // typing so these are false positives.
      ignoreMembers: ["call", "waitForConnection"],
    },
    "packages/mcp-server": {
      project: ["src/**/*.ts"],
    },
    "packages/bridge-updates": {
      project: ["src/**/*.ts"],
    },
    "packages/type-xcode-mcpbridge": {
      project: ["src/**/*.ts"],
    },
  },
};

export default config;
