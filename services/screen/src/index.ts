export interface ScreenSnapshot {
  id: string;
  capturedAt: string;
  displayId: string;
  imageRef: string;
}

export interface ScreenService {
  snapshot(displayId: string, permissionGrantId: string): Promise<ScreenSnapshot>;
}
