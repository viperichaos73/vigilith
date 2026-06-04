import type { MemoryStore } from "./memory-store.js";
import type { Identifier } from "./primitives.js";

export class NoopMemoryStore<TRecord = unknown, TQuery = unknown>
  implements MemoryStore<TRecord, TQuery>
{
  remember(_record: TRecord): Promise<void> {
    return Promise.resolve();
  }

  recall(_query: TQuery): Promise<readonly TRecord[]> {
    return Promise.resolve([]);
  }

  forget(_id: Identifier): Promise<void> {
    return Promise.resolve();
  }
}
