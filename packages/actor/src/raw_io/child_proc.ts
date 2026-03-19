// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { spawn } from "child_process";
import type { ChildProcess } from "child_process";
import type { Writable, Readable } from "stream";

// Subprocess spawn and lifecycle management.

export interface ChildProc {
  child: ChildProcess;
  pid: number;
  stdin: Writable;
  stdout: Readable;
  stderr: Readable;
  alive: boolean;
}

export function spawnMcpBridge(xcodePid: number): ChildProc {
  const child = spawn("xcrun", ["mcpbridge"], {
    env: { ...process.env, MCP_XCODE_PID: String(xcodePid) },
    stdio: ["pipe", "pipe", "pipe"],
  });
  return {
    child,
    pid: child.pid ?? 0,
    stdin: child.stdin as Writable,
    stdout: child.stdout as Readable,
    stderr: child.stderr as Readable,
    alive: true,
  };
}

export function closeChild(proc: ChildProc): void {
  if (!proc.alive) return;
  proc.stdin.end();
  const timer = setTimeout(() => {
    if (proc.alive) proc.child.kill("SIGKILL");
  }, 3000);
  proc.child.once("exit", () => {
    clearTimeout(timer);
    proc.alive = false;
  });
}


