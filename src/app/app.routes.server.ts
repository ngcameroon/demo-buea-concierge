import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * The chat page renders in the browser: it only does work after the user asks something.
 * server.ts still hosts the Genkit endpoint, which is the part this demo is about.
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
