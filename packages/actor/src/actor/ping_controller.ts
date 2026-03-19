// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
// JSON-RPC keepalive ping/pong controller.

const PING_DELAY_MS = 60_000;
const PONG_DEADLINE_MS = 75_000;

export class PingController {
  private pingTimer: ReturnType<typeof setTimeout> | null = null;
  private pongDeadline: ReturnType<typeof setTimeout> | null = null;
  private pendingPingId: number | null = null;

  arm(sendFn: (id: number) => void, onTimeout: () => void): void {
    this.cancel();
    this.pingTimer = setTimeout(() => {
      const id = Math.floor(Math.random() * 0x7fffffff);
      this.pendingPingId = id;
      sendFn(id);
      this.pongDeadline = setTimeout(() => {
        onTimeout();
      }, PONG_DEADLINE_MS);
    }, PING_DELAY_MS);
  }

  onPongReceived(id: number): boolean {
    if (id !== this.pendingPingId) return false;
    if (this.pongDeadline !== null) {
      clearTimeout(this.pongDeadline);
      this.pongDeadline = null;
    }
    this.pendingPingId = null;
    return true;
  }

  cancel(): void {
    if (this.pingTimer !== null) {
      clearTimeout(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.pongDeadline !== null) {
      clearTimeout(this.pongDeadline);
      this.pongDeadline = null;
    }
    this.pendingPingId = null;
  }
}
