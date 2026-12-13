export type PriorityLevel = 'PRIO_CRITICAL' | 'PRIO_HIGH' | 'PRIO_NORMAL';

export interface HealthResponse {
  status: string;
  [key: string]: unknown;
}

export interface ModelMetricsResponse {
  model_arch: string | null;
  num_classes: number | null;
  best_val_accuracy: number | null;
  macro_f1: number | null;
  avg_inference_ms_per_sample: number | null;
  best_epoch: number | null;
  [key: string]: unknown;
}

export interface DebugModelResponse {
  checkpoint_path: string;
  checkpoint_exists: boolean;
  torch_available: boolean;
  loaded: boolean;
  modality: string | null;
  model_arch: string | null;
  num_classes: number | null;
  best_val_accuracy: number | null;
  qnx_runtime_verified: boolean;
  verified_by_human: boolean;
  load_error?: string;
}

export interface EventRequestPayload {
  seq_id: number;
  priority: PriorityLevel;
  confidence: number;
}

export interface PredictImagePayload {
  image_base64: string;
  seq_id: number;
  priority: PriorityLevel;
  filename: string;
}

export interface InferenceResult {
  seq_id: number;
  priority: PriorityLevel;
  confidence: number;
  bbox_xyxy: [number, number, number, number];
  verified_by_human: boolean;
  model_source: string;
  predicted_class_idx: number | null;
  predicted_label: string | null;
}

export interface EventResponse {
  accepted: boolean;
  filename?: string;
  event: EventRequestPayload;
  inference: InferenceResult;
  qnx_runtime_verified: boolean;
  verified_by_human: boolean;
}

export interface TelemetryRecord {
  id: string;
  timestamp: string;
  payload: EventRequestPayload;
  response: EventResponse;
  rttMs: number;
}