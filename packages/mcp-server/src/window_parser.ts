// window_parser.ts
// Pure helpers for parsing XcodeListWindows responses into structured records.
//
// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager

import type { WorkspaceInfo, WindowRecord } from "./types.js";

// ---------------------------------------------------------------------------
// Line-level parser
// ---------------------------------------------------------------------------

/**
 * Parse one bullet line of the form:
 *   "* tabIdentifier: windowtab1, workspacePath: /path/to/proj, name: Foo, isActive: true"
 * Returns null when tabIdentifier is absent.
 */
function parseWindowLine(line: string): WindowRecord | null {
  const stripped = line.replace(/^\*\s*/, "").trim();
  if (!stripped) return null;

  const known   = ["tabIdentifier", "workspacePath", "name", "isActive", "windowId"] as const;
  const pattern = known.join("|");
  const re      = new RegExp(`(${pattern}):\\s*(.*?)(?=,\\s*(?:${pattern}):|$)`, "g");
  const rec: Partial<WindowRecord> = {};

  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped)) !== null) {
    const key = m[1] as typeof known[number];
    const val = m[2].trim().replace(/,\s*$/, "");
    if      (key === "tabIdentifier")  rec.tabIdentifier  = val;
    else if (key === "workspacePath")  rec.workspacePath  = val;
    else if (key === "name")           rec.name           = val;
    else if (key === "isActive")       rec.isActive       = val === "true";
    else if (key === "windowId")       rec.windowId       = val;
  }

  return rec.tabIdentifier ? (rec as WindowRecord) : null;
}

// ---------------------------------------------------------------------------
// Multi-line bullet format
// ---------------------------------------------------------------------------

/**
 * Parse a multi-line bullet string (the mcpbridge `message` field format)
 * into an array of WindowRecords.
 */
function parseMessageFormat(message: string): WindowRecord[] {
  return message
    .split("\n")
    .map(line => parseWindowLine(line))
    .filter((r): r is WindowRecord => r !== null);
}

// ---------------------------------------------------------------------------
// Top-level response parser (handles all 5 shapes mcpbridge may return)
// ---------------------------------------------------------------------------

/**
 * Parse the XcodeListWindows response into structured window records.
 *
 * mcpbridge returns one of five shapes:
 *   1. JSON array of WindowRecord objects
 *   2. JSON object with a "windows" / "tabs" / "items" array
 *   3. JSON object with a "message" field containing bullet lines
 *   4. Raw bullet lines (no outer JSON wrapper)
 *   5. Each line is a standalone JSON WindowRecord object
 */
export function parseWindowsResponse(raw: string): WindowRecord[] {
  // Attempt top-level JSON parse.
  try {
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) return parsed as WindowRecord[];

    if (parsed && typeof parsed === "object") {
      const candidates = [
        (parsed as Record<string, unknown>)["windows"],
        (parsed as Record<string, unknown>)["tabs"],
        (parsed as Record<string, unknown>)["items"],
      ];
      for (const c of candidates) {
        if (Array.isArray(c)) return c as WindowRecord[];
      }

      const msg = (parsed as Record<string, unknown>)["message"];
      if (typeof msg === "string") {
        const fromMsg = parseMessageFormat(msg);
        if (fromMsg.length > 0) return fromMsg;
      }
    }
  } catch {
    // Not top-level JSON – fall through
  }

  // Shape 4: raw bullet lines
  const fromBullet = parseMessageFormat(raw);
  if (fromBullet.length > 0) return fromBullet;

  // Shape 5: each line is a standalone JSON WindowRecord object
  const records: WindowRecord[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed);
      if (obj && typeof obj === "object" && "tabIdentifier" in obj) {
        records.push(obj as WindowRecord);
      }
    } catch {
      /* skip non-JSON lines */
    }
  }
  return records;
}

// ---------------------------------------------------------------------------
// Window → WorkspaceInfo conversion
// ---------------------------------------------------------------------------

/** Convert a WindowRecord to the workspace descriptor shape used by the API. */
export function windowToWorkspace(w: WindowRecord, idx: number): WorkspaceInfo {
  const rawPath  = w.workspacePath ?? "";
  const segments = rawPath.replace(/\\/g, "/").split("/");
  const lastName = segments.filter(Boolean).pop() ?? rawPath;
  return {
    id:        w.tabIdentifier,
    name:      (w.name ?? lastName) || `workspace-${idx + 1}`,
    path:      rawPath,
    xcode_pid: 0,
    active:    w.isActive ?? idx === 0,
  };
}
