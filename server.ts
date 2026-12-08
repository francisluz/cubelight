/**
 * Runs the Cubelight dev server: `npx tsx server.ts` (or `npm run dev`).
 * PORT picks the port (default 3000). The Gemini dev proxy lives in
 * dev/geminiProxy.ts and reads GEMINI_API_KEY from .env.
 * There is no production server: Cubelight ships as a static Entry App bundle.
 */
import { createServer } from 'vite';

const port = Number(process.env.PORT) || 3000;
const server = await createServer({ server: { port, strictPort: true, host: true, hmr: { port: port + 20000 } } });
await server.listen();
server.printUrls();
