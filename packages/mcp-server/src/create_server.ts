// create_server.ts
// Factory that assembles a fully-configured MCP Server instance.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import { Server }              from "@modelcontextprotocol/sdk/server/index.js";
import type { BridgeCallable } from "./bridge_interface.js";
import { WorkspaceState }      from "./workspace_state.js";
import { BridgeCaller }        from "./bridge_caller.js";
import { registerToolHandlers } from "./tool_handlers.js";

// ---------------------------------------------------------------------------
// createServer
// ---------------------------------------------------------------------------

interface ServerHandle {
  server: Server;
  state:  WorkspaceState;
}

/**
 * Create and configure an MCP Server wired to the supplied bridge.
 *
 * The returned `server` is ready to be connected to a transport.
 * The returned `state` exposes the mutable workspace session for inspection.
 */
export function createServer(bridge: BridgeCallable): ServerHandle {
  const state  = new WorkspaceState();
  const caller = new BridgeCaller(bridge, state);

  // Track reconnect metrics via bridge events.
  bridge.on("connected", () => {
    state.reconnectCount++;
    state.connectedAt = Date.now();
  });

  // Watchdog stall logging is handled at the app layer; no-op here.
  bridge.on("update", () => {});

  const server = new Server(
    { name: "xcode-mcp-manager", version: "1.0.0" },
    { capabilities: { tools: {} } },
  );

  registerToolHandlers(server, caller, state);

  return { server, state };
}
