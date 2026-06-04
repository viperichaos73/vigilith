export interface DetectedEvent {
  id: string;
  type: string;
  detectedAt: string;
  confidence: number;
  summary: string;
  relatedSignalIds: string[];
}

export interface EventDetector<TSignal = unknown> {
  readonly id: string;
  detect(signal: TSignal): Promise<DetectedEvent[]>;
}
