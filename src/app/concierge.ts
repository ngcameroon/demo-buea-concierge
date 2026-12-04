// The browser side of the Smart DevFest Concierge. Every AI feature from the slides is
// in this file: ② signals, ③④ resource({ stream }), ⑤ linkedSignal.
import {
  Component,
  ElementRef,
  ResourceStreamItem,
  afterRenderEffect,
  computed,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { runFlow, streamFlow } from 'genkit/beta/client';
import type {
  Answer,
  AnswerChunk,
  BookingInput,
  BookingResult,
  ChatMessage,
  ConciergeInput,
  Ticket,
} from '../shared/concierge.models';

/** A question as sent: its text plus the conversation so far. */
export interface Question {
  id: number;
  text: string;
  history: ChatMessage[];
}

export interface Turn {
  q: Question;
}

/** An answer while it streams in. done = the stream has finished. */
export interface LiveAnswer extends Answer {
  done: boolean;
}

export type ReplyStatus = 'idle' | 'thinking' | 'streaming' | 'done' | 'error';

const EMPTY: LiveAnswer = { text: '', tickets: [], done: false };

export const SUGGESTIONS = [
  "What's on at 11:20?",
  'Which one is about Angular?',
  'Seats left for the open source talk?',
  'Book me a seat for the Angular talk',
];

@Component({
  selector: 'app-concierge',
  imports: [NgTemplateOutlet],
  templateUrl: './concierge.html',
  styleUrl: './concierge.css',
})
export class Concierge {
  protected readonly suggestions = SUGGESTIONS;
  protected readonly server = httpResource<{ mock: boolean }>(() => '/api/status');

  /* ② Signals hold the AI's state. Typing only changes draft: no request, no cost. */
  protected readonly draft = signal('');
  protected readonly submitted = signal<Question | undefined>(undefined);

  /* ③④ resource({ stream }): one request per submitted question, streamed into a signal. */
  protected readonly reply = resource({
    params: () => this.submitted(), // undefined → idle, no request
    stream: async ({ params, abortSignal }) => {
      const out = signal<ResourceStreamItem<LiveAnswer>>({ value: EMPTY });
      const { stream } = streamFlow<Answer, AnswerChunk>({
        url: '/api/concierge',
        input: { question: params.text, history: params.history } satisfies ConciergeInput,
        abortSignal, // a new question cancels this one
      });
      (async () => {
        for await (const chunk of stream) {
          out.update((s) => ({ value: addChunk(valueOf(s), chunk) }));
        }
        out.update((s) => ({ value: { ...valueOf(s), done: true } }));
      })().catch((error) => {
        if (!abortSignal.aborted) {
          out.set({ error });
        }
      });
      return out;
    },
  });

  /* linkedSignal(): each new question is added to the history instead of replacing it. */
  protected readonly history = linkedSignal<Question | undefined, Turn[]>({
    source: this.submitted,
    computation: (q, previous) => (q ? [...(previous?.value ?? []), { q }] : []),
  });

  /** Answers to earlier questions, kept when the next question replaces the live one. */
  protected readonly answers = signal<Record<number, LiveAnswer>>({});

  /** The answer streaming in now. value() throws in the error state, so check hasValue(). */
  protected readonly live = computed(() =>
    this.reply.hasValue() ? this.reply.value() : undefined,
  );

  protected readonly status = computed<ReplyStatus>(() => {
    if (!this.submitted()) return 'idle';
    if (this.reply.error()) return 'error';
    const a = this.live();
    if (!a || (!a.text && a.tickets.length === 0)) return 'thinking';
    return a.done ? 'done' : 'streaming';
  });

  private nextId = 1;
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');

  constructor() {
    // Keep the newest message in view while the answer streams in.
    afterRenderEffect(() => {
      this.history();
      this.live();
      const el = this.log()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }

  protected ask(text: string = this.draft()): void {
    const question = text.trim().slice(0, 500);
    if (!question) {
      return;
    }
    // Keep the answer on screen before the next question replaces it.
    const current = this.submitted();
    const live = this.live();
    if (current && live) {
      this.answers.update((all) => ({ ...all, [current.id]: live }));
    }
    // The browser owns the conversation and sends it with every question.
    const history = this.history()
      .flatMap(({ q }): ChatMessage[] => {
        const a = this.answers()[q.id];
        return a?.text
          ? [
              { role: 'user', text: q.text },
              { role: 'model', text: a.text },
            ]
          : [];
      })
      .slice(-20);
    this.submitted.set({ id: this.nextId++, text: question, history });
    this.draft.set('');
  }

  /* Booking: the AI shows the card, the attendee confirms. Nothing is booked without a click. */
  protected readonly bookings = signal<Record<string, BookingResult>>({});
  protected readonly bookingFor = signal<string | null>(null);
  protected readonly attendeeName = signal('');
  protected readonly bookingBusy = signal(false);
  protected readonly bookingError = signal('');

  protected startBooking(ticket: Ticket): void {
    this.bookingError.set('');
    this.bookingFor.set(ticket.session);
  }

  protected async confirmBooking(ticket: Ticket): Promise<void> {
    const name = this.attendeeName().trim();
    if (name.length < 2 || this.bookingBusy()) {
      return;
    }
    this.bookingBusy.set(true);
    this.bookingError.set('');
    try {
      const result = await runFlow<BookingResult>({
        url: '/api/book',
        input: { session: ticket.session, name } satisfies BookingInput,
      });
      if (result.ok) {
        this.bookings.update((all) => ({ ...all, [result.session]: result }));
        this.bookingFor.set(null);
      } else {
        this.bookingError.set(result.message);
      }
    } catch {
      this.bookingError.set('The booking did not go through. Try again.');
    } finally {
      this.bookingBusy.set(false);
    }
  }

  protected onNameInput(event: Event): void {
    this.attendeeName.set((event.target as HTMLInputElement).value);
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected newChat(): void {
    this.submitted.set(undefined);
    this.answers.set({});
    this.draft.set('');
  }
}

function valueOf(item: ResourceStreamItem<LiveAnswer>): LiveAnswer {
  return 'value' in item ? item.value : EMPTY;
}

function addChunk(answer: LiveAnswer, chunk: AnswerChunk): LiveAnswer {
  return {
    ...answer,
    text: answer.text + (chunk.text ?? ''),
    tickets: chunk.ticket ? [...answer.tickets, chunk.ticket] : answer.tickets,
  };
}
