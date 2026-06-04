export interface HomeAssistantEntityState {
  entityId: string;
  state: string;
  observedAt: string;
}

export interface HomeAssistantAdapter {
  getState(entityId: string): Promise<HomeAssistantEntityState>;
  callService(domain: string, service: string, data: unknown): Promise<void>;
}
