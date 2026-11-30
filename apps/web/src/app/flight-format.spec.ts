import { departureDate, routeSummary, segmentLine, stopsLabel } from './flight-format';

describe('stopsLabel', () => {
  it('calls zero stops nonstop', () => {
    expect(stopsLabel(0)).toBe('Nonstop');
  });

  it('uses the singular for one stop', () => {
    expect(stopsLabel(1)).toBe('1 stop');
  });

  it('uses the plural for more than one stop', () => {
    expect(stopsLabel(2)).toBe('2 stops');
  });
});

describe('routeSummary', () => {
  it('returns an empty string when there are no segments', () => {
    expect(routeSummary([])).toBe('');
  });

  it('shows origin and destination for a single segment', () => {
    expect(routeSummary([{ from: 'ATL', to: 'LIS' }])).toBe('ATL → LIS');
  });

  it('lists the first departure, then every arrival in order', () => {
    expect(
      routeSummary([
        { from: 'ATL', to: 'JFK' },
        { from: 'JFK', to: 'LIS' },
      ]),
    ).toBe('ATL → JFK → LIS');
  });
});

describe('segmentLine', () => {
  it('shows each airport with its local HH:MM time', () => {
    expect(
      segmentLine({
        from: 'ATL',
        to: 'JFK',
        departsAt: '2026-12-10T18:05:00',
        arrivesAt: '2026-12-10T20:30:00',
      }),
    ).toBe('ATL 18:05 → JFK 20:30');
  });

  it('ignores any time-zone suffix instead of converting it', () => {
    expect(
      segmentLine({
        from: 'JFK',
        to: 'LIS',
        departsAt: '2026-12-10T23:45:00-05:00',
        arrivesAt: '2026-12-11T11:10:00Z',
      }),
    ).toBe('JFK 23:45 → LIS 11:10');
  });
});

describe('departureDate', () => {
  it('returns the date of the first segment', () => {
    expect(
      departureDate([
        { departsAt: '2026-12-10T18:05:00' },
        { departsAt: '2026-12-11T07:00:00' },
      ]),
    ).toBe('2026-12-10');
  });

  it('returns an empty string when there are no segments', () => {
    expect(departureDate([])).toBe('');
  });
});
