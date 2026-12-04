// The DevFest Buea 2026 programme, from "Agenda for Devfest 2026.pdf".
// Times are 24h. Speakers in a speaker block share the block's time range (the agenda
// gives no time per speaker). Rooms are not in the agenda, so there are none here.
//
// SEAT NUMBERS ARE DEMO NUMBERS. The agenda has no capacity or bookings: CAPACITY and
// BOOKED below are made up so the checkTicketAvailability tool has something to return.
import type { BookingResult, Ticket } from '../shared/concierge.models';

export type Day = 1 | 2;

export interface Session {
  id: string;
  day: Day;
  start: string; // "HH:MM", 24h
  end: string;
  title: string;
  speaker?: string;
  block?: string;
  kind: 'talk' | 'workshop' | 'break' | 'programme';
  note?: string;
  /** Extra words people might use for this session (title and speaker are always matched). */
  keywords: string[];
}

export const SESSIONS: Session[] = [
  // ------------------------------------------------------------------ Day 1
  {
    id: 'd1-arrival',
    day: 1,
    start: '10:30',
    end: '11:00',
    title: 'Arrival and check-in',
    kind: 'programme',
    keywords: ['arrival', 'check-in', 'check in'],
  },
  {
    id: 'd1-opening',
    day: 1,
    start: '11:00',
    end: '11:10',
    title: 'Introductions, prayers and word from the host',
    kind: 'programme',
    keywords: ['opening', 'introductions', 'prayers'],
  },
  {
    id: 'd1-agents',
    day: 1,
    start: '11:10',
    end: '12:10',
    title:
      'Orchestrating Autonomous Agents: Building AI-Native Apps with Stitch and Antigravity IDE',
    speaker: 'Alouzeh Brandon',
    kind: 'workshop',
    keywords: ['agents', 'autonomous agents', 'stitch', 'antigravity', 'workshop'],
  },
  {
    id: 'd1-agi',
    day: 1,
    start: '12:10',
    end: '13:00',
    title: 'The hidden economics of the AGI race: you might be paying for it all',
    speaker: 'Bianca Ximenes',
    kind: 'talk',
    keywords: ['agi', 'economics'],
  },
  {
    id: 'd1-break',
    day: 1,
    start: '13:00',
    end: '13:10',
    title: 'Break',
    kind: 'break',
    keywords: [],
  },
  {
    id: 'd1-game',
    day: 1,
    start: '13:10',
    end: '14:00',
    title: 'Launch your web-based video game with AI',
    speaker: 'Tambe Salome',
    kind: 'talk',
    keywords: ['game', 'video game', 'games'],
  },
  {
    id: 'd1-wrap',
    day: 1,
    start: '14:00',
    end: '14:10',
    title: 'Wrap-up: closing remarks and group pictures',
    kind: 'programme',
    keywords: ['closing', 'wrap-up', 'pictures'],
  },
  {
    id: 'd1-snacks',
    day: 1,
    start: '14:10',
    end: '14:30',
    title: 'Snacks and networking',
    kind: 'break',
    keywords: ['snacks', 'networking'],
  },

  // ------------------------------------------------------------------ Day 2
  {
    id: 'd2-arrival',
    day: 2,
    start: '08:30',
    end: '09:30',
    title: 'Arrival, check-in and open networking',
    kind: 'programme',
    keywords: ['arrival', 'check-in', 'check in'],
  },
  {
    id: 'd2-opening',
    day: 2,
    start: '09:30',
    end: '10:00',
    title: 'Opening session: introductions, prayers and word from the host',
    kind: 'programme',
    keywords: ['opening', 'introductions', 'prayers'],
  },
  {
    id: 'd2-sheets',
    day: 2,
    start: '10:00',
    end: '11:10',
    block: 'Morning Speaker Block 1',
    title: 'AI Integration: Using Spreadsheets Beyond the Normal',
    speaker: 'Hampo JohnPaul',
    kind: 'talk',
    keywords: ['spreadsheets', 'spreadsheet', 'sheets', 'excel'],
  },
  {
    id: 'd2-content',
    day: 2,
    start: '10:00',
    end: '11:10',
    block: 'Morning Speaker Block 1',
    title: 'AI as Your Content Strategist: Plan, Script, and Stay Consistent',
    speaker: 'Jamison Lii',
    kind: 'talk',
    keywords: ['content', 'content strategist', 'script'],
  },
  {
    id: 'd2-break1',
    day: 2,
    start: '11:10',
    end: '11:20',
    title: 'Networking and social media break',
    kind: 'break',
    keywords: [],
  },
  {
    id: 'd2-local',
    day: 2,
    start: '11:20',
    end: '12:30',
    block: 'Midday Speaker Block 2',
    title: 'The Case for Running AI Models Locally',
    speaker: 'Namkat Cedrick',
    kind: 'talk',
    keywords: ['local', 'locally', 'local models', 'local ai'],
  },
  {
    id: 'd2-angular',
    day: 2,
    start: '11:20',
    end: '12:30',
    block: 'Midday Speaker Block 2',
    title: 'The AI-Powered Frontend: Building Intelligent Web Apps with Angular',
    speaker: 'Mofiro Jean',
    kind: 'talk',
    keywords: ['angular', 'frontend', 'web apps'],
  },
  {
    id: 'd2-games1',
    day: 2,
    start: '12:30',
    end: '12:50',
    title: 'Midday break, games and sponsors',
    kind: 'break',
    keywords: ['sponsors'],
  },
  {
    id: 'd2-reverse',
    day: 2,
    start: '12:50',
    end: '13:25',
    title: 'Reverse Engineer Almost Anything: Exploring Mobile App Internals with AI',
    speaker: 'Yunwen Eric',
    kind: 'talk',
    keywords: ['reverse engineering', 'reverse engineer', 'mobile', 'app internals'],
  },
  {
    id: 'd2-lunch',
    day: 2,
    start: '13:25',
    end: '13:50',
    title: 'Lunch break',
    kind: 'break',
    keywords: ['lunch', 'food'],
  },
  {
    id: 'd2-portfolio',
    day: 2,
    start: '13:50',
    end: '15:00',
    block: 'Afternoon Speaker Block 3',
    title: 'Launch your portfolio website with AI',
    speaker: 'Gbemisola Esho',
    note: 'virtual session',
    kind: 'talk',
    keywords: ['portfolio', 'website', 'virtual'],
  },
  {
    id: 'd2-oss',
    day: 2,
    start: '13:50',
    end: '15:00',
    block: 'Afternoon Speaker Block 3',
    title: 'Contributing to open source in the age of AI',
    speaker: 'Collins Chuwa',
    kind: 'talk',
    keywords: ['open source', 'contributing', 'github'],
  },
  {
    id: 'd2-games2',
    day: 2,
    start: '15:00',
    end: '15:30',
    title: 'Games',
    kind: 'break',
    keywords: [],
  },
  {
    id: 'd2-wrap',
    day: 2,
    start: '15:30',
    end: '16:00',
    title: 'Wrap-up: prizes, closing remarks and group pictures',
    kind: 'programme',
    keywords: ['prizes', 'prize', 'closing', 'wrap-up', 'pictures'],
  },
];

