// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { BridgeCtor } from "./bridge_ctor.js";

// --- bridge.Update constructors (12 variants) ---

export type UpdateXcodeFound = {
  _type:  typeof BridgeCtor.UpdateXcodeFound;
  flags:  number;
  pid:    number;
  date:   number;
  comm:   string;
};

export type UpdateXcodeAbsent = {
  _type:       typeof BridgeCtor.UpdateXcodeAbsent;
  flags:       number;
  lastSeenPid: number | null;
  date:        number;
};

export type UpdateXcodeStalled = {
  _type:     typeof BridgeCtor.UpdateXcodeStalled;
  flags:     number;
  pid:       number;
  date:      number;
  elapsedMs: number;
};

export type UpdateBridgeSpawned = {
  _type:    typeof BridgeCtor.UpdateBridgeSpawned;
  flags:    number;
  childPid: number;
  xcodePid: number;
  date:     number;
};

export type UpdateBridgeConnected = {
  _type:      typeof BridgeCtor.UpdateBridgeConnected;
  flags:      number;
  childPid:   number;
  xcodePid:   number;
  date:       number;
  serverInfo: string;
};

export type UpdateBridgeDied = {
  _type:    typeof BridgeCtor.UpdateBridgeDied;
  flags:    number;
  childPid: number;
  exitCode: number | null;
  signal:   string | null;
  date:     number;
};

export type UpdateBridgeStalled = {
  _type:     typeof BridgeCtor.UpdateBridgeStalled;
  flags:     number;
  childPid:  number;
  date:      number;
  elapsedMs: number;
};

export type UpdateToolCallResult = {
  _type:        typeof BridgeCtor.UpdateToolCallResult;
  flags:        number;
  requestId:    number;
  method:       string;
  result:       string | null;
  errorCode:    number | null;
  errorMessage: string | null;
  date:         number;
};

export type UpdateToolCallTimeout = {
  _type:     typeof BridgeCtor.UpdateToolCallTimeout;
  flags:     number;
  requestId: number;
  method:    string;
  date:      number;
};

export type UpdateProjectOpened = {
  _type:         typeof BridgeCtor.UpdateProjectOpened;
  flags:         number;
  workspacePath: string | null;
  date:          number;
};

export type UpdateProjectClosed = {
  _type:         typeof BridgeCtor.UpdateProjectClosed;
  flags:         number;
  workspacePath: string | null;
  date:          number;
};

export type UpdateServerNotification = {
  _type:  typeof BridgeCtor.UpdateServerNotif;
  flags:  number;
  method: string;
  params: string | null;
  date:   number;
};

export type AnyBridgeUpdate =
  | UpdateXcodeFound
  | UpdateXcodeAbsent
  | UpdateXcodeStalled
  | UpdateBridgeSpawned
  | UpdateBridgeConnected
  | UpdateBridgeDied
  | UpdateBridgeStalled
  | UpdateToolCallResult
  | UpdateToolCallTimeout
  | UpdateProjectOpened
  | UpdateProjectClosed
  | UpdateServerNotification;
