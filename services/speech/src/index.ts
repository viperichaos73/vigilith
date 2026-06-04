export interface SpeechSegment {
  startedAt: string;
  endedAt: string;
  text: string;
  confidence: number;
}

export interface SpeechService {
  transcribe(audioRef: string, purpose: string): Promise<SpeechSegment[]>;
}
