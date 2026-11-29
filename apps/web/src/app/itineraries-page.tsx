import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { graphql } from '../gql';
import { Link } from 'react-router-dom';
import { isUnauthenticated } from "./errors";
import { ErrorAlert } from "./error-alert";
import { ItinerariesSkeleton } from "./skeletons";
import { departureDate, routeSummary, segmentLine, stopsLabel } from './flight-format';

const ITINERARIES = graphql(`
  query Itineraries {
    itineraries {
      id
      name
      startDate
      endDate
      createdAt
      items {
        id
        position
        note
        destination {
          id
          name
          country
          photos {
            url
            alt
          }
        }
      }
      flights {
        id
        stops
        isSample
        price { amount currency }
        segments { from to departsAt arrivesAt carrier flightNumber }
      }
    }
  }
`);

const CREATE_ITINERARY = graphql(`
  mutation CreateItinerary($input: CreateItineraryInput!) {
    createItinerary(input: $input) { id name startDate endDate }
  }
`);

const REMOVE_ITEM = graphql(`
  mutation RemoveItineraryItem($id: ID!) {
    removeItineraryItem(id: $id)
  }
`);

const REMOVE_FLIGHT = graphql(`
  mutation RemoveItineraryFlight($id: ID!) {
    removeItineraryFlight(id: $id)
  }
`);

const DELETE_ITINERARY = graphql(`
  mutation DeleteItinerary($id: ID!) {
    deleteItinerary(id: $id)
  }
`);

function formatRange(start?: string | null, end?: string | null) {
  const fmt = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `From ${fmt(start)}`;
  if (end) return `Until ${fmt(end)}`;
  return null;
}
function PageShell({ children, message = '' }: { children: React.ReactNode; message?: string }) {
  return (
    <section className="fade-up mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold mb-6">My itineraries</h1>
      {/* Lives in the shell, which stays mounted while the list reloads, so the message isn't lost */}
      <p aria-live="polite" className="mb-4 text-sm text-gray-700 empty:hidden">{message}</p>
      {children}
    </section>
  );
}

export function ItinerariesPage() {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [message, setMessage] = useState('');
  const [removeItem] = useMutation(REMOVE_ITEM, { refetchQueries: ['Itineraries'] });
  const [removeFlight] = useMutation(REMOVE_FLIGHT, { refetchQueries: ['Itineraries'] });
  const [deleteItinerary] = useMutation(DELETE_ITINERARY, { refetchQueries: ['Itineraries'] });
  const { data, loading, error } = useQuery(ITINERARIES, {
    fetchPolicy: 'cache-and-network',
  });
  const [createItinerary, { loading: saving }] = useMutation(CREATE_ITINERARY, {
    refetchQueries: ['Itineraries'],
  });

  if (loading) return <PageShell message={message}><ItinerariesSkeleton /></PageShell>;
  if (error) {
    return (
      <PageShell>
        <ErrorAlert
          message={
            isUnauthenticated(error)
              ? 'Sign in to see your itineraries.'
              : 'Something went wrong loading your itineraries. Please try again.'
          }
        />
      </PageShell>
    );
  }

  async function onDeleteItinerary(id: string) {
    try {
      const result = await deleteItinerary({ variables: { id } });
      setMessage(
        result.data?.deleteItinerary === false
          ? `Itinerary was already deleted.`
          : `Deleted itinerary.`,
      );
    } catch {
      setMessage(`We couldn't delete itinerary. Please try again.`);
    }
  }

  async function onRemoveFlight(id: string, label: string) {
    try {
      const result = await removeFlight({ variables: { id } });
      setMessage(
        result.data?.removeItineraryFlight === false
          ? `${label} was already removed.`
          : `Removed ${label}.`,
      );
    } catch {
      setMessage(`We couldn't remove ${label}. Please try again.`);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await createItinerary({
      variables: {
        input: { name: name.trim(), startDate: startDate || null, endDate: endDate || null },
      },
    });
    setName('');
    setStartDate('');
    setEndDate('');
  }

  return (
    <PageShell message={message}>
      <form onSubmit={onSubmit} className="flex flex-wrap gap-2 mb-8">
        <label htmlFor="itinerary-name" className="sr-only">Itinerary name</label>
        <input
          id="itinerary-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Lisbon weekend"
          className="flex-1 rounded border px-3 py-2"
        />
        <label htmlFor="itinerary-start" className="sr-only">Start date</label>
        <input
          id="itinerary-start"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded border px-3 py-2"
        />
        <label htmlFor="itinerary-end" className="sr-only">End date</label>
        <input
          id="itinerary-end"
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded border px-3 py-2"
        />
        <button type="submit" disabled={saving} className="w-full sm:w-fit rounded bg-brand-600 px-4 py-2 text-white disabled:opacity-50 cursor-pointer btn-primary">
          {saving ? 'Creating…' : 'Create'}
        </button>
      </form>

      <ul className="space-y-4">
        {data?.itineraries.map((it) => (
          <li key={it.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex justify-between">
            <h2 className="text-xl font-semibold">{it.name}</h2>
            <button
              type="button"
              onClick={() => onDeleteItinerary(it.id)}
              aria-label={`Delete itinerary ${it.name}`}
              className="mt-1 text-sm bg-red-200 hover:bg-red-300 text-gray-600 px-2 py-1 rounded cursor-pointer"
            >
              Delete Itinerary
            </button>
            </div>
            {formatRange(it.startDate, it.endDate) && (
              <p className="text-sm text-gray-600">{formatRange(it.startDate, it.endDate)}</p>
            )}
            <div className="text-sm text-gray-500">
              {it.items.length === 0 ? (
                <p className="text-sm text-gray-500">No destinations yet.</p>
              ) : (
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {it.items.map((item) => (
                    <li key={item.id}>
                      {item.destination?.photos[0] && (
                        <img
                          src={item.destination.photos[0].url}
                          alt={item.destination.photos[0].alt ?? ''}
                          className="h-24 w-full rounded object-cover"
                        />
                      )}
                      <Link to={`/destinations/${item.destination?.id}`} className="mt-1 block font-medium underline">
                        {item.destination?.name ?? 'Unknown destination'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem({ variables: { id: item.id } })}
                        aria-label={`Remove ${item.destination?.name ?? 'destination'} from ${it.name}`}
                        className="mt-1 text-sm text-red-700 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <h3 className="mt-4 font-medium text-ink">Flights</h3>
            {it.flights.length === 0 ? (
              <p className="text-sm text-gray-500">No flights yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-gray-200">
                {it.flights.map((f) => {
                  const route = routeSummary(f.segments);
                  const label = `flight ${route} on ${departureDate(f.segments)}`;
                  return (
                    <li key={f.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                      <div>
                        <p className="font-medium">
                          {route} · {stopsLabel(f.stops)}
                          {f.isSample && (
                            <span className="ml-2 rounded bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                              Sample fare
                            </span>
                          )}
                        </p>
                        <ul className="mt-1 text-sm text-gray-500">
                          {f.segments.map((s) => (
                            <li key={`${s.flightNumber}-${s.departsAt}`}>
                              {departureDate([s])} · {segmentLine(s)} · {s.carrier} {s.flightNumber}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{f.price.amount} {f.price.currency}</p>
                        <button
                          type="button"
                          onClick={() => onRemoveFlight(f.id, label)}
                          aria-label={`Remove ${label} from ${it.name}`}
                          className="mt-1 text-sm text-red-700 underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
