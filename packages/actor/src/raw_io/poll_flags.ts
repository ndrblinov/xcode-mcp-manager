// PollFlags bitmask constants and predicates.
// FLAG values match: WRITE=0x001, READ=0x002, CLOSE=0x004, ERROR=0x008

export type PollFlagsRaw = number;

const FLAG_WRITE = 0x001;
const FLAG_READ  = 0x002;
const FLAG_CLOSE = 0x004;
const FLAG_ERROR = 0x008;

export const PollFlags = {
  READ:     FLAG_READ  as PollFlagsRaw,
  WRITE:    FLAG_WRITE as PollFlagsRaw,
  CLOSE:    FLAG_CLOSE as PollFlagsRaw,
  ERROR:    FLAG_ERROR as PollFlagsRaw,
  canClose: (f: PollFlagsRaw): boolean => (f & FLAG_CLOSE) !== 0,
  hasError: (f: PollFlagsRaw): boolean => (f & FLAG_ERROR) !== 0,
} as const;
