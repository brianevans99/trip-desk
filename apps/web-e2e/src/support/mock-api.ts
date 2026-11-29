import type { Page } from '@playwright/test';

const photo = (n: number) => ({
  __typename: 'Photo',
  url: `/e2e-photo-${n}.jpg`,
  alt: `Sample photo ${n}`,
  attribution: { __typename: 'PhotoAttribution', author: 'Test Author', url: 'https://unsplash.com' },
});

const lisbon = {
  __typename: 'Destination',
  id: 'lisbon',
  name: 'Lisbon',
  country: 'Portugal',
  airportCode: 'LIS',
  summary: 'Hilly coastal capital known for trams, tiles and custard tarts.',
  summaryAttribution: { __typename: 'Attribution', source: 'Wikivoyage', url: 'https://en.wikivoyage.org', license: 'CC BY-SA' },
  photos: [photo(1), photo(2), photo(3)],
  places: [
    { __typename: 'Place', id: 'p1', name: 'Belém Tower', category: 'sight', address: 'Av. Brasília, Lisbon' },
  ],
};

// A searched city: its id is a Geoapify place id and it has no airport code.
const porto = {
  ...lisbon,
  id: 'geo-place-123',
  name: 'Porto',
  airportCode: null,
  places: [],
};

const segment = (
  from: string,
  to: string,
  departsAt: string,
  arrivesAt: string,
  carrier: string,
  flightNumber: string,
) => ({ __typename: 'FlightSegment', from, to, departsAt, arrivesAt, carrier, flightNumber });

const flightOffers = [
  {
    __typename: 'FlightOffer',
    id: 'off_nonstop',
    stops: 0,
    isSample: true,
    price: { __typename: 'Money', amount: '212.40', currency: 'USD' },
    segments: [segment('ATL', 'LIS', '2026-12-10T18:05:00', '2026-12-11T07:50:00', 'TAP Air Portugal', 'TP202')],
  },
  {
    __typename: 'FlightOffer',
    id: 'off_one_stop',
    stops: 1,
    isSample: true,
    price: { __typename: 'Money', amount: '389.00', currency: 'USD' },
    segments: [
      segment('ATL', 'JFK', '2026-12-10T08:15:00', '2026-12-10T10:40:00', 'Delta Air Lines', 'DL412'),
      segment('JFK', 'LIS', '2026-12-10T18:00:00', '2026-12-11T06:20:00', 'Delta Air Lines', 'DL124'),
    ],
  },
];

const segmentFields = ['arrivesAt', 'carrier', 'departsAt', 'flightNumber', 'from', 'to'];

const searchResults = [
  { __typename: 'Destination', id: 'lisbon', name: 'Lisbon', country: 'Portugal' },
  { __typename: 'Destination', id: 'lisieux', name: 'Lisieux', country: 'France' },
];

const unauthenticated = {
  data: null,
  errors: [{ message: 'Not signed in', extensions: { code: 'UNAUTHENTICATED' } }],
};

type MockOptions = {
  // Signed-in mode adds a user, one itinerary, and in-memory saved flights.
  signedIn?: boolean;
};

export async function mockApi(page: Page, { signedIn = false }: MockOptions = {}) {
  // Saved flights live here, so add and remove behave like the real API within one test.
  const savedFlights: Record<string, unknown>[] = [];
  let nextFlightId = 1;

  await page.route('**/graphql', async (route) => {
    const body = route.request().postDataJSON() ?? {};
    const { operationName, variables } = body;
    switch (operationName) {
      case 'Destinations':
        return route.fulfill({ json: { data: { destinations: [lisbon] } } });
      case 'Destination':
        return route.fulfill({
          json: { data: { destination: variables?.id === 'lisbon' ? lisbon : porto } },
        });
      // Public in the real API, so it works signed out too
      case 'FlightOffers':
        return route.fulfill({ json: { data: { flightOffers } } });
      case 'SearchDestinations': {
        const query = String(variables?.query ?? '').trim().toLowerCase();
        const matches = searchResults.filter(
          (d) =>
            d.name.toLowerCase().startsWith(query) ||
            d.country.toLowerCase().startsWith(query),
        );
        return route.fulfill({ json: { data: { searchDestinations: matches } } });
      }
      case 'Me':
        if (!signedIn) break;
        return route.fulfill({
          json: { data: { me: { __typename: 'User', id: 'u1', login: 'tester', avatarUrl: null } } },
        });
      case 'FlightItineraryOptions':
        if (!signedIn) break;
        return route.fulfill({
          json: { data: { itineraries: [{ __typename: 'Itinerary', id: 'it1', name: 'Lisbon weekend' }] } },
        });
      case 'AddFlightToItinerary': {
        if (!signedIn) break;
        const input = variables?.input ?? {};
        // The real API rejects unknown input fields such as __typename, so the mock does too.
        const badSegment = (input.segments ?? []).find(
          (s: Record<string, unknown>) => Object.keys(s).sort().join() !== segmentFields.join(),
        );
        if (badSegment) {
          return route.fulfill({
            json: { data: null, errors: [{ message: `Bad segment fields: ${Object.keys(badSegment).join()}` }] },
          });
        }
        const flight = {
          __typename: 'ItineraryFlight',
          id: `flight-${nextFlightId++}`,
          stops: input.segments.length - 1,
          isSample: input.isSample,
          price: { __typename: 'Money', amount: input.priceAmount, currency: input.priceCurrency },
          segments: input.segments.map((s: Record<string, string>) => ({ __typename: 'FlightSegment', ...s })),
        };
        savedFlights.push(flight);
        return route.fulfill({
          json: { data: { addFlightToItinerary: { __typename: 'ItineraryFlight', id: flight.id, stops: flight.stops } } },
        });
      }
      case 'Itineraries':
        if (!signedIn) break;
        return route.fulfill({
          json: {
            data: {
              itineraries: [
                {
                  __typename: 'Itinerary',
                  id: 'it1',
                  name: 'Lisbon weekend',
                  startDate: null,
                  endDate: null,
                  createdAt: '2026-11-01T00:00:00.000Z',
                  items: [],
                  flights: savedFlights,
                },
              ],
            },
          },
        });
      case 'RemoveItineraryFlight': {
        if (!signedIn) break;
        const index = savedFlights.findIndex((f) => f['id'] === variables?.id);
        if (index >= 0) savedFlights.splice(index, 1);
        return route.fulfill({ json: { data: { removeItineraryFlight: index >= 0 } } });
      }
    }
    // Signed-out by default: Itineraries, the user menu, and anything else
    return route.fulfill({ json: unauthenticated });
  });
}
