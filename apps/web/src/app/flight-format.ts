type Segment = {
  from: string;
  to: string;
  departsAt: string;
  arrivesAt: string;
  carrier: string;
  flightNumber: string;
};

export function stopsLabel(stops: number): string {
  return stops === 0 ? 'Nonstop' : `${stops} stop${stops > 1 ? 's' : ''}`;
}

// ATL → JFK → LIS: the first departure, then every arrival in order.
export function routeSummary(segments: readonly Pick<Segment, 'from' | 'to'>[]): string {
  if (segments.length === 0) return '';
  return [segments[0].from, ...segments.map((s) => s.to)].join(' → ');
}

// Duffel gives local ISO times like 2026-12-10T18:05:00, so slicing is safe and avoids time-zone shifts.
export function segmentLine(s: Pick<Segment, 'from' | 'to' | 'departsAt' | 'arrivesAt'>): string {
  return `${s.from} ${s.departsAt.slice(11, 16)} → ${s.to} ${s.arrivesAt.slice(11, 16)}`;
}

export function departureDate(segments: readonly Pick<Segment, 'departsAt'>[]): string {
  return segments[0]?.departsAt.slice(0, 10) ?? '';
}
