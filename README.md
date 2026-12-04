# Smart DevFest Concierge

The demo for **"The AI-Powered Frontend: Building Intelligent Web Apps with Angular"**,
DevFest Buea 2026 (slide 14, "Demo: Smart DevFest Concierge").

A single chat screen for attendees. It answers questions about the sessions, streams the
answer word by word, remembers the conversation, calls a server-side tool to check how
many seats are left, and books a seat once the attendee confirms.
Angular 22 + Angular SSR + Genkit + Gemini.

> `src/ai/schedule.ts` holds the DevFest Buea 2026 programme (both days). Two things are
> **not** in the agenda: rooms (so the app shows day and time instead) and seat numbers.
> **The seat counts are demo numbers**, made up so the ticket tool has something to
> return.

## Get started

Node 22.22.3+ or 24.15+ (required by Angular CLI 22).

```bash
git clone https://github.com/ngcameroon/demo-buea-concierge.git
cd demo-buea-concierge
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm start              # http://localhost:4200
```

With an empty key the app runs in mock mode, offline. Add a Gemini key for live answers
(see below).

### Mock mode or live Gemini

The API key goes in **`.env`** (git-ignored, read only by the server):

```ini
GEMINI_API_KEY=
MOCK_AI=0
```

- **Empty key = mock mode** (yellow "Mock mode" badge). Answers come from the
  programme with simple rules, through the same tool function and the same stream. Works
  with no Wi-Fi.
- **Live mode:** paste a key from https://aistudio.google.com/apikey after the `=`,
  save, **restart `npm start`**. The badge turns green, "Live: Gemini", and the terminal
  prints `[concierge] AI mode: Gemini`, then `[concierge] answered with <model>` after
  each answer.
- **Models:** tried in order `gemini-3.5-flash`, `gemini-flash-latest`,
  `gemini-flash-lite-latest`. If one is overloaded (503) before it has streamed
  anything, the next one is used (`gemini-flash-latest` was often overloaded while this
  was built, which is why it is not first). Set `GEMINI_MODEL=...` in `.env` to put
  another model first.
- **Bad Wi-Fi with a key:** set `MOCK_AI=1`, restart.
- Keep the key empty rather than writing a placeholder like `your-key-here`: any
  non-empty value switches to live mode and every answer would fail.

## Where each slide lives in the code

| Slide                       | File                                               | What to point at                                                       |
| --------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------- |
| ② Signals                   | `src/app/concierge.ts`                             | `draft` (every keystroke) vs `submitted` (only on Ask)                 |
| ③④ `resource({ stream })`   | `src/app/concierge.ts`                             | `reply`: `params`, `stream`, `streamFlow`, `abortSignal`               |
| ⑤ `linkedSignal()`          | `src/app/concierge.ts`                             | `history`, and `ask()` sending it with each question                   |
| ③ loading / error / retry   | `src/app/concierge.html`                           | thinking dots, error card, `reply.reload()`                            |
| ⑥ Genkit in SSR             | `src/server.ts`                                    | `app.post('/api/concierge', …, expressHandler(conciergeFlow))`         |
| ⑥ The flow                  | `src/ai/concierge-flow.ts`                         | `defineFlow`, `generateStream`, `sendChunk`                            |
| ⑦ Tool calling              | `src/ai/concierge-flow.ts`                         | `checkTickets = ai.defineTool(...)`, the `role === 'tool'` chunk       |
| ⑦ The ticket card           | `src/app/concierge.html`                           | the `.ticket` block rendering the tool's JSON                          |
| Booking (a person confirms) | `src/app/concierge.ts`, `src/ai/concierge-flow.ts` | `confirmBooking()` → `runFlow('/api/book')` → `bookingFlow` (no model) |

## Stage script (about 10 minutes)

Before the talk: `npm start` running, browser open on http://localhost:4200, VS Code open
on this folder.

1. **`src/app/concierge.ts`** (3 min). Top to bottom: `draft` and `submitted` (②),
   `reply = resource({ params, stream })` (③④), `history = linkedSignal(...)` (⑤),
   then `ask()`: _"the browser keeps the conversation and sends it every time."_
