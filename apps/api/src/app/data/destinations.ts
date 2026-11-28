import { Destination } from '../models/destination.model';

export const DESTINATIONS: Destination[] = [
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', summary: 'Hills, trams and pastéis de nata.', photos: [], airportCode: 'LIS' },
  { id: 'kyoto', name: 'Kyoto', country: 'Japan', summary: 'Temples, gardens and old streets.', photos: [], airportCode: 'KIX' },
  {
    id: 'toronto',
    name: 'Toronto',
    country: 'Canada',
    summary: 'Canadian history.',
    photos: [],
    airportCode: 'YYZ',
  },
];

export function findFeaturedById(id: string): Destination | undefined {
  return DESTINATIONS.find((d) => d.id === id);
}

export function matchFeatured(query: string): Destination[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return DESTINATIONS.filter(
    (d) =>
      d.name.toLowerCase().startsWith(q) ||
      d.country.toLowerCase().startsWith(q) ||
      d.id.toLowerCase().startsWith(q),
  );
}

export function isSameCity(
  a: { name: string; country: string },
  b: { name: string; country: string },
): boolean {
  return (
    a.name.toLowerCase() === b.name.toLowerCase() &&
    a.country.toLowerCase() === b.country.toLowerCase()
  );
}
