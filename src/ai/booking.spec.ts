import { mockAnswer } from './mock-concierge';
import { bookSeat, lookUpSeats, resetBookings } from './schedule';

describe('booking', () => {
  beforeEach(() => resetBookings());
  afterEach(() => resetBookings());

  it('books a seat and lowers the count', () => {
    const before = lookUpSeats('Angular talk')!.seatsLeft;
    const r = bookSeat(
      'The AI-Powered Frontend: Building Intelligent Web Apps with Angular',
      '  Ada   Lovelace ',
    );
    expect(r).toMatchObject({
      ok: true,
      name: 'Ada Lovelace',
      code: 'DFB-101',
      seatsLeft: before - 1,
    });
    expect(lookUpSeats('Angular talk')!.seatsLeft).toBe(before - 1);
  });

  it('does not book the same person twice', () => {
    const first = bookSeat('Contributing to open source in the age of AI', 'Ada');
    const again = bookSeat('Contributing to open source in the age of AI', 'ada');
    expect(again.code).toBe(first.code);
    expect(again.seatsLeft).toBe(first.seatsLeft);
    expect(again.message).toContain('already');
  });

  it('refuses a full session and an unknown one', () => {
    expect(bookSeat('Antigravity workshop', 'Ada')).toMatchObject({ ok: false, seatsLeft: 0 });
    expect(bookSeat('Cooking class', 'Ada').ok).toBe(false);
  });

  it('mock mode shows the card and asks the attendee to confirm', () => {
    const { toolResult, text } = mockAnswer({
      question: 'Book me a seat for the Angular talk',
      history: [],
    });
    expect(toolResult?.session).toBe(
      'The AI-Powered Frontend: Building Intelligent Web Apps with Angular',
    );
    expect(text).toContain('Press "Book my seat"');
    expect(text).not.toMatch(/\bis booked\b/);
  });
});
