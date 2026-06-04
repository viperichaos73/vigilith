export interface ActivityWatchEvent {
  id: string;
  startedAt: string;
  durationSeconds: number;
  category: string;
  summary: string;
}

export interface ActivityWatchAdapter {
  queryEvents(since: string): Promise<ActivityWatchEvent[]>;
}
