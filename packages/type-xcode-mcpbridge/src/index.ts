// index.ts
// Public API surface of @xcode-mcp-manager/type-xcode-mcpbridge.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

// ---------------------------------------------------------------------------
// MCP tools/call result content types
// ---------------------------------------------------------------------------
export type {
  ToolContentText,
  ToolContentImage,
  ToolContentResource,
  ToolContentItem,
  ToolsCallResult,
} from './tools.js';

// ---------------------------------------------------------------------------
// Xcode tool argument types and name/args utility types
// ---------------------------------------------------------------------------
export type {
  BuildProjectArgs,
  GetBuildLogArgs,
  XcodeListNavigatorIssuesArgs,
  RunAllTestsArgs,
  RunSomeTestsArgs,
  GetTestListArgs,
  XcodeReadArgs,
  XcodeWriteArgs,
  XcodeGrepArgs,
  XcodeGlobArgs,
  GetActiveFileContentArgs,
  GetProjectFilesArgs,
  GetSchemesArgs,
  GetSimulatorsArgs,
  GetXcodeVersionArgs,
  XcodeToolArgsMap,
  XcodeToolName,
  ArgsOf,
} from './xcode_tools.js';
