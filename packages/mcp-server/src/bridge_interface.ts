// bridge_interface.ts
// Structural interface that any bridge implementation must satisfy.
// Kept dependency-free so mcp-server does not import from @xcode-mcp-manager/actor.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

// ---------------------------------------------------------------------------
// BridgeCallable
// ---------------------------------------------------------------------------

/**
 * Minimal surface of BridgeActor consumed by the MCP server layer.
 * BridgeActor satisfies this interface structurally; no import required.
 */
export interface BridgeCallable {
  /** Send a JSON-RPC method call to the bridge process. */
  call(method: string, params: unknown, timeoutMs?: number): Promise<unknown>;

  /** Resolve when the bridge reaches BRIDGE_CONNECTED state, reject after timeoutMs. */
  waitForConnection(timeoutMs: number): Promise<void>;

  /** Subscribe to lifecycle events emitted by the bridge. */
  on(event: "connected" | "update", handler: () => void): void;
}
