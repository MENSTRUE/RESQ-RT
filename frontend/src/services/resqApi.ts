import type {
  DebugModelResponse,
  EventRequestPayload,
  EventResponse,
  HealthResponse,
  ModelMetricsResponse,
  PredictImagePayload,
} from '../types/api';

export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'https://syaefur-resq-rt-api.hf.space';

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 20000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Gateway returned HTTP ${res.status} on ${path}`);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeoutMs / 1000}s. Hugging Face Space may be waking up.`);
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Unexpected network error while contacting RESQ-RT Gateway.');
  } finally {
    window.clearTimeout(timer);
  }
}

export function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>('/health');
}

export function getModelMetrics(): Promise<ModelMetricsResponse> {
  return fetchJson<ModelMetricsResponse>('/model/metrics');
}

export function getDebugModel(): Promise<DebugModelResponse> {
  return fetchJson<DebugModelResponse>('/debug/model');
}

export async function dispatchTelemetryEvent(
  payload: EventRequestPayload
): Promise<{ response: EventResponse; rttMs: number }> {
  const t0 = performance.now();
  const response = await fetchJson<EventResponse>('/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const rttMs = Math.round(performance.now() - t0);
  return { response, rttMs };
}

export async function predictImageFrame(
  payload: PredictImagePayload
): Promise<{ response: EventResponse; rttMs: number }> {
  const t0 = performance.now();
  const raw = await fetchJson<Partial<EventResponse> & Pick<EventResponse, 'accepted' | 'event' | 'inference'>>(
    '/predict',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  const rttMs = Math.round(performance.now() - t0);
  const response: EventResponse = {
    accepted: raw.accepted,
    filename: raw.filename ?? payload.filename,
    event: raw.event,
    inference: raw.inference,
    qnx_runtime_verified: Boolean(raw.qnx_runtime_verified ?? false),
    verified_by_human: Boolean(raw.verified_by_human ?? raw.inference?.verified_by_human ?? false),
  };
  return { response, rttMs };
}