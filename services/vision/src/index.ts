export interface VisionRequest {
  imageRef: string;
  purpose: string;
  features: readonly ("caption" | "objects" | "text")[];
}

export interface VisionResult {
  summary: string;
  labels: string[];
  generatedAt: string;
}

export interface VisionService {
  analyze(request: VisionRequest): Promise<VisionResult>;
}
