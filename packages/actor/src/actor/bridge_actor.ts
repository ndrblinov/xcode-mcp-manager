// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { EventEmitter } from "events";
import type { Interface as ReadlineInterface } from "readline";
import { PollFlags } from "../raw_io/poll_flags.ts";
import type { PollFlagsRaw } from "../raw_io/poll_flags.ts";
import { Scheduler } from "../raw_io/scheduler.ts";
import type { FdHandle } from "../raw_io/scheduler.ts";
import { TimerHandle } from "../raw_io/timer_handle.ts";
import { pidNamed, isPidAlive } from "../raw_io/xcode_pid.ts";
import { spawnMcpBridge, closeChild } from "../raw_io/child_proc.ts";
import type { ChildProc } from "../raw_io/child_proc.ts";
import { attachReader } from "../raw_io/line_codec.ts";
import { RequestMap } from "../protocol/jsonrpc.ts";
import type { JsonRpcMessage } from "../protocol/jsonrpc.ts";
import { isResponse, isNotification } from "../protocol/jsonrpc.ts";
import {
  mkXcodeFound,
  mkXcodeAbsent,
  mkBridgeSpawned,
  mkBridgeConnected,
  mkBridgeDied,
  mkServerNotification,
} from "@xcode-mcp-manager/bridge-updates";
import type { AnyBridgeUpdate } from "@xcode-mcp-manager/bridge-updates";
import { PingController } from "./ping_controller.ts";
import { Watchdog } from "./watchdog.ts";
import { autoAllowXcodeDialog } from "./auto_allow.ts";

export const BridgeState = {
  XCODE_ABSENT:       0,
  XCODE_FOUND:        1,
  BRIDGE_SPAWNING:    2,
  BRIDGE_HANDSHAKING: 3,
  BRIDGE_CONNECTED:   4,
  BRIDGE_ERROR:       5,
  SHUTTING_DOWN:      6,
  CLOSED:             7,
} as const;
export type BridgeState = typeof BridgeState[keyof typeof BridgeState];

const XCODE_POLL_INTERVAL_MS   = 2_000;
const HANDSHAKE_TIMEOUT_MS     = 10_000;
const LIVENESS_INTERVAL_MS     = 2_000;

export class BridgeActor extends EventEmitter {
  private state:     BridgeState = BridgeState.XCODE_ABSENT;
  private xcodePid:  number | undefined = undefined;
  private childProc: ChildProc | undefined = undefined;
  private failCount: number = 0;

  private stdoutHandle: FdHandle = 0;
  private stdinHandle:  FdHandle = 0;
  private exitHandle:   FdHandle = 0;

  private readonly xcodePollTimer:    TimerHandle = new TimerHandle();
  private readonly livenessTimer:     TimerHandle = new TimerHandle();
  private readonly handshakeTimeout:  TimerHandle = new TimerHandle();
  private readonly backoffTimer:      TimerHandle = new TimerHandle();
  private readonly requestMap:        RequestMap  = new RequestMap();
  private readonly pingController:    PingController = new PingController();
  private rl: ReadlineInterface | null = null;
  private connectWaiters: Array<{ resolve: () => void; reject: (e: Error) => void }> = [];

  private readonly scheduler: Scheduler;
  private readonly watchdog:  Watchdog;

  constructor(scheduler: Scheduler, watchdog: Watchdog) {
    super();
    this.scheduler = scheduler;
    this.watchdog  = watchdog;
  }

  // --- Public API ---

  startUp(): void {
    this.state = BridgeState.XCODE_ABSENT;
    this.xcodePollTimer.setIn(0, () => this.loopIter());
  }

  hangup(): void {
    this.state = BridgeState.SHUTTING_DOWN;
    this.cancelAllTimers();
    this.requestMap.abortAll(new Error("shutting down"));
    this.pingController.cancel();
    if (this.childProc !== undefined) {
      const proc = this.childProc;
      const childPid = proc.pid;
      closeChild(proc);
      this.emitTyped(mkBridgeDied(childPid, null, null));
    }
    if (this.rl !== null) { this.rl.close(); this.rl = null; }
    this.state = BridgeState.CLOSED;
    this.emit("closed");
    this.watchdog.stop();
    this.drainConnectWaiters(new Error("bridge actor closed"));
  }

