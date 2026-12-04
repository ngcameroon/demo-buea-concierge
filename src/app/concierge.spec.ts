import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Concierge } from './concierge';

describe('Concierge', () => {
  let httpTesting: HttpTestingController;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    // streamFlow uses fetch. Never answer, so the test only sees what was sent.
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => new Promise<Response>(() => {}));
    await TestBed.configureTestingModule({
      imports: [Concierge],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => fetchSpy.mockRestore());

  async function render() {
    const fixture = TestBed.createComponent(Concierge);
    fixture.detectChanges();
    httpTesting.expectOne('/api/status').flush({ mock: true });
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the welcome card, the suggestions and mock mode', async () => {
    const { el } = await render();
    expect(el.querySelector('h1')?.textContent).toContain('Smart DevFest Concierge');
    expect(el.querySelector('.welcome')).not.toBeNull();
    expect(el.querySelectorAll('.chip').length).toBe(4);
    expect(el.querySelector('.mode')?.textContent).toContain('Mock mode');
    expect(el.querySelector('.state')?.textContent).toContain('idle');
  });

  it('does not call the AI while typing, only on submit', async () => {
    const { fixture, el } = await render();
    const input = el.querySelector('input') as HTMLInputElement;
    const button = el.querySelector('button[type=submit]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    for (const text of ['W', 'Wh', "What's on at 11:20?"]) {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    }
    expect(button.disabled).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    button.click();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/concierge');
    expect(String(init.body)).toContain("What's on at 11:20?");
    expect(el.querySelector('.bubble.me')?.textContent).toContain("What's on at 11:20?");
    expect(el.querySelector('.thinking')).not.toBeNull();
    expect(input.value).toBe('');
  });
});
