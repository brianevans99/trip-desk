import { fireEvent, screen, waitFor } from '@testing-library/react';
import { FlightItineraryOptionsDocument, FlightOffersDocument } from '../gql/graphql';
import { flightOffer, unauthenticated } from '../testing/fixtures';
import { renderWithProviders, type Mock } from '../testing/render';
import { startGitHubSignIn } from './auth/pkce';
import { FlightSearch } from './flight-search';

vi.mock('./auth/pkce', () => ({ startGitHubSignIn: vi.fn() }));

const variables = { origin: 'ATL', destination: 'LIS', date: '2026-12-10' };

function offersMock(result: object) {
  return { request: { query: FlightOffersDocument, variables }, ...result };
}

function itinerariesMock(result: object) {
  return { request: { query: FlightItineraryOptionsDocument }, ...result };
}

const oneItinerary = itinerariesMock({
  result: { data: { itineraries: [{ __typename: 'Itinerary', id: '1', name: 'Summer' }] } },
});

function renderSearch(mocks: Mock[], defaultDestination = 'LIS') {
  renderWithProviders(<FlightSearch defaultDestination={defaultDestination} />, { mocks });
  return {
    from: screen.getByLabelText('From (airport code)') as HTMLInputElement,
    to: screen.getByLabelText('To (airport code)') as HTMLInputElement,
    date: screen.getByLabelText('Date') as HTMLInputElement,
  };
}

function search(fields: ReturnType<typeof renderSearch>, values = { from: 'atl', to: 'lis', date: '2026-12-10' }) {
  fireEvent.change(fields.from, { target: { value: values.from } });
  fireEvent.change(fields.to, { target: { value: values.to } });
  fireEvent.change(fields.date, { target: { value: values.date } });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
}

describe('FlightSearch', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    // jsdom has neither of these; revealResults uses both after a search.
    Element.prototype.scrollIntoView = scrollIntoView;
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    scrollIntoView.mockClear();
    vi.mocked(startGitHubSignIn).mockClear();
  });

  it('starts from ATL to the default destination', () => {
    const { from, to } = renderSearch([oneItinerary]);
    expect(from.value).toBe('ATL');
    expect(to.value).toBe('LIS');
    expect(screen.queryByText(/We don't have an airport code/)).toBeNull();
  });

  it('explains the empty To box when the destination has no airport code', () => {
    const { to } = renderSearch([oneItinerary], '');
    expect(to.value).toBe('');
    expect(to.getAttribute('aria-describedby')).toBe('flight-destination-hint');
    expect(screen.getByText(/We don't have an airport code/)).toBeTruthy();
  });

  it('swaps the From and To airports', () => {
    const { from, to } = renderSearch([oneItinerary]);
    fireEvent.click(screen.getByRole('button', { name: 'Swap From and To airports' }));
    expect(from.value).toBe('LIS');
    expect(to.value).toBe('ATL');
  });

  it('searches with upper-cased codes and lists each offer', async () => {
    const fields = renderSearch([oneItinerary, offersMock({ result: { data: { flightOffers: [flightOffer()] } } })]);
    search(fields);

    expect(screen.getByRole('button', { name: 'Searching…' })).toBeTruthy();
    const heading = await screen.findByRole('heading', { name: 'Flights ATL → LIS on 2026-12-10' });
    expect(screen.getByText('Delta · 1 stop')).toBeTruthy();
    expect(screen.getByText('ATL 18:05 → JFK 20:30, JFK 22:00 → LIS 10:15')).toBeTruthy();
    expect(screen.getByText('512.40 USD')).toBeTruthy();
    expect(screen.getByText('1 flights found.')).toBeTruthy();
    expect(screen.queryByText(/Sample data from Duffel/)).toBeNull();

    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' });
    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getAllByRole('listitem')[0]);
  });

  it('keeps the heading on what was searched even if the fields change afterwards', async () => {
    const fields = renderSearch([oneItinerary, offersMock({ result: { data: { flightOffers: [flightOffer()] } } })]);
    search(fields);
    await screen.findByRole('heading', { name: 'Flights ATL → LIS on 2026-12-10' });

    fireEvent.change(fields.to, { target: { value: 'OPO' } });
    expect(screen.getByRole('heading', { name: 'Flights ATL → LIS on 2026-12-10' })).toBeTruthy();
  });

  it('flags sample fares', async () => {
    const fields = renderSearch([oneItinerary, offersMock({ result: { data: { flightOffers: [flightOffer({ isSample: true })] } } })]);
    search(fields);

    expect(await screen.findByText('Sample data from Duffel test mode. Not real fares.')).toBeTruthy();
  });

  it('says when there are no flights', async () => {
    const fields = renderSearch([oneItinerary, offersMock({ result: { data: { flightOffers: [] } } })]);
    search(fields);

    expect(await screen.findByText('No flights found.')).toBeTruthy();
  });

  it('shows the error when the search fails', async () => {
    const fields = renderSearch([oneItinerary, offersMock({ error: new Error('Duffel unavailable') })]);
    search(fields);

    expect(await screen.findByText('Error: Duffel unavailable')).toBeTruthy();
    expect(screen.queryByText('No flights found.')).toBeNull();
  });

  it('offers to add each flight to an itinerary when signed in', async () => {
    const fields = renderSearch([
      oneItinerary,
      offersMock({ result: { data: { flightOffers: [flightOffer({ id: 'a' }), flightOffer({ id: 'b' })] } } }),
    ]);
    search(fields);

    expect(await screen.findAllByRole('button', { name: /^Add to itinerary:/ })).toHaveLength(2);
  });

  it('asks a signed-out visitor to sign in instead of offering to save', async () => {
    const fields = renderSearch([
      itinerariesMock({ result: unauthenticated }),
      offersMock({ result: { data: { flightOffers: [flightOffer()] } } }),
    ]);
    search(fields);

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in with GitHub' }));
    expect(startGitHubSignIn).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /^Add to itinerary:/ })).toBeNull();
  });

  it('says saving is unavailable when itineraries fail to load', async () => {
    const fields = renderSearch([
      itinerariesMock({ error: new Error('boom') }),
      offersMock({ result: { data: { flightOffers: [flightOffer()] } } }),
    ]);
    search(fields);

    expect(await screen.findByText(/We couldn't load your itineraries/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Add to itinerary:/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
  });

  it('links to the itineraries page when there are none to save to', async () => {
    const fields = renderSearch([
      itinerariesMock({ result: { data: { itineraries: [] } } }),
      offersMock({ result: { data: { flightOffers: [flightOffer()] } } }),
    ]);
    search(fields);

    const link = await screen.findByRole('link', { name: 'Create an itinerary' });
    expect(link.getAttribute('href')).toBe('/itineraries');
  });
});
