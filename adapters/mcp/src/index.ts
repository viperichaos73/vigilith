import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface McpToolDescriptor {
  readonly name: string;
  readonly description?: string;
  readonly inputSchema: unknown;
}

export interface McpToolCall {
  readonly actionId: string;
  readonly toolName: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface McpDryRunResult extends AdapterDryRunResult {
  readonly toolName: string;
}

export interface McpAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  listTools(): Promise<readonly McpToolDescriptor[]>;
  callTool(call: McpToolCall): Promise<McpDryRunResult>;
}

export const mcpCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "mcp",
    supportedActionKinds: ["mcp.tool.call"],
    riskFloor: "high",
  }),
};

export class MockMcpAdapter implements McpAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return mcpCapabilityManifest;
  }

  async listTools(): Promise<readonly McpToolDescriptor[]> {
    return [];
  }

  async callTool(call: McpToolCall): Promise<McpDryRunResult> {
    return {
      actionId: call.actionId,
      toolName: call.toolName,
      status: "dry_run",
      executed: false,
      summary: "MCP tool call was not executed.",
    };
  }
}
