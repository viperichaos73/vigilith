export interface McpToolDescriptor {
  name: string;
  description?: string;
  inputSchema: unknown;
}

export interface McpAdapter {
  listTools(): Promise<McpToolDescriptor[]>;
  callTool(name: string, input: unknown): Promise<unknown>;
}
