export interface MemoryRecord {
  id: string;
  scope: string;
  createdAt: string;
  expiresAt?: string;
  sensitivity: "public" | "personal" | "sensitive" | "highly-sensitive";
  content: unknown;
}

export interface MemoryQuery {
  scope: string;
  purpose: string;
  limit: number;
}

export interface MemoryStore {
  remember(record: MemoryRecord): Promise<void>;
  recall(query: MemoryQuery): Promise<MemoryRecord[]>;
  forget(id: string): Promise<void>;
}
