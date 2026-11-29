import type { DocumentNode } from 'graphql';
import { fireEvent, screen, within } from '@testing-library/react';
import {
  CreateItineraryDocument,
  DeleteItineraryDocument,
  ItinerariesDocument,
  RemoveItineraryFlightDocument,
  RemoveItineraryItemDocument,
} from '../gql/graphql';
import { flightOffer, unauthenticated } from '../testing/fixtures';
import { renderWithProviders, type Mock } from '../testing/render';
import { ItinerariesPage } from './itineraries-page';

function itinerary(overrides: Record<string, unknown> = {}) {
  return {
    __typename: 'Itinerary',
    id: '1',
    name: 'Summer',
    startDate: null,
    endDate: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    items: [],
    flights: [],
    ...overrides,
  };
}

const lisbonItem = {
  __typename: 'ItineraryItem',
  id: 'item-1',
  position: 0,
  note: null,
  destination: {
    __typename: 'Destination',
    id: 'lisbon',
    name: 'Lisbon',
    country: 'Portugal',
    photos: [{ __typename: 'Photo', url: 'https://img/1.jpg', alt: 'Tram' }],
  },
};

const savedFlight = { ...flightOffer({ isSample: true }), __typename: 'ItineraryFlight', id: 'flight-1' };

function listMock(itineraries: object[]) {
  return { request: { query: ItinerariesDocument }, result: { data: { itineraries } } };
}

function mutationMock(query: DocumentNode, variables: object, result: object): Mock {
  return { request: { query, variables }, ...result };
}

