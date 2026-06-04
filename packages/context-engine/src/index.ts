export interface ContextItem {
  id: string;
  kind: string;
  summary: string;
  relevance: number;
  sensitivity: "public" | "personal" | "sensitive" | "highly-sensitive";
  expiresAt?: string;
}

export interface ContextSnapshot {
  id: string;
  createdAt: string;
  purpose: string;
  items: ContextItem[];
}

export interface ContextEngine<TEvent = unknown> {
  assemble(event: TEvent, purpose: string): Promise<ContextSnapshot>;
}
