import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { expressHandler } from '@genkit-ai/express';
import { bookingFlow, conciergeFlow, mockMode } from './ai/concierge-flow';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * SLIDE 10 - the AI endpoint. Angular SSR already gave us this Express server; one line
 * adds the Genkit flow. The browser only ever sees /api/concierge, never the API key.
 */
app.post('/api/concierge', express.json(), expressHandler(conciergeFlow));

/** Books a seat. Called by the page only after the attendee confirms on the ticket card. */
app.post('/api/book', express.json(), expressHandler(bookingFlow));

/** Tells the page whether it is talking to Gemini or to the offline mock. */
app.get('/api/status', (_req, res) => {
  res.json({ mock: mockMode });
});

console.log(
  mockMode
    ? '[concierge] AI mode: MOCK (GEMINI_API_KEY empty in .env, or MOCK_AI=1)'
    : '[concierge] AI mode: Gemini (key loaded from .env or the shell)',
);

/**
 * Serve static files from /browser
 */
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
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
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
