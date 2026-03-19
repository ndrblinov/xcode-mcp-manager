// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
import { writeLine } from "../raw_io/line_codec.ts";
import type { Writable } from "stream";

// JSON-RPC 2.0 message types and request/response correlation map.

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params?: unknown;
}

export interface JsonRpcNotification {
  jsonrpc: "2.0";
  method: string;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export type JsonRpcMessage =
  | JsonRpcRequest
  | JsonRpcNotification
  | JsonRpcResponse;

export function isResponse(msg: JsonRpcMessage): msg is JsonRpcResponse {
  return "id" in msg && !("method" in msg);
}

export function isNotification(
  msg: JsonRpcMessage,
): msg is JsonRpcNotification {
  return "method" in msg && !("id" in msg);
}

interface Waiter {
  resolve: (r: unknown) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class RequestMap {
  private readonly waiters = new Map<number, Waiter>();
  private nextId = 1;

  send(
    writable: Writable,
    method: string,
    params?: unknown,
    timeoutMs: number = 15_000,
  ): Promise<unknown> {
    const id = this.nextId++;
    const msg: JsonRpcRequest = { jsonrpc: "2.0", id, method };
    if (params !== undefined) msg.params = params;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters.delete(id);
        reject(new Error(`timeout: no response for ${method}`));
      }, timeoutMs);
      this.waiters.set(id, { resolve, reject, timer });
      writeLine(writable, msg);
    });
  }

  notify(writable: Writable, method: string, params?: unknown): void {
    const msg: JsonRpcNotification = { jsonrpc: "2.0", method };
    if (params !== undefined) msg.params = params;
    writeLine(writable, msg);
  }

  dispatch(msg: JsonRpcResponse): void {
    const w = this.waiters.get(msg.id);
    if (w === undefined) return;
    clearTimeout(w.timer);
    this.waiters.delete(msg.id);
    if (msg.error !== undefined) {
      w.reject(new Error(`[${msg.error.code}] ${msg.error.message}`));
    } else {
      w.resolve(msg.result);
    }
  }

  abortAll(err: Error): void {
    for (const [, w] of this.waiters) {
      clearTimeout(w.timer);
      w.reject(err);
    }
    this.waiters.clear();
  }
}
