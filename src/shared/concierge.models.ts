// Types shared by the browser (src/app) and the server (src/ai). Plain TypeScript only,
// so the browser bundle never pulls in Genkit or Zod.

/** One past message, sent back to the server so follow-up questions have context. */
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

/** What the browser sends to POST /api/concierge. */
export interface ConciergeInput {
  question: string;
  history: ChatMessage[];
}

/** What the checkTicketAvailability tool returns, and what the ticket card shows. */
export interface Ticket {
  session: string;
  speaker: string;
  seatsLeft: number;
  /** "Day 2, 1:50 PM – 3:00 PM" */
  time: string;
}

/** One streamed piece: some answer text, or a tool result to show as a card. */
export interface AnswerChunk {
  text?: string;
  ticket?: Ticket;
}

/** A whole answer, built up chunk by chunk. */
export interface Answer {
  text: string;
  tickets: Ticket[];
}

/** What the browser sends to POST /api/book, after the attendee confirms. */
export interface BookingInput {
  session: string;
  name: string;
}

/** The server's answer to a booking. */
export interface BookingResult {
  ok: boolean;
  session: string;
  name: string;
  seatsLeft: number;
  /** Booking code, when ok. */
  code?: string;
  message: string;
}