/** The day attendees ask about unless they say otherwise (the day of the Angular talk). */
export const DEFAULT_DAY: Day = 2;

export const LUNCH = SESSIONS.find((s) => s.id === 'd2-lunch')!;

/** DEMO NUMBERS, not from the agenda: seats per talk or workshop, and seats already booked. */
const CAPACITY: Record<string, number> = { 'd1-agents': 40 };
const DEFAULT_CAPACITY = 150;
let BOOKED: Record<string, number> = {
  'd1-agents': 40,
  'd1-agi': 96,
  'd1-game': 118,
  'd2-sheets': 87,
  'd2-content': 92,
  'd2-local': 104,
  'd2-angular': 121,
  'd2-reverse': 77,
  'd2-portfolio': 63,
  'd2-oss': 141,
};

/** "13:50" → "1:50 PM" */
export function clock(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "Day 2, 11:20 AM – 12:30 PM" */
export function when(s: Session): string {
  return `Day ${s.day}, ${clock(s.start)} – ${clock(s.end)}`;
}

/** "The Case for Running AI Models Locally, by Namkat Cedrick" */
export function describe(s: Session): string {
  return s.speaker ? `${s.title}, by ${s.speaker}${s.note ? ` (${s.note})` : ''}` : s.title;
}

/** Whole-word match, so "lab" does not match "available". */
export function mentions(text: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

function nameWords(s: Session): string[] {
  return s.speaker ? [s.speaker, ...s.speaker.split(' ').filter((w) => w.length > 3)] : [];
}

/** Finds the talk or workshop a question is about. */
export function findSession(query: string, pool: Session[] = SESSIONS): Session | undefined {
  const sessions = pool.filter((s) => s.kind === 'talk' || s.kind === 'workshop');
  return (
    sessions.find((s) => mentions(query, s.title)) ??
    sessions.find((s) => nameWords(s).some((w) => mentions(query, w))) ??
    sessions.find((s) => s.keywords.some((k) => mentions(query, k)))
  );
}

/** Used by the checkTicketAvailability tool, in live and in mock mode. */
export function lookUpSeats(query: string): Ticket | null {
  const s = findSession(query);
  if (!s) {
    return null;
  }
  const capacity = CAPACITY[s.id] ?? DEFAULT_CAPACITY;
  return {
    session: s.title,
    speaker: s.speaker ?? '',
    seatsLeft: Math.max(0, capacity - (BOOKED[s.id] ?? 0)),
    time: when(s),
  };
}

/** The whole programme as text, for the model's system prompt. */
export function agendaAsText(): string {
  return ([1, 2] as const)
    .map((day) => {
      const lines = SESSIONS.filter((s) => s.day === day).map(
        (s) =>
          `- ${clock(s.start)} – ${clock(s.end)}: ${describe(s)}${s.block ? ` [${s.block}]` : ''}`,
      );
      return `Day ${day}:\n${lines.join('\n')}`;
    })
    .join('\n\n');
}

/* ------------------------------------------------------------------ bookings */
// In memory, like the seat counts: a restart of the server clears them.

const START_BOOKED = { ...BOOKED };
const bookings = new Map<string, { code: string; name: string }>();
let nextCode = 101;

/** Books one seat. Only called after the attendee pressed "Confirm" in the page. */
export function bookSeat(sessionTitle: string, name: string): BookingResult {
  const s = SESSIONS.find((x) => x.title === sessionTitle) ?? findSession(sessionTitle);
  const cleanName = name.trim().replace(/\s+/g, ' ');
  if (!s) {
    return {
      ok: false,
      session: sessionTitle,
      name: cleanName,
      seatsLeft: 0,
      message: 'There is no such session.',
    };
  }
  const seatsLeft = () => Math.max(0, (CAPACITY[s.id] ?? DEFAULT_CAPACITY) - (BOOKED[s.id] ?? 0));
  const key = `${s.id}|${cleanName.toLowerCase()}`;
  const existing = bookings.get(key);
  if (existing) {
    return {
      ok: true,
      session: s.title,
      name: existing.name,
      seatsLeft: seatsLeft(),
      code: existing.code,
      message: 'You already have a seat for this session.',
    };
  }
  if (seatsLeft() === 0) {
    return {
      ok: false,
      session: s.title,
      name: cleanName,
      seatsLeft: 0,
      message: 'Sorry, this session just filled up.',
    };
  }
  BOOKED[s.id] = (BOOKED[s.id] ?? 0) + 1;
  const code = `DFB-${nextCode++}`;
  bookings.set(key, { code, name: cleanName });
  return {
    ok: true,
    session: s.title,
    name: cleanName,
    seatsLeft: seatsLeft(),
    code,
    message: 'Your seat is booked.',
  };
}

/** For tests: back to the starting seat counts, no bookings. */
export function resetBookings(): void {
  BOOKED = { ...START_BOOKED };
  bookings.clear();
  nextCode = 101;
}