  async call(
    method:    string,
    params?:   unknown,
    timeoutMs: number = 30_000,
  ): Promise<unknown> {
    if (this.state !== BridgeState.BRIDGE_CONNECTED) {
      throw new Error(`bridge not connected (state=${this.state})`);
    }
    if (this.childProc === undefined) {
      throw new Error("no child process");
    }
    return this.requestMap.send(this.childProc.stdin, method, params, timeoutMs);
  }

  waitForConnection(timeoutMs: number = 30_000): Promise<void> {
    if (this.state === BridgeState.BRIDGE_CONNECTED) return Promise.resolve();
    if (this.state === BridgeState.CLOSED || this.state === BridgeState.SHUTTING_DOWN) {
      return Promise.reject(new Error("bridge actor is closed"));
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.connectWaiters.findIndex(w => w.resolve === resolve);
        if (idx >= 0) this.connectWaiters.splice(idx, 1);
        reject(new Error("connection timeout"));
      }, timeoutMs);
      this.connectWaiters.push({
        resolve: () => { clearTimeout(timer); resolve(); },
        reject:  (e: Error) => { clearTimeout(timer); reject(e); },
      });
    });
  }

  // --- State machine ---

  private loopIter(): void {
    switch (this.state) {
      case BridgeState.XCODE_ABSENT:
        this.handleXcodeAbsent();
        break;
      case BridgeState.XCODE_FOUND:
        this.handleXcodeFound();
        break;
      case BridgeState.BRIDGE_CONNECTED:
        this.livenessTimer.setIn(LIVENESS_INTERVAL_MS, () => this.checkLiveness());
        break;
      default:
        break;
    }
  }

  private handleXcodeAbsent(): void {
    const pids = pidNamed("Xcode");
    if (pids.length === 0) {
      this.xcodePollTimer.setIn(XCODE_POLL_INTERVAL_MS, () => this.loopIter());
      return;
    }
    const pid = pids[0]!;
    if (!isPidAlive(pid)) {
      this.xcodePollTimer.setIn(XCODE_POLL_INTERVAL_MS, () => this.loopIter());
      return;
    }
    this.xcodePid = pid;
    this.state    = BridgeState.XCODE_FOUND;
    this.emitTyped(mkXcodeFound(pid, "Xcode"));
    setImmediate(() => this.loopIter());
  }

  private handleXcodeFound(): void {
    if (this.xcodePid === undefined || !isPidAlive(this.xcodePid)) {
      const lastPid = this.xcodePid;
      this.state    = BridgeState.XCODE_ABSENT;
      this.xcodePid = undefined;
      this.emitTyped(mkXcodeAbsent(lastPid ?? null));
      this.xcodePollTimer.setIn(XCODE_POLL_INTERVAL_MS, () => this.loopIter());
      return;
    }
    const proc = spawnMcpBridge(this.xcodePid);
    this.childProc = proc;
    this.registerChildFds(proc);
    this.emitTyped(mkBridgeSpawned(proc.pid, this.xcodePid));
    // MCP servers do not send an unsolicited greeting; the client must speak
    // first by sending initialize.  Skip BRIDGE_SPAWNING and go straight to
    // BRIDGE_HANDSHAKING, starting doHandshake() immediately.
    this.state = BridgeState.BRIDGE_HANDSHAKING;
    this.handshakeTimeout.setIn(HANDSHAKE_TIMEOUT_MS, () => this.onHandshakeTimeout());
    void autoAllowXcodeDialog(() => {});
    void this.doHandshake();
  }

  private registerChildFds(proc: ChildProc): void {
    this.stdoutHandle = this.scheduler.subscribe(
      PollFlags.READ | PollFlags.CLOSE | PollFlags.ERROR,
      (h, f) => this.ioReady(h, f),
    );
    this.stdinHandle = this.scheduler.subscribe(
      PollFlags.WRITE | PollFlags.CLOSE | PollFlags.ERROR,
      (h, f) => this.ioReady(h, f),
    );
    this.exitHandle = this.scheduler.subscribe(
      PollFlags.CLOSE | PollFlags.ERROR,
      (h, f) => this.ioReady(h, f),
    );

    this.rl = attachReader(proc.stdout, (line) => this.onStdoutLine(line));

    proc.stdout.on("end",   () => this.scheduler.dispatch(this.stdoutHandle, PollFlags.CLOSE));
    proc.stdout.on("error", () => this.scheduler.dispatch(this.stdoutHandle, PollFlags.ERROR));
    proc.stdin.on("drain",  () => this.scheduler.dispatch(this.stdinHandle,  PollFlags.WRITE));
    proc.stdin.on("error",  () => this.scheduler.dispatch(this.stdinHandle,  PollFlags.ERROR));
    proc.child.on("exit", (code, signal) => {
      proc.alive = false;
      this.scheduler.dispatch(this.exitHandle, PollFlags.CLOSE);
      this.emitTyped(mkBridgeDied(proc.pid, code, signal));
    });
    proc.child.on("error", () => this.scheduler.dispatch(this.exitHandle, PollFlags.ERROR));
    proc.stderr.resume();
    proc.stdout.resume();
  }

  private onStdoutLine(line: string): void {
    this.watchdog.kick();
    let msg: JsonRpcMessage;
    try {
      msg = JSON.parse(line) as JsonRpcMessage;
    } catch {
      return;
    }

    if (isResponse(msg)) {
      // Dispatch to the pending request (initialize during handshake,
      // tools/call or tools/list during steady-state, ping responses).
      this.pingController.onPongReceived(msg.id);
      this.requestMap.dispatch(msg);
    } else if (isNotification(msg)) {
      this.emitTyped(mkServerNotification(msg.method, msg.params));
    }
  }

  private async doHandshake(): Promise<void> {
    try {
      const proc = this.childProc!;
      const result = await this.requestMap.send(proc.stdin, "initialize", {
        protocolVersion: "2024-11-05",
        capabilities:    {},
        clientInfo:      { name: "xcode-mcp-manager", version: "1.0" },
      }, HANDSHAKE_TIMEOUT_MS) as { serverInfo?: unknown };

      this.requestMap.notify(proc.stdin, "notifications/initialized");
      await new Promise<void>(r => setTimeout(r, 150));

      this.handshakeTimeout.cancel();
      this.state = BridgeState.BRIDGE_CONNECTED;
      this.failCount = 0;

      const serverInfo = JSON.stringify(result?.serverInfo ?? {});
      this.emitTyped(mkBridgeConnected(proc.pid, this.xcodePid ?? 0, serverInfo));

      this.pingController.arm(
        (id) => {
          if (this.childProc !== undefined) {
            this.requestMap.send(this.childProc.stdin, "tools/list", undefined, 75_000)
              .then(() => this.pingController.onPongReceived(id))
              .catch(() => this.onPingTimeout());
          }
        },
        () => this.onPingTimeout(),
      );

      this.livenessTimer.setIn(LIVENESS_INTERVAL_MS, () => this.checkLiveness());
      this.drainConnectWaiters(null);
      this.emit("connected", { serverInfo: result?.serverInfo });
    } catch (e: unknown) {
      this.onBridgeError(e instanceof Error ? e : new Error(String(e)));
    }
  }

  private checkLiveness(): void {
    if (this.state !== BridgeState.BRIDGE_CONNECTED) return;
    if (this.xcodePid === undefined || !isPidAlive(this.xcodePid)) {
      const lastPid = this.xcodePid;
      this.emitTyped(mkXcodeAbsent(lastPid ?? null));
      this.onXcodeDied();
      return;
    }
    this.livenessTimer.setIn(LIVENESS_INTERVAL_MS, () => this.checkLiveness());
  }

  private ioReady(handle: FdHandle, flags: PollFlagsRaw): void {
    if (handle === this.exitHandle && (PollFlags.canClose(flags) || PollFlags.hasError(flags))) {
      if (this.state !== BridgeState.BRIDGE_CONNECTED &&
          this.state !== BridgeState.BRIDGE_HANDSHAKING) return;
      this.onBridgeError(new Error("bridge process exited"));
    }
    if (handle === this.stdoutHandle && (PollFlags.canClose(flags) || PollFlags.hasError(flags))) {
      this.onBridgeError(new Error("bridge stdout closed"));
    }
  }

  private onHandshakeTimeout(): void {
    if (this.state !== BridgeState.BRIDGE_HANDSHAKING) return;
    if (this.childProc !== undefined) closeChild(this.childProc);
    this.onBridgeError(new Error("handshake timeout"));
  }

  private onPingTimeout(): void {
    if (this.state !== BridgeState.BRIDGE_CONNECTED) return;
    if (this.childProc !== undefined) closeChild(this.childProc);
    this.onBridgeError(new Error("ping timeout"));
  }

  private onXcodeDied(): void {
    this.pingController.cancel();
    this.livenessTimer.cancel();
    this.requestMap.abortAll(new Error("Xcode process died"));
    if (this.childProc !== undefined) closeChild(this.childProc);
    if (this.rl !== null) { this.rl.close(); this.rl = null; }
    this.unregisterChildFds();
    this.xcodePid  = undefined;
    this.childProc = undefined;
    this.state     = BridgeState.XCODE_ABSENT;
    this.drainConnectWaiters(new Error("Xcode process died"));
    this.xcodePollTimer.setIn(XCODE_POLL_INTERVAL_MS, () => this.loopIter());
  }

  private onBridgeError(err: Error): void {
    if (this.state === BridgeState.CLOSED || this.state === BridgeState.SHUTTING_DOWN) return;
    this.pingController.cancel();
    this.livenessTimer.cancel();
    this.handshakeTimeout.cancel();
    this.requestMap.abortAll(err);
    if (this.rl !== null) { this.rl.close(); this.rl = null; }
    this.unregisterChildFds();
    this.childProc = undefined;

    this.state = BridgeState.BRIDGE_ERROR;
    const xAlive = this.xcodePid !== undefined && isPidAlive(this.xcodePid);
    const backoffMs = Math.min(30_000, 1_000 * Math.pow(2, this.failCount));
    this.failCount++;

    this.backoffTimer.setIn(backoffMs, () => {
      if (this.state !== BridgeState.BRIDGE_ERROR) return;
      if (xAlive && this.xcodePid !== undefined && isPidAlive(this.xcodePid)) {
        this.state = BridgeState.XCODE_FOUND;
        setImmediate(() => this.loopIter());
      } else {
        this.state    = BridgeState.XCODE_ABSENT;
        this.xcodePid = undefined;
        this.xcodePollTimer.setIn(XCODE_POLL_INTERVAL_MS, () => this.loopIter());
      }
    });
  }

  private unregisterChildFds(): void {
    this.scheduler.unsubscribe(this.stdoutHandle);
    this.scheduler.unsubscribe(this.stdinHandle);
    this.scheduler.unsubscribe(this.exitHandle);
    this.stdoutHandle = this.stdinHandle = this.exitHandle = 0;
  }

  private cancelAllTimers(): void {
    this.xcodePollTimer.cancel();
    this.livenessTimer.cancel();
    this.handshakeTimeout.cancel();
    this.backoffTimer.cancel();
  }

  private emitTyped(update: AnyBridgeUpdate): void {
    this.watchdog.kick();
    this.emit("update", update);
  }

  private drainConnectWaiters(err: Error | null): void {
    const waiters = this.connectWaiters.splice(0);
    for (const w of waiters) {
      if (err !== null) w.reject(err);
      else w.resolve();
    }
  }
}
