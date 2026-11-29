import { fireEvent, screen } from '@testing-library/react';
import { AddFlightToItineraryDocument } from '../gql/graphql';
import { flightOffer, unauthenticated } from '../testing/fixtures';
import { renderWithProviders, type Mock } from '../testing/render';
import { AddFlightToItinerary } from './add-flight-to-itinerary';

const offer = flightOffer({ isSample: true });
const itineraries = [
  { id: '1', name: 'Summer' },
  { id: '2', name: 'Winter' },
];

// Exactly what the API accepts: no __typename on the segments.
const expectedInput = {
  itineraryId: '1',
  offerId: 'off_1',
  priceAmount: '512.40',
  priceCurrency: 'USD',
  isSample: true,
  segments: offer.segments.map((s) => ({
    from: s.from,
    to: s.to,
    departsAt: s.departsAt,
    arrivesAt: s.arrivesAt,
    carrier: s.carrier,
    flightNumber: s.flightNumber,
  })),
};

function addMock(result: object) {
  return { request: { query: AddFlightToItineraryDocument, variables: { input: expectedInput } }, ...result };
}

function renderAdd(mocks: Mock[] = []) {
  renderWithProviders(<AddFlightToItinerary offer={offer} itineraries={itineraries} />, { mocks });
  return {
    select: screen.getByLabelText('Itinerary for DL100 ATL → JFK → LIS') as HTMLSelectElement,
    button: screen.getByRole('button', { name: 'Add to itinerary: DL100 ATL → JFK → LIS' }) as HTMLButtonElement,
  };
}

describe('AddFlightToItinerary', () => {
  it('keeps the button disabled until an itinerary is chosen', () => {
    const { select, button } = renderAdd();
    expect(button.disabled).toBe(true);

    fireEvent.change(select, { target: { value: '1' } });
    expect(button.disabled).toBe(false);
  });

  it('sends only the fields the API accepts, then marks the itinerary as saved', async () => {
    const { select, button } = renderAdd([
      addMock({ result: { data: { addFlightToItinerary: { __typename: 'ItineraryFlight', id: 'f1', stops: 1 } } } }),
    ]);

    fireEvent.change(select, { target: { value: '1' } });
    fireEvent.click(button);
    expect(button.textContent).toBe('Adding…');

    expect(await screen.findByText('Saved DL100 ATL → JFK → LIS to Summer.')).toBeTruthy();
    expect(select.value).toBe('');
    const saved = screen.getByRole('option', { name: 'Summer (saved)' }) as HTMLOptionElement;
    expect(saved.disabled).toBe(true);
    expect((screen.getByRole('option', { name: 'Winter' }) as HTMLOptionElement).disabled).toBe(false);
  });

  it('tells a signed-out visitor to sign in again', async () => {
    const { select, button } = renderAdd([addMock({ result: unauthenticated })]);

    fireEvent.change(select, { target: { value: '1' } });
    fireEvent.click(button);

    expect(await screen.findByText('Your session has expired. Sign in again to save flights.')).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'Summer (saved)' })).toBeNull();
  });

  it('shows a retry message when saving fails for another reason', async () => {
    const { select, button } = renderAdd([addMock({ error: new Error('network down') })]);

    fireEvent.change(select, { target: { value: '1' } });
    fireEvent.click(button);

    expect(await screen.findByText("We couldn't save DL100 ATL → JFK → LIS. Please try again.")).toBeTruthy();
    expect(select.value).toBe('1');
  });
});
