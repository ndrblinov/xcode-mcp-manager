// MIT License  -  Copyright (c) 2026 Andrei Blinov
// https://github.com/ndrblinov/xcode-mcp-manager
// CRC32-verified constructor numbers for bridge.tl Layer 1.
// Each value equals the CRC32 of the corresponding normalized declaration string.

export const BridgeCtor = {
  // Update constructors (type section of bridge.tl) – all 12 update variants
  UpdateXcodeFound:      0x5592e2f2 as number,
  UpdateXcodeAbsent:     0x8c5757af as number,
  UpdateXcodeStalled:    0x2e49b00a as number,
  UpdateBridgeSpawned:   0xc6fbe287 as number,
  UpdateBridgeConnected: 0x3ef77363 as number,
  UpdateBridgeDied:      0x9cfb0024 as number,
  UpdateBridgeStalled:   0x981593d8 as number,
  UpdateToolCallResult:  0x24c05b5f as number,
  UpdateToolCallTimeout: 0xd6a2c8f1 as number,
  UpdateProjectOpened:   0x03463ed0 as number,
  UpdateProjectClosed:   0x684d49e1 as number,
  UpdateServerNotif:     0xa4302450 as number,
} as const;
