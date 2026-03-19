// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import type { PollFlagsRaw } from "./poll_flags.ts";

// FD subscription registry and observer dispatch.

export type FdHandle = number;
type IoObserver = (handle: FdHandle, flags: PollFlagsRaw) => void;

interface Subscription {
  handle: FdHandle;
  flags: PollFlagsRaw;
  observer: IoObserver;
}

export class Scheduler {
  private readonly subs = new Map<FdHandle, Subscription>();
  private nextId = 0;

  subscribe(flags: PollFlagsRaw, observer: IoObserver): FdHandle {
    const h = ++this.nextId;
    this.subs.set(h, { handle: h, flags, observer });
    return h;
  }

  unsubscribe(handle: FdHandle): void {
    this.subs.delete(handle);
  }

  dispatch(handle: FdHandle, flags: PollFlagsRaw): void {
    const sub = this.subs.get(handle);
    if (sub === undefined) return;
    const activeFlags = sub.flags & flags;
    if (activeFlags !== 0) {
      sub.observer(handle, activeFlags);
    }
  }
}
