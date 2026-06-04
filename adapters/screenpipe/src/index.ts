export interface ScreenpipeObservation {
  id: string;
  observedAt: string;
  kind: "screen" | "audio";
  summary: string;
}

export interface ScreenpipeAdapter {
  query(since: string): Promise<ScreenpipeObservation[]>;
}
