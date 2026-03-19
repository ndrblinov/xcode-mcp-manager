// workspace_state.ts
// Mutable runtime state for the currently connected workspace.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import type { WorkspaceInfo } from "./types.js";

// ---------------------------------------------------------------------------
// WorkspaceState
// ---------------------------------------------------------------------------

/** Holds all mutable session state shared between tool handlers. */
export class WorkspaceState {
  cachedTabId:     string | null        = null;
  activeWorkspace: WorkspaceInfo | null = null;
  reconnectCount   = 0;
  connectedAt:     number | null        = null;
}
