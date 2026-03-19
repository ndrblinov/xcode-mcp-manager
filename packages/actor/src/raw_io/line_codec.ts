// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { createInterface } from "readline";
import type { Writable, Readable } from "stream";
import type { Interface as ReadlineInterface } from "readline";

// NDJSON line codec over stdio pipes.

export function writeLine(writable: Writable, msg: object): void {
  const data = JSON.stringify(msg) + "\n";
  writable.write(data, "utf8");
}

export function attachReader(
  readable: Readable,
  cb: (line: string) => void,
): ReadlineInterface {
  const rl = createInterface({ input: readable, crlfDelay: Infinity });
  rl.on("line", (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length > 0) cb(trimmed);
  });
  return rl;
}
