// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
// One-shot and absolute timer wrapper.

export class TimerHandle {
  private timer: ReturnType<typeof setTimeout> | null = null;

  setIn(ms: number, cb: () => void): void {
    this.cancel();
    this.timer = setTimeout(cb, Math.max(0, ms));
  }

  cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
