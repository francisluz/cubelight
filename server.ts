import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface StepDigestInput {
  id: number;
  suggestedPhase: number;
  yMin: number;
  yMax: number;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  blockCount: number;
  topBlocks: { name: string; mcId: string; count: number }[];
  spatialHints: string[];
}

interface GenerateManualRequest {
  fileName: string;
  format: string;
  author?: string;
  dimensions: { width: number; height: number; length: number };
  totalBlocks: number;
  paletteSummary: { name: string; mcId: string; count: number }[];
  manualStyle: 'survival' | 'beginner-coop' | 'technical';
  customTitle?: string;
  steps: StepDigestInput[];
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /503|500|429|UNAVAILABLE|DEADLINE_EXCEEDED/i.test(msg);
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
    }
  }
  throw lastError;
}

const manualResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Clean, evocative architectural title for this Minecraft build (2-5 words).',
    },
    tagline: {
      type: Type.STRING,
      description: 'One concise sentence describing the structure, style, and standout features.',
    },
    difficulty: {
      type: Type.STRING,
      description: 'Exactly one of: Starter, Intermediate, Masterpiece',
    },
    estimatedTime: {
      type: Type.STRING,
      description: 'Realistic survival build duration estimate, e.g. "1.5–2 hrs · Survival"',
    },
    phases: {
      type: Type.ARRAY,
      description: 'Ordered construction phases grouping the steps (e.g. Foundation, Walls, Roof, Finishing).',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER, description: '1-based phase ID matching step.phase' },
          title: { type: Type.STRING, description: 'Phase label like "Phase 1 · Foundation & Plinth"' },
          stageRange: { type: Type.STRING, description: 'Step range label like "Steps 1–2"' },
        },
        required: ['id', 'title', 'stageRange'],
      },
    },
    steps: {
      type: Type.ARRAY,
      description: 'One LEGO-manual style instruction entry for EVERY input step ID in exact order.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER, description: 'Exact matching step ID from the input digest.' },
          phase: { type: Type.INTEGER, description: 'Matching phase ID from phases[].' },
          shortLabel: { type: Type.STRING, description: '2-3 word sidebar label, e.g. "Stone Plinth"' },
          title: { type: Type.STRING, description: 'Clear step heading, e.g. "Lay the Cobblestone Foundation & Floor"' },
          subtitle: {
            type: Type.STRING,
            description: '1-2 crisp sentences explaining what this step builds and how it connects to prior layers.',
          },
          symmetryTip: {
            type: Type.STRING,
            description: 'Practical alignment or counting tip referencing the real X/Y/Z bounds.',
          },
          kidJob: {
            type: Type.STRING,
            description: 'Fun, specific task for a co-op partner or secondary builder on this step.',
          },
          instructions: {
            type: Type.ARRAY,
            description: '2 to 4 concrete sub-step checklists with real block names and exact X/Y/Z coordinate ranges.',
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Short actionable imperative title.' },
                detail: { type: Type.STRING, description: 'Specific placement guidance naming exact blocks & counts.' },
                coords: { type: Type.STRING, description: 'Coordinate guide like "X -5..+5, Z -4..+4, Y 1–3"' },
              },
              required: ['title', 'detail', 'coords'],
            },
          },
        },
        required: ['id', 'phase', 'shortLabel', 'title', 'subtitle', 'symmetryTip', 'kidJob', 'instructions'],
      },
    },
  },
  required: ['title', 'tagline', 'difficulty', 'estimatedTime', 'phases', 'steps'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/generate-manual', async (req, res) => {
    try {
      const body = req.body as Partial<GenerateManualRequest>;
      if (
        !body ||
        typeof body.fileName !== 'string' ||
        !body.dimensions ||
        !Array.isArray(body.steps) ||
        body.steps.length === 0 ||
        body.steps.length > 24
      ) {
        return res.status(400).json({
          error: 'Invalid schematic digest payload. Expected dimensions and 1–24 steps.',
        });
      }

      const ai = createGeminiClient();

      const styleGuide =
        body.manualStyle === 'beginner-coop'
          ? 'Write warm, encouraging instructions ideal for beginners and two players building together in co-op, breaking every step into simple visual landmarks.'
          : body.manualStyle === 'technical'
          ? 'Write crisp, CAD-like architectural builder instructions emphasizing structural alignment, exact coordinate offsets, block transitions, and efficient survival scaffolding.'
          : 'Write clear, tactile LEGO Builder-style Minecraft survival instructions with logical construction flow, exact material callouts, and practical alignment tips.';

      const systemInstruction = [
        'You are the lead architectural manual writer for Blockplan, a 3D LEGO-style Minecraft construction manual app.',
        'You receive a parsed spatial digest of a real Minecraft schematic (.litematic, .schem, .nbt, or .schematic) sliced into sequential build steps.',
        'Every step digest includes the real X/Y/Z coordinate bounds, exact block counts, block names, and detected architectural zones.',
        'Rules:',
        '1. Return strictly valid JSON matching the provided schema.',
        '2. Include EVERY step ID from the input digest in exact ascending order (do not drop or invent step IDs).',
        '3. Ground every placement instruction, material name, and coordinate string in the actual numbers provided in the digest—never fabricate blocks that are not in that step.',
        '4. Group steps cleanly into 2 to 4 meaningful construction phases (e.g., Foundation, Ground Structure, Upper Walls & Roof, Finishing & Lighting).',
        styleGuide,
      ].join('\n');

      const promptPayload = {
        fileName: body.fileName,
        format: body.format,
        author: body.author || undefined,
        customTitle: body.customTitle || undefined,
        dimensions: body.dimensions,
        totalBlocks: body.totalBlocks,
        topMaterials: (body.paletteSummary ?? []).slice(0, 14),
        steps: body.steps,
      };

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Create a complete step-by-step Blockplan Minecraft construction manual from this parsed schematic digest:\n\n${JSON.stringify(
            promptPayload
          )}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: manualResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Gemini returned an empty manual response. Please try generating again.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ manual: parsed, model: 'gemini-4-hydrogen' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI build manual.';
      console.error('[api/ai/generate-manual] error:', message);
      const isAuth = /PERMISSION_DENIED|API_KEY_INVALID|403|401|not configured/i.test(message);
      const isQuota = /RESOURCE_EXHAUSTED|429/i.test(message);
      const status = isAuth ? 401 : isQuota ? 429 : 500;
      return res.status(status).json({
        error: isAuth
          ? 'Gemini API key issue detected. Please verify your API key in Settings > Secrets.'
          : isQuota
          ? 'Gemini API quota reached. Please wait a moment or select a billing-enabled key in Settings > Secrets.'
          : message,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blockplan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
