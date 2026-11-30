import { screen } from '@testing-library/react';
import { DestinationDocument, FlightItineraryOptionsDocument, ItineraryOptionsDocument } from '../gql/graphql';
import { renderWithProviders, type Mock } from '../testing/render';
import { DestinationDetail } from './destination-detail';

const lisbon = {
  __typename: 'Destination',
  id: 'lisbon',
  name: 'Lisbon',
  country: 'Portugal',
  airportCode: 'LIS',
  summary: 'Hilly coastal capital.',
  summaryAttribution: null,
  photos: [
    { __typename: 'Photo', url: 'https://img/1.jpg', alt: 'Tram', attribution: { __typename: 'Attribution', author: 'Ana', url: null } },
  ],
  places: [
    { __typename: 'Place', id: 'p1', name: 'Belém Tower', category: 'tourism', address: 'Av. Brasília' },
  ],
};

// The page also renders SaveToItinerary and FlightSearch, which run their own queries.
const childMocks = [
  { request: { query: ItineraryOptionsDocument }, result: { data: { itineraries: [] } } },
  { request: { query: FlightItineraryOptionsDocument }, result: { data: { itineraries: [] } } },
];

function renderDetail(destinationMock: Mock) {
  return renderWithProviders(<DestinationDetail />, {
    route: '/destinations/lisbon',
    path: '/destinations/:id',
    mocks: [destinationMock, ...childMocks],
  });
}

describe('DestinationDetail', () => {
  it('loads the destination from the URL id and shows its details', async () => {
    renderDetail({
      request: { query: DestinationDocument, variables: { id: 'lisbon' } },
      result: { data: { destination: lisbon } },
    });

    expect(screen.getByRole('status').textContent).toContain('Loading destination…');
    expect(await screen.findByRole('heading', { level: 1, name: 'Lisbon, Portugal' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Tram' })).toBeTruthy();
    expect(screen.getByText('Belém Tower')).toBeTruthy();
    expect(screen.getByText('Av. Brasília')).toBeTruthy();
  });

  it('pre-fills the flight search with the destination airport', async () => {
    renderDetail({
      request: { query: DestinationDocument, variables: { id: 'lisbon' } },
      result: { data: { destination: lisbon } },
    });

    const to = await screen.findByLabelText('To (airport code)');
    expect((to as HTMLInputElement).value).toBe('LIS');
  });

  it('says the destination was not found and links home', async () => {
    renderDetail({
      request: { query: DestinationDocument, variables: { id: 'lisbon' } },
      result: { data: { destination: null } },
    });

    expect(await screen.findByText(/Destination not found/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to all destinations' }).getAttribute('href')).toBe('/');
  });

  it('shows an error alert when the destination fails to load', async () => {
    renderDetail({
      request: { query: DestinationDocument, variables: { id: 'lisbon' } },
      error: new Error('boom'),
    });

    expect((await screen.findByRole('alert')).textContent).toBe(
      "We couldn't load this destination. Please try again.",
    );
  });
});
