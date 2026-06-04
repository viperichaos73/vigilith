export interface ChatMessage {
  id: string;
  conversationId: string;
  direction: "incoming" | "outgoing";
  sentAt: string;
  summary: string;
}

export interface ChatService {
  recent(conversationId: string, since: string): Promise<ChatMessage[]>;
  send(conversationId: string, text: string, authorizationId: string): Promise<void>;
}
