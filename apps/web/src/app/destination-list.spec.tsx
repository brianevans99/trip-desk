import { screen } from '@testing-library/react';
import { DestinationsDocument } from '../gql/graphql';
import { renderWithProviders } from '../testing/render';
import { DestinationList } from './destination-list';

const lisbon = {
  __typename: 'Destination',
  id: 'lisbon',
  name: 'Lisbon',
  country: 'Portugal',
  summary: 'Hilly coastal capital.',
  summaryAttribution: null,
  photos: [],
};

describe('DestinationList', () => {
  it('shows a loading skeleton, then a card for each destination', async () => {
    renderWithProviders(<DestinationList />, {
      mocks: [{ request: { query: DestinationsDocument }, result: { data: { destinations: [lisbon] } } }],
    });

    expect(screen.getByRole('status').textContent).toContain('Loading destinations…');
    expect(await screen.findByRole('link', { name: 'Lisbon, Portugal' })).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows an error alert when destinations fail to load', async () => {
    renderWithProviders(<DestinationList />, {
      mocks: [{ request: { query: DestinationsDocument }, error: new Error('boom') }],
    });

    expect((await screen.findByRole('alert')).textContent).toBe(
      "We couldn't load destinations. Please try again.",
    );
  });
});
