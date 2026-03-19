// tool_handlers.ts
// Registers tools/list and tools/call handlers on the MCP Server instance.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import { Server }                                      from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { TOOL_DEFINITIONS }                            from "./tool_definitions.js";
import { parseWindowsResponse, windowToWorkspace }     from "./window_parser.js";
import { ok, err }                                     from "./response.js";
import { checkXcodeVersion }                           from "./xcode_version.js";
import type { BridgeCaller }                           from "./bridge_caller.js";
import type { WorkspaceState }                         from "./workspace_state.js";
import type {
  WindowRecord,
  WorkspaceListResult,
  WorkspaceConnectResult,
  WorkspaceStatusResult,
  WorkspaceDisconnectResult,
  WindowsListEntry,
} from "./types.js";

// ---------------------------------------------------------------------------
// Registration entry point
// ---------------------------------------------------------------------------

export function registerToolHandlers(
  server: Server,
  caller: BridgeCaller,
  state:  WorkspaceState,
): void {
  // -------------------------------------------------------------------------
  // tools/list
  // -------------------------------------------------------------------------

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS,
  }));

  // -------------------------------------------------------------------------
  // tools/call
  // -------------------------------------------------------------------------

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params.name;
    const args     = (request.params.arguments ?? {}) as Record<string, unknown>;

    // Reject every tool call if the installed Xcode is below the minimum version.
    const versionCheck = await checkXcodeVersion();
    if (!versionCheck.ok) {
      return err(versionCheck.message);
    }

    try {
      switch (toolName) {

        // -------------------------------------------------------------------
        // Category A: Workspace Lifecycle
        // -------------------------------------------------------------------

        case "workspace_list": {
          await caller.waitForConnection(15_000).catch(() => {});

          let windows: WindowRecord[] = [];
          try {
            const raw = await caller.callNoTab("XcodeListWindows");
            windows   = parseWindowsResponse(raw);
          } catch {
            // Xcode not running or bridge not connected
          }

          if (windows.length === 0) {
            const result: WorkspaceListResult = {
              workspaces: [],
              hint: "Xcode is not running or no project is open. Open Xcode with a project first.",
            };
            return ok(result);
          }

          const result: WorkspaceListResult = {
            workspaces: windows.map((w, i) => windowToWorkspace(w, i)),
          };
          return ok(result);
        }

        case "workspace_connect": {
          const workspaceId = String(args["workspace_id"] ?? "auto");

          await caller.waitForConnection(30_000);

          const raw     = await caller.callNoTab("XcodeListWindows");
          const windows = parseWindowsResponse(raw);

          if (windows.length === 0) {
            return err("No Xcode windows found. Open a project in Xcode first.");
          }

          let target: WindowRecord | undefined;
          if (workspaceId === "auto") {
            target = windows.find(w => w.isActive) ?? windows[0];
          } else {
            target = windows.find(w => w.tabIdentifier === workspaceId) ?? windows[0];
          }

          if (!target) {
            return err(`Workspace "${workspaceId}" not found. Use workspace_list to see available workspaces.`);
          }

          state.cachedTabId     = target.tabIdentifier;
          state.activeWorkspace = windowToWorkspace(target, 0);

          const result: WorkspaceConnectResult = {
            connected:   true,
            workspace:   state.activeWorkspace,
            server_name: "xcrun mcpbridge",
            protocol:    "2024-11-05",
          };
          return ok(result);
        }

        case "workspace_status": {
          const uptime = state.connectedAt !== null
            ? Math.floor((Date.now() - state.connectedAt) / 1000)
            : 0;

          const bridgeAlive = await caller.isAlive();

          const result: WorkspaceStatusResult = {
            connected:       state.cachedTabId !== null,
            workspace:       state.activeWorkspace,
            xcode_alive:     bridgeAlive,
            bridge_alive:    bridgeAlive,
            reconnect_count: state.reconnectCount,
            uptime_seconds:  uptime,
          };
          return ok(result);
        }

        case "workspace_disconnect": {
          state.cachedTabId     = null;
          state.activeWorkspace = null;
          const result: WorkspaceDisconnectResult = { disconnected: true };
          return ok(result);
        }

        // -------------------------------------------------------------------
        // Category B: Build and Diagnostics
        // -------------------------------------------------------------------

        case "build": {
          const result = await caller.typedCall("BuildProject", {}, 300_000);
          return ok(result);
        }

        case "issues": {
          const extArgs: Record<string, unknown> = {};
          if (args["severity"]) extArgs["severity"] = args["severity"];
          if (args["glob"])     extArgs["glob"]     = args["glob"];
          if (args["pattern"])  extArgs["pattern"]  = args["pattern"];
          const result = await caller.call("XcodeListNavigatorIssues", extArgs);
          return ok(result);
        }

        case "build_log": {
          const extArgs: Record<string, unknown> = {};
          if (args["severity"]) extArgs["severity"] = args["severity"];
          if (args["glob"])     extArgs["glob"]     = args["glob"];
          if (args["pattern"])  extArgs["pattern"]  = args["pattern"];
          const result = await caller.call("GetBuildLog", extArgs);
          return ok(result);
        }

        // -------------------------------------------------------------------
        // Category C: Test Execution
        // -------------------------------------------------------------------

        case "test_run_all": {
          const result = await caller.typedCall("RunAllTests", {}, 600_000);
          return ok(result);
        }

        case "test_run_some": {
          const tests = args["tests"];
          if (!Array.isArray(tests) || tests.length === 0) {
            return err("tests parameter is required and must be a non-empty array.");
          }
          const testIdentifiers = (tests as Array<Record<string, unknown>>).map(t => {
            const target = t["target_name"] ?? t["targetName"] ?? "";
            const ident  = t["test_identifier"] ?? t["testIdentifier"] ?? "";
            return `${String(target)}/${String(ident)}`;
          });
          const result = await caller.typedCall("RunSomeTests", { testIdentifiers }, 600_000);
          return ok(result);
        }

        case "test_list": {
          const result = await caller.typedCall("GetTestList", {});
          return ok(result);
        }

        // -------------------------------------------------------------------
        // Category D: File Operations
        // -------------------------------------------------------------------

        case "file_read": {
          const path = args["path"];
          if (typeof path !== "string") return err("path is required.");
          const fileArgs: import("@xcode-mcp-manager/type-xcode-mcpbridge").XcodeReadArgs = { path };
          if (typeof args["offset"] === "number") fileArgs.startLine = args["offset"] as number;
          if (typeof args["limit"]  === "number") fileArgs.endLine   = (args["offset"] as number ?? 0) + (args["limit"] as number) - 1;
          const result = await caller.typedCall("XcodeRead", fileArgs);
          return ok(result);
        }

        case "file_write": {
          const path    = args["path"];
          const content = args["content"];
          if (typeof path    !== "string") return err("path is required.");
          if (typeof content !== "string") return err("content is required.");
          const result = await caller.typedCall("XcodeWrite", { path, content });
          return ok(result);
        }

        case "file_update": {
          const path      = args["path"];
          const oldString = args["old_string"];
          const newString = args["new_string"];
          if (typeof path      !== "string") return err("path is required.");
          if (typeof oldString !== "string") return err("old_string is required.");
          if (typeof newString !== "string") return err("new_string is required.");
          const updateArgs: Record<string, unknown> = { filePath: path, oldString, newString };
          if (typeof args["replace_all"] === "boolean") {
            updateArgs["replaceAll"] = args["replace_all"];
          }
          const result = await caller.call("XcodeUpdate", updateArgs);
          return ok(result);
        }

        case "file_remove": {
          const path = args["path"];
          if (typeof path !== "string") return err("path is required.");
          const removeArgs: Record<string, unknown> = { path };
          if (typeof args["delete_files"] === "boolean") removeArgs["deleteFiles"] = args["delete_files"];
          if (typeof args["recursive"]    === "boolean") removeArgs["recursive"]   = args["recursive"];
          const result = await caller.call("XcodeRM", removeArgs);
          return ok(result);
        }

        case "file_move": {
          const source = args["source"];
          const dest   = args["destination"];
          if (typeof source !== "string") return err("source is required.");
          if (typeof dest   !== "string") return err("destination is required.");
          const moveArgs: Record<string, unknown> = {
            sourcePath:      source,
            destinationPath: dest,
          };
          if (typeof args["overwrite"] === "boolean") moveArgs["overwriteExisting"] = args["overwrite"];
          const result = await caller.call("XcodeMV", moveArgs);
          return ok(result);
        }

        case "file_list": {
          const path = args["path"];
          if (typeof path !== "string") return err("path is required.");
          const listArgs: Record<string, unknown> = { path };
          if (typeof args["recursive"] === "boolean") listArgs["recursive"] = args["recursive"];
          if (Array.isArray(args["ignore"]))          listArgs["ignore"]    = args["ignore"];
          const result = await caller.call("XcodeLS", listArgs);
          return ok(result);
        }

        case "dir_make": {
          const path = args["path"];
          if (typeof path !== "string") return err("path is required.");
          const result = await caller.call("XcodeMakeDir", { directoryPath: path });
          return ok(result);
        }

        case "file_glob": {
          const pattern = typeof args["pattern"] === "string" ? args["pattern"] : "**/*";
          const globArgs: import("@xcode-mcp-manager/type-xcode-mcpbridge").XcodeGlobArgs = { pattern };
          if (typeof args["path"] === "string") globArgs.path = args["path"];
          const result = await caller.typedCall("XcodeGlob", globArgs);
          return ok(result);
        }

        case "file_grep": {
          const pattern = args["pattern"];
          if (typeof pattern !== "string") return err("pattern is required.");
          const grepArgs: import("@xcode-mcp-manager/type-xcode-mcpbridge").XcodeGrepArgs = { pattern };
          if (typeof args["path"]              === "string")  grepArgs.path          = args["path"];
          if (typeof args["glob"]              === "string")  grepArgs.glob          = args["glob"];
          if (typeof args["ignore_case"]       === "boolean") grepArgs.ignoreCase    = args["ignore_case"];
          if (typeof args["multiline"]         === "boolean") { /* XcodeGrepArgs has no multiline */ }
          if (typeof args["lines_before"]      === "number")  grepArgs.contextBefore = args["lines_before"] as number;
          if (typeof args["lines_after"]       === "number")  grepArgs.contextAfter  = args["lines_after"]  as number;
          if (typeof args["lines_context"]     === "number") {
            grepArgs.contextBefore = args["lines_context"] as number;
            grepArgs.contextAfter  = args["lines_context"] as number;
          }
          if (typeof args["head_limit"]        === "number")  grepArgs.maxMatches    = args["head_limit"]   as number;
          const result = await caller.typedCall("XcodeGrep", grepArgs);
          return ok(result);
        }

        // -------------------------------------------------------------------
        // Category E: Code Intelligence
        // -------------------------------------------------------------------

        case "snippet_run": {
          const sourceFilePath = args["source_file_path"];
          const codeSnippet    = args["code_snippet"];
          if (typeof sourceFilePath !== "string") return err("source_file_path is required.");
          if (typeof codeSnippet    !== "string") return err("code_snippet is required.");
          const snippetArgs: Record<string, unknown> = { sourceFilePath, codeSnippet };
          if (typeof args["timeout"] === "number") snippetArgs["timeout"] = args["timeout"];
          const timeoutMs = typeof args["timeout"] === "number"
            ? (args["timeout"] as number) * 1000 + 15_000
            : 135_000;
          const result = await caller.call("ExecuteSnippet", snippetArgs, timeoutMs);
          return ok(result);
        }

        case "preview_render": {
          const sourceFilePath = args["source_file_path"];
          if (typeof sourceFilePath !== "string") return err("source_file_path is required.");
          const previewArgs: Record<string, unknown> = { sourceFilePath };
          if (typeof args["preview_index"] === "number") {
            previewArgs["previewDefinitionIndexInFile"] = args["preview_index"];
          }
          if (typeof args["timeout"] === "number") previewArgs["timeout"] = args["timeout"];
          const timeoutMs = typeof args["timeout"] === "number"
            ? (args["timeout"] as number) * 1000 + 15_000
            : 135_000;
          const result = await caller.call("RenderPreview", previewArgs, timeoutMs);
          return ok(result);
        }

        case "issues_in_file": {
          const path = args["path"];
          if (typeof path !== "string") return err("path is required.");
          const result = await caller.call("XcodeRefreshCodeIssuesInFile", { filePath: path });
          return ok(result);
        }

        case "docs_search": {
          const query = args["query"];
          if (typeof query !== "string") return err("query is required.");
          const docsArgs: Record<string, unknown> = { query };
          if (Array.isArray(args["frameworks"])) docsArgs["frameworks"] = args["frameworks"];
          const result = await caller.callNoTab("DocumentationSearch", docsArgs);
          return ok(result);
        }

        // -------------------------------------------------------------------
        // Category F: Navigation
        // -------------------------------------------------------------------

        case "windows_list": {
          await caller.waitForConnection(15_000).catch(() => {});
          let windows: WindowRecord[] = [];
          try {
            const raw = await caller.callNoTab("XcodeListWindows");
            windows   = parseWindowsResponse(raw);
          } catch {
            // Not connected
          }
          const entries: WindowsListEntry[] = windows.map((w, i) => ({
            window_id:      w.tabIdentifier,
            workspace_path: w.workspacePath ?? "",
            tab_count:      1,
            is_active:      w.isActive ?? i === 0,
          }));
          return ok(entries);
        }

        default:
          return err(`Unknown tool: ${toolName}`);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      return err(message);
    }
  });
}
