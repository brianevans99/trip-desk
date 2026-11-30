import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLazyQuery, useQuery } from '@apollo/client/react';
import { graphql } from '../gql';
import { AddFlightToItinerary } from './add-flight-to-itinerary';
import { startGitHubSignIn } from './auth/pkce';
import { isUnauthenticated } from './errors';
import { segmentLine, stopsLabel } from './flight-format';

const FLIGHT_OFFERS = graphql(`
  query FlightOffers($origin: String!, $destination: String!, $date: String!) {
    flightOffers(origin: $origin, destination: $destination, date: $date) {
      id stops isSample
      price { amount currency }
      segments { from to departsAt arrivesAt carrier flightNumber }
    }
  }
`);

const FLIGHT_ITINERARY_OPTIONS = graphql(`
  query FlightItineraryOptions {
    itineraries { id name }
  }
`);

type Props = { defaultDestination?: string };

// Scroll just far enough to show the first result (or the no-results/error message),
// then move keyboard/screen-reader focus to the results heading.
function revealResults(heading: HTMLElement | null, target: HTMLElement | null) {
  if (!heading) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (target ?? heading).scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  heading.focus({ preventScroll: true });
}

export function FlightSearch({ defaultDestination = '' }: Props) {
  const [origin, setOrigin] = useState('ATL');
  const [destination, setDestination] = useState(defaultDestination);
  const [date, setDate] = useState('');
  // What the visitor actually searched for (the form fields can change after that).
  const [searched, setSearched] = useState<{ origin: string; destination: string; date: string } | null>(null);
  // Goes up by one each time a Search the visitor submitted finishes (results or error).
  const [finishedSearches, setFinishedSearches] = useState(0);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const firstResultRef = useRef<HTMLLIElement>(null);
  const [search, { data, loading, error, called }] = useLazyQuery(FLIGHT_OFFERS);
  const { data: itineraryData, loading: itinerariesLoading, error: itinerariesError } =
    useQuery(FLIGHT_ITINERARY_OPTIONS);

  const signedOut = isUnauthenticated(itinerariesError);
  const itineraries = itineraryData?.itineraries ?? [];
  const offers = data?.flightOffers ?? [];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const variables = { origin: origin.toUpperCase(), destination: destination.toUpperCase(), date };
    setSearched(variables);
    try {
      await search({ variables });
    } catch {
      // The error is shown below through the hook's `error` value.
    }
    setFinishedSearches((n) => n + 1);
  };
  const swapAirports = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  // Runs only after a submitted search finishes, so not on page load and not when swapping airports.
  useEffect(() => {
    if (finishedSearches > 0) revealResults(resultsHeadingRef.current, firstResultRef.current);
  }, [finishedSearches])

  const input = 'mt-1 block w-full rounded-lg border border-gray-300 p-2';

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" aria-labelledby="flights-heading">
      <h3 id="flights-heading" className="text-lg font-semibold text-ink">Find flights</h3>
      {defaultDestination === '' && (
        <p id="flight-destination-hint" className="mt-1 text-sm text-gray-500">
          We don't have an airport code for this destination yet. Enter the one you want in the "To" box.
        </p>
      )}
      <form onSubmit={onSubmit} className="mt-2 grid gap-4 sm:grid-cols-[1fr_auto_1fr_1fr_auto] sm:items-end">
        <label className="text-sm">From (airport code)
          <input className={input} value={origin} onChange={(e) => setOrigin(e.target.value)} maxLength={3} required />
        </label>
        <button
          type="button"
          onClick={swapAirports}
          aria-label="Swap From and To airports"
          title="Swap From and To"
          className="sm:justify-self-center rounded-lg border border-gray-300 bg-white p-2 text-gray-700 focus:ring-2 focus:outline-none hover:bg-brand-50 hover:text-brand-700 cursor-pointer"
        >
          <span aria-hidden="true">⇄</span>
        </button>
        <label className="text-sm">To (airport code)
          <input
            className={input}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            maxLength={3}
            required
            aria-describedby={defaultDestination === '' ? 'flight-destination-hint' : undefined}
          />
        </label>
        <label className="text-sm">Date
          <input className={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
      <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {called && !loading && searched && (
        <h4
          ref={resultsHeadingRef}
          tabIndex={-1}
          className="mt-6 scroll-mt-4 text-base font-semibold text-ink"
        >
          {`Flights ${searched.origin} → ${searched.destination} on ${searched.date}`}
        </h4>
      )}

      {/* Search status only. Each result row has its own live region for save feedback, so the list stays outside this one. */}
      <div aria-live="polite">
        {error && <p className="mt-4 text-red-700">Error: {error.message}</p>}
        {called && !loading && !error && offers.length === 0 && <p className="mt-4">No flights found.</p>}
        {offers.length > 0 && <p className="sr-only">{offers.length} flights found.</p>}
      </div>

      {offers.length > 0 && (
        <>
          {offers[0].isSample && (
            <p className="mt-4 text-xs text-gray-500">Sample data from Duffel test mode. Not real fares.</p>
          )}
          <ul className="mt-2 divide-y divide-gray-200">
            {offers.map((o) => (
                <li key={o.id} ref={o.id === offers[0].id ? firstResultRef : undefined} className="py-3">
                <div className="flex justify-between">
                  <div>
                    <p className="font-medium">{o.segments[0].carrier} · {stopsLabel(o.stops)}</p>
                    <p className="text-sm text-gray-500">{o.segments.map(segmentLine).join(', ')}</p>
                  </div>
                  <p className="font-semibold">{o.price.amount} {o.price.currency}</p>
                </div>
                {!signedOut && !itinerariesError && itineraries.length > 0 && (
                  <AddFlightToItinerary offer={o} itineraries={itineraries} />
                )}
              </li>
            ))}
          </ul>

          {signedOut && (
            <p className="mt-4 text-sm">
              <button
                type="button"
                onClick={startGitHubSignIn}
                className="underline cursor-pointer"
              >
                Sign in with GitHub
              </button>{' '}
              to save a flight to one of your itineraries.
            </p>
          )}
          {!signedOut && itinerariesError && (
            <p className="mt-4 text-sm text-red-700">We couldn't load your itineraries, so saving flights is unavailable right now.</p>
          )}
          {!signedOut && !itinerariesError && !itinerariesLoading && itineraries.length === 0 && (
            <p className="mt-4 text-sm">
              <Link to="/itineraries" className="underline">Create an itinerary</Link> to save a flight.
            </p>
          )}
        </>
      )}
    </section>
  );
}