// Same formatting the page uses, so the test doesn't depend on the machine's locale.
function shortDate(y: number, m: number, d: number) {
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function card(name: string) {
  return screen.getByRole('heading', { name }).closest('li') as HTMLElement;
}

describe('ItinerariesPage', () => {
  it('shows a skeleton while loading, then each itinerary', async () => {
    renderWithProviders(<ItinerariesPage />, { mocks: [listMock([itinerary()])] });

    expect(screen.getByRole('status').textContent).toContain('Loading itineraries…');
    expect(await screen.findByRole('heading', { name: 'Summer' })).toBeTruthy();
    expect(screen.getByText('No destinations yet.')).toBeTruthy();
    expect(screen.getByText('No flights yet.')).toBeTruthy();
  });

  it('asks signed-out visitors to sign in', async () => {
    renderWithProviders(<ItinerariesPage />, { mocks: [{ request: { query: ItinerariesDocument }, result: unauthenticated }] });

    expect((await screen.findByRole('alert')).textContent).toBe('Sign in to see your itineraries.');
  });

  it('shows a generic error for other failures', async () => {
    renderWithProviders(<ItinerariesPage />, { mocks: [{ request: { query: ItinerariesDocument }, error: new Error('boom') }] });

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Something went wrong loading your itineraries. Please try again.',
    );
  });

  it.each([
    ['both dates', '2026-12-10', '2026-12-17', `${shortDate(2026, 12, 10)} – ${shortDate(2026, 12, 17)}`],
    ['only a start date', '2026-12-10', null, `From ${shortDate(2026, 12, 10)}`],
    ['only an end date', null, '2026-12-17', `Until ${shortDate(2026, 12, 17)}`],
  ])('formats a range with %s', async (_label, startDate, endDate, expected) => {
    renderWithProviders(<ItinerariesPage />, { mocks: [listMock([itinerary({ startDate, endDate })])] });

    expect(await screen.findByText(expected)).toBeTruthy();
  });

  it('shows saved destinations and flights', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [listMock([itinerary({ items: [lisbonItem], flights: [savedFlight] })])],
    });

    const link = await screen.findByRole('link', { name: 'Lisbon' });
    expect(link.getAttribute('href')).toBe('/destinations/lisbon');
    expect(screen.getByRole('img', { name: 'Tram' })).toBeTruthy();
    expect(screen.getByText('ATL → JFK → LIS · 1 stop')).toBeTruthy();
    expect(screen.getByText('Sample fare')).toBeTruthy();
    expect(screen.getByText('2026-12-10 · ATL 18:05 → JFK 20:30 · Delta DL100')).toBeTruthy();
    expect(screen.getByText('512.40 USD')).toBeTruthy();
  });

  it('creates an itinerary with a trimmed name and empty dates as null, then clears the form', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([]),
        mutationMock(
          CreateItineraryDocument,
          { input: { name: 'Lisbon weekend', startDate: null, endDate: null } },
          { result: { data: { createItinerary: { __typename: 'Itinerary', id: '9', name: 'Lisbon weekend', startDate: null, endDate: null } } } },
        ),
        listMock([itinerary({ id: '9', name: 'Lisbon weekend' })]),
      ],
    });

    const name = (await screen.findByLabelText('Itinerary name')) as HTMLInputElement;
    fireEvent.change(name, { target: { value: '  Lisbon weekend  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(await screen.findByRole('heading', { name: 'Lisbon weekend' })).toBeTruthy();
    expect((screen.getByLabelText('Itinerary name') as HTMLInputElement).value).toBe('');
  });

  it('sends the chosen dates and limits the end date to after the start', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([]),
        mutationMock(
          CreateItineraryDocument,
          { input: { name: 'Trip', startDate: '2026-12-10', endDate: '2026-12-17' } },
          { result: { data: { createItinerary: { __typename: 'Itinerary', id: '9', name: 'Trip', startDate: '2026-12-10', endDate: '2026-12-17' } } } },
        ),
        listMock([itinerary({ id: '9', name: 'Trip' })]),
      ],
    });

    fireEvent.change(await screen.findByLabelText('Itinerary name'), { target: { value: 'Trip' } });
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-12-10' } });
    expect(screen.getByLabelText('End date').getAttribute('min')).toBe('2026-12-10');
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-12-17' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(await screen.findByRole('heading', { name: 'Trip' })).toBeTruthy();
  });

  it('does not create an itinerary with a blank name', async () => {
    // No CreateItinerary mock: if the page sent one, the unmatched request would fail the test.
    renderWithProviders(<ItinerariesPage />, { mocks: [listMock([])] });

    fireEvent.change(await screen.findByLabelText('Itinerary name'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy();
  });

  it('removes a destination and reloads the list', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([itinerary({ items: [lisbonItem] })]),
        mutationMock(RemoveItineraryItemDocument, { id: 'item-1' }, { result: { data: { removeItineraryItem: true } } }),
        listMock([itinerary()]),
      ],
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Lisbon from Summer' }));

    expect(await screen.findByText('No destinations yet.')).toBeTruthy();
  });

  it.each([
    [true, 'Removed flight ATL → JFK → LIS on 2026-12-10.'],
    [false, 'flight ATL → JFK → LIS on 2026-12-10 was already removed.'],
  ])('removes a flight (API returns %s) and says so', async (removed, message) => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([itinerary({ flights: [savedFlight] })]),
        mutationMock(RemoveItineraryFlightDocument, { id: 'flight-1' }, { result: { data: { removeItineraryFlight: removed } } }),
        listMock([itinerary()]),
      ],
    });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove flight ATL → JFK → LIS on 2026-12-10 from Summer' }),
    );

    expect(await screen.findByText(message)).toBeTruthy();
    expect(await screen.findByText('No flights yet.')).toBeTruthy();
  });

  it('says when a flight could not be removed', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([itinerary({ flights: [savedFlight] })]),
        mutationMock(RemoveItineraryFlightDocument, { id: 'flight-1' }, { error: new Error('boom') }),
      ],
    });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove flight ATL → JFK → LIS on 2026-12-10 from Summer' }),
    );

    expect(await screen.findByText("We couldn't remove flight ATL → JFK → LIS on 2026-12-10. Please try again.")).toBeTruthy();
  });

  it.each([
    [true, 'Deleted itinerary.'],
    [false, 'Itinerary was already deleted.'],
  ])('deletes an itinerary (API returns %s) and keeps the message through the reload', async (deleted, message) => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([itinerary(), itinerary({ id: '2', name: 'Winter' })]),
        mutationMock(DeleteItineraryDocument, { id: '1' }, { result: { data: { deleteItinerary: deleted } } }),
        listMock([itinerary({ id: '2', name: 'Winter' })]),
      ],
    });

    await screen.findByRole('heading', { name: 'Summer' });
    fireEvent.click(within(card('Summer')).getByRole('button', { name: 'Delete itinerary Summer' }));

    expect(await screen.findByText(message)).toBeTruthy();
    await screen.findByRole('heading', { name: 'Winter' });
    expect(screen.queryByRole('heading', { name: 'Summer' })).toBeNull();
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('says when an itinerary could not be deleted', async () => {
    renderWithProviders(<ItinerariesPage />, {
      mocks: [
        listMock([itinerary()]),
        mutationMock(DeleteItineraryDocument, { id: '1' }, { error: new Error('boom') }),
      ],
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete itinerary Summer' }));

    expect(await screen.findByText("We couldn't delete itinerary. Please try again.")).toBeTruthy();
  });
});
