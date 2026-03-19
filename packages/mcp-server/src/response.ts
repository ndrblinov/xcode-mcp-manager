// response.ts
// MCP tool-result response helpers.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

// ---------------------------------------------------------------------------
// Success / error wrappers
// ---------------------------------------------------------------------------

/** Return OK-formatted text result for the MCP protocol. */
export function ok(obj: unknown): { content: Array<{ type: "text"; text: string }> } {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2),
      },
    ],
  };
}

/** Return error-formatted text result for the MCP protocol. */
export function err(msg: string): { content: Array<{ type: "text"; text: string }>; isError: true } {
  return { content: [{ type: "text" as const, text: msg }], isError: true };
}
