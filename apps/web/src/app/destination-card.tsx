import type { DestinationsQuery } from '../gql/graphql';
import { Link } from "react-router-dom";

type Destination = DestinationsQuery['destinations'][number];

export function DestinationCard({ d }: { d: Destination }) {
  const photo = d.photos[0];
  return (
    <article className="fade-up group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition duration-200 hover:shadow-md focus-within:shadow-md motion-safe:hover:-translate-y-1 motion-safe:focus-within:-translate-y-1">
    <h2 className="text-xl font-semibold text-ink px-4 py-2">
      <Link to={`/destinations/${d.id}`} className="hover:underline">{d.name}, {d.country}</Link>
    </h2>
    {photo && (
      <figure>
        {/* An empty `alt` is the accessible fallback, because screen readers skip the image instead of reading out its file name */}
        <Link to={`/destinations/${d.id}`} className="hover:underline">
          <img src={photo.url} alt={photo.alt ?? ''} className="h-48 w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105 motion-safe:group-focus-within:scale-105" />
        </Link>
        <figcaption className="px-4 pt-2 text-xs text-gray-500">
          Photo by <a href={photo.attribution.url ?? undefined} className="underline" target="_blank" rel="noreferrer">{photo.attribution.author}</a> on Unsplash
        </figcaption>
      </figure>
    )}
    <div className="p-4">
      <p className="mt-2 line-clamp-4 text-sm text-gray-700">{d.summary}</p>
      {d.summaryAttribution && (
        <p className="mt-2 text-xs text-gray-500">
          From <a href={d.summaryAttribution.url ?? undefined} className="underline" target="_blank" rel="noreferrer">{d.summaryAttribution.source}</a>, {d.summaryAttribution.license}
        </p>
      )}
    </div>
  </article>
  );
}
