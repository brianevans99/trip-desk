import { useQuery } from '@apollo/client/react';
import { graphql } from '../gql';
import { DestinationCard } from './destination-card';
import { DestinationSearch } from './destination-search';
import { CardGridSkeleton } from './skeletons';
import { ErrorAlert } from './error-alert';

const DESTINATIONS = graphql(`
  query Destinations {
    destinations {
      id name country summary
      summaryAttribution { source url license }
      photos { url alt attribution { author url } }
    }
  }
`);

export function DestinationList() {
  const { data, loading, error } = useQuery(DESTINATIONS);
  return (
    <section className="fade-up">
      <div className="rounded-2xl bg-linear-to-br from-brand-50 via-white to-accent-100 px-6 py-8 sm:px-10 sm:py-14">
        <h1 className="text-4xl font-semibold text-ink">Destinations</h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 rounded-full bg-accent-500" />
        <p className="mt-4 max-w-prose text-gray-700">
          Search any city, check flights, and save your picks to an itinerary.
        </p>
        <DestinationSearch />
      </div>
      {loading ? (
        <>
          <h2 className="mt-10 text-xl font-semibold text-ink">Featured</h2>
          <CardGridSkeleton />
        </>
      ) : error ? (
        <ErrorAlert message="We couldn't load destinations. Please try again." />
      ) : (
        <>
          <h2 className="mt-10 text-xl font-semibold text-ink">Featured</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data?.destinations.map((d) => <DestinationCard key={d.id} d={d} />)}
          </div>
        </>
      )}
    </section>
  );
}
