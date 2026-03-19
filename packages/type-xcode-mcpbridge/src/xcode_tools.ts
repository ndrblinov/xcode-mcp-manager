// xcode_tools.ts
// Argument types for every Xcode MCP tool exposed by xcrun mcpbridge,
// plus the discriminated map and utility types for compile-time safety.
//
// All tool names and argument shapes are derived from the
// live tools/list output visible in xcode_mcp.sh.

// ---------------------------------------------------------------------------
// BuildProject
// ---------------------------------------------------------------------------

/** Arguments for the BuildProject tool. All fields are optional. */
export interface BuildProjectArgs {
  /** Build configuration, e.g. "Debug" or "Release". Default: active scheme. */
  configuration?: string;
  /** Specific scheme to build. Default: currently selected scheme in Xcode. */
  scheme?:        string;
  /** Destination specifier, e.g. "platform=iOS Simulator,name=iPhone 16". */
  destination?:   string;
}

// ---------------------------------------------------------------------------
// GetBuildLog
// ---------------------------------------------------------------------------

/** Arguments for the GetBuildLog tool. */
export interface GetBuildLogArgs {
  /**
   * When true, warnings are included in the returned log.
   * Default: false (errors only).
   */
  includeWarnings?: boolean;
  /**
   * When true, informational notes are included.
   * Default: false.
   */
  includeNotes?:    boolean;
  /**
   * Limit the number of log entries returned.
   * Default: all entries.
   */
  maxEntries?:      number;
}

// ---------------------------------------------------------------------------
// XcodeListNavigatorIssues
// ---------------------------------------------------------------------------

/** Arguments for XcodeListNavigatorIssues. No required arguments. */
export type XcodeListNavigatorIssuesArgs = Record<string, never>;

// ---------------------------------------------------------------------------
// RunAllTests
// ---------------------------------------------------------------------------

/** Arguments for RunAllTests. All fields are optional. */
export interface RunAllTestsArgs {
  /** Target test plan name (if project has multiple plans). */
  testPlan?:    string;
  /** Skip building before running. Default: false. */
  skipBuild?:   boolean;
  /** Destination specifier, e.g. "platform=iOS Simulator,name=iPhone 16". */
  destination?: string;
}

// ---------------------------------------------------------------------------
// RunSomeTests
// ---------------------------------------------------------------------------

/** Arguments for RunSomeTests. At least one identifier must be provided. */
export interface RunSomeTestsArgs {
  /**
   * Array of test identifiers in the form "ClassName/methodName" or
   * "TargetName/ClassName/methodName".
   */
  testIdentifiers: string[];
  /** Skip building before running. Default: false. */
  skipBuild?:      boolean;
  /** Destination specifier. */
  destination?:    string;
}

// ---------------------------------------------------------------------------
// GetTestList
// ---------------------------------------------------------------------------

/** Arguments for GetTestList. All fields are optional. */
export interface GetTestListArgs {
  /** Filter by test target name. */
  targetName?:  string;
  /** Filter by class name prefix. */
  classPrefix?: string;
}

// ---------------------------------------------------------------------------
// XcodeRead
// ---------------------------------------------------------------------------

/** Arguments for XcodeRead (read a file from the open workspace). */
export interface XcodeReadArgs {
  /** Absolute path to the file within the Xcode project/workspace. */
  path:       string;
  /** 1-based start line; omit to read from the beginning. */
  startLine?: number;
  /** 1-based end line (inclusive); omit to read to the end of file. */
  endLine?:   number;
}

// ---------------------------------------------------------------------------
// XcodeWrite
// ---------------------------------------------------------------------------

/**
 * Arguments for XcodeWrite (create or overwrite a file in the workspace).
 * Use with caution – this performs a destructive write.
 */
export interface XcodeWriteArgs {
  /** Absolute path of the file to write. */
  path:    string;
  /** Complete new content of the file. */
  content: string;
}

// ---------------------------------------------------------------------------
// XcodeGrep
// ---------------------------------------------------------------------------

