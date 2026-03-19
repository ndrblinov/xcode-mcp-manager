// types.ts
// Shared domain types for the MCP server layer.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

// ---------------------------------------------------------------------------
// Workspace descriptor returned to MCP callers
// ---------------------------------------------------------------------------

export interface WorkspaceInfo {
  id:        string;
  name:      string;
  path:      string;
  xcode_pid: number;
  active:    boolean;
}

// ---------------------------------------------------------------------------
// Raw window record parsed from the XcodeListWindows response
// ---------------------------------------------------------------------------

export interface WindowRecord {
  tabIdentifier:  string;
  workspacePath?: string;
  name?:          string;
  isActive?:      boolean;
  windowId?:      string;
}

// ---------------------------------------------------------------------------
// Typed MCP tool response shapes (what callers receive via JSON-RPC)
// These are serialised into the MCP content[].text field via ok().
// ---------------------------------------------------------------------------

/** Result shape returned by the workspace_list tool. */
export interface WorkspaceListResult {
  workspaces: WorkspaceInfo[];
  /** Populated when Xcode is not running or no project is open. */
  hint?: string;
}

/** Result shape returned by the workspace_connect tool on success. */
export interface WorkspaceConnectResult {
  connected:   true;
  workspace:   WorkspaceInfo;
  server_name: string;
  protocol:    string;
}

/** Result shape returned by the workspace_status tool. */
export interface WorkspaceStatusResult {
  connected:       boolean;
  workspace:       WorkspaceInfo | null;
  xcode_alive:     boolean;
  bridge_alive:    boolean;
  reconnect_count: number;
  uptime_seconds:  number;
}

/** Result shape returned by the workspace_disconnect tool. */
export interface WorkspaceDisconnectResult {
  disconnected: true;
}

/** A single entry in the windows_list tool result array. */
export interface WindowsListEntry {
  window_id:      string;
  workspace_path: string;
  tab_count:      number;
  is_active:      boolean;
}
