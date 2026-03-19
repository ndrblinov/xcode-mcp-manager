// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { spawnSync } from "child_process";

// AppleScript-based Xcode permission dialog auto-allow.

const ALLOW_SCRIPT = [
  'tell application "System Events"',
  '    if not (exists process "Xcode") then return "no-xcode"',
  '    set xp to first process whose name is "Xcode"',
  "    repeat with w in windows of xp",
  "        try",
  '            set btn to button "Allow" of w',
  "            if exists btn then",
  "                click btn",
  '                return "clicked"',
  "            end if",
  "        end try",
  "    end repeat",
  "end tell",
  'return "not-found"',
].join("\n");

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function autoAllowXcodeDialog(
  log: (msg: string) => void,
): Promise<void> {
  for (let attempt = 0; attempt < 12; attempt++) {
    await sleep(1500);
    try {
      const result = spawnSync("osascript", ["-e", ALLOW_SCRIPT], {
        encoding: "utf8",
        timeout: 5000,
      });
      const output = (result.stdout ?? "").trim();
      log(`auto-allow attempt ${attempt + 1}: ${JSON.stringify(output)}`);
      if (output === "clicked") {
        log("auto-allow: clicked Allow on Xcode permission dialog");
        return;
      }
      if (output === "no-xcode") {
        log("auto-allow: Xcode not running, giving up");
        return;
      }
    } catch (exc: unknown) {
      log(`auto-allow attempt ${attempt + 1} error: ${exc}`);
    }
  }
}