/** Arguments for XcodeGrep (search file contents by regex). */
export interface XcodeGrepArgs {
  /** Regular expression pattern to search for. */
  pattern:        string;
  /**
   * Root directory to search (absolute path within the workspace).
   * Defaults to the workspace root.
   */
  path?:          string;
  /** Glob pattern to restrict searched files (e.g. "**\/*.swift"). */
  glob?:          string;
  /** Number of lines of context to include before each match. */
  contextBefore?: number;
  /** Number of lines of context to include after each match. */
  contextAfter?:  number;
  /** When true, pattern matching ignores case. Default: false. */
  ignoreCase?:    boolean;
  /** Maximum number of match groups to return. Default: unlimited. */
  maxMatches?:    number;
}

// ---------------------------------------------------------------------------
// XcodeGlob
// ---------------------------------------------------------------------------

/** Arguments for XcodeGlob (list files matching a glob pattern). */
export interface XcodeGlobArgs {
  /**
   * Glob pattern, e.g. "**\/*.swift" or "Sources/**\/*.{swift,m}".
   * Relative to `path` when provided.
   */
  pattern: string;
  /**
   * Root directory to glob from (absolute path within workspace).
   * Defaults to the workspace root.
   */
  path?:   string;
  /** Maximum number of results to return. Default: unlimited. */
  limit?:  number;
}

// ---------------------------------------------------------------------------
// GetActiveFileContent
// ---------------------------------------------------------------------------

/** Arguments for GetActiveFileContent. No required arguments. */
export type GetActiveFileContentArgs = Record<string, never>;

// ---------------------------------------------------------------------------
// GetProjectFiles
// ---------------------------------------------------------------------------

/** Arguments for GetProjectFiles. All fields are optional. */
export interface GetProjectFilesArgs {
  /** Filter by file extension, e.g. "swift". */
  extension?: string;
  /** Filter by membership in a specific target name. */
  target?:    string;
}

// ---------------------------------------------------------------------------
// GetSchemes
// ---------------------------------------------------------------------------

/** Arguments for GetSchemes. No required arguments. */
export type GetSchemesArgs = Record<string, never>;

// ---------------------------------------------------------------------------
// GetSimulators
// ---------------------------------------------------------------------------

/** Arguments for GetSimulators. All fields are optional. */
export interface GetSimulatorsArgs {
  /** Filter by runtime, e.g. "iOS 18.0". */
  runtime?: string;
  /** When true only booted simulators are returned. Default: false. */
  booted?:  boolean;
}

// ---------------------------------------------------------------------------
// GetXcodeVersion
// ---------------------------------------------------------------------------

/** Arguments for GetXcodeVersion. No required arguments. */
export type GetXcodeVersionArgs = Record<string, never>;

// ---------------------------------------------------------------------------
// Discriminated args map, name union, and ArgsOf utility
// ---------------------------------------------------------------------------

/**
 * Discriminated map from tool name to its arguments type.
 * Exhaustive across all tools discovered from xcrun mcpbridge.
 */
export interface XcodeToolArgsMap {
  BuildProject:             BuildProjectArgs;
  GetBuildLog:              GetBuildLogArgs;
  XcodeListNavigatorIssues: XcodeListNavigatorIssuesArgs;
  RunAllTests:              RunAllTestsArgs;
  RunSomeTests:             RunSomeTestsArgs;
  GetTestList:              GetTestListArgs;
  XcodeRead:                XcodeReadArgs;
  XcodeWrite:               XcodeWriteArgs;
  XcodeGrep:                XcodeGrepArgs;
  XcodeGlob:                XcodeGlobArgs;
  GetActiveFileContent:     GetActiveFileContentArgs;
  GetProjectFiles:          GetProjectFilesArgs;
  GetSchemes:               GetSchemesArgs;
  GetSimulators:            GetSimulatorsArgs;
  GetXcodeVersion:          GetXcodeVersionArgs;
}

/** Union of all valid Xcode tool names. */
export type XcodeToolName = keyof XcodeToolArgsMap;

/**
 * Retrieve the arguments type for a specific tool name at compile time.
 *
 * @example
 *   const args: ArgsOf<'GetBuildLog'> = { includeWarnings: true };
 */
export type ArgsOf<T extends XcodeToolName> = XcodeToolArgsMap[T];
