export type IsoTimestamp = string;
export type Identifier = string;

export type Sensitivity =
  | "public"
  | "personal"
  | "sensitive"
  | "highly_sensitive";

export interface Provenance {
  source: string;
  observedAt: IsoTimestamp;
  sensitivity: Sensitivity;
  permissionGrantId: Identifier;
}

export interface Disposable {
  dispose(): Promise<void>;
}
