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

const destinations: Record<string, typeof lisbon | typeof porto> = { [lisbon.id]: lisbon, [porto.id]: porto };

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

type Itinerary = {
  __typename: 'Itinerary';
  id: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  items: Record<string, unknown>[];
  flights: Record<string, unknown>[];
};

function newItinerary(id: string, name: string, startDate: string | null = null, endDate: string | null = null): Itinerary {
  return { __typename: 'Itinerary', id, name, startDate, endDate, createdAt: '2026-11-01T00:00:00.000Z', items: [], flights: [] };
}

type MockOptions = {
  // Signed-in mode adds a user and, unless told otherwise, one itinerary.
  signedIn?: boolean;
  itineraries?: 'one' | 'none';
};

export type MockApi = {
  signedIn: boolean;
  // Bodies the app POSTed to /api/auth/github, so tests can check the PKCE exchange.
  authRequests: { code?: string; codeVerifier?: string }[];
};

export async function mockApi(page: Page, { signedIn = false, itineraries: seed = 'one' }: MockOptions = {}) {
  // Itineraries live here, so create, save, remove and delete behave like the real API within one test.
  const itineraries: Itinerary[] = seed === 'one' ? [newItinerary('it1', 'Lisbon weekend')] : [];
  let nextId = 1;
  const api: MockApi = { signedIn, authRequests: [] };

  // Sign-in and sign-out flip the session, like the real cookie would.
  await page.route('**/api/auth/github', async (route) => {
    api.authRequests.push(route.request().postDataJSON());
    api.signedIn = true;
    return route.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/auth/logout', async (route) => {
    api.signedIn = false;
    return route.fulfill({ status: 204 });
  });

  await page.route('**/graphql', async (route) => {
    const body = route.request().postDataJSON() ?? {};
    const { operationName, variables } = body;
    const find = (id: unknown) => itineraries.find((i) => i.id === id);

    switch (operationName) {
      case 'Destinations':
        return route.fulfill({ json: { data: { destinations: [lisbon] } } });
      case 'Destination':
        return route.fulfill({ json: { data: { destination: destinations[variables?.id] ?? null } } });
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
    }

    // Everything below needs a session.
    if (!api.signedIn) return route.fulfill({ json: unauthenticated });

    switch (operationName) {
      case 'Me':
        return route.fulfill({
          json: { data: { me: { __typename: 'User', id: 'u1', login: 'tester', avatarUrl: null } } },
        });
      case 'ItineraryOptions':
      case 'FlightItineraryOptions':
        return route.fulfill({
          json: { data: { itineraries: itineraries.map(({ __typename, id, name }) => ({ __typename, id, name })) } },
        });
      case 'Itineraries':
        return route.fulfill({ json: { data: { itineraries } } });
      case 'CreateItinerary': {
        const { name, startDate, endDate } = variables?.input ?? {};
        const itinerary = newItinerary(`new-${nextId++}`, name, startDate, endDate);
        itineraries.push(itinerary);
        const { __typename, id } = itinerary;
        return route.fulfill({ json: { data: { createItinerary: { __typename, id, name, startDate, endDate } } } });
      }
      case 'DeleteItinerary': {
        const index = itineraries.findIndex((i) => i.id === variables?.id);
        if (index >= 0) itineraries.splice(index, 1);
        return route.fulfill({ json: { data: { deleteItinerary: index >= 0 } } });
      }
      case 'AddItineraryItem': {
        const { itineraryId, destinationId } = variables?.input ?? {};
        const itinerary = find(itineraryId);
        const destination = destinations[destinationId];
        if (!itinerary || !destination) break;
        const item = {
          __typename: 'ItineraryItem',
          id: `item-${nextId++}`,
          position: itinerary.items.length,
          note: null,
          destination: {
            __typename: 'Destination',
            id: destination.id,
            name: destination.name,
            country: destination.country,
            photos: destination.photos.map(({ __typename, url, alt }) => ({ __typename, url, alt })),
          },
        };
        itinerary.items.push(item);
        return route.fulfill({
          json: { data: { addItineraryItem: { __typename: 'ItineraryItem', id: item.id, position: item.position } } },
        });
      }
      case 'RemoveItineraryItem': {
        const itinerary = itineraries.find((i) => i.items.some((item) => item['id'] === variables?.id));
        if (itinerary) itinerary.items = itinerary.items.filter((item) => item['id'] !== variables?.id);
        return route.fulfill({ json: { data: { removeItineraryItem: !!itinerary } } });
      }
      case 'AddFlightToItinerary': {
        const input = variables?.input ?? {};
        const itinerary = find(input.itineraryId);
        if (!itinerary) break;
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
          id: `flight-${nextId++}`,
          stops: input.segments.length - 1,
          isSample: input.isSample,
          price: { __typename: 'Money', amount: input.priceAmount, currency: input.priceCurrency },
          segments: input.segments.map((s: Record<string, string>) => ({ __typename: 'FlightSegment', ...s })),
        };
        itinerary.flights.push(flight);
        return route.fulfill({
          json: { data: { addFlightToItinerary: { __typename: 'ItineraryFlight', id: flight.id, stops: flight.stops } } },
        });
      }
      case 'RemoveItineraryFlight': {
        const itinerary = itineraries.find((i) => i.flights.some((f) => f['id'] === variables?.id));
        if (itinerary) itinerary.flights = itinerary.flights.filter((f) => f['id'] !== variables?.id);
        return route.fulfill({ json: { data: { removeItineraryFlight: !!itinerary } } });
      }
    }
    return route.fulfill({ json: { data: null, errors: [{ message: `Mock API can't handle ${operationName}` }] } });
  });

  return api;
}

// Registered after mockApi, so it wins for one operation and hands every other one back.
export async function overrideOperation(page: Page, operationName: string, body: object) {
  await page.route('**/graphql', async (route) => {
    if (route.request().postDataJSON()?.operationName === operationName) return route.fulfill({ json: body });
    return route.fallback();
  });
}
