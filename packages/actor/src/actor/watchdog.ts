// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
// Actor stall detector.

const WATCHDOG_INTERVAL_MS = 5_000;
const WATCHDOG_TIMEOUT_MS = 15_000;

export class Watchdog {
  private lastKickTime: number;
  private readonly timer: ReturnType<typeof setInterval>;
  private readonly onStall: () => void;

  constructor(onStall: () => void) {
    this.onStall = onStall;
    this.lastKickTime = Date.now();
    this.timer = setInterval(() => this.check(), WATCHDOG_INTERVAL_MS);
  }

  kick(): void {
    this.lastKickTime = Date.now();
  }

  private check(): void {
    const elapsed = Date.now() - this.lastKickTime;
    if (elapsed > WATCHDOG_TIMEOUT_MS) {
      this.onStall();
    }
  }

  stop(): void {
    clearInterval(this.timer);
  }
}
