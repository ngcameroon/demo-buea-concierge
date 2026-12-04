import { mockAnswer } from './mock-concierge';
import { agendaAsText, lookUpSeats } from './schedule';

// The three questions used on stage must work offline, in this order.
describe('mockAnswer (offline mode)', () => {
  const first = () => mockAnswer({ question: "What's on at 11:20?", history: [] });

  it('lists Midday Speaker Block 2 for 11:20', () => {
    const { text, toolResult } = first();
    expect(text).toContain('Day 2, 11:20 AM – 12:30 PM (Midday Speaker Block 2)');
    expect(text).toContain('The Case for Running AI Models Locally, by Namkat Cedrick');
    expect(text).toContain(
      'The AI-Powered Frontend: Building Intelligent Web Apps with Angular, by Mofiro Jean',
    );
    expect(text).not.toContain('Hampo JohnPaul');
    expect(toolResult).toBeUndefined();
  });

  it('answers the follow-up from the history', () => {
    const { text } = mockAnswer({
      question: 'Which one is about Angular?',
      history: [
        { role: 'user', text: "What's on at 11:20?" },
        { role: 'model', text: first().text },
      ],
    });
    expect(text).toBe(
      'That\'s "The AI-Powered Frontend: Building Intelligent Web Apps with Angular", by Mofiro Jean, in Midday Speaker Block 2 (Day 2, 11:20 AM – 12:30 PM).',
    );
  });

  it('cannot answer the follow-up without the history', () => {
    expect(mockAnswer({ question: 'Which one is about Angular?', history: [] }).text).toContain(
      'Which sessions do you mean?',
    );
  });

  it('calls the ticket tool for seat questions', () => {
    const { text, toolResult } = mockAnswer({
      question: 'Seats left for the open source talk?',
      history: [],
    });
    expect(toolResult).toEqual({
      session: 'Contributing to open source in the age of AI',
      speaker: 'Collins Chuwa',
      seatsLeft: 9,
      time: 'Day 2, 1:50 PM – 3:00 PM',
    });
    expect(text).toContain('only 9 seats left');
  });

  it('reports a full session (the Day 1 workshop)', () => {
    expect(lookUpSeats('Antigravity workshop')?.seatsLeft).toBe(0);
    expect(
      mockAnswer({ question: 'Any seats for the Antigravity workshop?', history: [] }).text,
    ).toContain('is full');
  });

  it('finds talks by speaker name and knows lunch', () => {
    expect(mockAnswer({ question: 'When does Yunwen Eric speak?', history: [] }).text).toContain(
      'Day 2, 12:50 PM – 1:25 PM',
    );
    expect(mockAnswer({ question: 'When is lunch?', history: [] }).text).toContain(
      '1:25 PM to 1:50 PM',
    );
    expect(mockAnswer({ question: "What's on at 2pm on day 1?", history: [] }).text).toContain(
      'Wrap-up',
    );
  });

  it('does not treat "available" as a session keyword', () => {
    expect(mockAnswer({ question: 'Are seats available?', history: [] }).toolResult).toBeNull();
  });

  it('gives the model the whole programme, both days', () => {
    const agenda = agendaAsText();
    expect(agenda).toContain('Day 1:');
    expect(agenda).toContain(
      '- 11:20 AM – 12:30 PM: The AI-Powered Frontend: Building Intelligent Web Apps with Angular, by Mofiro Jean [Midday Speaker Block 2]',
    );
    expect(agenda).toContain('Collins Chuwa');
  });
});
