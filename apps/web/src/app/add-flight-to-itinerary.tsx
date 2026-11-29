import { useId, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { graphql } from '../gql';
import type { FlightOffersQuery } from '../gql/graphql';
import { isUnauthenticated } from './errors';
import { routeSummary } from './flight-format';

const ADD_FLIGHT = graphql(`
  mutation AddFlightToItinerary($input: AddFlightToItineraryInput!) {
    addFlightToItinerary(input: $input) { id stops }
  }
`);

export type FlightOffer = FlightOffersQuery['flightOffers'][number];

type Props = {
  offer: FlightOffer;
  itineraries: { id: string; name: string }[];
};

export function AddFlightToItinerary({ offer, itineraries }: Props) {
  const selectId = useId();
  const [itineraryId, setItineraryId] = useState('');
  const [savedTo, setSavedTo] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [addFlight, { loading }] = useMutation(ADD_FLIGHT);

  const route = routeSummary(offer.segments);
  const label = `${offer.segments[0].flightNumber} ${route}`;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!itineraryId) return;
    const name = itineraries.find((i) => i.id === itineraryId)?.name ?? 'your itinerary';
    try {
      await addFlight({
        variables: {
          input: {
            itineraryId,
            offerId: offer.id,
            priceAmount: offer.price.amount,
            priceCurrency: offer.price.currency,
            isSample: offer.isSample,
            // Apollo adds __typename to every object it reads, and the API rejects unknown input fields,
            // so copy exactly the six fields the input type allows.
            segments: offer.segments.map((s) => ({
              from: s.from,
              to: s.to,
              departsAt: s.departsAt,
              arrivesAt: s.arrivesAt,
              carrier: s.carrier,
              flightNumber: s.flightNumber,
            })),
          },
        },
      });
      setSavedTo((ids) => [...ids, itineraryId]);
      setItineraryId('');
      setFailed(false);
      setMessage(`Saved ${label} to ${name}.`);
    } catch (error) {
      setFailed(true);
      setMessage(
        isUnauthenticated(error)
          ? 'Your session has expired. Sign in again to save flights.'
          : `We couldn't save ${label}. Please try again.`,
      );
    }
  }

  return (
    <form onSubmit={onSave} className="mt-2 flex flex-wrap items-center gap-2">
      <label htmlFor={selectId} className="sr-only">Itinerary for {label}</label>
      <select
        id={selectId}
        value={itineraryId}
        onChange={(e) => { setItineraryId(e.target.value); setMessage(''); }}
        className="rounded-lg border border-gray-300 p-2 text-sm"
      >
        <option value="">Choose an itinerary</option>
        {itineraries.map((i) => (
          <option key={i.id} value={i.id} disabled={savedTo.includes(i.id)}>
            {savedTo.includes(i.id) ? `${i.name} (saved)` : i.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={!itineraryId || loading}
        aria-label={`Add to itinerary: ${label}`}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus:ring-4 focus:outline-none focus:ring-ink disabled:opacity-50 cursor-pointer"
      >
        {loading ? 'Adding…' : 'Add to itinerary'}
      </button>
      <p aria-live="polite" className={`w-full text-sm ${failed ? 'text-red-700' : 'text-green-700'}`}>{message}</p>
    </form>
  );
}
