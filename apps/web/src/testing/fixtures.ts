export function flightOffer(overrides: { id?: string; isSample?: boolean } = {}) {
  return {
    __typename: 'FlightOffer' as const,
    id: overrides.id ?? 'off_1',
    stops: 1,
    isSample: overrides.isSample ?? false,
    price: { __typename: 'Money' as const, amount: '512.40', currency: 'USD' },
    segments: [
      {
        __typename: 'FlightSegment' as const,
        from: 'ATL',
        to: 'JFK',
        departsAt: '2026-12-10T18:05:00',
        arrivesAt: '2026-12-10T20:30:00',
        carrier: 'Delta',
        flightNumber: 'DL100',
      },
      {
        __typename: 'FlightSegment' as const,
        from: 'JFK',
        to: 'LIS',
        departsAt: '2026-12-10T22:00:00',
        arrivesAt: '2026-12-11T10:15:00',
        carrier: 'Delta',
        flightNumber: 'DL200',
      },
    ],
  };
}

export const unauthenticated = {
  errors: [{ message: 'Not signed in', extensions: { code: 'UNAUTHENTICATED' } }],
};
