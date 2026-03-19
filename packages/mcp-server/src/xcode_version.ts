// xcode_version.ts
// Checks that xcodebuild is at least version 26.3.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// ---------------------------------------------------------------------------
// Version gate
// ---------------------------------------------------------------------------

const MIN_MAJOR = 26;
const MIN_MINOR = 3;

interface VersionCheckResult {
  ok:      boolean;
  message: string;
}

/**
 * Parses the first line of `xcodebuild -version` output.
 * Expected format: "Xcode X.Y" or "Xcode X.Y.Z"
 */
function parseXcodeVersion(stdout: string): { major: number; minor: number } | null {
  const match = /^Xcode\s+(\d+)\.(\d+)/m.exec(stdout);
  if (!match) return null;
  return { major: parseInt(match[1], 10), minor: parseInt(match[2], 10) };
}

function isSufficientVersion(major: number, minor: number): boolean {
  if (major > MIN_MAJOR) return true;
  if (major === MIN_MAJOR && minor >= MIN_MINOR) return true;
  return false;
}

// Cached promise — resolved once for the lifetime of the process.
let cachedCheck: Promise<VersionCheckResult> | null = null;

/**
 * Returns a cached promise that resolves to the version gate result.
 * The `xcodebuild -version` command is executed at most once per process.
 */
export function checkXcodeVersion(): Promise<VersionCheckResult> {
  if (cachedCheck) return cachedCheck;

  cachedCheck = (async (): Promise<VersionCheckResult> => {
    let stdout: string;
    try {
      const result = await execFileAsync("xcodebuild", ["-version"], { timeout: 10_000 });
      stdout = result.stdout;
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      return {
        ok:      false,
        message: `xcodebuild not found or failed to run. Xcode 26.3 or later is required. Detail: ${detail}`,
      };
    }

    const parsed = parseXcodeVersion(stdout);
    if (!parsed) {
      return {
        ok:      false,
        message: `Could not parse Xcode version from xcodebuild output. Xcode 26.3 or later is required. Output: ${stdout.trim()}`,
      };
    }

    if (!isSufficientVersion(parsed.major, parsed.minor)) {
      return {
        ok:      false,
        message: `Xcode ${parsed.major}.${parsed.minor} is installed but Xcode ${MIN_MAJOR}.${MIN_MINOR} or later is required. xcrun mcpbridge ships with Xcode 26.3+.`,
      };
    }

    return { ok: true, message: `Xcode ${parsed.major}.${parsed.minor}` };
  })();

  return cachedCheck;
}
