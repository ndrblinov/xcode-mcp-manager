// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { BridgeCtor } from "./bridge_ctor.js";
import type {
  UpdateXcodeFound, UpdateXcodeAbsent,
  UpdateBridgeSpawned, UpdateBridgeConnected, UpdateBridgeDied,
  UpdateServerNotification,
} from "./types.js";

function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

export function mkXcodeFound(pid: number, comm: string): UpdateXcodeFound {
  return { _type: BridgeCtor.UpdateXcodeFound, flags: 0, pid, date: nowSec(), comm };
}

export function mkXcodeAbsent(lastSeenPid: number | null): UpdateXcodeAbsent {
  const flags = lastSeenPid !== null ? 0x1 : 0x0;
  return { _type: BridgeCtor.UpdateXcodeAbsent, flags, lastSeenPid, date: nowSec() };
}

export function mkBridgeSpawned(childPid: number, xcodePid: number): UpdateBridgeSpawned {
  return { _type: BridgeCtor.UpdateBridgeSpawned, flags: 0, childPid, xcodePid, date: nowSec() };
}

export function mkBridgeConnected(
  childPid:   number,
  xcodePid:   number,
  serverInfo: string,
): UpdateBridgeConnected {
  return { _type: BridgeCtor.UpdateBridgeConnected, flags: 0, childPid, xcodePid, date: nowSec(), serverInfo };
}

export function mkBridgeDied(
  childPid: number,
  exitCode: number | null,
  signal:   string | null,
): UpdateBridgeDied {
  let flags = 0;
  if (exitCode !== null) flags |= 0x1;
  if (signal   !== null) flags |= 0x2;
  return { _type: BridgeCtor.UpdateBridgeDied, flags, childPid, exitCode, signal, date: nowSec() };
}

export function mkServerNotification(method: string, params: unknown): UpdateServerNotification {
  const encoded = (params !== undefined && params !== null) ? JSON.stringify(params) : null;
  const flags   = encoded !== null ? 0x1 : 0x0;
  return { _type: BridgeCtor.UpdateServerNotif, flags, method, params: encoded, date: nowSec() };
}
