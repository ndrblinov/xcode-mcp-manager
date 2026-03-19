// bridge_caller.ts
// Thin wrapper that routes tool calls through BridgeCallable with state injection.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import type { BridgeCallable } from "./bridge_interface.js";
import type { WorkspaceState } from "./workspace_state.js";
import type {
  XcodeToolName,
  ArgsOf,
  ToolsCallResult,
} from "@xcode-mcp-manager/type-xcode-mcpbridge";

// ---------------------------------------------------------------------------
// BridgeCaller
// ---------------------------------------------------------------------------

export class BridgeCaller {
  private bridge: BridgeCallable;
  private state:  WorkspaceState;

  constructor(bridge: BridgeCallable, state: WorkspaceState) {
    this.bridge = bridge;
    this.state  = state;
  }

  // -------------------------------------------------------------------------
  // Text extraction
  // -------------------------------------------------------------------------

  /**
   * Extract all text items from a ToolsCallResult content array.
   * Returns joined text or JSON.stringify fallback.
   */
  extractText(result: unknown): string {
    if (result === null || result === undefined) return "";
    const r = result as Partial<ToolsCallResult>;
    if (Array.isArray(r?.content)) {
      const parts = r.content
        .filter((c): c is { type: "text"; text: string } =>
          c.type === "text" && typeof (c as { text?: unknown }).text === "string"
        )
        .map(c => c.text);
      if (parts.length > 0) return parts.join("\n");
    }
    return JSON.stringify(result, null, 2);
  }

  // -------------------------------------------------------------------------
  // Untyped bridge calls (for bridge tools not covered by XcodeToolArgsMap)
  // -------------------------------------------------------------------------

  /**
   * Call a bridge tool, injecting tabIdentifier automatically.
   * Throws when no workspace is connected.
   */
  async call(
    name:      string,
    args:      Record<string, unknown> = {},
    timeoutMs: number = 60_000,
  ): Promise<string> {
    if (this.state.cachedTabId === null) {
      throw new Error("No workspace connected. Call workspace_connect first.");
    }
    const result = await this.bridge.call(
      "tools/call",
      { name, arguments: { ...args, tabIdentifier: this.state.cachedTabId } },
      timeoutMs,
    );
    return this.extractText(result);
  }

  /**
   * Call a bridge tool that does NOT require tabIdentifier
   * (XcodeListWindows, DocumentationSearch).
   */
  async callNoTab(
    name:      string,
    args:      Record<string, unknown> = {},
    timeoutMs: number = 30_000,
  ): Promise<string> {
    const result = await this.bridge.call(
      "tools/call",
      { name, arguments: args },
      timeoutMs,
    );
    return this.extractText(result);
  }

  // -------------------------------------------------------------------------
  // Typed bridge calls (for tools covered by XcodeToolArgsMap)
  // Provides compile-time argument type safety via ArgsOf<N>.
  // -------------------------------------------------------------------------

  /**
   * Type-safe variant of call() for tools listed in XcodeToolArgsMap.
   * The args parameter is constrained to ArgsOf<N>, preventing argument typos.
   * Injects tabIdentifier automatically; throws if no workspace is connected.
   */
  async typedCall<N extends XcodeToolName>(
    name:      N,
    args:      ArgsOf<N>,
    timeoutMs: number = 60_000,
  ): Promise<string> {
    return this.call(name, args as Record<string, unknown>, timeoutMs);
  }

  // -------------------------------------------------------------------------
  // Utility
  // -------------------------------------------------------------------------

  /** Expose waitForConnection from the underlying bridge. */
  waitForConnection(timeoutMs: number): Promise<void> {
    return this.bridge.waitForConnection(timeoutMs);
  }

  /** Probe the bridge liveness with a lightweight tools/list call. */
  async isAlive(): Promise<boolean> {
    try {
      await this.bridge.call("tools/list", undefined, 5_000);
      return true;
    } catch {
      return false;
    }
  }
}
