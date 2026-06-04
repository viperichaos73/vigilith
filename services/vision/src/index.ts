export interface VisionRequest {
  readonly imageRef: string;
  readonly purpose: string;
  readonly permissionGrantId: string;
  readonly features: readonly ("caption" | "objects" | "text")[];
}

export interface VisionResult {
  readonly summary: string;
  readonly labels: readonly string[];
  readonly generatedAt: string;
  readonly purpose: string;
  readonly permissionGrantId: string;
}

export interface VisionService {
  analyze(request: VisionRequest): Promise<VisionResult>;
}

/**
 * Returns only caller-supplied fixtures. It never opens a camera, reads an
 * image, or invokes a remote vision provider.
 */
export class MockVisionService implements VisionService {
  readonly #results: VisionResult[];

  constructor(results: readonly VisionResult[] = []) {
    this.#results = [...results];
  }

  enqueue(result: VisionResult): void {
    this.#results.push(result);
  }

  analyze(request: VisionRequest): Promise<VisionResult> {
    const index = this.#results.findIndex(
      (result) =>
        result.purpose === request.purpose &&
        result.permissionGrantId === request.permissionGrantId,
    );

    if (index < 0) {
      return Promise.reject(
        new Error("No authorized mock vision result is configured."),
      );
    }

    const [result] = this.#results.splice(index, 1);

    if (result === undefined) {
      return Promise.reject(new Error("Mock vision result was unavailable."));
    }

    return Promise.resolve({ ...result, labels: [...result.labels] });
  }
}
