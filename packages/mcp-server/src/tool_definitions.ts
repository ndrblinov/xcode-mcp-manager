// tool_definitions.ts
// Static tool schema definitions (24 tools, Categories A–F).
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import type { Tool } from "@modelcontextprotocol/sdk/types.js";

// ---------------------------------------------------------------------------
// All 24 tool definitions
// ---------------------------------------------------------------------------

export const TOOL_DEFINITIONS: Tool[] = [
  // --- Category A: Workspace Lifecycle ---
  {
    name:        "workspace_list",
    description: "Discovers all Xcode workspaces and projects currently open on this machine. Always available; no prior connection required.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name:        "workspace_connect",
    description: 'Connects the manager to a specific Xcode workspace. Use workspace_id "auto" to connect to the frontmost Xcode window automatically.',
    inputSchema: {
      type:       "object",
      properties: {
        workspace_id: {
          type:        "string",
          description: 'ID from workspace_list, or "auto" to pick the frontmost window.',
        },
      },
      required: ["workspace_id"],
    },
  },
  {
    name:        "workspace_status",
    description: "Reports the current connection state without making any changes.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name:        "workspace_disconnect",
    description: "Tears down the current workspace connection. Category B–F tools will return an error until workspace_connect is called again.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },

  // --- Category B: Build and Diagnostics ---
  {
    name:        "build",
    description: "Builds the connected workspace using the active scheme and waits until the build completes.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name:        "issues",
    description: "Lists issues currently visible in Xcode Issue Navigator.",
    inputSchema: {
      type:       "object",
      properties: {
        severity: { type: "string", description: "error | warning | remark" },
        glob:     { type: "string", description: "Filter by file path glob" },
        pattern:  { type: "string", description: "Filter by message regex" },
      },
      required: [],
    },
  },
  {
    name:        "build_log",
    description: "Returns the log from the current or most recently completed build.",
    inputSchema: {
      type:       "object",
      properties: {
        severity: { type: "string", description: "error | warning | remark" },
        glob:     { type: "string", description: "Filter by file path glob" },
        pattern:  { type: "string", description: "Filter by message or task regex" },
      },
      required: [],
    },
  },

  // --- Category C: Test Execution ---
  {
    name:        "test_run_all",
    description: "Runs all tests in the active scheme's active test plan and waits for completion.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name:        "test_run_some",
    description: "Runs a specific subset of tests by identifier.",
    inputSchema: {
      type:       "object",
      properties: {
        tests: {
          type:  "array",
          items: {
            type:       "object",
            properties: {
              target_name:     { type: "string" },
              test_identifier: { type: "string" },
            },
            required: ["target_name", "test_identifier"],
          },
          description: "Array of test specifier objects (target_name + test_identifier).",
        },
      },
      required: ["tests"],
    },
  },
  {
    name:        "test_list",
    description: "Lists all available tests from the active test plan.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },

  // --- Category D: File Operations ---
  {
    name:        "file_read",
    description: "Reads the contents of a file within the Xcode project organization.",
    inputSchema: {
      type:       "object",
      properties: {
        path:   { type: "string",  description: "Xcode project path, e.g. MyApp/Sources/ContentView.swift" },
        offset: { type: "integer", description: "Line number to start reading from" },
        limit:  { type: "integer", description: "Lines to read (default 600)" },
      },
      required: ["path"],
    },
  },
  {
    name:        "file_write",
    description: "Creates or overwrites a file in the Xcode project.",
    inputSchema: {
      type:       "object",
      properties: {
        path:    { type: "string", description: "Xcode project path" },
        content: { type: "string", description: "Full file content to write" },
      },
      required: ["path", "content"],
    },
  },
  {
    name:        "file_update",
    description: "Edits a file in the Xcode project by replacing an exact string.",
    inputSchema: {
      type:       "object",
      properties: {
        path:        { type: "string",  description: "Xcode project path" },
        old_string:  { type: "string",  description: "Exact text to find" },
        new_string:  { type: "string",  description: "Replacement text" },
        replace_all: { type: "boolean", description: "Replace every occurrence" },
      },
      required: ["path", "old_string", "new_string"],
    },
  },
  {
    name:        "file_remove",
    description: "Removes a file or directory from the Xcode project structure.",
    inputSchema: {
      type:       "object",
      properties: {
        path:         { type: "string",  description: "Xcode project path to remove" },
        delete_files: { type: "boolean", description: "Move underlying files to Trash (default true)" },
        recursive:    { type: "boolean", description: "Remove directories recursively" },
      },
      required: ["path"],
    },
  },
  {
    name:        "file_move",
    description: "Moves or renames a file or directory in the project navigator.",
    inputSchema: {
      type:       "object",
      properties: {
        source:      { type: "string",  description: "Source project path" },
        destination: { type: "string",  description: "Destination project path" },
        overwrite:   { type: "boolean", description: "Overwrite if destination exists" },
      },
      required: ["source", "destination"],
    },
  },
  {
    name:        "file_list",
    description: "Lists files and directories in the Xcode project structure at the given path.",
    inputSchema: {
      type:       "object",
      properties: {
        path:      { type: "string",  description: "Project path to browse" },
        recursive: { type: "boolean", description: "Recursively list all files (default true)" },
        ignore:    { type: "array",   items: { type: "string" }, description: "Skip files matching these patterns" },
      },
      required: ["path"],
    },
  },
  {
    name:        "dir_make",
    description: "Creates a directory or group in the Xcode project structure.",
    inputSchema: {
      type:       "object",
      properties: {
        path: { type: "string", description: "Project path for the directory to create" },
      },
      required: ["path"],
    },
  },
  {
    name:        "file_glob",
    description: "Finds files in the Xcode project structure matching wildcard patterns.",
    inputSchema: {
      type:       "object",
      properties: {
        pattern: { type: "string", description: "Glob pattern e.g. **/*.swift (default: **/*)" },
        path:    { type: "string", description: "Root directory to glob from" },
      },
      required: [],
    },
  },
  {
    name:        "file_grep",
    description: "Searches for text patterns in files within the Xcode project structure using regex.",
    inputSchema: {
      type:       "object",
      properties: {
        pattern:           { type: "string",  description: "Regex pattern to search for (required)" },
        path:              { type: "string",  description: "Root directory to search" },
        glob:              { type: "string",  description: "Restrict to files matching glob" },
        type:              { type: "string",  description: "Shortcut: swift, js, py, etc." },
        output_mode:       { type: "string",  description: "content | files_with_matches | count" },
        ignore_case:       { type: "boolean", description: "Case-insensitive matching" },
        multiline:         { type: "boolean", description: "Allow patterns to span lines" },
        lines_before:      { type: "integer", description: "Lines of context before match" },
        lines_after:       { type: "integer", description: "Lines of context after match" },
        lines_context:     { type: "integer", description: "Lines before and after match" },
        head_limit:        { type: "integer", description: "Stop after N results" },
        show_line_numbers: { type: "boolean", description: "Show line numbers (content mode)" },
      },
      required: ["pattern"],
    },
  },

  // --- Category E: Code Intelligence ---
  {
    name:        "snippet_run",
    description: "Builds and runs a snippet of code in the context of a specific source file.",
    inputSchema: {
      type:       "object",
      properties: {
        source_file_path: { type: "string",  description: "Xcode project path of the context file" },
        code_snippet:     { type: "string",  description: "Swift code snippet to execute" },
        timeout:          { type: "integer", description: "Seconds to wait (default 120)" },
      },
      required: ["source_file_path", "code_snippet"],
    },
  },
  {
    name:        "preview_render",
    description: "Builds and renders a SwiftUI Preview and waits until a snapshot is available.",
    inputSchema: {
      type:       "object",
      properties: {
        source_file_path: { type: "string",  description: "Xcode project path of the file with Preview" },
        preview_index:    { type: "integer", description: "Zero-based preview index in the file (default 0)" },
        timeout:          { type: "integer", description: "Seconds to wait (default 120)" },
      },
      required: ["source_file_path"],
    },
  },
  {
    name:        "issues_in_file",
    description: "Retrieves current compiler diagnostics for a file in the Xcode project.",
    inputSchema: {
      type:       "object",
      properties: {
        path: { type: "string", description: "Xcode project path" },
      },
      required: ["path"],
    },
  },
  {
    name:        "docs_search",
    description: "Searches Apple Developer Documentation using semantic matching.",
    inputSchema: {
      type:       "object",
      properties: {
        query:      { type: "string", description: "Search query" },
        frameworks: {
          type:  "array",
          items: { type: "string" },
          description: "Framework names to search in (all if omitted)",
        },
      },
      required: ["query"],
    },
  },

  // --- Category F: Navigation ---
  {
    name:        "windows_list",
    description: "Lists all current Xcode windows with workspace information.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
];
