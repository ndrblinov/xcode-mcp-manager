// tools.ts
// Types for tools/call MCP method result content.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

// ---------------------------------------------------------------------------
// Tool call result content items
// ---------------------------------------------------------------------------

/** Plain-text content item inside a tool result. */
export interface ToolContentText {
  type: 'text';
  text: string;
}

/** Inline image content item (base64-encoded). */
export interface ToolContentImage {
  type:     'image';
  data:     string;
  mimeType: string;
}

/** Embedded resource reference inside a tool result. */
export interface ToolContentResource {
  type:     'resource';
  resource: {
    uri:       string;
    mimeType?: string;
    text?:     string;
    blob?:     string;
  };
}

/** Union of all content item shapes that can appear in a tool result. */
export type ToolContentItem = ToolContentText | ToolContentImage | ToolContentResource;

/** result block of the tools/call JSON-RPC response. */
export interface ToolsCallResult {
  /** One or more content items constituting the tool output. */
  content:  ToolContentItem[];
  /**
   * When true the tool itself considers this an error condition
   * (distinct from a JSON-RPC protocol error).
   */
  isError?: boolean;
}