2. **`src/app/concierge.html`** (1 min). The error card with `reply.reload()`, the
   thinking dots, the ticket card.
3. **`src/server.ts`** (30 s). The one line that adds the endpoint.
4. **`src/ai/concierge-flow.ts`** (2 min). `checkTickets` (the tool), the system prompt
   with the agenda, the `for await` loop: text chunks and the `role === 'tool'` chunk.
5. **The browser** (3 min). Click the three suggestions, in order:
   - **"What's on at 11:20?"**: the pill goes `thinking → streaming → done`, the answer
     types itself out: your own block, Namkat Cedrick's talk and yours.
   - **"Which one is about Angular?"**: it knows what "one" means, because the history
     was sent. It answers with this talk.
   - **"Seats left for the open source talk?"**: the ticket card appears (from the
     tool), "9 seats left" for Collins Chuwa's talk, then the text. Seat numbers are
     demo numbers.
   - **"Book me a seat for the Angular talk"**: the AI shows the card with a **Book my
     seat** button and says to press it. It cannot book by itself. Press it, type a
     name, **Confirm**: "✓ Booked for … · code DFB-101", and the count drops by one.
     Line to land: _"The AI suggests, a person decides. The booking endpoint has no
     model in it at all."_
6. **F12 → Network** (1 min). Ask again, click the `concierge` request: it goes to our
   own server, the response is a stream of `data:` lines, and there is no API key
   anywhere.

Optional, to show the error state: stop `npm start` (Ctrl+C), ask something, show the
error card, start the server again, click **Try again**.

**If you are in mock mode on stage, say so:** _"No network right now, so the server
answers from the agenda with simple rules. Same tool, same stream, same signals."_
The badge already says it.

## Tests

```powershell
npm test         # 14 tests
npm run build
```

- `src/ai/mock-concierge.spec.ts`: the three stage questions work offline, in order;
  the follow-up only works with the history; seat questions go through the tool; a full
  session says "full"; speaker names, lunch and Day 1 times work; the model's system
  prompt contains both days.
- `src/app/concierge.spec.ts`: welcome card, suggestions, mock badge; typing sends no
  request, and Ask sends exactly one to `/api/concierge` with the question.

## Booking

- The AI never books. For "book me a seat…" it calls `checkTicketAvailability`, the
  card shows **Book my seat**, the attendee types a name and presses **Confirm**.
- Only then does the page call `POST /api/book` (`bookingFlow`, a Genkit flow with no
  model): one seat per name per session, refused when the session is full, booking code
  `DFB-101`, `DFB-102`, …
- Bookings and seat counts live in memory: restarting the server resets them. Fine for
  a demo; a real app would use a database and real attendee accounts.

## Checked on 4 December 2026

- `npm run build` and `npm test` (14 tests) pass.
- **Booking, live with Gemini:** "Book me a seat for the Angular talk" showed the card
  and the instruction to press the button; Confirm stayed disabled until a name was
  typed; confirming gave "✓ Booked for Ada Lovelace · code DFB-101"; asking again showed
  28 seats instead of 29.
- **Live, with real Gemini** (`gemini-3.5-flash`), in headless Chrome against
  `npm start`, the three stage questions in order: each went
  `thinking → streaming → done`. Answers: Midday Speaker Block 2 with Namkat Cedrick and
  Mofiro Jean; then "The AI-Powered Frontend … by Mofiro Jean is about Angular"; then
  Gemini called `checkTicketAvailability` and the card showed "Contributing to open
  source in the age of AI, 9 seats left, Collins Chuwa · Day 2, 1:50 PM – 3:00 PM".
  Typing sent no request. No console errors.
- Mock mode, same three questions (earlier agenda, same code path): streamed, history
  and ticket card all worked; the unit tests cover the current agenda offline.
- Error state: with the first request failed on purpose, the error card and **Try again**
  appear, and Try again streams the answer.
- `gemini-flash-latest` returned 503 "high demand" repeatedly on 4 December; the
  fallback order above avoids it.
- Answers from a real model vary from run to run. Rehearse once on the venue Wi-Fi, and
  keep `MOCK_AI=1` as the plan B.
