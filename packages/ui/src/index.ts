export interface ConfirmationPrompt {
  id: string;
  title: string;
  explanation: string;
  risk: "low" | "medium" | "high" | "unknown";
  consequences: string[];
  expiresAt?: string;
}

export interface AmbientStatus {
  paused: boolean;
  activeSources: string[];
  pendingConfirmations: number;
  lastActivityAt?: string;
}
