export interface TokenBalance {
  provider: string;
  accountRef: string;
  remaining: number;
  unit: string;
  observedAt: string;
}

export interface TokenMonitorService {
  getBalances(): Promise<TokenBalance[]>;
}
