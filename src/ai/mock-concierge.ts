// Mock mode: answers from the DevFest Buea programme with simple rules, no model and no
// network. Used when GEMINI_API_KEY is empty or MOCK_AI=1, so the demo works with bad
// Wi-Fi. It goes through the same tool function (lookUpSeats) and the same stream as
// live mode.
import type { ConciergeInput, Ticket } from '../shared/concierge.models';
import {
  DEFAULT_DAY,
  Day,
  LUNCH,
  SESSIONS,
  Session,
  clock,
  describe,
  findSession,
  lookUpSeats,
  when,
} from './schedule';

export interface MockPlan {
  /** Set when the mock "calls" checkTicketAvailability. null = no session matched. */
  toolResult?: Ticket | null;
  text: string;
}

const BOOK_WORDS = /\b(book|reserve|register|sign me up)\b/i;
const SEAT_WORDS = /\b(seats?|tickets?|places?|spots?|full|available|space|capacity)\b/i;
const isTalk = (s: Session) => s.kind === 'talk' || s.kind === 'workshop';

function askedDay(question: string): Day {
  if (/\b(day\s*1|day one|first day|yesterday)\b/i.test(question)) return 1;
  return DEFAULT_DAY;
}

/** "11:20", "2pm", "1:50 PM" → "HH:MM" (24h). Afternoon is assumed for 1 to 7 without AM/PM. */
function askedTime(question: string): string | undefined {
  const m =
    question.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i) ??
    question.match(/\b(\d{1,2})()\s*(am|pm)\b/i);
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const ampm = m[3]?.toLowerCase();
  if (ampm === 'pm' && h < 12) h += 12;
  if (ampm === 'am' && h === 12) h = 0;
  if (!ampm && h >= 1 && h <= 7) h += 12;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** One block with a shared time → header + names; otherwise one line per session with its time. */
function list(sessions: Session[], intro: string): string {
  const sameTime = sessions.every(
    (s) => s.start === sessions[0].start && s.end === sessions[0].end,
  );
  if (sameTime && sessions.length > 0) {
    const block = sessions[0].block ? ` (${sessions[0].block})` : '';
    return `${when(sessions[0])}${block}:\n${sessions.map((s) => `- ${describe(s)}`).join('\n')}`;
  }
  return `${intro}\n${sessions.map((s) => `- ${clock(s.start)}: ${describe(s)}`).join('\n')}`;
}

export function mockAnswer({ question, history }: ConciergeInput): MockPlan {
  const lastAnswer = [...history].reverse().find((m) => m.role === 'model')?.text ?? '';
  const day = askedDay(question);
  const ofDay = SESSIONS.filter((s) => s.day === day);

  // Seat and booking questions go through the tool, like live mode.
  const booking = BOOK_WORDS.test(question);
  if (booking || SEAT_WORDS.test(question)) {
    const toolResult = lookUpSeats(question) ?? lookUpSeats(lastAnswer);
    if (!toolResult) {
      return {
        toolResult: null,
        text: 'Which talk? Tell me its topic or the speaker, for example "Seats left for the open source talk?".',
      };
    }
    const who = toolResult.speaker ? `${toolResult.speaker}, ` : '';
    const what = `"${toolResult.session}" (${who}${toolResult.time})`;
    if (booking && toolResult.seatsLeft > 0) {
      return {
        toolResult,
        text: `Here is ${what}: ${toolResult.seatsLeft} seats left. Press "Book my seat" on the card and confirm with your name.`,
      };
    }
    const text =
      toolResult.seatsLeft === 0
        ? `Sorry, ${what} is full. Ask the volunteers at the entrance about the waiting list.`
        : toolResult.seatsLeft < 15
          ? `Yes, but hurry: ${what} has only ${toolResult.seatsLeft} seats left.`
          : `Good news: ${what} has ${toolResult.seatsLeft} seats left.`;
    return { toolResult, text };
  }

  // Follow-ups like "Which one is about Angular?" only make sense with the history.
  if (/\bwhich (one|of (them|those))\b/i.test(question)) {
    const inScope = SESSIONS.filter((s) => isTalk(s) && lastAnswer.includes(s.title));
    if (inScope.length === 0) {
      return {
        text: 'Which sessions do you mean? Ask me what is on first, for example "What\'s on at 11:20?".',
      };
    }
    const match = findSession(question, inScope);
    return match
      ? {
          text: `That's "${match.title}"${match.speaker ? `, by ${match.speaker}` : ''}${match.block ? `, in ${match.block}` : ''} (${when(match)}).`,
        }
      : {
          text: `None of those matches. The ones I listed were:\n${inScope.map((s) => `- ${describe(s)}`).join('\n')}`,
        };
  }

  const time = askedTime(question);
  if (time) {
    const now = ofDay.filter((s) => s.start <= time && time < s.end);
    return now.length
      ? { text: list(now, `Day ${day} at ${clock(time)}:`) }
      : { text: `Nothing is scheduled on Day ${day} at ${clock(time)}.` };
  }

  if (/\b(after lunch|afternoon)\b/i.test(question)) {
    const from = day === 2 ? LUNCH.end : '13:00';
    return {
      text: list(
        ofDay.filter((s) => s.start >= from && s.kind !== 'break'),
        `Day ${day}, from ${clock(from)}:`,
      ),
    };
  }

  if (/\b(morning|before lunch)\b/i.test(question)) {
    return {
      text: list(
        ofDay.filter((s) => s.start < '12:00' && isTalk(s)),
        `Day ${day} morning:`,
      ),
    };
  }

  if (/\b(lunch|eat|food)\b/i.test(question)) {
    return {
      text: `Lunch is on Day 2, from ${clock(LUNCH.start)} to ${clock(LUNCH.end)}. On Day 1 there are snacks from 2:10 PM.`,
    };
  }

  if (/\bbreaks?\b/i.test(question)) {
    return {
      text: list(
        ofDay.filter((s) => s.kind === 'break'),
        `Breaks on Day ${day}:`,
      ),
    };
  }

  const session = findSession(question);
  if (session) {
    return {
      text: `"${session.title}"${session.speaker ? `, by ${session.speaker}` : ''}: ${when(session)}${session.block ? `, in ${session.block}` : ''}.`,
    };
  }

  if (/\b(what'?s on|agenda|schedule|programme|program|today|talks)\b/i.test(question)) {
    return { text: list(ofDay.filter(isTalk), `Talks on Day ${day}:`) };
  }

  return {
    text: 'I can tell you what is on, who is speaking and when, and how many seats are left. Try "What\'s on at 11:20?" or "Seats left for the open source talk?".',
  };
}
