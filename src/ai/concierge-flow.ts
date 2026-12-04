import { genkit, z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import type { Answer, AnswerChunk, ConciergeInput } from '../shared/concierge.models';
import { agendaAsText, bookSeat, lookUpSeats } from './schedule';
import { mockAnswer } from './mock-concierge';

// Loads GEMINI_API_KEY and MOCK_AI from .env. A variable set in the shell wins over .env.
try {
  process.loadEnvFile();
} catch {
  // No .env file: use the shell's environment only.
}

export const mockMode = !process.env['GEMINI_API_KEY'] || process.env['MOCK_AI'] === '1';

const ai = genkit({ plugins: mockMode ? [] : [googleAI()] });

const TicketSchema = z.object({
  session: z.string(),
  speaker: z.string(),
  seatsLeft: z.number(),
  time: z.string(),
});

/* Tool calling: the model decides it needs real data and calls this function. */
export const checkTickets = ai.defineTool(
  {
    name: 'checkTicketAvailability',
    description:
      'Seats left for a DevFest Buea session. Call it for every question about seats, tickets, places or how full a session is.',
    inputSchema: z.object({
      session: z.string().describe('Talk title, topic or speaker, for example "open source talk"'),
    }),
    outputSchema: TicketSchema.nullable().describe('null when no session matches'),
  },
  async ({ session }) => lookUpSeats(session),
);

const InputSchema = z.object({
  question: z.string().min(1).max(500),
  history: z
    .array(z.object({ role: z.enum(['user', 'model']), text: z.string().max(4000) }))
    .max(20),
});

const ChunkSchema = z.object({ text: z.string().optional(), ticket: TicketSchema.optional() });
const AnswerSchema = z.object({ text: z.string(), tickets: z.array(TicketSchema) });

const SYSTEM = `You are the Smart DevFest Concierge, the assistant for attendees of DevFest Buea 2026.

The programme. These are the only sessions that exist:
${agendaAsText()}

Rules:
- Answer only questions about this event: sessions, speakers, times, breaks and seats.
- The event has two days. If the attendee does not say which day, assume Day 2.
- A speaker block has its talks one after the other, in the order listed, within the block's
  time. They are not parallel. The programme gives no exact time per speaker.
- The programme has no rooms. If asked where something is, say rooms are not listed yet.
- For any question about seats, tickets, places or how full a session is, call the
  checkTicketAvailability tool. Never guess seat numbers.
- You cannot book seats yourself. When the attendee wants to book, reserve or register
  for a session, call checkTicketAvailability for it. The page then shows the session
  card with a "Book my seat" button, and the attendee confirms there with their name.
  Tell them to press "Book my seat" on the card. Do not say where the card is on the
  screen. Never say a seat is booked.
- Follow-up questions like "Which one is about Angular?" refer to your previous answer.
- Keep answers short: one to three sentences, or a short list with one session per line
  written as "- Title, by Speaker". Plain text only, no Markdown headings or bold.`;

/** Models to try in order. GEMINI_MODEL in .env, if set, goes first. */
const MODELS = [
  ...new Set(
    [
      process.env['GEMINI_MODEL'],
      'gemini-3.5-flash',
      'gemini-flash-latest',
      'gemini-flash-lite-latest',
    ].filter((m): m is string => !!m?.trim()),
  ),
];

/** Overloaded or rate-limited: worth trying another model. */
function isBusy(error: unknown): boolean {
  const status = (error as { status?: string })?.status;
  return (
    status === 'UNAVAILABLE' || status === 'RESOURCE_EXHAUSTED' || status === 'DEADLINE_EXCEEDED'
  );
}

/* ⑥ The flow: streams the answer back, one chunk at a time. */
export const conciergeFlow = ai.defineFlow(
  {
    name: 'concierge',
    inputSchema: InputSchema,
    outputSchema: AnswerSchema,
    streamSchema: ChunkSchema,
  },
  async (input, { sendChunk }) => {
    if (mockMode) {
      return streamMockAnswer(input, sendChunk);
    }

    // A busy model (503) is skipped for the next one, as long as nothing was streamed yet.
    for (const [i, model] of MODELS.entries()) {
      const answer: Answer = { text: '', tickets: [] };
      try {
        const { stream, response } = ai.generateStream({
          model: googleAI.model(model),
          system: SYSTEM,
          messages: input.history.map((m) => ({ role: m.role, content: [{ text: m.text }] })),
          prompt: input.question,
          tools: [checkTickets],
        });

        for await (const chunk of stream) {
          if (chunk.role === 'tool') {
            // The tool's result, streamed by Genkit as soon as the tool returns.
            for (const part of chunk.content) {
              const result = TicketSchema.safeParse(part.toolResponse?.output);
              if (part.toolResponse?.name === 'checkTicketAvailability' && result.success) {
                answer.tickets.push(result.data);
                sendChunk({ ticket: result.data });
              }
            }
          } else if (chunk.text) {
            answer.text += chunk.text;
            sendChunk({ text: chunk.text });
          }
        }
        await response;
        console.log(`[concierge] answered with ${model}`);
        return answer;
      } catch (error) {
        const nothingSent = !answer.text && answer.tickets.length === 0;
        if (nothingSent && isBusy(error) && i < MODELS.length - 1) {
          console.warn(`[concierge] ${model} is busy, trying ${MODELS[i + 1]}`);
          continue;
        }
        throw error;
      }
    }
    throw new Error('No model configured');
  },
);

/* Booking: a plain flow, no model. The page calls it only after the attendee presses
   "Confirm", so the AI suggests and a person decides. */
const BookingSchema = z.object({
  ok: z.boolean(),
  session: z.string(),
  name: z.string(),
  seatsLeft: z.number(),
  code: z.string().optional(),
  message: z.string(),
});

export const bookingFlow = ai.defineFlow(
  {
    name: 'book',
    inputSchema: z.object({
      session: z.string().min(1).max(200),
      name: z.string().trim().min(2).max(60),
    }),
    outputSchema: BookingSchema,
  },
  async ({ session, name }) => bookSeat(session, name),
);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Offline answer: same stream shape as live mode, with a pause and a word every 40 ms. */
async function streamMockAnswer(
  input: ConciergeInput,
  sendChunk: (chunk: AnswerChunk) => void,
): Promise<Answer> {
  const plan = mockAnswer(input);
  const answer: Answer = { text: plan.text, tickets: [] };
  await sleep(600); // "thinking"
  if (plan.toolResult) {
    await sleep(400); // the tool call
    answer.tickets.push(plan.toolResult);
    sendChunk({ ticket: plan.toolResult });
  }
  for (const piece of plan.text.match(/\S+\s*/g) ?? []) {
    await sleep(40);
    sendChunk({ text: piece });
  }
  return answer;
}
