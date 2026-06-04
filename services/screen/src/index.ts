export interface ScreenSnapshotRequest {
  readonly displayId: string;
  readonly purpose: string;
  readonly permissionGrantId: string;
}

export interface ScreenSnapshot {
  readonly id: string;
  readonly capturedAt: string;
  readonly displayId: string;
  readonly purpose: string;
  readonly permissionGrantId: string;
  readonly imageRef: string;
}

export interface ScreenService {
  snapshot(request: ScreenSnapshotRequest): Promise<ScreenSnapshot>;
}

/**
 * Returns only caller-supplied fixtures. It never calls a screen capture API.
 */
export class MockScreenService implements ScreenService {
  readonly #snapshots: ScreenSnapshot[];

  constructor(snapshots: readonly ScreenSnapshot[] = []) {
    this.#snapshots = [...snapshots];
  }

  enqueue(snapshot: ScreenSnapshot): void {
    this.#snapshots.push(snapshot);
  }

  snapshot(request: ScreenSnapshotRequest): Promise<ScreenSnapshot> {
    const index = this.#snapshots.findIndex(
      (snapshot) =>
        snapshot.displayId === request.displayId &&
        snapshot.purpose === request.purpose &&
        snapshot.permissionGrantId === request.permissionGrantId,
    );

    if (index < 0) {
      return Promise.reject(
        new Error("No authorized mock screen snapshot is configured."),
      );
    }

    const [snapshot] = this.#snapshots.splice(index, 1);

    if (snapshot === undefined) {
      return Promise.reject(new Error("Mock screen snapshot was unavailable."));
    }

    return Promise.resolve({ ...snapshot });
  }
}
