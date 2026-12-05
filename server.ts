import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import {
  analyzeMealPipeline,
  coachChatPipeline,
  compactCoachDayPipeline,
} from './server/aiPipeline';
import { processBackgroundMealJob } from './server/backgroundMealWorker';
import { verifyFirebaseIdToken } from './server/firestoreRest';
import type {
  CoachDailySummary,
  CoachMessage,
  DayLog,
  FoodLibraryItem,
  MealSlot,
  UserProfile,
} from './src/types/nutrition';
import { getKosovoDateInfo } from './src/utils/nutrition';

const PORT = Number(process.env.PORT) || 3000;
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const activeServerJobs = new Set<string>();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, backgroundWorker: true });
  });

  // Persistent Railway / Node background meal job endpoint: verifies caller token,
  // responds 202 immediately so closing the app never interrupts analysis or Firebase logging.
  app.post('/api/analyze-meal-job', async (req, res) => {
    try {
      const authHeader = req.headers.authorization ?? '';
      const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
      if (!bearerMatch?.[1]) {
        res.status(401).json({ error: 'Authorization Bearer token is required.' });
        return;
      }

      const idToken = bearerMatch[1].trim();
      const { uid } = await verifyFirebaseIdToken(idToken);

      const body = req.body as {
        jobId?: string;
        targetDateKey?: string;
        imageBase64?: string;
        mimeType?: string;
        description?: string;
        mealSlot?: MealSlot;
        foodLibrary?: FoodLibraryItem[];
        profileContext?: {
          calorieBlockers?: string[];
          aiNotes?: string;
          foodLibrary?: FoodLibraryItem[];
        };
      };

      const jobId = typeof body.jobId === 'string' ? body.jobId.trim() : '';
      if (!VALID_ID_REGEX.test(jobId)) {
        res.status(400).json({ error: 'Valid jobId is required.' });
        return;
      }

      const hasDesc = typeof body.description === 'string' && body.description.trim().length > 0;
      const hasImg = typeof body.imageBase64 === 'string' && body.imageBase64.length > 0;
      if (!hasDesc && !hasImg) {
        res.status(400).json({ error: 'Meal photo or description is required.' });
        return;
      }

      const targetDateKey =
        typeof body.targetDateKey === 'string' && VALID_DATE_REGEX.test(body.targetDateKey)
          ? body.targetDateKey
          : getKosovoDateInfo().dateKey;

      const foodLibrary = Array.isArray(body.foodLibrary)
        ? body.foodLibrary
        : Array.isArray(body.profileContext?.foodLibrary)
          ? body.profileContext.foodLibrary
          : [];

      const jobKey = `${uid}:${jobId}`;
      if (!activeServerJobs.has(jobKey)) {
        activeServerJobs.add(jobKey);
        void processBackgroundMealJob({
          uid,
          idToken,
          jobId,
          targetDateKey,
          imageBase64: typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined,
          mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          mealSlot: body.mealSlot,
          profileContext: body.profileContext,
          foodLibrary,
        }).finally(() => {
          activeServerJobs.delete(jobKey);
        });
      }

      res.status(202).json({
        accepted: true,
        mode: 'background',
        jobId,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to start background meal job.';
      console.error('[Analyze meal job error]', message);
      res.status(401).json({ error: message });
    }
  });

  // Analyze meal photo or description (Gemini Cascade + Food Library + USDA + Branded Groq Search + Kosovo Time)
  app.post('/api/analyze-meal', async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: string;
        mimeType?: string;
        description?: string;
        mealSlot?: MealSlot;
        foodLibrary?: FoodLibraryItem[];
        profileContext?: {
          calorieBlockers?: string[];
          aiNotes?: string;
          foodLibrary?: FoodLibraryItem[];
        };
      };

      const foodLibrary = Array.isArray(body.foodLibrary)
        ? body.foodLibrary
        : Array.isArray(body.profileContext?.foodLibrary)
          ? body.profileContext.foodLibrary
          : [];

      const result = await analyzeMealPipeline({
        imageBase64: typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined,
        mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
        description: typeof body.description === 'string' ? body.description : undefined,
        mealSlot: body.mealSlot,
        profileContext: body.profileContext,
        foodLibrary,
      });

      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze meal.';
      console.error('[Analyze meal error]', message);
      res.status(502).json({ error: message });
    }
  });

  // Bryan Johnson longevity coach endpoint (reads compact food ledger + compacted past memories + today's messages)
  app.post('/api/coach', async (req, res) => {
    try {
      const body = req.body as {
        message?: string;
        profile?: UserProfile;
        days?: DayLog[];
        todayMessages?: CoachMessage[];
        pastMemories?: CoachDailySummary[];
      };

      const messageText = (body.message ?? '').trim();
      if (!messageText) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      if (!body.profile) {
        res.status(400).json({ error: 'User profile context is required.' });
        return;
      }

      const aiResponse = await coachChatPipeline({
        message: messageText,
        profile: body.profile,
        days: Array.isArray(body.days) ? body.days : [],
        todayMessages: Array.isArray(body.todayMessages) ? body.todayMessages : [],
        pastMemories: Array.isArray(body.pastMemories) ? body.pastMemories : [],
      });

      res.json(aiResponse);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Your coach is temporarily unavailable.';
      console.error('[Coach chat error]', message);
      res.status(502).json({ error: message });
    }
  });

  // Compact a past day's Coach conversation into a concise memory digest
  app.post('/api/coach/compact', async (req, res) => {
    try {
      const body = req.body as {
        dateKey?: string;
        messages?: Array<{ role: string; content: string }>;
        coachName?: string;
      };
      if (!body.dateKey || !Array.isArray(body.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'dateKey and non-empty messages are required.' });
        return;
      }
      const compacted = await compactCoachDayPipeline({
        dateKey: body.dateKey,
        messages: body.messages,
        coachName: typeof body.coachName === 'string' ? body.coachName : undefined,
      });
      res.json(compacted);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to compact chat history.';
      console.error('[Compact error]', message);
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Tramonto AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
