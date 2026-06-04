export interface SpeechRequest {
  readonly audioRef: string;
  readonly purpose: string;
  readonly permissionGrantId: string;
}

export interface SpeechSegment {
  readonly startedAt: string;
  readonly endedAt: string;
  readonly text: string;
  readonly confidence: number;
  readonly permissionGrantId: string;
}

export interface SpeechService {
  transcribe(request: SpeechRequest): Promise<readonly SpeechSegment[]>;
}

export interface MockSpeechFixture {
  readonly permissionGrantId: string;
  readonly purpose: string;
  readonly segments: readonly SpeechSegment[];
}

/**
 * Returns only caller-supplied fixtures. It never opens a microphone, reads an
 * audio file, or invokes a remote speech provider.
 */
export class MockSpeechService implements SpeechService {
  readonly #fixtures: MockSpeechFixture[];

  constructor(fixtures: readonly MockSpeechFixture[] = []) {
    this.#fixtures = fixtures.map((fixture) => ({
      permissionGrantId: fixture.permissionGrantId,
      purpose: fixture.purpose,
      segments: [...fixture.segments],
    }));
  }

  enqueue(fixture: MockSpeechFixture): void {
    this.#fixtures.push({
      permissionGrantId: fixture.permissionGrantId,
      purpose: fixture.purpose,
      segments: [...fixture.segments],
    });
  }

  transcribe(request: SpeechRequest): Promise<readonly SpeechSegment[]> {
    const index = this.#fixtures.findIndex(
      (fixture) =>
        fixture.purpose === request.purpose &&
        fixture.permissionGrantId === request.permissionGrantId,
    );

    if (index < 0) {
      return Promise.reject(
        new Error("No authorized mock speech fixture is configured."),
      );
    }

    const [fixture] = this.#fixtures.splice(index, 1);

    if (fixture === undefined) {
      return Promise.reject(new Error("Mock speech fixture was unavailable."));
    }

    return Promise.resolve(
      fixture.segments.map((segment) => ({ ...segment })),
    );
  }
}
