import type { AiGeneratedManualPayload } from '../utils/schematicParser';

export type ManualStyle = 'survival' | 'beginner-coop' | 'technical';

export interface ManualRequest {
  fileName: string;
  format: string;
  author?: string;
  customTitle?: string;
  dimensions: { width: number; height: number; length: number };
  totalBlocks: number;
  paletteSummary: { name: string; mcId: string; count: number }[];
  manualStyle: ManualStyle;
  steps: unknown[];
}

/** Writes step names and text for a sliced build. */
export async function writeManual(req: ManualRequest): Promise<AiGeneratedManualPayload> {
  const res = await fetch('/api/ai/generate-manual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `The AI call failed (${res.status}).`);
  if (!data?.manual || !Array.isArray(data.manual.steps)) throw new Error('The AI sent back something unexpected. Try again.');
  return data.manual as AiGeneratedManualPayload;
}
