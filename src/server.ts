import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';
import {GoogleGenAI} from '@google/genai';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

app.use(express.json());

// Initialize Gemini API
const ai = new GoogleGenAI({apiKey: process.env['GEMINI_API_KEY'] || ''});

// AI Safety & Legal Guidance Assistant endpoint
app.post('/api/ai-chat', async (req, res) => {
  try {
    const {message, history} = req.body;
    
    if (!process.env['GEMINI_API_KEY']) {
      return res.json({
        reply: "The AI Safety Advisor is currently offline. If you are in immediate danger in South Africa, please call SAPS on 10111 or Emergency 112 (free from any cellphone). For 24/7 support, call the GBV Command Centre on 0800 428 428 or Childline on 116."
      });
    }

    const systemInstruction = `You are SafeHaven AI, a calm, supportive assistant for South Africa helping people with gender-based violence (GBV) safety planning and family protection.
Use simple South African English. Keep answers short and practical so they are easy to read on a cellphone with low data.
Always put physical safety first. If someone is in immediate danger, tell them to call SAPS on 10111 or Emergency 112 (free from any cellphone, even without airtime).
Only refer to these South African helplines:
- SAPS Police: 10111
- Emergency (any cellphone): 112
- GBV Command Centre (24/7 free): 0800 428 428
- Childline South Africa (24/7 free): 116
Never give US numbers like 911. Do not claim this app sends SMS silently or tracks devices in the background. Give practical safety steps, how to document incidents safely, and general info about South African protection orders without giving formal legal advice.`;

    const contents = [
      ...(history || []).map((h: { role: string; content: string }) => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{text: h.content}]
      })),
      {role: 'user', parts: [{text: message}]}
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    return res.json({reply: response.text || "I am here to support you. Please stay safe and reach out to our emergency resources if needed."});
  } catch (err: unknown) {
    console.error('AI Chat Error:', err);
    const message = err instanceof Error ? err.message : 'Failed to generate AI response';
    return res.status(500).json({error: message});
  }
});

/**
 * Serve static files from /browser
 * Keep service worker and manifest uncached so PWA updates propagate immediately.
 */
app.get(['/sw.js', '/manifest.webmanifest'], (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  if (req.path === '/manifest.webmanifest') {
    res.type('application/manifest+json');
  }
  next();
});

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);

