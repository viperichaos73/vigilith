import type { Identifier } from "./primitives.js";

export interface MemoryStore<TRecord = unknown, TQuery = unknown> {
  remember(record: TRecord): Promise<void>;
  recall(query: TQuery): Promise<readonly TRecord[]>;
  forget(id: Identifier): Promise<void>;
}
