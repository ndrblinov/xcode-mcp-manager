#!/usr/bin/env node
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
/**
 * xcode-mcp-manager – MCP server entry point.
 *
 * Thin bootstrap: creates the bridge, hands it to createServer() from
 * @xcode-mcp-manager/mcp-server, then connects to stdio.  All business
 * logic lives in the mcp-server package.
 */

import { createServer, StdioServerTransport } from "@xcode-mcp-manager/mcp-server";
import { BridgeActor, Scheduler, Watchdog }   from "@xcode-mcp-manager/actor";

// ---------------------------------------------------------------------------
// Bridge singleton – created once, lives for the process lifetime.
// ---------------------------------------------------------------------------

const scheduler = new Scheduler();
const watchdog  = new Watchdog(() => {
  process.stderr.write("[xcode-mcp-manager] watchdog stall detected\n");
});

const bridge = new BridgeActor(scheduler, watchdog);

// ---------------------------------------------------------------------------
// MCP Server (all tool logic encapsulated in mcp-server package)
// ---------------------------------------------------------------------------

const { server } = createServer(bridge);

// ---------------------------------------------------------------------------
// Signal handling
// ---------------------------------------------------------------------------

process.on("SIGTERM", () => {
  bridge.hangup();
  process.exit(0);
});

process.on("SIGINT", () => {
  bridge.hangup();
  process.exit(0);
});

process.on("uncaughtException", (e: NodeJS.ErrnoException) => {
  if (e.code === "EPIPE") return;
  process.stderr.write(`[xcode-mcp-manager] uncaught: ${String(e)}\n`);
});

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------

// Start the bridge – polls for Xcode in the background immediately.
bridge.startUp();

// Connect the MCP server to stdio.
const transport = new StdioServerTransport();
await server.connect(transport);
