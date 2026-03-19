// index.ts
// Public API surface of @xcode-mcp-manager/mcp-server.
//
// Isolates the @modelcontextprotocol/sdk dependency behind a single workspace
// package so no other package references the SDK directly.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

export { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

export { createServer } from "./create_server.js";
